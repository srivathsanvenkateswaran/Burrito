/**
 * Calibration against published reference values (ITC chart tooltips,
 * on-screen readings and TradingView measurements recorded in the parity
 * audit). Each `describe` block is one formula; the fixtures pin the formula
 * itself and the real-data checks assert that the repo's data reproduces the
 * reference within the audit's tolerance.
 *
 * Some values depend on a separate data fix (BTC history before 2017-08-17
 * moving from blockchain.info daily averages, which carry each price one day
 * late, to Coin Metrics' reference rate). Those checks are marked
 * "expected after the data fix" and skip themselves until the raw data shows
 * the fix (the 2013 top close sitting on 2013-12-04 rather than 12-05).
 * Real data comes from the local database (tests/helpers/data.ts).
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { recordCalibration } from "./helpers/calibration";
import { mvrvZSeries } from "../scripts/lib/mvrvZ";
import {
  daysSinceThreshold,
  intradayDrawdown,
  runningRoi,
  weekCloseFlags,
  weeklyMa,
  ytdPaths,
} from "../scripts/lib/seriesMath";
import { daysToMultipleByDate, eventRoiByDate } from "../scripts/lib/metrics";
import { ASSETS } from "../scripts/lib/assets";
import { cycleDrawdownStats } from "../src/lib/cycleStats";
import { averagePaths } from "../src/lib/overlayStats";
import { benchmarkRatio } from "../src/lib/returnSpecs";
import { SKIP_NO_DB, json, loadRealData } from "./helpers/data";

const ready = loadRealData([
  "raw/",
  "metrics/btc/",
  "metrics/eth/",
  "metrics/gold/",
  "metrics/spx/",
  "metrics/onchain-btc",
  "metrics/mcap-aggregates",
]);
const near = (actual: number, expected: number, tol: number, what = "") =>
  recordCalibration(__filename, what, actual, expected) ??
  assert.ok(Math.abs(actual - expected) <= tol, `${what} ${actual} is not within ${tol} of ${expected}`);

type Bar = { date: string; open: number; high: number; low: number; close: number };
const rawRows = (id: string): Bar[] => json("raw", id, "daily.json").rows;
const valueOn = <T extends { date: string }>(rows: T[], date: string): T => {
  const r = rows.find((x) => x.date === date);
  assert.ok(r, `no row on ${date}`);
  return r;
};

/** True once BTC's pre-2017 history carries each close on its own date (2013 top close on 12-04). */
function btcHistoryFixed(): boolean {
  const btc = rawRows("btc");
  const c = (d: string) => btc.find((r) => r.date === d)?.close ?? 0;
  return c("2013-12-04") > c("2013-12-05");
}
const afterDataFix = (): string | false =>
  btcHistoryFixed() ? false : "expected after the data fix: pre-2017 BTC closes are still dated one day late";

// ---------------------------------------------------------------------------

