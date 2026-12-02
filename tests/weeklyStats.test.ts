import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { dailyCandles, resample, smaOf, weekStart, type Candle } from "../src/lib/candles";
import {
  drawdownFromRollingHigh,
  histogram,
  pctChanges,
  pickExtremes,
  reclaims,
  smaDistance,
  splitInProgress,
  streakSeries,
  streaks,
  worstWeeks,
} from "../src/lib/weeklyStats";

/** Weekly candles from [open, close] pairs (high/low = body), Mondays from 2024-01-01. */
function weeks(bodies: [number, number][], hl?: [number, number][]): Candle[] {
  return bodies.map(([o, c], i) => {
    const date = new Date(Date.UTC(2024, 0, 1 + 7 * i)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(2024, 0, 7 + 7 * i)).toISOString().slice(0, 10);
    const [h, l] = hl?.[i] ?? [Math.max(o, c), Math.min(o, c)];
    return { date, end, open: o, high: h, low: l, close: c };
  });
}

describe("candles", () => {
  test("weekStart maps every day to its Monday (UTC)", () => {
    assert.equal(weekStart("2026-11-30"), "2026-11-30"); // Monday
    assert.equal(weekStart("2026-12-06"), "2026-11-30"); // Sunday closes the same week
    assert.equal(weekStart("2026-12-07"), "2026-12-07");
    assert.equal(weekStart("2026-01-01"), "2025-12-29"); // across a year boundary
  });

  test("dailyCandles keeps real OHLC and gives close-only rows a prev-close body", () => {
    const c = dailyCandles([
      { date: "2017-08-15", open: 10, high: 10, low: 10, close: 10 },
      { date: "2017-08-16", open: 12, high: 12, low: 12, close: 12 },
      { date: "2017-08-17", open: 12, high: 15, low: 11, close: 14 },
      { date: "2017-08-18", close: 13 },
    ]);
    assert.deepEqual(
      c.map((x) => [x.open, x.high, x.low, x.close]),
      [
        [10, 10, 10, 10],
        [10, 12, 10, 12],
        [12, 15, 11, 14],
        [14, 14, 13, 13],
      ],
    );
  });

  test("resample to W groups Mon–Sun; to M groups by calendar month", () => {
    const daily = dailyCandles(
      [
        ["2026-11-28", 1, 5, 1, 4], // Sat
        ["2026-11-29", 4, 6, 3, 5], // Sun: closes week of 11-23
        ["2026-11-30", 5, 9, 2, 8], // Mon
        ["2026-12-01", 8, 8, 7, 7], // Tue
      ].map(([date, open, high, low, close]) => ({
        date: date as string,
        open: open as number,
        high: high as number,
        low: low as number,
        close: close as number,
      })),
    );
    assert.deepEqual(resample(daily, "W"), [
      { date: "2026-11-23", end: "2026-11-29", open: 1, high: 6, low: 1, close: 5 },
      { date: "2026-11-30", end: "2026-12-01", open: 5, high: 9, low: 2, close: 7 },
    ]);
    assert.deepEqual(resample(daily, "M"), [
      { date: "2026-11-01", end: "2026-11-30", open: 1, high: 9, low: 1, close: 8 },
      { date: "2026-12-01", end: "2026-12-01", open: 8, high: 8, low: 7, close: 7 },
    ]);
  });

  test("smaOf", () => {
    assert.deepEqual(smaOf([1, 2, 3, 4, 5], 3), [null, null, 2, 3, 4]);
  });
});

