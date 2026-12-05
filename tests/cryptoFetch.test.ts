import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  BINANCE_SPOT_HOSTS,
  fetchBinanceDaily,
  fetchCryptoDaily,
  fetchKrakenDaily,
  firstCloseOnlyDate,
  type DailyRow,
} from "../scripts/lib/marketData";

type FetchArgs = Parameters<typeof fetch>;
const originalFetch = global.fetch;

/** Stub global.fetch; records every requested URL. */
function stubFetch(handler: (url: string) => { status: number; body: unknown }): string[] {
  const calls: string[] = [];
  global.fetch = (async (input: FetchArgs[0]) => {
    const url = typeof input === "string" ? input : (input as URL | Request).toString();
    calls.push(url);
    const { status, body } = handler(url);
    return {
      ok: status >= 200 && status < 300,
      status,
      statusText: status === 451 ? "Unavailable For Legal Reasons" : String(status),
      json: async () => body,
      text: async () => JSON.stringify(body),
    } as Response;
  }) as typeof fetch;
  return calls;
}

afterEach(() => {
  global.fetch = originalFetch;
});

const ms = (date: string) => Date.parse(`${date}T00:00:00Z`);
/** Binance kline: [openTime, o, h, l, c, baseVol, closeTime, quoteVol, ...] */
const kline = (date: string, close: number) => [ms(date), "1", "2", "0.5", String(close), "10", ms(date) + 86_399_999, "1000", 1, "0", "0", "0"];
/** Kraken OHLC: [time(s), o, h, l, c, vwap, volume, count] */
const kraken = (date: string, close: number) => [ms(date) / 1000, "1", "2", "0.5", String(close), "1.5", "100", 7];

const VISION = BINANCE_SPOT_HOSTS[0];
const API = BINANCE_SPOT_HOSTS[1];

describe("fetchBinanceDaily host order", () => {
  test("tries data-api.binance.vision before api.binance.com", () => {
    assert.equal(VISION, "https://data-api.binance.vision");
    assert.equal(API, "https://api.binance.com");
  });

  test("uses the vision mirror and never touches api.binance.com when it answers", async () => {
    const calls = stubFetch(() => ({ status: 200, body: [kline("2026-11-29", 10), kline("2026-11-30", 11)] }));
    const rows = await fetchBinanceDaily("ETHUSDT", "2026-11-29");
    assert.deepEqual(rows.map((r) => [r.date, r.close, r.volumeUsd]), [
      ["2026-11-29", 10, 1000],
      ["2026-11-30", 11, 1000],
    ]);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].startsWith(`${VISION}/api/v3/klines?symbol=ETHUSDT`));
  });

  test("falls back to api.binance.com when the mirror fails", async () => {
    const calls = stubFetch((url) =>
      url.startsWith(VISION) ? { status: 503, body: {} } : { status: 200, body: [kline("2026-11-30", 11)] },
    );
    const rows = await fetchBinanceDaily("ETHUSDT", "2026-11-30");
    assert.equal(rows.length, 1);
    assert.deepEqual(calls.map((u) => new URL(u).origin), [VISION, API]);
  });

  test("throws naming every host's error when all fail (e.g. 451 geo-block)", async () => {
    stubFetch(() => ({ status: 451, body: {} }));
    await assert.rejects(fetchBinanceDaily("ETHUSDT", "2026-11-30"), (err: Error) => {
      assert.match(err.message, /data-api\.binance\.vision/);
      assert.match(err.message, /api\.binance\.com/);
      assert.match(err.message, /451/);
      return true;
    });
  });
});

describe("fetchKrakenDaily", () => {
  test("maps OHLC rows, derives USD volume from vwap × volume, and drops rows before start", async () => {
    stubFetch(() => ({
      status: 200,
      body: { error: [], result: { TONUSD: [kraken("2026-06-29", 1.6), kraken("2026-06-30", 1.51)], last: 0 } },
    }));
    const rows = await fetchKrakenDaily("TONUSD", "2026-06-30");
    assert.deepEqual(rows, [{ date: "2026-06-30", open: 1, high: 2, low: 0.5, close: 1.51, volumeUsd: 150 }]);
  });

  test("surfaces Kraken's error array", async () => {
    stubFetch(() => ({ status: 200, body: { error: ["EQuery:Unknown asset pair"] } }));
    await assert.rejects(fetchKrakenDaily("NOPE", "2026-06-30"), /Unknown asset pair/);
  });
});

