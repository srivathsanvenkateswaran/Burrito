/**
 * Pure metric math over daily close series. Everything operates on aligned
 * arrays; null means "not enough history yet at this index".
 */

export function sma(values: number[], n: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= n) sum -= values[i - n];
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}

export function ema(values: number[], n: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < n) return out;
  const k = 2 / (n + 1);
  let prev = values.slice(0, n).reduce((a, b) => a + b, 0) / n;
  out[n - 1] = prev;
  for (let i = n; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** Wilder's RSI. */
export function rsi(values: number[], n = 14): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= n) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= n; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  gain /= n;
  loss /= n;
  out[n] = 100 - 100 / (1 + (loss === 0 ? Infinity : gain / loss));
  for (let i = n + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = 100 - 100 / (1 + (loss === 0 ? Infinity : gain / loss));
  }
  return out;
}

export interface LogRegression {
  slope: number;
  intercept: number;
  /** Std dev of ln-space residuals. */
  sigma: number;
  /** Fair value for a given day-count since genesis. */
  fair(daysSinceGenesis: number): number;
}

/**
 * Cowen-style logarithmic regression: ln(price) = a·ln(t) + b, with t = days
 * since the chain's genesis. Fit by least squares over the full series.
 */
export function fitLogRegression(
  daysSinceGenesis: number[],
  closes: number[],
): LogRegression {
  const xs = daysSinceGenesis.map((t) => Math.log(t));
  const ys = closes.map((c) => Math.log(c));
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    ss += (ys[i] - (slope * xs[i] + intercept)) ** 2;
  }
  const sigma = Math.sqrt(ss / n);
  return {
    slope,
    intercept,
    sigma,
    fair: (t) => Math.exp(slope * Math.log(t) + intercept),
  };
}

/**
 * Risk metric v1 (0–1): ln-space deviation from log-regression fair value,
 * percentile-ranked within a trailing 4-year window so each cycle is judged
 * against recent history rather than 2011-era extremes. First year is null.
 */
export function riskMetric(
  closes: number[],
  fairs: number[],
  windowDays = 1460,
  warmupDays = 365,
): (number | null)[] {
  const d = closes.map((c, i) => Math.log(c / fairs[i]));
  const out: (number | null)[] = new Array(closes.length).fill(null);
  for (let i = warmupDays; i < d.length; i++) {
    const start = Math.max(0, i - windowDays + 1);
    let below = 0;
    let count = 0;
    for (let j = start; j <= i; j++) {
      if (d[j] < d[i]) below++;
      count++;
    }
    out[i] = count > 1 ? below / (count - 1) : null;
  }
  return out;
}

/** Rolling standard deviation of daily log returns, in percent. */
export function rollingVolatility(closes: number[], n: number): (number | null)[] {
  const rets = closes.map((c, i) => (i === 0 ? 0 : Math.log(c / closes[i - 1])));
  const out: (number | null)[] = new Array(closes.length).fill(null);
  for (let i = n; i < closes.length; i++) {
    const win = rets.slice(i - n + 1, i + 1);
    const mean = win.reduce((a, b) => a + b, 0) / n;
    const ss = win.reduce((a, b) => a + (b - mean) ** 2, 0);
    out[i] = Math.sqrt(ss / n) * 100;
  }
  return out;
}

export function macd(
  values: number[],
  fast = 12,
  slow = 26,
  signalN = 9,
): { macd: (number | null)[]; signal: (number | null)[]; hist: (number | null)[] } {
  const ef = ema(values, fast);
  const es = ema(values, slow);
  const line = values.map((_, i) =>
    ef[i] === null || es[i] === null ? null : ef[i]! - es[i]!,
  );
  const defined = line.filter((v): v is number => v !== null);
  const sigDefined = ema(defined, signalN);
  const signal: (number | null)[] = new Array(values.length).fill(null);
  let j = 0;
  for (let i = 0; i < values.length; i++) {
    if (line[i] !== null) {
      signal[i] = sigDefined[j];
      j++;
    }
  }
  const hist = line.map((v, i) =>
    v === null || signal[i] === null ? null : v - signal[i]!,
  );
  return { macd: line, signal, hist };
}

