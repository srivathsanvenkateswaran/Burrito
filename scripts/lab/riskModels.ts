/**
 * Candidate price-risk formulas for the risk-model lab (scripts/lab/risk-lab.ts).
 *
 * Every candidate implements `RiskModel.run(input) → { risk, fair? }`, one value
 * per input row. To test a new formula, add an entry to `MODELS` (or build one
 * with the factories below) and pass its id to the lab with `--models`.
 *
 * Nothing here feeds the production pipeline; the baseline `a` calls the exact
 * production functions so its numbers match data/metrics/<id>/daily.json.
 */
import type { AssetClass } from "../lib/assets";
import { MIN_START_DAYS, TAUS } from "../lib/computeAsset";
import { daysBetween, fanPosition, fanPredictor, quantileFanParams, sma } from "../lib/metrics";
import { priceRisk } from "../lib/priceRisk";

export interface RiskInput {
  id: string;
  cls: AssetClass;
  dates: string[];
  closes: number[];
  /** Rows per year: 365 crypto, 252 everything else. */
  ppy: number;
  /** Time origin for log-time axes (AssetDef.origin ?? first row date). */
  origin: string;
}

export interface RiskOutput {
  risk: (number | null)[];
  /** Median / fair-value curve where the model has one. */
  fair?: (number | null)[];
}

export interface RiskModel {
  id: string;
  label: string;
  /**
   * true when a value at row i depends on rows after i (full-sample fits,
   * full-sample normalisation). The lab then also reports "as-of" readings:
   * the model rerun on the series truncated at the event row.
   */
  lookahead: boolean;
  run(input: RiskInput): RiskOutput;
}

// ---------------------------------------------------------------------------
// time axes

/** Production log-time axis: calendar days since origin, shifted so row 0 is ≥ MIN_START_DAYS out. */
export function productionDays(input: RiskInput): number[] {
  const shift = Math.max(0, MIN_START_DAYS - daysBetween(input.origin, input.dates[0]));
  return input.dates.map((d) => Math.max(1, daysBetween(input.origin, d) + shift));
}

/** Calendar years since the first row. */
export function yearsSinceFirst(dates: string[]): number[] {
  return dates.map((d) => daysBetween(dates[0], d) / 365.25);
}

// ---------------------------------------------------------------------------
// quantile-regression fan solved by IRLS (exact-ish pinball minimiser, fast)

function solveN(A: number[][], b: number[]): number[] {
  const n = b.length;
  const m = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[piv][c])) piv = r;
    [m[c], m[piv]] = [m[piv], m[c]];
    const d = m[c][c] || 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / d;
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => row[n] / (row[i] || 1e-12));
}

/** Weighted least squares on the basis [1, z] or [1, z, z²] (moment sums, no allocation per row). */
function wls(zs: ArrayLike<number>, ys: ArrayLike<number>, ws: ArrayLike<number>, degree: number): number[] {
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (let i = 0; i < zs.length; i++) {
    const w = ws[i];
    const z = zs[i];
    const wz = w * z;
    const wz2 = wz * z;
    s0 += w;
    s1 += wz;
    s2 += wz2;
    s3 += wz2 * z;
    s4 += wz2 * z * z;
    t0 += w * ys[i];
    t1 += wz * ys[i];
    t2 += wz2 * ys[i];
  }
  if (degree === 1) return solveN([[s0, s1], [s1, s2]], [t0, t1]);
  return solveN([[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]], [t0, t1, t2]);
}

const evalPoly = (p: number[], z: number) => p[0] + p[1] * z + (p.length > 2 ? p[2] * z * z : 0);

/** Pinball (check) loss, mean over rows. */
export function pinball(zs: number[], ys: number[], p: number[], tau: number): number {
  let s = 0;
  for (let i = 0; i < zs.length; i++) {
    const r = ys[i] - evalPoly(p, zs[i]);
    s += r >= 0 ? tau * r : (tau - 1) * r;
  }
  return s / zs.length;
}

export interface Fan {
  taus: number[];
  /** Sorted ln-price levels (one per tau) at axis value x. */
  levelsLn(x: number): number[];
  coeffs: number[][];
  norm: { mx: number; sx: number };
}

/**
 * Fits one polynomial quantile regression per tau of ys on standardised xs by
 * iteratively reweighted least squares, then rearranges (sorts) at prediction
 * time so the curves never cross — the same rearrangement production uses.
 */
