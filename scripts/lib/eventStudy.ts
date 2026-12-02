/**
 * Event-window ROI: an asset's path around a list of dated events, on a
 * calendar-day axis relative to each event (negative days before it),
 * normalised to the close on a chosen day, plus the average path and a ±1σ
 * band across past events, per-event stats, and which event (if any) is
 * still in progress.
 *
 * Generalises `eventRoiByDate` in ./metrics.ts, which is forward-only and
 * stops each path at the next event. Here windows can overlap (a path after
 * the 2022 first hike runs through the September 2022 hike) because each
 * study asks "what happened in the N days around this kind of event".
 *
 * Pure functions with no Node imports: scripts/compute-events.ts precomputes
 * the windows, and the browser re-normalises and re-averages them when the
 * reader picks another normalisation day or event set.
 */
import { daysBetween } from "./metrics";

export interface CloseRow {
  date: string;
  close: number;
}

export interface EventInput {
  date: string;
  label: string;
  tags?: string[];
  tentative?: boolean;
}

/** `[day, pct]`: calendar days from the event, % change from the normalisation close. */
export type DayPct = [number, number];

export interface EventWindow {
  label: string;
  date: string;
  tags: string[];
  tentative?: boolean;
  /** Date of the close the path is normalised to (the last close on or before `normDay`). */
  baseDate: string;
  /** The event's window runs past the last close: the path is still being written. */
  inProgress: boolean;
  points: DayPct[];
}

export interface WindowOptions {
  /** Calendar days before the event to include (≥ 0). */
  pre: number;
  /** Calendar days after the event to include (≥ 0). */
  post: number;
  /** Day whose close is 0%: 0 = the event day, −30 = a month before. */
  normDay?: number;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * One window per event, oldest first. `rows` must be sorted by date. Each
 * path holds every close from `date − pre` to `date + post` (calendar days),
 * as % change from the last close on or before day `normDay`; on a 5-day
 * market a weekend event normalises to the Friday close. Events with no
 * close in [−pre, normDay] (before the asset's history, or a future event
 * whose normalisation day hasn't come) are skipped.
 */
export function eventWindowRoi(
  rows: CloseRow[],
  events: EventInput[],
  { pre, post, normDay = 0 }: WindowOptions,
): EventWindow[] {
  const out: EventWindow[] = [];
  if (rows.length === 0) return out;
  const last = rows[rows.length - 1].date;
  const sorted = [...events].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const ev of sorted) {
    const lo = Math.min(-pre, normDay);
    const inWindow: { day: number; close: number; date: string }[] = [];
    for (const r of rows) {
      const day = daysBetween(ev.date, r.date);
      if (day < lo) continue;
      if (day > post) break;
      inWindow.push({ day, close: r.close, date: r.date });
    }
    let base: { day: number; close: number; date: string } | undefined;
    for (const p of inWindow) {
      if (p.day <= normDay) base = p;
      else break;
    }
    if (!base || !(base.close > 0)) continue;
    const b = base.close;
    out.push({
      label: ev.label,
      date: ev.date,
      tags: ev.tags ?? [],
      ...(ev.tentative ? { tentative: true } : {}),
      baseDate: base.date,
      inProgress: daysBetween(ev.date, last) < post,
      points: inWindow
        .filter((p) => p.day >= -pre)
        .map((p) => [p.day, round2((p.close / b - 1) * 100)] as DayPct),
    });
  }
  return out;
}

/**
 * Value of a path at `day`: the last point on or before it, or null when
 * `day` is outside the path's span — before its first point, or after
 * `through` (default: its last point). Pass the window's end as `through`
 * for a finished event, so +365 on a 5-day market whose day 365 fell on a
 * Saturday reads the Friday close.
 */
export function valueAt(points: DayPct[], day: number, through?: number): number | null {
  if (points.length === 0) return null;
  const end = through ?? points[points.length - 1][0];
  if (day < points[0][0] || day > end) return null;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid][0] <= day) lo = mid;
    else hi = mid - 1;
  }
  return points[lo][1];
}

/**
 * Re-base a path to the close on `normDay` (the last point on or before it).
 * Returns null when the path has no point on or before `normDay`.
 */
export function renormalize(points: DayPct[], normDay: number): DayPct[] | null {
  let base: number | null = null;
  for (const [d, v] of points) {
    if (d <= normDay) base = v;
    else break;
  }
  if (base === null) return null;
  const k = 1 + base / 100;
  if (!(k > 0)) return null;
  return points.map(([d, v]) => [d, round2(((1 + v / 100) / k - 1) * 100)]);
}

export interface AveragePoint {
  day: number;
  mean: number;
  /** Sample standard deviation (n − 1); null when n < 2. */
  sd: number | null;
  n: number;
}

/**
 * Mean and ±1σ of several paths on every calendar day from the earliest to
 * the latest day any path covers. Each path is forward-filled over its own
 * span (weekends and holidays take the prior close). A day is kept only when
 * at least `minN` paths cover it — by default 2, or half the paths when that
 * is more — so the tail of the average isn't one long-running event.
 */
