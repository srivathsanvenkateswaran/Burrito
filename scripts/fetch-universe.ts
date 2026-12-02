/**
 * Daily snapshots of the largest coins by circulating market cap, for the
 * market-wide aggregates (see scripts/lib/universe.ts).
 * Run: `npm run data:universe` (incremental) or `-- --full` (rebuild).
 *
 * Source: Coin Metrics community API (free, no key; CC BY-NC 4.0), every
 * asset with a daily CapMrktEstUSD (~860), plus PriceUSD. CapMrktEstUSD
 * starts on 2019-06-22; earlier days (back to 2018-08-01, needed for the
 * 90-day and 20-week lookbacks of the 2019 index values) are backcast as
 * price × the coin's first estimated supply (lib/circulatingMcap.ts).
 *
 * Incremental run: one catalog call plus ~9 calls for the last 35 days of
 * every asset (35 days so the stablecoin/derivative tests have a month of
 * prices), then the last REBUILD_DAYS snapshots are rebuilt, which also
 * picks up Coin Metrics' late revisions. A full rebuild is ~140 calls
 * (~4 minutes at the polite rate). Requests are spaced DELAY_MS apart and a
 * 429 waits out the window (community limit ~10 requests / 6 s per IP).
 *
 * Output: data/raw/universe/top.json, one snapshot per line:
 *   ["YYYY-MM-DD", [[id, priceUSD, mcap $M], …]]   largest first
 */
import fs from "node:fs";
import path from "node:path";
import { circulatingMcap, type CmMcapRow } from "./lib/circulatingMcap";
import { lastClosedUtcDate, toUtcDate } from "./lib/marketData";
import {
  buildSnapshot,
  classifyCoin,
  parseUniverse,
  UNIVERSE_SIZE,
  UNIVERSE_START,
  type CoinClass,
  type Snapshot,
  type UniverseEntry,
} from "./lib/universe";

const BASE = "https://community-api.coinmetrics.io/v4";
const DELAY_MS = 700;
const UPDATE_DAYS = 35;
const REBUILD_DAYS = 10;
const FILE = path.join(process.cwd(), "data", "raw", "universe", "top.json");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let requests = 0;

interface CatalogBody {
  data: { asset: string; metrics?: { metric: string; frequencies?: { frequency: string }[] }[] }[];
}
interface TimeseriesBody {
  data: { asset: string; time: string; CapMrktEstUSD?: string | null; PriceUSD?: string | null }[];
  next_page_url?: string;
}

