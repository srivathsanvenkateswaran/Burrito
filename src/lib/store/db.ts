/**
 * One DuckDB connection per process.
 *
 * Scripts open the file read-write (and apply pending migrations on open).
 * The Next server calls `configureStore({ readOnly: true, idleCloseMs })`:
 * it opens read-only on demand and lets go of the file after a short idle
 * spell, because DuckDB allows one writer *or* any number of readers per
 * file, and a CLI script (or `npm run db:import`) must be able to write while
 * the app is running. Opens retry while another process holds the lock.
 *
 * Every statement runs through one promise queue, so a transaction (`tx`) owns
 * the connection until it commits or rolls back.
 */
import fs from "node:fs";
import path from "node:path";
import { DuckDBInstance, type DuckDBConnection, type DuckDBListType, type DuckDBValue } from "@duckdb/node-api";
import { dbPath, liveDbPath, migrationsDir } from "./config";

export interface StoreOptions {
  readOnly: boolean;
  /** Close the file after this many idle ms (server); null keeps it open until exit (scripts). */
  idleCloseMs: number | null;
  /** How long an open keeps retrying while another process holds the file lock. */
  lockTimeoutMs: number;
}

interface State {
  options: StoreOptions;
  handle: Handle | null;
  opening: Promise<Handle> | null;
  queue: Promise<unknown>;
  idleTimer: ReturnType<typeof setTimeout> | null;
  exitHookInstalled: boolean;
  writeListeners: Set<() => void>;
}

// Kept on globalThis so Next's separate server bundles (and dev hot reloads)
// share one connection and one queue instead of each opening the file.
const G = globalThis as typeof globalThis & { __burritoStore?: State };
const S: State = (G.__burritoStore ??= {
  options: { readOnly: false, idleCloseMs: null, lockTimeoutMs: 60_000 },
  handle: null,
  opening: null,
  queue: Promise.resolve(),
  idleTimer: null,
  exitHookInstalled: false,
  writeListeners: new Set(),
});

export function configureStore(patch: Partial<StoreOptions>): void {
  S.options = { ...S.options, ...patch };
}

export function storeOptions(): Readonly<StoreOptions> {
  return S.options;
}

interface Handle {
  path: string;
  readOnly: boolean;
  instance: DuckDBInstance;
  conn: DuckDBConnection;
}


export type Params = DuckDBValue[];

/** A statement runner bound to the connection for the duration of one `exec`/`tx`. */
export interface Conn {
  run(sql: string, params?: Params): Promise<void>;
  /** Row objects; BIGINT/HUGEINT come back as numbers, so cast dates to VARCHAR in SQL. */
  all<T = Record<string, unknown>>(sql: string, params?: Params): Promise<T[]>;
  /** Column-major result: far cheaper than row objects for wide frames. */
  columns(sql: string, params?: Params): Promise<{ names: string[]; cols: unknown[][] }>;
  /** Bulk insert in table column order. Strings go into DATE columns as YYYY-MM-DD. */
  append(table: string, rows: readonly (readonly unknown[])[]): Promise<void>;
}

