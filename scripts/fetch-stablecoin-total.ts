/**
 * Total stablecoin market cap from DefiLlama → data/raw/stables/aggregate.json
 * ({updatedAt, rows: [{date, mcap}]}, one row per line). `mcap` is the sum of
 * `totalCirculatingUSD` across every peg type (USD, EUR, ...), i.e. every
 * stablecoin DefiLlama tracks, valued in dollars. Free, no key, daily since
 * 2017-11-29. Rows dated after the last closed UTC day are dropped.
 *
 * The tracked USDT/USDC/DAI caps in data/raw/mcap cover only ~85% of the
 * stablecoin market, so compute-assets.ts uses this file as the stablecoin
 * total (see scripts/lib/mcapAggregates.ts for how the two are combined).
 * On failure the previous file is left untouched and the exit code is 1; the
 * daily workflow runs this step with continue-on-error.
 * Run: `npm run data:stables-total`.
 */
import fs from "node:fs";
import path from "node:path";
import { lastClosedUtcDate, toUtcDate } from "./lib/marketData";

const URL = "https://stablecoins.llama.fi/stablecoincharts/all";
const OUT = path.join(process.cwd(), "data", "raw", "stables", "aggregate.json");

interface Point {
  date: string;
  totalCirculatingUSD?: Record<string, number>;
}

async function main() {
  const res = await fetch(URL, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`DefiLlama ${res.status} ${res.statusText}`);
  const body = (await res.json()) as Point[];
  if (!Array.isArray(body)) throw new Error("DefiLlama: unexpected payload");

  const cutoff = lastClosedUtcDate();
  const byDate = new Map<string, number>();
  for (const p of body) {
    const pegs = Object.values(p.totalCirculatingUSD ?? {}).filter((v) => Number.isFinite(v) && v > 0);
    const mcap = pegs.reduce((a, b) => a + b, 0);
    if (mcap <= 0) continue;
    const date = toUtcDate(Number(p.date) * 1000);
    if (date > cutoff) continue;
    byDate.set(date, Math.round(mcap));
  }
  const rows = [...byDate.entries()]
    .map(([date, mcap]) => ({ date, mcap }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (rows.length < 1000) throw new Error(`DefiLlama: only ${rows.length} rows parsed`);

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const head = JSON.stringify({ updatedAt: new Date().toISOString() }, null, 2).slice(0, -2);
  const lines = rows.map((r) => `    ${JSON.stringify(r)}`).join(",\n");
  fs.writeFileSync(OUT, `${head},\n  "rows": [\n${lines}\n  ]\n}\n`);
  const last = rows.at(-1)!;
  console.log(
    `stablecoin total: ${rows.length} rows (${rows[0].date} → ${last.date}, latest ${(last.mcap / 1e9).toFixed(2)}B)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
