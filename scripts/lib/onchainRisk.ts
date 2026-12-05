/**
 * On-chain risk composite: several on-chain valuation metrics, each rescaled to
 * 0–1 and averaged with equal weight.
 *
 * Normalisation: cycle bands. Each input is min–max scaled between a floor and
 * a ceiling that change once per market cycle (bear-market low to the next
 * bear-market low), then clipped to [0, 1]:
 *  - past cycles: floor = the input's value at the low that opened the cycle,
 *    ceiling = its highest value before the next low. So every input reads 0 at
 *    the 2011, 2015, 2018 and 2022 lows and 1 at its own top in that cycle;
 *  - the current cycle (since the November 2022 low) has no completed top, so
 *    its floor and ceiling are constants calibrated to the per-input readings a
 *    reference implementation published between Nov 2022 and Nov 2026. Over
 *    those four years each input's readings fit a single fixed band to within
 *    about 0.01, which is what pins the constants down.
 * This uses hindsight (a cycle's ceiling is only known after its top), which
 * is how diminishing cycle highs get absorbed: a 2021 MVRV of 3.9 and a 2024
 * MVRV of 2.7 both read near 1 in their own cycle.
 *
 * The earlier method, an expanding-window percentile rank of each input (no
 * look-ahead), is kept as `percentileComposite` for comparison.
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
  puell: number | null;
  mctc: number | null;
  feesUsd: number | null;
  /** Miner revenue in USD (block subsidy + fees). */
  minerRev: number | null;
}

/** BTC bear-market lows (daily close) that open each cycle. */
export const CYCLE_LOWS = ["2011-11-18", "2015-01-14", "2018-12-15", "2022-11-21"] as const;

/** First date whose values count toward the first cycle's ceiling (2010 prints are thin and erratic). */
export const FIRST_CYCLE_FROM = "2011-01-01";

/** Half-width, in days, of the window around a cycle low searched for that cycle's floor. */
export const LOW_WINDOW_DAYS = 60;

export interface CycleBand {
  /** First date the band applies to. */
  from: string;
  /** Floor and ceiling in the input's own units (before any log). */
  lower: number;
  upper: number;
}

function shiftDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Floor/ceiling per cycle. Past cycles take their extremes from the data; the
 * last (open) cycle uses `current`. Works on transformed values (`log` → ln) so
 * min/max of the transform is the transform of min/max.
 */
export function cycleBands(
  dates: string[],
  values: (number | null)[],
  current: [number, number],
  lows: readonly string[] = CYCLE_LOWS,
): CycleBand[] {
  const bands: CycleBand[] = [];
  const extreme = (from: string, to: string, pick: (a: number, b: number) => number): number | null => {
    let out: number | null = null;
    for (let i = 0; i < dates.length; i++) {
      const v = values[i];
      if (dates[i] < from || dates[i] >= to || v === null || !Number.isFinite(v)) continue;
      out = out === null ? v : pick(out, v);
    }
    return out;
  };
  for (let c = 0; c <= lows.length; c++) {
    const from = c === 0 ? (dates[0] ?? FIRST_CYCLE_FROM) : lows[c - 1];
    if (c === lows.length) {
      bands.push({ from, lower: current[0], upper: current[1] });
      continue;
    }
    const to = lows[c];
    // Cycle 0 has no opening low: its floor is the low that closes it (the same
    // floor cycle 1 uses), its ceiling the 2011 top.
    const floorAt = c === 0 ? lows[0] : lows[c - 1];
    const lower = extreme(shiftDays(floorAt, -LOW_WINDOW_DAYS), shiftDays(floorAt, LOW_WINDOW_DAYS + 1), Math.min);
    const upper = extreme(c === 0 ? FIRST_CYCLE_FROM : from, to, Math.max);
    if (lower !== null && upper !== null && upper > lower) bands.push({ from, lower, upper });
  }
  return bands;
}

/**
 * Scale each value into its cycle's band, clipped to [0, 1]. With `log`, the
 * input and both bounds are compared as natural logs (non-positive → null).
 */
export function cycleBandScore(
  dates: string[],
  values: (number | null)[],
  current: [number, number],
  log = false,
  lows: readonly string[] = CYCLE_LOWS,
): { scores: (number | null)[]; bands: CycleBand[] } {
  const f = (v: number | null) => (v === null || !Number.isFinite(v) ? null : log ? (v > 0 ? Math.log(v) : null) : v);
  const tv = values.map(f);
  const tcur: [number, number] = [f(current[0])!, f(current[1])!];
  const tb = cycleBands(dates, tv, tcur, lows);
  let b = 0;
  const scores = dates.map((d, i) => {
    while (b + 1 < tb.length && d >= tb[b + 1].from) b++;
    const x = tv[i];
    const band = tb[b];
    if (x === null || !band || d < band.from) return null;
    return Math.min(1, Math.max(0, (x - band.lower) / (band.upper - band.lower)));
  });
  const inv = (v: number) => (log ? Math.exp(v) : v);
  return { scores, bands: tb.map((x) => ({ from: x.from, lower: inv(x.lower), upper: inv(x.upper) })) };
}

