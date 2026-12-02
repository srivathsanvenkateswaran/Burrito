/**
 * Daily append job — run by GitHub Actions cron (or manually).
 * Fetches the candles missing since the stored series ends, preferring
 * Binance (vision mirror, then api.binance.com) with blockchain.info as a
 * close-only fallback. Days previously filled from blockchain.info are
 * refetched from Binance whenever it answers, so OHLCV self-heals after an
 * outage.
 */
import {
  BINANCE_BTC_LISTING,
  fetchBinanceDaily,
  firstCloseOnlyDate,
  fetchBlockchainInfoDaily,
  lastClosedUtcDate,
  mergeRows,
  readSeries,
  writeSeries,
  type DailyRow,
} from "./lib/marketData";

async function main() {
  const existing = readSeries("BTC");
  if (!existing) throw new Error("No stored series — run `npm run data:backfill` first.");

  const lastStored = existing.rows.at(-1)!.date;
  const cutoff = lastClosedUtcDate();
  const closeOnlyFrom = firstCloseOnlyDate(existing.rows, BINANCE_BTC_LISTING);
  if (lastStored >= cutoff && !closeOnlyFrom) {
    console.log(`BTC already current through ${lastStored}; nothing to do.`);
    return;
  }

  const fetchFrom = closeOnlyFrom && closeOnlyFrom < lastStored ? closeOnlyFrom : lastStored;
  if (closeOnlyFrom) console.log(`BTC has close-only fallback rows from ${closeOnlyFrom}; refetching them.`);
  console.log(`BTC stored through ${lastStored}; fetching from ${fetchFrom} through ${cutoff}…`);

  let fresh: DailyRow[];
  try {
    fresh = await fetchBinanceDaily("BTCUSDT", fetchFrom);
  } catch (err) {
    console.warn(`Binance unavailable (${err}); using blockchain.info.`);
    const all = await fetchBlockchainInfoDaily();
    fresh = all.filter((r) => r.date > lastStored);
  }

  const rows = mergeRows(existing.rows, fresh).filter((r) => r.date <= cutoff);
  writeSeries({ ...existing, updatedAt: new Date().toISOString(), rows });
  console.log(`Appended ${rows.length - existing.rows.length} row(s); now through ${rows.at(-1)!.date}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
