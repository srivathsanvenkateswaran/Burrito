/**
 * One-off (and idempotent) import of the old JSON data into the database:
 * `npm run db:import` reads every file under data/raw and data/metrics,
 * replaces the matching dataset, then checks the result.
 *
 * The check is the migration's gate: for every file, the dataset read back
 * from the database must deep-equal the JSON exactly, and the report lists
 * row counts plus first/last dates per asset and per series on both sides.
 *
 *   npm run db:import                    # data/{raw,metrics} → data/burrito.duckdb
 *   npm run db:import -- --from <dir>    # another data dir (e.g. a git checkout's data/)
 *   npm run db:import -- --from-git      # the JSON as last committed to git (fresh clone)
 *   npm run db:import -- --from-git <rev>
 *   npm run db:import -- --check-only    # skip the import, only diff
 *   npm run db:import -- --report <file> # also write the report as JSON
 */
import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { ASSETS, byId } from "./lib/assets";
import { BINANCE_BTC_LISTING } from "./lib/marketData";
import { dbPath } from "../src/lib/store/config";
import { closeStore, exec } from "../src/lib/store/db";
import { kindForKey, loadDatasetIn, saveDataset } from "../src/lib/store/datasets";
import { bumpDataVersion, syncAssets } from "../src/lib/store/meta";
import { seedEvents } from "../src/lib/store/events";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

/**
 * The data stopped being committed in the "stop tracking data" commit; its
 * parent holds the last committed JSON. Extracts data/raw and data/metrics
 * from that commit (or `rev`) into a temp dir.
 */
function extractFromGit(rev: string | undefined): string {
  const commit =
    rev ??
    `${execFileSync("git", ["rev-list", "-1", "HEAD", "--", "data/raw/btc/daily.json"], { encoding: "utf8" }).trim()}^`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "burrito-import-"));
  console.log(`extracting data/raw and data/metrics from git ${commit} → ${tmp}`);
  execSync(`git archive ${JSON.stringify(commit)} data/raw data/metrics | tar -x -C ${JSON.stringify(tmp)}`, {
    stdio: ["ignore", "inherit", "inherit"],
  });
  return path.join(tmp, "data");
}

const fromGit = flag("--from-git");
const gitRev = fromGit ? opt("--from-git") : undefined;
const fromDir = fromGit
  ? extractFromGit(gitRev && !gitRev.startsWith("--") ? gitRev : undefined)
  : path.resolve(opt("--from") ?? path.join(process.cwd(), "data"));
const reportFile = opt("--report");

type Obj = Record<string, unknown>;

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".json") ? [path.join(dir, e.name)] : []));
}

/** Where an imported price row came from; fetchers record the real source from here on. */
function importSource(assetId: string): (row: Obj) => string {
  const def = byId(assetId);
  const kind = def?.price.kind ?? "unknown";
  if (assetId === "btc") return (r) => ((r.date as string) < BINANCE_BTC_LISTING ? "coinmetrics" : "coinmetrics+binance");
  if (kind === "yahoo" || kind === "naver") {
    const history = assetId === "gold" ? "bundesbank" : "backfill";
    return (r) => ("adjClose" in r ? kind : history);
  }
  return () => kind;
}

function firstLast(rows: unknown[] | undefined, dateKey = "date"): { n: number; first: string | null; last: string | null } {
  if (!Array.isArray(rows) || rows.length === 0) return { n: 0, first: null, last: null };
  const d = (r: unknown) => (Array.isArray(r) ? (r[0] as string) : ((r as Obj)[dateKey] as string) ?? null);
  return { n: rows.length, first: d(rows[0]), last: d(rows.at(-1)) };
}

interface Line {
  key: string;
  kind: string;
  json: { n: number; first: string | null; last: string | null };
  db: { n: number; first: string | null; last: string | null };
  exact: boolean;
  note?: string;
}

function rowsOf(v: unknown): unknown[] | undefined {
  if (Array.isArray(v)) return v;
  if (v && typeof v === "object" && Array.isArray((v as Obj).rows)) return (v as Obj).rows as unknown[];
  return undefined;
}

/** First differing path, for the report. */
function firstDiff(a: unknown, b: unknown, at = ""): string | null {
  if (isDeepStrictEqual(a, b)) return null;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
    return `${at || "(root)"}: json=${JSON.stringify(a)?.slice(0, 80)} db=${JSON.stringify(b)?.slice(0, 80)}`;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return `${at}: array vs object`;
  if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) return `${at}: length json=${a.length} db=${b.length}`;
  const keys = new Set([...Object.keys(a as Obj), ...Object.keys(b as Obj)]);
  for (const k of keys) {
    if (!(k in (a as Obj))) return `${at}.${k}: only in db`;
    if (!(k in (b as Obj))) return `${at}.${k}: only in json`;
    const d = firstDiff((a as Obj)[k], (b as Obj)[k], `${at}.${k}`);
    if (d) return d;
  }
  return `${at}: differs`;
}