describe("math batch: MVRV Z-score = (MC − RC) / σ(MC)", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: σ is the expanding population σ of market cap, not of the gap", () => {
    // mcaps 10, 20, 30 → σ at row 3 = sqrt(200/3); gap 30 − 15 = 15
    const z = mvrvZSeries([
      { mcap: 10, rcap: 10 },
      { mcap: 20, rcap: 10 },
      { mcap: 30, rcap: 15 },
    ]);
    assert.equal(z[0], null); // σ = 0 on the first row
    near(z[1]!, 10 / 5, 1e-12); // σ(10, 20) = 5
    near(z[2]!, 15 / Math.sqrt(200 / 3), 1e-12);
  });

  test("reproduces ITC's latest readings from Coin Metrics data", () => {
    const rows = json("raw", "onchain", "btc.json").rows as { date: string; CapMrktCurUSD: number | null; CapMVRVCur: number | null }[];
    const usable = rows.filter((r) => r.CapMrktCurUSD && r.CapMVRVCur);
    const z = mvrvZSeries(usable.map((r) => ({ mcap: r.CapMrktCurUSD, rcap: r.CapMrktCurUSD! / r.CapMVRVCur! })));
    const at = (d: string) => z[usable.findIndex((r) => r.date === d)]!;
    near(at("2026-11-12"), 0.565, 0.005, "2026-11-12 (ITC Latest 0.565)");
    near(at("2026-05-24"), 0.757, 0.005, "2026-05-24 (ITC tooltip 0.757)");
    near(at("2026-11-17"), 0.37, 0.005, "2026-11-17 (ITC Latest 0.370)");
    near(at("2026-11-19"), 0.274, 0.002, "2026-11-19 (ITC 0.274)");
  });

  test("the published onchain-btc.json carries the corrected values", () => {
    const rows = json("metrics", "onchain-btc.json").rows as { date: string; mvrvZ: number | null }[];
    near(valueOn(rows, "2026-11-12").mvrvZ!, 0.565, 0.005);
    near(valueOn(rows, "2026-11-19").mvrvZ!, 0.274, 0.002);
    // cycle-top magnitudes on the corrected scale (ITC axis): 2013-04 ≈ 10.7, 2017-12 ≈ 10.1
    near(Math.max(...rows.filter((r) => r.date.startsWith("2013")).map((r) => r.mvrvZ ?? -Infinity)), 10.66, 0.05);
    near(Math.max(...rows.filter((r) => r.date.startsWith("2017")).map((r) => r.mvrvZ ?? -Infinity)), 10.09, 0.05);
  });
});

// ---------------------------------------------------------------------------

describe("math batch: YTD base = last close on or before 1 January", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: an equity year is based on the prior year's last close, crypto on its 1 Jan close", () => {
    const equity = ytdPaths([
      { date: "2017-12-28", close: 90 },
      { date: "2017-12-29", close: 100 },
      { date: "2018-01-02", close: 110 },
      { date: "2018-01-03", close: 95 },
    ]);
    assert.deepEqual(equity[1].points.map((p) => [p.md, Number(p.pct.toFixed(6))]), [
      ["01-01", 0],
      ["01-02", 10],
      ["01-03", -5],
    ]);
    // the first year has nothing earlier and starts from its own first close
    assert.equal(equity[0].points[0].pct, 0);
    const crypto = ytdPaths([
      { date: "2025-12-31", close: 100 },
      { date: "2026-01-01", close: 120 },
      { date: "2026-01-02", close: 132 },
    ]);
    assert.deepEqual(crypto[1].points.map((p) => [p.md, Number(p.pct.toFixed(6))]), [
      ["01-01", 0],
      ["01-02", 10],
    ]);
  });

  test("a year after a gap of more than a year starts from its own first close", () => {
    const y = ytdPaths([
      { date: "1998-12-30", close: 100 },
      { date: "2000-08-30", close: 200 },
      { date: "2000-08-31", close: 210 },
    ]);
    assert.equal(y[1].points[0].md, "08-30");
    near(y[1].points[1].pct, 5, 1e-9);
  });

  test("NDX 2018 and 2026 reproduce ITC's tooltips", () => {
    const years = ytdPaths(rawRows("ndx"));
    const at = (year: number, md: string) => 1 + years.find((y) => y.year === year)!.points.find((p) => p.md === md)!.pct / 100;
    near(at(2018, "12-24"), 0.922, 0.002, "2018-12-24");
    near(at(2018, "10-05"), 1.156, 0.002, "2018-10-05 (ITC 1.16)");
    near(at(2018, "10-24"), 1.062, 0.002, "2018-10-24");
    near(at(2018, "12-13"), 1.058, 0.002, "2018-12-13 (ITC 1.06)");
    near(at(2026, "11-20"), 0.991, 0.002, "2026-11-20");
  });

  test("SPX's 2026 base is the 2025-12-31 close (ITC 1.024 at the live 7,006)", () => {
    const spx = rawRows("spx");
    const years = ytdPaths(spx);
    const y2026 = years.find((y) => y.year === 2026)!;
    const base = valueOn(spx, "2025-12-31").close;
    near(7006 / base, 1.0235, 0.0005);
    const jan2 = valueOn(spx, "2026-01-02").close;
    near(y2026.points.find((p) => p.md === "01-02")!.pct, (jan2 / base - 1) * 100, 1e-9);
  });

  test("BTC keeps its 1 January close base and reproduces ITC's 2026 tooltips", () => {
    const btc = rawRows("btc");
    const y = ytdPaths(btc).find((x) => x.year === 2026)!;
    const base = valueOn(btc, "2026-01-01").close;
    near(y.points.find((p) => p.md === "11-27")!.pct, (valueOn(btc, "2026-11-27").close / base - 1) * 100, 1e-9);
    // ITC tooltips: 0.868 on 05-24 (Kx7sy1Evczk #24), 0.768 on 11-13
    // (7XTLBzDzOHA #14). ITC's live 0.655 at 58,117.17 implies a base of
    // 88,728; the Coin Metrics 1 Jan close is 88,684 (−0.05%; Binance's,
    // used before, 88,839, +0.13%). ±0.001 = the 3-decimal display (±0.0005)
    // plus that 0.05% base gap on a ~0.87 multiple (0.0004).
    const at = (md: string) => 1 + y.points.find((p) => p.md === md)!.pct / 100;
    near(at("05-24"), 0.868, 0.001, "05-24");
    near(at("11-13"), 0.768, 0.001, "11-13");
  });
});

