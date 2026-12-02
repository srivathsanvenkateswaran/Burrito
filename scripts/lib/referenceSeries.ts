/**
 * BTC's daily series is built from two kinds of input:
 *
 * - a reference close: Coin Metrics' `PriceUSD`, the daily fixing of its
 *   multi-exchange USD reference rate at 00:00 UTC (the end of the labelled
 *   day), from 2010 to the latest published day;
 * - candles with real intraday ranges where an exchange history exists:
 *   Binance BTC/USDT from 2017-08-17 and Yahoo's BTC-USD (an aggregated USD
 *   price) from 2014-09-17 to 2017-08-16.
 *
 * Every day's close is the reference close. A candle on the same day is
 * rescaled by reference ÷ candle close, so the wicks and the open keep their
 * position relative to the close while the level follows the reference.
 * That removes the Binance USDT premium/discount (USDT traded 1.5–6% below
 * par in Oct–Nov 2018), which moved RSI, the 2018 low and the 2022
 * September-hike low, and the one-day lag of the blockchain.info daily
 * averages the series used before 2017. Days without a reference close yet
 * (Coin Metrics publishes a few hours after midnight UTC) keep the candle
 * as it is until the next run replaces it. Days with no candle are
 * close-only (open = high = low = close, zero volume).
 */
import type { DailyRow } from "./marketData";

/** Seven significant digits: cents on a $60k price, enough digits on a $0.07 one. */
export function sig7(v: number): number {
  return Number(v.toPrecision(7));
}

/**
 * One row per date ≥ `from` that has a reference close or a candle, sorted.
 * `candles` must hold at most one row per date (merge sources beforehand).
 */
export function composeReferenceSeries(
  reference: Map<string, number>,
  candles: DailyRow[],
  from: string,
): DailyRow[] {
  const byDate = new Map<string, DailyRow>();
  for (const c of candles) if (c.date >= from) byDate.set(c.date, c);
  const dates = new Set<string>([...byDate.keys()]);
  for (const [d, v] of reference) if (d >= from && v > 0) dates.add(d);

  const out: DailyRow[] = [];
  for (const date of [...dates].sort()) {
    const ref = reference.get(date);
    const c = byDate.get(date);
    if (ref === undefined || !(ref > 0)) {
      if (c) out.push(c); // provisional: no reference close published yet
      continue;
    }
    const close = sig7(ref);
    if (!c || !(c.close > 0)) {
      out.push({ date, open: close, high: close, low: close, close, volumeUsd: 0 });
      continue;
    }
    const k = ref / c.close;
    const open = sig7(c.open * k);
    out.push({
      date,
      open,
      high: Math.max(sig7(c.high * k), open, close),
      low: Math.min(sig7(c.low * k), open, close),
      close,
      volumeUsd: c.volumeUsd,
    });
  }
  return out;
}
