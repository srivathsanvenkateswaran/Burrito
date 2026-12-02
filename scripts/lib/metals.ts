/**
 * Pure helpers behind the metals and cross-asset ratio charts: price ratios,
 * month-end resampling and the monthly trend band, lowest-close lookups for
 * the lead/lag table, and peak-/low-aligned paths for analogue overlays.
 * No I/O; the chart layer (src/lib/metalsSpec.ts) loads the series.
 */
import { ema, rsi, sma } from "./metrics";

export interface Close {
  date: string;
  close: number;
}

export interface Point {
  date: string;
  value: number;
}

const DAY_MS = 86_400_000;

/** Calendar days from `a` to `b` (YYYY-MM-DD). */
export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

/**
 * num/den on every date both series have a close. Driven by `den`'s dates,
 * so a ratio of a 7-day asset (BTC) to a 5-day one (gold) lands on the
 * 5-day asset's trading days.
 */
export function ratioSeries(num: Close[], den: Close[]): Point[] {
  const byDate = new Map(num.map((r) => [r.date, r.close]));
  const out: Point[] = [];
  for (const d of den) {
    const n = byDate.get(d.date);
    if (n === undefined || !(d.close > 0)) continue;
    out.push({ date: d.date, value: n / d.close });
  }
  return out;
}

/**
 * Percent change of the last value against the last value of the previous
 * calendar year. Null when the series has no row in the previous year.
 */
export function ytdChange(points: Point[]): number | null {
  if (points.length === 0) return null;
  const last = points[points.length - 1];
  const year = last.date.slice(0, 4);
  let base: Point | null = null;
  for (const p of points) {
    if (p.date.slice(0, 4) < year) base = p;
    else break;
  }
  return base ? (last.value / base.value - 1) * 100 : null;
}

/** Median of the values (mean of the middle two for an even count); null when empty. */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export interface MonthClose {
  /** YYYY-MM */
  month: string;
  close: number;
}

/** Last close of each calendar month, in order. The final month may be partial. */
export function monthEndCloses(rows: Close[]): MonthClose[] {
  const out: MonthClose[] = [];
  for (const r of rows) {
    const month = r.date.slice(0, 7);
    if (out.length && out[out.length - 1].month === month) out[out.length - 1].close = r.close;
    else out.push({ month, close: r.close });
  }
  return out;
}

/**
 * `recent` plus every `history` month that `recent` lacks — before it starts,
 * and inside any gap in it — in month order. Months after `recent` ends are
 * not taken from history (the current month belongs to `recent`).
 */
export function spliceMonthly(history: MonthClose[], recent: MonthClose[]): MonthClose[] {
  if (recent.length === 0) return [...history];
  const have = new Set(recent.map((r) => r.month));
  const last = recent[recent.length - 1].month;
  const fill = history.filter((h) => !have.has(h.month) && h.month < last);
  return [...fill, ...recent].sort((a, b) => a.month.localeCompare(b.month));
}

/** Collapse sorted YYYY-MM months into "a → b" runs of consecutive months. */
export function monthRuns(months: string[]): string[] {
  const idx = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
  const runs: string[] = [];
  let start = "";
  let prev = "";
  for (const m of months) {
    if (start && idx(m) === idx(prev) + 1) {
      prev = m;
      continue;
    }
    if (start) runs.push(start === prev ? start : `${start} → ${prev}`);
    start = m;
    prev = m;
  }
  if (start) runs.push(start === prev ? start : `${start} → ${prev}`);
  return runs;
}

export interface MonthlyTrendRow {
  month: string;
  close: number;
  sma20: number | null;
  ema21: number | null;
  rsi14: number | null;
}

/** The monthly bull-market support band (20-month SMA, 21-month EMA) and 14-month RSI. */
export function monthlyTrend(months: MonthClose[]): MonthlyTrendRow[] {
  const closes = months.map((m) => m.close);
  const s = sma(closes, 20);
  const e = ema(closes, 21);
  const r = rsi(closes, 14);
  return months.map((m, i) => ({ month: m.month, close: m.close, sma20: s[i], ema21: e[i], rsi14: r[i] }));
}

/** Lowest close with from ≤ date ≤ to; null when the series has no row in the window. */
export function lowestClose(rows: Close[], from: string, to: string): Close | null {
  let best: Close | null = null;
  for (const r of rows) {
    if (r.date < from || r.date > to) continue;
    if (!best || r.close < best.close) best = r;
  }
  return best;
}

/** Highest close with from ≤ date ≤ to; null when the series has no row in the window. */
export function highestClose(rows: Close[], from: string, to: string): Close | null {
  let best: Close | null = null;
  for (const r of rows) {
    if (r.date < from || r.date > to) continue;
    if (!best || r.close > best.close) best = r;
  }
  return best;
}

export interface Episode {
  label: string;
  from: string;
  to: string;
}

export interface EpisodeLows {
  label: string;
  from: string;
  to: string;
  /** The window runs past the last data date, so a lower low can still print. */
  open: boolean;
  lows: Record<string, Close | null>;
  /** Calendar days from the reference asset's low to each asset's low (positive = later). */
  gapDays: Record<string, number | null>;
}

/**
 * For each episode window, every asset's lowest close and how many calendar
 * days it came after (positive) or before (negative) the reference asset's.
 * `lastDate` decides whether a window is still open.
 */
export function episodeLows(
  episodes: Episode[],
  series: Record<string, Close[]>,
  reference: string,
  lastDate: string,
): EpisodeLows[] {
  return episodes.map((ep) => {
    const lows: Record<string, Close | null> = {};
    for (const [id, rows] of Object.entries(series)) lows[id] = lowestClose(rows, ep.from, ep.to);
    const ref = lows[reference];
    const gapDays: Record<string, number | null> = {};
    for (const id of Object.keys(series)) {
      const low = lows[id];
      gapDays[id] = ref && low ? dayDiff(ref.date, low.date) : null;
    }
    return { label: ep.label, from: ep.from, to: ep.to, open: ep.to > lastDate, lows, gapDays };
  });
}

export interface DayPoint {
  day: number;
  value: number;
}

/**
 * Closes from `before` calendar days ahead of `anchor` to `after` days past
 * it, as multiples of the anchor-date close and keyed by calendar days from
 * the anchor (negative before it). The anchor is the first row on or after
 * `anchorDate`; null when there is none.
 */
export function anchoredPath(rows: Close[], anchorDate: string, before: number, after: number): DayPoint[] | null {
  const anchor = rows.find((r) => r.date >= anchorDate);
  if (!anchor) return null;
  const out: DayPoint[] = [];
  for (const r of rows) {
    const day = dayDiff(anchor.date, r.date);
    if (day < -before || day > after) continue;
    out.push({ day, value: r.close / anchor.close });
  }
  return out;
}

export interface BullAnchors {
  low: Close;
  peak: Close;
}

/**
 * A bull market's low and peak: the highest close in [from, to], and the
 * lowest close in the `lookbackDays` before that peak.
 */
export function bullAnchors(rows: Close[], from: string, to: string, lookbackDays: number): BullAnchors | null {
  const peak = highestClose(rows, from, to);
  if (!peak) return null;
  const start = new Date(Date.parse(`${peak.date}T00:00:00Z`) - lookbackDays * DAY_MS).toISOString().slice(0, 10);
  const low = lowestClose(rows, start, peak.date);
  return low ? { low, peak } : null;
}
