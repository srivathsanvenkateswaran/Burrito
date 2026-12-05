/**
 * Portfolio tools: efficient frontier (long-only, fully invested) from daily
 * returns, max-Sharpe / max-Sortino search, and a rebalanced backtest.
 *
 * Conventions:
 * - assets are aligned on the dates they all have a close; a return is the
 *   simple return between consecutive common dates (crypto weekend moves
 *   fold into Monday when mixed with equities);
 * - annualisation uses the observed rows per year of the aligned series
 *   ((rows − 1) / years spanned), so a crypto-only set uses ~365 and a mixed
 *   set ~252;
 * - expected return is the arithmetic mean period return × periods/year;
 *   volatility is the sample stdev × √(periods/year);
 * - Sharpe = (return − rf) / volatility; Sortino = (return − rf) / downside
 *   deviation, where downside deviation = √(mean(min(rₜ − rf/ppy, 0)²)) ×
 *   √ppy over every period;
 * - prices are in each asset's own quote currency (no FX conversion), no
 *   fees, no taxes.
 */
import { mulberry32 } from "./stats";

export interface AlignInput {
  days: number[];
  close: number[];
}

/** Intersect several series on their common days. `closes[k][t]` is asset k's close on `days[t]`. */
export function alignCloses(series: AlignInput[]): { days: number[]; closes: number[][] } {
  if (series.length === 0) return { days: [], closes: [] };
  const ptr = series.map(() => 0);
  const days: number[] = [];
  const closes: number[][] = series.map(() => []);
  for (;;) {
    let target = -Infinity;
    for (let k = 0; k < series.length; k++) {
      if (ptr[k] >= series[k].days.length) return { days, closes };
      target = Math.max(target, series[k].days[ptr[k]]);
    }
    let all = true;
    for (let k = 0; k < series.length; k++) {
      while (ptr[k] < series[k].days.length && series[k].days[ptr[k]] < target) ptr[k]++;
      if (ptr[k] >= series[k].days.length) return { days, closes };
      if (series[k].days[ptr[k]] !== target) all = false;
    }
    if (!all) continue;
    days.push(target);
    for (let k = 0; k < series.length; k++) closes[k].push(series[k].close[ptr[k]++]);
  }
}

export function simpleReturns(closes: number[]): number[] {
  const out: number[] = [];
  for (let t = 1; t < closes.length; t++) out.push(closes[t] / closes[t - 1] - 1);
  return out;
}

/** Observed rows per year of an aligned day list. */
export function observedPeriodsPerYear(days: number[]): number {
  if (days.length < 2) return NaN;
  return (days.length - 1) / ((days.at(-1)! - days[0]) / 365.25);
}

export interface PortfolioStats {
  ret: number;
  vol: number;
  sharpe: number;
  sortino: number;
}

/**
 * Evaluates weight vectors against a fixed returns matrix. `returns[k]` is
 * asset k's period returns (all the same length).
 */
export class ReturnsModel {
  readonly k: number;
  readonly T: number;
  private readonly r: Float64Array[];
  private readonly buf: Float64Array;

  constructor(
    returns: number[][],
    readonly ppy: number,
    readonly rf = 0,
  ) {
    this.k = returns.length;
    this.T = returns[0]?.length ?? 0;
    this.r = returns.map((x) => Float64Array.from(x));
    this.buf = new Float64Array(this.T);
  }

  stats(w: number[]): PortfolioStats {
    const { T, k, r, buf, ppy, rf } = this;
    buf.fill(0);
    for (let a = 0; a < k; a++) {
      const wa = w[a];
      if (wa === 0) continue;
      const ra = r[a];
      for (let t = 0; t < T; t++) buf[t] += wa * ra[t];
    }
    let sum = 0;
    for (let t = 0; t < T; t++) sum += buf[t];
    const m = sum / T;
    const target = rf / ppy;
    let ss = 0;
    let down = 0;
    for (let t = 0; t < T; t++) {
      ss += (buf[t] - m) ** 2;
      const d = buf[t] - target;
      if (d < 0) down += d * d;
    }
    const ret = m * ppy;
    const vol = Math.sqrt((ss / (T - 1)) * ppy);
    const dd = Math.sqrt((down / T) * ppy);
    return {
      ret,
      vol,
      sharpe: vol > 0 ? (ret - rf) / vol : NaN,
      sortino: dd > 0 ? (ret - rf) / dd : NaN,
    };
  }
}

/** Dirichlet(1) weights: uniform over the long-only simplex. */
export function randomWeights(k: number, rng: () => number): number[] {
  const e = Array.from({ length: k }, () => -Math.log(1 - rng()));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}

/**
 * Maximises `score` over the long-only simplex by pairwise weight transfers
 * with a halving step (deterministic). Sharpe is quasi-concave on the
 * simplex, so this converges to the global optimum for it.
 */
export function maximizeOnSimplex(score: (w: number[]) => number, start: number[], minStep = 1e-4): number[] {
  let w = [...start];
  let best = score(w);
  let step = 0.25;
  const k = w.length;
  while (step >= minStep) {
    let improved = false;
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) {
        if (i === j || w[j] <= 0) continue;
        const d = Math.min(step, w[j]);
        const cand = [...w];
        cand[i] += d;
        cand[j] -= d;
        const s = score(cand);
        if (s > best + 1e-12) {
          best = s;
          w = cand;
          improved = true;
        }
      }
    }
    if (!improved) step /= 2;
  }
  return w;
}

export interface FrontierPoint extends PortfolioStats {
  weights: number[];
}