async function main() {
  const t0 = Date.now();
  const files = [...walk(path.join(fromDir, "raw")), ...walk(path.join(fromDir, "metrics"))].sort();
  if (!files.length) throw new Error(`no JSON under ${fromDir}/raw or ${fromDir}/metrics`);
  const keyOf = (f: string) => path.relative(fromDir, f).replace(/\\/g, "/").replace(/\.json$/, "");

  // Build into a fresh file and swap it in at the end: re-imports stay
  // compact, and a running app keeps reading the old file until then.
  const target = dbPath();
  const building = `${target}.importing`;
  if (!flag("--check-only")) {
    for (const f of [building, `${building}.wal`]) fs.rmSync(f, { force: true });
    process.env.BURRITO_DB = building;
    await syncAssets(ASSETS);
    let i = 0;
    for (const f of files) {
      const key = keyOf(f);
      const value = JSON.parse(fs.readFileSync(f, "utf8"));
      const kind = kindForKey(key);
      await saveDataset(key, value, kind === "prices" ? { source: importSource(key.split("/")[1]) } : {});
      if (++i % 100 === 0) console.log(`  imported ${i}/${files.length}`);
    }
    await seedEvents();
    await bumpDataVersion("import");
    await closeStore();
    fs.renameSync(building, target);
    fs.rmSync(`${target}.wal`, { force: true });
    process.env.BURRITO_DB = target;
    console.log(`imported ${files.length} files in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${target}`);
  }

  // ------------------------------------------------------------ diff
  const lines: Line[] = [];
  await exec(async (c) => {
    for (const f of files) {
      const key = keyOf(f);
      const json = JSON.parse(fs.readFileSync(f, "utf8"));
      const db = await loadDatasetIn(c, key);
      const dateKey = /monthly-history$/.test(key) ? "month" : "date";
      const diff = firstDiff(json, db);
      lines.push({
        key,
        kind: kindForKey(key),
        json: firstLast(rowsOf(json), dateKey),
        db: firstLast(rowsOf(db), dateKey),
        exact: diff === null,
        note: diff ?? undefined,
      });
    }
  });

  const tables = await exec((c) =>
    c.all<{ t: string; n: number }>(
      `SELECT table_name AS t, estimated_size::BIGINT AS n FROM duckdb_tables() ORDER BY table_name`,
    ),
  );
  const exactCounts = await exec(async (c) => {
    const out: Record<string, number> = {};
    for (const { t } of tables) out[t] = (await c.all<{ n: number }>(`SELECT count(*)::BIGINT AS n FROM "${t}"`))[0].n;
    return out;
  });
  const perAsset = await exec((c) =>
    c.all<{ asset_id: string; n: number; first: string; last: string }>(
      `SELECT asset_id, count(*)::INTEGER AS n, min(date)::VARCHAR AS first, max(date)::VARCHAR AS last
       FROM prices GROUP BY asset_id ORDER BY asset_id`,
    ),
  );
  const perSeries = await exec((c) =>
    c.all<{ series_id: string; n: number; first: string; last: string }>(
      `SELECT series_id, count(*)::INTEGER AS n, min(date)::VARCHAR AS first, max(date)::VARCHAR AS last
       FROM observations GROUP BY series_id ORDER BY series_id`,
    ),
  );

  console.log("\nRows per table");
  for (const [t, n] of Object.entries(exactCounts)) console.log(`  ${t.padEnd(24)} ${String(n).padStart(10)}`);

  console.log("\nPrices per asset (db)  — json rows/first/last must match");
  for (const a of perAsset) {
    const l = lines.find((x) => x.key === `raw/${a.asset_id}/daily`);
    const ok = l && l.json.n === a.n && l.json.first === a.first && l.json.last === a.last;
    console.log(`  ${ok ? "ok  " : "DIFF"} ${a.asset_id.padEnd(8)} ${String(a.n).padStart(6)} ${a.first} → ${a.last}`);
  }

  console.log(`\nObservations per series (${perSeries.length} series)`);
  for (const s of perSeries) console.log(`  ${s.series_id.padEnd(44)} ${String(s.n).padStart(6)} ${s.first} → ${s.last}`);

  const bad = lines.filter((l) => !l.exact || l.json.n !== l.db.n || l.json.first !== l.db.first || l.json.last !== l.db.last);
  const byKind = new Map<string, number>();
  for (const l of lines) byKind.set(l.kind, (byKind.get(l.kind) ?? 0) + 1);
  console.log(
    `\nDatasets: ${lines.length} files (${[...byKind].map(([k, n]) => `${n} ${k}`).join(", ")}); ` +
      `${lines.length - bad.length} read back identical, ${bad.length} differ.`,
  );
  for (const l of bad) console.log(`  DIFF ${l.key}: ${l.note ?? "counts/dates differ"}`);

  if (reportFile) {
    fs.writeFileSync(reportFile, JSON.stringify({ fromDir, tables: exactCounts, perAsset, perSeries, datasets: lines }, null, 1));
    console.log(`report → ${reportFile}`);
  }
  await closeStore();
  const size = fs.statSync(target).size;
  console.log(`database: ${(size / 1024 / 1024).toFixed(1)} MB; total ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (fromGit) fs.rmSync(path.dirname(fromDir), { recursive: true, force: true });
  if (bad.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
