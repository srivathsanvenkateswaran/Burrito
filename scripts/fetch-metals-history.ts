/**
 * Long history for gold and silver, before the Yahoo COMEX futures series
 * (data/raw/{gold,silver}/daily.json) begins on 2000-08-30. One-off backfill:
 * history before 2000 never changes, so this is not part of the daily job.
 * Run: `npm run data:metals-history`.
 *
 * 1. Monthly, gold and silver, 1968-04 →: World Bank Commodity Price Data
 *    ("Pink Sheet"), sheet "Monthly Prices", columns "Gold" and "Silver",
 *    nominal USD per troy ounce, monthly AVERAGES. Licence CC BY 4.0.
 *    → data/raw/{gold,silver}/monthly-history.json. Used by the
 *    monthly-trend chart before the daily series starts. Gold was pegged at
 *    $35 until March 1968, so earlier rows are dropped.
 *
 * 2. Daily, gold only, 1968-06-18 → 1998-12-30: Deutsche Bundesbank time
 *    series BBEX3.D.XAU.DEM.EA.AC.C01 (Frankfurt Stock Exchange gold fixing,
 *    DEM per kg of fine gold, first quoted 1968-06-18, discontinued at the
 *    end of 1998) converted with BBEX3.D.USD.DEM.AA.AC.000 (Frankfurt USD
 *    fixing, DEM per USD) to USD per troy ounce. Bundesbank statistics may be
 *    reused with the source named. → data/raw/gold/history-daily.json, and
 *    prepended to data/raw/gold/daily.json as close-only rows.
 *
 *    The London (LBMA/IBA) fixings are no longer freely redistributable:
 *    FRED removed GOLDAMGBD228NLBM / GOLDPMGBD228NLBM / SLVPRUSD in January
 *    2022 (ALFRED vintages included), and the Bundesbank's London-fix series
 *    (BBEX3.D.XAU.USD.EA.AC.C04/C05) no longer exist. No free daily source
 *    for 1999-01-04 → 2000-08-29 was found, so gold's daily series has a gap
 *    there; silver's daily series starts in 2000.
 *
 *    The seam: the Frankfurt fixing and the futures never overlap, so both are
 *    measured against the World Bank monthly average on the months each
 *    covers. If both sit within 1% of it, the series are joined as they are
 *    (no scaling); otherwise the script stops. The ratios are stored in the
 *    history file.
 */
import fs from "node:fs";
import path from "node:path";
import {
  fetchWithUa,
  goldUsdPerOz,
  levelVsReference,
  parseBundesbankCsv,
  pinkSheetSeries,
  prependHistory,
} from "./lib/metalsHistory";
import { readSeries, writeSeries } from "./lib/marketData";
import type { MonthClose } from "./lib/metals";

const PINK_SHEET_URL =
  "https://thedocs.worldbank.org/en/doc/5d903e848db1d1b83e0ec8f744e55570-0350012021/related/CMO-Historical-Data-Monthly.xlsx";
const FIRST_MONTH = "1968-04";
const BBK = "https://api.statistiken.bundesbank.de/rest/data/BBEX3";
const BBK_GOLD = "D.XAU.DEM.EA.AC.C01";
const BBK_USD = "D.USD.DEM.AA.AC.000";
/** Max allowed distance of either daily source from the World Bank monthly average. */
const SEAM_TOLERANCE = 0.01;

function writeWithHead(file: string, head: Record<string, unknown>, rows: unknown[]): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const body = rows.map((r) => `    ${JSON.stringify(r)}`).join(",\n");
  fs.writeFileSync(file, `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "rows": [\n${body}\n  ]\n}\n`);
}

async function bundesbank(key: string): Promise<string> {
  const url = `${BBK}/${key}?format=sdmx_csv&lang=en&startPeriod=1968-01-01&endPeriod=1999-12-31`;
  return (await fetchWithUa(url)).toString("utf8");
}

