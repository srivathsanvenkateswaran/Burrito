/**
 * On-chain risk composite: several on-chain valuation metrics, each rescaled to
 * 0–1 using only the history available on that day, then averaged.
 *
 * Normalisation: expanding-window percentile rank. On day t an input's score is
 * the share of all its earlier readings that were lower (ties count half), so
 * 0.1 means "lower than 90% of everything seen so far". We chose this over a
 * min-max of log values because
 *  - it never looks ahead: the score on a past date is the score that was
 *    knowable on that date, so the chart can be read as a backtest;
 *  - it is bounded and robust: one early outlier (MVRV in 2011, Puell in 2010)
 *    pins a running min-max for ever and squashes every later reading toward
 *    the middle, while a percentile just counts it as one observation;
 *  - every input lands on the same uniform-ish scale, so a plain average is a
 *    fair vote instead of being dominated by whichever input is most volatile.
 *
 * Percentiles only make sense for a series that oscillates around a stable
 * level. MVRV, MVRV-Z, NUPL and Puell do. MCTC, RCTC and dollar fees trend
 * (thermocap only grows; fees grow with adoption), so they are first turned
 * into a ratio to their own trailing mean, which oscillates, and that ratio is
 * ranked instead.
 */
import { averageInputs } from "../../src/lib/compositeRisk";

/** Earlier observations an input needs before it gets a score (≈ one year of days). */
export const MIN_HISTORY = 365;

/**
 * Expanding-window percentile rank of each value among the non-null values
 * before it: (count lower + ½·count equal) / count earlier. Null until
 * `minHistory` earlier values exist; null inputs stay null and are not counted.
 */
export function expandingPercentile(values: (number | null)[], minHistory = MIN_HISTORY): (number | null)[] {
  const sorted: number[] = [];
  const lowerBound = (x: number) => {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const upperBound = (x: number) => {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] <= x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  return values.map((v) => {
    if (v === null || !Number.isFinite(v)) return null;
    const n = sorted.length;
    let out: number | null = null;
    if (n >= minHistory && n > 0) {
      const below = lowerBound(v);
      const equal = upperBound(v) - below;
      out = (below + equal / 2) / n;
    }
    sorted.splice(upperBound(v), 0, v);
    return out;
  });
}

/** Trailing mean over `window` positions; null if any value in the window is null or the window isn't full. */
export function trailingMean(values: (number | null)[], window: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  let nulls = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v === null || !Number.isFinite(v)) nulls++;
    else sum += v;
    if (i >= window) {
      const old = values[i - window];
      if (old === null || !Number.isFinite(old)) nulls--;
      else sum -= old;
    }
    if (i >= window - 1 && nulls === 0) out[i] = sum / window;
  }
  return out;
}

/** mean(last `fast`) ÷ mean(last `slow`): a detrended, oscillating version of a trending series. */
export function ratioToTrailingMean(values: (number | null)[], slow: number, fast = 1): (number | null)[] {
  const num = fast === 1 ? values : trailingMean(values, fast);
  const den = trailingMean(values, slow);
  return num.map((v, i) => {
    const d = den[i];
    return v === null || d === null || d <= 0 ? null : v / d;
  });
}

export interface OnchainRiskSourceRow {
  date: string;
  price: number | null;
  mvrv: number | null;
  mvrvZ: number | null;
  nupl: number | null;
  puell: number | null;
  mctc: number | null;
  rctc: number | null;
  feesUsd: number | null;
}

export interface OnchainRiskInputDef {
  key: "mvrv" | "mvrvZ" | "puell" | "mctc" | "fees" | "nupl" | "rctc";
  label: string;
  /** In the default composite (and switched on when the chart loads). */
  default: boolean;
  /** What is ranked, in words — rendered into the docs/explanation. */
  transform: string;
  raw: (rows: OnchainRiskSourceRow[]) => (number | null)[];
}

const col = (k: keyof Omit<OnchainRiskSourceRow, "date">) => (rows: OnchainRiskSourceRow[]) =>
  rows.map((r) => r[k]);

export const ONCHAIN_RISK_INPUTS: OnchainRiskInputDef[] = [
  { key: "mvrv", label: "MVRV", default: true, transform: "MVRV", raw: col("mvrv") },
  { key: "mvrvZ", label: "MVRV-Z", default: true, transform: "MVRV Z-score", raw: col("mvrvZ") },
  { key: "puell", label: "Puell", default: true, transform: "Puell Multiple", raw: col("puell") },
  {
    key: "mctc",
    label: "MCap/Thermo",
    default: true,
    transform: "MCTC ÷ its 365-day mean",
    raw: (rows) => ratioToTrailingMean(col("mctc")(rows), 365),
  },
  {
    key: "fees",
    label: "Fees",
    default: true,
    transform: "7-day mean fees (USD) ÷ 730-day mean fees",
    raw: (rows) => ratioToTrailingMean(col("feesUsd")(rows), 730, 7),
  },
  {
    key: "nupl",
    label: "NUPL",
    default: false,
    transform: "NUPL (= 1 − 1/MVRV, so it ranks exactly like MVRV)",
    raw: col("nupl"),
  },
  {
    key: "rctc",
    label: "RCap/Thermo",
    default: false,
    transform: "RCTC ÷ its 365-day mean",
    raw: (rows) => ratioToTrailingMean(col("rctc")(rows), 365),
  },
];

export interface OnchainRiskResult {
  dates: string[];
  price: (number | null)[];
  /** Normalised 0–1 series per input key. */
  inputs: Record<OnchainRiskInputDef["key"], (number | null)[]>;
  /** Average of the default inputs. */
  composite: (number | null)[];
}

export function computeOnchainRisk(rows: OnchainRiskSourceRow[], minHistory = MIN_HISTORY): OnchainRiskResult {
  const inputs = {} as OnchainRiskResult["inputs"];
  for (const def of ONCHAIN_RISK_INPUTS) inputs[def.key] = expandingPercentile(def.raw(rows), minHistory);
  const composite = averageInputs(ONCHAIN_RISK_INPUTS.filter((d) => d.default).map((d) => inputs[d.key]));
  return { dates: rows.map((r) => r.date), price: rows.map((r) => r.price), inputs, composite };
}
