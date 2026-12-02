/**
 * The data refresh: every fetch and compute step, in the order the daily
 * GitHub workflow used, against a working copy of the database that replaces
 * the live file only at the end.
 *
 *   npm run data:refresh                 # fetch everything new, recompute, swap in
 *   npm run data:refresh -- --compute    # skip the fetchers, recompute only
 *   npm run data:refresh -- --only btc,crypto,compute
 *   npm run data:refresh -- --json       # NDJSON progress events on stdout (the app uses this)
 *   npm run data:refresh -- --no-backup  # skip the Parquet snapshot
 *
 * How it runs:
 *  - One refresh at a time (data/.refresh.lock). A second start reports the
 *    running one and exits 2; the app attaches to its progress instead.
 *  - The live file is cloned to data/burrito.refresh.duckdb and every step
 *    runs as its own process with BURRITO_DB pointing at the clone, so the
 *    app keeps reading the old data until the new data is complete.
 *  - A failing step is recorded and the rest still run (partial refresh).
 *  - At the end: the run is recorded in update_runs/source_status, the clone
 *    is compacted into a fresh file, snapshotted to data/backups/<stamp>/
 *    (Parquet, last 5 kept) and renamed over data/burrito.duckdb.
 *  - Progress events go to stdout and to data/.refresh.log (the app tails it).
 */
import { spawn } from "node:child_process";
import { DuckDBInstance } from "@duckdb/node-api";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { backupsDir, liveDbPath } from "../src/lib/store/config";
import { closeStore, exec, tx } from "../src/lib/store/db";
import { listDatasets, type DatasetInfo } from "../src/lib/store/datasets";
import { bumpDataVersion } from "../src/lib/store/meta";
import { acquireLock, refreshPaths, releaseLock } from "../src/lib/store/refreshLock";
import { describeChanges, type DatasetSnap } from "./lib/refreshSummary";

const KEEP_BACKUPS = 5;
/** SEC share counts change quarterly; refetch when the stored ones are older than this. */
const SEC_MAX_AGE_DAYS = 7;

interface Step {
  id: string;
  label: string;
  kind: "fetch" | "compute" | "docs" | "check";
  scripts: string[];
  /** A failure is a warning, not a failed run (the workflow's continue-on-error). */
  optional?: boolean;
  when?: () => Promise<string | null>;
}

async function secDue(): Promise<string | null> {
  const [shares] = await listDatasets("raw/sec/shares");
  const at = shares?.meta.updatedAt as string | undefined;
  if (!at) return null;
  const age = (Date.now() - Date.parse(at)) / 86_400_000;
  return age < SEC_MAX_AGE_DAYS ? `shares are ${age.toFixed(0)} days old` : null;
}

const STEPS: Step[] = [
  { id: "btc", label: "Bitcoin price", kind: "fetch", scripts: ["update.ts"] },
  { id: "crypto", label: "Crypto prices", kind: "fetch", scripts: ["update-assets.ts"] },
  { id: "external", label: "Fear & Greed, Fed assets", kind: "fetch", scripts: ["fetch-external.ts"] },
  { id: "fred", label: "FRED macro series", kind: "fetch", scripts: ["fetch-fred.ts"] },
  { id: "cbta", label: "PBoC and BoE balance sheets", kind: "fetch", scripts: ["fetch-cbta.ts"], optional: true },
  { id: "social", label: "Coinbase app rank", kind: "fetch", scripts: ["fetch-app-rank.ts"], optional: true },
  { id: "derivs", label: "Derivatives", kind: "fetch", scripts: ["fetch-derivs.ts"] },
  { id: "mcaps", label: "Market caps", kind: "fetch", scripts: ["fetch-mcaps.ts", "fetch-mcaps-estimate.ts"] },
  { id: "universe", label: "Top-150 coin universe", kind: "fetch", scripts: ["fetch-universe.ts"], optional: true },
  { id: "onchain", label: "On-chain", kind: "fetch", scripts: ["fetch-onchain.ts", "fetch-onchain-bc.ts", "fetch-wiki.ts"] },
  { id: "equities", label: "Equities, indices, metals, dollar", kind: "fetch", scripts: ["update-equities.ts"], optional: true },
  { id: "stables", label: "USDT supply", kind: "fetch", scripts: ["fetch-stables.ts"], optional: true },
  { id: "stables-total", label: "Stablecoin total", kind: "fetch", scripts: ["fetch-stablecoin-total.ts"], optional: true },
  { id: "sec", label: "SEC share counts", kind: "fetch", scripts: ["fetch-sec.ts"], optional: true, when: secDue },
  { id: "compute", label: "Per-asset metrics", kind: "compute", scripts: ["compute.ts"] },
  { id: "compute-assets", label: "Cross-asset aggregates", kind: "compute", scripts: ["compute-assets.ts"] },
  { id: "compute-stables", label: "Stablecoin supply metrics", kind: "compute", scripts: ["compute-stables.ts"] },
  { id: "compute-cross", label: "Correlations", kind: "compute", scripts: ["compute-cross.ts"] },
  { id: "compute-onchain", label: "On-chain metrics", kind: "compute", scripts: ["compute-onchain.ts"] },
  { id: "compute-events", label: "Event studies", kind: "compute", scripts: ["compute-events.ts"], optional: true },
  { id: "docs", label: "Docs snapshot", kind: "docs", scripts: ["generate-docs.ts"], optional: true },
  { id: "check", label: "Freshness check", kind: "check", scripts: ["check-freshness.ts"], optional: true },
];

