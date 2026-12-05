import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { cyclePhase, filterYears, meanStd, partialFirstYear } from "../src/lib/cyclePhase";
import {
  ALL_MD,
  averagePaths,
  normalizePath,
  pathStats,
  rebaseYtd,
  valueAt,
  ytdAverage,
} from "../src/lib/overlayStats";
import { anchorPath } from "../src/lib/analogueAnchors";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

describe("cyclePhase", () => {
  test("classifies the four-year cycle, including years before the anchor", () => {
    assert.equal(cyclePhase(2024), "election");
    assert.equal(cyclePhase(2025), "post-election");
    assert.equal(cyclePhase(2026), "midterm");
    assert.equal(cyclePhase(2027), "pre-election");
    assert.equal(cyclePhase(2010), "midterm");
    assert.equal(cyclePhase(1975), "pre-election");
    assert.equal(cyclePhase(1978), "midterm");
  });

  test("filterYears drops the partial first year unless asked", () => {
    const years = [2010, 2011, 2012, 2013, 2014, 2018, 2022, 2026];
    assert.deepEqual(filterYears(years, "midterm", 2010, false), [2014, 2018, 2022, 2026]);
    assert.deepEqual(filterYears(years, "midterm", 2010, true), [2010, 2014, 2018, 2022, 2026]);
    assert.deepEqual(filterYears(years, "all", 2010, false), [2011, 2012, 2013, 2014, 2018, 2022, 2026]);
    assert.deepEqual(filterYears(years, "midterm", undefined, false), [2010, 2014, 2018, 2022, 2026]);
  });

  test("partialFirstYear flags series that start after the first week of January", () => {
    assert.equal(partialFirstYear("2010-08-18"), 2010);
    assert.equal(partialFirstYear("1975-01-02"), undefined);
    assert.equal(partialFirstYear("2017-01-07"), undefined);
    assert.equal(partialFirstYear("2017-01-08"), 2017);
    assert.equal(partialFirstYear(undefined), undefined);
  });

  test("meanStd is the population σ", () => {
    // mean 5, squared deviations 9+1+1+9 = 20, /4 = 5
    const s = meanStd([2, 4, 6, 8])!;
    close(s.mean, 5);
    close(s.std, Math.sqrt(5));
    assert.equal(meanStd([]), null);
  });
});

describe("ytd math", () => {
  test("ALL_MD spans a leap year", () => {
    assert.equal(ALL_MD.length, 366);
    assert.equal(ALL_MD[0], "01-01");
    assert.equal(ALL_MD[59], "02-29");
    assert.equal(ALL_MD[365], "12-31");
  });

  test("rebaseYtd restarts the path at the first close of the start month", () => {
    const pts = [
      { md: "01-01", pct: 0 },
      { md: "09-30", pct: 50 },
      { md: "10-01", pct: 100 }, // level 2.0 -> new base
      { md: "12-31", pct: 50 }, // level 1.5 -> 1.5/2 - 1 = -25%
    ];
    assert.deepEqual(rebaseYtd(pts, 10), [
      { md: "10-01", pct: 0 },
      { md: "12-31", pct: -25 },
    ]);
    assert.equal(rebaseYtd(pts, 1), pts);
  });

  test("rebaseYtd uses the previous month's last close when the 1st has no close", () => {
    // an equity year: no 10-01 row (a weekend), so the base is the 09-30 close
    const pts = [
      { md: "01-01", pct: 0 },
      { md: "09-30", pct: 100 }, // level 2.0 -> base
      { md: "10-02", pct: 120 }, // 2.2 / 2 - 1 = +10%
    ];
    assert.deepEqual(rebaseYtd(pts, 10), [
      { md: "10-01", pct: 0 },
      { md: "10-02", pct: 10 },
    ]);
  });

  test("ytdAverage forward-fills gaps and reports mean ± population σ", () => {
    const a = [
      { md: "01-01", pct: 0 },
      { md: "01-03", pct: 10 },
      { md: "12-30", pct: 20 },
    ];
    const b = [
      { md: "01-01", pct: 0 },
      { md: "01-02", pct: -10 },
      { md: "12-31", pct: 40 },
    ];
    const band = ytdAverage([a, b]);
    const at = (md: string) => band.find((p) => p.md === md)!;
    // 01-02: a carries 0 forward, b = -10 -> mean -5, σ 5
    close(at("01-02").mean, -5);
    close(at("01-02").hi, 0);
    close(at("01-02").lo, -10);
    // 01-03: a = 10, b carries -10 -> mean 0, σ 10
    close(at("01-03").mean, 0);
    close(at("01-03").hi, 10);
    // a ends 12-30 (final week) so it is filled through 12-31: mean (20 + 40) / 2
    close(at("12-31").mean, 30);
    assert.equal(at("12-31").n, 2);
    assert.equal(band.length, 366);
  });

  test("ytdAverage stops where an unfinished year runs out", () => {
    const full = [
      { md: "01-01", pct: 0 },
      { md: "12-31", pct: 10 },
    ];
    const partial = [
      { md: "01-01", pct: 0 },
      { md: "06-30", pct: 5 },
    ];
    const band = ytdAverage([full, partial]);
    assert.equal(band[band.length - 1].md, "06-30");
  });
});

