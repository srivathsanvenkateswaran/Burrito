/**
 * MVRV Z-score: (market cap − realized cap) ÷ σ(market cap), with σ the
 * population standard deviation of every market cap from the first row up to
 * and including the current one (an expanding window, so no value looks
 * ahead). The denominator is the spread of market cap itself, not of the
 * mcap − rcap gap: that is the standard definition, and the one that
 * reproduces the published readings (0.565 on 2026-11-12, 0.274 on 11-19).
 */
export interface MvrvZAccumulator {
  sum: number;
  sumSq: number;
  n: number;
}

/** Adds one day's market cap to `acc` and returns that day's Z (null while σ is 0). */
export function mvrvZStep(acc: MvrvZAccumulator, mcap: number, rcap: number): number | null {
  acc.sum += mcap;
  acc.sumSq += mcap * mcap;
  acc.n++;
  const mean = acc.sum / acc.n;
  const std = Math.sqrt(Math.max(acc.sumSq / acc.n - mean * mean, 0));
  return std > 0 ? (mcap - rcap) / std : null;
}

/** MVRV-Z for a whole series of (market cap, realized cap) pairs; nulls are skipped. */
export function mvrvZSeries(rows: { mcap: number | null; rcap: number | null }[]): (number | null)[] {
  const acc: MvrvZAccumulator = { sum: 0, sumSq: 0, n: 0 };
  return rows.map((r) => (r.mcap !== null && r.rcap !== null ? mvrvZStep(acc, r.mcap, r.rcap) : null));
}