export function fitQuantileFanIrls(xs: number[], ys: number[], taus: number[], degree: 1 | 2, iters = 60): Fan {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const sx = Math.sqrt(xs.reduce((a, b) => a + (b - mx) ** 2, 0) / n) || 1;
  const zs = xs.map((x) => (x - mx) / sx);
  const ols = wls(zs, ys, new Array(n).fill(1), degree);
  const ws = new Float64Array(n);
  const coeffs = taus.map((tau) => {
    let p = [...ols];
    for (let it = 0; it < iters; it++) {
      const p2 = p.length > 2 ? p[2] : 0;
      for (let i = 0; i < n; i++) {
        const z = zs[i];
        const r = ys[i] - (p[0] + p[1] * z + p2 * z * z);
        ws[i] = (r >= 0 ? tau : 1 - tau) / Math.max(Math.abs(r), 1e-5);
      }
      const next = wls(zs, ys, ws, degree);
      const delta = Math.max(...next.map((v, k) => Math.abs(v - p[k])));
      p = next;
      if (delta < 1e-9) break;
    }
    return p;
  });
  return {
    taus,
    coeffs,
    norm: { mx, sx },
    levelsLn: (x) => {
      const z = (x - mx) / sx;
      return coeffs.map((p) => evalPoly(p, z)).sort((a, b) => a - b);
    },
  };
}

/** Risk = position of ln(close) inside sorted ln levels (production `fanPosition`). */
function positionLn(lnClose: number, lnLevels: number[], taus: number[]): number {
  return fanPosition(Math.exp(lnClose), lnLevels.map(Math.exp), taus);
}

// ---------------------------------------------------------------------------
// fan model factory

export type Axis = "logtime" | "lineartime";

export interface FanSpec {
  id: string;
  label: string;
  axis: Axis;
  degree: 1 | 2;
  /**
   * "full": one fit on the whole series (look-ahead), risk null for the first year.
   * walkForward: refit every `strideDays` on data up to the block start only,
   * optionally on a trailing `windowYears` window, and read the rows of the next
   * block off that fit (no look-ahead). Risk is null until `minYears` of data.
   */
  fit: "full" | { strideDays: number; minYears: number; windowYears?: number };
  taus?: number[];
}

function axisValues(input: RiskInput, axis: Axis): number[] {
  return axis === "logtime" ? productionDays(input).map(Math.log) : yearsSinceFirst(input.dates);
}

/** Thin a fit sample to ~weekly rows (keeps every k-th row and the last). */
function thinIdx(n: number, k: number): number[] {
  const idx: number[] = [];
  for (let i = 0; i < n; i++) if (i % k === 0 || i === n - 1) idx.push(i);
  return idx;
}

export function fanModel(spec: FanSpec): RiskModel {
  const taus = spec.taus ?? TAUS;
  const mid = Math.floor(taus.length / 2);
  return {
    id: spec.id,
    label: spec.label,
    lookahead: spec.fit === "full",
    run(input) {
      const xs = axisValues(input, spec.axis);
      const ys = input.closes.map(Math.log);
      const n = ys.length;
      const risk: (number | null)[] = new Array(n).fill(null);
      const fair: (number | null)[] = new Array(n).fill(null);
      if (spec.fit === "full") {
        const fan = fitQuantileFanIrls(xs, ys, taus, spec.degree);
        for (let i = 0; i < n; i++) {
          const lv = fan.levelsLn(xs[i]);
          fair[i] = Math.exp(lv[mid]);
          if (i >= input.ppy) risk[i] = positionLn(ys[i], lv, taus);
        }
        return { risk, fair };
      }
      const { strideDays, minYears, windowYears } = spec.fit;
      const k = Math.max(1, Math.round(input.ppy / 52));
      let i = 0;
      // first fit once minYears of calendar history exists
      while (i < n && daysBetween(input.dates[0], input.dates[i]) < minYears * 365.25) i++;
      while (i < n) {
        const blockEndDate = input.dates[i];
        let j = i;
        while (j < n && daysBetween(blockEndDate, input.dates[j]) < strideDays) j++;
        // fit on rows [lo, i) — strictly before the block's first row
        let lo = 0;
        if (windowYears !== undefined) {
          while (lo < i && daysBetween(input.dates[lo], input.dates[i - 1]) > windowYears * 365.25) lo++;
        }
        const idx = thinIdx(i - lo, k).map((t) => t + lo);
        const fan = fitQuantileFanIrls(
          idx.map((t) => xs[t]),
          idx.map((t) => ys[t]),
          taus,
          spec.degree,
          40,
        );
        for (let r = i; r < j; r++) {
          const lv = fan.levelsLn(xs[r]);
          fair[r] = Math.exp(lv[mid]);
          risk[r] = positionLn(ys[r], lv, taus);
        }
        i = j;
      }
      return { risk, fair };
    },
  };
}