function isLockError(err: unknown): boolean {
  const msg = String((err as Error)?.message ?? err);
  return /Could not set lock|Conflicting lock|lock on file|database is locked/i.test(msg);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function toJs(v: unknown): unknown {
  if (typeof v === "bigint") return Number(v);
  if (Array.isArray(v)) return v.map(toJs);
  return v;
}

function makeConn(conn: DuckDBConnection): Conn {
  return {
    async run(sql, params) {
      await conn.run(sql, params);
    },
    async all<T>(sql: string, params?: Params) {
      const reader = await conn.runAndReadAll(sql, params);
      const rows = reader.getRowObjectsJS() as Record<string, unknown>[];
      for (const r of rows) for (const k in r) r[k] = toJs(r[k]);
      return rows as T[];
    },
    async columns(sql, params) {
      const reader = await conn.runAndReadAll(sql, params);
      return { names: reader.columnNames(), cols: reader.getColumnsJS().map((c) => c.map(toJs)) };
    },
    async append(table, rows) {
      if (rows.length === 0) return;
      const appender = await conn.createAppender(table);
      try {
        for (const row of rows) {
          for (let i = 0; i < row.length; i++) {
            const v = row[i];
            if (v === null || v === undefined) appender.appendNull();
            else if (typeof v === "number") appender.appendDouble(v);
            else if (typeof v === "string") appender.appendVarchar(v);
            else if (typeof v === "boolean") appender.appendBoolean(v);
            else if (Array.isArray(v)) appender.appendList(v as DuckDBValue[], appender.columnType(i) as DuckDBListType);
            else appender.appendVarchar(JSON.stringify(v));
          }
          appender.endRow();
        }
        appender.flushSync();
      } finally {
        appender.closeSync();
      }
    },
  };
}

async function createInstance(file: string, readOnly: boolean): Promise<DuckDBInstance> {
  const deadline = Date.now() + S.options.lockTimeoutMs;
  let wait = 100;
  for (;;) {
    try {
      return await DuckDBInstance.create(file, readOnly ? { access_mode: "READ_ONLY" } : {});
    } catch (err) {
      if (!isLockError(err) || Date.now() > deadline) throw err;
      await sleep(wait);
      wait = Math.min(wait * 1.5, 1000);
    }
  }
}

async function openHandle(): Promise<Handle> {
  const file = dbPath();
  const readOnly = S.options.readOnly;
  if (readOnly && !fs.existsSync(file)) {
    throw new Error(`No database at ${file}. Run \`npm run db:import\` (from the old JSON) or \`npm run data:refresh\`.`);
  }
  if (!readOnly && process.env.NODE_TEST_CONTEXT && file === liveDbPath()) {
    // A test that forgot (or lost, after an un-awaited write) its BURRITO_DB
    // must never write the real database.
    throw new Error("tests may only write a throwaway database: set BURRITO_DB to a temp file");
  }
  if (!readOnly) fs.mkdirSync(path.dirname(file), { recursive: true });
  const instance = await createInstance(file, readOnly);
  const conn = await instance.connect();
  // Timestamps (datasets.updated_at, update_runs) are stored in UTC.
  await conn.run("SET TimeZone = 'UTC'");
  const h: Handle = { path: file, readOnly, instance, conn };
  if (!readOnly) {
    await migrate(makeConn(conn));
    if (!S.exitHookInstalled) {
      S.exitHookInstalled = true;
      // Close (and so checkpoint the WAL into the file) however the script ends.
      process.on("exit", () => closeHandleSync());
    }
  } else {
    await assertSchemaCurrent(makeConn(conn), file);
  }
  return h;
}

function closeHandleSync(): void {
  const h = S.handle;
  S.handle = null;
  if (!h) return;
  try {
    h.conn.closeSync();
  } catch {
    /* already closed */
  }
  try {
    h.instance.closeSync();
  } catch {
    /* already closed */
  }
}

async function getHandle(): Promise<Handle> {
  // A changed BURRITO_DB (tests) or mode reopens.
  if (S.handle && (S.handle.path !== dbPath() || S.handle.readOnly !== S.options.readOnly)) closeHandleSync();
  if (S.handle) return S.handle;
  if (!S.opening) {
    S.opening = openHandle().finally(() => {
      S.opening = null;
    });
  }
  S.handle = await S.opening;
  return S.handle;
}

function scheduleIdleClose(): void {
  if (S.options.idleCloseMs === null) return;
  if (S.idleTimer) clearTimeout(S.idleTimer);
  S.idleTimer = setTimeout(() => {
    S.idleTimer = null;
    // Only close when nothing is queued behind the last statement.
    const tail = S.queue;
    void tail.then(() => {
      if (S.queue === tail) closeHandleSync();
    });
  }, S.options.idleCloseMs);
  S.idleTimer.unref?.();
}

/** Runs `fn` with exclusive use of the connection. */
export function exec<T>(fn: (c: Conn) => Promise<T>): Promise<T> {
  if (S.idleTimer) {
    clearTimeout(S.idleTimer);
    S.idleTimer = null;
  }
  const run = S.queue.then(async () => {
    const h = await getHandle();
    return fn(makeConn(h.conn));
  });
  S.queue = run.catch(() => undefined);
  void S.queue.then(scheduleIdleClose);
  return run;
}


/** Called after every committed write in this process (the sync cache drops its copies). */
export function onWrite(fn: () => void): void {
  S.writeListeners.add(fn);
}

/** Runs `fn` inside BEGIN … COMMIT (ROLLBACK on throw). */
export function tx<T>(fn: (c: Conn) => Promise<T>): Promise<T> {
  if (S.options.readOnly) return Promise.reject(new Error("store is read-only in this process"));
  return exec(async (c) => {
    await c.run("BEGIN TRANSACTION");
    try {
      const out = await fn(c);
      await c.run("COMMIT");
      for (const l of S.writeListeners) l();
      return out;
    } catch (err) {
      await c.run("ROLLBACK").catch(() => undefined);
      throw err;
    }
  });
}

export function query<T = Record<string, unknown>>(sql: string, params?: Params): Promise<T[]> {
  return exec((c) => c.all<T>(sql, params));
}

/** Checkpoints and releases the file. Scripts may call it at the end; the exit hook covers the rest. */
export async function closeStore(): Promise<void> {
  await S.queue;
  const h = S.handle;
  if (h && !h.readOnly) await h.conn.run("CHECKPOINT").catch(() => undefined);
  closeHandleSync();
}

/**
 * Lets go of the file once queued statements finish, so the next statement
 * opens it afresh (the server calls this when a refresh swapped the file).
 */
export function reopenStore(): void {
  const tail = S.queue;
  void tail.then(() => {
    if (S.queue === tail) closeHandleSync();
    else reopenStore();
  });
}

// --------------------------------------------------------------- migrations

interface MigrationFile {
  version: number;
  name: string;
  file: string;
}

export function migrationFiles(): MigrationFile[] {
  const dir = migrationsDir();
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d{3}_.+\.sql$/.test(f))
    .sort()
    .map((f) => ({ version: Number(f.slice(0, 3)), name: f, file: path.join(dir, f) }));
}

