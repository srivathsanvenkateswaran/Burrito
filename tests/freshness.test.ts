import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  checkFreshness,
  daysBetween,
  formatFreshnessTable,
  freshnessTargets,
  maxLagFor,
  sortForReport,
} from "../scripts/lib/freshness";
import { ASSETS } from "../scripts/lib/assets";

describe("daysBetween", () => {
  test("counts calendar days, negative when `from` is later", () => {
    assert.equal(daysBetween("2026-09-14", "2026-11-30"), 77);
    assert.equal(daysBetween("2026-11-30", "2026-11-30"), 0);
    assert.equal(daysBetween("2026-12-01", "2026-11-30"), -1);
  });
});

describe("checkFreshness", () => {
  const ref = "2026-11-30";

  test("crypto allows 4 days, fails on the 5th", () => {
    const [a, b] = checkFreshness(
      [
        { id: "eth", class: "crypto", lastDate: "2026-11-26" },
        { id: "sol", class: "crypto", lastDate: "2026-11-25" },
      ],
      ref,
    );
    assert.equal(a.lagDays, 4);
    assert.equal(a.ok, true);
    assert.equal(b.lagDays, 5);
    assert.equal(b.ok, false);
  });

  test("equities and indices tolerate a weekend plus a holiday (5 days)", () => {
    const rows = checkFreshness(
      [
        { id: "aapl", class: "equity", lastDate: "2026-11-25" },
        { id: "spx", class: "index", lastDate: "2026-11-24" },
      ],
      ref,
    );
    assert.deepEqual(rows.map((r) => [r.id, r.lagDays, r.ok]), [
      ["aapl", 5, true],
      ["spx", 6, false],
    ]);
  });

  test("per-asset override (KRX holidays) beats the class default", () => {
    assert.equal(maxLagFor({ id: "samsung", class: "equity" }), 8);
    assert.equal(maxLagFor({ id: "aapl", class: "equity" }), 5);
    const [r] = checkFreshness([{ id: "samsung", class: "equity", lastDate: "2026-11-23" }], ref);
    assert.equal(r.ok, true);
  });

  test("a missing series is stale", () => {
    const [r] = checkFreshness([{ id: "eth", class: "crypto", lastDate: null }], ref);
    assert.equal(r.lagDays, null);
    assert.equal(r.ok, false);
  });

  test("a series ahead of the reference is fine", () => {
    const [r] = checkFreshness([{ id: "eth", class: "crypto", lastDate: "2026-12-01" }], ref);
    assert.equal(r.ok, true);
  });
});

describe("report", () => {
  test("sorts failures first, most behind first", () => {
    const rows = checkFreshness(
      [
        { id: "aapl", class: "equity", lastDate: "2026-11-30" },
        { id: "eth", class: "crypto", lastDate: "2026-09-14" },
        { id: "ton", class: "crypto", lastDate: "2026-06-30" },
        { id: "missing", class: "crypto", lastDate: null },
      ],
      "2026-11-30",
    );
    assert.deepEqual(sortForReport(rows).map((r) => r.id), ["missing", "ton", "eth", "aapl"]);
  });

  test("table marks stale rows and shows lag/limit", () => {
    const table = formatFreshnessTable(
      checkFreshness([{ id: "eth", class: "crypto", lastDate: "2026-09-14" }], "2026-11-30"),
    );
    assert.match(table, /^status\s+asset/);
    assert.match(table, /STALE\s+eth\s+crypto\s+2026-09-14\s+2026-11-30\s+77d\s+4d/);
  });
});

describe("freshnessTargets", () => {
  test("covers full and summary assets with a price feed, skips supply/no-price ones", () => {
    const ids = new Set(freshnessTargets(ASSETS).map((a) => a.id));
    for (const id of ["btc", "eth", "sol", "ton", "aapl", "spx", "samsung"]) assert.ok(ids.has(id), id);
    for (const id of ["usdt", "usdc", "mkr", "xmr"]) assert.ok(!ids.has(id), id);
  });
});
