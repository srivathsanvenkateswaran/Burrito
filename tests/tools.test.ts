import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  dateFromDay,
  dayNumber,
  decodeToolSeries,
  encodeToolSeries,
  lowerIndex,
  rowsPerWeek,
  upperIndex,
  windowIndices,
} from "../src/lib/tools/series";
import { distribution, maxDrawdown, maxDrawdownWithFlows, median, stdev } from "../src/lib/tools/stats";
import {
  buyIndices,
  DEFAULT_BANDS,
  riskMultiplier,
  scheduleDates,
  simulateDca,
} from "../src/lib/tools/dca";
import { buildLadder, simulateExit } from "../src/lib/tools/exit";
import { analyzeForward, conditionState, crossings, forwardIndex, maLine } from "../src/lib/tools/forward";
import {
  alignCloses,
  asOf,
  backtestWeights,
  curveStats,
  efficientFrontier,
  maximizeOnSimplex,
  observedPeriodsPerYear,
  paretoFront,
  ReturnsModel,
  simpleReturns,
} from "../src/lib/tools/portfolio";
import { mulberry32 } from "../src/lib/tools/stats";

const close = (a: number, b: number, eps = 1e-9) =>
  assert.ok(Math.abs(a - b) <= eps, `expected ${b}, got ${a}`);

/** Consecutive daily dates starting at `start`. */
function dailyDates(start: string, n: number): string[] {
  const d0 = dayNumber(start);
  return Array.from({ length: n }, (_, i) => dateFromDay(d0 + i));
}

describe("tools/series", () => {
  test("encode → decode round-trips dates, closes and 3dp risk", () => {
    const rows = [
      { date: "2024-01-05", close: 10, risk: 0.12345 },
      { date: "2024-01-08", close: 11, risk: null },
      { date: "2024-01-09", close: 12.5, risk: 0.9996 },
    ];
    const file = encodeToolSeries({ id: "x", symbol: "X", name: "X", quote: "USD", ppy: 252 }, rows);
    assert.deepEqual(file.gaps, [3, 1]);
    assert.equal(file.start, "2024-01-05");
    assert.deepEqual(file.risk, [0.123, null, 1]);
    const s = decodeToolSeries(JSON.parse(JSON.stringify(file)));
    assert.deepEqual(s.dates, ["2024-01-05", "2024-01-08", "2024-01-09"]);
    assert.deepEqual(s.days, [dayNumber("2024-01-05"), dayNumber("2024-01-08"), dayNumber("2024-01-09")]);
    assert.deepEqual(s.close, [10, 11, 12.5]);
  });

  test("encode rejects out-of-order dates", () => {
    assert.throws(() =>
      encodeToolSeries({ id: "x", symbol: "X", name: "X", quote: "USD", ppy: 365 }, [
        { date: "2024-01-02", close: 1, risk: null },
        { date: "2024-01-02", close: 1, risk: null },
      ]),
    );
  });

  test("window lookups bracket by date", () => {
    const dates = ["2024-01-05", "2024-01-08", "2024-01-09", "2024-01-12"];
    assert.equal(lowerIndex(dates, "2024-01-06"), 1);
    assert.equal(lowerIndex(dates, "2024-01-08"), 1);
    assert.equal(lowerIndex(dates, "2025-01-01"), 4);
    assert.equal(upperIndex(dates, "2024-01-08"), 1);
    assert.equal(upperIndex(dates, "2024-01-10"), 2);
    assert.equal(upperIndex(dates, "2023-12-31"), -1);
    assert.deepEqual(windowIndices(dates, "2024-01-06", "2024-01-11"), [1, 2]);
    assert.equal(windowIndices(dates, "2024-01-10", "2024-01-11"), null);
  });

  test("rows per week: 7 for daily crypto, 5 for trading days", () => {
    assert.equal(rowsPerWeek(365), 7);
    assert.equal(rowsPerWeek(252), 5);
  });
});

