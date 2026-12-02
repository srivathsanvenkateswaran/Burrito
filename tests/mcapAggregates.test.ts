import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { aggregateMcaps, forwardFiller } from "../scripts/lib/mcapAggregates";

const G = 1e9;
const DATES = ["2024-01-01", "2024-01-02", "2024-01-03", "2024-01-04", "2024-01-05"];
const STABLE_IDS = new Set(["usdt", "usdc"]);

function constant(value: number, dates = DATES): Map<string, number> {
  return new Map(dates.map((d) => [d, value]));
}

function universe(overrides: Record<string, Map<string, number>> = {}): Map<string, Map<string, number>> {
  return new Map(
    Object.entries({
      btc: constant(600 * G),
      eth: constant(200 * G),
      sol: constant(100 * G),
      usdt: constant(60 * G),
      usdc: constant(40 * G),
      ...overrides,
    }),
  );
}

describe("forwardFiller", () => {
  test("carries the last value for up to maxAge days, then gives up", () => {
    const f = forwardFiller(new Map([["2024-01-01", 5]]), 2);
    assert.equal(f("2024-01-01"), 5);
    assert.equal(f("2024-01-02"), 5);
    assert.equal(f("2024-01-03"), 5);
    assert.equal(f("2024-01-04"), undefined);
  });

  test("undefined before the series starts", () => {
    const f = forwardFiller(new Map([["2024-01-03", 7]]), 14);
    assert.equal(f("2024-01-01"), undefined);
    assert.equal(f("2024-01-03"), 7);
  });
});

