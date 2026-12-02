/**
 * Daily snapshot of the Coinbase app's rank in Apple's US App Store charts,
 * from Apple's public RSS chart feeds (free, no key). The feeds only show the
 * current chart, so history exists only from the first run onward; this
 * script appends one row per UTC day to data/raw/social/coinbase-app-rank.json.
 *
 *   tsx scripts/fetch-app-rank.ts
 *
 * Rows: { date, finance, overall } where `finance` is the rank among free
 * Finance apps (top 100) and `overall` the rank among all free apps (top 100);
 * null means outside the top 100.
 */
import fs from "node:fs";
import path from "node:path";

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
  const file = path.join(process.cwd(), "data", "raw", "social", "coinbase-app-rank.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const prev: RankRow[] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).rows : [];
  const row: RankRow = { date: new Date().toISOString().slice(0, 10), finance: await rank(FEEDS.finance), overall: await rank(FEEDS.overall) };
  const rows = upsertRow(prev, row);
  fs.writeFileSync(
    file,
    JSON.stringify({ updatedAt: new Date().toISOString(), appId: COINBASE_APP_ID, source: "Apple iTunes RSS top free apps (US)", rows }),
  );
  console.log(`coinbase app rank ${row.date}: finance ${row.finance ?? ">100"}, overall ${row.overall ?? ">100"} (${rows.length} days stored)`);
}

if (process.argv[1]?.endsWith("fetch-app-rank.ts")) main();
