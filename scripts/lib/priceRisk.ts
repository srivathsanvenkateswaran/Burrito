/**
 * Price risk: a 0-1 oscillator from daily closes. Two families.
 *
 * Moving-average extension (BTC, other crypto, equities, indices, FX):
 *
 *   x_i  = close_i / SMA_350,i                 partial window at the start
 *   lo   = min x_j                             j >= WARM
 *   u_i  = (x_i - lo) * T_i^k
 *   hi   = max u_j                             j >= WARM
 *   risk = clamp(u_i / hi, 0, 1) ^ q
 *
 * Commodities use a log-ratio form with a knot at the 150-row SMA:
 *
 *   x_i  = ln(close/SMA_1000) + 1.3 * min(0, ln(close/SMA_150))
 *   risk = clamp((x - lo) / (hi - lo), 0, 1)
 *
 * The BTC form was recovered from a published risk ladder and chart; the
 * constants for the other classes were fitted to published values with
 * hindsight. `lo` and `hi` are full-history extremes, so every reading moves
 * when a new extreme arrives. See docs/risk-metric.md for the evidence.
 *
 * Pure: no I/O, no dependence on the rest of the metric suite.
 */

export const RISK_SMA_ROWS = 350;
/** Rows skipped at the start of a series; they set no extreme and carry no reading. */
export const RISK_WARM = 30;
/** BTC's day count starts here (its first price in the risk fit's reference data). */
export const BTC_RISK_ORIGIN = "2010-07-17";

export interface MaRiskParams {
  /** Exponent on the time weight T. 0 switches the weight off. */
  k: number;
  /** Output exponent. */
  q: number;
  /** When set, T is calendar days since this date plus one; otherwise the row index plus one. */
  origin?: string;
}

export const BTC_RISK_PARAMS: MaRiskParams = { k: 0.83, q: 0.52, origin: BTC_RISK_ORIGIN };
export const CRYPTO_RISK_PARAMS: MaRiskParams = { k: 0, q: 0.52 };
export const EQUITY_RISK_PARAMS: MaRiskParams = { k: 0.1, q: 1.25 };
export const FX_RISK_PARAMS: MaRiskParams = { k: 0, q: 0.52 };

export type RiskAssetClass = "crypto" | "stablecoin" | "equity" | "index" | "commodity" | "fx";

/** Moving-average parameters for an asset, or null when it uses another model (commodities, stablecoins). */
export function maRiskParams(id: string, cls: RiskAssetClass): MaRiskParams | null {
  if (id === "btc") return BTC_RISK_PARAMS;
  switch (cls) {
    case "crypto":
      return CRYPTO_RISK_PARAMS;
    case "equity":
    case "index":
      return EQUITY_RISK_PARAMS;
    case "fx":
      return FX_RISK_PARAMS;
    default:
      return null;
  }
}

/** Mean of the trailing `n` values at each index; the window is partial while fewer than `n` rows exist. */
export function partialSma(values: number[], n: number): number[] {
  const out = new Array<number>(values.length);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= n) sum -= values[i - n];
    out[i] = sum / Math.min(i + 1, n);
  }
  return out;
}

function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
}

/** Time weights T_i: calendar days since `origin` plus one, or the row index plus one. */
function timeWeights(dates: string[], origin: string | undefined): number[] {
  if (origin === undefined) return dates.map((_, i) => i + 1);
  const o = dayNumber(origin);
  return dates.map((d) => Math.max(1, dayNumber(d) - o + 1));
}

/** The constants a risk value needs to be turned back into a price on the last row. */
export interface MaRiskFit {
  kind: "ma";
  lo: number;
  hi: number;
  q: number;
  k: number;
  /** SMA_350 on the last row. */
  smaLast: number;
  /** Time weight base on the last row (T before the exponent). */
  tLast: number;
}

export interface RiskSeries<F> {
  /** One value per row; null before the warm-up and for a series with no more than WARM rows. */
  risk: (number | null)[];
  /** Null when the series is too short to fit. */
  fit: F | null;
}

