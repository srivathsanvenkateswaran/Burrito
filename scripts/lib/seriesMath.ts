/**
 * Calendar-aware series math shared by the compute scripts and the chart
 * specs: year-to-date paths anchored on the price at 1 January, moving
 * averages of true weekly closes, days since an X% drawdown from a resetting
 * peak, look-back ROI over calendar windows, and intraday (high → low)
 * drawdowns. Pure; no I/O.
 */

const DAY_MS = 86_400_000;

function dayNum(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

// ---------------------------------------------------------------------------
// YTD
// ---------------------------------------------------------------------------

export interface YtdYear {
  year: number;
  points: { md: string; pct: number }[];
}

/**
 * Per-year % change from the price at 1 January, keyed by MM-DD. The base is
 * the last close dated on or before YYYY-01-01: the 1 January close itself
 * for a market that trades that day (crypto), otherwise the previous year's
 * final close (equities, indices, metals, FX), so the year's first session is
 * measured from where the old year ended instead of showing 0%. Such a year
 * gets a 0% point on 01-01 so every path starts at the same place. The first
 * year of a series (or the first after a gap of more than a year) has no
 * prior-year close and is based on its own first close.
 */
export function ytdPaths(rows: { date: string; close: number }[]): YtdYear[] {
  const out: YtdYear[] = [];
  let cur: YtdYear | null = null;
  let base = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const y = Number(r.date.slice(0, 4));
    if (!cur || cur.year !== y) {
      cur = { year: y, points: [] };
      out.push(cur);
      const jan1 = r.date.slice(5) === "01-01";
      const prevYear = i > 0 ? Number(rows[i - 1].date.slice(0, 4)) : null;
      if (jan1 || prevYear !== y - 1) {
        base = r.close;
      } else {
        base = rows[i - 1].close;
        cur.points.push({ md: "01-01", pct: 0 });
      }
    }
    cur.points.push({ md: r.date.slice(5), pct: (r.close / base - 1) * 100 });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Weekly moving averages
// ---------------------------------------------------------------------------

/** Day number of the Monday (UTC) starting the week that contains `date`. */
export function weekId(date: string): number {
  const d = dayNum(date);
  // 1970-01-01 (day 0) was a Thursday, so (d + 3) mod 7 is 0 on Mondays
  return d - (((d + 3) % 7) + 7) % 7;
}

/** True on each row that is the last row of its Monday–Sunday week (the weekly close). */
export function weekCloseFlags(dates: string[]): boolean[] {
  return dates.map((d, i) => i === dates.length - 1 || weekId(dates[i + 1]) !== weekId(d));
}

/**
 * An `n`-week SMA or EMA of weekly closes, on daily rows. Weeks run Monday to
 * Sunday (UTC), so a crypto week closes on Sunday and an exchange-traded week
 * on its last trading day; the weekly close is the last row of the week.
 *
 * Each daily row carries the average as it stands that day, with the row's
 * own close as the provisional close of the week in progress — what a weekly
 * chart shows on its live bar. On a week's closing row that is exactly the
 * weekly-close average, so sampling these values at weekly closes gives the
 * same series as computing the average on weekly candles. Nothing looks ahead.
 * Rows before `n` weeks of history are null. The EMA is seeded with the SMA of
 * its first `n` weekly closes, as `ema()` in metrics.ts is.
 */
export function weeklyMa(dates: string[], closes: number[], n: number, kind: "sma" | "ema"): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  const prefix: number[] = [0]; // prefix sums of completed weekly closes
  const k = 2 / (n + 1);
  let emaDone: number | null = null; // EMA as of the last completed week
  for (let i = 0; i < closes.length; i++) {
    if (i > 0 && weekId(dates[i]) !== weekId(dates[i - 1])) {
      const c = closes[i - 1];
      prefix.push(prefix[prefix.length - 1] + c);
      const m = prefix.length - 1;
      if (kind === "ema") {
        if (m === n) emaDone = prefix[m] / n;
        else if (m > n) emaDone = c * k + emaDone! * (1 - k);
      }
    }
    const done = prefix.length - 1;
    if (done + 1 < n) continue;
    if (kind === "sma" || done + 1 === n) out[i] = (prefix[done] - prefix[done - (n - 1)] + closes[i]) / n;
    else out[i] = closes[i] * k + emaDone! * (1 - k);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Days since an X% decline / gain
// ---------------------------------------------------------------------------

/** Thresholds (%) for the days-since-decline/gain counters. */
export const DAYS_SINCE_THRESHOLDS = [10, 20, 25, 30, 40, 50, 60];

/**
 * Calendar days since price last closed `pct`% below its running peak
 * (`decline`) or above its running trough (`gain`), on closes only.
 *
 * The peak is the highest close since the last hit; on a hit the counter
 * drops to 0 and the peak resets to that day's close, so a further X% leg
 * down from there is needed to reset it again. `gain` mirrors it with the
 * lowest close since the last hit. Before the first hit the count runs from
 * the first row.
 */
export function daysSinceThreshold(
  dates: string[],
  closes: number[],
  pct: number,
  direction: "decline" | "gain",
): number[] {
  const out: number[] = new Array(closes.length).fill(0);
  if (closes.length === 0) return out;
  let ref = closes[0];
  let last = 0;
  const f = pct / 100;
  for (let i = 1; i < closes.length; i++) {
    const c = closes[i];
    if (direction === "decline") {
      ref = Math.max(ref, c);
      if (c <= ref * (1 - f)) {
        last = i;
        ref = c;
      }
    } else {
      ref = Math.min(ref, c);
      if (c >= ref * (1 + f)) {
        last = i;
        ref = c;
      }
    }
    out[i] = dayNum(dates[i]) - dayNum(dates[last]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Running ROI
// ---------------------------------------------------------------------------

/**
 * Running ROI as a multiple: each close divided by the last close on or before
 * the date `days` calendar days earlier (n-year windows use n × 365 days).
 * Null until the series reaches back that far.
 */
export function runningRoi(dates: string[], closes: number[], days: number): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  const nums = dates.map(dayNum);
  let j = 0;
  for (let i = 0; i < closes.length; i++) {
    const target = nums[i] - days;
    if (target < nums[0]) continue;
    while (j + 1 < i && nums[j + 1] <= target) j++;
    if (nums[j] <= target && closes[j] > 0) out[i] = closes[i] / closes[j];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Intraday drawdown
// ---------------------------------------------------------------------------

/**
 * Drawdown (%) of each day's low from the highest high so far: the high →
 * low measure charting platforms draw, deeper than the close-based one. Rows
 * without a high/low (close-only history) use the close for both.
 */
export function intradayDrawdown(rows: { close: number; high?: number | null; low?: number | null }[]): number[] {
  let peak = -Infinity;
  return rows.map((r) => {
    const high = r.high != null && r.high > 0 ? Math.max(r.high, r.close) : r.close;
    const low = r.low != null && r.low > 0 ? Math.min(r.low, r.close) : r.close;
    peak = Math.max(peak, high);
    return (low / peak - 1) * 100;
  });
}
