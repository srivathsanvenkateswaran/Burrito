import { getPriceSeries, replacePriceSeries, type PriceRow } from "../../src/lib/store/prices";

export interface DailyRow {
  date: string; // YYYY-MM-DD (UTC for crypto; exchange-local trading date for equities/indices)
  open: number;
  high: number;
  low: number;
  close: number;
  volumeUsd: number; // quote-asset volume (equities: volume × close; indices: 0)
  adjClose?: number; // dividend-adjusted close where the source provides it (Yahoo)
  volume?: number; // native-unit volume (shares) where the source provides it
}

export interface DailySeries {
  asset: string;
  quote: string;
  updatedAt: string;
  rows: DailyRow[];
}

const DAY_MS = 86_400_000;

export function toUtcDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Last fully closed UTC day (today's candle is still forming). */
export function lastClosedUtcDate(): string {
  return toUtcDate(Date.now() - DAY_MS);
}

async function getJson(url: string): Promise<any> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

/**
 * blockchain.info market-price — free, no key, daily average BTC price back
 * to 2010. Close-only (OHLC collapsed to the daily price, volume unknown);
 * the last-resort update fallback when both Binance and Coin Metrics fail.
 * BTC only. Each point is stamped at the midnight that ends the day it
 * averages: the value at timestamp D equals Coin Metrics' and Binance's
 * close for D − 1 (median error 0.25% that way, 1.4% unshifted), so it is
 * labelled one day earlier.
 */
export async function fetchBlockchainInfoDaily(): Promise<DailyRow[]> {
  const url =
    "https://api.blockchain.info/charts/market-price?timespan=all&format=json&sampled=false";
  const body = await getJson(url);
  if (body.status !== "ok") throw new Error(`blockchain.info: ${JSON.stringify(body).slice(0, 200)}`);
  return (body.values as { x: number; y: number }[])
    .filter((v) => v.y > 0)
    .map((v) => ({
      date: toUtcDate(v.x * 1000 - DAY_MS),
      open: v.y,
      high: v.y,
      low: v.y,
      close: v.y,
      volumeUsd: 0,
    }));
}

/** First day of the stored BTC series (Coin Metrics prices start 2010-07-18 on a handful of trades). */
export const BTC_HISTORY_START = "2010-08-18";

const COINMETRICS_API = "https://community-api.coinmetrics.io/v4/timeseries/asset-metrics";

/**
 * Coin Metrics community API, `PriceUSD` (the daily 00:00 UTC fixing of its
 * USD reference rate, labelled with the day it closes) from `startDate`,
 * full precision, excluding today's still-forming value. Free, no key,
 * ~10 requests / 6 s per IP; one asset's whole history fits in one page.
 */
export async function fetchCoinMetricsPrice(asset: string, startDate: string): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const today = toUtcDate(Date.now());
  let url: string | undefined =
    `${COINMETRICS_API}?assets=${asset}&metrics=PriceUSD&frequency=1d&start_time=${startDate}` +
    `&page_size=10000&paging_from=start`;
  while (url) {
    const res = await fetch(url, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (burrito)" } });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
    const body = (await res.json()) as { data: { time: string; PriceUSD?: string | null }[]; next_page_url?: string };
    for (const r of body.data) {
      const date = r.time.slice(0, 10);
      const v = r.PriceUSD == null ? NaN : Number(r.PriceUSD);
      if (date < today && Number.isFinite(v) && v > 0) out.set(date, v);
    }
    url = body.next_page_url;
  }
  return out;
}

/**
 * Spot-klines hosts, tried in order. data-api.binance.vision is Binance's
 * public market-data mirror: same /api/v3 responses, but not geo-blocked.
 * api.binance.com answers HTTP 451 to US IPs (GitHub-hosted runners), which
 * froze every alt series from 2026-09-14 until this ordering was added.
 */
export const BINANCE_SPOT_HOSTS = [
  "https://data-api.binance.vision",
  "https://api.binance.com",
] as const;

/** Earliest BTCUSDT candle on Binance. */
export const BINANCE_BTC_LISTING = "2017-08-17";

async function fetchBinanceDailyFrom(host: string, symbol: string, startDate: string): Promise<DailyRow[]> {
  const rows: DailyRow[] = [];
  let start = Date.parse(`${startDate}T00:00:00Z`);
  for (;;) {
    const url = `${host}/api/v3/klines?symbol=${symbol}&interval=1d&limit=1000&startTime=${start}`;
    const batch = (await getJson(url)) as any[];
    if (batch.length === 0) break;
    for (const k of batch) {
      rows.push({
        date: toUtcDate(k[0]),
        open: Number(k[1]),
        high: Number(k[2]),
        low: Number(k[3]),
        close: Number(k[4]),
        volumeUsd: Number(k[7]), // quote-asset volume
      });
    }
    if (batch.length < 1000) break;
    start = batch[batch.length - 1][0] + DAY_MS;
  }
  return rows;
}

/**
 * Binance klines — free, no key, daily candles since listing (~2017-08 for BTC).
 * Preferred source where available; paginated 1000 candles per call. Tries
 * each host in `hosts` and throws only when all of them fail.
 */
export async function fetchBinanceDaily(
  symbol: string,
  startDate: string,
  hosts: readonly string[] = BINANCE_SPOT_HOSTS,
): Promise<DailyRow[]> {
  const errors: string[] = [];
  for (const host of hosts) {
    try {
      return await fetchBinanceDailyFrom(host, symbol, startDate);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  throw new Error(`all Binance hosts failed for ${symbol}: ${errors.join(" | ")}`);
}

/**
 * Kraken OHLC — free, no key, reachable from the US. Returns at most the
 * latest 720 daily candles (the API ignores older `since` values), so it
 * serves as an append source, not a history source. Rows: [time, open,
 * high, low, close, vwap, volume(base), count]; USD volume ≈ volume × vwap.
 * Includes today's still-forming candle; callers trim to the cutoff.
 */
export async function fetchKrakenDaily(pair: string, startDate: string): Promise<DailyRow[]> {
  const since = Math.floor(Date.parse(`${startDate}T00:00:00Z`) / 1000);
  const body = await getJson(
    `https://api.kraken.com/0/public/OHLC?pair=${pair}&interval=1440&since=${since}`,
  );
  if (Array.isArray(body.error) && body.error.length > 0) {
    throw new Error(`Kraken ${pair}: ${body.error.join(", ")}`);
  }
  const key = Object.keys(body.result ?? {}).find((k) => k !== "last");
  if (!key) throw new Error(`Kraken ${pair}: no OHLC in response`);
  return (body.result[key] as any[])
    .map((k) => ({
      date: toUtcDate(Number(k[0]) * 1000),
      open: Number(k[1]),
      high: Number(k[2]),
      low: Number(k[3]),
      close: Number(k[4]),
      volumeUsd: Number((Number(k[6]) * Number(k[5])).toFixed(2)),
    }))
    .filter((r) => r.date >= startDate);
}

export interface CryptoPriceSource {
  symbol: string; // Binance pair, e.g. "SOLUSDT"
  fallback?: { kind: "kraken"; pair: string };
}

export interface CryptoFetchResult {
  rows: DailyRow[];
  /** which sources answered, e.g. "binance", "kraken", "binance+kraken" */
  source: string;
}

/**
 * Daily candles for a Binance-listed coin, with an optional non-Binance
 * fallback. The fallback is used when Binance fails outright or when its
 * newest candle is older than `cutoff` (pair halted or delisted, e.g.
 * TONUSDT since 2026-06-30). In the second case the fallback refetches from
 * Binance's last date too, because a halted pair's final candle covers only
 * part of the day.
 */
export async function fetchCryptoDaily(
  src: CryptoPriceSource,
  startDate: string,
  cutoff: string,
): Promise<CryptoFetchResult> {
  let primary: DailyRow[] = [];
  let primaryErr: unknown = null;
  try {
    primary = await fetchBinanceDaily(src.symbol, startDate);
  } catch (err) {
    primaryErr = err;
  }
  const lastPrimary = primary.at(-1)?.date;
  if (lastPrimary && lastPrimary >= cutoff) return { rows: primary, source: "binance" };
  if (!src.fallback) {
    if (primaryErr) throw primaryErr;
    return { rows: primary, source: "binance" };
  }

  const from = lastPrimary && lastPrimary > startDate ? lastPrimary : startDate;
  try {
    const fallback = await fetchKrakenDaily(src.fallback.pair, from);
    return {
      rows: mergeRows(primary, fallback),
      source: primary.length > 0 ? "binance+kraken" : "kraken",
    };
  } catch (err) {
    const fbMsg = err instanceof Error ? err.message : String(err);
    if (primary.length > 0) {
      console.warn(`${src.symbol}: kraken fallback failed (${fbMsg}); keeping Binance rows.`);
      return { rows: primary, source: "binance" };
    }
    throw new Error(`${src.symbol}: ${primaryErr ?? "Binance returned no rows"} | kraken: ${fbMsg}`);
  }
}

/**
 * First row on/after `since` that came from a close-only fallback
 * (open = high = low = close, zero volume). Binance candles
 * always carry volume, so these mark days worth refetching once Binance is
 * reachable again.
 */
export function firstCloseOnlyDate(rows: DailyRow[], since: string): string | null {
  for (const r of rows) {
    if (r.date < since) continue;
    if (r.volumeUsd === 0 && r.open === r.close && r.high === r.close && r.low === r.close) return r.date;
  }
  return null;
}

/** Merge sources by date; rows from `preferred` win on conflicts. */
export function mergeRows(base: DailyRow[], preferred: DailyRow[]): DailyRow[] {
  const byDate = new Map<string, DailyRow>();
  for (const r of base) byDate.set(r.date, r);
  for (const r of preferred) byDate.set(r.date, r);
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** The stored daily series for a registry id (or symbol, lowercased), from the database. */
export async function readSeries(asset: string): Promise<DailySeries | null> {
  return (await getPriceSeries(asset.toLowerCase())) as DailySeries | null;
}

/**
 * Stores a series as the new state of `id` (default: the symbol, lowercased;
 * e.g. samsung / 005930.KS). Only new or changed days are written, tagged
 * with `source`; unchanged history keeps its original source.
 */
export async function writeSeries(
  series: DailySeries,
  id: string = series.asset,
  source: string | ((row: DailyRow) => string) = "unknown",
): Promise<{ added: number; updated: number; removed: number }> {
  const { added, updated, removed } = await replacePriceSeries(
    id.toLowerCase(),
    { asset: series.asset, quote: series.quote, updatedAt: series.updatedAt },
    series.rows,
    source as string | ((row: PriceRow) => string),
  );
  return { added, updated, removed };
}