/** Moving-average extension risk with full-history `lo` and `hi`. */
export function maRisk(dates: string[], closes: number[], p: MaRiskParams): RiskSeries<MaRiskFit> {
  const n = closes.length;
  const risk: (number | null)[] = new Array(n).fill(null);
  if (n <= RISK_WARM) return { risk, fit: null };
  const sma = partialSma(closes, RISK_SMA_ROWS);
  const x = closes.map((c, i) => c / sma[i]);
  const t = timeWeights(dates, p.origin);
  const w = t.map((v) => Math.pow(v, p.k));
  let lo = Infinity;
  for (let i = RISK_WARM; i < n; i++) if (x[i] < lo) lo = x[i];
  let hi = -Infinity;
  for (let i = RISK_WARM; i < n; i++) hi = Math.max(hi, (x[i] - lo) * w[i]);
  for (let i = RISK_WARM; i < n; i++) {
    risk[i] = hi > 0 ? Math.pow(clamp01(((x[i] - lo) * w[i]) / hi), p.q) : null;
  }
  return { risk, fit: { kind: "ma", lo, hi, q: p.q, k: p.k, smaLast: sma[n - 1], tLast: t[n - 1] } };
}

/**
 * The same model with no look-ahead: `lo` and `hi` come from rows up to i
 * only, and `hi` is recomputed whenever a new `lo` arrives. For BTC the
 * result matches `maRisk` from 2018 on, because `lo` was set in January 2015
 * and `hi` in December 2017.
 */
export function maRiskAsOf(dates: string[], closes: number[], p: MaRiskParams): (number | null)[] {
  const n = closes.length;
  const out: (number | null)[] = new Array(n).fill(null);
  if (n <= RISK_WARM) return out;
  const sma = partialSma(closes, RISK_SMA_ROWS);
  const x = closes.map((c, i) => c / sma[i]);
  const w = timeWeights(dates, p.origin).map((v) => Math.pow(v, p.k));
  let lo = Infinity;
  let hi = 0;
  for (let i = RISK_WARM; i < n; i++) {
    if (x[i] < lo) {
      lo = x[i];
      hi = 0;
      for (let j = RISK_WARM; j <= i; j++) hi = Math.max(hi, (x[j] - lo) * w[j]);
    } else {
      hi = Math.max(hi, (x[i] - lo) * w[i]);
    }
    out[i] = hi > 0 ? Math.pow(clamp01(((x[i] - lo) * w[i]) / hi), p.q) : null;
  }
  return out;
}

/** Price at which the last row would read `r`, holding SMA_350 at its last value. */
export function maPriceAtRisk(fit: MaRiskFit, r: number): number {
  const rr = clamp01(r);
  return fit.smaLast * (fit.lo + (Math.pow(rr, 1 / fit.q) * fit.hi) / Math.pow(fit.tLast, fit.k));
}

// --- commodities -----------------------------------------------------------

export const COMMODITY_LONG = 1000;
export const COMMODITY_SHORT = 150;
export const COMMODITY_KNOT_WEIGHT = 1.3;
/** Gold's fixed bounds. Other commodities take percentiles of their own history. */
export const GOLD_RISK_BOUNDS = { lo: -0.425, hi: 0.575 };
export const COMMODITY_LO_PCT = 0.0075;
export const COMMODITY_HI_PCT = 0.93;

export interface CommodityRiskFit {
  kind: "commodity";
  lo: number;
  hi: number;
  smaLong: number;
  smaShort: number;
}

/** Linear-interpolated quantile (`p` in 0..1) of a numeric array. */
export function quantile(values: number[], p: number): number {
  const s = [...values].sort((a, b) => a - b);
  if (s.length === 0) return NaN;
  const pos = p * (s.length - 1);
  const a = Math.floor(pos);
  const b = Math.ceil(pos);
  return s[a] + (s[b] - s[a]) * (pos - a);
}

function commodityX(closes: number[]): { x: number[]; smaLong: number[]; smaShort: number[] } {
  const smaLong = partialSma(closes, COMMODITY_LONG);
  const smaShort = partialSma(closes, COMMODITY_SHORT);
  const x = closes.map(
    (c, i) => Math.log(c / smaLong[i]) + COMMODITY_KNOT_WEIGHT * Math.min(0, Math.log(c / smaShort[i])),
  );
  return { x, smaLong, smaShort };
}