describe("tools/stats", () => {
  test("max drawdown is the worst fall from a running peak", () => {
    // 120 → 90 is −25%, 130 → 65 is −50%
    assert.equal(maxDrawdown([100, 120, 90, 130, 65]), -0.5);
    assert.equal(maxDrawdown([1, 2, 3]), 0);
  });

  test("deposit-adjusted drawdown raises the peak by each deposit", () => {
    // deposit 100, then another 100 but the pot is only worth 180 → −10%
    close(maxDrawdownWithFlows([100, 180], [100, 100]), -0.1);
    // 100 → 200 (deposit 100, no gain), then 150 → −25%
    close(maxDrawdownWithFlows([100, 200, 150], [100, 100, 0]), -0.25);
    // no flows beyond the first equals the plain version
    close(maxDrawdownWithFlows([100, 120, 90, 130, 65], [100, 0, 0, 0, 0]), -0.5);
  });

  test("distribution summary", () => {
    const d = distribution([0.1, -0.2, 0.3, 0]);
    assert.equal(d.n, 4);
    close(d.mean, 0.05);
    close(d.median, 0.05);
    assert.equal(d.pctPositive, 0.5);
    assert.equal(d.min, -0.2);
    assert.equal(d.max, 0.3);
    assert.equal(median([3, 1, 2]), 2);
    close(stdev([2, 4, 4, 4, 5, 5, 7, 9]), Math.sqrt(32 / 7));
    assert.equal(distribution([]).n, 0);
  });
});

describe("tools/dca", () => {
  test("monthly schedule clamps to month end", () => {
    assert.deepEqual(scheduleDates("2024-01-31", "2024-05-01", "monthly"), [
      "2024-01-31",
      "2024-02-29",
      "2024-03-31",
      "2024-04-30",
    ]);
    assert.deepEqual(scheduleDates("2024-11-15", "2025-01-15", "monthly"), [
      "2024-11-15",
      "2024-12-15",
      "2025-01-15",
    ]);
  });

  test("weekly schedule steps 7 days; weekend dates fill on the next trading day", () => {
    assert.deepEqual(scheduleDates("2024-01-01", "2024-01-20", "weekly"), [
      "2024-01-01",
      "2024-01-08",
      "2024-01-15",
    ]);
    const dates = ["2024-01-05", "2024-01-08", "2024-01-09", "2024-01-12", "2024-01-15"];
    // Saturdays 6th and 13th → Mondays 8th and 15th
    assert.deepEqual(buyIndices(dates, "2024-01-06", "2024-01-15", "weekly"), [1, 4]);
    assert.deepEqual(buyIndices(dates, "2024-01-06", "2024-01-15", "daily"), [1, 2, 3, 4]);
  });

  test("risk bands: lower bound inclusive, top band includes 1, missing risk buys ×1", () => {
    assert.equal(riskMultiplier(0.1, DEFAULT_BANDS), 3);
    assert.equal(riskMultiplier(0.2, DEFAULT_BANDS), 2);
    assert.equal(riskMultiplier(0.65, DEFAULT_BANDS), 0.5);
    assert.equal(riskMultiplier(0.7, DEFAULT_BANDS), 0);
    assert.equal(riskMultiplier(1, DEFAULT_BANDS), 0);
    assert.equal(riskMultiplier(null, DEFAULT_BANDS), 1);
    assert.equal(riskMultiplier(0.5, [{ from: 0, to: 0.4, multiplier: 2 }]), 1);
  });

  test("lump sum vs plain vs dynamic on a 4-day fixture", () => {
    const dates = dailyDates("2024-01-01", 4);
    const r = simulateDca({
      dates,
      close: [10, 20, 5, 10],
      risk: [0.1, 0.9, 0.1, 0.5],
      from: dates[0],
      to: dates[3],
      amount: 100,
      freq: "daily",
      bands: DEFAULT_BANDS,
    })!;
    // plain: 10 + 5 + 20 + 10 = 45 units for 400
    assert.equal(r.plain.invested, 400);
    close(r.plain.units, 45);
    close(r.plain.value, 450);
    close(r.plain.roi!, 0.125);
    close(r.plain.avgCost!, 400 / 45);
    // values 100, 300, 175, 450 vs deposit-adjusted peaks 100, 300, 400, 500
    close(r.plain.maxDrawdown, 175 / 400 - 1);
    assert.equal(r.plain.buys, 4);

    // lump: 400 on day 1 at 10 → 40 units, curve 400, 800, 200, 400
    close(r.lump.units, 40);
    close(r.lump.roi!, 0);
    close(r.lump.maxDrawdown, -0.75);
    assert.equal(r.lump.buys, 1);

    // dynamic: ×3, ×0, ×3, ×1 → 300@10 + 300@5 + 100@10 = 100 units for 700
    assert.deepEqual(r.multipliers, [3, 0, 3, 1]);
    assert.equal(r.dynamic.invested, 700);
    close(r.dynamic.units, 100);
    close(r.dynamic.value, 1000);
    close(r.dynamic.roi!, 3 / 7);
    close(r.dynamic.avgCost!, 7);
    close(r.dynamic.maxDrawdown, -0.5);
    assert.equal(r.dynamic.buys, 3);
    assert.deepEqual(
      r.dynamic.investedCurve.map((p) => p.value),
      [300, 300, 600, 700],
    );
  });

  test("fee is taken from each purchase", () => {
    const dates = dailyDates("2024-01-01", 1);
    const r = simulateDca({
      dates,
      close: [10],
      risk: [null],
      from: dates[0],
      to: dates[0],
      amount: 100,
      freq: "daily",
      bands: DEFAULT_BANDS,
      feePct: 1,
    })!;
    close(r.plain.units, 9.9);
    close(r.plain.avgCost!, 100 / 9.9);
  });

  test("empty window returns null", () => {
    const dates = dailyDates("2024-01-01", 3);
    assert.equal(
      simulateDca({ dates, close: [1, 1, 1], risk: [null, null, null], from: "2025-01-01", to: "2025-02-01", amount: 1, freq: "daily", bands: [] }),
      null,
    );
  });
});

