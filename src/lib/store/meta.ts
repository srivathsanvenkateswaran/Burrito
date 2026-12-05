/** Small facts kept in the `meta` table, plus the asset registry mirror. */
import { exec, tx, type Conn } from "./db";
import type { AssetDef } from "../../../scripts/lib/assets";

export async function getMeta(key: string): Promise<string | null> {
  const rows = await exec((c) => c.all<{ value: string }>("SELECT value FROM meta WHERE key = $1", [key]));
  return rows[0]?.value ?? null;
}

export async function setMetaIn(c: Conn, key: string, value: string): Promise<void> {
  await c.run("INSERT OR REPLACE INTO meta (key, value) VALUES ($1, $2)", [key, value]);
}

export function setMeta(key: string, value: string): Promise<void> {
  return tx((c) => setMetaIn(c, key, value));
}

/**
 * The data version names one state of the data. Each refresh or import bumps
 * it; the app keys its in-memory chart cache on it.
 */
export async function bumpDataVersion(reason: string): Promise<string> {
  const version = `${new Date().toISOString()} ${reason}`;
  await setMeta("data_version", version);
  return version;
}

/** Copies the registry's descriptive fields into `assets` (prices keep their own rows). */
export async function syncAssets(defs: AssetDef[]): Promise<void> {
  await tx(async (c) => {
    for (const a of defs) {
      await c.run(
        `INSERT INTO assets (asset_id, symbol, name, class, sector, quote_ccy, source, meta)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (asset_id) DO UPDATE SET symbol = excluded.symbol, name = excluded.name, class = excluded.class,
           sector = excluded.sector, quote_ccy = excluded.quote_ccy, source = excluded.source, meta = excluded.meta`,
        [
          a.id,
          a.symbol,
          a.name,
          a.class,
          a.sector,
          a.quote,
          a.price.kind,
          JSON.stringify({
            suite: a.suite,
            periodsPerYear: a.periodsPerYear,
            benchmark: a.benchmark ?? null,
            providerSymbol: "symbol" in a.price ? a.price.symbol : null,
            stable: !!a.stable,
          }),
        ],
      );
    }
  });
}
