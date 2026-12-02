/**
 * Synchronous dataset access for the chart code.
 *
 * chartSpec() and its helpers are synchronous and call loaders such as
 * `loadMetrics("btc")` deep inside. Rather than make ~200 call sites async,
 * the loaders read from an in-memory cache through `readDataset(key)`. A miss
 * throws `DataPending`; `withData(fn)` catches it, loads the missing dataset
 * from DuckDB, and runs `fn` again. Chart builders are pure, so a re-run is
 * safe, and after the first request for a chart every dataset it needs is
 * cached until the data changes.
 *
 * The cache is keyed on the database file's identity (inode, size, mtime):
 * a refresh swaps in a new file, a CLI script rewrites it, and either way the
 * next `withData` call starts from an empty cache.
 */
import fs from "node:fs";
import { dbPath } from "./config";
import { exec, onWrite, reopenStore } from "./db";
import { loadDatasetIn } from "./datasets";

const CATALOG = "@catalog";
const MISSING = Symbol("missing");

export class DataPending extends Error {
  constructor(public readonly keys: string[]) {
    super(`dataset not loaded yet: ${keys.join(", ")} (call inside withData)`);
    this.name = "DataPending";
  }
}

export function isDataPending(err: unknown): err is DataPending {
  return err instanceof DataPending || (err as Error | undefined)?.name === "DataPending";
}

const cache = new Map<string, unknown>();
let catalog: Set<string> | null = null;
let version: string | null = null;

// A script that writes and then reads in one process must not see its old copies.
onWrite(() => {
  cache.clear();
  catalog = null;
});
const listeners = new Set<(version: string) => void>();

function fileVersion(): string {
  try {
    const st = fs.statSync(dbPath());
    return `${st.ino}-${st.size}-${Math.round(st.mtimeMs)}`;
  } catch {
    return "absent";
  }
}

/** The current data version; clears the cache (and tells listeners) when the file changed. */
export function dataVersion(): string {
  const v = fileVersion();
  if (v !== version) {
    const changed = version !== null;
    version = v;
    cache.clear();
    catalog = null;
    if (changed) {
      reopenStore();
      for (const fn of listeners) fn(v);
    }
  }
  return v;
}

/** Called with the new version whenever the data changes (the chart cache uses it). */
export function onDataChange(fn: (version: string) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The dataset's file-shaped object. Throws DataPending on a cache miss, and an error if it doesn't exist. */
/** A key the loaded catalog doesn't list is known to be missing without a query. */
function knownMissing(key: string): boolean {
  return catalog !== null && !catalog.has(key);
}

export function readDataset<T>(key: string): T {
  if (knownMissing(key)) throw new Error(`no dataset ${key} (run npm run data:refresh)`);
  if (!cache.has(key)) throw new DataPending([key]);
  const v = cache.get(key);
  if (v === MISSING) throw new Error(`no dataset ${key} (run npm run data:refresh)`);
  return v as T;
}

/** Like readDataset, but null when the dataset doesn't exist. */
export function readDatasetOrNull<T>(key: string): T | null {
  if (knownMissing(key)) return null;
  if (!cache.has(key)) throw new DataPending([key]);
  const v = cache.get(key);
  return v === MISSING ? null : (v as T);
}

export function hasDataset(key: string): boolean {
  if (!catalog) throw new DataPending([CATALOG]);
  return catalog.has(key);
}

/** Dataset keys under a prefix ("metrics/" …), from the catalog. */
export function datasetKeysSync(prefix = ""): string[] {
  if (!catalog) throw new DataPending([CATALOG]);
  return [...catalog].filter((k) => k.startsWith(prefix)).sort();
}

/** Loads datasets into the cache. */
export async function preload(keys: string[]): Promise<void> {
  dataVersion();
  const want = keys.filter((k) => (k === CATALOG ? !catalog : !cache.has(k)));
  if (!want.length) return;
  await exec(async (c) => {
    for (const k of want) {
      if (k === CATALOG) {
        const rows = await c.all<{ key: string }>("SELECT key FROM datasets");
        catalog = new Set(rows.map((r) => r.key));
        continue;
      }
      const v = await loadDatasetIn(c, k);
      cache.set(k, v === null ? MISSING : v);
    }
  });
}

/**
 * Runs synchronous data code, loading whatever it asks for. Re-runs `fn` once
 * per missing dataset, so `fn` must be free of side effects it can't repeat.
 */
export async function withData<T>(fn: () => T | Promise<T>): Promise<T> {
  dataVersion();
  for (let attempt = 0; attempt < 200; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!isDataPending(err)) throw err;
      await preload(err.keys);
    }
  }
  throw new Error("withData: too many dataset loads");
}

/** Loads the catalog plus every dataset whose key starts with one of `prefixes`. */
export async function preloadPrefixes(prefixes: string[]): Promise<void> {
  await preload([CATALOG]);
  await preload([...catalog!].filter((k) => prefixes.some((p) => k.startsWith(p))));
}

/** Drops every cached dataset (tests, or after a write in the same process). */
export function clearDataCache(): void {
  cache.clear();
  catalog = null;
  version = null;
}