export function bollinger(
  values: number[],
  n = 20,
  k = 2,
): { mid: (number | null)[]; upper: (number | null)[]; lower: (number | null)[] } {
  const mid = sma(values, n);
  const upper: (number | null)[] = new Array(values.length).fill(null);
  const lower: (number | null)[] = new Array(values.length).fill(null);
  for (let i = n - 1; i < values.length; i++) {
    const win = values.slice(i - n + 1, i + 1);
    const m = mid[i]!;
    const sd = Math.sqrt(win.reduce((a, b) => a + (b - m) ** 2, 0) / n);
    upper[i] = m + k * sd;
    lower[i] = m - k * sd;
  }
  return { mid, upper, lower };
}

/** Dates where `fast` crosses `slow`: up = golden, down = death. */
export function crossDates(
  dates: string[],
  fast: (number | null)[],
  slow: (number | null)[],
): { date: string; type: "up" | "down" }[] {
  const out: { date: string; type: "up" | "down" }[] = [];
  for (let i = 1; i < dates.length; i++) {
    if (fast[i - 1] === null || slow[i - 1] === null || fast[i] === null || slow[i] === null)
      continue;
    const was = fast[i - 1]! - slow[i - 1]!;
    const is = fast[i]! - slow[i]!;
    if (was <= 0 && is > 0) out.push({ date: dates[i], type: "up" });
    else if (was >= 0 && is < 0) out.push({ date: dates[i], type: "down" });
  }
  return out;
}

/**
 * For each day, days elapsed since the last single-day move of at least
 * `pct` percent in the given direction (counter resets to 0 on event days).
 */
export function daysSinceMove(
  closes: number[],
  pct: number,
  direction: "decline" | "gain",
): number[] {
  const out: number[] = new Array(closes.length).fill(0);
  let count = 0;
  for (let i = 1; i < closes.length; i++) {
    const change = (closes[i] / closes[i - 1] - 1) * 100;
    const hit = direction === "decline" ? change <= -pct : change >= pct;
    count = hit ? 0 : count + 1;
    out[i] = count;
  }
  return out;
}

/** Leading-digit distribution of a series vs. Benford's expected frequencies. */
export function benford(values: number[]): { digit: number; actual: number; expected: number }[] {
  const counts = new Array(10).fill(0);
  let total = 0;
  for (const v of values) {
    if (v <= 0) continue;
    const d = Number(String(v).replace(/[^1-9]/g, "")[0]);
    if (d >= 1) {
      counts[d]++;
      total++;
    }
  }
  return Array.from({ length: 9 }, (_, i) => ({
    digit: i + 1,
    actual: (counts[i + 1] / total) * 100,
    expected: Math.log10(1 + 1 / (i + 1)) * 100,
  }));
}

/** Upward + downward crossings of fixed price milestones. */
export function milestoneCrossings(
  dates: string[],
  closes: number[],
  levels: number[],
): { date: string; level: number }[] {
  const out: { date: string; level: number }[] = [];
  for (let i = 1; i < closes.length; i++) {
    for (const m of levels) {
      const crossedUp = closes[i - 1] < m && closes[i] >= m;
      const crossedDown = closes[i - 1] > m && closes[i] <= m;
      if (crossedUp || crossedDown) out.push({ date: dates[i], level: m });
    }
  }
  return out;
}

export interface MonthlyReturn {
  year: number;
  month: number; // 1–12
  pct: number;
}

/** Close-to-close quarterly returns. */
export function quarterlyReturns(
  rows: { date: string; close: number }[],
): { year: number; quarter: number; pct: number }[] {
  const lastCloseByQ = new Map<string, number>();
  for (const r of rows) {
    const q = Math.ceil(Number(r.date.slice(5, 7)) / 3);
    lastCloseByQ.set(`${r.date.slice(0, 4)}-${q}`, r.close);
  }
  const keys = [...lastCloseByQ.keys()].sort();
  const out: { year: number; quarter: number; pct: number }[] = [];
  const qIndex = (k: string) => Number(k.slice(0, 4)) * 4 + Number(k.slice(5));
  for (let i = 1; i < keys.length; i++) {
    if (qIndex(keys[i]) !== qIndex(keys[i - 1]) + 1) continue; // gap in the data
    const prev = lastCloseByQ.get(keys[i - 1])!;
    const cur = lastCloseByQ.get(keys[i])!;
    out.push({
      year: Number(keys[i].slice(0, 4)),
      quarter: Number(keys[i].slice(5)),
      pct: ((cur - prev) / prev) * 100,
    });
  }
  return out;
}