// ---------------------------------------------------------------------------

describe("math batch: cycle peaks and troughs are the highest and lowest closes", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("BTC's canonical peaks are the top closes, not the intraday highs", () => {
    const btc = ASSETS.find((a) => a.id === "btc")!;
    assert.deepEqual(btc.cycles!.peaks, ["2011-06-08", "2013-12-04", "2017-12-17", "2021-11-08", "2025-10-06"]);
  });

  test("fixture: a canonical peak two days after the top close snaps back to it", () => {
    const rows = [
      { date: "2021-11-06", close: 61 },
      { date: "2021-11-08", close: 67 }, // highest close
      { date: "2021-11-10", close: 64 }, // canonical (intraday high) date
      { date: "2021-12-01", close: 50 },
      { date: "2022-11-21", close: 16 }, // bottom
      { date: "2023-01-01", close: 17 },
    ];
    const [c] = cycleDrawdownStats(rows, ["2021-11-10"], ["2022-11-21"]);
    assert.equal(c.peakDate, "2021-11-08");
    assert.equal(c.peakPrice, 67);
    assert.equal(c.weeksToTrough, 54);
  });

  test("the snap never reaches back past the previous cycle's trough", () => {
    const rows = [
      { date: "2020-01-01", close: 100 },
      { date: "2020-01-03", close: 10 }, // trough of cycle 1
      { date: "2020-01-05", close: 120 }, // recovery
      { date: "2020-01-08", close: 90 }, // canonical peak 2, lower than 01-05
      { date: "2020-01-20", close: 30 },
      { date: "2020-02-20", close: 130 },
    ];
    const c = cycleDrawdownStats(rows, ["2020-01-01", "2020-01-08"], ["2020-01-03", "2020-01-20"]);
    assert.equal(c[1].peakDate, "2020-01-05");
  });

  test("BTC bear lengths: 2017 → 52 weeks, 2021 → 54.0 weeks (from 2021-11-08)", () => {
    const btc = json("metrics", "btc", "daily.json").rows as { date: string; close: number }[];
    const d = json("metrics", "btc", "distributions.json");
    const cycles = cycleDrawdownStats(btc, d.cyclePeaks, d.cycleBottoms);
    const byYear = (y: string) => cycles.find((c) => c.peakDate.startsWith(y))!;
    assert.equal(byYear("2021").peakDate, "2021-11-08");
    assert.equal(byYear("2021").weeksToTrough, 54);
    near(byYear("2021").drawdownPct, -76.6, 0.05);
    near(byYear("2017").weeksToTrough, 52, 0.15);
    near(byYear("2013").weeksToTrough, 59, 1); // Ben: "about 59 weeks"
  });

  test("BTC 2013 peak lands on 2013-12-04", { skip: afterDataFix() }, () => {
    const btc = json("metrics", "btc", "daily.json").rows as { date: string; close: number }[];
    const d = json("metrics", "btc", "distributions.json");
    const c = cycleDrawdownStats(btc, d.cyclePeaks, d.cycleBottoms).find((x) => x.peakDate.startsWith("2013"))!;
    assert.equal(c.peakDate, "2013-12-04");
    assert.equal(c.troughDate, "2015-01-14");
  });
});

