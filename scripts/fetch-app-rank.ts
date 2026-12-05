/**
 * Daily snapshot of the Coinbase app's rank in Apple's US App Store charts,
 * from Apple's public RSS chart feeds (free, no key). The feeds only show the
 * current chart, so history exists only from the first run onward; this
 * script appends one row per UTC day to raw/social/coinbase-app-rank.
 *
 *   tsx scripts/fetch-app-rank.ts
 *
 * Rows: { date, finance, overall } where `finance` is the rank among free
 * Finance apps (top 100) and `overall` the rank among all free apps (top 100);
 * null means outside the top 100.
 */
import { loadDataset, upsertSeriesRows } from "./lib/io";

/** Coinbase: Buy Crypto & Stocks. */
export const COINBASE_APP_ID = "886427730";

const FEEDS = {
  finance: "https://itunes.apple.com/us/rss/topfreeapplications/limit=100/genre=6015/json",
  overall: "https://itunes.apple.com/us/rss/topfreeapplications/limit=100/json",
} as const;

export interface RankRow {
  date: string;
  finance: number | null;
  overall: number | null;
}

/** 1-based position of `appId` in an iTunes RSS chart feed, or null if absent. */
export function rankInFeed(feed: unknown, appId: string): number | null {
  const entries = (feed as { feed?: { entry?: { id?: { attributes?: { "im:id"?: string } } }[] } })?.feed?.entry;
  if (!Array.isArray(entries)) throw new Error("unexpected feed shape");
  const i = entries.findIndex((e) => e?.id?.attributes?.["im:id"] === appId);
  return i === -1 ? null : i + 1;
}

/** Replace or append today's row, keeping rows sorted by date. */
export function upsertRow(rows: RankRow[], row: RankRow): RankRow[] {
  return [...rows.filter((r) => r.date !== row.date), row].sort((a, b) => a.date.localeCompare(b.date));
}

async function rank(url: string): Promise<number | null> {
  const res = await fetch(url, { headers: { "User-Agent": "burrito-data-fetch" } });
  if (!res.ok) throw new Error(`${res.status}`);
  return rankInFeed(await res.json(), COINBASE_APP_ID);
}

async function main() {
  const key = "raw/social/coinbase-app-rank";
  const prev: RankRow[] = (await loadDataset<{ rows: RankRow[] }>(key))?.rows ?? [];
  const row: RankRow = { date: new Date().toISOString().slice(0, 10), finance: await rank(FEEDS.finance), overall: await rank(FEEDS.overall) };
  const rows = upsertRow(prev, row);
  // Only today's snapshot is new; upsert it into the stored history.
  await upsertSeriesRows(key, [{ ...row }], {
    updatedAt: new Date().toISOString(),
    appId: COINBASE_APP_ID,
    source: "Apple iTunes RSS top free apps (US)",
  });
  console.log(`coinbase app rank ${row.date}: finance ${row.finance ?? ">100"}, overall ${row.overall ?? ">100"} (${rows.length} days stored)`);
}

if (process.argv[1]?.endsWith("fetch-app-rank.ts")) main();
