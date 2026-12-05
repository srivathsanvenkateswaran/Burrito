import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  expandingPercentile,
  trailingMean,
  ratioToTrailingMean,
  computeOnchainRisk,
  cycleBands,
  cycleBandScore,
  ONCHAIN_RISK_INPUTS,
  type OnchainRiskSourceRow,
} from "../scripts/lib/onchainRisk";
import { averageInputs } from "../src/lib/compositeRisk";
import { regimeCrosses, withRealizedPrice } from "../src/lib/onchainSpec";

describe("expandingPercentile", () => {
  test("ranks each value against earlier values only, ties count half", () => {
    // i=2: 2 vs [3,1] -> 1 lower = 1/2
    // i=3: 2 vs [3,1,2] -> 1 lower + 1 tie/2 = 1.5/3 = 0.5
    // i=4: 5 vs [3,1,2,2] -> 4/4 = 1
    // i=5: 0 vs [3,1,2,2,5] -> 0
    assert.deepEqual(expandingPercentile([3, 1, 2, 2, 5, 0], 2), [null, null, 0.5, 0.5, 1, 0]);
  });

  test("nulls stay null and are not counted as history", () => {
    // i=3: 4 vs [1,3] -> 2/2 = 1; i=4: 2 vs [1,3,4] -> 1/3
    const out = expandingPercentile([1, null, 3, 4, 2], 2);
    assert.deepEqual(out.slice(0, 4), [null, null, null, 1]);
    assert.ok(Math.abs(out[4]! - 1 / 3) < 1e-12);
  });

  test("no look-ahead: appending later data never changes earlier scores", () => {
    const base = [5, 2, 8, 1, 9, 4];
    const a = expandingPercentile(base, 1);
    const b = expandingPercentile([...base, 100, -100, 3], 1);
    assert.deepEqual(b.slice(0, base.length), a);
  });
});

describe("trailingMean / ratioToTrailingMean", () => {
  test("trailingMean needs a full window with no nulls", () => {
    assert.deepEqual(trailingMean([1, 2, 3, 4, null, 6, 7, 8], 3), [null, null, 2, 3, null, null, null, 7]);
  });

  test("ratio of the fast mean to the slow mean", () => {
    // slow(4) at i=3: (2+4+6+8)/4 = 5, fast(2) at i=3: (6+8)/2 = 7 -> 1.4
    // i=4: slow (4+6+8+10)/4 = 7, fast (8+10)/2 = 9 -> 9/7
    const out = ratioToTrailingMean([2, 4, 6, 8, 10], 4, 2);
    assert.deepEqual(out.slice(0, 3), [null, null, null]);
    assert.equal(out[3], 1.4);
    assert.ok(Math.abs(out[4]! - 9 / 7) < 1e-12);
    // fast = 1 is the raw value: 8 / 5
    assert.equal(ratioToTrailingMean([2, 4, 6, 8], 4)[3], 1.6);
  });
});

describe("averageInputs", () => {
  test("per-date mean, null unless every input has a value", () => {
    assert.deepEqual(
      averageInputs([
        [0.25, null, 0.5, 1],
        [0.5, 0.5, null, 0.25],
        [0.75, 0.5, 0.125, 0.25],
      ]),
      [0.5, null, null, 0.5],
    );
  });

  test("no inputs -> empty", () => {
    assert.deepEqual(averageInputs([]), []);
  });
});