describe("aggregateMcaps", () => {
  test("every field matches a hand calculation", () => {
    // non-stable 900B, tracked stables 100B, DefiLlama total 125B → total 1,025B
    const [r] = aggregateMcaps({
      dates: ["2024-01-01"],
      mcapsById: universe(),
      stableIds: STABLE_IDS,
      stableTotal: constant(125 * G),
      btcClose: constant(60_000),
    });
    assert.equal(r.total, 1025);
    assert.equal(r.stables, 125);
    assert.equal(r.usdt, 60);
    assert.equal(r.usdc, 40);
    assert.equal(r.btcDom, 58.54); // 600 / 1025
    assert.equal(r.ethDom, 19.51); // 200 / 1025
    assert.equal(r.stableDom, 12.2); // 125 / 1025
    assert.equal(r.usdtDom, 5.854); // 60 / 1025
    assert.equal(r.btcDomExStables, 66.67); // 600 / 900
    assert.equal(r.alt, 425); // 1025 − 600
    assert.equal(r.altExEthStables, 100); // 900 − 600 − 200
    assert.equal(r.ssr, 4.8); // 600 / 125
    assert.equal(r.altBtc, 0.5); // 300 / 600
    assert.equal(r.altBtcUsdc, 0.5667); // 340 / 600
    assert.equal(r.ethBtc, 0.3333); // 200 / 600
    assert.equal(r.btcUsdtDom, 10250); // 60,000 ÷ (60 / 1025 × 100)
    assert.equal(r.stablesChg30d, null);
  });

  test("a coin missing for a few days is forward-filled, so totals don't step", () => {
    const sol = constant(100 * G, ["2024-01-01", "2024-01-02"]); // stops after 01-02
    const rows = aggregateMcaps({ dates: DATES, mcapsById: universe({ sol }), stableIds: STABLE_IDS });
    assert.deepEqual(
      rows.map((r) => r.total),
      [1000, 1000, 1000, 1000, 1000],
    );
    assert.deepEqual(
      rows.map((r) => r.btcDom),
      [60, 60, 60, 60, 60],
    );
  });

  test("past the forward-fill bound the coin drops out of the total", () => {
    const sol = constant(100 * G, ["2024-01-01"]);
    const rows = aggregateMcaps({ dates: DATES, mcapsById: universe({ sol }), stableIds: STABLE_IDS, ffillDays: 2 });
    assert.deepEqual(
      rows.map((r) => r.total),
      [1000, 1000, 1000, 900, 900],
    );
  });

  test("stablecoin total is max(DefiLlama, tracked sum)", () => {
    const [r] = aggregateMcaps({
      dates: ["2024-01-01"],
      mcapsById: universe(),
      stableIds: STABLE_IDS,
      stableTotal: constant(50 * G), // undercounts the tracked 100B, as DefiLlama does before mid-2020
    });
    assert.equal(r.stables, 100);
    assert.equal(r.total, 1000);
  });

  test("without DefiLlama the tracked stablecoins are the total", () => {
    const [r] = aggregateMcaps({ dates: ["2024-01-01"], mcapsById: universe(), stableIds: STABLE_IDS });
    assert.equal(r.stables, 100);
    assert.equal(r.ssr, 6);
    assert.equal(r.btcUsdtDom, null);
  });

  test("a stale DefiLlama file scales the tracked sum by the last known ratio", () => {
    const usdt = new Map([
      ["2024-01-01", 60 * G],
      ["2024-01-02", 60 * G],
      ["2024-01-03", 80 * G],
      ["2024-01-04", 80 * G],
      ["2024-01-05", 80 * G],
    ]);
    const rows = aggregateMcaps({
      dates: DATES,
      mcapsById: universe({ usdt }),
      stableIds: STABLE_IDS,
      stableTotal: new Map([["2024-01-01", 125 * G]]),
      ffillDays: 1,
    });
    // 01-01 DefiLlama 125; 01-02 forward-filled 125; from 01-03 tracked 120 × 1.25 = 150
    assert.deepEqual(
      rows.map((r) => r.stables),
      [125, 125, 150, 150, 150],
    );
  });

  test("30-day change compares with the stablecoin total 30 calendar days earlier", () => {
    const dates = Array.from({ length: 31 }, (_, i) => `2024-01-${String(i + 1).padStart(2, "0")}`);
    const usdt = new Map(dates.map((d, i) => [d, (i === 30 ? 70 : 60) * G])); // tracked 100 → 110
    const rows = aggregateMcaps({
      dates,
      mcapsById: universe({
        btc: constant(600 * G, dates),
        eth: constant(200 * G, dates),
        sol: constant(100 * G, dates),
        usdc: constant(40 * G, dates),
        usdt,
      }),
      stableIds: STABLE_IDS,
    });
    assert.equal(rows[29].stablesChg30d, null);
    assert.equal(rows[30].stablesChg30d, 10);
    assert.equal(rows[30].stablesChg90d, null);
  });

  test("the wide universe replaces the registry's non-stablecoin sum", () => {
    // registry non-stable 900B; universe top-150 sum 1,000B (BTC 600 + 400 alts)
    const [r] = aggregateMcaps({
      dates: ["2024-01-01"],
      mcapsById: universe(),
      stableIds: STABLE_IDS,
      universeNonStable: constant(1000 * G),
    });
    assert.equal(r.total, 1100); // 1,000 + 100 stables
    assert.equal(r.btcDomExStables, 60);
    assert.equal(r.btcDom, 54.55);
    assert.equal(r.altExEthStables, 200); // 1,000 − 600 − 200
  });

  test("registry-only days before the universe are scaled by the alt ratio at the seam", () => {
    // seam on 01-03: registry alts 300B, universe alts 450B → ×1.5 on earlier days
    const rows = aggregateMcaps({
      dates: DATES,
      mcapsById: universe(),
      stableIds: STABLE_IDS,
      universeNonStable: constant(1050 * G, DATES.slice(2)),
    });
    assert.deepEqual(
      rows.map((r) => r.btcDomExStables),
      [57.14, 57.14, 57.14, 57.14, 57.14], // 600 / (600 + 300 × 1.5) = 600 / 1,050
    );
  });

  test("throws when BTC has no market cap on an output date", () => {
    assert.throws(() =>
      aggregateMcaps({ dates: ["2023-12-01"], mcapsById: universe(), stableIds: STABLE_IDS, ffillDays: 0 }),
    );
  });
});
