/**
 * Per-cycle drawdown statistics from a close series and the cycle peaks and
 * bottoms detected in scripts/lib/computeAsset.ts (distributions.json
 * `cyclePeaks` / `cycleBottoms`). Pure.
 */

const DAY_MS = 86_400_000;

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

export interface CycleDrawdown {
  peakDate: string;
  peakPrice: number;
  troughDate: string;
  troughPrice: number;
  /** Peak close to trough close, % (negative). */
  drawdownPct: number;
  /** Calendar days and weeks from peak to trough. */
  daysToTrough: number;
  weeksToTrough: number;
  /** First close above the peak close after the trough; null while still underwater. */
  recoveryDate: string | null;
  daysUnderwater: number | null;
  /** Drawdown minus the prior cycle's drawdown, in percentage points (positive = shallower). */
  drawdownChangePts: number | null;
  /** Weeks to trough minus the prior cycle's. */
  weeksChange: number | null;
  /** True while price has not closed above the peak again: the trough is the lowest close so far. */
  inProgress: boolean;
  /** Latest close and its distance from the peak, for the cycle in progress. */
  lastDate: string;
  lastPrice: number;
  currentDrawdownPct: number;
  daysSincePeak: number;
}

/**
 * One row per peak. The trough is the lowest close within a week of the
 * detected bottom between the peak and the next peak, or the lowest close in
 * that span when no bottom was detected;
 * while price has not closed back above the peak, it is the lowest close so
 * far. The peak itself snaps to the highest close between a week before the
 * given date and the trough, so a canonical peak date that sits a little off
 * the cycle's top close (on either side) still measures from the top. With
 * `measure = "intraday"` the same search runs on daily highs (peak, recovery)
 * and lows (trough), so peakPrice/troughPrice are the high and the low. Durations are calendar days;
 * weeks are days / 7 rounded to one decimal.
 */
export function cycleDrawdownStats(
  rows: { date: string; close: number; high?: number | null; low?: number | null }[],
  peaks: string[],
  bottoms: string[],
  measure: "close" | "intraday" = "close",
): CycleDrawdown[] {
  if (rows.length === 0) return [];
  // "intraday" measures from the highest high to the lowest low (rows without
  // a high/low fall back to the close), the high → low convention of charting
  // platforms; "close" uses daily closes throughout.
  const intraday = measure === "intraday";
  const hi = (i: number) => (intraday && rows[i].high != null ? Math.max(rows[i].high!, rows[i].close) : rows[i].close);
  const lo = (i: number) => (intraday && rows[i].low != null ? Math.min(rows[i].low!, rows[i].close) : rows[i].close);
  const sortedPeaks = [...peaks].sort();
  const sortedBottoms = [...bottoms].sort();
  const last = rows[rows.length - 1];
  const out: CycleDrawdown[] = [];
  const argmin = (from: number, to: number) => {
    let m = from;
    for (let i = from + 1; i < to; i++) if (lo(i) < lo(m)) m = i;
    return m;
  };
  const argmax = (from: number, to: number) => {
    let m = from;
    for (let i = from + 1; i <= to; i++) if (hi(i) > hi(m)) m = i;
    return m;
  };
  const recoveryAfter = (tIdx: number, peakLevel: number) => {
    for (let i = tIdx + 1; i < rows.length; i++) if (hi(i) > peakLevel) return i;
    return -1;
  };
  for (let k = 0; k < sortedPeaks.length; k++) {
    const startIdx = rows.findIndex((r) => r.date >= sortedPeaks[k]);
    if (startIdx === -1) continue;
    const nextPeak = sortedPeaks[k + 1];
    let windowEnd = nextPeak === undefined ? rows.length : rows.findIndex((r) => r.date >= nextPeak);
    if (windowEnd === -1) windowEnd = rows.length;
    const bottom = sortedBottoms.find(
      (b) => b > rows[startIdx].date && (nextPeak === undefined || b < nextPeak),
    );
    // the detected bottom, nudged to the lowest close within a week of it: the
    // canonical bottom dates can sit a day off a given close series' low
    let tIdx = -1;
    if (bottom) {
      const from = rows.findIndex((r) => r.date >= addDays(bottom, -7));
      let to = rows.findIndex((r) => r.date > addDays(bottom, 7));
      if (to === -1) to = rows.length;
      if (from !== -1 && from < to) tIdx = argmin(Math.max(from, startIdx), Math.min(to, windowEnd));
    }
    if (tIdx === -1 || tIdx >= windowEnd) tIdx = argmin(startIdx, windowEnd);
    // snap the peak to the highest close from a week before the given date
    // (never reaching back past the previous cycle's trough) up to the trough:
    // a canonical date can sit a day or two after the top close as well as before it
    let peakFrom = rows.findIndex((r) => r.date >= addDays(sortedPeaks[k], -7));
    if (peakFrom === -1 || peakFrom > startIdx) peakFrom = startIdx;
    const prevTrough = out.length > 0 ? rows.findIndex((r) => r.date === out[out.length - 1].troughDate) : -1;
    if (prevTrough !== -1) peakFrom = Math.min(startIdx, Math.max(peakFrom, prevTrough + 1));
    let pIdx = argmax(peakFrom, tIdx);
    let recIdx = recoveryAfter(tIdx, hi(pIdx));
    if (recIdx === -1) {
      // still underwater: the trough is the lowest close so far
      tIdx = argmin(startIdx, rows.length);
      pIdx = argmax(peakFrom, tIdx);
      recIdx = recoveryAfter(tIdx, hi(pIdx));
    }
    const peak = { date: rows[pIdx].date, close: hi(pIdx) };
    const trough = { date: rows[tIdx].date, close: lo(tIdx) };
    const drawdownPct = (trough.close / peak.close - 1) * 100;
    const daysToTrough = daysBetween(peak.date, trough.date);
    const weeksToTrough = Math.round((daysToTrough / 7) * 10) / 10;
    const prev = out[out.length - 1];
    out.push({
      peakDate: peak.date,
      peakPrice: peak.close,
      troughDate: trough.date,
      troughPrice: trough.close,
      drawdownPct,
      daysToTrough,
      weeksToTrough,
      recoveryDate: recIdx === -1 ? null : rows[recIdx].date,
      daysUnderwater: recIdx === -1 ? null : daysBetween(peak.date, rows[recIdx].date),
      drawdownChangePts: prev ? drawdownPct - prev.drawdownPct : null,
      weeksChange: prev ? Math.round((weeksToTrough - prev.weeksToTrough) * 10) / 10 : null,
      inProgress: recIdx === -1,
      lastDate: last.date,
      lastPrice: last.close,
      currentDrawdownPct: (last.close / peak.close - 1) * 100,
      daysSincePeak: daysBetween(peak.date, last.date),
    });
  }
  return out;
}
