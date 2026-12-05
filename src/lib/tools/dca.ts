/**
 * Dollar-cost-averaging simulator: lump sum vs plain DCA vs risk-weighted
 * dynamic DCA over one asset's daily closes.
 *
 * Conventions (shown on the tool page as assumptions):
 * - every purchase fills at that row's daily close (UTC dates);
 * - an optional percentage fee is taken from each purchase;
 * - the lump sum invests the same total plain DCA ends up investing, all on
 *   the first scheduled buy date;
 * - dynamic DCA invests `amount × multiplier(risk)` on each scheduled date,
 *   with the multiplier read from editable risk bands. A date whose risk is
 *   missing or falls outside every band buys the plain amount (×1).
 */
import { dateFromDay, dayNumber, windowIndices } from "./series";
import { maxDrawdownWithFlows } from "./stats";

export type Frequency = "daily" | "weekly" | "monthly";

/** `from` inclusive, `to` exclusive — except a band whose `to` is ≥ 1, which includes 1. */
export interface RiskBand {
  from: number;
  to: number;
  multiplier: number;
}

export const DEFAULT_BANDS: RiskBand[] = [
  { from: 0, to: 0.2, multiplier: 3 },
  { from: 0.2, to: 0.4, multiplier: 2 },
  { from: 0.4, to: 0.5, multiplier: 1.5 },
  { from: 0.5, to: 0.6, multiplier: 1 },
  { from: 0.6, to: 0.7, multiplier: 0.5 },
  { from: 0.7, to: 1, multiplier: 0 },
];

export function riskMultiplier(risk: number | null, bands: RiskBand[]): number {
  if (risk === null || !Number.isFinite(risk)) return 1;
  for (const b of bands) {
    if (risk >= b.from && (risk < b.to || (b.to >= 1 && risk <= b.to))) return Math.max(0, b.multiplier);
  }
  return 1;
}

function daysInMonth(year: number, month0: number): number {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
}

/**
 * Calendar dates of the scheduled buys from `from` to `to` inclusive:
 * every day, every 7 days, or the same day of each month (clamped to the
 * month's last day, so a 31st start buys on 30 April and 28/29 February).
 */
export function scheduleDates(from: string, to: string, freq: Frequency): string[] {
  const out: string[] = [];
  const end = dayNumber(to);
  if (freq === "monthly") {
    const [y, m, d] = from.split("-").map(Number);
    for (let k = 0; ; k++) {
      const year = y + Math.floor((m - 1 + k) / 12);
      const month0 = (m - 1 + k) % 12;
      const day = Math.min(d, daysInMonth(year, month0));
      const date = `${year}-${String(month0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (dayNumber(date) > end) break;
      out.push(date);
    }
    return out;
  }
  const step = freq === "weekly" ? 7 : 1;
  for (let day = dayNumber(from); day <= end; day += step) out.push(dateFromDay(day));
  return out;
}

/**
 * Row indices that execute a schedule: each scheduled date fills on the first
 * row on or after it (a weekend date fills on Monday for equities), within
 * [from, to]. Two scheduled dates landing on the same row (a long data gap)
 * fill once.
 */
export function buyIndices(dates: string[], from: string, to: string, freq: Frequency): number[] {
  const win = windowIndices(dates, from, to);
  if (!win) return [];
  const [, end] = win;
  const out: number[] = [];
  let i = win[0];
  for (const s of scheduleDates(from, to, freq)) {
    while (i <= end && dates[i] < s) i++;
    if (i > end) break;
    if (out.at(-1) !== i) out.push(i);
  }
  return out;
}

export interface CurvePoint {
  date: string;
  value: number;
}

export interface StrategyResult {
  invested: number;
  units: number;
  value: number;
  /** value / invested − 1; null when nothing was invested. */
  roi: number | null;
  /** invested / units (fees included); null when nothing was bought. */
  avgCost: number | null;
  /** Deposit-adjusted max drawdown, ≤ 0 (see `maxDrawdownWithFlows`). */
  maxDrawdown: number;
  buys: number;
  /** Portfolio value at each row from the first scheduled buy to the window end. */
  curve: CurvePoint[];
  /** Cumulative cash invested at each row of `curve`. */
  investedCurve: CurvePoint[];
}

/**
 * Runs a set of contributions (row index → cash) over rows [start, end].
 * Each contribution buys `cash × (1 − fee) / close` units at that row.
 */
export function runContributions(
  dates: string[],
  close: number[],
  contributions: Map<number, number>,
  start: number,
  end: number,
  feePct = 0,
): StrategyResult {
  let units = 0;
  let invested = 0;
  let buys = 0;
  const curve: CurvePoint[] = [];
  const investedCurve: CurvePoint[] = [];
  const values: number[] = [];
  const flows: number[] = [];
  for (let i = start; i <= end; i++) {
    const cash = contributions.get(i) ?? 0;
    if (cash > 0) {
      units += (cash * (1 - feePct / 100)) / close[i];
      invested += cash;
      buys++;
    }
    const value = units * close[i];
    values.push(value);
    flows.push(cash);
    curve.push({ date: dates[i], value });
    investedCurve.push({ date: dates[i], value: invested });
  }
  const value = units * close[end];
  return {
    invested,
    units,
    value,
    roi: invested > 0 ? value / invested - 1 : null,
    avgCost: units > 0 ? invested / units : null,
    maxDrawdown: maxDrawdownWithFlows(values, flows),
    buys,
    curve,
    investedCurve,
  };
}

export interface DcaInput {
  dates: string[];
  close: number[];
  risk: (number | null)[];
  from: string;
  to: string;
  /** Cash per scheduled buy (the ×1 amount). */
  amount: number;
  freq: Frequency;
  bands: RiskBand[];
  feePct?: number;
}

export interface DcaResult {
  lump: StrategyResult;
  plain: StrategyResult;
  dynamic: StrategyResult;
  /** Scheduled buy rows. */
  schedule: number[];
  /** Multiplier applied on each scheduled row (dynamic DCA). */
  multipliers: number[];
}

export function simulateDca(input: DcaInput): DcaResult | null {
  const { dates, close, risk, from, to, amount, freq, bands, feePct = 0 } = input;
  const schedule = buyIndices(dates, from, to, freq);
  const win = windowIndices(dates, from, to);
  if (schedule.length === 0 || !win) return null;
  const start = schedule[0];
  const end = win[1];

  const plainC = new Map<number, number>();
  const dynC = new Map<number, number>();
  const multipliers: number[] = [];
  for (const i of schedule) {
    plainC.set(i, amount);
    const m = riskMultiplier(risk[i], bands);
    multipliers.push(m);
    dynC.set(i, amount * m);
  }
  const lumpC = new Map([[start, amount * schedule.length]]);

  return {
    lump: runContributions(dates, close, lumpC, start, end, feePct),
    plain: runContributions(dates, close, plainC, start, end, feePct),
    dynamic: runContributions(dates, close, dynC, start, end, feePct),
    schedule,
    multipliers,
  };
}
