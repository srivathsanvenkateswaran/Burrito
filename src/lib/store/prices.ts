/**
 * Daily candles, incrementally: fetchers read the stored tail, fetch from
 * there (with a few days of overlap to repair the last partial bar) and
 * upsert. Rows use the file shape the rest of the code already knows
 * (`{ date, open, high, low, close, volumeUsd?, adjClose?, volume? }`).
 */
import { exec, tx } from "./db";
import { readPriceRows, refreshDatasetStats } from "./datasets";

export interface PriceRow {
  date: string;
  open?: number;
  high?: number;
  low?: number;
  close: number;
  volumeUsd?: number;
  adjClose?: number;
  volume?: number;
}

export interface PriceHeader {
  /** Provider symbol ("BTC", "005930.KS"). */
  asset: string;
  quote: string;
  updatedAt: string;
}

const key = (assetId: string) => `raw/${assetId}/daily`;

export function getPrices(assetId: string, range: { from?: string; to?: string } = {}): Promise<PriceRow[]> {
  return exec((c) => readPriceRows(c, assetId, range)) as unknown as Promise<PriceRow[]>;
}

/** Last stored date, or null when the asset has no rows yet. */
export async function lastPriceDate(assetId: string): Promise<string | null> {
  const rows = await exec((c) =>
    c.all<{ d: string | null }>("SELECT max(date)::VARCHAR AS d FROM prices WHERE asset_id = $1", [assetId]),
  );
  return rows[0]?.d ?? null;
}

/** The stored series in file shape (header + rows), or null. */
export async function getPriceSeries(assetId: string): Promise<(PriceHeader & { rows: PriceRow[] }) | null> {
  return exec(async (c) => {
    const cat = await c.all<{ meta: string }>("SELECT meta::VARCHAR AS meta FROM datasets WHERE key = $1", [key(assetId)]);
    if (!cat[0]) return null;
    const rows = (await readPriceRows(c, assetId)) as unknown as PriceRow[];
    return { ...(JSON.parse(cat[0].meta) as PriceHeader), rows };
  });
}

function priceRow(assetId: string, r: PriceRow, source: string): unknown[] {
  return [
    assetId,
    r.date,
    r.open ?? null,
    r.high ?? null,
    r.low ?? null,
    r.close,
    r.adjClose ?? null,
    r.volume ?? null,
    r.volumeUsd ?? null,
    source,
  ];
}

export interface UpsertResult {
  /** Rows whose date wasn't stored before. */
  added: number;
  /** Stored rows rewritten (the overlap window). */
  updated: number;
  lastDate: string | null;
}

/**
 * Inserts or replaces `rows` by date. `deleteAfter` drops stored rows after
 * that date first (a provisional future bar); `header` updates the dataset's
 * header (quote, updatedAt) and creates it for a new asset.
 */
export async function upsertPrices(
  assetId: string,
  rows: PriceRow[],
  source: string,
  header: Partial<PriceHeader> = {},
  opts: { deleteAfter?: string } = {},
): Promise<UpsertResult> {
  return tx(async (c) => {
    const exists = await c.all<{ n: number }>("SELECT count(*)::INTEGER AS n FROM datasets WHERE key = $1", [key(assetId)]);
    if (!exists[0].n) {
      await c.run(
        `INSERT INTO datasets (key, kind, entity, meta, row_count, updated_at) VALUES ($1, 'prices', $2, $3, 0, current_timestamp)`,
        [key(assetId), assetId, JSON.stringify({ asset: header.asset ?? assetId.toUpperCase(), quote: header.quote ?? "USD", updatedAt: "" })],
      );
      await c.run("INSERT INTO assets (asset_id, symbol, quote_ccy) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [
        assetId,
        header.asset ?? assetId.toUpperCase(),
        header.quote ?? null,
      ]);
    }
    if (opts.deleteAfter) {
      await c.run("DELETE FROM prices WHERE asset_id = $1 AND date > $2::DATE", [assetId, opts.deleteAfter]);
    }
    let updated = 0;
    if (rows.length) {
      const dates = rows.map((r) => r.date).sort();
      const stored = await c.all<{ d: string }>(
        "SELECT strftime(date, '%Y-%m-%d') AS d FROM prices WHERE asset_id = $1 AND date >= $2::DATE AND date <= $3::DATE",
        [assetId, dates[0], dates.at(-1)!],
      );
      const have = new Set(stored.map((r) => r.d));
      updated = dates.filter((d) => have.has(d)).length;
      await c.run("CREATE OR REPLACE TEMP TABLE _prices_in AS SELECT * FROM prices LIMIT 0");
      await c.append("_prices_in", rows.map((r) => priceRow(assetId, r, source)));
      await c.run("INSERT OR REPLACE INTO prices SELECT * FROM _prices_in");
      await c.run("DROP TABLE _prices_in");
    }
    await refreshDatasetStats(c, key(assetId), { ...header, updatedAt: header.updatedAt ?? new Date().toISOString() });
    const [{ d }] = await c.all<{ d: string | null }>("SELECT max(date)::VARCHAR AS d FROM prices WHERE asset_id = $1", [assetId]);
    return { added: rows.length - updated, updated, lastDate: d };
  });
}