/**
 * Commodity risk. Gold uses fixed bounds; every other commodity uses the
 * 0.75th and 93rd percentiles of its own x over rows from COMMODITY_LONG on
 * (from WARM on when the series is shorter than ~1,250 rows).
 */
export function commodityRisk(id: string, closes: number[]): RiskSeries<CommodityRiskFit> {
  const n = closes.length;
  const risk: (number | null)[] = new Array(n).fill(null);
  if (n <= RISK_WARM) return { risk, fit: null };
  const { x, smaLong, smaShort } = commodityX(closes);
  let lo: number;
  let hi: number;
  if (id === "gold") {
    ({ lo, hi } = GOLD_RISK_BOUNDS);
  } else {
    const from = n >= 1250 ? COMMODITY_LONG : RISK_WARM;
    const own = x.slice(from);
    lo = quantile(own, COMMODITY_LO_PCT);
    hi = quantile(own, COMMODITY_HI_PCT);
  }
  if (!(hi > lo)) return { risk, fit: null };
  for (let i = RISK_WARM; i < n; i++) risk[i] = clamp01((x[i] - lo) / (hi - lo));
  return { risk, fit: { kind: "commodity", lo, hi, smaLong: smaLong[n - 1], smaShort: smaShort[n - 1] } };
}

/**
 * Price at which the last row would read `r`. x is piecewise linear in ln P
 * with one knot at P = SMA_150, so each side inverts in closed form.
 */
export function commodityPriceAtRisk(fit: CommodityRiskFit, r: number): number {
  const target = fit.lo + clamp01(r) * (fit.hi - fit.lo);
  const lnLong = Math.log(fit.smaLong);
  const lnShort = Math.log(fit.smaShort);
  // x at the knot, where ln P = ln SMA_150 and the min() term is zero.
  const knotX = lnShort - lnLong;
  if (target >= knotX) return Math.exp(target + lnLong);
  const c = COMMODITY_KNOT_WEIGHT;
  return Math.exp((target + lnLong + c * lnShort) / (1 + c));
}

// --- entry point -----------------------------------------------------------

export type RiskFit = MaRiskFit | CommodityRiskFit;

/** Risk for one asset. A stablecoin, or a series of WARM rows or fewer, gets all-null. */
export function priceRisk(
  id: string,
  cls: RiskAssetClass,
  dates: string[],
  closes: number[],
): RiskSeries<RiskFit> {
  if (cls === "commodity") return commodityRisk(id, closes);
  const p = maRiskParams(id, cls);
  if (p === null) return { risk: new Array(closes.length).fill(null), fit: null };
  return maRisk(dates, closes, p);
}

export function priceAtRisk(fit: RiskFit, r: number): number {
  return fit.kind === "ma" ? maPriceAtRisk(fit, r) : commodityPriceAtRisk(fit, r);
}

/** Risk at an arbitrary price on the last row, holding the SMAs and extremes at their last values. */
export function riskAtPrice(fit: RiskFit, price: number): number {
  if (fit.kind === "commodity") {
    const lnP = Math.log(price);
    const x =
      lnP -
      Math.log(fit.smaLong) +
      COMMODITY_KNOT_WEIGHT * Math.min(0, lnP - Math.log(fit.smaShort));
    return clamp01((x - fit.lo) / (fit.hi - fit.lo));
  }
  const u = (price / fit.smaLast - fit.lo) * Math.pow(fit.tLast, fit.k);
  return Math.pow(clamp01(u / fit.hi), fit.q);
}

/** The risk ladder ITC shows: 0, 0.1 ... 1.0 mapped to prices on the last row. */
export const RISK_LADDER_LEVELS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

export function riskLadder(fit: RiskFit): { risk: number; price: number }[] {
  return RISK_LADDER_LEVELS.map((risk) => ({ risk, price: priceAtRisk(fit, risk) }));
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
