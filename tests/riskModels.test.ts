import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  expandingPercentile,
  fitQuantileFanIrls,
  maModel,
  normalise,
  pinball,
  yearsSinceFirst,
} from "../scripts/lab/riskModels";

describe("fitQuantileFanIrls", () => {
  // y = 1 + 0.1x + e, e cycling −1, 0, +1: the median line is 1 + 0.1x and the
  // 0.9 quantile line is 2 + 0.1x (two-thirds of rows sit on or below +1).
  const xs = Array.from({ length: 300 }, (_, i) => i);
  const ys = xs.map((x, i) => 1 + 0.1 * x + [-1, 0, 1][i % 3]);
  const fan = fitQuantileFanIrls(xs, ys, [0.5, 0.9], 1);

  test("median curve recovers the generating line", () => {
    for (const x of [0, 150, 299]) assert.ok(Math.abs(fan.levelsLn(x)[0] - (1 + 0.1 * x)) < 1e-3);
  });

  test("upper quantile sits on the +1 offset line", () => {
    for (const x of [0, 150, 299]) assert.ok(Math.abs(fan.levelsLn(x)[1] - (2 + 0.1 * x)) < 1e-3);
  });

  test("pinball loss of the median fit is the mean |e| = 2/3", () => {
    const { mx, sx } = fan.norm;
    const zs = xs.map((x) => (x - mx) / sx);
    assert.ok(Math.abs(pinball(zs, ys, fan.coeffs[0], 0.5) - (0.5 * 2) / 3) < 1e-3);
  });
});

describe("expandingPercentile", () => {
  test("fraction of earlier values strictly below, no look-ahead", () => {
    assert.deepEqual(expandingPercentile([3, 1, 2, 5, 4]), [null, 0, 0.5, 1, 0.75]);
  });
  test("nulls pass through and are not counted", () => {
    assert.deepEqual(expandingPercentile([null, 2, null, 1, 3]), [null, null, null, 0, 1]);
  });
});

describe("normalise", () => {
  test("full min-max", () => {
    assert.deepEqual(normalise([0, 5, 10, null], "full-minmax"), [0, 0.5, 1, null]);
  });
  test("expanding min-max uses only the range seen so far", () => {
    assert.deepEqual(normalise([1, 3, 2, 0], "expanding-minmax"), [null, 1, 0.5, 0]);
  });
  test("minCount withholds the warm-up", () => {
    assert.deepEqual(normalise([1, 3, 2, 0], "expanding-minmax", 2), [null, null, 0.5, 0]);
  });
  test("full percentile", () => {
    assert.deepEqual(normalise([4, 1, 3, 2, 0], "full-pct"), [1, 0.25, 0.75, 0.5, 0]);
  });
});

describe("maModel", () => {
  test("ln(close/SMA) min-max: flat history reads 0, a spike above the average reads 1", () => {
    const dates = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10));
    const closes = dates.map((_, i) => (i === 39 ? 2 : i === 20 ? 0.5 : 1));
    const m = maModel({ id: "t", label: "t", shortDays: 1, longDays: 5, timeExp: 0, norm: "full-minmax", scale: "bars" });
    const out = m.run({ id: "x", cls: "crypto", dates, closes, ppy: 365, origin: dates[0] });
    assert.equal(out.risk[3], null); // SMA warm-up
    assert.equal(out.risk[20], 0); // dip: ln(0.5 / 0.9) is the minimum
    assert.equal(out.risk[39], 1); // spike: ln(2 / 1.2) is the maximum
    const flat = (0 - Math.log(0.5 / 0.9)) / (Math.log(2 / 1.2) - Math.log(0.5 / 0.9));
    assert.ok(Math.abs(out.risk[10]! - flat) < 1e-12);
  });
});

test("yearsSinceFirst counts calendar years", () => {
  assert.deepEqual(yearsSinceFirst(["2000-01-01", "2000-12-31"]).map((v) => Number(v.toFixed(4))), [0, Number((365 / 365.25).toFixed(4))]);
});
