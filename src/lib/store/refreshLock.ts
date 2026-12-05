/**
 * The refresh lock: one `npm run data:refresh` (or in-app Update) at a time.
 *
 * `data/.refresh.lock` holds the running pipeline's pid and run id; it is
 * created with O_EXCL so two starts can't both win, and a lock whose pid is
 * gone (a crashed or killed run) counts as free. The run's progress events go
 * to `data/.refresh.log` (NDJSON, one run per file), which the app tails, so
 * a second Update click or a page reload attaches to the same run.
 */
import fs from "node:fs";
import path from "node:path";
import { dataDir } from "./config";

export interface LockInfo {
  pid: number;
  runId: string;
  startedAt: string;
  trigger: "cli" | "app";
}

export function refreshPaths(dir = dataDir()) {
  return {
    lock: path.join(dir, ".refresh.lock"),
    log: path.join(dir, ".refresh.log"),
    work: path.join(dir, "burrito.refresh.duckdb"),
    compact: path.join(dir, "burrito.compact.duckdb"),
  };
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** The running refresh, or null. A lock left by a dead process is removed. */
export function readLock(file: string): LockInfo | null {
  let info: LockInfo;
  try {
    info = JSON.parse(fs.readFileSync(file, "utf8")) as LockInfo;
  } catch {
    return null;
  }
  if (!alive(info.pid)) {
    fs.rmSync(file, { force: true });
    return null;
  }
  return info;
}

/** Takes the lock; returns the holder instead when another refresh is running. */
export function acquireLock(file: string, info: LockInfo): { ok: true } | { ok: false; holder: LockInfo } {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(info), { flag: "wx" });
      return { ok: true };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      const holder = readLock(file);
      if (holder) return { ok: false, holder };
      // Stale lock removed by readLock: try once more.
    }
  }
  const holder = readLock(file);
  return holder ? { ok: false, holder } : { ok: false, holder: info };
}

/** Releases the lock if this run still holds it. */
export function releaseLock(file: string, runId: string): void {
  try {
    const info = JSON.parse(fs.readFileSync(file, "utf8")) as LockInfo;
    if (info.runId === runId) fs.rmSync(file, { force: true });
  } catch {
    /* already gone */
  }
}
