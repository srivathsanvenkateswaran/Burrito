/**
 * Real-data access for the calibration tests: they read the local database
 * (data/burrito.duckdb, or BURRITO_DB) read-only through the storage layer.
 *
 * `loadRealData(prefixes)` loads the named datasets into the sync cache; each
 * real-data `describe` is async and awaits it first, so its body and tests
 * can keep reading synchronously with `json(...)` and the app's loaders.
 * Without a database those suites skip (`SKIP_NO_DB`) instead of failing:
 * a fresh clone has no data until `npm run data:refresh` (or
 * `npm run db:import`) has run.
 */
import fs from "node:fs";
import { dbPath } from "../../src/lib/store/config";
import { configureStore } from "../../src/lib/store/db";
import { preloadPrefixes, readDataset } from "../../src/lib/store/sync";

configureStore({ readOnly: true });

export const HAVE_DB = fs.existsSync(dbPath());

export const SKIP_NO_DB: string | false = HAVE_DB
  ? false
  : `no local database at ${dbPath()} (run npm run data:refresh or npm run db:import)`;

export function loadRealData(prefixes: string[]): Promise<void> {
  return HAVE_DB ? preloadPrefixes(prefixes) : Promise.resolve();
}

/** A dataset by its old file path segments: json("raw", "btc", "daily.json"). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped like the JSON.parse it replaces
export function json<T = any>(...segments: string[]): T {
  return readDataset<T>(segments.join("/").replace(/\.json$/, ""));
}
