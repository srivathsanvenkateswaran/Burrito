/**
 * Burrito's storage layer: one local DuckDB file (data/burrito.duckdb).
 * Server-side only — scripts, route handlers and server components.
 */
export { dataDir, dbPath, liveDbPath, backupsDir } from "./config";
export { configureStore, closeStore, exec, query, tx, reopenStore, type Conn } from "./db";
export {
  deleteDataset,
  kindForKey,
  listDatasets,
  loadDataset,
  loadDatasets,
  saveDataset,
  saveDatasets,
  type DatasetInfo,
} from "./datasets";
export { getPrices, getPriceSeries, lastPriceDate, replacePriceSeries, upsertPrices, type PriceRow, type PriceHeader } from "./prices";
export { getObservations, lastSeriesDate, upsertSeriesRows, type Observation } from "./observations";
export { bumpDataVersion, getMeta, setMeta, syncAssets } from "./meta";
export {
  DataPending,
  clearDataCache,
  dataVersion,
  datasetKeysSync,
  hasDataset,
  isDataPending,
  onDataChange,
  preload,
  readDataset,
  readDatasetOrNull,
  withData,
} from "./sync";
