/** The refresh pipeline's lock, its per-step summaries, and the incremental fetch window. */
import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { acquireLock, readLock, refreshPaths, releaseLock } from "../src/lib/store/refreshLock";
import { describeChanges, type DatasetSnap } from "../scripts/lib/refreshSummary";
import { fetchStart } from "../scripts/lib/io";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "burrito-refresh-"));
after(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("refresh lock", () => {
  const { lock } = refreshPaths(dir);
  const me = { pid: process.pid, runId: "run-a", startedAt: "2026-12-02T00:00:00Z", trigger: "cli" as const };

  test("only one refresh holds the lock; a second start sees the holder", () => {
    assert.deepEqual(acquireLock(lock, me), { ok: true });
    const second = acquireLock(lock, { ...me, runId: "run-b" });
    assert.equal(second.ok, false);
    assert.equal(!second.ok && second.holder.runId, "run-a");
    assert.equal(readLock(lock)?.runId, "run-a");
  });

  test("release only frees the lock for the run that holds it", () => {
    releaseLock(lock, "run-b");
    assert.equal(readLock(lock)?.runId, "run-a");
    releaseLock(lock, "run-a");
    assert.equal(readLock(lock), null);
  });

  test("a lock left by a dead process is taken over", () => {
    // A pid that has exited: spawn a process and wait for it.
    const dead = spawnSync(process.execPath, ["-e", "0"]).pid!;
    fs.writeFileSync(lock, JSON.stringify({ ...me, pid: dead, runId: "crashed" }));
    assert.equal(readLock(lock), null, "stale lock reads as free");
    fs.writeFileSync(lock, JSON.stringify({ ...me, pid: dead, runId: "crashed" }));
    assert.deepEqual(acquireLock(lock, { ...me, runId: "run-c" }), { ok: true });
    assert.equal(readLock(lock)?.runId, "run-c");
    releaseLock(lock, "run-c");
  });
});

describe("step summaries", () => {
  const snap = (rows: [string, number, string][]): Map<string, DatasetSnap> =>
    new Map(rows.map(([k, n, d]) => [k, { rowCount: n, lastDate: d, updatedAt: `u-${k}-${n}` }]));

  test("price fetchers report days added per asset group", () => {
    const before = snap([["raw/btc/daily", 100, "2026-11-27"], ["raw/eth/daily", 90, "2026-11-27"], ["raw/sol/daily", 80, "2026-11-27"]]);
    const after = snap([["raw/btc/daily", 104, "2026-12-01"], ["raw/eth/daily", 94, "2026-12-01"], ["raw/sol/daily", 81, "2026-11-28"]]);
    const { summary, changes } = describeChanges("fetch", before, after);
    assert.equal(summary, "2 assets (btc, eth) +4 days; sol +1 day");
    assert.equal(changes.length, 3);
  });

  test("series fetchers report how many of a family changed", () => {
    const before = snap([["raw/fred/gdp", 10, "2026-07-01"], ["raw/fred/cpi", 20, "2026-10-01"], ["raw/fred/m2", 30, "2026-10-01"]]);
    const after = snap([["raw/fred/gdp", 10, "2026-07-01"], ["raw/fred/cpi", 21, "2026-11-01"], ["raw/fred/m2", 30, "2026-10-01"]]);
    assert.equal(describeChanges("fetch", before, after).summary, "FRED: 1 of 3 updated (+1 rows)");
  });

  test("no change reads as already current; compute steps count datasets", () => {
    const s = snap([["raw/btc/daily", 100, "2026-12-01"]]);
    assert.equal(describeChanges("fetch", s, s).summary, "already current");
    const d1 = snap([["metrics/btc/daily", 100, "2026-12-01"]]);
    const d2 = snap([["metrics/btc/daily", 101, "2026-12-02"]]);
    assert.equal(describeChanges("compute", d1, d2).summary, "1 dataset recomputed");
  });
});

describe("incremental fetch window", () => {
  test("starts the overlap before the last stored day, or from scratch", () => {
    assert.equal(fetchStart("2026-12-01", 7), "2026-11-24");
    assert.equal(fetchStart("2026-03-02", 7), "2026-02-23");
    assert.equal(fetchStart(null, 7), null);
  });
});