/**
 * Quadratic quantile regression in log-log space: fits ln(price) =
 * a + b·z + c·z² (z = standardized ln(days since genesis)) by minimizing
 * pinball loss with Adam on the subgradient. Initialized from the OLS fit
 * shifted to the residual quantile, so a few thousand steps converge.
 */
export function quantileFan(
  daysSinceGenesis: number[],
  closes: number[],
  taus: number[],
  iters = 4000,
): { taus: number[]; predict: (t: number, tauIdx: number) => number } {
  const xs = daysSinceGenesis.map((t) => Math.log(t));
  const ys = closes.map((c) => Math.log(c));
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const sx = Math.sqrt(xs.reduce((a, b) => a + (b - mx) ** 2, 0) / n);
  const zs = xs.map((x) => (x - mx) / sx);

  // OLS quadratic via normal equations for initialization
  const X = zs.map((z) => [1, z, z * z]);
  const XtX = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const Xty = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    for (let r = 0; r < 3; r++) {
      Xty[r] += X[i][r] * ys[i];
      for (let c = 0; c < 3; c++) XtX[r][c] += X[i][r] * X[i][c];
    }
  }
  const ols = solve3(XtX, Xty);
  const olsResiduals = ys.map((y, i) => y - (ols[0] + ols[1] * zs[i] + ols[2] * zs[i] ** 2));
  const sortedRes = [...olsResiduals].sort((a, b) => a - b);

  const fits: number[][] = taus.map((tau) => {
    const p = [...ols];
    p[0] += sortedRes[Math.min(n - 1, Math.floor(tau * n))];
    // Adam
    const m = [0, 0, 0];
    const v = [0, 0, 0];
    const lr = 0.02;
    for (let it = 1; it <= iters; it++) {
      const g = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        const r = ys[i] - (p[0] + p[1] * zs[i] + p[2] * zs[i] * zs[i]);
        const w = (r < 0 ? 1 : 0) - tau;
        g[0] += w;
        g[1] += w * zs[i];
        g[2] += w * zs[i] * zs[i];
      }
      for (let k = 0; k < 3; k++) {
        const gk = g[k] / n;
        m[k] = 0.9 * m[k] + 0.1 * gk;
        v[k] = 0.999 * v[k] + 0.001 * gk * gk;
        p[k] -= (lr * m[k]) / (Math.sqrt(v[k]) + 1e-9);
      }
    }
    return p;
  });

  return {
    taus,
    predict: (t: number, tauIdx: number) => {
      const z = (Math.log(t) - mx) / sx;
      // rearrangement: evaluate all quantiles at t and sort (prevents crossing)
      const vals = fits.map((p) => p[0] + p[1] * z + p[2] * z * z).sort((a, b) => a - b);
      return Math.exp(vals[tauIdx]);
    },
  };
}

function solve3(A: number[][], b: number[]): number[] {
  const m = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r;
    [m[col], m[piv]] = [m[piv], m[col]];
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const f = m[r][col] / m[col][col];
      for (let c = col; c < 4; c++) m[r][c] -= f * m[col][c];
    }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}

/** Interpolated quantile position (0..1) of a value within sorted fan levels. */
export function fanPosition(value: number, levels: number[], taus: number[]): number {
  const ln = Math.log(value);
  const lnLevels = levels.map(Math.log);
  if (ln <= lnLevels[0]) return taus[0];
  if (ln >= lnLevels[lnLevels.length - 1]) return taus[taus.length - 1];
  for (let i = 1; i < lnLevels.length; i++) {
    if (ln <= lnLevels[i]) {
      const f = (ln - lnLevels[i - 1]) / (lnLevels[i] - lnLevels[i - 1]);
      return taus[i - 1] + f * (taus[i] - taus[i - 1]);
    }
  }
  return taus[taus.length - 1];
}

/**
 * Legend labels for a set of event dates: the year alone where that is
 * unambiguous, `YYYY-MM` where two events share a year (TSLA has two 2021
 * peaks, VST two 2025 ones), and the full date in the rare case that a month
 * still collides. Two identically named lines in a chart legend are
 * indistinguishable, which is what this avoids.
 */