describe("tools/exit", () => {
  const dates = dailyDates("2024-01-01", 5);
  const base = {
    dates,
    close: [100, 200, 300, 150, 400],
    risk: [0.5, 0.65, 0.85, 0.3, 0.95],
    from: dates[0],
    to: dates[4],
    units: 10,
    avgCost: 50,
    ladder: [
      { risk: 0.6, sellPct: 10 },
      { risk: 0.8, sellPct: 20 },
    ],
  };

  test("ladder template", () => {
    assert.deepEqual(
      buildLadder(0.6, 0.1, 10).map((s) => s.risk),
      [0.6, 0.7, 0.8, 0.9, 1],
    );
    assert.deepEqual(
      buildLadder(0.6, 0.1, 10, 0.95).map((s) => s.risk),
      [0.6, 0.7, 0.8, 0.9],
    );
  });

  test("each level fires once (basis: initial holding)", () => {
    const r = simulateExit({ ...base, basis: "initial", rearmBelow: null })!;
    // 1 unit @200, 2 units @300
    assert.equal(r.sales.length, 2);
    close(r.proceeds, 800);
    close(r.unitsSold, 3);
    close(r.unitsLeft, 7);
    close(r.avgSellPrice!, 800 / 3);
    close(r.realizedPnl, 800 - 3 * 50);
    close(r.leftValue, 2800);
    close(r.total, 3600);
    close(r.holdValue, 4000);
    close(r.costBasis, 500);
    assert.deepEqual(
      r.strategyCurve.map((p) => p.value),
      [1000, 200 + 9 * 200, 800 + 7 * 300, 800 + 7 * 150, 3600],
    );
  });

  test("re-arming below a level sells into the next top", () => {
    const r = simulateExit({ ...base, basis: "initial", rearmBelow: 0.4 })!;
    // risk 0.3 re-arms; 0.95 fires both levels again @400
    assert.equal(r.sales.length, 4);
    close(r.proceeds, 800 + 400 + 800);
    close(r.unitsLeft, 4);
    close(r.total, 2000 + 4 * 400);
  });

  test("basis: remaining sells a share of what is left", () => {
    const r = simulateExit({ ...base, basis: "remaining", rearmBelow: null })!;
    // 10% of 10 = 1 @200; 20% of 9 = 1.8 @300
    close(r.proceeds, 200 + 540);
    close(r.unitsLeft, 7.2);
  });

  test("several levels reached on one row all fire, lowest first", () => {
    const r = simulateExit({ ...base, risk: [0.5, 0.85, 0.85, 0.3, 0.3], basis: "initial", rearmBelow: null })!;
    assert.deepEqual(
      r.sales.map((s) => [s.date, s.level, s.units]),
      [
        [dates[1], 0.6, 1],
        [dates[1], 0.8, 2],
      ],
    );
    close(r.proceeds, 600);
  });

  test("sales never exceed the holding", () => {
    const r = simulateExit({
      ...base,
      ladder: [
        { risk: 0.6, sellPct: 70 },
        { risk: 0.8, sellPct: 70 },
      ],
      basis: "initial",
      rearmBelow: null,
    })!;
    close(r.unitsLeft, 0);
    close(r.proceeds, 7 * 200 + 3 * 300);
  });
});

