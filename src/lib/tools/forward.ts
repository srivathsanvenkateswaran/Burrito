/**
 * Forward-return analyzer (event study): find every row where a condition
 * switches on, then measure the return from that close to the close 1 day,
 * 1 week, … 1 year later.
 *
 * Conventions:
 * - an event is a row where the condition is true and the previous row's
 *   was false ("crosses into"), so a long stretch below the 200W SMA counts
 *   once, on the day price fell through it;
 * - indicators (SMA/EMA/RSI/ATH) use the asset's full history, so the first
 *   window row already has a defined moving average; the date window only
 *   filters which events are listed;
 * - weekly averages are taken over weekly closes (Mon–Sun weeks, the last
 *   row of each week), with the current row standing in for the close of the
 *   week in progress (same rule as the price chart's 20W/200W lines);
 * - horizons are calendar days; the forward close is the first row on or
 *   after event date + horizon (so 1d after a Friday equity close is Monday);
 * - an optional cooldown suppresses events within N days of the previous one.
 */
import { ema, rsi, sma } from "../../../scripts/lib/metrics";
import { weeklyMa } from "../../../scripts/lib/seriesMath";
import { windowIndices } from "./series";
import { distribution, type Distribution } from "./stats";

export const HORIZONS = [
  { label: "1d", days: 1 },
  { label: "1w", days: 7 },
  { label: "1m", days: 30 },
  { label: "3m", days: 91 },
  { label: "6m", days: 182 },
  { label: "1y", days: 365 },
] as const;

export type Condition =
  | { kind: "ma-cross"; direction: "above" | "below"; ma: "sma" | "ema"; length: number; unit: "days" | "weeks" }
  | { kind: "risk-cross"; direction: "above" | "below"; threshold: number }
  | { kind: "rsi"; direction: "above" | "below"; threshold: number; length: number }
  | { kind: "drawdown"; pct: number };

export interface SeriesInput {
  dates: string[];
  days: number[];
  close: number[];
  risk: (number | null)[];
  ppy: number;
}

/** The moving average an `ma-cross` condition compares against, per row. */
export function maLine(
  s: Pick<SeriesInput, "dates" | "close">,
  cond: { ma: "sma" | "ema"; length: number; unit: "days" | "weeks" },
): (number | null)[] {
  const len = Math.max(1, Math.round(cond.length));
  if (cond.unit === "weeks") return weeklyMa(s.dates, s.close, len, cond.ma);
  return cond.ma === "sma" ? sma(s.close, len) : ema(s.close, len);
}

/** Per-row condition state: true / false, or null where the indicator is undefined. */
export function conditionState(s: SeriesInput, cond: Condition): (boolean | null)[] {
  const n = s.close.length;
  switch (cond.kind) {
    case "ma-cross": {
      const ma = maLine(s, cond);
      return s.close.map((c, i) => {
        const m = ma[i];
        if (m === null) return null;
        return cond.direction === "above" ? c > m : c < m;
      });
    }
    case "risk-cross":
      return s.risk.map((r) =>
        r === null ? null : cond.direction === "above" ? r > cond.threshold : r < cond.threshold,
      );
    case "rsi": {
      const v = rsi(s.close, Math.max(2, Math.round(cond.length)));
      return v.map((x) =>
        x === null ? null : cond.direction === "above" ? x > cond.threshold : x < cond.threshold,
      );
    }
    case "drawdown": {
      const out: boolean[] = new Array(n);
      let ath = -Infinity;
      for (let i = 0; i < n; i++) {
        ath = Math.max(ath, s.close[i]);
        out[i] = s.close[i] <= ath * (1 - cond.pct / 100);
      }
      return out;
    }
  }
}

/**
 * Rows in [start, end] where `state` turns true after a false row. A row
 * after an undefined (null) one doesn't count — the cross must be observed.
 */
export function crossings(
  state: (boolean | null)[],
  days: number[],
  start: number,
  end: number,
  cooldownDays = 0,
): number[] {
  const out: number[] = [];
  let last = -Infinity;
  for (let i = Math.max(1, start); i <= end; i++) {
    if (state[i] === true && state[i - 1] === false) {
      if (days[i] - last < cooldownDays) continue;
      out.push(i);
      last = days[i];
    }
  }
  return out;
}

/**
 * For each row i, the first row j with days[j] ≥ days[i] + horizon, or −1
 * when the data ends first. Two-pointer, O(n).
 */
export function forwardIndex(days: number[], horizon: number): Int32Array {
  const out = new Int32Array(days.length).fill(-1);
  let j = 0;
  for (let i = 0; i < days.length; i++) {
    const target = days[i] + horizon;
    if (j < i) j = i;
    while (j < days.length && days[j] < target) j++;
    if (j >= days.length) break; // later rows can't do better
    out[i] = j;
  }
  return out;
}

export interface ForwardEvent {
  date: string;
  close: number;
  /** One per HORIZONS entry; fractional return, null where data ends first. */
  returns: (number | null)[];
}

export interface ForwardResult {
  events: ForwardEvent[];
  /** Distribution of event forward returns per horizon. */
  summary: Distribution[];
  /** Same horizons from every row in the window — the unconditional base rate. */
  baseline: Distribution[];
}

export function analyzeForward(
  s: SeriesInput,
  cond: Condition,
  from: string,
  to: string,
  cooldownDays = 0,
): ForwardResult | null {
  const win = windowIndices(s.dates, from, to);
  if (!win) return null;
  const state = conditionState(s, cond);
  const idx = crossings(state, s.days, win[0], win[1], cooldownDays);
  const fwd = HORIZONS.map((h) => forwardIndex(s.days, h.days));
  const ret = (i: number, h: number): number | null => {
    const j = fwd[h][i];
    return j < 0 ? null : s.close[j] / s.close[i] - 1;
  };

  const events = idx.map((i) => ({
    date: s.dates[i],
    close: s.close[i],
    returns: HORIZONS.map((_, h) => ret(i, h)),
  }));
  const summary = HORIZONS.map((_, h) =>
    distribution(events.map((e) => e.returns[h]).filter((x): x is number => x !== null)),
  );
  const baseline = HORIZONS.map((_, h) => {
    const xs: number[] = [];
    for (let i = win[0]; i <= win[1]; i++) {
      const r = ret(i, h);
      if (r !== null) xs.push(r);
    }
    return distribution(xs);
  });
  return { events, summary, baseline };
}
