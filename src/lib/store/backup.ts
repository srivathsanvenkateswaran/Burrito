/**
 * Backups: Parquet snapshots of the whole database (DuckDB's EXPORT
 * DATABASE: schema.sql, load.sql and one Parquet file per table) under
 * data/backups/<stamp>/. The refresh writes one after every successful run
 * and keeps the last KEEP_BACKUPS; `npm run db:backup` writes one on demand,
 * `npm run db:restore` rebuilds the database from one.
 */
import fs from "node:fs";
import path from "node:path";
import { DuckDBInstance } from "@duckdb/node-api";
import { backupsDir } from "./config";

export const KEEP_BACKUPS = 5;

const quote = (p: string) => `'${p.replace(/'/g, "''")}'`;

/** Snapshot names, oldest first. */
export function listBackups(dir = backupsDir()): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, "schema.sql")))
    .map((e) => e.name)
    .sort();
}

/** Exports `dbFile` to data/backups/<stamp>/ and prunes to the newest `keep`. */
export async function backupDatabase(dbFile: string, stamp: string, keep = KEEP_BACKUPS): Promise<string> {
  const dir = path.join(backupsDir(), stamp);
  fs.mkdirSync(backupsDir(), { recursive: true });
  const instance = await DuckDBInstance.create(dbFile, { access_mode: "READ_ONLY" });
  const conn = await instance.connect();
  try {
    await conn.run(`EXPORT DATABASE ${quote(dir)} (FORMAT parquet, COMPRESSION zstd)`);
  } finally {
    conn.closeSync();
    instance.closeSync();
  }
  const all = listBackups();
  for (const old of all.slice(0, Math.max(0, all.length - keep))) {
    fs.rmSync(path.join(backupsDir(), old), { recursive: true, force: true });
  }
  return dir;
}

/** Builds a fresh database file at `target` from a snapshot directory. */
export async function restoreDatabase(snapshotDir: string, target: string): Promise<void> {
  if (!fs.existsSync(path.join(snapshotDir, "schema.sql"))) throw new Error(`${snapshotDir} is not a backup (no schema.sql)`);
  for (const f of [target, `${target}.wal`]) fs.rmSync(f, { force: true });
  const instance = await DuckDBInstance.create(target);
  const conn = await instance.connect();
  try {
    await conn.run(`IMPORT DATABASE ${quote(snapshotDir)}`);
    await conn.run("CHECKPOINT");
  } finally {
    conn.closeSync();
    instance.closeSync();
  }
}