// ---------------------------------------------------------------------------

describe("math batch: cycle-overlay averages are arithmetic with population σ", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: mean and population σ of the multiples", () => {
    const avg = averagePaths(
      [
        [{ day: 0, value: 0.6 }],
        [{ day: 0, value: 0.8 }],
        [{ day: 0, value: 1.0 }],
      ],
      "multiple",
    );
    near(avg[0].mean, 0.8, 1e-12);
    const sd = Math.sqrt(((0.2 ** 2) * 2) / 3);
    near(avg[0].lo, 0.8 - sd, 1e-12);
    near(avg[0].hi, 0.8 + sd, 1e-12);
  });

  /** Peak paths for 2013, 2017 and 2021 as multiples, from BTC closes. */
  function peakAverage(rows: { date: string; close: number }[]) {
    const peaks = ["2013-12-04", "2017-12-17", "2021-11-08", "2025-10-06"];
    const paths = eventRoiByDate(rows, peaks, 1460)
      .slice(0, 3)
      .map((p) => p.points.map((q) => ({ day: q.day, value: 1 + q.pct / 100 })));
    const avg = averagePaths(paths, "multiple");
    return (day: number) => avg.find((a) => a.day === day)!;
  }

  /**
   * ITC shows two decimals, so ±0.005 is display rounding. On top of that,
   * the 2017 path's base is the 2017-12-17 close: Coin Metrics 19,250.47,
   * CoinMarketCap (Yahoo BTC-USD) 19,140.80, Binance 18,860.02. ITC's other
   * BTC headers agree with CoinMarketCap's closes to ≤0.01% (2026 YTD base
   * 88,728 vs 88,731.98; 1y base 90,384 vs 90,394.31), so the 0.57% CM–CMC
   * gap on that one day is a source difference. Swapping it in moves each
   * statistic by: 420 mean +0.0003, lo +0.0007; 1061 mean +0.0017, lo
   * +0.0010, hi +0.0024. Each tolerance is 0.005 plus that shift, rounded up.
   */
  const ITC_PEAK_AVG: [number, "mean" | "lo" | "hi", number, number][] = [
    [420, "mean", 0.22, 0.006],
    [420, "lo", 0.19, 0.006],
    [420, "hi", 0.24, 0.005],
    [427, "hi", 0.25, 0.01], // 0.2427 with either close: ITC's band is wider here
    [1061, "mean", 0.8, 0.007],
    [1061, "lo", 0.67, 0.006],
    [1061, "hi", 0.93, 0.008],
  ];

  test("ITC's peak average: 0.22 (0.19–0.24) at day 420, 0.80 (0.67–0.93) at day 1061", () => {
    const at = peakAverage(rawRows("btc"));
    for (const [day, k, ben, tol] of ITC_PEAK_AVG) near(at(day)[k], ben, tol, `day ${day} ${k}`);
  });

  test("the published event-roi.json gives ITC's day-1061 average", () => {
    const ev = json("metrics", "btc", "event-roi.json");
    const paths = ev.peaks
      .filter((p: { label: string }) => ["2013", "2017", "2021"].includes(p.label))
      .map((p: { points: { day: number; pct: number }[] }) => p.points.map((q) => ({ day: q.day, value: 1 + q.pct / 100 })));
    const a = averagePaths(paths, "multiple").find((x) => x.day === 1061)!;
    near(a.mean, 0.8, 0.007);
  });
});

// ---------------------------------------------------------------------------

