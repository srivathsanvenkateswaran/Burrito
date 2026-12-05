/**
 * OHLC candles from daily rows, and their weekly/monthly resamples. Pure and
 * dependency-free so the PriceChart (client) and the build-time stats in
 * `weeklyStats.ts` share one definition of a "week".
 *
 * Weeks run Monday 00:00 UTC to Sunday 24:00 UTC and are labelled by their
 * Monday, as TradingView does for BTC: a crypto week closes on Sunday, and an
 * equity or index week closes on its last trading day (Friday, or Thursday
 * before a holiday) because that is the last row the week contains.
 */

export type Timeframe = "D" | "W" | "M";

export interface Candle {
  /** First day of the period (the day itself for D, Monday for W, the 1st for M). */
  date: string;
  /** Last daily row inside the period: the candle's close date. */
  end: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

/** A daily row whose open/high/low may be missing (close-only history). */
export interface DailyBar {
  date: string;
  close: number;
  open?: number | null;
  high?: number | null;
  low?: number | null;
}

/**
 * Daily candles. A row with no open/high/low, or with O = H = L = C (how the
 * close-only parts of the history are stored), gets a body from the previous
 * close to this close and no wicks, so a resampled week still has a sensible
 * open, high and low.
 */
export function dailyCandles(rows: DailyBar[]): Candle[] {
  const out: Candle[] = [];
  let prev: number | null = null;
  for (const r of rows) {
    const { open: o, high: h, low: l, close: c } = r;
    const real =
      o != null && h != null && l != null && !(o === h && h === l && l === c) && h >= l;
    if (real) {
      out.push({ date: r.date, end: r.date, open: o, high: Math.max(h, o, c), low: Math.min(l, o, c), close: c });
    } else {
      const open = prev ?? c;
      out.push({ date: r.date, end: r.date, open, high: Math.max(open, c), low: Math.min(open, c), close: c });
    }
    prev = c;
  }
  return out;
}

/** The Monday (UTC) of the week containing `date` (YYYY-MM-DD). */
export function weekStart(date: string): string {
  const t = Date.parse(`${date}T00:00:00Z`);
  const dow = new Date(t).getUTCDay(); // 0 = Sunday
  const back = (dow + 6) % 7;
  return new Date(t - back * 86_400_000).toISOString().slice(0, 10);
}

export function periodKey(date: string, tf: Timeframe): string {
  if (tf === "W") return weekStart(date);
  if (tf === "M") return `${date.slice(0, 7)}-01`;
  return date;
}

/** Aggregate daily candles into W or M candles (D returns the input). */
export function resample(daily: Candle[], tf: Timeframe): Candle[] {
  if (tf === "D") return daily;
  const out: Candle[] = [];
  for (const d of daily) {
    const key = periodKey(d.date, tf);
    const last = out.at(-1);
    if (last && last.date === key) {
      last.end = d.end;
      last.high = Math.max(last.high, d.high);
      last.low = Math.min(last.low, d.low);
      last.close = d.close;
    } else {
      out.push({ date: key, end: d.end, open: d.open, high: d.high, low: d.low, close: d.close });
    }
  }
  return out;
}

/** Simple moving average by position; the first `n - 1` entries are null. */
export function smaOf(values: number[], n: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= n) sum -= values[i - n];
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}
