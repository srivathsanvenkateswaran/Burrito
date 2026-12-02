/**
 * Weekly-candle statistics: red/green streaks, 1- and 2-week changes,
 * capitulation weeks, distance from the 50W/200W SMAs, follow-through after a
 * 50W reclaim, and drawdown from a rolling 52-week high. Pure functions over
 * the candles from `candles.ts`; `chartSpec.ts` calls them at build time.
 */
import { smaOf, type Candle } from "./candles";

const pct = (a: number, b: number) => (a / b - 1) * 100;
const round = (v: number, dp = 2) => Number(v.toFixed(dp));
const DAY = 86_400_000;

function dow(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/**
 * Separates the last weekly candle when its week has not closed yet. A week is
 * closed once it contains its closing day: Sunday (`closeDow` 0) for crypto,
 * Friday (5) for equities and indices.
 */
export function splitInProgress(
  weekly: Candle[],
  closeDow: number,
): { complete: Candle[]; current: Candle | null } {
  const last = weekly.at(-1);
  if (!last) return { complete: [], current: null };
  const endDow = dow(last.end);
  // days from Monday, with Sunday = 6
  const offset = (d: number) => (d + 6) % 7;
  if (offset(endDow) >= offset(closeDow)) return { complete: weekly, current: null };
  return { complete: weekly.slice(0, -1), current: last };
}

export type CandleColor = "green" | "red" | "flat";

export function candleColor(c: Candle): CandleColor {
  if (c.close > c.open) return "green";
  if (c.close < c.open) return "red";
  return "flat";
}

export interface Streak {
  color: "green" | "red";
  /** First and last candle of the run (period start dates). */
  start: string;
  end: string;
  weeks: number;
  /** Last close vs first open, in %. */
  pct: number;
}

/** Runs of consecutive same-coloured candles, oldest first. A flat candle ends a run. */
export function streaks(candles: Candle[]): Streak[] {
  const out: Streak[] = [];
  let run: { color: "green" | "red"; from: number } | null = null;
  const close = (to: number) => {
    if (!run) return;
    const first = candles[run.from];
    const last = candles[to];
    out.push({
      color: run.color,
      start: first.date,
      end: last.date,
      weeks: to - run.from + 1,
      pct: round(pct(last.close, first.open)),
    });
    run = null;
  };
  candles.forEach((c, i) => {
    const col = candleColor(c);
    if (run && run.color !== col) close(i - 1);
    if (col !== "flat" && !run) run = { color: col, from: i };
  });
  if (run) close(candles.length - 1);
  return out;
}

/** Per candle: +n while inside the nth green candle of a run, −n for red, 0 for flat. */
export function streakSeries(candles: Candle[]): { date: string; value: number }[] {
  let n = 0;
  let prev: CandleColor = "flat";
  return candles.map((c) => {
    const col = candleColor(c);
    n = col === "flat" ? 0 : col === prev ? n + 1 : 1;
    prev = col;
    return { date: c.date, value: col === "red" ? -n : n };
  });
}

/** Close-to-close % change over `lag` candles. */
export function pctChanges(candles: Candle[], lag: number): { date: string; value: number }[] {
  const out: { date: string; value: number }[] = [];
  for (let i = lag; i < candles.length; i++) {
    out.push({ date: candles[i].date, value: round(pct(candles[i].close, candles[i - lag].close)) });
  }
  return out;
}

/**
 * Counts values into buckets of `step` between `min` and `max`, with an open
 * bucket at each end. Inner buckets are labelled by their lower edge ("−10"
 * holds [−10, −5)); the ends read "< −30" and "≥ +30".
 */
export function histogram(
  values: number[],
  step: number,
  min: number,
  max: number,
): { labels: string[]; counts: number[] } {
  const fmt = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");
  const inner = Math.round((max - min) / step);
  const labels = [`< ${fmt(min)}`];
  for (let k = 0; k < inner; k++) labels.push(fmt(min + k * step));
  labels.push(`≥ ${fmt(max)}`);
  const counts = new Array(labels.length).fill(0);
  for (const v of values) {
    if (v < min) counts[0]++;
    else if (v >= max) counts[labels.length - 1]++;
    else counts[1 + Math.floor((v - min) / step)]++;
  }
  return { labels, counts };
}

export interface WeekMove {
  date: string;
  open: number;
  low: number;
  close: number;
  /** Close vs the previous week's close, %. */
  weekPct: number;
  /** Intra-week low vs the week's open, %: the depth of the candle's wick. */
  openToLowPct: number;
  /** Close vs the close two weeks earlier, %. */
  twoWeekPct: number | null;
}

/** The `n` weeks with the deepest open-to-low move, deepest first. */
export function worstWeeks(weekly: Candle[], n: number): WeekMove[] {
  const moves: WeekMove[] = [];
  for (let i = 1; i < weekly.length; i++) {
    const c = weekly[i];
    moves.push({
      date: c.date,
      open: c.open,
      low: c.low,
      close: c.close,
      weekPct: round(pct(c.close, weekly[i - 1].close)),
      openToLowPct: round(pct(c.low, c.open)),
      twoWeekPct: i >= 2 ? round(pct(c.close, weekly[i - 2].close)) : null,
    });
  }
  return moves.sort((a, b) => a.openToLowPct - b.openToLowPct).slice(0, n);
}

export interface SmaDistancePoint {
  date: string;
  sma: number;
  /** Weekly close vs the SMA, %. */
  closePct: number;
  /** Weekly low vs the SMA, %. */
  lowPct: number;
  /** Weekly high vs the SMA, %. */
  highPct: number;
}

/** Distance of each weekly candle from the `n`-week SMA of weekly closes. */
export function smaDistance(weekly: Candle[], n: number): SmaDistancePoint[] {
  const sma = smaOf(weekly.map((c) => c.close), n);
  return weekly.flatMap((c, i) => {
    const s = sma[i];
    if (s === null) return [];
    return [
      {
        date: c.date,
        sma: s,
        closePct: round(pct(c.close, s)),
        lowPct: round(pct(c.low, s)),
        highPct: round(pct(c.high, s)),
      },
    ];
  });
}

/**
 * Greedy extremes: take the most extreme value first, then the next most
 * extreme at least `gapWeeks` away from every one already taken, and so on,
 * keeping only values beyond `threshold`. Returned in date order.
 */
export function pickExtremes<T extends { date: string }>(
  points: T[],
  value: (p: T) => number,
  opts: { mode: "min" | "max"; threshold: number; gapWeeks: number },
): T[] {
  const sign = opts.mode === "min" ? 1 : -1;
  const beyond = (v: number) => (opts.mode === "min" ? v <= opts.threshold : v >= opts.threshold);
  const sorted = points.filter((p) => beyond(value(p))).sort((a, b) => sign * (value(a) - value(b)));
  const gap = opts.gapWeeks * 7 * DAY;
  const taken: T[] = [];
  for (const p of sorted) {
    const t = Date.parse(p.date);
    if (taken.every((q) => Math.abs(Date.parse(q.date) - t) >= gap)) taken.push(p);
  }
  return taken.sort((a, b) => a.date.localeCompare(b.date));
}

export interface Reclaim {
  /** The first weekly close back above the SMA. */
  date: string;
  close: number;
  /** Consecutive weekly closes below the SMA before it. */
  weeksBelow: number;
  /** Weekly closes at or above the SMA, counting the reclaim week; null while still above. */
  weeksHeld: number;
  /** The week of the first close back below; null while still above. */
  lostOn: string | null;
  /** Highest weekly close above the SMA during the first `window` weeks of the hold, %. */
  peakEarlyPct: number;
  /** Highest weekly close above the SMA over the whole hold, %. */
  peakRunPct: number;
  /** Highest weekly high during the hold vs the reclaim close, %. */
  maxGainPct: number;
}

/**
 * Weekly closes back above an SMA after at least `minBelow` consecutive
 * closes under it, and how far each run went before the first close back
 * below.
 */
export function reclaims(weekly: Candle[], n: number, minBelow: number, window = 8): Reclaim[] {
  const sma = smaOf(weekly.map((c) => c.close), n);
  const out: Reclaim[] = [];
  let below = 0;
  for (let i = 0; i < weekly.length; i++) {
    const s = sma[i];
    if (s === null) continue;
    if (weekly[i].close < s) {
      below++;
      continue;
    }
    if (below >= minBelow) {
      let j = i;
      let peakEarly = -Infinity;
      let peakRun = -Infinity;
      let maxHigh = -Infinity;
      while (j < weekly.length && weekly[j].close >= sma[j]!) {
        const d = pct(weekly[j].close, sma[j]!);
        if (j - i < window) peakEarly = Math.max(peakEarly, d);
        peakRun = Math.max(peakRun, d);
        maxHigh = Math.max(maxHigh, weekly[j].high);
        j++;
      }
      const lost = j < weekly.length;
      out.push({
        date: weekly[i].date,
        close: weekly[i].close,
        weeksBelow: below,
        weeksHeld: j - i,
        lostOn: lost ? weekly[j].date : null,
        peakEarlyPct: round(peakEarly),
        peakRunPct: round(peakRun),
        maxGainPct: round(pct(maxHigh, weekly[i].close)),
      });
    }
    below = 0;
  }
  return out;
}

/**
 * Drawdown of each close from the highest close in the trailing `days`
 * calendar days (inclusive), in %, one decimal. 365 days is the 52-week high.
 */
export function drawdownFromRollingHigh(
  rows: { date: string; close: number }[],
  days = 365,
): { date: string; value: number }[] {
  const t = rows.map((r) => Date.parse(`${r.date}T00:00:00Z`));
  const deque: number[] = []; // indices, closes decreasing
  return rows.map((r, i) => {
    while (deque.length && rows[deque.at(-1)!].close <= r.close) deque.pop();
    deque.push(i);
    while (t[deque[0]] <= t[i] - days * DAY) deque.shift();
    const high = rows[deque[0]].close;
    return { date: r.date, value: Number((pct(r.close, high)).toFixed(1)) };
  });
}
