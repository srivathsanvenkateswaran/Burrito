/**
 * Back up or restore the local database.
 *
 *   npm run db:backup                     # snapshot data/burrito.duckdb → data/backups/<stamp>/
 *   npm run db:restore                    # rebuild it from the newest snapshot
 *   npm run db:restore -- <stamp|dir>     # … or from a given one
 *   npm run db:restore -- --list          # list the snapshots
 *
 * A restore builds the new file next to the live one and swaps it in (the
 * old file is kept as data/burrito.before-restore.duckdb). It takes the
 * refresh lock, so it can't land in the middle of a refresh; the app picks
 * the restored data up on its next request.
 */
import fs from "node:fs";
import path from "node:path";
import { backupsDir, dataDir, liveDbPath } from "../src/lib/store/config";
import { backupDatabase, listBackups, restoreDatabase } from "../src/lib/store/backup";
import { acquireLock, refreshPaths, releaseLock } from "../src/lib/store/refreshLock";

const [mode, arg] = process.argv.slice(2);
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
const mb = (f: string) => `${(fs.statSync(f).size / 1024 / 1024).toFixed(1)} MB`;

function dirSize(dir: string): number {
  return fs.readdirSync(dir).reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0);
}

async function main() {
  const live = liveDbPath();
  const runId = `${mode}-${stamp()}`;
  const lock = acquireLock(refreshPaths().lock, { pid: process.pid, runId, startedAt: new Date().toISOString(), trigger: "cli" });
  if (!lock.ok) throw new Error(`a refresh is running (run ${lock.holder.runId}); try again when it finishes`);
  try {
    if (mode === "backup") {
      if (!fs.existsSync(live)) throw new Error(`no database at ${live}`);
      const t0 = Date.now();
      const dir = await backupDatabase(live, stamp());
      console.log(
        `backup ${path.relative(process.cwd(), dir)}: ${(dirSize(dir) / 1024 / 1024).toFixed(1)} MB of Parquet from ${mb(live)} in ${((Date.now() - t0) / 1000).toFixed(1)}s`,
      );
      return;
    }
    if (mode === "restore") {
      const all = listBackups();
      if (arg === "--list") {
        for (const b of all) console.log(`${b}  ${(dirSize(path.join(backupsDir(), b)) / 1024 / 1024).toFixed(1)} MB`);
        if (!all.length) console.log("no backups yet (they are written after each refresh, or by npm run db:backup)");
        return;
      }
      const snapshot = arg ? (fs.existsSync(arg) ? path.resolve(arg) : path.join(backupsDir(), arg)) : all.length ? path.join(backupsDir(), all.at(-1)!) : null;
      if (!snapshot) throw new Error("no backups in data/backups (run npm run db:backup, or a refresh, first)");
      const t0 = Date.now();
      const building = path.join(dataDir(), "burrito.restore.duckdb");
      await restoreDatabase(snapshot, building);
      if (fs.existsSync(live)) fs.renameSync(live, path.join(dataDir(), "burrito.before-restore.duckdb"));
      fs.renameSync(building, live);
      console.log(
        `restored ${path.relative(process.cwd(), live)} (${mb(live)}) from ${path.relative(process.cwd(), snapshot)} in ${((Date.now() - t0) / 1000).toFixed(1)}s; ` +
          "the previous file is data/burrito.before-restore.duckdb",
      );
      return;
    }
    throw new Error("usage: tsx scripts/db-backup.ts backup | restore [<stamp>|<dir>|--list]");
  } finally {
    releaseLock(refreshPaths().lock, runId);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
