/**
 * Full-history BTC backfill: `npm run data:backfill`.
 *
 * Close: Coin Metrics `PriceUSD` (USD reference rate) from 2010-08-18. Wicks:
 * Binance BTC/USDT candles from 2017-08-17 and Yahoo BTC-USD candles from
 * 2014-09-17 to 2017-08-16, each rescaled to the reference close's level
 * (see lib/referenceSeries.ts). Earlier days are close-only. Only fully
 * closed UTC days are stored.
 */
import { fetchYahooDaily } from "./lib/equityData";
import {
  BINANCE_BTC_LISTING,
  BTC_HISTORY_START,
  fetchBinanceDaily,
  fetchCoinMetricsPrice,
  lastClosedUtcDate,
  mergeRows,
  writeSeries,
  type DailyRow,
} from "./lib/marketData";
import { composeReferenceSeries } from "./lib/referenceSeries";

async function main() {
  console.log("Backfilling BTC/USD daily history…");
  const reference = await fetchCoinMetricsPrice("btc", BTC_HISTORY_START);
  const refDates = [...reference.keys()].sort();
  console.log(`  Coin Metrics PriceUSD: ${reference.size} days (${refDates[0]} → ${refDates.at(-1)})`);

  const binance = await fetchBinanceDaily("BTCUSDT", BINANCE_BTC_LISTING);
  console.log(`  Binance: ${binance.length} candles (${binance[0].date} → ${binance.at(-1)!.date})`);

  // Pre-Binance wicks. Volume stays 0 before 2017 so the volume charts don't
  // jump from an aggregated volume to a single exchange's at the seam.
  let early: DailyRow[] = [];
  try {
    early = (await fetchYahooDaily("BTC-USD"))
      .filter((r) => r.date < BINANCE_BTC_LISTING)
      .map(({ date, open, high, low, close }) => ({ date, open, high, low, close, volumeUsd: 0 }));
    console.log(`  Yahoo BTC-USD: ${early.length} candles (${early[0]?.date} → ${early.at(-1)?.date})`);
  } catch (err) {
    console.warn(`  Yahoo BTC-USD unavailable (${err}); 2014–2017 stays close-only.`);
  }

  const cutoff = lastClosedUtcDate();
  const rows = composeReferenceSeries(reference, mergeRows(early, binance), BTC_HISTORY_START).filter(
    (r) => r.date <= cutoff,
  );
  await writeSeries(
    {
      asset: "BTC",
      quote: "USD",
      updatedAt: new Date().toISOString(),
      rows,
    },
    "btc",
    (r) => (r.date < BINANCE_BTC_LISTING ? "coinmetrics" : "coinmetrics+binance"),
  );
  console.log(`Wrote ${rows.length} rows through ${rows.at(-1)!.date} to raw/btc/daily`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
