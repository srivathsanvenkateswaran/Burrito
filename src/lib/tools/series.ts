/**
 * The compact per-asset series the interactive tools run on.
 *
 * `scripts/build-chart-data.ts` writes one `public/chart-data/<id>/_tools.json`
 * per full-suite asset with `encodeToolSeries`; the tools fetch it in the
 * browser and expand it with `decodeToolSeries`. Dates are stored as a start
 * date plus day gaps (mostly 1 for crypto, 1 or 3 for equities), which keeps
 * Bitcoin's 16 years under 100 KB.
 *
 * Pure: no Node built-ins, safe to import from client components.
 */

const DAY_MS = 86_400_000;

/** Whole days since the Unix epoch for a YYYY-MM-DD date (UTC). */
export function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

/** Inverse of `dayNumber`. */
export function dateFromDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

export interface ToolSeriesMeta {
  id: string;
  symbol: string;
  name: string;
  quote: string;
  /** Rows per year: 365 for crypto, 252 for exchange-traded assets. */
  ppy: number;
}

/** On-disk shape of `_tools.json`. */
export interface ToolSeriesFile extends ToolSeriesMeta {
  v: 1;
  start: string;
  /** Day gap from the previous row; length = rows − 1. */
  gaps: number[];
  close: number[];
  /** 0–1 risk metric, null before the model has enough history. */
  risk: (number | null)[];
}

/** Expanded, row-aligned series. */
export interface ToolSeries extends ToolSeriesMeta {
  dates: string[];
  /** `dayNumber(dates[i])`, kept alongside for fast horizon lookups. */
  days: number[];
  close: number[];
  risk: (number | null)[];
}

export interface ToolRow {
  date: string;
  close: number;
  risk: number | null;
}

export function encodeToolSeries(meta: ToolSeriesMeta, rows: ToolRow[]): ToolSeriesFile {
  if (rows.length === 0) throw new Error(`no rows to encode for ${meta.id}`);
  const gaps: number[] = [];
  for (let i = 1; i < rows.length; i++) {
    const gap = dayNumber(rows[i].date) - dayNumber(rows[i - 1].date);
    if (gap <= 0) throw new Error(`${meta.id}: dates not strictly increasing at ${rows[i].date}`);
    gaps.push(gap);
  }
  return {
    v: 1,
    ...meta,
    start: rows[0].date,
    gaps,
    close: rows.map((r) => r.close),
    risk: rows.map((r) => (r.risk === null ? null : Math.round(r.risk * 1000) / 1000)),
  };
}

export function decodeToolSeries(file: ToolSeriesFile): ToolSeries {
  const n = file.close.length;
  if (file.gaps.length !== n - 1 || file.risk.length !== n) {
    throw new Error(`${file.id}: malformed tools series`);
  }
  const days = new Array<number>(n);
  days[0] = dayNumber(file.start);
  for (let i = 1; i < n; i++) days[i] = days[i - 1] + file.gaps[i - 1];
  return {
    id: file.id,
    symbol: file.symbol,
    name: file.name,
    quote: file.quote,
    ppy: file.ppy,
    dates: days.map(dateFromDay),
    days,
    close: file.close,
    risk: file.risk,
  };
}

/** First row index with date ≥ `date`, or `dates.length` if none. */
export function lowerIndex(dates: string[], date: string): number {
  let lo = 0;
  let hi = dates.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (dates[mid] < date) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Last row index with date ≤ `date`, or −1 if none. */
export function upperIndex(dates: string[], date: string): number {
  return lowerIndex(dates, `${date}￿`) - 1;
}

/** Inclusive [start, end] row indices for a date window; null when the window holds no rows. */
export function windowIndices(dates: string[], from: string, to: string): [number, number] | null {
  const start = lowerIndex(dates, from);
  const end = upperIndex(dates, to);
  return start <= end && start < dates.length ? [start, end] : null;
}

/** Rows per week for a series with `ppy` rows per year (7 crypto, 5 trading days) — same rule as scripts/lib/metrics.ts `W`. */
export function rowsPerWeek(ppy: number): number {
  return Math.round((7 * ppy) / 365);
}
