import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { circulatingMcap, sumByDate, type CmMcapRow } from "../scripts/lib/circulatingMcap";

const row = (date: string, est: number | null, cur: number | null, price: number | null): CmMcapRow => ({ date, est, cur, price });

describe("circulatingMcap", () => {
  test("uses the circulating estimate wherever it exists", () => {
    const out = circulatingMcap([row("2026-11-30", 59e9, 94e9, 0.94), row("2026-12-01", 60e9, 95e9, 0.95)]);
    assert.deepEqual(out, [
      { date: "2026-11-30", mcap: 59e9 },
      { date: "2026-12-01", mcap: 60e9 },
    ]);
  });

  test("backcasts current-supply caps by the first Est/Cur ratio (XRP-style escrow)", () => {
    // Est is 40% of Cur once estimates start; before, only Cur exists.
    const out = circulatingMcap([
      row("2019-06-20", null, 200, 2),
      row("2019-06-21", null, 100, 1),
      row("2019-06-22", 40, 100, 1),
      row("2019-06-23", 44, 110, 1.1),
    ]);
    assert.deepEqual(out.map((p) => p.mcap), [80, 40, 40, 44]);
  });

  test("without Cur, backcasts price × the first estimated supply", () => {
    const out = circulatingMcap([row("2019-01-01", null, null, 3), row("2019-06-22", 50, null, 5)]);
    assert.deepEqual(out, [
      { date: "2019-01-01", mcap: 30 },
      { date: "2019-06-22", mcap: 50 },
    ]);
  });

  test("a gap after estimates start uses the recent ratio", () => {
    const out = circulatingMcap([row("2024-01-01", 60, 100, 1), row("2024-01-02", null, 110, 1.1), row("2024-01-03", 66, 110, 1.1)]);
    assert.deepEqual(out.map((p) => p.mcap), [60, 66, 66]);
  });

  test("estOnly keeps estimated days only (secondary id of a migration)", () => {
    const out = circulatingMcap([row("2019-01-01", null, 10, 1), row("2019-06-22", 7, 10, 1)], { estOnly: true });
    assert.deepEqual(out, [{ date: "2019-06-22", mcap: 7 }]);
  });

  test("no estimate at all falls back to current supply", () => {
    assert.deepEqual(circulatingMcap([row("2018-01-01", null, 12.4, 1)]), [{ date: "2018-01-01", mcap: 12 }]);
  });

  test("sumByDate adds ids per date (MATIC + POL during the migration)", () => {
    const out = sumByDate([
      [{ date: "2024-01-01", mcap: 5 }, { date: "2024-01-02", mcap: 4 }],
      [{ date: "2024-01-02", mcap: 1 }],
    ]);
    assert.deepEqual(out, [
      { date: "2024-01-01", mcap: 5 },
      { date: "2024-01-02", mcap: 5 },
    ]);
  });
});
