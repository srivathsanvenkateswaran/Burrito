import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  altseasonIndex,
  breadthIndex,
  buildSnapshot,
  classifyCoin,
  universeTotals,
  type Snapshot,
} from "../scripts/lib/universe";

function days(n: number, from = "2024-01-01"): string[] {
  return Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
}

describe("classifyCoin", () => {
  const dates = days(30);
  const eth = new Map(dates.map((d, i) => [d, 2000 + i * 10]));
  const refs = new Map([["eth", eth]]);

  test("listed stablecoins and derivatives are excluded by id", () => {
    assert.equal(classifyCoin("usdt", [], refs), "stable");
    assert.equal(classifyCoin("wbtc", [], refs), "derivative");
  });

  test("a new coin pinned to $1 is a stablecoin", () => {
    const prices = dates.map((date, i) => ({ date, price: 1 + (i % 3) * 0.001 }));
    assert.equal(classifyCoin("newusd", prices, refs), "stable");
  });

  test("a new coin that tracks ETH at a fixed ratio is a derivative", () => {
    const prices = dates.map((date) => ({ date, price: eth.get(date)! * 1.17 }));
    assert.equal(classifyCoin("newsteth", prices, refs), "derivative");
  });

  test("an ordinary coin, or one with too little history, is a coin", () => {
    const prices = dates.map((date, i) => ({ date, price: 5 + Math.sin(i) }));
    assert.equal(classifyCoin("alt", prices, refs), "coin");
    assert.equal(classifyCoin("newusd", prices.slice(0, 10).map((p) => ({ ...p, price: 1 })), refs), "coin");
  });
});

describe("buildSnapshot / universeTotals", () => {
  test("ranks by market cap, keeps the top N, stores $M", () => {
    const s = buildSnapshot(
      "2026-12-01",
      [
        { id: "eth", price: 1661.2, mcap: 203.1e9 },
        { id: "btc", price: 59596.64, mcap: 1199e9 },
        { id: "dust", price: 1, mcap: 1e6 },
      ],
      2,
    );
    assert.deepEqual(s, ["2026-12-01", [["btc", 59596.6, 1199000], ["eth", 1661.2, 203100]]]);
    assert.equal(universeTotals([s]).get("2026-12-01"), 1402.1e9);
    assert.equal(universeTotals([s], 1).get("2026-12-01"), 1199e9);
  });
});

/** Snapshot rows for `ids` with a price per day from `price(id, dayIndex)`. */
function snaps(ids: string[], n: number, price: (id: string, i: number) => number): Snapshot[] {
  return days(n).map((date, i): Snapshot => [date, ids.map((id, k) => [id, price(id, i), 1000 - k])]);
}

describe("altseasonIndex", () => {
  test("share of the top-N alts that beat BTC over the window", () => {
    // btc doubles; a triples, b is flat, c doubles exactly (not a beat), d is a gold token (left out)
    const ids = ["btc", "a", "b", "c", "xaut"];
    const growth: Record<string, number> = { btc: 2, a: 3, b: 1, c: 2, xaut: 5 };
    const rows = snaps(ids, 11, (id, i) => 1 + ((growth[id] - 1) * i) / 10);
    const out = altseasonIndex(rows, { windowDays: 10, from: "2024-01-01", minCount: 1 });
    assert.deepEqual(out, [{ date: "2024-01-11", value: 33.3, count: 3 }]);
  });

  test("membership is the day's top N and the benchmark counts toward it", () => {
    const rows = snaps(["btc", "a", "b"], 11, (id, i) => (id === "a" ? 1 + i : 1));
    // top 2 = btc + a → only a is compared, and it beat flat BTC
    assert.deepEqual(altseasonIndex(rows, { top: 2, windowDays: 10, from: "2024-01-01", minCount: 1 }), [
      { date: "2024-01-11", value: 100, count: 1 },
    ]);
  });

  test("a coin without a price at the window start is not counted", () => {
    const rows = snaps(["btc", "a", "b"], 11, () => 1);
    rows[0][1] = rows[0][1].filter((c) => c[0] !== "b"); // b missing on day 0
    assert.equal(altseasonIndex(rows, { windowDays: 10, from: "2024-01-01", minCount: 1 })[0].count, 1);
  });
});

describe("breadthIndex", () => {
  test("advances, declines, the running sum and the share above the SMA", () => {
    // a rises every day, b falls every day, c is flat
    const rows = snaps(["a", "b", "c"], 4, (id, i) => (id === "a" ? 10 + i : id === "b" ? 10 - i : 10));
    const out = breadthIndex(rows, { smaDays: 3, from: "2024-01-02", minMa: 1 });
    assert.deepEqual(out[0], { date: "2024-01-02", adv: 1, dec: 1, advPct: 50, adi: 0, abi: 0, above20wPct: null });
    // day 3: a 12 > SMA(10,11,12)=11, b 8 < 9, c 10 = 10 → 1 of 3 above
    assert.deepEqual(out[1], { date: "2024-01-03", adv: 1, dec: 1, advPct: 50, adi: 0, abi: 0, above20wPct: 33.3 });
  });

  test("only the day's top N count, and a coin new to the universe needs yesterday's price", () => {
    const rows = snaps(["a", "b"], 2, (id, i) => (id === "a" ? 1 + i : 2 - i));
    rows[0][1] = rows[0][1].filter((c) => c[0] !== "b");
    const [r] = breadthIndex(rows, { top: 2, from: "2024-01-02" });
    assert.equal(r.adv, 1);
    assert.equal(r.dec, 0);
  });
});
