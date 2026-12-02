import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  averagePath,
  eventStats,
  eventWindowRoi,
  matchesFilter,
  renormalize,
  summarizeStudy,
  valueAt,
  type DayPct,
} from "../scripts/lib/eventStudy";

// Ten consecutive days, close = 100 + 10·i except a dip on 01-06.
const rows = [
  { date: "2020-01-01", close: 100 },
  { date: "2020-01-02", close: 110 },
  { date: "2020-01-03", close: 120 },
  { date: "2020-01-04", close: 130 },
  { date: "2020-01-05", close: 140 },
  { date: "2020-01-06", close: 70 },
  { date: "2020-01-07", close: 160 },
  { date: "2020-01-08", close: 170 },
  { date: "2020-01-09", close: 180 },
  { date: "2020-01-10", close: 190 },
];

describe("eventWindowRoi", () => {
  test("pre/post window normalised to the event-day close, windows overlap", () => {
    const w = eventWindowRoi(
      rows,
      [
        { date: "2020-01-05", label: "B" },
        { date: "2020-01-03", label: "A", tags: ["x"] },
      ],
      { pre: 2, post: 3 },
    );
    assert.deepEqual(
      w.map((e) => e.label),
      ["A", "B"],
    );
    // A: base 120 on 01-03; days -2..3 → 100,110,120,130,140,70
    assert.deepEqual(w[0].points, [
      [-2, -16.67],
      [-1, -8.33],
      [0, 0],
      [1, 8.33],
      [2, 16.67],
      [3, -41.67],
    ]);
    assert.equal(w[0].baseDate, "2020-01-03");
    assert.deepEqual(w[0].tags, ["x"]);
    assert.equal(w[0].inProgress, false);
    // B is not cut off by anything, and its window (to 01-08) ends before the data.
    assert.equal(w[1].points.length, 6);
    assert.equal(w[1].inProgress, false);
  });

  test("normDay before the event re-bases the path", () => {
    const [w] = eventWindowRoi(rows, [{ date: "2020-01-05", label: "B" }], { pre: 4, post: 0, normDay: -4 });
    assert.equal(w.baseDate, "2020-01-01");
    assert.deepEqual(w.points.at(-1), [0, 40]);
  });

  test("a missing event day normalises to the last close before it", () => {
    const gappy = rows.filter((r) => r.date !== "2020-01-05");
    const [w] = eventWindowRoi(gappy, [{ date: "2020-01-05", label: "B" }], { pre: 1, post: 1 });
    assert.equal(w.baseDate, "2020-01-04");
    assert.deepEqual(w.points, [
      [-1, 0],
      [1, -46.15],
    ]);
  });

  test("events whose window runs past the data are in progress; uncovered events are skipped", () => {
    const w = eventWindowRoi(
      rows,
      [
        { date: "2020-01-09", label: "late" },
        { date: "2019-12-01", label: "too early" },
        { date: "2020-02-01", label: "future" },
      ],
      { pre: 1, post: 5 },
    );
    assert.deepEqual(
      w.map((e) => [e.label, e.inProgress]),
      [["late", true]],
    );
    // A future event can be normalised before it, if pre covers the data.
    const [f] = eventWindowRoi(rows, [{ date: "2020-01-12", label: "future" }], { pre: 5, post: 5, normDay: -5 });
    assert.equal(f.baseDate, "2020-01-07");
    assert.deepEqual(f.points, [
      [-5, 0],
      [-4, 6.25],
      [-3, 12.5],
      [-2, 18.75],
    ]);
    assert.equal(f.inProgress, true);
  });
});

describe("valueAt / renormalize", () => {
  const p: DayPct[] = [
    [-2, -10],
    [0, 0],
    [3, 20],
  ];
  test("forward-fills inside the span, null outside", () => {
    assert.equal(valueAt(p, 1), 0);
    assert.equal(valueAt(p, 3), 20);
    assert.equal(valueAt(p, -3), null);
    assert.equal(valueAt(p, 4), null);
    assert.equal(valueAt(p, 5, 5), 20);
  });
  test("re-bases to the close on or before normDay", () => {
    // base -10% → 0.9; 0% → 1/0.9 - 1 = 11.11%; 20% → 1.2/0.9 - 1 = 33.33%
    assert.deepEqual(renormalize(p, -1), [
      [-2, 0],
      [0, 11.11],
      [3, 33.33],
    ]);
    assert.equal(renormalize(p, -5), null);
  });
});

describe("averagePath", () => {
  test("mean and sample sd per day, forward-filled, minN respected", () => {
    const a: DayPct[] = [
      [0, 0],
      [2, 10],
    ];
    const b: DayPct[] = [
      [0, 0],
      [1, -10],
      [2, -20],
      [3, -30],
    ];
    const avg = averagePath([a, b]);
    // day 3 is only covered by b → dropped (need 2)
    assert.deepEqual(avg, [
      { day: 0, mean: 0, sd: 0, n: 2 },
      { day: 1, mean: -5, sd: 7.07, n: 2 }, // a ffilled 0; sd of {0,-10} = 7.071
      { day: 2, mean: -5, sd: 21.21, n: 2 }, // {10,-20}: sd = 30/√2
    ]);
    assert.equal(averagePath([a, b], 1).length, 4);
  });
});

describe("eventStats", () => {
  test("min/max with days from `from`, horizons forward-filled", () => {
    const pts: DayPct[] = [[-5, -50], [0, 0], [10, -20], [29, 5], [31, 8], [90, 30], [100, -25]];
    const s = eventStats(pts);
    assert.equal(s.min, -25);
    assert.equal(s.minDay, 100);
    assert.equal(s.max, 30);
    assert.equal(s.maxDay, 90);
    assert.deepEqual(s.at, { 30: 5, 90: 30, 180: null, 365: null });
    assert.equal(eventStats(pts, -5).min, -50);
    assert.equal(eventStats(pts, 0, 365).at[365], -25);
  });
});

describe("summarizeStudy", () => {
  test("current = latest in-progress event, excluded from the average; today counter", () => {
    const windows = [
      { label: "A", date: "2020-01-01", tags: ["m"], baseDate: "2020-01-01", inProgress: false, points: [[0, 0], [1, -10], [2, 10]] as DayPct[] },
      { label: "B", date: "2021-01-01", tags: [], baseDate: "2021-01-01", inProgress: false, points: [[0, 0], [1, -30], [2, -10]] as DayPct[] },
      { label: "C", date: "2022-01-01", tags: ["m"], baseDate: "2022-01-01", inProgress: true, points: [[0, 0], [1, 50]] as DayPct[] },
    ];
    const s = summarizeStudy(windows, { normDay: 0, post: 2, lastDate: "2022-01-02" });
    assert.deepEqual(s.current, { label: "C", date: "2022-01-01", today: 1 });
    assert.deepEqual(
      s.average.map((a) => a.mean),
      [0, -20, 0],
    );
    assert.equal(s.averageStats?.min, -20);
    assert.equal(s.averageStats?.minDay, 1);
    // filter by tag: only A and C → average is A alone (minN falls to 1)
    const m = summarizeStudy(windows, {
      normDay: 0,
      post: 2,
      lastDate: "2022-01-02",
      include: (w) => matchesFilter(w, { id: "m", label: "m", tags: ["m"] }),
    });
    assert.deepEqual(
      m.paths.map((p) => p.label),
      ["A", "C"],
    );
    assert.deepEqual(
      m.average.map((a) => a.mean),
      [0, -10, 10],
    );
  });
});
