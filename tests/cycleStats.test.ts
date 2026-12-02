import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { cycleDrawdownStats } from "../src/lib/cycleStats";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

describe("cycleDrawdownStats", () => {
  // Cycle 1: peak 200 on 01-03, bottom 50 on 01-17 (14 days, -75%), recovery
  // above 200 on 01-31. Cycle 2: peak 400 on 02-14, lowest close since 300 on
  // 02-21 (-25%), still underwater at the last close 320 on 02-28.
  const rows = [
    { date: "2020-01-01", close: 100 },
    { date: "2020-01-03", close: 200 }, // peak 1
    { date: "2020-01-10", close: 60 },
    { date: "2020-01-17", close: 50 }, // bottom 1
    { date: "2020-01-24", close: 150 },
    { date: "2020-01-31", close: 210 }, // recovery 1 (> 200)
    { date: "2020-02-14", close: 400 }, // peak 2
    { date: "2020-02-21", close: 300 }, // lowest so far
    { date: "2020-02-28", close: 320 }, // last
  ];
  const stats = cycleDrawdownStats(rows, ["2020-02-14", "2020-01-03"], ["2020-01-17"]);

  test("completed cycle: trough at the detected bottom, recovery date, no prior", () => {
    const c = stats[0];
    assert.equal(c.peakDate, "2020-01-03");
    assert.equal(c.troughDate, "2020-01-17");
    assert.equal(c.troughPrice, 50);
    close(c.drawdownPct, -75);
    assert.equal(c.daysToTrough, 14);
    assert.equal(c.weeksToTrough, 2);
    assert.equal(c.recoveryDate, "2020-01-31");
    assert.equal(c.daysUnderwater, 28);
    assert.equal(c.inProgress, false);
    assert.equal(c.drawdownChangePts, null);
  });

  test("cycle in progress: lowest close so far, current drawdown, change vs prior", () => {
    const c = stats[1];
    assert.equal(c.peakDate, "2020-02-14");
    assert.equal(c.troughDate, "2020-02-21");
    close(c.drawdownPct, -25);
    assert.equal(c.daysToTrough, 7);
    assert.equal(c.weeksToTrough, 1);
    assert.equal(c.inProgress, true);
    assert.equal(c.recoveryDate, null);
    assert.equal(c.daysUnderwater, null);
    close(c.drawdownChangePts!, 50); // -25 - (-75)
    assert.equal(c.weeksChange, -1);
    assert.equal(c.daysSincePeak, 14);
    close(c.currentDrawdownPct, -20); // 320 / 400 - 1
    assert.equal(c.lastDate, "2020-02-28");
  });

  test("without a detected bottom the trough is the lowest close before recovery", () => {
    const s = cycleDrawdownStats(rows, ["2020-01-03"], []);
    assert.equal(s[0].troughDate, "2020-01-17");
    assert.equal(s[0].recoveryDate, "2020-01-31");
  });

  test("the peak snaps to the highest close before the trough", () => {
    const r = [
      { date: "2021-01-01", close: 90 }, // canonical peak date, close below the top
      { date: "2021-01-02", close: 100 }, // top close
      { date: "2021-01-09", close: 40 },
      { date: "2021-01-16", close: 95 }, // above 90 but not above 100: still underwater
    ];
    const [c] = cycleDrawdownStats(r, ["2021-01-01"], []);
    assert.equal(c.peakDate, "2021-01-02");
    close(c.drawdownPct, -60);
    assert.equal(c.inProgress, true);
    close(c.currentDrawdownPct, -5);
  });

  test("a detected bottom a day off the lowest close snaps to that close", () => {
    const r = [
      { date: "2015-01-01", close: 100 },
      { date: "2015-01-14", close: 30 }, // detected bottom date
      { date: "2015-01-15", close: 25 }, // actual lowest close
      { date: "2015-03-01", close: 120 },
    ];
    const [c] = cycleDrawdownStats(r, ["2015-01-01"], ["2015-01-14"]);
    assert.equal(c.troughDate, "2015-01-15");
    close(c.drawdownPct, -75);
  });
});
