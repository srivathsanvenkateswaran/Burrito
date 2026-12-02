/**
 * Pure transforms behind the macro charts: aligning series of different
 * frequencies, net liquidity, recession bands, Fed rate-move markers and the
 * recession-risk composite. No I/O — chartSpec.ts loads the FRED files and
 * passes rows in, which keeps every function here testable on small fixtures.
 */

export interface Row {
  date: string;
  value: number;
}

export interface Point {
  date: string;
  value: number | null;
}

const round = (v: number, dp: number) => Number(v.toFixed(dp));

/**
 * Last observation on or before `date` (rows sorted ascending). Mixed-frequency
 * series are aligned this way: a weekly or monthly value stays in force until
 * the next print, which is how the market sees it on any given day.
 */
export function asOf(rows: Row[]): (date: string) => number | null {
  return (date) => {
    let lo = 0;
    let hi = rows.length - 1;
    let found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (rows[mid].date <= date) {
        found = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return found === -1 ? null : rows[found].value;
  };
}

export interface LiquidityInputs {
  /** Fed total assets (WALCL), $ billions, weekly. */
  fed: Row[];
  /** Treasury General Account (WTREGEN), $ millions, weekly. */
  tga: Row[];
  /** Overnight reverse repo (RRPONTSYD), $ billions, daily. */
  rrp: Row[];
  /** Eurosystem total assets (ECBASSETSW), € millions, weekly. */
  ecb: Row[];
  /** Bank of Japan total assets (JPNASSETS), ¥100 millions, monthly. */
  boj: Row[];
  /** USD per EUR (DEXUSEU), daily. */
  usdPerEur: Row[];
  /** JPY per USD (DEXJPUS), daily. */
  jpyPerUsd: Row[];
  /** People's Bank of China total assets, CNY billions, monthly (BIS WS_CBTA, dated month-end). */
  pboc?: Row[];
  /** CNY per USD (DEXCHUS), daily. */
  cnyPerUsd?: Row[];
  /** Bank of England total assets, GBP billions, monthly (BIS WS_CBTA, dated month-end). */
  boe?: Row[];
  /** USD per GBP (DEXUSUK), daily. */
  usdPerGbp?: Row[];
}

export interface LiquidityRow {
  date: string;
  /** Fed assets − TGA − ON RRP, $ trillions. */
  us: number;
  /** US net liquidity + ECB, BoJ (and, when supplied, PBoC and BoE) assets in USD, $ trillions; null before every input exists. */
  global: number | null;
  /** Each foreign central bank's assets in USD, $ trillions (null when that input is missing). */
  ecb?: number | null;
  boj?: number | null;
  pboc?: number | null;
  boe?: number | null;
}

/**
 * Net liquidity on the Fed's weekly reporting dates. Every other input is
 * taken as of that date. A row is emitted only once the US inputs all exist.
 */
export function netLiquidity(inp: LiquidityInputs): LiquidityRow[] {
  const tga = asOf(inp.tga);
  const rrp = asOf(inp.rrp);
  const ecb = asOf(inp.ecb);
  const boj = asOf(inp.boj);
  const eur = asOf(inp.usdPerEur);
  const jpy = asOf(inp.jpyPerUsd);
  const withChina = inp.pboc !== undefined && inp.cnyPerUsd !== undefined;
  const withUk = inp.boe !== undefined && inp.usdPerGbp !== undefined;
  const pboc = asOf(inp.pboc ?? []);
  const cny = asOf(inp.cnyPerUsd ?? []);
  const boe = asOf(inp.boe ?? []);
  const gbp = asOf(inp.usdPerGbp ?? []);
  const t3 = (v: number | null) => (v === null ? null : round(v / 1000, 3));
  return inp.fed.flatMap((f) => {
    const t = tga(f.date);
    const r = rrp(f.date);
    if (t === null || r === null) return [];
    const usB = f.value - t / 1000 - r;
    const e = ecb(f.date);
    const fx = eur(f.date);
    const b = boj(f.date);
    const yen = jpy(f.date);
    // $ billions per bank: € millions × USD/EUR ÷ 1000; ¥100 millions ÷ 10 ÷ JPY/USD;
    // CNY billions ÷ CNY/USD; GBP billions × USD/GBP.
    const ecbB = e === null || fx === null ? null : (e * fx) / 1000;
    const bojB = b === null || yen === null || yen === 0 ? null : (b * 0.1) / yen;
    const p = pboc(f.date);
    const c = cny(f.date);
    const pbocB = withChina && p !== null && c !== null && c !== 0 ? p / c : null;
    const k = boe(f.date);
    const g = gbp(f.date);
    const boeB = withUk && k !== null && g !== null ? k * g : null;
    const parts = [ecbB, bojB, ...(withChina ? [pbocB] : []), ...(withUk ? [boeB] : [])];
    const globalB = parts.some((x) => x === null) ? null : usB + parts.reduce<number>((s, x) => s + x!, 0);
    return [
      {
        date: f.date,
        us: round(usB / 1000, 3),
        global: t3(globalB),
        ecb: t3(ecbB),
        boj: t3(bojB),
        ...(withChina ? { pboc: t3(pbocB) } : {}),
        ...(withUk ? { boe: t3(boeB) } : {}),
      },
    ];
  });
}

/** Shift an ISO date by whole calendar days. */
export function addDays(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`) + days * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

/**
 * Percent change against the value in force `days` calendar days earlier.
 * Works for any frequency (weekly liquidity, daily prices) because the
 * comparison point is looked up as-of, not by row offset.
 */
export function changeOverDays(points: Point[], days = 365, dp = 2): Point[] {
  const rows = points.filter((p): p is Row => p.value !== null);
  const prior = asOf(rows);
  const first = rows[0]?.date;
  return points.map((p) => {
    if (p.value === null || first === undefined) return { date: p.date, value: null };
    const then = addDays(p.date, -days);
    if (then < first) return { date: p.date, value: null };
    const base = prior(then);
    return {
      date: p.date,
      value: base === null || base === 0 ? null : round((p.value / base - 1) * 100, dp),
    };
  });
}

/**
 * `num / den` on `num`'s dates, with `den` taken as of each date. Non-positive
 * denominators (WTI printed −$37 on 2020-04-20) become gaps instead of
 * nonsense ratios.
 */
export function ratio(num: Row[], den: Row[], scale = 1, dp = 6): Point[] {
  const d = asOf(den);
  const start = den[0]?.date ?? "";
  return num
    .filter((r) => r.date >= start)
    .map((r) => {
      const v = d(r.date);
      return { date: r.date, value: v === null || v <= 0 ? null : round((r.value / v) * scale, dp) };
    });
}

export interface Band {
  /** First recession month. */
  from: string;
  /** First month after the recession (exclusive end). */
  to: string;
}

/**
 * NBER recession periods from the monthly USREC indicator (1 = in recession).
 * A recession still running at the last observation ends at that month's
 * successor so the band reaches the right edge.
 */
export function recessionBands(usrec: Row[], from = ""): Band[] {
  const bands: Band[] = [];
  let start: string | null = null;
  for (const r of usrec) {
    if (r.value === 1 && start === null) start = r.date;
    if (r.value !== 1 && start !== null) {
      bands.push({ from: start, to: r.date });
      start = null;
    }
  }
  if (start !== null && usrec.length) {
    const last = usrec[usrec.length - 1].date;
    const [y, m] = last.split("-").map(Number);
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    bands.push({ from: start, to: next });
  }
  return bands.filter((b) => b.to > from);
}

export interface RateMove {
  date: string;
  /** Change in percentage points, e.g. 0.25 for a 25 bp hike. */
  change: number;
}

/** Every change in a step series such as the Fed's target rate. */
export function rateMoves(target: Row[]): RateMove[] {
  const out: RateMove[] = [];
  for (let i = 1; i < target.length; i++) {
    const change = round(target[i].value - target[i - 1].value, 4);
    if (change !== 0) out.push({ date: target[i].date, change });
  }
  return out;
}

export interface MonthMove {
  /** First of the month the move(s) happened in. */
  month: string;
  /** Net change across that month's moves, percentage points. */
  change: number;
  /** True when this month's direction differs from the previous move month's (a cycle turn). */
  turn: boolean;
}

/**
 * Rate moves netted per calendar month, so they line up with a monthly series
 * (the effective fed funds rate). Months whose moves cancel out are dropped.
 */
export function monthlyMoves(moves: RateMove[]): MonthMove[] {
  const byMonth = new Map<string, number>();
  for (const m of moves) {
    const key = `${m.date.slice(0, 7)}-01`;
    byMonth.set(key, round((byMonth.get(key) ?? 0) + m.change, 4));
  }
  const out: MonthMove[] = [];
  let prevSign = 0;
  for (const [month, change] of [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (change === 0) continue;
    const sign = Math.sign(change);
    out.push({ month, change, turn: prevSign !== 0 && sign !== prevSign });
    prevSign = sign;
  }
  return out;
}

/** Calendar-month means keyed by the first of the month, ascending. */
export function monthlyMean(rows: Row[]): Row[] {
  const acc = new Map<string, { sum: number; n: number }>();
  for (const r of rows) {
    const key = `${r.date.slice(0, 7)}-01`;
    const a = acc.get(key) ?? { sum: 0, n: 0 };
    a.sum += r.value;
    a.n += 1;
    acc.set(key, a);
  }
  return [...acc.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, a]) => ({ date, value: a.sum / a.n }));
}

/**
 * Sahm rule: the 3-month average unemployment rate minus its lowest 3-month
 * average over the previous 12 months. A reading ≥ 0.5 has come early in every US
 * recession since 1970. Input is monthly UNRATE.
 */
export function sahm(unrate: Row[]): Row[] {
  const avg3: Row[] = [];
  for (let i = 2; i < unrate.length; i++) {
    avg3.push({
      date: unrate[i].date,
      value: (unrate[i].value + unrate[i - 1].value + unrate[i - 2].value) / 3,
    });
  }
  const out: Row[] = [];
  for (let i = 12; i < avg3.length; i++) {
    let low = Infinity;
    for (let k = i - 12; k < i; k++) low = Math.min(low, avg3[k].value);
    out.push({ date: avg3[i].date, value: round(avg3[i].value - low, 2) });
  }
  return out;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export interface RiskInputs {
  /** 10y − 3m Treasury spread, daily. */
  t10y3m: Row[];
  /** Unemployment rate, monthly. */
  unrate: Row[];
  /** Initial jobless claims, weekly. */
  icsa: Row[];
  /** Chicago Fed NFCI, weekly. */
  nfci: Row[];
}

export interface RiskRow {
  date: string;
  /** Mean of the four components, 0–1. */
  composite: number;
  /** Share of the last 12 months with the 10y−3m spread's monthly average below zero. */
  curve: number;
  /** Sahm-rule reading ÷ 0.5, capped to 0–1. */
  sahm: number;
  /** Rise of monthly-average claims above their 12-month low ÷ 20%, capped to 0–1. */
  claims: number;
  /** Monthly-average NFCI ÷ 0.5, capped to 0–1 (negative = looser than average = 0). */
  nfci: number;
}

/**
 * Monthly recession-risk composite. Each input is turned into a 0–1 score by
 * a fixed, documented rule and the four scores are averaged with equal
 * weight. Months where any input is missing are skipped, so the series starts
 * once all four exist (1982, with the 10y−3m spread) and ends at the latest
 * month all four have reported.
 */
export function recessionRisk(inp: RiskInputs): RiskRow[] {
  const curve = monthlyMean(inp.t10y3m);
  const curveIdx = new Map(curve.map((r, i) => [r.date, i]));
  const sahmBy = new Map(sahm(inp.unrate).map((r) => [r.date, r.value]));
  const claims = monthlyMean(inp.icsa);
  const claimsIdx = new Map(claims.map((r, i) => [r.date, i]));
  const nfciBy = new Map(monthlyMean(inp.nfci).map((r) => [r.date, r.value]));

  const out: RiskRow[] = [];
  for (const [date, ci] of curveIdx) {
    const s = sahmBy.get(date);
    const qi = claimsIdx.get(date);
    const n = nfciBy.get(date);
    if (ci < 11 || s === undefined || qi === undefined || qi < 11 || n === undefined) continue;

    let inverted = 0;
    for (let k = ci - 11; k <= ci; k++) if (curve[k].value < 0) inverted++;
    let low = Infinity;
    for (let k = qi - 11; k <= qi; k++) low = Math.min(low, claims[k].value);

    const c = inverted / 12;
    const sa = clamp01(s / 0.5);
    const cl = clamp01((claims[qi].value / low - 1) / 0.2);
    const nf = clamp01(n / 0.5);
    out.push({
      date,
      composite: round((c + sa + cl + nf) / 4, 3),
      curve: round(c, 3),
      sahm: round(sa, 3),
      claims: round(cl, 3),
      nfci: round(nf, 3),
    });
  }
  return out;
}