// ------------------------------------------------------------------ args

const argv = process.argv.slice(2);
const json = argv.includes("--json");
const noBackup = argv.includes("--no-backup");
const computeOnly = argv.includes("--compute");
const onlyArg = argv.find((a, i) => argv[i - 1] === "--only");
const only = onlyArg ? new Set(onlyArg.split(",")) : null;
const trigger = (process.env.BURRITO_REFRESH_TRIGGER as "cli" | "app" | undefined) ?? "cli";

function selected(step: Step): boolean {
  if (only) return only.has(step.id) || (only.has("compute") && step.kind !== "fetch");
  if (computeOnly) return step.kind !== "fetch";
  return true;
}

// ---------------------------------------------------------------- events

const paths = refreshPaths();
let logFd: number | null = null;

type Event = Record<string, unknown> & { type: string };

const fmtMs = (ms: number) => (ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`);

function emit(ev: Event): void {
  const line = JSON.stringify({ ...ev, t: new Date().toISOString() });
  if (logFd !== null) fs.writeSync(logFd, `${line}\n`);
  if (json) {
    process.stdout.write(`${line}\n`);
    return;
  }
  switch (ev.type) {
    case "start":
      console.log(`Refresh ${ev.runId}: ${(ev.steps as unknown[]).length} steps on a copy of ${path.relative(process.cwd(), liveDbPath())}`);
      break;
    case "step-start":
      console.log(`\n▸ ${ev.label}`);
      break;
    case "log":
      console.log(`    ${ev.line}`);
      break;
    case "step-end": {
      const mark = ev.status === "ok" ? "✓" : ev.status === "skipped" ? "–" : ev.optional ? "!" : "✗";
      console.log(`${mark} ${ev.label}: ${ev.status} in ${fmtMs(ev.ms as number)}${ev.summary ? ` — ${ev.summary}` : ""}`);
      break;
    }
    case "phase":
      console.log(`\n${ev.text}`);
      break;
    case "done":
      console.log(
        `\nRefresh ${ev.status} in ${fmtMs(ev.ms as number)}` +
          (ev.through ? `; data through ${ev.through}` : "") +
          (ev.error ? `: ${ev.error}` : ""),
      );
      break;
  }
}

// ----------------------------------------------------------------- steps

async function snapshot(db: string): Promise<Map<string, DatasetSnap>> {
  process.env.BURRITO_DB = db;
  const rows: DatasetInfo[] = await listDatasets();
  await closeStore();
  return new Map(rows.map((r) => [r.key, { rowCount: r.rowCount, lastDate: r.lastDate, updatedAt: r.updatedAt }]));
}

const tsxBin = path.join(process.cwd(), "node_modules", ".bin", "tsx");

function runScript(step: Step, script: string, db: string, lines: string[]): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(tsxBin, [path.join("scripts", script)], {
      cwd: process.cwd(),
      env: { ...process.env, BURRITO_DB: db },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const forward = (stream: NodeJS.ReadableStream) =>
      readline.createInterface({ input: stream }).on("line", (raw) => {
        const line = raw.replace(/\r/g, "").trimEnd();
        if (!line) return;
        lines.push(line);
        emit({ type: "log", step: step.id, line: line.slice(0, 400) });
      });
    forward(child.stdout);
    forward(child.stderr);
    child.on("close", (code) => resolve(code ?? 1));
    child.on("error", (err) => {
      lines.push(String(err));
      resolve(1);
    });
  });
}

interface StepResult {
  id: string;
  label: string;
  kind: Step["kind"];
  status: "ok" | "failed" | "skipped";
  optional: boolean;
  ms: number;
  summary: string;
  changes: string[];
  error?: string;
}

async function runStep(step: Step, db: string): Promise<StepResult> {
  const base = { id: step.id, label: step.label, kind: step.kind, optional: !!step.optional };
  if (step.when) {
    process.env.BURRITO_DB = db;
    const skip = await step.when();
    await closeStore();
    if (skip) {
      const r: StepResult = { ...base, status: "skipped", ms: 0, summary: skip, changes: [] };
      emit({ type: "step-end", step: step.id, ...r });
      return r;
    }
  }
  emit({ type: "step-start", step: step.id, label: step.label, kind: step.kind });
  const t0 = Date.now();
  const before = await snapshot(db);
  const lines: string[] = [];
  let failed: string | undefined;
  for (const script of step.scripts) {
    const code = await runScript(step, script, db, lines);
    if (code !== 0) failed = `${script} exited ${code}: ${lines.at(-1) ?? ""}`.slice(0, 300);
  }
  const after = await snapshot(db);
  const described = describeChanges(step.kind, before, after);
  const changes = described.changes;
  // Docs and the freshness check write no datasets: their last line says what happened.
  const summary = step.kind === "docs" || step.kind === "check" ? (lines.at(-1) ?? "") : described.summary;
  const r: StepResult = {
    ...base,
    status: failed ? "failed" : "ok",
    ms: Date.now() - t0,
    summary: failed && !changes.length ? failed : summary,
    changes,
    error: failed,
  };
  emit({ type: "step-end", step: step.id, ...r });
  return r;
}

// ---------------------------------------------------------------- finish

async function record(db: string, runId: string, startedAt: Date, status: string, results: StepResult[], logTail: string) {
  process.env.BURRITO_DB = db;
  await tx(async (c) => {
    await c.run(
      `INSERT OR REPLACE INTO update_runs (run_id, started_at, finished_at, status, trigger, steps, log)
       VALUES ($1, $2::TIMESTAMP, current_timestamp, $3, $4, $5, $6)`,
      [runId, startedAt.toISOString(), status, trigger, JSON.stringify(results), logTail],
    );
    for (const r of results.filter((x) => x.kind === "fetch" && x.status !== "skipped")) {
      await c.run(
        `INSERT INTO source_status (source, last_attempt_at, last_success_at, last_date, last_error)
         VALUES ($1, current_timestamp, CASE WHEN $2 THEN current_timestamp END, NULL, $3)
         ON CONFLICT (source) DO UPDATE SET last_attempt_at = excluded.last_attempt_at,
           last_success_at = coalesce(excluded.last_success_at, source_status.last_success_at),
           last_error = excluded.last_error`,
        [r.id, r.status === "ok", r.error ?? null],
      );
    }
  });
  await bumpDataVersion(`refresh ${runId}`);
  const through = (await exec((c) => c.all<{ d: string | null }>("SELECT last_date AS d FROM datasets WHERE key = 'raw/btc/daily'")))[0]?.d ?? null;
  await closeStore();
  return through;
}

/**
 * Rewrites the database into a fresh file (DuckDB keeps the blocks freed by
 * replaced tables), with a plain connection: the store would run migrations
 * on the empty target first.
 */
async function compact(src: string, dst: string): Promise<void> {
  for (const f of [dst, `${dst}.wal`]) fs.rmSync(f, { force: true });
  const instance = await DuckDBInstance.create(dst);
  const conn = await instance.connect();
  try {
    const db = (await conn.runAndReadAll("SELECT current_database() AS db")).getRowObjectsJS()[0].db as string;
    await conn.run(`ATTACH '${src.replace(/'/g, "''")}' AS refresh_src (READ_ONLY)`);
    await conn.run(`COPY FROM DATABASE refresh_src TO "${db.replace(/"/g, '""')}"`);
    await conn.run("DETACH refresh_src");
    await conn.run("CHECKPOINT");
  } finally {
    conn.closeSync();
    instance.closeSync();
  }
}

