import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { composeReferenceSeries, levelRatios, sig7 } from "../scripts/lib/referenceSeries";
import type { DailyRow } from "../scripts/lib/marketData";

const candle = (date: string, open: number, high: number, low: number, close: number, volumeUsd = 1000): DailyRow => ({
  date,
  open,
  high,
  low,
  close,
  volumeUsd,
});

describe("composeReferenceSeries", () => {
  test("a candle is rescaled to the reference close, wicks keep their relative size", () => {
    // Binance 103 (USDT at a 3% discount), reference 100 → k = 100/103
    const [r] = composeReferenceSeries(new Map([["2018-11-20", 100]]), [candle("2018-11-20", 103, 113.3, 92.7, 103)], "2018-01-01");
    assert.equal(r.close, 100);
    assert.equal(r.open, 100);
    assert.equal(r.high, 110); // 113.3 / 1.03
    assert.equal(r.low, 90); // 92.7 / 1.03
    assert.equal(r.volumeUsd, 1000); // volume is not rescaled
  });

  test("wicks follow the venue's seven-day level, not one day's close gap", () => {
    // The venue sits 1% under the reference all week, except on 01-04, when
    // its close is 5% under (a fast move around the fixing). Day 01-04's
    // wicks are scaled by the weekly 1%, not by that day's 5%.
    const dates = ["2021-01-01", "2021-01-02", "2021-01-03", "2021-01-04", "2021-01-05", "2021-01-06", "2021-01-07"];
    const ref = new Map(dates.map((d) => [d, 101] as [string, number]));
    const candles = dates.map((d) => (d === "2021-01-04" ? candle(d, 96.19, 105, 95, 96.19) : candle(d, 100, 102, 98, 100)));
    const level = levelRatios(ref, candles);
    assert.equal(level.get("2021-01-04"), 1.01);
    const r = composeReferenceSeries(ref, candles, "2021-01-01").find((x) => x.date === "2021-01-04")!;
    assert.equal(r.close, 101);
    assert.equal(r.high, 106.05); // 105 × 1.01, not 105 × 101/96.19 = 110.25
    assert.equal(r.low, 95.95);
  });

  test("candles before `from` count toward the level but are not output", () => {
    const ref = new Map([
      ["2021-01-01", 102],
      ["2021-01-02", 102],
      ["2021-01-03", 102],
      ["2021-01-04", 102],
    ]);
    const candles = ["2021-01-01", "2021-01-02", "2021-01-03"].map((d) => candle(d, 100, 100, 100, 100));
    candles.push(candle("2021-01-04", 100, 110, 90, 102 / 1.1));
    const rows = composeReferenceSeries(ref, candles, "2021-01-04");
    assert.equal(rows.length, 1);
    // median of 1.02, 1.02, 1.02, 1.1 → 1.02
    assert.equal(rows[0].high, 112.2);
  });

  test("a day without a candle is close-only with zero volume", () => {
    const [r] = composeReferenceSeries(new Map([["2013-12-04", 1134.932]]), [], "2010-08-18");
    assert.deepEqual(r, { date: "2013-12-04", open: 1134.932, high: 1134.932, low: 1134.932, close: 1134.932, volumeUsd: 0 });
  });

  test("a day without a reference close keeps its candle unchanged (provisional)", () => {
    const c = candle("2026-12-02", 59600, 61000, 59000, 60500);
    const rows = composeReferenceSeries(new Map([["2026-12-01", 59596.64]]), [candle("2026-12-01", 1, 1, 1, 1), c], "2026-12-01");
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[1], c);
  });

  test("high and low always bracket the open and the close", () => {
    // A candle whose rescaled wick would sit inside the body (close-to-close
    // drift between two venues) is widened to contain it.
    const [r] = composeReferenceSeries(new Map([["2020-01-01", 105]]), [candle("2020-01-01", 100, 101, 99, 100)], "2019-01-01");
    assert.equal(r.close, 105);
    assert.ok(r.high >= r.close && r.high >= r.open);
    assert.ok(r.low <= r.close && r.low <= r.open);
  });

  test("days before `from` are dropped and output is sorted", () => {
    const rows = composeReferenceSeries(
      new Map([
        ["2010-08-17", 0.07],
        ["2010-08-19", 0.07],
        ["2010-08-18", 0.068],
      ]),
      [],
      "2010-08-18",
    );
    assert.deepEqual(rows.map((r) => r.date), ["2010-08-18", "2010-08-19"]);
  });

  test("sig7 keeps cents on BTC and enough digits on 2010 prices", () => {
    assert.equal(sig7(59596.6386637873), 59596.64);
    assert.equal(sig7(0.0747357288135593), 0.07473573);
  });
});