describe("weekly streaks", () => {
  // green, green, red, red, red, flat, red, green
  const w = weeks([
    [10, 11],
    [11, 12],
    [12, 11],
    [11, 10],
    [10, 8],
    [8, 8],
    [8, 6],
    [6, 9],
  ]);

  test("streaks splits runs by colour and flat candles end a run", () => {
    assert.deepEqual(
      streaks(w).map((s) => [s.color, s.weeks, s.pct]),
      [
        ["green", 2, 20], // 10 → 12
        ["red", 3, -33.33], // 12 → 8
        ["red", 1, -25], // 8 → 6
        ["green", 1, 50], // 6 → 9
      ],
    );
  });

  test("streakSeries counts up within a run, signed by colour", () => {
    assert.deepEqual(streakSeries(w).map((p) => p.value), [1, 2, -1, -2, -3, 0, -1, 1]);
  });

  test("splitInProgress: a crypto week closes on Sunday, an equity week on Friday", () => {
    const base = weeks([[1, 2]]);
    const tuesday = [{ ...base[0], end: "2024-01-02" }];
    assert.equal(splitInProgress(base, 0).current, null); // ends Sunday 2024-01-07
    assert.equal(splitInProgress(tuesday, 0).current?.end, "2024-01-02");
    const friday = [{ ...base[0], end: "2024-01-05" }];
    assert.equal(splitInProgress(friday, 5).current, null);
    assert.equal(splitInProgress(friday, 0).current?.end, "2024-01-05");
  });

  test("pctChanges over 1 and 2 weeks", () => {
    assert.deepEqual(pctChanges(w.slice(0, 4), 1).map((p) => p.value), [9.09, -8.33, -9.09]);
    assert.deepEqual(pctChanges(w.slice(0, 4), 2).map((p) => p.value), [0, -16.67]);
  });

  test("histogram puts values in [lo, hi) buckets with open ends", () => {
    const h = histogram([-45, -10, -5, -0.1, 0, 4.9, 12, 30], 10, -20, 20);
    assert.deepEqual(h.labels, ["< −20", "−20", "−10", "0", "+10", "≥ +20"]);
    assert.deepEqual(h.counts, [1, 0, 3, 2, 1, 1]);
  });

  test("worstWeeks ranks by open-to-low wick and reports week and two-week changes", () => {
    const c = weeks(
      [
        [100, 100],
        [100, 90],
        [90, 60],
        [60, 70],
      ],
      [
        [100, 100],
        [101, 85],
        [92, 45],
        [71, 58],
      ],
    );
    const [worst] = worstWeeks(c, 1);
    assert.equal(worst.date, "2024-01-15");
    assert.equal(worst.openToLowPct, -50); // 90 → 45
    assert.equal(worst.weekPct, -33.33); // 90 → 60
    assert.equal(worst.twoWeekPct, -40); // 100 → 60
  });
});

describe("SMA distance and reclaims", () => {
  test("smaDistance measures close, low and high against the n-week SMA", () => {
    const c = weeks([[10, 10], [10, 20], [20, 30]], [[10, 10], [20, 10], [33, 15]]);
    const d = smaDistance(c, 2);
    assert.deepEqual(
      d.map((p) => [p.date, p.sma, p.closePct, p.lowPct, p.highPct]),
      [
        ["2024-01-08", 15, 33.33, -33.33, 33.33],
        ["2024-01-15", 25, 20, -40, 32],
      ],
    );
  });

  test("pickExtremes keeps the deepest value per gap window", () => {
    const pts = [
      { date: "2015-01-12", v: -11 },
      { date: "2015-09-14", v: -3 }, // within 52 weeks of the deeper Jan low
      { date: "2018-12-10", v: -1 },
      { date: "2020-03-09", v: -31 },
      { date: "2022-11-21", v: -36 },
      { date: "2024-06-01", v: 40 }, // above the threshold
    ];
    const got = pickExtremes(pts, (p) => p.v, { mode: "min", threshold: 0, gapWeeks: 52 });
    assert.deepEqual(got.map((p) => p.date), ["2015-01-12", "2018-12-10", "2020-03-09", "2022-11-21"]);
  });

  test("reclaims: run length, peak distance and max gain after a 2-week SMA reclaim", () => {
    // closes 10,10,8,6,9,12,15,9 ; SMA2 from week 2: 10,9,7,7.5,10.5,13.5,12
    const c = weeks(
      [
        [10, 10],
        [10, 10],
        [10, 8],
        [8, 6],
        [6, 9],
        [9, 12],
        [12, 15],
        [15, 9],
      ],
      [
        [10, 10],
        [10, 10],
        [10, 8],
        [8, 6],
        [9, 6],
        [12, 9],
        [18, 12],
        [15, 9],
      ],
    );
    const [r] = reclaims(c, 2, 2, 2);
    assert.equal(r.date, "2024-01-29"); // close 9 ≥ SMA 7.5 after closes 8 < 9 and 6 < 7
    assert.equal(r.weeksBelow, 2);
    assert.equal(r.weeksHeld, 3); // 9, 12, 15; then 9 < 12
    assert.equal(r.lostOn, "2024-02-19");
    assert.equal(r.peakEarlyPct, 20); // max(9/7.5, 12/10.5) − 1
    assert.equal(r.peakRunPct, 20); // 15/13.5 = 11.1% < 20%
    assert.equal(r.maxGainPct, 100); // high 18 vs close 9
  });
});

describe("drawdownFromRollingHigh", () => {
  test("measures against the highest close in the trailing window only", () => {
    const rows = [
      { date: "2024-01-01", close: 100 },
      { date: "2024-01-02", close: 80 },
      { date: "2024-01-04", close: 90 },
      { date: "2024-01-05", close: 60 },
    ];
    // 3-day window: on 01-04 the 01-01 high has dropped out (90 is the high);
    // on 01-05 the window is 01-03..01-05, so the high is 90.
    assert.deepEqual(drawdownFromRollingHigh(rows, 3).map((p) => p.value), [0, -20, 0, -33.3]);
    assert.deepEqual(drawdownFromRollingHigh(rows, 365).map((p) => p.value), [0, -20, -10, -40]);
  });
});