export function averagePath(paths: DayPct[][], minN?: number): AveragePoint[] {
  const live = paths.filter((p) => p.length > 0);
  if (live.length === 0) return [];
  const need = minN ?? Math.max(Math.min(2, live.length), Math.ceil(live.length / 2));
  const start = Math.min(...live.map((p) => p[0][0]));
  const end = Math.max(...live.map((p) => p[p.length - 1][0]));
  const cursors = live.map(() => 0);
  const out: AveragePoint[] = [];
  for (let day = start; day <= end; day++) {
    const vals: number[] = [];
    live.forEach((p, k) => {
      if (day < p[0][0] || day > p[p.length - 1][0]) return;
      while (cursors[k] + 1 < p.length && p[cursors[k] + 1][0] <= day) cursors[k]++;
      vals.push(p[cursors[k]][1]);
    });
    if (vals.length < need) continue;
    const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
    const sd =
      vals.length < 2
        ? null
        : Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / (vals.length - 1));
    out.push({ day, mean: round2(mean), sd: sd === null ? null : round2(sd), n: vals.length });
  }
  return out;
}

export const STAT_DAYS = [30, 90, 180, 365] as const;

export interface EventStats {
  /** Lowest % on or after `from`, and the day it printed (first occurrence). */
  min: number | null;
  minDay: number | null;
  max: number | null;
  maxDay: number | null;
  /** % at +30/+90/+180/+365 days (forward-filled); null if the path doesn't reach that day. */
  at: Record<(typeof STAT_DAYS)[number], number | null>;
}

/**
 * Min/max (and their days) over the path from day `from` onward — 0 for
 * "after the event", or the normalisation day when that is earlier — plus
 * the return at fixed horizons up to day `through` (see `valueAt`).
 */
export function eventStats(points: DayPct[], from = 0, through?: number): EventStats {
  let min: number | null = null;
  let minDay: number | null = null;
  let max: number | null = null;
  let maxDay: number | null = null;
  for (const [d, v] of points) {
    if (d < from) continue;
    if (min === null || v < min) {
      min = v;
      minDay = d;
    }
    if (max === null || v > max) {
      max = v;
      maxDay = d;
    }
  }
  const at = {} as EventStats["at"];
  for (const h of STAT_DAYS) at[h] = valueAt(points, h, through);
  return { min, minDay, max, maxDay, at };
}

/** Calendar days from `eventDate` to `lastDate`: the "today = day N" counter for an in-progress event. */
export function todayDay(eventDate: string, lastDate: string): number {
  return daysBetween(eventDate, lastDate);
}

export interface StudyPath {
  label: string;
  date: string;
  tags: string[];
  tentative?: boolean;
  inProgress: boolean;
  points: DayPct[];
  stats: EventStats;
}

export interface StudySummary {
  /** Every included event, re-normalised, oldest first; `current` is among them. */
  paths: StudyPath[];
  /** Average and ±1σ of every included path except the current one. */
  average: AveragePoint[];
  averageStats: EventStats | null;
  /** The latest included event whose window is still open, with today's day number. */
  current: { label: string; date: string; today: number } | null;
}

/**
 * Everything a study chart shows for one normalisation day and one event
 * set: re-normalised paths with their stats, the average/±1σ of the past
 * events, and the in-progress event with its "today = day N" counter.
 * Events that cannot be normalised at `normDay` drop out.
 */
export function summarizeStudy(
  windows: EventWindow[],
  opts: { normDay: number; post: number; lastDate: string; include?: (w: EventWindow) => boolean },
): StudySummary {
  const { normDay, post, lastDate, include = () => true } = opts;
  const from = Math.min(0, normDay);
  const paths: StudyPath[] = [];
  for (const w of windows) {
    if (!include(w)) continue;
    const points = renormalize(w.points, normDay);
    if (!points || points.length === 0) continue;
    const through = w.inProgress ? Math.min(post, todayDay(w.date, lastDate)) : post;
    paths.push({
      label: w.label,
      date: w.date,
      tags: w.tags,
      ...(w.tentative ? { tentative: true } : {}),
      inProgress: w.inProgress,
      points,
      stats: eventStats(points, from, through),
    });
  }
  const live = paths.filter((p) => p.inProgress);
  const cur = live.length > 0 ? live[live.length - 1] : null;
  const priors = paths.filter((p) => p !== cur);
  const average = averagePath(priors.map((p) => p.points));
  const avgPoints: DayPct[] = average.map((a) => [a.day, a.mean]);
  return {
    paths,
    average,
    averageStats: avgPoints.length > 0 ? eventStats(avgPoints, from) : null,
    current: cur ? { label: cur.label, date: cur.date, today: todayDay(cur.date, lastDate) } : null,
  };
}

/** A named subset of a study's events, picked by tag (no tags = every event). */
export interface StudyFilter {
  id: string;
  label: string;
  tags?: string[];
}

/** One study for one asset, as scripts/compute-events.ts writes it. */
export interface StudyData {
  pre: number;
  post: number;
  /** Normalisation days the reader can pick from; the first is the default. */
  normDays: number[];
  filters: StudyFilter[];
  /** Default axis: "pct" = % change on a linear axis, "multiple" = 1 + pct/100 on a log axis (the reader can switch). */
  valueMode: "pct" | "multiple";
  /** Short noun for the x-axis label ("hike", "IPO", "inauguration"). */
  eventNoun: string;
  windows: EventWindow[];
}

export interface EventStudiesFile {
  updatedThrough: string;
  studies: Record<string, StudyData>;
}

/** True when a window passes a filter (any of its tags matches). */
export function matchesFilter(w: { tags: string[] }, f: StudyFilter | undefined): boolean {
  if (!f || !f.tags || f.tags.length === 0) return true;
  return f.tags.some((t) => w.tags.includes(t));
}
