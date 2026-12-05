/** Small descriptive statistics shared by the tools. Pure. */

export function mean(xs: number[]): number {
  if (xs.length === 0) return NaN;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

export function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Sample standard deviation (n − 1); NaN below two values. */
export function stdev(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) ** 2;
  return Math.sqrt(s / (xs.length - 1));
}

/**
 * Largest peak-to-trough fall of a value curve, as a non-positive fraction
 * (−0.5 = the curve once sat 50% below its running peak). 0 for a curve
 * that never falls.
 */
export function maxDrawdown(values: number[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const v of values) {
    if (v > peak) peak = v;
    if (peak > 0) worst = Math.min(worst, v / peak - 1);
  }
  return worst;
}

/**
 * Max drawdown of a curve that receives deposits. `flows[t]` is the cash
 * added at row t (already included in `values[t]`). The running peak is
 * raised by each deposit, so a new contribution is not mistaken for a gain:
 * peakₜ = max(peakₜ₋₁ + flowₜ, valueₜ). With no flows this equals
 * `maxDrawdown`.
 */
export function maxDrawdownWithFlows(values: number[], flows: number[]): number {
  let peak = 0;
  let worst = 0;
  for (let t = 0; t < values.length; t++) {
    peak = Math.max(peak + (flows[t] ?? 0), values[t]);
    if (peak > 0) worst = Math.min(worst, values[t] / peak - 1);
  }
  return worst;
}

export interface Distribution {
  n: number;
  mean: number;
  median: number;
  /** Share of values > 0, 0–1. */
  pctPositive: number;
  min: number;
  max: number;
}

export function distribution(xs: number[]): Distribution {
  if (xs.length === 0) return { n: 0, mean: NaN, median: NaN, pctPositive: NaN, min: NaN, max: NaN };
  let pos = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const x of xs) {
    if (x > 0) pos++;
    if (x < min) min = x;
    if (x > max) max = x;
  }
  return { n: xs.length, mean: mean(xs), median: median(xs), pctPositive: pos / xs.length, min, max };
}

/** Deterministic PRNG (mulberry32), so random-portfolio clouds are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