async function backup(db: string, stamp: string): Promise<string> {
  const dir = path.join(backupsDir(), stamp);
  fs.mkdirSync(backupsDir(), { recursive: true });
  process.env.BURRITO_DB = db;
  await exec((c) => c.run(`EXPORT DATABASE '${dir.replace(/'/g, "''")}' (FORMAT parquet, COMPRESSION zstd)`));
  await closeStore();
  const all = fs
    .readdirSync(backupsDir(), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  for (const old of all.slice(0, Math.max(0, all.length - KEEP_BACKUPS))) {
    fs.rmSync(path.join(backupsDir(), old), { recursive: true, force: true });
  }
  return dir;
}

// ------------------------------------------------------------------ main

async function main() {
  const startedAt = new Date();
  const runId = startedAt.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const live = liveDbPath();
  const lock = acquireLock(paths.lock, { pid: process.pid, runId, startedAt: startedAt.toISOString(), trigger });
  if (!lock.ok) {
    const msg = `a refresh is already running (run ${lock.holder.runId}, pid ${lock.holder.pid}, started ${lock.holder.startedAt})`;
    if (json) process.stdout.write(`${JSON.stringify({ type: "busy", holder: lock.holder, message: msg })}\n`);
    else console.error(msg);
    process.exit(2);
  }
  logFd = fs.openSync(paths.log, "w");
  const steps = STEPS.filter(selected);
  emit({ type: "start", runId, trigger, steps: steps.map((s) => ({ id: s.id, label: s.label, kind: s.kind, optional: !!s.optional })) });

  let status = "failed";
  try {
    if (!fs.existsSync(live)) {
      throw new Error(`no database at ${live}: run \`npm run db:import -- --from-git\` first (see README)`);
    }
    for (const f of [paths.work, `${paths.work}.wal`]) fs.rmSync(f, { force: true });
    fs.copyFileSync(live, paths.work, fs.constants.COPYFILE_FICLONE);
    if (fs.existsSync(`${live}.wal`)) fs.copyFileSync(`${live}.wal`, `${paths.work}.wal`);

    const results: StepResult[] = [];
    for (const step of steps) results.push(await runStep(step, paths.work));

    const hard = results.filter((r) => r.status === "failed" && !r.optional);
    const soft = results.filter((r) => r.status === "failed" && r.optional);
    status = hard.length ? "partial" : soft.length ? "ok-with-warnings" : "ok";

    emit({ type: "phase", text: "Saving: recording the run, compacting, backing up, swapping in…" });
    const tFinish = Date.now();
    const tail = results.map((r) => `${r.id}: ${r.status}${r.summary ? ` — ${r.summary}` : ""}`).join("\n");
    const through = await record(paths.work, runId, startedAt, status, results, tail);
    await compact(paths.work, paths.compact);
    const backupDir = noBackup ? null : await backup(paths.compact, runId);
    fs.renameSync(paths.compact, live);
    for (const f of [`${live}.wal`, paths.work, `${paths.work}.wal`]) fs.rmSync(f, { force: true });
    const size = fs.statSync(live).size;
    emit({
      type: "phase",
      text: `Saved in ${fmtMs(Date.now() - tFinish)}: ${(size / 1024 / 1024).toFixed(1)} MB` +
        (backupDir ? `, backup ${path.relative(process.cwd(), backupDir)}` : ""),
    });
    emit({
      type: "done",
      runId,
      status,
      ms: Date.now() - startedAt.getTime(),
      through,
      failed: [...hard, ...soft].map((r) => r.id),
      dbBytes: size,
    });
  } catch (err) {
    for (const f of [paths.work, `${paths.work}.wal`, paths.compact, `${paths.compact}.wal`]) fs.rmSync(f, { force: true });
    emit({ type: "done", runId, status: "failed", ms: Date.now() - startedAt.getTime(), error: String((err as Error).message ?? err) });
  } finally {
    if (logFd !== null) fs.closeSync(logFd);
    releaseLock(paths.lock, runId);
  }
  process.exit(status === "failed" ? 1 : 0);
}

main();