describe("day-path math", () => {
  const path = [
    { day: 0, value: 1 },
    { day: 1, value: 0.8 },
    { day: 4, value: 0.5 }, // days 2-3 are a gap: carry 0.8
    { day: 5, value: 0.6 },
  ];

  test("valueAt carries the last point over gaps and is null outside the path", () => {
    assert.equal(valueAt(path, 3), 0.8);
    assert.equal(valueAt(path, 4), 0.5);
    assert.equal(valueAt(path, -1), null);
    assert.equal(valueAt(path, 6), null);
  });

  test("normalizePath divides multiples and re-bases % paths", () => {
    normalizePath(path, 1, "multiple")!.forEach((p, i) => close(p.value, [1.25, 1, 0.625, 0.75][i]));
    // % path: 0, +100%, +50%; normalised at day 1 (level 2): 0 -> -50%, 100 -> 0, 50 -> -25%
    const pct = [
      { day: 0, value: 0 },
      { day: 1, value: 100 },
      { day: 2, value: 50 },
    ];
    normalizePath(pct, 1, "pct")!.forEach((p, i) => close(p.value, [-50, 0, -25][i]));
    assert.equal(normalizePath(path, 9, "multiple"), null);
  });

  test("averagePaths: arithmetic mean and population σ for multiples over the common days", () => {
    const a = [
      { day: 0, value: 1 },
      { day: 1, value: 4 },
      { day: 2, value: 4 },
    ];
    const b = [
      { day: 0, value: 1 },
      { day: 1, value: 1 },
    ];
    const avg = averagePaths([a, b], "multiple");
    assert.equal(avg.length, 2); // b ends on day 1
    close(avg[0].mean, 1);
    close(avg[0].lo, 1);
    // 4 and 1 -> mean 2.5, population σ 1.5 -> band 1 … 4
    close(avg[1].mean, 2.5);
    close(avg[1].lo, 1);
    close(avg[1].hi, 4);
  });

  test("averagePaths: arithmetic for % paths, clipped to [from, to]", () => {
    const a = [
      { day: -2, value: -10 },
      { day: 0, value: 0 },
      { day: 2, value: 30 },
    ];
    const b = [
      { day: -1, value: 10 },
      { day: 0, value: 0 },
      { day: 2, value: 10 },
    ];
    const avg = averagePaths([a, b], "pct", -5, 1);
    assert.deepEqual(avg.map((p) => p.day), [-1, 0, 1]);
    close(avg[0].mean, 0); // a carries -10, b = 10
    close(avg[0].hi, 10);
    close(avg[2].mean, 0);
  });

  test("pathStats finds the low, the high, the deepest peak-to-trough fall and the last point", () => {
    const p = [
      { day: 0, value: 1 },
      { day: 10, value: 1.5 }, // high
      { day: 20, value: 0.75 }, // 0.75 / 1.5 = -50% peak-to-trough
      { day: 30, value: 0.6 }, // low: -40% vs norm, 0.6/1.5 = -60% drawdown
      { day: 40, value: 0.9 },
    ];
    const s = pathStats(p, "multiple")!;
    close(s.lowPct, -40);
    assert.equal(s.lowDay, 30);
    close(s.highPct, 50);
    assert.equal(s.highDay, 10);
    close(s.maxDdPct, -60);
    assert.equal(s.maxDdDay, 30);
    close(s.lastPct, -10);
    assert.equal(s.lastDay, 40);
    // window that excludes the high: running peak starts at day 20
    const w = pathStats(p, "multiple", 20, 40)!;
    close(w.maxDdPct, -20); // 0.6 / 0.75
    assert.equal(pathStats(p, "multiple", 50, 60), null);
  });
});

describe("anchorPath", () => {
  // start 2020-01-01; 2020-01-04 has no close (weekend-style gap)
  const closes = [100, 110, 120, null, 60, 90];
  test("multiples of the anchor close from -pre to +post, skipping gaps", () => {
    const p = anchorPath("2020-01-01", closes, "2020-01-03", 2, 3)!;
    assert.equal(p.anchorDate, "2020-01-03");
    assert.deepEqual(p.points.map((x) => x.day), [-2, -1, 0, 2, 3]);
    close(p.points[0].value, 100 / 120);
    close(p.points[3].value, 0.5);
    assert.equal(p.truncated, false);
  });
  test("an anchor on a gap moves to the next close; a window past the data is truncated", () => {
    const p = anchorPath("2020-01-01", closes, "2020-01-04", 0, 5)!;
    assert.equal(p.anchorDate, "2020-01-05");
    close(p.points[1].value, 1.5);
    assert.equal(p.truncated, true);
    assert.equal(anchorPath("2020-01-01", closes, "2019-12-31", 0, 1), null);
  });
});