/** Exact production model: log-log quadratic fan, Adam 4000 iters, full-sample fit. */
export const productionModel: RiskModel = {
  id: "a",
  label: "production: ln P vs ln t, quadratic, Adam fit on full history",
  lookahead: true,
  run(input) {
    const days = productionDays(input);
    const params = quantileFanParams(days, input.closes, TAUS, 4000);
    const predict = fanPredictor(params);
    const mid = Math.floor(TAUS.length / 2);
    const risk: (number | null)[] = [];
    const fair: (number | null)[] = [];
    days.forEach((t, i) => {
      const lv = TAUS.map((_, k) => predict(t, k));
      fair.push(lv[mid]);
      risk.push(i < input.ppy ? null : fanPosition(input.closes[i], lv, TAUS));
    });
    return { risk, fair };
  },
};

// ---------------------------------------------------------------------------
// moving-average extension models (the pre-fan "risk metric" family)

export type Norm = "full-minmax" | "expanding-minmax" | "full-pct" | "expanding-pct";

export interface MaSpec {
  id: string;
  label: string;
  /** Short average length in calendar days (1 = the close itself). */
  shortDays: number;
  /** Long average length in calendar days. */
  longDays: number;
  /** raw × t^timeExp, t = calendar days since origin + 1 (0 = no time adjustment). */
  timeExp: number;
  norm: Norm;
  /**
   * How a calendar-day length becomes a row count: "calendar" scales by
   * ppy/365 (50 days → 35 trading rows), "bars" uses the number as-is.
   */
  scale?: "calendar" | "bars";
  /** Expanding normalisations stay null until this many years of raw values exist. */
  minYears?: number;
}

/** Expanding percentile rank (fraction of earlier non-null values strictly below), O(n log n). */
export function expandingPercentile(values: (number | null)[]): (number | null)[] {
  const vals = values.filter((v): v is number => v !== null);
  const sorted = [...new Set(vals)].sort((a, b) => a - b);
  const rank = new Map(sorted.map((v, i) => [v, i + 1]));
  const tree = new Array(sorted.length + 1).fill(0);
  const add = (i: number) => {
    for (; i < tree.length; i += i & -i) tree[i]++;
  };
  const sum = (i: number) => {
    let s = 0;
    for (; i > 0; i -= i & -i) s += tree[i];
    return s;
  };
  let count = 0;
  return values.map((v) => {
    if (v === null) return null;
    const r = rank.get(v)!;
    const below = sum(r - 1);
    add(r);
    count++;
    return count > 1 ? below / (count - 1) : null;
  });
}

export function normalise(raw: (number | null)[], norm: Norm, minCount = 0): (number | null)[] {
  const vals = raw.filter((v): v is number => v !== null);
  if (vals.length === 0) return raw.map(() => null);
  if (norm === "full-minmax") {
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    return raw.map((v) => (v === null ? null : (v - lo) / (hi - lo || 1)));
  }
  if (norm === "full-pct") {
    const sorted = [...vals].sort((a, b) => a - b);
    return raw.map((v) => {
      if (v === null) return null;
      let lo = 0;
      let hi = sorted.length;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (sorted[m] < v) lo = m + 1;
        else hi = m;
      }
      return lo / (sorted.length - 1 || 1);
    });
  }
  let seen = 0;
  if (norm === "expanding-pct") {
    return expandingPercentile(raw).map((v, i) => {
      if (raw[i] !== null) seen++;
      return seen <= minCount ? null : v;
    });
  }
  let lo = Infinity;
  let hi = -Infinity;
  return raw.map((v) => {
    if (v === null) return null;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
    seen++;
    return seen <= minCount || hi === lo ? null : (v - lo) / (hi - lo);
  });
}