export function eventLabels(dates: string[]): string[] {
  const count = (keys: string[]) => {
    const m = new Map<string, number>();
    for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  };
  const years = dates.map((d) => d.slice(0, 4));
  const months = dates.map((d) => d.slice(0, 7));
  const byYear = count(years);
  const byMonth = count(months);
  return dates.map((d, i) => {
    if (byYear.get(years[i]) === 1) return years[i];
    if (byMonth.get(months[i]) === 1) return months[i];
    return d;
  });
}

/** ROI paths from a list of event dates, each capped at the next event (or capDays). */
export function eventRoi(
  rows: { date: string; close: number }[],
  eventDates: string[],
  capDays = 1460,
): { label: string; points: { day: number; pct: number }[] }[] {
  const out: { label: string; points: { day: number; pct: number }[] }[] = [];
  const sorted = [...eventDates].sort();
  const labels = eventLabels(sorted);
  for (let e = 0; e < sorted.length; e++) {
    const start = rows.findIndex((r) => r.date >= sorted[e]);
    if (start === -1) continue;
    const nextStart = e + 1 < sorted.length ? rows.findIndex((r) => r.date >= sorted[e + 1]) : rows.length;
    const end = Math.min(start + capDays, nextStart === -1 ? rows.length : nextStart, rows.length);
    const base = rows[start].close;
    const points = [];
    for (let i = start; i < end; i++) {
      points.push({ day: i - start, pct: Number(((rows[i].close / base - 1) * 100).toFixed(1)) });
    }
    out.push({ label: labels[e], points });
  }
  return out;
}

/** For each date, days until close first reaches multiple × close (null if never). */
export function daysToMultiple(
  closes: number[],
  multiple: number,
): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  for (let i = 0; i < closes.length; i++) {
    const target = closes[i] * multiple;
    for (let j = i + 1; j < closes.length; j++) {
      if (closes[j] >= target) {
        out[i] = j - i;
        break;
      }
    }
  }
  return out;
}

/** Supertrend (ATR period / multiplier); returns the stop line and trend direction. */
export function supertrend(
  rows: { high: number; low: number; close: number }[],
  period = 10,
  mult = 3,
): { value: number | null; up: boolean }[] {
  const n = rows.length;
  const atr: number[] = new Array(n).fill(0);
  let prevAtr = 0;
  for (let i = 1; i < n; i++) {
    const tr = Math.max(
      rows[i].high - rows[i].low,
      Math.abs(rows[i].high - rows[i - 1].close),
      Math.abs(rows[i].low - rows[i - 1].close),
    );
    prevAtr = i <= period ? (prevAtr * (i - 1) + tr) / i : (prevAtr * (period - 1) + tr) / period;
    atr[i] = prevAtr;
  }
  const out: { value: number | null; up: boolean }[] = [];
  let fu = Infinity;
  let fl = -Infinity;
  let up = true;
  for (let i = 0; i < n; i++) {
    if (i <= period) {
      out.push({ value: null, up });
      continue;
    }
    const hl2 = (rows[i].high + rows[i].low) / 2;
    const bu = hl2 + mult * atr[i];
    const bl = hl2 - mult * atr[i];
    fu = bu < fu || rows[i - 1].close > fu ? bu : fu;
    fl = bl > fl || rows[i - 1].close < fl ? bl : fl;
    if (rows[i].close > fu) up = true;
    else if (rows[i].close < fl) up = false;
    out.push({ value: up ? fl : fu, up });
  }
  return out;
}

/** Average daily % change for each day-of-month (1–31). */
export function averageDailyReturns(
  rows: { date: string; close: number }[],
): { day: number; avg: number }[] {
  const sums = new Array(32).fill(0);
  const counts = new Array(32).fill(0);
  for (let i = 1; i < rows.length; i++) {
    const day = Number(rows[i].date.slice(8, 10));
    sums[day] += (rows[i].close / rows[i - 1].close - 1) * 100;
    counts[day]++;
  }
  return Array.from({ length: 31 }, (_, i) => ({
    day: i + 1,
    avg: counts[i + 1] ? sums[i + 1] / counts[i + 1] : 0,
  }));
}

