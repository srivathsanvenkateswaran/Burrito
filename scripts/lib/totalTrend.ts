/**
 * Long-run trendline for the total crypto market cap: ordinary least squares of
 * ln(market cap) on ln(days since Bitcoin's genesis block, 2009-01-03), fitted
 * to every point with equal weight. This is the same form as Bitcoin's
 * all-data fair-value regression, and counting time from genesis (not from the
 * first row of the series) is what gives the curve its diminishing slope.
 *
 * Risk is where today's log distance from the line sits between the lowest and
 * highest distances on record: 0 = the furthest below trend the market has
 * ever been, 1 = the furthest above.
 */

export const GENESIS = "2009-01-03";

const DAY = 86_400_000;

export function daysSinceGenesis(date: string): number {
  return (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${GENESIS}T00:00:00Z`)) / DAY;
}

export interface TrendFit {
  /** ln(value) = a + b · ln(days since genesis) */
  a: number;
  b: number;
  /** Smallest / largest residual ln(value ÷ trend) in the fitted data. */
  residMin: number;
  residMax: number;
  /** 15th / 85th percentile of the residuals (band lines). */
  q15: number;
  q85: number;
  n: number;
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function fitLogLogTrend(points: { date: string; value: number }[]): TrendFit {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of points) {
    const t = daysSinceGenesis(p.date);
    if (t <= 0 || !(p.value > 0)) continue;
    xs.push(Math.log(t));
    ys.push(Math.log(p.value));
  }
  const n = xs.length;
  if (n < 2) throw new Error("fitLogLogTrend: need at least two positive points");
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const b = sxy / sxx;
  const a = my - b * mx;
  const resid = xs.map((x, i) => ys[i] - (a + b * x)).sort((p, q) => p - q);
  return { a, b, residMin: resid[0], residMax: resid[n - 1], q15: quantile(resid, 0.15), q85: quantile(resid, 0.85), n };
}

/** Trend value on `date`. */
export function trendAt(fit: TrendFit, date: string): number {
  return Math.exp(fit.a + fit.b * Math.log(daysSinceGenesis(date)));
}

/** 0–1 position of ln(value ÷ trend) between the record low and record high residual. */
export function trendRisk(fit: TrendFit, date: string, value: number): number | null {
  if (!(value > 0)) return null;
  const r = Math.log(value / trendAt(fit, date));
  return Math.min(1, Math.max(0, (r - fit.residMin) / (fit.residMax - fit.residMin)));
}

/** Bitcoin's market cap stands in for the total before the aggregate starts (2014), from here on. */
export const TREND_FIT_FROM = "2011-01-01";

/**
 * The total-mcap trendline fit. Before the aggregate starts, Bitcoin's own
 * market cap ($) stands in for the total (it was over 90% of the market), so
 * the fit sees the 2011 and 2013 cycles too. Totals are in $B.
 *
 * `asOf` fits only the data up to that day. Risk is scaled between the lowest
 * and highest distance from trend on record, so a new record moves every past
 * reading: a value read off a chart on some day is reproduced with that day's
 * fit, not today's.
 */
export function fitTotalTrend(
  btcMcap: { date: string; mcap: number }[],
  totals: { date: string; total: number }[],
  asOf?: string,
): { fit: TrendFit; proxy: { date: string; value: number }[] } {
  const first = totals[0]?.date;
  if (!first) throw new Error("fitTotalTrend: no totals");
  const proxy = btcMcap
    .filter((r) => r.date >= TREND_FIT_FROM && r.date < first && r.mcap > 0)
    .map((r) => ({ date: r.date, value: r.mcap / 1e9 }));
  const points = [...proxy, ...totals.map((r) => ({ date: r.date, value: r.total }))];
  return { fit: fitLogLogTrend(asOf ? points.filter((p) => p.date <= asOf) : points), proxy };
}