describe("tools/forward", () => {
  test("crossings need an observed false → true flip, with optional cooldown", () => {
    const state = [null, false, true, true, false, true];
    const days = [0, 1, 2, 3, 4, 5];
    assert.deepEqual(crossings(state, days, 0, 5), [2, 5]);
    assert.deepEqual(crossings(state, days, 0, 5, 4), [2]);
    assert.deepEqual(crossings([null, true, false, true], [0, 1, 2, 3], 0, 3), [3]);
    assert.deepEqual(crossings(state, days, 3, 5), [5]);
  });

  test("forward index: first row on or after day + horizon", () => {
    assert.deepEqual([...forwardIndex([0, 1, 2, 5, 6], 2)], [2, 3, 3, -1, -1]);
  });

  test("SMA cross above / below", () => {
    const s = { dates: dailyDates("2024-01-01", 6), days: [0, 1, 2, 3, 4, 5], close: [1, 2, 3, 2, 1, 4], risk: [], ppy: 365 };
    // SMA2 = null, 1.5, 2.5, 2.5, 1.5, 2.5
    const above = conditionState(s, { kind: "ma-cross", direction: "above", ma: "sma", length: 2, unit: "days" });
    assert.deepEqual(above, [null, true, true, false, false, true]);
    assert.deepEqual(crossings(above, s.days, 0, 5), [5]);
    const below = conditionState(s, { kind: "ma-cross", direction: "below", ma: "sma", length: 2, unit: "days" });
    assert.deepEqual(crossings(below, s.days, 0, 5), [3]);
  });

  test("weekly MA uses weekly closes, with the current row as the open week's close", () => {
    // 2024-01-01 is a Monday: rows 0–6 are week 1 (close 7 on Sunday), rows 7–13 week 2
    const closes = [1, 2, 3, 4, 5, 6, 7, 10, 3, 8, 6, 9, 5, 12];
    const s = { dates: dailyDates("2024-01-01", closes.length), days: closes.map((_, i) => i), close: closes, risk: [], ppy: 365 };
    const ma = maLine(s, { ma: "sma", length: 2, unit: "weeks" });
    // week 1 has no prior week; in week 2 the SMA is (7 + today's close) / 2
    assert.deepEqual(ma, [null, null, null, null, null, null, null, 8.5, 5, 7.5, 6.5, 8, 6, 9.5]);
    assert.deepEqual(
      conditionState(s, { kind: "ma-cross", direction: "above", ma: "sma", length: 2, unit: "weeks" }),
      ma.map((m, i) => (m === null ? null : closes[i] > m)),
    );
  });

  test("drawdown from running ATH", () => {
    const s = { dates: dailyDates("2024-01-01", 6), days: [0, 1, 2, 3, 4, 5], close: [100, 60, 50, 120, 59, 40], risk: [], ppy: 365 };
    const st = conditionState(s, { kind: "drawdown", pct: 50 });
    assert.deepEqual(st, [false, false, true, false, true, true]);
    assert.deepEqual(crossings(st, s.days, 0, 5), [2, 4]);
  });

  test("RSI condition maps direction", () => {
    const closes = Array.from({ length: 30 }, (_, i) => 100 + i);
    const s = { dates: dailyDates("2024-01-01", 30), days: closes.map((_, i) => i), close: closes, risk: [], ppy: 365 };
    const below = conditionState(s, { kind: "rsi", direction: "below", threshold: 30, length: 14 });
    assert.equal(below[13], null);
    assert.equal(below[14], false); // straight-up series → RSI 100
    const above = conditionState(s, { kind: "rsi", direction: "above", threshold: 70, length: 14 });
    assert.equal(above[20], true);
  });

  test("risk-cross events with forward returns and baseline", () => {
    const dates = dailyDates("2024-01-01", 10);
    const s = {
      dates,
      days: dates.map(dayNumber),
      close: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
      risk: [0.1, 0.1, 0.6, 0.7, 0.2, 0.6, 0.6, 0.6, 0.6, 0.6],
      ppy: 365,
    };
    const r = analyzeForward(s, { kind: "risk-cross", direction: "above", threshold: 0.5 }, dates[0], dates[9])!;
    assert.deepEqual(r.events.map((e) => e.date), [dates[2], dates[5]]);
    close(r.events[0].returns[0]!, 13 / 12 - 1); // 1d
    close(r.events[0].returns[1]!, 19 / 12 - 1); // 1w → day 9
    assert.equal(r.events[1].returns[1], null); // 1w past the data
    assert.equal(r.events[0].returns[5], null); // 1y
    assert.equal(r.summary[0].n, 2);
    close(r.summary[0].mean, (1 / 12 + 1 / 15) / 2);
    assert.equal(r.summary[1].n, 1);
    assert.equal(r.summary[0].pctPositive, 1);
    assert.equal(r.baseline[0].n, 9);
    close(r.baseline[0].min, 1 / 18);
  });
});