describe("math batch: weekly moving averages from weekly closes", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: SMA and EMA on weekly closes, the open week using today's close", () => {
    // 2024-01-01 is a Monday; weeks close on Sundays 01-07, 01-14, 01-21
    const dates = Array.from({ length: 21 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10));
    const closes = dates.map((_, i) => (i < 7 ? 10 : i < 14 ? 20 : 30 + i));
    assert.deepEqual(weekCloseFlags(dates).flatMap((f, i) => (f ? [dates[i]] : [])), ["2024-01-07", "2024-01-14", "2024-01-21"]);
    const s2 = weeklyMa(dates, closes, 2, "sma");
    assert.equal(s2[6], null);
    assert.equal(s2[13], 15); // (10 + 20) / 2 at the week-2 close
    assert.equal(s2[14], (20 + closes[14]) / 2); // provisional week 3
    assert.equal(s2[20], (20 + closes[20]) / 2);
    const e2 = weeklyMa(dates, closes, 2, "ema");
    assert.equal(e2[13], 15); // seeded with the SMA
    const k = 2 / 3;
    near(e2[20]!, closes[20] * k + 15 * (1 - k), 1e-12);
  });

  test("fixture: an equity week closes on its last trading day", () => {
    // Mon 2024-01-01 … Fri 01-05, then Mon 01-08 … Thu 01-11 (holiday Friday)
    const dates = ["2024-01-01", "2024-01-02", "2024-01-05", "2024-01-08", "2024-01-11", "2024-01-15"];
    assert.deepEqual(weekCloseFlags(dates), [false, false, true, false, true, true]);
  });

  test("BTC 20W / 50W / 200W match TradingView's weekly values", () => {
    const rows = json("metrics", "btc", "daily.json").rows as { date: string; sma20w: number; sma50w: number; sma200w: number }[];
    near(valueOn(rows, "2023-06-25").sma200w / 26631.66 - 1, 0, 0.005, "200W 2023-06-25");
    near(valueOn(rows, "2026-03-15").sma200w / 58861.36 - 1, 0, 0.005, "200W 2026-03-15");
    // Week of 2026-11-02 (closes Sunday 11-08), read off Ben's TradingView
    // chart: 50W ≈ 75.5k, 20W ≈ 73.6k (j-JVi02_C88 #2, #28). ±0.15%: the
    // read is to 0.1k (±50, 0.07%), and moving the closes from Binance to
    // Coin Metrics alone shifted the 50W by 0.06% (75,535 → 75,488).
    near(valueOn(rows, "2026-11-08").sma50w / 75500 - 1, 0, 0.0015, "50W week of 11-02");
    near(valueOn(rows, "2026-11-08").sma20w / 73600 - 1, 0, 0.0015, "20W week of 11-02");
  });

  test("BTC: 32 weekly closes crossing below the 20W SMA (ITC metric analyzer)", () => {
    const rows = json("metrics", "btc", "daily.json").rows as { date: string; close: number; sma20w: number | null }[];
    const flags = weekCloseFlags(rows.map((r) => r.date));
    const weekly = rows.filter((_, i) => flags[i] && i < rows.length - 1);
    let n = 0;
    for (let i = 1; i < weekly.length; i++) {
      const a = weekly[i - 1];
      const b = weekly[i];
      if (a.sma20w !== null && b.sma20w !== null && a.close >= a.sma20w && b.close < b.sma20w) n++;
    }
    near(n, 32, 1, "cross-below count");
  });

  test("gold 200W SMA ≈ ITC's risk-0 level ($3,055.51), not the 1,000-session SMA ($3,013)", () => {
    // ITC's ladder is stamped 2026-11-23, the date the audit compared
    // (81PqhlATQSo M1). That risk 0 sits on the 200W SMA is an observation,
    // not ITC's stated formula: on futures it read +0.25%, on GLD-derived
    // spot −0.22%.
    const rows = json("metrics", "gold", "daily.json").rows as { date: string; sma200w: number }[];
    near(valueOn(rows, "2026-11-23").sma200w / 3055.51 - 1, 0, 0.0025);
  });
});

// ---------------------------------------------------------------------------

