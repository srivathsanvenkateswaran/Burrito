/**
 * Derived "frames": wide per-date tables the compute steps rebuild. Each maps
 * one dataset key (the old data/metrics/… file) to a typed table whose column
 * names are the JSON field names in snake_case (bandLow → band_low).
 *
 * A field the table lacks is an error at write time, on purpose: add a
 * numbered migration rather than letting a new metric vanish silently.
 */
export interface FrameSpec {
  table: string;
  /** Per-asset tables carry an asset_id column. */
  perAsset: boolean;
  /** Where the rows sit in the file object; null = the file is a bare array. */
  rowsKey: "rows" | null;
  /** SQL ORDER BY for reading back in file order. */
  orderBy: string;
}

export const FRAMES: Record<string, FrameSpec> = {
  asset_metrics: { table: "asset_metrics", perAsset: true, rowsKey: "rows", orderBy: "date" },
  asset_ta: { table: "asset_ta", perAsset: true, rowsKey: "rows", orderBy: "date" },
  asset_fan: { table: "asset_fan", perAsset: true, rowsKey: "rows", orderBy: "date" },
  asset_monthly_returns: { table: "asset_monthly_returns", perAsset: true, rowsKey: null, orderBy: "year, month" },
  stable_supply: { table: "stable_supply", perAsset: true, rowsKey: "rows", orderBy: "date" },
  mcap_aggregates: { table: "mcap_aggregates", perAsset: false, rowsKey: "rows", orderBy: "date" },
  altseason: { table: "altseason", perAsset: false, rowsKey: "rows", orderBy: "date" },
  breadth: { table: "breadth", perAsset: false, rowsKey: "rows", orderBy: "date" },
  portfolios: { table: "portfolios", perAsset: false, rowsKey: "rows", orderBy: "date" },
  onchain_btc: { table: "onchain_btc", perAsset: false, rowsKey: "rows", orderBy: "date" },
  onchain_eth: { table: "onchain_eth", perAsset: false, rowsKey: "rows", orderBy: "date" },
  onchain_risk_btc: { table: "onchain_risk_btc", perAsset: false, rowsKey: "rows", orderBy: "date" },
};

const PER_ASSET_FILE: Record<string, string> = {
  daily: "asset_metrics",
  ta: "asset_ta",
  fan: "asset_fan",
  "monthly-returns": "asset_monthly_returns",
  supply: "stable_supply",
};

const GLOBAL_FILE: Record<string, string> = {
  "mcap-aggregates": "mcap_aggregates",
  altseason: "altseason",
  breadth: "breadth",
  portfolios: "portfolios",
  "onchain-btc": "onchain_btc",
  "onchain-eth": "onchain_eth",
  "onchain-risk-btc": "onchain_risk_btc",
};

/** The frame (and asset id) a metrics dataset key lives in, or null for a blob. */
export function frameForKey(key: string): { spec: FrameSpec; assetId: string | null } | null {
  const per = /^metrics\/([a-z0-9-]+)\/([a-z-]+)$/.exec(key);
  if (per && PER_ASSET_FILE[per[2]]) return { spec: FRAMES[PER_ASSET_FILE[per[2]]], assetId: per[1] };
  const global = /^metrics\/([a-z0-9-]+)$/.exec(key);
  if (global && GLOBAL_FILE[global[1]]) return { spec: FRAMES[GLOBAL_FILE[global[1]]], assetId: null };
  return null;
}

/** JSON field → SQL column: bandLow → band_low, above20wPct → above20w_pct. */
export function snake(field: string): string {
  return field.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
}
