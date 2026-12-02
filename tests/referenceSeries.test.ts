import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { composeReferenceSeries, sig7 } from "../scripts/lib/referenceSeries";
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