describe("fetchCryptoDaily fallback", () => {
  const cutoff = "2026-12-01";

  test("Binance current through cutoff → no fallback call", async () => {
    const calls = stubFetch(() => ({ status: 200, body: [kline("2026-11-30", 1), kline("2026-12-01", 2)] }));
    const res = await fetchCryptoDaily(
      { symbol: "TONUSDT", fallback: { kind: "kraken", pair: "TONUSD" } },
      "2026-11-30",
      cutoff,
    );
    assert.equal(res.source, "binance");
    assert.ok(calls.every((u) => !u.includes("kraken")));
  });

  test("halted Binance pair → Kraken fills from Binance's last (partial) day, Kraken wins that day", async () => {
    stubFetch((url) =>
      url.includes("kraken")
        ? {
            status: 200,
            body: { error: [], result: { TONUSD: [kraken("2026-06-30", 1.51), kraken("2026-07-01", 1.56)] } },
          }
        : { status: 200, body: [kline("2026-06-29", 1.603), kline("2026-06-30", 1.6)] },
    );
    const res = await fetchCryptoDaily(
      { symbol: "TONUSDT", fallback: { kind: "kraken", pair: "TONUSD" } },
      "2026-06-29",
      cutoff,
    );
    assert.equal(res.source, "binance+kraken");
    assert.deepEqual(res.rows.map((r) => [r.date, r.close]), [
      ["2026-06-29", 1.603],
      ["2026-06-30", 1.51],
      ["2026-07-01", 1.56],
    ]);
  });

  test("Binance returns nothing after the halt → Kraken from the start date", async () => {
    const calls = stubFetch((url) =>
      url.includes("kraken")
        ? { status: 200, body: { error: [], result: { TONUSD: [kraken("2026-11-30", 2)] } } }
        : { status: 200, body: [] },
    );
    const res = await fetchCryptoDaily(
      { symbol: "TONUSDT", fallback: { kind: "kraken", pair: "TONUSD" } },
      "2026-11-30",
      cutoff,
    );
    assert.equal(res.source, "kraken");
    assert.equal(res.rows.length, 1);
    assert.ok(calls.some((u) => u.includes(`since=${ms("2026-11-30") / 1000}`)));
  });

  test("every Binance host blocked and no fallback → throws", async () => {
    stubFetch(() => ({ status: 451, body: {} }));
    await assert.rejects(fetchCryptoDaily({ symbol: "ETHUSDT" }, "2026-11-30", cutoff), /451/);
  });

  test("every Binance host blocked with a fallback → fallback answers", async () => {
    stubFetch((url) =>
      url.includes("kraken")
        ? { status: 200, body: { error: [], result: { TONUSD: [kraken("2026-12-01", 2)] } } }
        : { status: 451, body: {} },
    );
    const res = await fetchCryptoDaily(
      { symbol: "TONUSDT", fallback: { kind: "kraken", pair: "TONUSD" } },
      "2026-11-30",
      cutoff,
    );
    assert.equal(res.source, "kraken");
  });

  test("stale Binance pair without a fallback returns what Binance had", async () => {
    stubFetch(() => ({ status: 200, body: [kline("2026-06-30", 1.6)] }));
    const res = await fetchCryptoDaily({ symbol: "XUSDT" }, "2026-06-30", cutoff);
    assert.deepEqual(res.rows.map((r) => r.date), ["2026-06-30"]);
  });
});

describe("firstCloseOnlyDate", () => {
  const row = (date: string, close: number, volumeUsd: number, open = close): DailyRow => ({
    date,
    open,
    high: Math.max(open, close),
    low: Math.min(open, close),
    close,
    volumeUsd,
  });

  test("finds the first blockchain.info-style row on/after `since`", () => {
    const rows = [row("2016-01-01", 400, 0), row("2026-07-01", 60000, 5e9, 59000), row("2026-07-02", 61000, 0), row("2026-07-03", 62000, 0)];
    assert.equal(firstCloseOnlyDate(rows, "2017-08-17"), "2026-07-02");
  });

  test("returns null when every row since the cut has real OHLCV", () => {
    const rows = [row("2016-01-01", 400, 0), row("2026-07-01", 60000, 5e9, 59000)];
    assert.equal(firstCloseOnlyDate(rows, "2017-08-17"), null);
  });
});
