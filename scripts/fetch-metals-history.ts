/**
 * Long monthly history for gold and silver, from the World Bank Commodity
 * Price Data ("Pink Sheet"), monthly prices in nominal USD per troy ounce,
 * sheet "Monthly Prices", columns "Gold" and "Silver". Licence: CC BY 4.0.
 *
 * The daily series (data/raw/{gold,silver}/daily.json, Yahoo COMEX futures)
 * only starts on 2000-08-30, so the monthly-trend chart splices these
 * monthly averages in before that date to reach the 1970s bull market.
 * Each Pink Sheet value is the month's average price, not its last close.
 *
 * Gold was pegged at $35 until the London market split into a free and an
 * official tier in March 1968, so rows before 1968-04 are dropped (a flat
 * line has no trend and no RSI). The history before 2000 never changes, so
 * this is a one-off backfill, not part of the daily job.
 * Run: `npm run data:metals-history`.
 */
import fs from "node:fs";
import path from "node:path";
import { fetchWithUa, pinkSheetSeries } from "./lib/metalsHistory";

const URL =
  "https://thedocs.worldbank.org/en/doc/5d903e848db1d1b83e0ec8f744e55570-0350012021/related/CMO-Historical-Data-Monthly.xlsx";
const FIRST_MONTH = "1968-04";

async function main() {
  const buf = await fetchWithUa(URL);
  for (const [id, column] of [
    ["gold", "Gold"],
    ["silver", "Silver"],
  ] as const) {
    const rows = pinkSheetSeries(buf, column).filter((r) => r.month >= FIRST_MONTH);
    if (rows.length < 300) throw new Error(`${id}: only ${rows.length} monthly rows parsed`);
    const file = path.join(process.cwd(), "data", "raw", id, "monthly-history.json");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const body = rows.map((r) => `    ${JSON.stringify(r)}`).join(",\n");
    const head = JSON.stringify(
      {
        source: "World Bank Commodity Price Data (The Pink Sheet), Monthly Prices",
        url: URL,
        license: "CC BY 4.0",
        unit: "USD per troy ounce, monthly average",
        fetchedAt: new Date().toISOString(),
      },
      null,
      2,
    ).slice(0, -2);
    fs.writeFileSync(file, `${head},\n  "rows": [\n${body}\n  ]\n}\n`);
    console.log(`${id}: ${rows.length} months (${rows[0].month} → ${rows.at(-1)!.month})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