/** Month-over-month close returns from (date, close) rows. */
export function monthlyReturns(
  rows: { date: string; close: number }[],
): MonthlyReturn[] {
  const lastCloseByMonth = new Map<string, number>();
  for (const r of rows) lastCloseByMonth.set(r.date.slice(0, 7), r.close);
  const months = [...lastCloseByMonth.keys()].sort();
  const out: MonthlyReturn[] = [];
  const monthIndex = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7));
  for (let i = 1; i < months.length; i++) {
    // A gap in the data (gold has none between 1998-12 and 2000-08) has no
    // return for the month after it: it would be the whole gap's move.
    if (monthIndex(months[i]) !== monthIndex(months[i - 1]) + 1) continue;
    const prev = lastCloseByMonth.get(months[i - 1])!;
    const cur = lastCloseByMonth.get(months[i])!;
    out.push({
      year: Number(months[i].slice(0, 4)),
      month: Number(months[i].slice(5, 7)),
      pct: ((cur - prev) / prev) * 100,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Multi-asset helpers: period-scaled windows, calendar-day time axes, and
// fan parameters that can be cached and re-evaluated without refitting.
// ---------------------------------------------------------------------------

export interface Windows {
  d50: number;
  d200: number;
  w20: number;
  w21ema: number;
  w50: number;
  w200: number;
  y1: number;
  risk: { window: number; warmup: number };
  pi111: number;
  pi350: number;
  volAnnualize: number;
}

/**
 * Lookback windows in rows for a series with `ppy` rows per year. Weekly
 * windows use rows-per-week = round(7·ppy/365): 7 for daily crypto (20W =
 * 140, 21W = 147, 50W = 350, 200W = 1400 — today's BTC constants) and 5 for
 * exchange-traded assets (100 / 105 / 250 / 1000 trading days).
 */
export function W(ppy: number): Windows {
  const perWeek = Math.round((7 * ppy) / 365);
  return {
    d50: 50,
    d200: 200,
    w20: 20 * perWeek,
    w21ema: 21 * perWeek,
    w50: 50 * perWeek,
    w200: 200 * perWeek,
    y1: ppy,
    risk: { window: 4 * ppy, warmup: ppy },
    pi111: 111,
    pi350: 350,
    volAnnualize: Math.sqrt(ppy),
  };
}

const DAY_MS = 86_400_000;

/** Whole days from the Unix epoch for a YYYY-MM-DD date. */
export function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

/** Calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

/** Round to at most `sig` significant digits (null passes through). */
export function roundSig(v: number | null | undefined, sig = 6): number | null {
  if (v === null || v === undefined || !Number.isFinite(v)) return null;
  if (v === 0) return 0;
  return Number(v.toPrecision(sig));
}

/**
 * Calendar-day version of `daysSinceMove`: for each row, calendar days since
 * the last single-row move of at least `pct` percent in the given direction
 * (0 on event rows; counted from the first row before any event). Identical
 * to the row-count version on gap-free daily series.
 */
export function daysSinceMoveByDate(
  dates: string[],
  closes: number[],
  pct: number,
  direction: "decline" | "gain",
): number[] {
  const out: number[] = new Array(closes.length).fill(0);
  let last = 0;
  for (let i = 1; i < closes.length; i++) {
    const change = (closes[i] / closes[i - 1] - 1) * 100;
    const hit = direction === "decline" ? change <= -pct : change >= pct;
    if (hit) last = i;
    out[i] = daysBetween(dates[last], dates[i]);
  }
  return out;
}

/** Calendar-day version of `daysToMultiple`. */
export function daysToMultipleByDate(
  dates: string[],
  closes: number[],
  multiple: number,
): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  // highest close after each row: skips the scan when the target is never reached
  const maxAfter: number[] = new Array(closes.length).fill(-Infinity);
  for (let i = closes.length - 2; i >= 0; i--) maxAfter[i] = Math.max(maxAfter[i + 1], closes[i + 1]);
  for (let i = 0; i < closes.length; i++) {
    const target = closes[i] * multiple;
    if (maxAfter[i] < target) continue;
    for (let j = i + 1; j < closes.length; j++) {
      if (closes[j] >= target) {
        out[i] = daysBetween(dates[i], dates[j]);
        break;
      }
    }
  }
  return out;
}

export interface EventRoiPath {
  label: string;
  points: { day: number; pct: number }[];
}

/**
 * Calendar-day version of `eventRoi`: `day` is calendar days since the event
 * and `capDays` is a calendar-day cap. Each path also stops at the next event.
 */
export function eventRoiByDate(
  rows: { date: string; close: number }[],
  eventDates: string[],
  capDays = 1460,
): EventRoiPath[] {
  const out: EventRoiPath[] = [];
  const sorted = [...eventDates].sort();
  const labels = eventLabels(sorted);
  for (let e = 0; e < sorted.length; e++) {
    const start = rows.findIndex((r) => r.date >= sorted[e]);
    if (start === -1) continue;
    const nextStart = e + 1 < sorted.length ? rows.findIndex((r) => r.date >= sorted[e + 1]) : -1;
    const end = nextStart === -1 ? rows.length : nextStart;
    const base = rows[start].close;
    const points: { day: number; pct: number }[] = [];
    for (let i = start; i < end; i++) {
      const day = daysBetween(rows[start].date, rows[i].date);
      if (day >= capDays) break;
      points.push({ day, pct: Number(((rows[i].close / base - 1) * 100).toFixed(1)) });
    }
    out.push({ label: labels[e], points });
  }
  return out;
}

/** Fitted quantile-fan parameters: enough to evaluate the fan at any t. */
export interface FanParams {
  taus: number[];
  /** Standardisation of ln(t): z = (ln t − mx) / sx. */
  norm: { mx: number; sx: number };
  /** One [a, b, c] per tau: ln(price) = a + b·z + c·z². */
  coeffs: number[][];
}

/** Evaluate a fan from stored parameters (rearranged so quantiles never cross). */
export function fanPredictor(params: FanParams): (t: number, tauIdx: number) => number {
  const { mx, sx } = params.norm;
  return (t, tauIdx) => {
    const z = (Math.log(t) - mx) / sx;
    const vals = params.coeffs.map((p) => p[0] + p[1] * z + p[2] * z * z).sort((a, b) => a - b);
    return Math.exp(vals[tauIdx]);
  };
}

/** Like `quantileFan` but also returns the fitted parameters for caching. */
export function quantileFanParams(
  daysSinceOrigin: number[],
  closes: number[],
  taus: number[],
  iters = 4000,
): FanParams {
  const xs = daysSinceOrigin.map((t) => Math.log(t));
  const ys = closes.map((c) => Math.log(c));
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const sx = Math.sqrt(xs.reduce((a, b) => a + (b - mx) ** 2, 0) / n);
  const zs = xs.map((x) => (x - mx) / sx);

  const X = zs.map((z) => [1, z, z * z]);
  const XtX = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const Xty = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    for (let r = 0; r < 3; r++) {
      Xty[r] += X[i][r] * ys[i];
      for (let c = 0; c < 3; c++) XtX[r][c] += X[i][r] * X[i][c];
    }
  }
  const ols = solve3(XtX, Xty);
  const olsResiduals = ys.map((y, i) => y - (ols[0] + ols[1] * zs[i] + ols[2] * zs[i] ** 2));
  const sortedRes = [...olsResiduals].sort((a, b) => a - b);

  const coeffs: number[][] = taus.map((tau) => {
    const p = [...ols];
    p[0] += sortedRes[Math.min(n - 1, Math.floor(tau * n))];
    const m = [0, 0, 0];
    const v = [0, 0, 0];
    const lr = 0.02;
    for (let it = 1; it <= iters; it++) {
      const g = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        const r = ys[i] - (p[0] + p[1] * zs[i] + p[2] * zs[i] * zs[i]);
        const w = (r < 0 ? 1 : 0) - tau;
        g[0] += w;
        g[1] += w * zs[i];
        g[2] += w * zs[i] * zs[i];
      }
      for (let k = 0; k < 3; k++) {
        const gk = g[k] / n;
        m[k] = 0.9 * m[k] + 0.1 * gk;
        v[k] = 0.999 * v[k] + 0.001 * gk * gk;
        p[k] -= (lr * m[k]) / (Math.sqrt(v[k]) + 1e-9);
      }
    }
    return p;
  });

  return { taus, norm: { mx, sx }, coeffs };
}
