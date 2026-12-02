/**
 * Where the local database lives. Server-side only (scripts, route handlers,
 * server components): never import this from a client component.
 *
 *   data/burrito.duckdb   the one database file (gitignored)
 *   data/backups/         Parquet snapshots written after each successful refresh
 *
 * BURRITO_DB overrides the file (tests point it at a temp file; the refresh
 * pipeline points every step at a working copy and swaps it in at the end).
 */
import path from "node:path";

export function dataDir(): string {
  return path.join(process.cwd(), "data");
}

export function liveDbPath(): string {
  return path.join(dataDir(), "burrito.duckdb");
}

export function dbPath(): string {
  return process.env.BURRITO_DB || liveDbPath();
}

export function backupsDir(): string {
  return path.join(dataDir(), "backups");
}

export function migrationsDir(): string {
  return path.join(process.cwd(), "src", "lib", "store", "migrations");
}
