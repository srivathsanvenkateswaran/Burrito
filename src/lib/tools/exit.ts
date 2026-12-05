/**
 * Exit-strategy simulator: start the window holding `units` (bought at
 * `avgCost`), and sell a slice each time the risk metric first reaches a
 * ladder level. Compared against simply holding.
 *
 * Conventions:
 * - sales fill at that row's daily close (UTC dates), minus an optional fee;
 * - each level fires once, the first row its threshold is reached (risk ≥
 *   level). Several levels reached on the same row all fire, lowest first;
 * - `basis: "initial"` sells `sellPct` of the starting holding per level,
 *   `"remaining"` sells `sellPct` of whatever is left;
 * - with `rearmBelow` set, every level re-arms once risk falls back under
 *   that value, so a multi-cycle window can sell into each top;
 * - proceeds sit in cash (no interest) until the window ends.
 */
import { windowIndices } from "./series";
import type { CurvePoint } from "./dca";

export interface LadderStep {
  /** Sell when risk ≥ this level. */
  risk: number;
  /** Percent, 0–100. */
  sellPct: number;
}

/**
 * Evenly spaced ladder: start, start + step, … up to and including `max`.
 * The risk series reaches exactly 1 on its highest day, so a 1.0 level can
 * fire; it will fire only on the series' own extreme.
 */
export function buildLadder(start: number, step: number, sellPct: number, max = 1): LadderStep[] {
  if (!(step > 0)) return [{ risk: start, sellPct }];
  const out: LadderStep[] = [];
  for (let k = 0; ; k++) {
    const level = Math.round((start + k * step) * 1e6) / 1e6;
    if (level > max + 1e-9) break;
    out.push({ risk: level, sellPct });
  }
  return out;
}

export interface ExitInput {
  dates: string[];
  close: number[];
  risk: (number | null)[];
  from: string;
  to: string;
  units: number;
  avgCost: number;
  ladder: LadderStep[];
  basis: "initial" | "remaining";
  rearmBelow: number | null;
  feePct?: number;
}

export interface Sale {
  date: string;
  level: number;
  risk: number;
  price: number;
  units: number;
  /** Net of fee. */
  proceeds: number;
}

export interface ExitResult {
  sales: Sale[];
  unitsSold: number;
  unitsLeft: number;
  /** Net cash raised. */
  proceeds: number;
  /** Gross proceeds / units sold; null if nothing sold. */
  avgSellPrice: number | null;
  /** proceeds − unitsSold × avgCost. */
  realizedPnl: number;
  /** Market value of the units left at the window's last close. */
  leftValue: number;
  /** proceeds + leftValue. */
  total: number;
  /** units × last close. */
  holdValue: number;
  costBasis: number;
  endPrice: number;
  strategyCurve: CurvePoint[];
  holdCurve: CurvePoint[];
}

export function simulateExit(input: ExitInput): ExitResult | null {
  const { dates, close, risk, from, to, units, avgCost, basis, rearmBelow, feePct = 0 } = input;
  const win = windowIndices(dates, from, to);
  if (!win || !(units > 0)) return null;
  const ladder = [...input.ladder]
    .filter((s) => Number.isFinite(s.risk) && s.sellPct > 0)
    .sort((a, b) => a.risk - b.risk);
  const fired = ladder.map(() => false);

  let left = units;
  let cash = 0;
  let gross = 0;
  const sales: Sale[] = [];
  const strategyCurve: CurvePoint[] = [];
  const holdCurve: CurvePoint[] = [];

  for (let i = win[0]; i <= win[1]; i++) {
    const r = risk[i];
    const p = close[i];
    if (r !== null) {
      if (rearmBelow !== null && r < rearmBelow) fired.fill(false);
      for (let k = 0; k < ladder.length; k++) {
        if (fired[k] || r < ladder[k].risk) continue;
        fired[k] = true;
        const want = (basis === "initial" ? units : left) * (ladder[k].sellPct / 100);
        const qty = Math.min(want, left);
        if (qty <= 0) continue;
        const net = qty * p * (1 - feePct / 100);
        left -= qty;
        cash += net;
        gross += qty * p;
        sales.push({ date: dates[i], level: ladder[k].risk, risk: r, price: p, units: qty, proceeds: net });
      }
    }
    strategyCurve.push({ date: dates[i], value: cash + left * p });
    holdCurve.push({ date: dates[i], value: units * p });
  }

  const endPrice = close[win[1]];
  const unitsSold = units - left;
  return {
    sales,
    unitsSold,
    unitsLeft: left,
    proceeds: cash,
    avgSellPrice: unitsSold > 0 ? gross / unitsSold : null,
    realizedPnl: cash - unitsSold * avgCost,
    leftValue: left * endPrice,
    total: cash + left * endPrice,
    holdValue: units * endPrice,
    costBasis: units * avgCost,
    endPrice,
    strategyCurve,
    holdCurve,
  };
}
