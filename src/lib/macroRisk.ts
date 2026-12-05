/**
 * Monthly macro composites built from FRED series: a coincident recession
 * risk, a liquidity risk and a business-cycle indicator. Pure functions over
 * {date, value} rows; macroSpec.ts loads the files. Month keys are the first
 * of the month ("YYYY-MM-01").
 */
import type { Row } from "./macro";

const round = (v: number, dp: number) => Number(v.toFixed(dp));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const monthKey = (date: string) => `${date.slice(0, 7)}-01`;

function addMonths(key: string, n: number): string {
  const [y, m] = key.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}-01`;
}

/** Calendar-month mean (or last value), keyed by month. */
export function toMonthly(rows: Row[], how: "mean" | "last" = "mean"): Map<string, number> {
  const acc = new Map<string, { sum: number; n: number; last: number }>();
  for (const r of rows) {
    const k = monthKey(r.date);
    const a = acc.get(k) ?? { sum: 0, n: 0, last: 0 };
    a.sum += r.value;
    a.n += 1;
    a.last = r.value;
    acc.set(k, a);
  }
  return new Map([...acc.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, a]) => [k, how === "mean" ? a.sum / a.n : a.last]));
}

/** Quarterly series (dated at the quarter's first day) spread over that quarter's three months. */
export function quarterlyToMonthly(rows: Row[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of rows) for (let i = 0; i < 3; i++) out.set(addMonths(monthKey(r.date), i), r.value);
  return out;
}

/** Percent change against the same month a year earlier. */
export function yoyPct(m: Map<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  for (const [k, v] of m) {
    const prev = m.get(addMonths(k, -12));
    if (prev !== undefined && prev !== 0) out.set(k, (v / prev - 1) * 100);
  }
  return out;
}

/** Trailing mean of the last `n` calendar months; null unless all n months exist. */
export function trailingMonths(m: Map<string, number>, n: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const k of m.keys()) {
    let sum = 0;
    let ok = true;
    for (let i = 0; i < n; i++) {
      const v = m.get(addMonths(k, -i));
      if (v === undefined) {
        ok = false;
        break;
      }
      sum += v;
    }
    if (ok) out.set(k, sum / n);
  }
  return out;
}

const negate = (m: Map<string, number>) => new Map([...m].map(([k, v]) => [k, -v]));

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

// ---------------------------------------------------------------- recession

export type RecessionCategory = "employment" | "income" | "production" | "rates";

export const RECESSION_WEIGHTS: Record<RecessionCategory, number> = {
  employment: 1,
  income: 1,
  production: 1,
  // The yield curve inverts long before recessions start, so it counts for less.
  rates: 0.2,
};

export const RECESSION_CATEGORY_LABELS: Record<RecessionCategory, string> = {
  employment: "employment",
  income: "national income & product",
  production: "production & business",
  rates: "interest rates",
};

type Signal = (rows: Row[]) => Map<string, number>;

/** Year-over-year fall (positive = shrinking) of a monthly series' 3-month mean. */
const monthlyDecline3: Signal = (rows) => negate(yoyPct(trailingMonths(toMonthly(rows), 3)));
/** Year-over-year rise of a monthly series' 3-month mean (claims). */
const monthlyRise3: Signal = (rows) => yoyPct(trailingMonths(toMonthly(rows), 3));
/** Year-over-year fall of a monthly series. */
const monthlyDecline: Signal = (rows) => negate(yoyPct(toMonthly(rows)));
/** Year-over-year fall of a quarterly series. */
const quarterlyDecline: Signal = (rows) => negate(yoyPct(quarterlyToMonthly(rows)));
/** 3-month average unemployment rate minus its 24-month average, percentage points. */
const unemploymentGap: Signal = (rows) => {
  const m = toMonthly(rows);
  const a3 = trailingMonths(m, 3);
  const a24 = trailingMonths(m, 24);
  const out = new Map<string, number>();
  for (const [k, v] of a3) {
    const base = a24.get(k);
    if (base !== undefined) out.set(k, v - base);
  }
  return out;
};
/** Monthly mean of a yield spread, negated: inversion depth in percentage points. */
const inversion: Signal = (rows) => negate(toMonthly(rows));

export interface RecessionComponentDef {
  key: string;
  label: string;
  category: RecessionCategory;
  /** What is scored, in words. */
  signal: string;
  transform: Signal;
  /**
   * Fixed scale instead of the recession calibration: score = clip(signal / fixed).
   * Used for the yield curve, which is inverted before recessions, not during them.
   */
  fixed?: number;
}

export const RECESSION_COMPONENTS: RecessionComponentDef[] = [
  { key: "jolts", label: "job openings", category: "employment", signal: "YoY fall in 3-month mean openings", transform: monthlyDecline3 },
  { key: "quits", label: "quits", category: "employment", signal: "YoY fall in 3-month mean quits", transform: monthlyDecline3 },
  { key: "icsa", label: "initial claims", category: "employment", signal: "YoY rise in 3-month mean initial claims", transform: monthlyRise3 },
  { key: "ccsa", label: "continued claims", category: "employment", signal: "YoY rise in 3-month mean continued claims", transform: monthlyRise3 },
  { key: "unrate", label: "unemployment rate", category: "employment", signal: "3-month mean unemployment minus its 24-month mean", transform: unemploymentGap },
  { key: "gdp", label: "real GDP", category: "income", signal: "YoY fall in real GDP", transform: quarterlyDecline },
  { key: "gdi", label: "real GDI", category: "income", signal: "YoY fall in real GDI", transform: quarterlyDecline },
  { key: "investment", label: "real private investment", category: "income", signal: "YoY fall in real gross private domestic investment", transform: quarterlyDecline },
  { key: "imports", label: "real imports", category: "income", signal: "YoY fall in real imports", transform: quarterlyDecline },
  { key: "taxes", label: "federal tax receipts", category: "income", signal: "YoY fall in federal current tax receipts", transform: quarterlyDecline },
  { key: "gnp", label: "real GNP", category: "income", signal: "YoY fall in real GNP", transform: quarterlyDecline },
  { key: "gni", label: "real GNI", category: "income", signal: "YoY fall in real GNI", transform: quarterlyDecline },
  { key: "indpro", label: "industrial production", category: "production", signal: "YoY fall in industrial production", transform: monthlyDecline },
  { key: "sales", label: "real manufacturing & trade sales", category: "production", signal: "YoY fall in real manufacturing and trade sales", transform: monthlyDecline },
  { key: "inventories", label: "business inventories", category: "production", signal: "YoY fall in total business inventories", transform: monthlyDecline },
  { key: "t10y3m", label: "10y − 3m", category: "rates", signal: "inversion of the 10y − 3m spread, 1 pp = 1", transform: inversion, fixed: 1 },
  { key: "t10y2y", label: "10y − 2y", category: "rates", signal: "inversion of the 10y − 2y spread, 1 pp = 1", transform: inversion, fixed: 1 },
];

/** Share of expansion months a component may exceed its floor (the floor is this quantile). */
export const EXPANSION_QUANTILE = 0.9;
/** A component's last reading carries forward this many months (quarterly data arrives late). */
export const MAX_STALE_MONTHS = 4;

export interface Calibration {
  /** Signal level scored 0: the 90th percentile of the signal in non-recession months. */
  floor: number;
  /** Signal level scored 1: the median, across NBER recessions, of the signal's peak inside each recession. */
  ceiling: number;
}

/**
 * Calibrate one signal against NBER recession months. Expansion noise up to
 * the 90th percentile scores 0; a typical recession's peak scores 1.
 */
export function calibrate(signal: Map<string, number>, recessionMonths: Set<string>, windows: [string, string][]): Calibration | null {
  const expansion = [...signal].filter(([k]) => !recessionMonths.has(k)).map(([, v]) => v).sort((a, b) => a - b);
  const peaks: number[] = [];
  for (const [from, to] of windows) {
    let peak = -Infinity;
    for (const [k, v] of signal) if (k >= from && k < to) peak = Math.max(peak, v);
    if (Number.isFinite(peak)) peaks.push(peak);
  }
  if (expansion.length === 0 || peaks.length === 0) return null;
  const floor = quantile(expansion, EXPANSION_QUANTILE);
  const ceiling = quantile([...peaks].sort((a, b) => a - b), 0.5);
  return ceiling > floor ? { floor, ceiling } : null;
}

/** NBER recession months and [first month, first month after) windows from monthly USREC. */
export function recessionMonths(usrec: Row[]): { months: Set<string>; windows: [string, string][] } {
  const months = new Set<string>();
  const windows: [string, string][] = [];
  let start: string | null = null;
  for (const r of usrec) {
    const k = monthKey(r.date);
    if (r.value === 1) {
      months.add(k);
      if (start === null) start = k;
    } else if (start !== null) {
      windows.push([start, k]);
      start = null;
    }
  }
  if (start !== null && usrec.length) windows.push([start, addMonths(monthKey(usrec[usrec.length - 1].date), 1)]);
  return { months, windows };
}

export interface RecessionRiskRow {
  date: string;
  summary: number;
  employment: number | null;
  income: number | null;
  production: number | null;
  rates: number | null;
}

export interface RecessionRiskResult {
  rows: RecessionRiskRow[];
  /** Per-component 0–1 scores by month. */
  components: Record<string, Map<string, number>>;
  calibration: Record<string, Calibration | null>;
}

/**
 * Coincident recession risk: each component's signal is scored 0–1 against
 * its calibration, categories are the mean of the components available that
 * month, and the summary is the weighted mean of the available categories
 * (employment, income, production 1 each, rates 0.2). A month needs at least
 * one of the three economic categories.
 */
export function coincidentRecessionRisk(series: Record<string, Row[]>, usrec: Row[], from = "1947-01-01"): RecessionRiskResult {
  const { months: recMonths, windows } = recessionMonths(usrec);
  const components: Record<string, Map<string, number>> = {};
  const calibration: Record<string, Calibration | null> = {};
  let last = "";
  for (const def of RECESSION_COMPONENTS) {
    const rows = series[def.key];
    if (!rows || rows.length === 0) continue;
    const sig = def.transform(rows);
    const cal = def.fixed ? { floor: 0, ceiling: def.fixed } : calibrate(sig, recMonths, windows.filter(([a]) => a >= from));
    calibration[def.key] = cal;
    if (!cal) continue;
    const scored = new Map<string, number>();
    for (const [k, v] of sig) scored.set(k, clamp01((v - cal.floor) / (cal.ceiling - cal.floor)));
    components[def.key] = scored;
    const lastKey = [...scored.keys()].at(-1)!;
    if (def.category !== "rates" && lastKey > last) last = lastKey;
  }
  // as-of lookup with a staleness limit
  const at = (m: Map<string, number>, k: string): number | null => {
    for (let i = 0; i <= MAX_STALE_MONTHS; i++) {
      const v = m.get(addMonths(k, -i));
      if (v !== undefined) return v;
    }
    return null;
  };
  const rows: RecessionRiskRow[] = [];
  for (let k = monthKey(from); k <= last; k = addMonths(k, 1)) {
    const cat: Record<RecessionCategory, number | null> = { employment: null, income: null, production: null, rates: null };
    for (const c of Object.keys(cat) as RecessionCategory[]) {
      const vals = RECESSION_COMPONENTS.filter((d) => d.category === c && components[d.key])
        .map((d) => at(components[d.key], k))
        .filter((v): v is number => v !== null);
      cat[c] = vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
    }
    if (cat.employment === null && cat.income === null && cat.production === null) continue;
    let wsum = 0;
    let sum = 0;
    for (const c of Object.keys(cat) as RecessionCategory[]) {
      const v = cat[c];
      if (v === null) continue;
      wsum += RECESSION_WEIGHTS[c];
      sum += RECESSION_WEIGHTS[c] * v;
    }
    const r3 = (v: number | null) => (v === null ? null : round(v, 3));
    rows.push({
      date: k,
      summary: round(sum / wsum, 3),
      employment: r3(cat.employment),
      income: r3(cat.income),
      production: r3(cat.production),
      rates: r3(cat.rates),
    });
  }
  return { rows, components, calibration };
}

// ---------------------------------------------------------------- liquidity

export interface LiquidityRiskInputs {
  /** Effective fed funds rate, monthly %. */
  ffr: Row[];
  /** 10-year Treasury yield, daily %. */
  dgs10: Row[];
  /** US dollar index, daily. */
  dxy: Row[];
  /** US net liquidity (Fed assets − TGA − RRP), weekly, any unit. */
  netLiquidity: Row[];
  /** TED spread (3m LIBOR − 3m T-bill), daily %, until it ended. */
  ted: Row[];
  /** SOFR and interest on reserve balances, daily %. */
  sofr: Row[];
  iorb: Row[];
}

export const LIQUIDITY_COMPONENTS = [
  { key: "policy", label: "policy rate (fed funds)" },
  { key: "yields", label: "10-year yield" },
  { key: "dollar", label: "dollar index" },
  { key: "cbLiquidity", label: "US net liquidity, YoY fall" },
  { key: "funding", label: "funding stress (TED, then SOFR − IORB)" },
] as const;

export type LiquidityComponent = (typeof LIQUIDITY_COMPONENTS)[number]["key"];

export interface LiquidityRiskRow {
  date: string;
  /** Mean of the five component scores, rescaled so its own history spans 0–1. */
  risk: number;
  /** Plain mean of the five scores before rescaling. */
  mean: number;
  components: Record<LiquidityComponent, number>;
}

/** Min–max scale each month's value against all months in the map. */
function minMax(m: Map<string, number>): Map<string, number> {
  const vals = [...m.values()];
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  return new Map([...m].map(([k, v]) => [k, hi > lo ? (v - lo) / (hi - lo) : 0]));
}

/**
 * Liquidity risk, monthly from `from`: five tightness gauges, each min–max
 * scaled over the whole period (0 = loosest month, 1 = tightest), averaged,
 * and the average rescaled to span 0–1. The TED spread stops in July 2021 and
 * SOFR − IORB takes over from August 2021.
 */
export function liquidityRisk(inp: LiquidityRiskInputs, from = "2003-01-01", splice = "2021-08-01"): LiquidityRiskRow[] {
  const keep = (m: Map<string, number>) => new Map([...m].filter(([k]) => k >= from));
  const ted = toMonthly(inp.ted);
  const sofr = toMonthly(inp.sofr);
  const iorb = toMonthly(inp.iorb);
  const funding = new Map<string, number>();
  for (const [k, v] of ted) if (k < splice) funding.set(k, v);
  for (const [k, v] of sofr) {
    const i = iorb.get(k);
    if (k >= splice && i !== undefined) funding.set(k, v - i);
  }
  const raw: Record<LiquidityComponent, Map<string, number>> = {
    policy: keep(toMonthly(inp.ffr)),
    yields: keep(toMonthly(inp.dgs10)),
    dollar: keep(toMonthly(inp.dxy)),
    cbLiquidity: keep(negate(yoyPct(toMonthly(inp.netLiquidity)))),
    funding: keep(funding),
  };
  const scored = Object.fromEntries(Object.entries(raw).map(([k, m]) => [k, minMax(m)])) as Record<LiquidityComponent, Map<string, number>>;
  const months = [...scored.policy.keys()].filter((k) => LIQUIDITY_COMPONENTS.every((c) => scored[c.key].has(k)));
  const means = new Map(months.map((k) => [k, LIQUIDITY_COMPONENTS.reduce((s, c) => s + scored[c.key].get(k)!, 0) / LIQUIDITY_COMPONENTS.length]));
  const rescaled = minMax(means);
  return months.map((k) => ({
    date: k,
    risk: round(rescaled.get(k)!, 3),
    mean: round(means.get(k)!, 3),
    components: Object.fromEntries(LIQUIDITY_COMPONENTS.map((c) => [c.key, round(scored[c.key].get(k)!, 3)])) as Record<LiquidityComponent, number>,
  }));
}

// ---------------------------------------------------------------- business cycle

export interface BusinessCycleInputs {
  /** S&P 500 daily closes. */
  spx: Row[];
  /** Unemployment rate, monthly %. */
  unrate: Row[];
  /** Effective fed funds rate, monthly %. */
  ffr: Row[];
  /** CPI index, monthly. */
  cpi: Row[];
  /** M2 money stock, monthly $ billions. */
  m2: Row[];
}

export interface BusinessCycleRow {
  date: string;
  /** (SPX ÷ unemployment²) × fed funds × CPI YoY %. */
  raw: number;
  /** raw ÷ M2 ($ billions). */
  value: number;
}

/**
 * CPI year-over-year % by month. A month whose base month is missing has no
 * value (October 2025 was never published because of the government
 * shutdown, so October 2026 has no YoY); the business-cycle lookup then
 * carries the previous month's reading forward, as published YoY series do.
 */
export function cpiYoy(cpi: Row[]): Map<string, number> {
  return yoyPct(toMonthly(cpi, "last"));
}

/**
 * Business-cycle indicator, monthly: (SPX ÷ UNRATE²) × FEDFUNDS × CPI YoY,
 * optionally divided by M2. SPX is the month's last close; the macro inputs
 * are the latest print on or before that month (they publish with a lag, so
 * the current month uses last month's figures).
 */
export function businessCycle(inp: BusinessCycleInputs): BusinessCycleRow[] {
  const spx = toMonthly(inp.spx, "last");
  const asOf = (m: Map<string, number>) => {
    const keys = [...m.keys()];
    return (k: string): number | null => {
      let lo = 0;
      let hi = keys.length - 1;
      let found = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (keys[mid] <= k) {
          found = mid;
          lo = mid + 1;
        } else hi = mid - 1;
      }
      return found < 0 || addMonths(keys[found], 3) <= k ? null : m.get(keys[found])!;
    };
  };
  const un = asOf(toMonthly(inp.unrate, "last"));
  const ffr = asOf(toMonthly(inp.ffr, "last"));
  const infl = asOf(cpiYoy(inp.cpi));
  const m2 = asOf(toMonthly(inp.m2, "last"));
  const out: BusinessCycleRow[] = [];
  for (const [k, s] of spx) {
    const u = un(k);
    const f = ffr(k);
    const c = infl(k);
    const m = m2(k);
    if (u === null || f === null || c === null || m === null || u <= 0 || m <= 0) continue;
    const raw = (s / (u * u)) * f * c;
    out.push({ date: k, raw: round(raw, 2), value: round(raw / m, 4) });
  }
  return out;
}
