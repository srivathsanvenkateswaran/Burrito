/**
 * Daily BTC update — run by GitHub Actions cron (or manually).
 *
 * Refetches the last REFRESH_DAYS days (or from the first close-only row
 * since the Binance listing, if older) and rebuilds them from Coin Metrics'
 * reference close plus Binance candles rescaled to it (lib/referenceSeries
 * .ts). The window heals two kinds of provisional row: the newest day, which
 * usually has no Coin Metrics close yet at 00:30 UTC and is stored as the raw
 * Binance candle, and close-only days written while Binance was unreachable.
 * If both sources fail, blockchain.info's daily average is the last resort
 * for days after the stored series ends.
 */
import {
  BINANCE_BTC_LISTING,
  fetchBinanceDaily,
  fetchBlockchainInfoDaily,
  fetchCoinMetricsPrice,
  firstCloseOnlyDate,
  lastClosedUtcDate,
  mergeRows,
  readSeries,
  writeSeries,
  type DailyRow,
} from "./lib/marketData";
import { composeReferenceSeries, LEVEL_HALF_WINDOW } from "./lib/referenceSeries";

const REFRESH_DAYS = 10;

function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

async function main() {
  const existing = await readSeries("btc");
  if (!existing) throw new Error("No stored series — run `npm run data:backfill` first.");

  const lastStored = existing.rows.at(-1)!.date;
  const cutoff = lastClosedUtcDate();
  const closeOnlyFrom = firstCloseOnlyDate(existing.rows, BINANCE_BTC_LISTING);
  const refreshFrom = shiftDate(lastStored, -REFRESH_DAYS);
  const fetchFrom = closeOnlyFrom && closeOnlyFrom < refreshFrom ? closeOnlyFrom : refreshFrom;
  if (closeOnlyFrom) console.log(`BTC has close-only rows from ${closeOnlyFrom}; refetching them.`);
  // The level ratio is a centred median, so fetch a few days before the
  // rebuilt window as context.
  const contextFrom = shiftDate(fetchFrom, -LEVEL_HALF_WINDOW);
  console.log(`BTC stored through ${lastStored}; rebuilding from ${fetchFrom} through ${cutoff}…`);

  let candles: DailyRow[] = [];
  try {
    candles = await fetchBinanceDaily("BTCUSDT", contextFrom);
  } catch (err) {
    console.warn(`Binance unavailable (${err}); days without candles will be close-only.`);
  }
  let reference = new Map<string, number>();
  try {
    reference = await fetchCoinMetricsPrice("btc", contextFrom);
  } catch (err) {
    console.warn(`Coin Metrics unavailable (${err}); new days keep the raw Binance close for now.`);
  }

  // Stored rows are the fallback candles: rescaling an already-composed row
  // to its own reference close leaves it close to unchanged, and a provisional
  // raw Binance row gets rescaled once its reference close appears.
  const stored = existing.rows.filter((r) => r.date >= contextFrom);
  let fresh = composeReferenceSeries(reference, mergeRows(stored, candles), fetchFrom);
  let source = reference.size > 0 ? "coinmetrics+binance" : "binance";
  if (candles.length === 0 && reference.size === 0) fresh = [];
  if (fresh.length === 0) {
    source = "blockchain.info";
    console.warn("Binance and Coin Metrics both failed; using blockchain.info daily averages.");
    const all = await fetchBlockchainInfoDaily();
    fresh = all.filter((r) => r.date > lastStored);
  }

  const rows = mergeRows(existing.rows, fresh).filter((r) => r.date <= cutoff);
  await writeSeries({ ...existing, updatedAt: new Date().toISOString(), rows }, "btc", source);
  const refLast = [...reference.keys()].sort().at(-1) ?? "none";
  console.log(
    `Appended ${rows.length - existing.rows.length} row(s); now through ${rows.at(-1)!.date} ` +
      `(reference close through ${refLast}).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