export function latestSchemaVersion(): number {
  return migrationFiles().at(-1)?.version ?? 0;
}

async function currentVersion(c: Conn): Promise<number> {
  const exists = await c.all<{ n: number }>(
    "SELECT count(*)::INTEGER AS n FROM information_schema.tables WHERE table_name = 'schema_version'",
  );
  if (!exists[0]?.n) return 0;
  const rows = await c.all<{ v: number | null }>("SELECT max(version)::INTEGER AS v FROM schema_version");
  return rows[0]?.v ?? 0;
}

async function migrate(c: Conn): Promise<void> {
  await c.run(
    "CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY, name VARCHAR, applied_at TIMESTAMP DEFAULT current_timestamp)",
  );
  const have = await currentVersion(c);
  for (const m of migrationFiles()) {
    if (m.version <= have) continue;
    const sql = fs.readFileSync(m.file, "utf8");
    await c.run("BEGIN TRANSACTION");
    try {
      await c.run(sql);
      await c.run("INSERT INTO schema_version (version, name) VALUES ($1, $2)", [m.version, m.name]);
      await c.run("COMMIT");
    } catch (err) {
      await c.run("ROLLBACK").catch(() => undefined);
      throw new Error(`migration ${m.name} failed: ${(err as Error).message}`);
    }
  }
}

async function assertSchemaCurrent(c: Conn, file: string): Promise<void> {
  const have = await currentVersion(c);
  const want = latestSchemaVersion();
  if (have < want) {
    throw new Error(
      `${file} is at schema version ${have}, the code expects ${want}. Run any write (e.g. \`npm run db:migrate\`) to upgrade it.`,
    );
  }
}
