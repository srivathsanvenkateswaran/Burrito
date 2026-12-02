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
 * Every day's close is the reference close. The candle's open, high and low
 * are rescaled by the venue's level against the reference: the median of
 * reference ÷ candle close over the seven days centred on that day
 * (`levelRatios`). That removes the Binance USDT premium/discount (USDT
 * traded 1.5–6% below par in Oct–Nov 2018), which moved RSI, the 2018 low and
 * the 2022 September-hike low, and the one-day lag of the blockchain.info
 * daily averages the series used before 2017.
 *
 * The ratio is smoothed because on a single fast day the 00:00 UTC fixing
 * and one venue's close can sit 1–12% apart (2017-12-23: Binance 13,300,
 * reference 14,911) while that venue's wicks are real prints. Scaling the
 * wicks by that one day's gap moved them away from the USD charts: the week
 * of 2021-03-15 read H 61,196 / L 52,897 against TradingView's BTCUSD
 * 60,583 / 53,237 (+1.0% / −0.6%), and the 2017 high became 20,209. With the
 * seven-day median the same week is within 0.3%, and the mean wick error on
 * the TradingView weeks checked in tests/cowen-calibration.test.ts halves. Days without a reference close yet
 * (Coin Metrics publishes a few hours after midnight UTC) keep the candle
 * as it is until the next run replaces it. Days with no candle are
 * close-only (open = high = low = close, zero volume).
 */
import type { DailyRow } from "./marketData";

/** Seven significant digits: cents on a $60k price, enough digits on a $0.07 one. */
export function sig7(v: number): number {
  return Number(v.toPrecision(7));
}

/** Days on each side of the median window for the venue's level ratio. */
export const LEVEL_HALF_WINDOW = 3;

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

/**
 * For each candle date with a reference close: the median of reference ÷
 * candle close over the candles within ±LEVEL_HALF_WINDOW calendar days that
 * also have one. Candles before `from` count as context.
 */
export function levelRatios(reference: Map<string, number>, candles: DailyRow[]): Map<string, number> {
  const pts = candles
    .filter((c) => c.close > 0 && (reference.get(c.date) ?? 0) > 0)
    .map((c) => ({ date: c.date, day: dayNumber(c.date), r: reference.get(c.date)! / c.close }))
    .sort((a, b) => a.day - b.day);
  const out = new Map<string, number>();
  let lo = 0;
  let hi = 0;
  for (const p of pts) {
    while (pts[lo].day < p.day - LEVEL_HALF_WINDOW) lo++;
    while (hi < pts.length && pts[hi].day <= p.day + LEVEL_HALF_WINDOW) hi++;
    out.set(p.date, median(pts.slice(lo, hi).map((q) => q.r)));
  }
  return out;
}

/**
 * One row per date ≥ `from` that has a reference close or a candle, sorted.
 * `candles` must hold at most one row per date (merge sources beforehand);
 * candles before `from` are used only for the level ratio.
 */
export function composeReferenceSeries(
  reference: Map<string, number>,
  candles: DailyRow[],
  from: string,
): DailyRow[] {
  const byDate = new Map<string, DailyRow>();
  for (const c of candles) if (c.date >= from) byDate.set(c.date, c);
  const level = levelRatios(reference, candles);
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
    const k = level.get(date) ?? ref / c.close;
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
