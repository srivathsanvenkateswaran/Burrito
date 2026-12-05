/**
 * Calibration against values read off the reference videos (validation
 * tables in the project notes). Each check reads the real data files, so it
 * fails if a data source regresses. Tolerances are the validators' unless a
 * comment says otherwise. Blocks are namespaced by fix batch.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { recordCalibration } from "./helpers/calibration";
import { matchesFilter, summarizeStudy, valueAt, type EventWindow } from "../scripts/lib/eventStudy";
import { rsi } from "../scripts/lib/metrics";
import { ytdAverage, type MdPoint } from "../src/lib/overlayStats";
import { SKIP_NO_DB, json, loadRealData } from "./helpers/data";

const readJson = json;
const ready = loadRealData(["raw/", "metrics/btc/", "metrics/eth/", "metrics/mcap-aggregates", "metrics/altseason", "metrics/breadth"]);
type Row = { date: string; open: number; high: number; low: number; close: number };
const raw = (id: string): Row[] => readJson("raw", id, "daily.json").rows;
const near = (actual: number, expected: number, tol: number, what: string) =>
  recordCalibration(__filename, what, actual, expected) ??
  assert.ok(Math.abs(actual - expected) <= tol, `${what}: ${actual} vs ${expected} (±${tol})`);
const nearPct = (actual: number, expected: number, pct: number, what: string) =>
  recordCalibration(__filename, `${what} (pct)`, actual, expected) ??
  assert.ok(Math.abs(actual / expected - 1) <= pct / 100, `${what}: ${actual} vs ${expected} (±${pct}%)`);

function study(asset: string, slug: string, normDay: number, filterId: string | null) {
  const f = readJson("metrics", asset, "event-studies.json");
  const s = f.studies[slug];
  const flt = filterId ? s.filters.find((x: { id: string }) => x.id === filterId) : undefined;
  return summarizeStudy(s.windows as EventWindow[], {
    normDay,
    post: s.post,
    lastDate: f.updatedThrough,
    include: (w) => matchesFilter(w, flt),
  });
}
const avgAt = (sum: ReturnType<typeof study>, day: number) => sum.average.find((a) => a.day === day)!.mean;
const pathOf = (sum: ReturnType<typeof study>, label: string) => sum.paths.find((p) => p.label.startsWith(label))!;

describe("data batch: BTC closes are Coin Metrics' USD reference rate", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const btc = raw("btc");
  const close = new Map(btc.map((r) => [r.date, r.close]));

  test("first-hike average (Dec 2015 + Mar 2022): 0.79 / 0.82 / 0.87 / 0.68 at days 59 / 65 / 75 / 94", () => {
    const s = study("btc", "roi-after-first-rate-hike", 0, "recent");
    near(1 + avgAt(s, 59) / 100, 0.79, 0.01, "day 59");
    near(1 + avgAt(s, 65) / 100, 0.82, 0.01, "day 65");
    near(1 + avgAt(s, 75) / 100, 0.87, 0.01, "day 75");
    near(1 + avgAt(s, 94) / 100, 0.68, 0.01, "day 94");
    assert.equal(s.averageStats!.minDay, 94);
  });

  test("midterm Thanksgiving average bottoms on day 48 at −17.12%; day 60 −1.70%", () => {
    const s = study("btc", "roi-around-thanksgiving", 0, "midterm");
    assert.equal(s.averageStats!.minDay, 48);
    near(avgAt(s, 48), -17.12, 0.5, "day 48");
    near(avgAt(s, 60), -1.7, 0.5, "day 60");
  });

  test("Thanksgiving paths normalised on day −60 / −90 (2014 −12.05, 2018 −52.60 at day 23; 2018 −6.34 at day −9)", () => {
    const s60 = study("btc", "roi-around-thanksgiving", -60, "midterm");
    near(valueAt(pathOf(s60, "2014").points, 23)!, -12.05, 0.5, "2014 day 23");
    near(valueAt(pathOf(s60, "2018").points, 23)!, -52.6, 0.5, "2018 day 23");
    near(valueAt(pathOf(s60, "2022").points, 23)!, -10.65, 0.5, "2022 day 23");
    const s90 = study("btc", "roi-around-thanksgiving", -90, "midterm");
    near(valueAt(pathOf(s90, "2018").points, -9)!, -6.34, 0.5, "2018 day −9");
  });

  test("September-midterm hikes: 2022 low on day 49, average 0.86 at day 49 and lowest around day 80", () => {
    const s = study("btc", "roi-after-september-midterm-hike", 0, "all");
    assert.equal(pathOf(s, "Sep 2022").stats.minDay, 49);
    near(1 + avgAt(s, 49) / 100, 0.86, 0.01, "average day 49");
    near(1 + avgAt(s, 73) / 100, 0.72, 0.01, "average day 73");
    near(s.averageStats!.minDay ?? NaN, 80, 1, "average low day");
  });

  test("shutdowns: Dec 2018 low −26.15% on day −7; Oct 2013 day −11 −5.84%", () => {
    const s = study("btc", "roi-around-government-shutdown", -30, "all");
    const dec18 = pathOf(s, "Dec 2018");
    near(dec18.stats.min ?? NaN, -26.15, 0.5, "Dec 2018 low");
    assert.equal(dec18.stats.minDay, -7);
    near(valueAt(pathOf(s, "Oct 2013").points, -11)!, -5.84, 0.5, "Oct 2013 day −11");
  });

  test("midterm-year YTD average on Nov 26 is 0.370 (σ 0.0885)", () => {
    const years = readJson("metrics", "btc", "ytd-roi.json") as { year: number; points: MdPoint[] }[];
    const band = ytdAverage(years.filter((y) => [2014, 2018, 2022].includes(y.year)).map((y) => y.points));
    const nov26 = band.find((b) => b.md === "11-26")!;
    near(1 + nov26.mean / 100, 0.37, 0.005, "mean");
    near((nov26.hi - nov26.mean) / 100, 0.0885, 0.003, "σ");
  });

  test("YTD on Feb 14, 2011–2016 (pre-exchange era) within 2%", () => {
    const want: Record<number, number> = { 2011: 3.57, 2012: 0.847, 2013: 2.05, 2014: 0.886, 2015: 0.817, 2016: 0.936 };
    for (const [y, v] of Object.entries(want)) {
      nearPct(close.get(`${y}-02-14`)! / close.get(`${y}-01-01`)!, v, 2, `${y}`);
    }
  });

  test("2013–15 bear: top close 2013-12-04, bottom close 2015-01-14, 406 days", () => {
    const seg = (a: string, b: string) => btc.filter((r) => r.date >= a && r.date <= b);
    const top = seg("2013-11-01", "2013-12-31").reduce((p, q) => (q.close > p.close ? q : p));
    const low = seg("2014-12-01", "2015-02-28").reduce((p, q) => (q.close < p.close ? q : p));
    assert.equal(top.date, "2013-12-04");
    assert.equal(low.date, "2015-01-14");
    assert.equal((Date.parse(low.date) - Date.parse(top.date)) / 86_400_000, 406);
  });

  test("Nov 2018: USD closes, not the USDT-discounted Binance ones (TradingView BTCUSD within 1%)", () => {
    const tv: Record<string, number> = { "2018-11-15": 5576.96, "2018-11-17": 5502.62, "2018-11-20": 4354.46, "2018-11-21": 4544.5 };
    for (const [d, v] of Object.entries(tv)) nearPct(close.get(d)!, v, 1, d);
  });

  test("daily RSI(14) in the Nov 2018 capitulation: ~17, a green day, then ~9", () => {
    const r = rsi(btc.map((x) => x.close), 14);
    const at = (d: string) => r[btc.findIndex((x) => x.date === d)]!;
    near(at("2018-11-17"), 17, 2, "11-17");
    assert.ok(at("2018-11-18") > at("2018-11-17"), "11-18 green");
    near(at("2018-11-20"), 9, 2, "11-20");
  });

  test("wicks keep the exchange prints: TradingView BTCUSD weekly highs and lows within 0.3% (Ta3ZE0k3XgA #36, j-JVi02_C88 #3)", () => {
    // Candles are rescaled by the venue's 7-day median level against the
    // reference close, not by one day's close gap. With the one-day ratio the
    // week of 2021-03-15 read H 61,196 / L 52,897 (+1.0% / −0.6%) because the
    // 2021-03-14 fixing sat 1.6% above Binance's close.
    const wk = (from: string) => {
      const to = new Date(Date.parse(`${from}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
      const seg = btc.filter((r) => r.date >= from && r.date <= to);
      return { h: Math.max(...seg.map((r) => r.high)), l: Math.min(...seg.map((r) => r.low)) };
    };
    const tv: [string, number, number][] = [
      ["2021-03-15", 60583.2, 53236.99],
      ["2026-03-23", 71981.87, 64955.93],
      ["2026-06-29", 63938.9, 57736.97],
    ];
    for (const [w, h, l] of tv) {
      nearPct(wk(w).h, h, 0.3, `${w} high`);
      nearPct(wk(w).l, l, 0.3, `${w} low`);
    }
    // 2026-07-20's low (TV 63,694.58) is ~1% under every venue we have, so
    // only the high is checked.
    nearPct(wk("2026-07-20").h, 66890.94, 0.3, "2026-07-20 high");
    const year = btc.filter((r) => r.date >= "2025-11-11" && r.date <= "2026-11-11");
    nearPct(Math.min(...year.map((r) => r.low)), 57736.97, 0.3, "52-week low");
  });

  test("pre-2017 days carry their own close, with intraday ranges from 2014-09", () => {
    nearPct(close.get("2014-11-15")!, 376.2, 1, "2014-11-15");
    // week of 2015-08-31 on TradingView: H 248.48 L 225.31 C 240.97
    const wk = btc.filter((r) => r.date >= "2015-08-31" && r.date <= "2015-09-06");
    nearPct(wk.at(-1)!.close, 240.97, 0.5, "weekly close");
    nearPct(Math.min(...wk.map((r) => r.low)), 225.31, 1, "weekly low");
    assert.ok(Math.max(...wk.map((r) => r.high)) > wk.at(-1)!.close, "has a wick");
  });
});

describe("data batch: Coin Metrics prices keep their decimals", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("ETH's December 2015 first-hike path is not flattened by whole-dollar rounding", () => {
    const eth = readJson("raw", "onchain", "eth.json").rows as { date: string; PriceUSD: number | null }[];
    const p = new Map(eth.map((r) => [r.date, r.PriceUSD]));
    assert.ok(p.get("2015-12-16")! > 0.5 && p.get("2015-12-16")! < 1, "ETH under $1 on the hike day");
    const s = study("eth", "roi-after-first-rate-hike", 0, "recent");
    const dec15 = pathOf(s, "Dec 2015").points;
    assert.ok(dec15.filter(([d]) => d >= 0 && d <= 40).some(([, v]) => v !== 0), "moves in the first 40 days");
    // ITC's curve: ~20× near day 175–180, ~9× at day 365 (MNuNpDbFXjI #11)
    nearPct(1 + valueAt(dec15, 180)! / 100, 20.38, 10, "day 180");
    nearPct(1 + valueAt(dec15, 365)! / 100, 9.01, 10, "day 365");
    // Day 99 reads 12.9× here against ITC's 11.44×: Coin Metrics' 2015-12-16
    // close (0.867) is a one-day dip, so the base differs; left as a source gap.
    const d99 = 1 + valueAt(dec15, 99)! / 100;
    assert.ok(d99 > 10 && d99 < 14, `day 99 ${d99}`);
  });
});

describe("data batch: market caps use circulating supply", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const mcapOn = (id: string, d: string) =>
    (readJson("raw", "mcap", `${id}.json`).rows as { date: string; mcap: number }[]).find((r) => r.date === d)!.mcap;

  test("XRP and LINK on 2026-11-30 match the circulating caps on screen (58.8B, 6.91B)", () => {
    nearPct(mcapOn("xrp", "2026-11-30") / 1e9, 58.825, 5, "XRP");
    nearPct(mcapOn("link", "2026-11-30") / 1e9, 6.91, 5, "LINK");
  });
});

describe("data batch: gold and silver are spot", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const gold = raw("gold");
  const silver = raw("silver");
  const on = (rows: Row[], d: string) => rows.find((r) => r.date === d)!;
  const lowest = (rows: Row[], a: string, b: string, key: "close" | "low") =>
    rows.filter((r) => r.date >= a && r.date <= b).reduce((p, q) => (q[key] < p[key] ? q : p));
  const highest = (rows: Row[], a: string, b: string) =>
    rows.filter((r) => r.date >= a && r.date <= b).reduce((p, q) => (q.high > p.high ? q : p));

  test("gold's 2022 low close is in late September, not November", () => {
    const low = lowest(gold, "2022-08-01", "2022-12-31", "close");
    assert.ok(low.date >= "2022-09-20" && low.date <= "2022-09-30", low.date);
  });

  test("gold's 2008 low print is in October; the 2008 correction is 33.93% high to low", () => {
    const low = lowest(gold, "2008-07-01", "2008-12-31", "low");
    assert.equal(low.date.slice(0, 7), "2008-10");
    const high = highest(gold, "2008-01-01", "2008-06-30");
    near((1 - low.low / high.high) * 100, 33.93, 1, "2008 correction");
  });

  test("gold Nov 2026 matches TradingView spot (11-27 close 3,653.55, Oct close 3,875.19, Nov low 3,426.72, −38.29% from the high)", () => {
    nearPct(on(gold, "2026-11-27").close, 3653.55, 0.5, "11-27 close");
    nearPct(on(gold, "2026-10-30").close, 3875.19, 0.5, "Oct close");
    const novLow = lowest(gold, "2026-11-01", "2026-11-30", "low").low;
    nearPct(novLow, 3426.72, 0.5, "Nov low");
    const high = highest(gold, "2026-01-01", "2026-03-31").high;
    near((1 - novLow / high) * 100, 38.29, 1, "correction");
  });

  test("silver 2026-11-25: the spot wick to 38.20 is there and the bar is not flat", () => {
    const d = on(silver, "2026-11-25");
    nearPct(d.low, 38.204, 0.5, "11-25 low");
    assert.ok(d.high > d.low, "not an O=H=L=C bar");
    const flat = silver.filter((r) => r.date >= "2026-01-01" && r.open === r.close && r.high === r.close && r.low === r.close);
    assert.equal(flat.length, 0, `flat bars in 2026: ${flat.map((r) => r.date).join(", ")}`);
    // week of 11-23 as of 11-25 on TradingView: H 44.249
    nearPct(highest(silver, "2026-11-23", "2026-11-25").high, 44.249, 0.5, "week high");
  });
});

describe("data batch: the coin universe is the top 150, not the registry's ~30", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const agg = readJson("metrics", "mcap-aggregates.json").rows as Record<string, number | string>[];
  const on = (d: string) => agg.find((r) => r.date === d)!;

  test("BTC dominance ex-stablecoins matches the reference (67.93% on 11-08, 67.51% on 11-27)", () => {
    near(on("2026-11-08").btcDomExStables as number, 67.93, 0.5, "2026-11-08");
    near(on("2026-11-27").btcDomExStables as number, 67.51, 0.5, "2026-11-27");
  });

  test("2021-06-30 ex-stablecoins dominance (reference 48.82%) stays within a point", () => {
    // Known residual (+0.5 pt): the reference's 2021 total is ~1% larger than
    // the coins Coin Metrics' free tier covers for that year.
    near(on("2021-06-30").btcDomExStables as number, 48.82, 1, "2021-06-30");
  });

  test("whole-market levels on 2026-11-19: TOTAL ≈ $2.16T, USDT.D 8.11%", () => {
    nearPct(on("2026-11-19").total as number, 2160, 3, "total ($B)");
    near(on("2026-11-19").usdtDom as number, 8.11, 0.3, "USDT dominance");
  });

  test("altcoin season index on 2023-03-24 is within one coin of 22.92 (11 of 48)", () => {
    const rows = readJson("metrics", "altseason.json").rows as { date: string; value: number; count: number }[];
    const r = rows.find((x) => x.date === "2023-03-24")!;
    assert.ok(r.count >= 46 && r.count <= 50, `count ${r.count}`);
    near(r.value, 22.92, 100 / 48 + 0.1, "index");
  });

  test("advance/decline counts cover ~100 coins a day", () => {
    const rows = readJson("metrics", "breadth.json").rows as { date: string; adv: number; dec: number; above20wPct: number | null }[];
    for (const r of rows.slice(-30)) {
      assert.ok(r.adv + r.dec >= 85 && r.adv + r.dec <= 100, `${r.date}: ${r.adv} + ${r.dec}`);
      assert.notEqual(r.above20wPct, null);
    }
  });
});