describe("math batch: vs-benchmark carries the benchmark forward", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: weekend rows divide by Friday's benchmark close", () => {
    const r = benchmarkRatio(
      [
        { date: "2024-01-05", close: 10 },
        { date: "2024-01-06", close: 12 },
        { date: "2024-01-08", close: 9 },
      ],
      [
        { date: "2024-01-05", close: 2 },
        { date: "2024-01-08", close: 3 },
      ],
    );
    assert.deepEqual(r, [
      { date: "2024-01-05", ratio: 5 },
      { date: "2024-01-06", ratio: 6 },
      { date: "2024-01-08", ratio: 3 },
    ]);
  });

  test("BTC/SPX calendar-year changes match TradingView (2024 +79.5%, 2023 +105.7%)", () => {
    const btc = json("metrics", "btc", "daily.json").rows;
    const spx = json("metrics", "spx", "daily.json").rows;
    const r = new Map(benchmarkRatio(btc, spx).map((x) => [x.date, x.ratio]));
    const yoy = (y: number) => (r.get(`${y}-12-31`)! / r.get(`${y - 1}-12-31`)! - 1) * 100;
    near(yoy(2024), 79.47, 0.1);
    near(yoy(2023), 105.75, 0.1);
  });
});

// ---------------------------------------------------------------------------

describe("math batch: days since an X% decline from a resetting peak", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: the peak resets to the close on each hit", () => {
    const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10));
    // 100 → 89 (−11%, hit; peak resets to 89) → 95 → 86 (−9.5% from 95, no hit) → 85 (−10.5%, hit)
    const closes = [100, 89, 95, 90, 86, 85, 90];
    assert.deepEqual(daysSinceThreshold(dates, closes, 10, "decline"), [0, 0, 1, 2, 3, 0, 1]);
    // gains mirror it from a resetting trough: 89 → 95 is +6.7%, 85 → 90 is +5.9%
    assert.deepEqual(daysSinceThreshold(dates, closes, 6, "gain"), [0, 1, 0, 1, 2, 3, 4]);
  });

  test("BTC on 2024-01-05 matches ITC: 141 / 116 / 422 / 422 / 422 / 572", () => {
    const ds = json("metrics", "btc", "days-since.json");
    const i = ds.dates.indexOf("2024-01-05");
    const at = (t: number) => ds.declines.find((g: { threshold: number }) => g.threshold === t).days[i];
    assert.equal(at(10), 141);
    assert.equal(at(20), 116);
    assert.equal(at(25), 422);
    assert.equal(at(30), 422);
    assert.equal(at(40), 422);
    assert.equal(at(60), 572);
    // 50%: ITC 422. Binance closes gave 410; Coin Metrics closes give 422.
    assert.equal(at(50), 422);
  });
});

// ---------------------------------------------------------------------------

describe("math batch: ROI bands 2× … 100×", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("roi-bands.json carries 2, 4, 6, 8, 10, 20, 50 and 100×", () => {
    const bands = json("metrics", "btc", "roi-bands.json") as { multiple: number }[];
    assert.deepEqual(bands.map((b) => b.multiple), [2, 4, 6, 8, 10, 20, 50, 100]);
  });

  test("fastest 2× of the 2020–21 bull: 23 days; fastest 4×: 109 days", () => {
    const rows = json("metrics", "btc", "daily.json").rows as { date: string; close: number }[];
    const dates = rows.map((r) => r.date);
    const closes = rows.map((r) => r.close);
    const fastest = (m: number, from: string, to: string) => {
      const d = daysToMultipleByDate(dates, closes, m);
      return Math.min(...d.flatMap((v, i) => (v !== null && dates[i] >= from && dates[i] <= to ? [v] : [])));
    };
    assert.equal(fastest(2, "2020-11-01", "2021-01-31"), 23);
    assert.equal(fastest(4, "2020-09-01", "2020-12-31"), 109);
  });
});

// ---------------------------------------------------------------------------

