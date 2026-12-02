/**
 * Spot gold and silver from the physically backed ETFs.
 *
 * Yahoo's continuous futures (GC=F, SI=F) are not spot: gold trades ~0.3–1%
 * over spot in contango, which moved the 2022 low from late September (spot)
 * to 3 November and the 2008 low out of October, and SI=F follows whichever
 * contract expires next even when it barely trades (158 sessions under 300
 * contracts in 2026, 20 flat O=H=L=C bars; on 2026-11-25 it printed 40.05
 * when spot traded down to 38.20). No free daily spot (XAU/USD, XAG/USD)
 * feed exists: Yahoo has no XAUUSD=X, LBMA and stooq block scripted access,
 * FRED dropped the LBMA fixes in 2022.
 *
 * GLD and SLV hold allocated metal and nothing else, and their only cost is
 * a fixed sponsor fee paid by selling metal, so each share's metal content
 * decays at exactly that rate from its launch value:
 *   oz/share(t) = launch oz × (1 − fee)^(years since launch)
 * and spot ≈ share price ÷ oz/share. Checked against TradingView spot on
 * 2026 dates: gold within 0.04–0.2%, silver within 0.05% (including the
 * 11-25 wick to 38.20). The intraday range is the ETF's (US session).
 */
import type { DailyRow } from "./marketData";

export interface EtfOunces {
  /** Troy ounces per share at launch, in Yahoo's split-adjusted terms. */
  ozPerShare: number;
  /** First trading day. */
  inception: string;
  /** Annual sponsor fee as a fraction (0.004 = 0.40%). */
  feePerYear: number;
}

const YEAR_MS = 365.25 * 86_400_000;

export function ouncesPerShare(spec: EtfOunces, date: string): number {
  const years = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${spec.inception}T00:00:00Z`)) / YEAR_MS;
  return spec.ozPerShare * Math.pow(1 - spec.feePerYear, Math.max(0, years));
}

const sig7 = (v: number) => Number(v.toPrecision(7));

/**
 * ETF bars → USD per troy ounce. `volumeUsd` stays the ETF's dollar volume
 * and `volume` its share count; `adjClose` is the converted close (neither
 * fund pays distributions).
 */
export function etfToSpot(rows: DailyRow[], spec: EtfOunces): DailyRow[] {
  return rows.map((r) => {
    const k = 1 / ouncesPerShare(spec, r.date);
    const close = sig7(r.close * k);
    return {
      ...r,
      open: sig7(r.open * k),
      high: sig7(r.high * k),
      low: sig7(r.low * k),
      close,
      adjClose: close,
    };
  });
}