const PRICE_KEYS = ["open", "high", "low", "close", "volumeUsd", "adjClose", "volume"] as const;

function sameRow(a: PriceRow, b: PriceRow): boolean {
  return PRICE_KEYS.every((k) => (a[k] ?? null) === (b[k] ?? null));
}

/**
 * Makes the stored series equal `rows` while writing only what changed: new
 * and modified days are upserted with `source`, days no longer present are
 * deleted, and untouched history keeps its original per-row source. This is
 * what a fetcher's "merge the refetched window into the stored series" step
 * becomes.
 */
export async function replacePriceSeries(
  assetId: string,
  header: PriceHeader,
  rows: PriceRow[],
  source: string | ((row: PriceRow) => string),
): Promise<UpsertResult & { removed: number }> {
  const stored = await getPrices(assetId);
  const byDate = new Map(stored.map((r) => [r.date, r]));
  const keep = new Set(rows.map((r) => r.date));
  const changed = rows.filter((r) => {
    const s = byDate.get(r.date);
    return !s || !sameRow(s, r);
  });
  const removed = stored.filter((r) => !keep.has(r.date)).map((r) => r.date);
  return tx(async (c) => {
    const exists = await c.all<{ n: number }>("SELECT count(*)::INTEGER AS n FROM datasets WHERE key = $1", [key(assetId)]);
    if (!exists[0].n) {
      await c.run(
        `INSERT INTO datasets (key, kind, entity, meta, row_count, updated_at) VALUES ($1, 'prices', $2, $3, 0, current_timestamp)`,
        [key(assetId), assetId, JSON.stringify(header)],
      );
      await c.run("INSERT INTO assets (asset_id, symbol, quote_ccy) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [
        assetId,
        header.asset,
        header.quote,
      ]);
    }
    for (let i = 0; i < removed.length; i += 500) {
      const chunk = removed.slice(i, i + 500);
      await c.run(
        `DELETE FROM prices WHERE asset_id = $1 AND date IN (${chunk.map((_, j) => `$${j + 2}::DATE`).join(", ")})`,
        [assetId, ...chunk],
      );
    }
    if (changed.length) {
      const srcOf = typeof source === "function" ? source : () => source;
      await c.run("CREATE OR REPLACE TEMP TABLE _prices_in AS SELECT * FROM prices LIMIT 0");
      await c.append("_prices_in", changed.map((r) => priceRow(assetId, r, srcOf(r))));
      await c.run("INSERT OR REPLACE INTO prices SELECT * FROM _prices_in");
      await c.run("DROP TABLE _prices_in");
    }
    // The header is replaced whole, as the file used to be.
    await c.run("UPDATE datasets SET meta = $2 WHERE key = $1", [key(assetId), JSON.stringify(header)]);
    await refreshDatasetStats(c, key(assetId));
    const added = changed.filter((r) => !byDate.has(r.date)).length;
    return { added, updated: changed.length - added, removed: removed.length, lastDate: rows.at(-1)?.date ?? null };
  });
}