export interface FrontierResult {
  cloud: FrontierPoint[];
  /** Indices into `cloud` on the upper-left (efficient) edge, by rising volatility. */
  front: number[];
  maxSharpe: FrontierPoint;
  maxSortino: FrontierPoint;
  minVol: FrontierPoint;
  equal: FrontierPoint;
}

/** Points no other point beats on both risk and return, sorted by volatility. */
export function paretoFront(points: { ret: number; vol: number }[]): number[] {
  const order = points.map((_, i) => i).sort((a, b) => points[a].vol - points[b].vol || points[b].ret - points[a].ret);
  const out: number[] = [];
  let bestRet = -Infinity;
  for (const i of order) {
    if (points[i].ret > bestRet) {
      out.push(i);
      bestRet = points[i].ret;
    }
  }
  return out;
}

const finiteOr = (x: number, fallback: number) => (Number.isFinite(x) ? x : fallback);

export function efficientFrontier(model: ReturnsModel, samples = 3000, seed = 42): FrontierResult {
  const { k } = model;
  const rng = mulberry32(seed);
  const point = (w: number[]): FrontierPoint => ({ weights: w, ...model.stats(w) });

  const cloud: FrontierPoint[] = [];
  for (let a = 0; a < k; a++) cloud.push(point(Array.from({ length: k }, (_, b) => (a === b ? 1 : 0))));
  const equal = point(new Array(k).fill(1 / k));
  cloud.push(equal);
  for (let s = 0; s < samples; s++) cloud.push(point(randomWeights(k, rng)));

  const argmax = (f: (p: FrontierPoint) => number) =>
    cloud.reduce((best, p) => (f(p) > f(best) ? p : best), cloud[0]);

  const sharpeStart = argmax((p) => finiteOr(p.sharpe, -Infinity));
  const sortinoStart = argmax((p) => finiteOr(p.sortino, -Infinity));
  const volStart = argmax((p) => -p.vol);

  const maxSharpe = point(
    maximizeOnSimplex((w) => finiteOr(model.stats(w).sharpe, -Infinity), sharpeStart.weights),
  );
  const maxSortino = point(
    maximizeOnSimplex((w) => finiteOr(model.stats(w).sortino, -Infinity), sortinoStart.weights),
  );
  const minVol = point(maximizeOnSimplex((w) => -model.stats(w).vol, volStart.weights));

  const front = paretoFront([...cloud, maxSharpe, maxSortino, minVol]).filter((i) => i < cloud.length);
  return { cloud, front, maxSharpe, maxSortino, minVol, equal };
}

export type Rebalance = "none" | "monthly" | "quarterly" | "yearly";

function periodKey(day: number, rebalance: Rebalance): string {
  const d = new Date(day * 86_400_000);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  if (rebalance === "monthly") return `${y}-${m}`;
  if (rebalance === "quarterly") return `${y}-q${Math.floor(m / 3)}`;
  return `${y}`;
}

/**
 * Value of `initial` invested at `weights` on the first aligned day, reset to
 * those weights at the first close of each new month / quarter / year
 * (never, for "none"). Returns the value per aligned day and the number of
 * rebalances performed.
 */
export function backtestWeights(
  days: number[],
  closes: number[][],
  weights: number[],
  rebalance: Rebalance,
  initial = 10_000,
): { values: number[]; rebalances: number } {
  const k = closes.length;
  const sum = weights.reduce((a, b) => a + b, 0);
  const w = weights.map((x) => (sum > 0 ? x / sum : 1 / k));
  let units = w.map((wi, a) => (initial * wi) / closes[a][0]);
  const values: number[] = [];
  let rebalances = 0;
  for (let t = 0; t < days.length; t++) {
    let v = 0;
    for (let a = 0; a < k; a++) v += units[a] * closes[a][t];
    if (
      t > 0 &&
      rebalance !== "none" &&
      periodKey(days[t], rebalance) !== periodKey(days[t - 1], rebalance)
    ) {
      units = w.map((wi, a) => (v * wi) / closes[a][t]);
      rebalances++;
    }
    values.push(v);
  }
  return { values, rebalances };
}

/** Close on or before each target day (forward-filled); null before the series starts. */
export function asOf(days: number[], close: number[], targets: number[]): (number | null)[] {
  let j = -1;
  return targets.map((d) => {
    while (j + 1 < days.length && days[j + 1] <= d) j++;
    return j >= 0 ? close[j] : null;
  });
}

export interface CurveStats {
  final: number;
  totalReturn: number;
  cagr: number;
  vol: number;
  sharpe: number;
  sortino: number;
  maxDrawdown: number;
}

/** Summary statistics of a value curve sampled on `days`. */
export function curveStats(values: number[], days: number[], rf = 0): CurveStats {
  const n = values.length;
  const years = (days[n - 1] - days[0]) / 365.25;
  const ppy = observedPeriodsPerYear(days);
  const model = new ReturnsModel([simpleReturns(values)], ppy, rf);
  const s = model.stats([1]);
  let peak = -Infinity;
  let mdd = 0;
  for (const v of values) {
    peak = Math.max(peak, v);
    mdd = Math.min(mdd, v / peak - 1);
  }
  return {
    final: values[n - 1],
    totalReturn: values[n - 1] / values[0] - 1,
    cagr: years > 0 ? (values[n - 1] / values[0]) ** (1 / years) - 1 : NaN,
    vol: s.vol,
    sharpe: s.sharpe,
    sortino: s.sortino,
    maxDrawdown: mdd,
  };
}
