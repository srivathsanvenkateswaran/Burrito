import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { mergeRows, writeSeries, readSeries, type DailyRow, type DailySeries } from "../scripts/lib/marketData";
import { closeStore } from "../src/lib/store/db";

describe("mergeRows", () => {
  const a: DailyRow[] = [
    { date: "2020-01-01", open: 1, high: 1, low: 1, close: 1, volumeUsd: 0 },
    { date: "2020-01-02", open: 2, high: 2, low: 2, close: 2, volumeUsd: 0 },
  ];

  test("merging a series with itself is idempotent", () => {
    const merged = mergeRows(a, a);
    assert.deepEqual(merged, a);
    assert.deepEqual(mergeRows(merged, merged), merged);
  });

  test("rows from `preferred` win on date conflicts", () => {
    const base: DailyRow[] = [{ date: "2020-01-01", open: 1, high: 1, low: 1, close: 1, volumeUsd: 0 }];
    const preferred: DailyRow[] = [{ date: "2020-01-01", open: 9, high: 9, low: 9, close: 9, volumeUsd: 0 }];
    const merged = mergeRows(base, preferred);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].close, 9);
  });

  test("merges and sorts rows from disjoint dates", () => {
    const base: DailyRow[] = [{ date: "2020-01-03", open: 3, high: 3, low: 3, close: 3, volumeUsd: 0 }];
    const preferred: DailyRow[] = [{ date: "2020-01-01", open: 1, high: 1, low: 1, close: 1, volumeUsd: 0 }];
    const merged = mergeRows(base, preferred);
    assert.deepEqual(
      merged.map((r) => r.date),
      ["2020-01-01", "2020-01-03"],
    );
  });
});

describe("writeSeries / readSeries round-trip (throwaway database)", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "burrito-marketdata-"));
  const before = process.env.BURRITO_DB;
  process.env.BURRITO_DB = path.join(tmpDir, "test.duckdb");

  after(async () => {
    await closeStore();
    if (before === undefined) delete process.env.BURRITO_DB;
    else process.env.BURRITO_DB = before;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("round-trips asset/quote/updatedAt/rows", async () => {
    const series: DailySeries = {
      asset: "TEST",
      quote: "USD",
      updatedAt: "2024-01-01T00:00:00.000Z",
      rows: [
        { date: "2020-01-01", open: 1, high: 1.5, low: 0.5, close: 1.2, volumeUsd: 100 },
        { date: "2020-01-02", open: 1.2, high: 1.3, low: 1.1, close: 1.25, volumeUsd: 200, adjClose: 1.24, volume: 50 },
      ],
    };
    assert.deepEqual(await writeSeries(series, "TEST", "test"), { added: 2, updated: 0, removed: 0 });
    assert.deepEqual(await readSeries("TEST"), series);
  });

  test("a rewrite only touches changed days and drops removed ones", async () => {
    const series: DailySeries = {
      asset: "TEST",
      quote: "USD",
      updatedAt: "2024-01-02T00:00:00.000Z",
      rows: [
        { date: "2020-01-02", open: 1.2, high: 1.3, low: 1.1, close: 1.26, volumeUsd: 200, adjClose: 1.24, volume: 50 },
        { date: "2020-01-03", open: 1.3, high: 1.3, low: 1.3, close: 1.3, volumeUsd: 0 },
      ],
    };
    assert.deepEqual(await writeSeries(series, "TEST", "test"), { added: 1, updated: 1, removed: 1 });
    assert.deepEqual(await readSeries("test"), series);
  });

  test("writeSeries with an explicit id stores under that id", async () => {
    const series: DailySeries = {
      asset: "005930.KS",
      quote: "KRW",
      updatedAt: "2024-01-01T00:00:00.000Z",
      rows: [{ date: "2020-01-01", open: 100, high: 100, low: 100, close: 100, volumeUsd: 0 }],
    };
    await writeSeries(series, "samsung", "naver");
    assert.equal(await readSeries("005930.KS"), null);
    assert.deepEqual(await readSeries("samsung"), series);
  });

  test("readSeries returns null for a missing asset", async () => {
    assert.equal(await readSeries("does-not-exist"), null);
  });
});