describe("math batch: running ROI as a multiple over calendar windows", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: the base is the last close on or before date − N days", () => {
    const dates = ["2024-01-01", "2024-01-03", "2024-01-08", "2024-01-10"];
    const r = runningRoi(dates, [10, 20, 30, 40], 7);
    // 01-08 − 7 = 01-01 → 30/10; 01-10 − 7 = 01-03 → 40/20
    assert.deepEqual(r, [null, null, 3, 2]);
  });

  test("BTC 1y ROI on 2026-11-30: ITC 0.643 at its live 58,117.17 (Kx7sy1Evczk #10)", () => {
    const btc = rawRows("btc");
    const dates = btc.map((r) => r.date);
    const i = dates.indexOf("2026-11-30");
    const r = runningRoi(dates, btc.map((r) => r.close), 365);
    // runningRoi's base for 11-30 is the 2025-11-30 close; apply it to ITC's price.
    const base = btc[i].close / r[i]!;
    assert.equal(base, valueOn(btc, "2025-11-30").close);
    // ITC's base is 58,117.17 / 0.643 ≈ 90,384, CoinMarketCap's close
    // (90,394.31). Coin Metrics' 90,607.70 sits 0.24% above it, worth 0.0016
    // on the multiple; ±0.0025 = that plus the 3-decimal display.
    near(58117.17 / base, 0.643, 0.0025);
  });
});

// ---------------------------------------------------------------------------

describe("math batch: flippening index = ETH ÷ BTC market cap", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("matches ITC's 2017 and 2021 readings", () => {
    const rows = json("metrics", "mcap-aggregates.json").rows as { date: string; ethBtc: number | null }[];
    near(valueOn(rows, "2017-06-13").ethBtc!, 0.807, 0.015, "2017-06-13 (36B/44B ≈ 0.82)");
    near(valueOn(rows, "2021-11-24").ethBtc!, 0.466, 0.005, "2021-11-24 (504/1081)");
  });
});

// ---------------------------------------------------------------------------

describe("math batch: intraday (high → low) drawdowns", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("fixture: low against the highest high so far; close-only rows use the close", () => {
    const dd = intradayDrawdown([
      { close: 100, high: 110, low: 95 },
      { close: 80, high: 90, low: 55 },
      { close: 70 },
    ]);
    near(dd[0], (95 / 110 - 1) * 100, 1e-12);
    near(dd[1], -50, 1e-12);
    near(dd[2], (70 / 110 - 1) * 100, 1e-12);
  });

  test("BTC, ETH and gold drawdowns match Ben's high → low figures", () => {
    const dd = (id: string, date: string) => valueOn(json("metrics", id, "ta.json").rows as { date: string; ddIntraday: number }[], date).ddIntraday;
    near(dd("btc", "2018-12-15"), -84, 0.5, "BTC 2018");
    near(dd("btc", "2022-11-21"), -77, 0.8, "BTC 2022");
    near(dd("btc", "2026-11-21"), -56, 0.5, "BTC 2026");
    near(dd("eth", "2026-06-06"), -69.22, 0.5, "ETH 2026");
    near(dd("eth", "2022-06-18"), -82.54, 0.8, "ETH 2022");
    near(dd("gold", "2026-11-25"), -38.29, 0.5, "gold 2026");
    // 2008: TradingView spot −33.93% high to low (81PqhlATQSo #21). The
    // GLD-derived low falls on 10-22, so take the deepest 2008 reading. ±1 as
    // in the data batch's raw-price check of the same move.
    const gold2008 = (json("metrics", "gold", "ta.json").rows as { date: string; ddIntraday: number }[]).filter((r) =>
      r.date.startsWith("2008"),
    );
    near(Math.min(...gold2008.map((r) => r.ddIntraday)), -33.93, 1, "gold 2008");
  });

  test("cycle table in intraday mode: Ben's 2017–18 84% and 2021–22 77% (Ta3ZE0k3XgA #7, #10)", () => {
    // Same figures and tolerances as the ta.json checks above.
    const raw = rawRows("btc");
    const d = json("metrics", "btc", "distributions.json");
    const c = cycleDrawdownStats(raw, d.cyclePeaks, d.cycleBottoms, "intraday");
    const y2021 = c.find((x) => x.peakDate.startsWith("2021"))!;
    const y2017 = c.find((x) => x.peakDate.startsWith("2017"))!;
    const closes = cycleDrawdownStats(raw, d.cyclePeaks, d.cycleBottoms);
    assert.ok(y2021.peakPrice > closes.find((x) => x.peakDate.startsWith("2021"))!.peakPrice, "intraday peak above the top close");
    near(y2021.drawdownPct, -77, 0.8, "2021–22");
    near(y2017.drawdownPct, -84, 0.5, "2017–18");
  });
});