describe("cycleBands / cycleBandScore", () => {
  // Two lows split ten days into three cycles: [d0,d3), [d3,d7), [d7,…).
  const dates = Array.from({ length: 10 }, (_, i) => `2020-01-${String(i + 1).padStart(2, "0")}`);
  const lows = ["2020-01-04", "2020-01-08"];
  const values = [5, 9, 3, 2, 6, 10, 4, 1, 3, 8];

  test("past cycles: floor near the opening low, ceiling = max before the next low", () => {
    const bands = cycleBands(dates, values, [0, 4], lows);
    // cycle 0 floor = min within ±60 days of the first low (whole series here) = 1;
    // its ceiling counts from FIRST_CYCLE_FROM (2011), so every 2020 value: max of d0–d2 = 9
    assert.deepEqual(bands[0], { from: "2020-01-01", lower: 1, upper: 9 });
    // cycle 1: floor = min within ±60 days of 2020-01-04 = 1; ceiling = max of d3–d6 = 10
    assert.deepEqual(bands[1], { from: "2020-01-04", lower: 1, upper: 10 });
    // open cycle uses the supplied constants
    assert.deepEqual(bands[2], { from: "2020-01-08", lower: 0, upper: 4 });
  });

  test("scores clip to [0, 1] within each cycle's band", () => {
    const { scores } = cycleBandScore(dates, values, [0, 4], false, lows);
    // d1: (9-1)/(9-1) = 1; d4: (6-1)/9; d9: (8-0)/4 clipped to 1; d8: 3/4
    assert.equal(scores[1], 1);
    assert.ok(Math.abs(scores[4]! - 5 / 9) < 1e-12);
    assert.equal(scores[8], 0.75);
    assert.equal(scores[9], 1);
  });

  test("log scaling compares ln(value) with ln(bounds)", () => {
    const { scores, bands } = cycleBandScore(["2030-01-01", "2030-01-02"], [1, 10], [1, 100], true, []);
    // one open cycle with band 1–100 in logs: ln 10 / ln 100 = 0.5
    assert.equal(scores[0], 0);
    assert.ok(Math.abs(scores[1]! - 0.5) < 1e-12);
    assert.ok(Math.abs(bands[0].upper - 100) < 1e-9);
  });
});

describe("computeOnchainRisk", () => {
  test("composite is the mean of the default inputs; fees are a share of miner revenue", () => {
    const rows: OnchainRiskSourceRow[] = Array.from({ length: 400 }, (_, i) => {
      const w = Math.sin(i / 20) + 2; // oscillates 1..3
      return {
        date: new Date(Date.UTC(2023, 0, 1) + i * 86_400_000).toISOString().slice(0, 10),
        price: 100 * w,
        mvrv: w,
        mvrvZ: w - 2,
        puell: w,
        mctc: 10 * w,
        feesUsd: 10 * w,
        minerRev: 1000,
      };
    });
    const res = computeOnchainRisk(rows, 30);
    const defaults = ONCHAIN_RISK_INPUTS.filter((d) => d.default).map((d) => d.key);
    const i = 399;
    const expected = defaults.reduce((s, k) => s + res.inputs[k][i]!, 0) / defaults.length;
    assert.ok(Math.abs(res.composite[i]! - expected) < 1e-12);
    // all dates fall in the open cycle: MVRV uses its fixed current band
    const [lo, hi] = ONCHAIN_RISK_INPUTS.find((d) => d.key === "mvrv")!.current;
    const w = rows[i].mvrv!;
    assert.ok(Math.abs(res.inputs.mvrv[i]! - Math.min(1, Math.max(0, (w - lo) / (hi - lo)))) < 1e-12);
    // fee share = 30-day mean of fees ÷ revenue: first value on day 30
    assert.equal(res.inputs.fees.findIndex((v) => v !== null), 29);
    for (const v of res.composite) if (v !== null) assert.ok(v >= 0 && v <= 1);
  });
});

describe("regimeCrosses", () => {
  const dates = ["d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8"];
  test("a cross must hold minHold points; dated to its first day", () => {
    const price = [10, 10, 4, 10, 4, 4, 4, 10, 10];
    const rp = [5, 5, 5, 5, 5, 5, 5, 5, 5];
    // d2 dips for one day (ignored), d4-d6 holds three days, reclaim at d7 holds two
    assert.deepEqual(regimeCrosses(dates, price, rp, 2), [
      { date: "d4", type: "down" },
      { date: "d7", type: "up" },
    ]);
    assert.deepEqual(regimeCrosses(dates, price, rp, 3), [{ date: "d4", type: "down" }]);
  });

  test("null points are skipped", () => {
    assert.deepEqual(regimeCrosses(["a", "b", "c", "d"], [10, null, 4, 4], [5, 5, 5, 5], 2), [
      { date: "c", type: "down" },
    ]);
  });
});

describe("withRealizedPrice", () => {
  test("non-BTC/ETH rows pass through untouched", () => {
    const rows = [{ date: "2024-01-01", close: 1, fair: null, bandLow: null, bandHigh: null, sma20w: null, ema21w: null, sma50w: null, sma200w: null }];
    assert.equal(withRealizedPrice("sol", rows), rows);
  });
});
