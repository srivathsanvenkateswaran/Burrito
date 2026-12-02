/**
 * Client-side math for the overlay charts: averages and ±1σ envelopes across
 * YTD paths and day-indexed event paths, re-basing at a chosen start month or
 * normalisation day, and per-line drawdown stats. Pure; safe on the client.
 */
import { meanStd } from "./cyclePhase";

export interface MdPoint {
  md: string; // "MM-DD"
  pct: number;
}

export interface DayPoint {
  day: number;
  value: number;
}

/** Path values are either multiples of the anchor price (1 = flat) or % returns (0 = flat). */
export type PathKind = "multiple" | "pct";

/** Every month-day of a leap year, "01-01" … "12-31" (366 entries). */
export const ALL_MD: string[] = (() => {
  const out: string[] = [];
  for (let t = Date.UTC(2000, 0, 1); t < Date.UTC(2001, 0, 1); t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(5, 10));
  }
  return out;
})();

function monthStart(startMonth: number): string {
  return `${String(startMonth).padStart(2, "0")}-01`;
}

/**
 * A YTD path re-based to start at `startMonth` (1 = January = unchanged): the
 * points from the 1st of that month on, as % change from the price on the 1st,
 * the same convention the YTD series use for 1 January. That price is the
 * last close on or before the 1st: the close on the 1st itself when there is
 * one (crypto), otherwise the previous month's last close, which then gets a
 * 0% point on the 1st. A path with no close before the 1st starts from its
 * first close in the window.
 */
export function rebaseYtd(points: MdPoint[], startMonth: number): MdPoint[] {
  if (startMonth <= 1) return points;
  const from = monthStart(startMonth);
  const first = points.findIndex((p) => p.md >= from);
  if (first === -1) return [];
  const kept = points.slice(first);
  const carried = kept[0].md !== from && first > 0;
  const base = 1 + (carried ? points[first - 1].pct : kept[0].pct) / 100;
  const out = kept.map((p) => ({ md: p.md, pct: Number((((1 + p.pct / 100) / base - 1) * 100).toFixed(2)) }));
  return carried ? [{ md: from, pct: 0 }, ...out] : out;
}

export interface BandPoint {
  md: string;
  mean: number;
  lo: number;
  hi: number;
  n: number;
}

/**
 * Mean and ±1σ (population) of several YTD paths by month-day, from
 * `startMonth`. Each path is forward-filled across days it has no close for
 * (weekends, holidays, 29 Feb), from its first point to its last; a year whose
 * last point is in the final week of December is treated as finished and
 * filled through 31 Dec. Only month-days where every path contributes are
 * returned, so the line never jumps when a year drops out.
 */
export function ytdAverage(paths: MdPoint[][], startMonth = 1): BandPoint[] {
  const rebased = paths.map((p) => rebaseYtd(p, startMonth)).filter((p) => p.length > 0);
  if (rebased.length === 0) return [];
  const from = monthStart(Math.max(startMonth, 1));
  const filled = rebased.map((pts) => {
    const map = new Map<string, number>();
    const last = pts[pts.length - 1].md;
    const end = last >= "12-24" ? "12-31" : last;
    let j = 0;
    let cur: number | null = null;
    for (const md of ALL_MD) {
      if (md < from || md > end) continue;
      while (j < pts.length && pts[j].md <= md) cur = pts[j++].pct;
      if (cur !== null) map.set(md, cur);
    }
    return map;
  });
  const out: BandPoint[] = [];
  for (const md of ALL_MD) {
    if (md < from) continue;
    const vals = filled.map((m) => m.get(md)).filter((v): v is number => v !== undefined);
    if (vals.length !== filled.length) continue;
    const s = meanStd(vals)!;
    out.push({ md, mean: s.mean, lo: s.mean - s.std, hi: s.mean + s.std, n: vals.length });
  }
  return out;
}

/**
 * Value of a day-indexed path at `day`, carrying the last point forward over
 * gaps (non-trading days). `null` outside the path's first…last day.
 */
