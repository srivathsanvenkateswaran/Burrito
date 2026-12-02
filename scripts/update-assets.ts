/**
 * Daily append job for every tradeable non-BTC asset (BTC has its own
 * update script). Fetches only the candles missing since each stored
 * series ends. Run: `npx tsx scripts/update-assets.ts`.
 *
 * A failed coin is logged and skipped so the rest still update; the
 * workflow's `data:check` step is what turns a stale series into a red run.
 */
import { CRYPTO_TRADEABLE } from "./lib/assets";
import {
  fetchCryptoDaily,
  lastClosedUtcDate,
  mergeRows,
  readSeries,
  writeSeries,
} from "./lib/marketData";

const DELAY_MS = 300;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const cutoff = lastClosedUtcDate();
  const assets = CRYPTO_TRADEABLE.filter((a) => a.id !== "btc");

  for (const asset of assets) {
    if (asset.price.kind !== "binance") continue;
    const pair = asset.price.symbol;
    const existing = await readSeries(asset.id);
    if (!existing) {
      console.warn(`${asset.id}: no stored series — run backfill-assets first; skipping.`);
      continue;
    }

    const lastStored = existing.rows.at(-1)!.date;
    if (lastStored >= cutoff) {
      console.log(`${asset.id}: already current through ${lastStored}.`);
      continue;
    }

    try {
      const { rows: fresh, source } = await fetchCryptoDaily(asset.price, lastStored, cutoff);
      const rows = mergeRows(existing.rows, fresh).filter((r) => r.date <= cutoff);
      await writeSeries({ ...existing, updatedAt: new Date().toISOString(), rows }, asset.id, source);
      console.log(
        `${asset.id}: appended ${rows.length - existing.rows.length} row(s) from ${source}; now through ${rows.at(-1)!.date}.`,
      );
    } catch (err) {
      console.warn(`${asset.id}: fetch failed for ${pair} (${err}); skipping.`);
    }
    await sleep(DELAY_MS);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