async function main() {
  // --- 1. World Bank monthly ------------------------------------------------
  const xlsx = await fetchWithUa(PINK_SHEET_URL);
  const monthly: Record<string, MonthClose[]> = {};
  for (const [id, column] of [
    ["gold", "Gold"],
    ["silver", "Silver"],
  ] as const) {
    const rows = pinkSheetSeries(xlsx, column).filter((r) => r.month >= FIRST_MONTH);
    if (rows.length < 300) throw new Error(`${id}: only ${rows.length} monthly rows parsed`);
    monthly[id] = rows;
    writeWithHead(
      path.join(process.cwd(), "data", "raw", id, "monthly-history.json"),
      {
        source: "World Bank Commodity Price Data (The Pink Sheet), Monthly Prices",
        url: PINK_SHEET_URL,
        license: "CC BY 4.0",
        unit: "USD per troy ounce, monthly average",
        fetchedAt: new Date().toISOString(),
      },
      rows,
    );
    console.log(`${id}: ${rows.length} months (${rows[0].month} → ${rows.at(-1)!.month})`);
  }

  // --- 2. Bundesbank daily gold -----------------------------------------------
  const goldDem = parseBundesbankCsv(await bundesbank(BBK_GOLD));
  const demPerUsd = parseBundesbankCsv(await bundesbank(BBK_USD));
  const history = goldUsdPerOz(goldDem, demPerUsd);
  if (history.length < 7000) throw new Error(`gold history: only ${history.length} daily rows`);

  const series = readSeries("gold");
  if (!series) throw new Error("gold: run data:backfill-equities -- --only gold first");
  const futures = series.rows.filter((r) => r.date >= "2000-01-01" && r.adjClose !== undefined);
  const firstFutures = futures[0]?.date;
  if (!firstFutures) throw new Error("gold: no futures rows in daily.json");

  const frankfurtVsWb = levelVsReference(history, monthly.gold);
  const futuresVsWb = levelVsReference(
    futures.map((r) => ({ date: r.date, value: r.close })),
    monthly.gold,
  );
  console.log(
    `gold seam: Frankfurt/WB median ${frankfurtVsWb?.toFixed(4)}, futures/WB median ${futuresVsWb?.toFixed(4)}`,
  );
  for (const [name, ratio] of [
    ["Frankfurt", frankfurtVsWb],
    ["futures", futuresVsWb],
  ] as const) {
    if (ratio === null || Math.abs(ratio - 1) > SEAM_TOLERANCE) {
      throw new Error(`gold seam: ${name} level vs World Bank is ${ratio}; refusing to splice unscaled`);
    }
  }

  writeWithHead(
    path.join(process.cwd(), "data", "raw", "gold", "history-daily.json"),
    {
      source:
        "Deutsche Bundesbank: BBEX3.D.XAU.DEM.EA.AC.C01 (Frankfurt Stock Exchange gold fixing, DEM per kg) ÷ BBEX3.D.USD.DEM.AA.AC.000 (Frankfurt USD fixing, DEM per USD) ÷ 32.1507466 oz/kg",
      url: `${BBK}/${BBK_GOLD}`,
      license: "Bundesbank statistics; reuse permitted with the source named",
      unit: "USD per troy ounce, daily fixing",
      seam: {
        historyEnds: history.at(-1)!.date,
        futuresStart: firstFutures,
        gapNote: "No free daily source found for 1999-01-04 → 2000-08-29; the daily series has a gap there.",
        frankfurtVsWorldBankMonthly: Number(frankfurtVsWb!.toFixed(4)),
        futuresVsWorldBankMonthly: Number(futuresVsWb!.toFixed(4)),
        scaling: "none: both sources are within 1% of the World Bank monthly average",
      },
      fetchedAt: new Date().toISOString(),
    },
    history,
  );

  const spliced = prependHistory(
    history,
    series.rows.filter((r) => r.date >= firstFutures),
  );
  writeSeries({ ...series, updatedAt: new Date().toISOString(), rows: spliced as typeof series.rows }, "gold");
  console.log(
    `gold: ${history.length} Frankfurt rows (${history[0].date} → ${history.at(-1)!.date}) + ${spliced.length - history.length} futures rows from ${firstFutures}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