export function maModel(spec: MaSpec): RiskModel {
  return {
    id: spec.id,
    label: spec.label,
    lookahead: spec.norm.startsWith("full"),
    run(input) {
      const toRows = (d: number) =>
        spec.scale === "bars" ? d : Math.max(1, Math.round((d * input.ppy) / 365));
      const short = spec.shortDays <= 1 ? input.closes.map((c) => c as number | null) : sma(input.closes, toRows(spec.shortDays));
      const long = sma(input.closes, toRows(spec.longDays));
      const raw = input.closes.map((_, i) => {
        if (short[i] === null || long[i] === null) return null;
        const t = daysBetween(input.origin, input.dates[i]) + 1;
        return Math.log(short[i]! / long[i]!) * (spec.timeExp === 0 ? 1 : Math.max(1, t) ** spec.timeExp);
      });
      const minCount = Math.round((spec.minYears ?? 2) * input.ppy);
      return { risk: normalise(raw, spec.norm, minCount), fair: long };
    },
  };
}

/** Routes each asset to a model by class (the per-class candidate). */
export function perClassModel(
  id: string,
  label: string,
  byClass: Partial<Record<AssetClass, RiskModel>>,
  fallback: RiskModel,
): RiskModel {
  const all = [fallback, ...Object.values(byClass)] as RiskModel[];
  return {
    id,
    label,
    lookahead: all.some((m) => m.lookahead),
    run: (input) => (byClass[input.cls] ?? fallback).run(input),
  };
}

// ---------------------------------------------------------------------------
// registry

const aIrls = fanModel({ id: "a-irls", label: "a, solved by IRLS (solver check)", axis: "logtime", degree: 2, fit: "full" });
const b1 = fanModel({ id: "b1", label: "ln P vs linear t, linear (exponential trend), full fit", axis: "lineartime", degree: 1, fit: "full" });
const b2 = fanModel({ id: "b2", label: "ln P vs linear t, quadratic, full fit", axis: "lineartime", degree: 2, fit: "full" });

const list: RiskModel[] = [
  productionModel,
  aIrls,
  fanModel({
    id: "a-wf",
    label: "a without look-ahead: walk-forward expanding refit every 91d (IRLS)",
    axis: "logtime",
    degree: 2,
    fit: { strideDays: 91, minYears: 4 },
  }),
  b1,
  b2,
  fanModel({
    id: "b1-wf",
    label: "b1 without look-ahead: walk-forward expanding refit every 91d",
    axis: "lineartime",
    degree: 1,
    fit: { strideDays: 91, minYears: 8 },
  }),
  perClassModel("c1", "per class: crypto → a, else → b1", { crypto: productionModel, stablecoin: productionModel }, b1),
  perClassModel("c2", "per class: crypto → a, else → b2", { crypto: productionModel, stablecoin: productionModel }, b2),
  maModel({ id: "d1", label: "ln(SMA50d/SMA350d), full-history min-max", shortDays: 50, longDays: 350, timeExp: 0, norm: "full-minmax" }),
  maModel({ id: "d2", label: "ln(SMA50d/SMA350d), expanding percentile", shortDays: 50, longDays: 350, timeExp: 0, norm: "expanding-pct" }),
  maModel({
    id: "d3",
    label: "ln(close/SMA374d)·t^0.395, full-history min-max (community replica)",
    shortDays: 1,
    longDays: 374,
    timeExp: 0.395,
    norm: "full-minmax",
  }),
  maModel({
    id: "d4",
    label: "ln(close/SMA374d)·t^0.395, expanding min-max (no look-ahead)",
    shortDays: 1,
    longDays: 374,
    timeExp: 0.395,
    norm: "expanding-minmax",
  }),
  maModel({ id: "d5", label: "ln(close/SMA200w), expanding percentile", shortDays: 1, longDays: 1400, timeExp: 0, norm: "expanding-pct" }),
  fanModel({
    id: "e1",
    label: "ln P vs linear t, linear, trailing 25y window, walk-forward 91d",
    axis: "lineartime",
    degree: 1,
    fit: { strideDays: 91, minYears: 8, windowYears: 25 },
  }),
  fanModel({
    id: "e2",
    label: "ln P vs linear t, linear, trailing 10y window, walk-forward 91d",
    axis: "lineartime",
    degree: 1,
    fit: { strideDays: 91, minYears: 6, windowYears: 10 },
  }),
  {
    id: "itc",
    label: "production: ITC-style MA oscillator (scripts/lib/priceRisk.ts), per-class constants",
    lookahead: true,
    run: (input) => ({ risk: priceRisk(input.id, input.cls, input.dates, input.closes).risk }),
  },
];

export const MODELS: Record<string, RiskModel> = Object.fromEntries(list.map((m) => [m.id, m]));
