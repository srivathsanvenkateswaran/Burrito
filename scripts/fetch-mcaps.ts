/**
 * Daily circulating-supply market caps from the Coin Metrics Community API:
 * CapMrktEstUSD, backcast before it starts (2019-06-22) from CapMrktCurUSD or
 * PriceUSD — see lib/circulatingMcap.ts for why CapMrktCurUSD alone overstated
 * XRP, LINK, XLM, SHIB and UNI. Full refetch every run (idempotent,
 * cron-friendly): assets are batched ~10 per request, pages followed
 * sequentially with a polite delay to stay under the community rate limit
 * (~10 req / 6 s per IP).
 *
 * A registry entry may list several Coin Metrics ids (POL and the MATIC it
 * replaced); the first is backcast, the others only add their estimated
 * days, so a migration is not counted twice.
 *
 * Output: data/raw/mcap/<registry id>.json
 *   { updatedAt, rows: [{ date, mcap }] }  ascending, whole USD,
 *   excluding today's (UTC) still-forming value.
 */
import fs from "node:fs";
import path from "node:path";
import { toUtcDate } from "./lib/marketData";
import { ASSETS, coinMetricsIds } from "./lib/assets";
import { circulatingMcap, sumByDate, type CmMcapRow } from "./lib/circulatingMcap";

const API = "https://community-api.coinmetrics.io/v4/timeseries/asset-metrics";
const BATCH_SIZE = 10;
const DELAY_MS = 700; // ~8.5 req / 6 s, under the ~10 req / 6 s community limit

let requestCount = 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson(url: string): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (burrito)" },
    });
    requestCount++;
    if (res.status === 429 && attempt < 3) {
      await sleep(6000); // rate-limited: wait out the window and retry
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
    return res.json();
  }
}

function write(id: string, rows: { date: string; mcap: number }[]) {
  const file = path.join(process.cwd(), "data", "raw", "mcap", `${id}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ updatedAt: new Date().toISOString(), rows }));
}

const num = (v: unknown): number | null => (v == null ? null : Number(v));

/** Full daily Est/Cur/Price history for one batch of coinmetrics ids. */
async function fetchBatch(cmIds: string[]): Promise<Map<string, CmMcapRow[]>> {
  const byAsset = new Map<string, CmMcapRow[]>(cmIds.map((id) => [id, []]));
  const today = toUtcDate(Date.now());
  let url: string | undefined =
    `${API}?assets=${cmIds.join(",")}&metrics=CapMrktEstUSD,CapMrktCurUSD,PriceUSD&frequency=1d` +
    `&page_size=10000&paging_from=start&ignore_unsupported_errors=true&ignore_forbidden_errors=true`;
  while (url) {
    const body = await getJson(url);
    for (const r of body.data as any[]) {
      const date = (r.time as string).slice(0, 10);
      if (date >= today) continue; // skip today's partial value
      byAsset.get(r.asset)?.push({
        date,
        est: num(r.CapMrktEstUSD),
        cur: num(r.CapMrktCurUSD),
        price: num(r.PriceUSD),
      });
    }
    url = body.next_page_url;
    if (url) await sleep(DELAY_MS);
  }
  return byAsset;
}

async function main() {
  const covered = ASSETS.filter((a) => coinMetricsIds(a).length > 0);
  const ids = [...new Set(covered.flatMap(coinMetricsIds))];
  const byCm = new Map<string, CmMcapRow[]>();
  let failures = 0;
  const batches = Math.ceil(ids.length / BATCH_SIZE);
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE);
    try {
      for (const [id, rows] of await fetchBatch(batch)) byCm.set(id, rows);
    } catch (err) {
      failures++;
      console.error(`batch [${batch.join(",")}] failed:`, err);
    }
    if (i + BATCH_SIZE < ids.length) await sleep(DELAY_MS);
  }
  for (const a of covered) {
    const [primary, ...extra] = coinMetricsIds(a);
    if (!byCm.get(primary)?.length) {
      console.warn(`${a.id}: no rows returned (coinmetrics id '${primary}'); keeping the stored file`);
      continue;
    }
    const rows = sumByDate([
      circulatingMcap(byCm.get(primary)!),
      ...extra.map((id) => circulatingMcap(byCm.get(id) ?? [], { estOnly: true })),
    ]);
    if (rows.length === 0) {
      console.warn(`${a.id}: no market caps derived; keeping the stored file`);
      continue;
    }
    write(a.id, rows);
    console.log(`${a.id}: ${rows.length} rows (${rows[0].date} → ${rows.at(-1)!.date}), latest $${(rows.at(-1)!.mcap / 1e9).toFixed(2)}B`);
  }
  console.log(`done: ${requestCount} requests`);
  // partial failure is fine (stale files stay); total failure should fail the job
  if (failures > 0 && failures === batches) process.exit(1);
}

main();
