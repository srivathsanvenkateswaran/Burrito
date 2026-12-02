import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  expandingPercentile,
  trailingMean,
  ratioToTrailingMean,
  computeOnchainRisk,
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

describe("computeOnchainRisk", () => {
  test("composite is the mean of the default inputs' percentiles", () => {
    // 1200 rows so the 730-day fee window and the 365-day burn-in both fill.
    const rows: OnchainRiskSourceRow[] = Array.from({ length: 1200 }, (_, i) => {
      const w = Math.sin(i / 20) + 2; // oscillates 1..3
      return {
        date: new Date(Date.UTC(2015, 0, 1) + i * 86_400_000).toISOString().slice(0, 10),
        price: 100 * w,
        mvrv: w,
        mvrvZ: w - 2,
        nupl: 1 - 1 / w,
        puell: w,
        mctc: 10 * w,
        rctc: 5 + w,
        feesUsd: 1000 * w,
      };
    });
    const res = computeOnchainRisk(rows, 365);
    const defaults = ONCHAIN_RISK_INPUTS.filter((d) => d.default).map((d) => d.key);
    // NUPL is a monotone transform of MVRV, so its ranks are identical
    assert.deepEqual(res.inputs.nupl, res.inputs.mvrv);
    const i = 1199;
    const expected = defaults.reduce((s, k) => s + res.inputs[k][i]!, 0) / defaults.length;
    assert.ok(Math.abs(res.composite[i]! - expected) < 1e-12);
    // first composite only once the fee ratio (730 + 365 burn-in) exists
    const first = res.composite.findIndex((v) => v !== null);
    assert.equal(first, 729 + 365);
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
