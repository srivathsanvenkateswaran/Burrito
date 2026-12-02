import type { MetricRow } from "../components/PriceChart";

/**
 * The price chart's payload: only the fields PriceChart draws. The metrics
 * rows also carry risk, Mayer, RSI and 1y ROI, which the chart never reads;
 * dropping them cuts SPX's daily-since-1927 payload from ~5.1 MB to ~3.9 MB
 * (~0.8 MB gzipped) without thinning any dates. Thinning was tried and
 * rejected: lightweight-charts spaces bars by index, not by time, so weekly
 * rows before a cutoff squeeze those decades into a fraction of the axis.
 */
export function priceChartRows(rows: MetricRow[]): MetricRow[] {
  return rows.map((r) => ({
    date: r.date,
    close: r.close,
    fair: r.fair,
    bandLow: r.bandLow,
    bandHigh: r.bandHigh,
    sma20w: r.sma20w,
    ema21w: r.ema21w,
    sma50w: r.sma50w,
    sma200w: r.sma200w,
  }));
}