describe("tools/portfolio", () => {
  test("align on common days", () => {
    const r = alignCloses([
      { days: [1, 2, 3, 5], close: [10, 20, 30, 50] },
      { days: [2, 3, 4, 5], close: [2, 3, 4, 5] },
    ]);
    assert.deepEqual(r.days, [2, 3, 5]);
    assert.deepEqual(r.closes, [
      [20, 30, 50],
      [2, 3, 5],
    ]);
    const r2 = simpleReturns([100, 110, 99]);
    assert.equal(r2.length, 2);
    close(r2[0], 0.1);
    close(r2[1], -0.1);
  });

  test("observed periods per year", () => {
    // 3 periods over 1461 days = 4 years
    close(observedPeriodsPerYear([0, 487, 974, 1461]), 3 / 4);
  });

  test("single-asset stats by hand", () => {
    const m = new ReturnsModel([[0.02, -0.01, 0.03, 0]], 252);
    const s = m.stats([1]);
    close(s.ret, 0.01 * 252);
    // deviations .01 −.02 .02 −.01 → ss .001, sample var .001/3
    close(s.vol, Math.sqrt((0.001 / 3) * 252));
    close(s.sharpe, 2.52 / Math.sqrt((0.001 / 3) * 252));
    // downside: one −.01 → √(.0001/4·252)
    close(s.sortino, 2.52 / Math.sqrt((0.0001 / 4) * 252));
  });

  test("weights combine returns linearly", () => {
    const a = [0.01, -0.02, 0.03];
    const b = [0.0, 0.01, -0.02];
    const m = new ReturnsModel([a, b], 365);
    const mix = new ReturnsModel([a.map((x, i) => 0.25 * x + 0.75 * b[i])], 365);
    const s1 = m.stats([0.25, 0.75]);
    const s2 = mix.stats([1]);
    close(s1.ret, s2.ret);
    close(s1.vol, s2.vol);
    close(s1.sortino, s2.sortino);
  });

  test("max-Sharpe search matches the analytic tangency portfolio (2 assets, interior)", () => {
    const rng = mulberry32(7);
    const T = 2000;
    const a: number[] = [];
    const b: number[] = [];
    for (let t = 0; t < T; t++) {
      const z1 = rng() - 0.5;
      const z2 = rng() - 0.5;
      a.push(0.001 + 0.04 * z1);
      b.push(0.0006 + 0.02 * (0.3 * z1 + z2));
    }
    const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
    const ma = mean(a);
    const mb = mean(b);
    let saa = 0;
    let sbb = 0;
    let sab = 0;
    for (let t = 0; t < T; t++) {
      saa += (a[t] - ma) ** 2;
      sbb += (b[t] - mb) ** 2;
      sab += (a[t] - ma) * (b[t] - mb);
    }
    // w ∝ Σ⁻¹μ (the 1/(T−1) scale cancels on normalising)
    const det = saa * sbb - sab * sab;
    const wa = (sbb * ma - sab * mb) / det;
    const wb = (-sab * ma + saa * mb) / det;
    const tangency = [wa / (wa + wb), wb / (wa + wb)];
    assert.ok(tangency[0] > 0.05 && tangency[1] > 0.05, `fixture should be interior: ${tangency}`);

    const model = new ReturnsModel([a, b], 365);
    const w = maximizeOnSimplex((x) => model.stats(x).sharpe, [0.5, 0.5]);
    close(w[0], tangency[0], 1e-3);
    close(w[1], tangency[1], 1e-3);

    const f = efficientFrontier(model, 200, 1);
    close(f.maxSharpe.weights[0], tangency[0], 1e-3);
    for (const p of f.cloud) assert.ok(p.sharpe <= f.maxSharpe.sharpe + 1e-12);
    for (const p of f.cloud) assert.ok(p.sortino <= f.maxSortino.sortino + 1e-12);
    for (const p of f.cloud) assert.ok(p.vol >= f.minVol.vol - 1e-12);
  });

  test("pareto front keeps the upper-left edge", () => {
    const pts = [
      { vol: 1, ret: 1 },
      { vol: 2, ret: 0.5 },
      { vol: 2, ret: 3 },
      { vol: 3, ret: 2 },
      { vol: 4, ret: 4 },
    ];
    assert.deepEqual(paretoFront(pts), [0, 2, 4]);
  });

  test("buy-and-hold vs monthly rebalance across a month boundary", () => {
    const days = ["2024-01-30", "2024-01-31", "2024-02-01", "2024-02-02"].map(dayNumber);
    const closes = [
      [100, 200, 200, 100],
      [100, 100, 100, 100],
    ];
    const hold = backtestWeights(days, closes, [0.5, 0.5], "none", 1000);
    assert.deepEqual(hold.values, [1000, 1500, 1500, 1000]);
    assert.equal(hold.rebalances, 0);
    // Feb 1: reset 1500 to 50/50 → 3.75 A + 7.5 B; Feb 2: 375 + 750
    const monthly = backtestWeights(days, closes, [0.5, 0.5], "monthly", 1000);
    assert.deepEqual(monthly.values, [1000, 1500, 1500, 1125]);
    assert.equal(monthly.rebalances, 1);
    assert.equal(backtestWeights(days, closes, [0.5, 0.5], "yearly", 1000).rebalances, 0);
  });

  test("as-of lookup forward-fills", () => {
    assert.deepEqual(asOf([1, 3, 5], [10, 30, 50], [0, 1, 2, 5, 9]), [null, 10, 10, 50, 50]);
  });

  test("curve stats: total return, CAGR, max drawdown", () => {
    const s = curveStats([100, 110, 99, 121], [0, 487, 974, 1461]);
    close(s.final, 121);
    close(s.totalReturn, 0.21);
    close(s.cagr, 1.21 ** (1 / 4) - 1);
    close(s.maxDrawdown, 99 / 110 - 1);
  });
});
