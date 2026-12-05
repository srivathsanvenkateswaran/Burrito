/**
 * Storage layer round trips on a throwaway database: every dataset kind
 * reads back exactly as written, incremental upserts merge by date, and the
 * sync cache loads on demand.
 */
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "burrito-store-"));
process.env.BURRITO_DB = path.join(dir, "test.duckdb");

import { closeStore, query } from "../src/lib/store/db";
import { kindForKey, listDatasets, loadDataset, saveDataset, deleteDataset } from "../src/lib/store/datasets";
import { getPrices, lastPriceDate, upsertPrices } from "../src/lib/store/prices";
import { getObservations, lastSeriesDate, upsertSeriesRows } from "../src/lib/store/observations";
import { clearDataCache, hasDataset, readDataset, readDatasetOrNull, withData } from "../src/lib/store/sync";
import { latestSchemaVersion } from "../src/lib/store/db";

after(async () => {
  await closeStore();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("dataset routing", () => {
  test("keys map to the table that holds them", () => {
    assert.equal(kindForKey("raw/btc/daily"), "prices");
    assert.equal(kindForKey("raw/fred/dgs10"), "series");
    assert.equal(kindForKey("raw/gold/history-daily"), "series");
    assert.equal(kindForKey("raw/universe/top"), "universe");
    assert.equal(kindForKey("raw/sec/shares"), "shares");
    assert.equal(kindForKey("metrics/btc/daily"), "frame");
    assert.equal(kindForKey("metrics/btc/monthly-returns"), "frame");
    assert.equal(kindForKey("metrics/mcap-aggregates"), "frame");
    assert.equal(kindForKey("metrics/btc/distributions"), "blob");
    assert.equal(kindForKey("metrics/comparisons"), "blob");
  });
});

describe("round trips", () => {
  before(async () => {
    // Opening for write applies the migrations.
    await query("SELECT 1");
  });

  test("migrations are applied up to the latest file", async () => {
    const [{ v }] = await query<{ v: number }>("SELECT max(version)::INTEGER AS v FROM schema_version");
    assert.equal(v, latestSchemaVersion());
  });

  const cases: [string, unknown][] = [
    [
      "raw/tst/daily",
      {
        asset: "TST",
        quote: "USD",
        updatedAt: "2026-12-01T00:00:00.000Z",
        rows: [
          { date: "1990-01-02", open: 1, high: 1, low: 1, close: 1, volumeUsd: 0 },
          { date: "1990-01-03", open: 1.1, high: 1.2, low: 0.9, close: 0.1 + 0.2, volumeUsd: 12.5, adjClose: 0.3, volume: 40 },
        ],
      },
    ],
    [
      "raw/onchain/tst",
      {
        updatedAt: "x",
        metrics: ["A", "B"],
        rows: [
          { date: "2020-01-01", A: 1, B: null },
          { date: "2020-01-02", A: null, B: 2.5 },
        ],
      },
    ],
    ["raw/fred/tst", { updatedAt: "x", fredId: "TSTX", rows: [{ date: "2020-01-01", value: 3 }] }],
    ["raw/silver/monthly-history", { source: "wb", rows: [{ month: "1960-01", close: 0.91 }, { month: "1960-02", close: 0.92 }] }],
    [
      "metrics/tst/daily",
      {
        updatedThrough: "2020-01-02",
        regression: { slope: 1, intercept: 2, sigma: 3 },
        rows: [
          { date: "2020-01-01", close: 1, fair: null, bandLow: 1, bandHigh: 2, risk: null, fanPosition: null, sma20w: null, ema21w: null, sma50w: null, sma200w: null, mayer: null, rsi14: null, roi1y: null },
          { date: "2020-01-02", close: 2, fair: 1.5, bandLow: 1, bandHigh: 2, risk: 0.5, fanPosition: 0.4, sma20w: 1, ema21w: 1, sma50w: 1, sma200w: 1, mayer: 1, rsi14: 50, roi1y: 0.1 },
        ],
      },
    ],
    ["metrics/tst/fan", { taus: [0.1, 0.9], rows: [{ date: "2020-01-01", q: [1, 2.5] }] }],
    ["metrics/tst/monthly-returns", [{ year: 2020, month: 1, pct: 1.5 }, { year: 2020, month: 2, pct: -2 }]],
    ["metrics/breadth", { rows: [{ date: "2020-01-01", adv: 1, dec: 2, advPct: null, adi: 0, abi: 1, above20wPct: 40 }] }],
    ["metrics/tst/distributions", { benford: [{ digit: 1, actual: 0.3, expected: 0.301 }], cyclePeaks: ["2021-11-08"] }],
    ["raw/universe/top", { size: 2, rows: [["2020-01-01", [["btc", 7000, 130000], ["eth", 130, null]]]] }],
    [
      "raw/sec/shares",
      { updatedAt: "x", byId: { aapl: { shares: 10, asOf: "2026-06-30", source: "s" }, tsm: { shares: 5, asOf: "2026-06-30", source: "t", adrRatio: 5 } } },
    ],
  ];

  for (const [key, value] of cases) {
    test(`${key} reads back identical`, async () => {
      await saveDataset(key, value);
      assert.deepStrictEqual(await loadDataset(key), value);
    });
  }

  test("a frame field without a column is refused", async () => {
    await assert.rejects(saveDataset("metrics/tst/ta", { rows: [{ date: "2020-01-01", close: 1, newMetric: 2 }] }), /add a migration/);
  });

  test("missing datasets read as null; delete removes the rows", async () => {
    assert.equal(await loadDataset("raw/nope/daily"), null);
    await deleteDataset("raw/fred/tst");
    assert.equal(await loadDataset("raw/fred/tst"), null);
    assert.deepStrictEqual(await getObservations("fred:TSTX"), []);
  });
});

describe("incremental prices", () => {
  test("upsert adds new days, rewrites the overlap and keeps the rest", async () => {
    await saveDataset("raw/inc/daily", {
      asset: "INC",
      quote: "USD",
      updatedAt: "a",
      rows: [
        { date: "2020-01-01", close: 1 },
        { date: "2020-01-02", close: 2 },
        { date: "2020-01-03", close: 3 },
      ],
    });
    const r = await upsertPrices(
      "inc",
      [
        { date: "2020-01-03", close: 3.5, volumeUsd: 9 },
        { date: "2020-01-04", close: 4 },
      ],
      "test",
      { updatedAt: "b" },
    );
    assert.deepStrictEqual(r, { added: 1, updated: 1, lastDate: "2020-01-04" });
    assert.deepStrictEqual(
      (await getPrices("inc")).map((p) => [p.date, p.close, p.volumeUsd]),
      [
        ["2020-01-01", 1, undefined],
        ["2020-01-02", 2, undefined],
        ["2020-01-03", 3.5, 9],
        ["2020-01-04", 4, undefined],
      ],
    );
    const file = (await loadDataset<{ updatedAt: string; rows: unknown[] }>("raw/inc/daily"))!;
    assert.equal(file.updatedAt, "b");
    assert.equal(file.rows.length, 4);
    const [info] = await listDatasets("raw/inc/");
    assert.deepStrictEqual([info.rowCount, info.firstDate, info.lastDate], [4, "2020-01-01", "2020-01-04"]);
    const [{ source }] = await query<{ source: string }>(
      "SELECT source FROM prices WHERE asset_id = 'inc' AND date = '2020-01-04'",
    );
    assert.equal(source, "test");
  });

  test("deleteAfter drops a provisional tail before the upsert", async () => {
    await upsertPrices("inc", [], "test", {}, { deleteAfter: "2020-01-02" });
    assert.equal(await lastPriceDate("inc"), "2020-01-02");
  });

  test("a new asset is created on first upsert", async () => {
    await upsertPrices("fresh", [{ date: "2021-05-01", close: 10 }], "test", { asset: "FRS", quote: "USDT", updatedAt: "c" });
    assert.deepStrictEqual(await loadDataset("raw/fresh/daily"), {
      asset: "FRS",
      quote: "USDT",
      updatedAt: "c",
      rows: [{ date: "2021-05-01", close: 10 }],
    });
  });
});

describe("incremental series", () => {
  test("rows merge by date; new fields become new series", async () => {
    await saveDataset("raw/derivs/tst-btc", { updatedAt: "a", rows: [{ date: "2020-01-01", oiBase: 1, oiUsd: 10 }] });
    const r = await upsertSeriesRows(
      "raw/derivs/tst-btc",
      [
        { date: "2020-01-01", oiBase: 1.5, oiUsd: 15 },
        { date: "2020-01-02", oiBase: 2, oiUsd: 20, contracts: 3 },
      ],
      { updatedAt: "b" },
    );
    assert.deepStrictEqual(r, { added: 1, updated: 1 });
    assert.deepStrictEqual(await loadDataset("raw/derivs/tst-btc"), {
      updatedAt: "b",
      rows: [
        { date: "2020-01-01", oiBase: 1.5, oiUsd: 15, contracts: null },
        { date: "2020-01-02", oiBase: 2, oiUsd: 20, contracts: 3 },
      ],
    });
    assert.equal(await lastSeriesDate("raw/derivs/tst-btc"), "2020-01-02");
    assert.deepStrictEqual(await getObservations("binance:tst-btc:contracts"), [
      { date: "2020-01-02", value: 3 },
    ]);
  });

  test("monthly datasets report their last month", async () => {
    assert.equal(await lastSeriesDate("raw/silver/monthly-history"), "1960-02");
  });
});

describe("sync cache", () => {
  test("withData loads what the synchronous code asks for", async () => {
    clearDataCache();
    assert.throws(() => readDataset("raw/inc/daily"), /not loaded/);
    let runs = 0;
    const out = await withData(() => {
      runs++;
      const a = readDataset<{ rows: unknown[] }>("raw/inc/daily");
      const b = readDatasetOrNull("raw/none/daily");
      return { n: a.rows.length, b, has: hasDataset("raw/inc/daily"), hasNot: hasDataset("raw/none/daily") };
    });
    assert.deepStrictEqual(out, { n: 2, b: null, has: true, hasNot: false });
    assert.equal(runs, 4); // inc, none, catalog, then the clean run
    // Cached now: a second call runs once.
    runs = 0;
    await withData(() => {
      runs++;
      return readDataset("raw/inc/daily");
    });
    assert.equal(runs, 1);
  });

  test("missing datasets throw a plain error, not DataPending", async () => {
    await assert.rejects(
      withData(() => readDataset("raw/none/daily")),
      /no dataset raw\/none\/daily/,
    );
  });
});