export interface OnchainRiskInputDef {
  key: "mvrv" | "mvrvZ" | "puell" | "mctc" | "fees";
  label: string;
  /** In the default composite (and switched on when the chart loads). */
  default: boolean;
  /** What is scaled, in words — rendered into the docs/explanation. */
  transform: string;
  /** Scale on ln(value) instead of value. */
  log: boolean;
  /** Floor and ceiling for the current cycle (since the 2022 low), in the input's units. */
  current: [number, number];
  raw: (rows: OnchainRiskSourceRow[]) => (number | null)[];
}

const col = (k: "mvrv" | "mvrvZ" | "puell" | "mctc" | "feesUsd" | "minerRev") => (rows: OnchainRiskSourceRow[]) =>
  rows.map((r) => r[k]);

/** Fees as a share of total miner revenue (subsidy + fees). */
export function feeShare(rows: OnchainRiskSourceRow[]): (number | null)[] {
  return rows.map((r) => (r.feesUsd !== null && r.minerRev !== null && r.minerRev > 0 ? r.feesUsd / r.minerRev : null));
}

/*
 * Current-cycle bands. Each pair is the least-squares fit of the published
 * per-input readings for 2022-11-29, 2025-11-29, 2026-10-29, 2026-11-12/13/17/
 * 23/29 to (value − floor) ÷ (ceiling − floor) on the stated transform; see
 * tests/cowen-calibration.test.ts for the targets. MVRV and MVRV-Z fit best on
 * the raw daily value, Puell on a 7-day mean in logs, MCTC in logs; fees are
 * the 30-day mean share of miner revenue, whose readings are 0 for all of
 * 2025–26 and 0.156 in late Nov 2022, which sets a floor just above the past
 * year's level.
 */
export const ONCHAIN_RISK_INPUTS: OnchainRiskInputDef[] = [
  {
    key: "mvrv",
    label: "MVRV",
    default: true,
    transform: "MVRV (daily), linear",
    log: false,
    current: [0.633, 2.65],
    raw: col("mvrv"),
  },
  {
    key: "mvrvZ",
    label: "MVRV-Z",
    default: true,
    transform: "MVRV Z-score (daily), linear",
    log: false,
    current: [-0.555, 4.566],
    raw: col("mvrvZ"),
  },
  {
    key: "puell",
    label: "Puell",
    default: true,
    transform: "7-day mean Puell Multiple, log",
    log: true,
    current: [0.343, 2.471],
    raw: (rows) => trailingMean(col("puell")(rows), 7),
  },
  {
    key: "mctc",
    label: "MCap/Thermo",
    default: true,
    transform: "market cap ÷ thermocap (daily), log",
    log: true,
    current: [11.25, 46.31],
    raw: col("mctc"),
  },
  {
    key: "fees",
    label: "Fees",
    default: true,
    transform: "30-day mean of fees ÷ miner revenue, linear",
    log: false,
    current: [0.007, 0.13],
    raw: (rows) => trailingMean(feeShare(rows), 30),
  },
];

export interface OnchainRiskResult {
  dates: string[];
  price: (number | null)[];
  /** Cycle-band 0–1 series per input key. */
  inputs: Record<OnchainRiskInputDef["key"], (number | null)[]>;
  /** Band used for each input, per cycle. */
  bands: Record<OnchainRiskInputDef["key"], CycleBand[]>;
  /** Average of the default inputs. */
  composite: (number | null)[];
  /**
   * The previous method, for comparison: expanding-percentile ranks of MVRV,
   * MVRV-Z, Puell, MCTC ÷ 365-day mean and 7-day ÷ 730-day fees, averaged.
   */
  percentileComposite: (number | null)[];
}

export function computeOnchainRisk(rows: OnchainRiskSourceRow[], minHistory = MIN_HISTORY): OnchainRiskResult {
  const dates = rows.map((r) => r.date);
  const inputs = {} as OnchainRiskResult["inputs"];
  const bands = {} as OnchainRiskResult["bands"];
  for (const def of ONCHAIN_RISK_INPUTS) {
    const res = cycleBandScore(dates, def.raw(rows), def.current, def.log);
    inputs[def.key] = res.scores;
    bands[def.key] = res.bands;
  }
  const composite = averageInputs(ONCHAIN_RISK_INPUTS.filter((d) => d.default).map((d) => inputs[d.key]));
  const percentileComposite = averageInputs([
    expandingPercentile(col("mvrv")(rows), minHistory),
    expandingPercentile(col("mvrvZ")(rows), minHistory),
    expandingPercentile(col("puell")(rows), minHistory),
    expandingPercentile(ratioToTrailingMean(col("mctc")(rows), 365), minHistory),
    expandingPercentile(ratioToTrailingMean(col("feesUsd")(rows), 730, 7), minHistory),
  ]);
  return { dates, price: rows.map((r) => r.price), inputs, bands, composite, percentileComposite };
}