async function getJson<T>(url: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    if (requests > 0) await sleep(DELAY_MS);
    requests++;
    const res = await fetch(url, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (burrito)" } });
    if (res.status === 429 && attempt < 4) {
      await sleep(6000);
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url.slice(0, 160)}`);
    return (await res.json()) as T;
  }
}

function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Every asset with community daily CapMrktEstUSD. */
async function catalog(): Promise<string[]> {
  const body = await getJson<CatalogBody>(`${BASE}/catalog-v2/asset-metrics?metrics=CapMrktEstUSD&page_size=10000`);
  return body.data
    .filter((a) =>
      a.metrics?.some((m) => m.metric === "CapMrktEstUSD" && m.frequencies?.some((f) => f.frequency === "1d")),
    )
    .map((a) => a.asset)
    .sort();
}

async function fetchRows(assets: string[], start: string, batchSize: number): Promise<Map<string, CmMcapRow[]>> {
  const out = new Map<string, CmMcapRow[]>();
  const today = toUtcDate(Date.now());
  for (let i = 0; i < assets.length; i += batchSize) {
    const batch = assets.slice(i, i + batchSize);
    let url: string | undefined =
      `${BASE}/timeseries/asset-metrics?assets=${batch.map(encodeURIComponent).join(",")}` +
      `&metrics=CapMrktEstUSD,PriceUSD&frequency=1d&start_time=${start}&page_size=10000&paging_from=start` +
      `&ignore_unsupported_errors=true&ignore_forbidden_errors=true`;
    while (url) {
      const body: TimeseriesBody = await getJson<TimeseriesBody>(url);
      for (const r of body.data) {
        const date = r.time.slice(0, 10);
        if (date >= today) continue;
        let rows = out.get(r.asset);
        if (!rows) out.set(r.asset, (rows = []));
        rows.push({
          date,
          est: r.CapMrktEstUSD == null ? null : Number(r.CapMrktEstUSD),
          cur: null,
          price: r.PriceUSD == null ? null : Number(r.PriceUSD),
        });
      }
      url = body.next_page_url;
    }
    process.stdout.write(`  ${Math.min(i + batchSize, assets.length)}/${assets.length} assets, ${requests} requests\r`);
  }
  process.stdout.write("\n");
  return out;
}

function readStored(): Snapshot[] | null {
  if (!fs.existsSync(FILE)) return null;
  return parseUniverse(JSON.parse(fs.readFileSync(FILE, "utf8")));
}

function write(snaps: Snapshot[], excluded: Record<Exclude<CoinClass, "coin">, string[]>): void {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const head = {
    source: "Coin Metrics community API: CapMrktEstUSD (backcast from PriceUSD before 2019-06-22) and PriceUSD",
    url: "https://docs.coinmetrics.io/api/v4",
    license: "CC BY-NC 4.0 (Coin Metrics community data)",
    size: UNIVERSE_SIZE,
    columns: ["id", "priceUsd", "mcapUsdMillions"],
    updatedAt: new Date().toISOString(),
    excluded,
  };
  const body = snaps.map((s) => JSON.stringify(s)).join(",\n");
  fs.writeFileSync(FILE, `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "rows": [\n${body}\n  ]\n}\n`);
}

async function main() {
  const full = process.argv.includes("--full");
  const stored = full ? null : readStored();
  const cutoff = lastClosedUtcDate();
  const lastStored = stored?.at(-1)?.[0];
  if (lastStored && lastStored >= cutoff) {
    // Still rebuild the tail: Coin Metrics fills the newest day asset by asset.
    console.log(`universe: stored through ${lastStored}; refreshing the last ${REBUILD_DAYS} days.`);
  }
  const fetchFrom = lastStored ? shiftDate(lastStored, -UPDATE_DAYS) : UNIVERSE_START;
  const rebuildFrom = lastStored ? shiftDate(lastStored, -(REBUILD_DAYS - 1)) : UNIVERSE_START;

  const assets = await catalog();
  console.log(`universe: ${assets.length} assets with CapMrktEstUSD; fetching from ${fetchFrom}…`);
  const raw = await fetchRows(assets, fetchFrom, lastStored ? 100 : 40);

  const prices = new Map<string, Map<string, number>>();
  for (const [id, rows] of raw) {
    prices.set(id, new Map(rows.filter((r) => r.price && r.price > 0).map((r) => [r.date, r.price!])));
  }
  const excluded: Record<Exclude<CoinClass, "coin">, string[]> = { stable: [], derivative: [] };
  const byDate = new Map<string, UniverseEntry[]>();
  for (const [id, rows] of raw) {
    rows.sort((a, b) => a.date.localeCompare(b.date));
    const cls = classifyCoin(
      id,
      rows.filter((r) => r.price && r.price > 0).map((r) => ({ date: r.date, price: r.price! })),
      prices,
    );
    if (cls !== "coin") {
      if (rows.some((r) => r.est)) excluded[cls].push(id);
      continue;
    }
    const px = prices.get(id)!;
    for (const { date, mcap } of circulatingMcap(rows)) {
      const price = px.get(date);
      if (date < rebuildFrom || date > cutoff || !price) continue;
      let day = byDate.get(date);
      if (!day) byDate.set(date, (day = []));
      day.push({ id, price, mcap });
    }
  }

  // Coin Metrics publishes the newest day asset by asset: one of the last
  // few days with far fewer coins than the week before it is left for the
  // next run.
  const dates = [...byDate.keys()].sort();
  const recent = shiftDate(cutoff, -3);
  const fresh: Snapshot[] = [];
  dates.forEach((date, i) => {
    const day = byDate.get(date)!;
    const before = Math.max(0, ...dates.slice(Math.max(0, i - 7), i).map((d) => byDate.get(d)!.length));
    if (!day.some((e) => e.id === "btc") || (date >= recent && day.length < 0.9 * before)) {
      console.warn(`universe: ${date} has ${day.length} of ~${before} coins so far; skipped until complete.`);
      return;
    }
    fresh.push(buildSnapshot(date, day));
  });
  if (fresh.length === 0) throw new Error("universe: no complete days fetched");

  const merged = new Map((stored ?? []).map((s) => [s[0], s]));
  for (const s of fresh) merged.set(s[0], s);
  const snaps = [...merged.values()].sort((a, b) => a[0].localeCompare(b[0]));
  for (const k of Object.keys(excluded) as (keyof typeof excluded)[]) excluded[k].sort();
  write(snaps, excluded);
  const last = snaps.at(-1)!;
  const total = last[1].reduce((s, c) => s + c[2], 0);
  console.log(
    `universe: ${snaps.length} days (${snaps[0][0]} → ${last[0]}), rebuilt ${fresh.length}; ` +
      `${last[0]} top ${last[1].length} = $${(total / 1e3).toFixed(1)}B ex-stables; ` +
      `excluded ${excluded.stable.length} stablecoins, ${excluded.derivative.length} derivatives; ${requests} requests`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