export function valueAt(points: DayPoint[], day: number): number | null {
  if (points.length === 0 || day < points[0].day || day > points[points.length - 1].day) return null;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid].day <= day) lo = mid;
    else hi = mid - 1;
  }
  return points[lo].value;
}

/**
 * Re-express a path relative to its value on `normDay`, so every line passes
 * through 1× (or 0%) there. `null` when the path does not cover that day.
 */
export function normalizePath(points: DayPoint[], normDay: number, kind: PathKind): DayPoint[] | null {
  const base = valueAt(points, normDay);
  if (base === null) return null;
  if (kind === "multiple") {
    if (base <= 0) return null;
    return points.map((p) => ({ day: p.day, value: p.value / base }));
  }
  const b = 1 + base / 100;
  if (b <= 0) return null;
  return points.map((p) => ({ day: p.day, value: ((1 + p.value / 100) / b - 1) * 100 }));
}

export interface DayBandPoint {
  day: number;
  mean: number;
  lo: number;
  hi: number;
}

/**
 * Average of several day-indexed paths with a ±1σ envelope, on every integer
 * day that all paths cover (and inside [from, to] when given).
 *
 * Both multiples and % paths use the arithmetic mean and the population σ
 * (divide by n), the convention of the reference charts these overlays
 * reproduce: the average of 2013, 2017 and 2021 peak paths is 0.80
 * (0.67–0.93) at day 1061 this way. A geometric mean (of ln multiples) would
 * read 0.78. A lower band that would fall to 0× or below is dropped from the
 * log-axis chart by the caller; the mean itself is always positive.
 */
export function averagePaths(
  paths: DayPoint[][],
  kind: PathKind,
  from = -Infinity,
  to = Infinity,
): DayBandPoint[] {
  const usable = paths.filter((p) => p.length > 0);
  if (usable.length === 0) return [];
  const start = Math.max(from, ...usable.map((p) => p[0].day));
  const end = Math.min(to, ...usable.map((p) => p[p.length - 1].day));
  const out: DayBandPoint[] = [];
  for (let d = Math.ceil(start); d <= end; d++) {
    const vals = usable.map((p) => valueAt(p, d)) as number[];
    const s = meanStd(vals)!;
    out.push({ day: d, mean: s.mean, lo: s.mean - s.std, hi: s.mean + s.std });
  }
  return out;
}

export interface PathStats {
  /** % change from the normalisation point at the window's lowest value, and the day it printed. */
  lowPct: number;
  lowDay: number;
  highPct: number;
  highDay: number;
  /** Deepest peak-to-trough decline inside the window, in %, and the day of that trough. */
  maxDdPct: number;
  maxDdDay: number;
  lastPct: number;
  lastDay: number;
}

/**
 * Low, high, deepest drawdown and last value of a (normalised) path inside
 * [from, to]. `null` when no point falls in the window.
 */
export function pathStats(points: DayPoint[], kind: PathKind, from = -Infinity, to = Infinity): PathStats | null {
  const inWin = points.filter((p) => p.day >= from && p.day <= to);
  if (inWin.length === 0) return null;
  const level = (v: number) => (kind === "multiple" ? v : 1 + v / 100);
  const pct = (v: number) => (level(v) - 1) * 100;
  let low = inWin[0];
  let high = inWin[0];
  let peak = level(inWin[0].value);
  let maxDd = 0;
  let maxDdDay = inWin[0].day;
  for (const p of inWin) {
    const l = level(p.value);
    if (l < level(low.value)) low = p;
    if (l > level(high.value)) high = p;
    if (l > peak) peak = l;
    const dd = peak > 0 ? l / peak - 1 : 0;
    if (dd < maxDd) {
      maxDd = dd;
      maxDdDay = p.day;
    }
  }
  const last = inWin[inWin.length - 1];
  return {
    lowPct: pct(low.value),
    lowDay: low.day,
    highPct: pct(high.value),
    highDay: high.day,
    maxDdPct: maxDd * 100,
    maxDdDay,
    lastPct: pct(last.value),
    lastDay: last.day,
  };
}
