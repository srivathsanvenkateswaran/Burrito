/**
 * Read-only SQL over the local database, for people and for the Ask AI
 * agent (its `sql` tool runs this).
 *
 *   npm run sql -- "SELECT date, close, risk FROM asset_metrics WHERE asset_id = 'btc' ORDER BY date DESC LIMIT 5"
 *   node scripts/sql.mts --readonly "DESCRIBE prices"
 *
 * The file is opened read-only with external access disabled (no reading or
 * writing other files, no ATTACH, no extensions), so a query can only look at
 * Burrito's tables. Output is a plain-text table, capped at --max-rows rows
 * (default 200) and about 60 KB.
 *
 * Plain TypeScript with erasable types only, so Node runs it directly.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DuckDBInstance } from "@duckdb/node-api";

const MAX_CHARS = 60_000;

function cell(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(10)));
  if (v instanceof Date) return v.toISOString().slice(0, v.getUTCHours() || v.getUTCMinutes() ? 19 : 10);
  if (typeof v === "object") return JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x));
  return String(v);
}

/** Runs one read-only query; returns the text table, or throws with DuckDB's message. */
export async function runQuery(sql: string, maxRows = 200): Promise<string> {
  const file = process.env.BURRITO_DB || path.join(process.cwd(), "data", "burrito.duckdb");
  if (!fs.existsSync(file)) throw new Error(`no database at ${file}`);
  let instance: DuckDBInstance | null = null;
  for (let attempt = 0; ; attempt++) {
    try {
      instance = await DuckDBInstance.create(file, {
        access_mode: "READ_ONLY",
        enable_external_access: "false",
        autoinstall_known_extensions: "false",
        autoload_known_extensions: "false",
        lock_configuration: "true",
      });
      break;
    } catch (err) {
      // A writer (CLI script) holds the file: wait a little.
      if (attempt >= 20 || !/lock/i.test(String(err))) throw err;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  const conn = await instance.connect();
  try {
    const reader = await conn.runAndReadUntil(sql, maxRows + 1);
    const names = reader.columnNames();
    const rows = reader.getRowsJS().map((r) => r.map(cell));
    const more = rows.length > maxRows;
    const shown = rows.slice(0, maxRows);
    const widths = names.map((n, i) => Math.min(40, Math.max(n.length, ...shown.map((r) => r[i].length))));
    const line = (cells: string[]) =>
      cells.map((c, i) => (c.length > 40 ? `${c.slice(0, 39)}…` : c.padEnd(widths[i]))).join(" | ").trimEnd();
    let out = [line(names), widths.map((w) => "-".repeat(w)).join("-|-"), ...shown.map(line)].join("\n");
    if (out.length > MAX_CHARS) out = `${out.slice(0, MAX_CHARS)}\n… (output truncated; select fewer columns or rows)`;
    return `${out}\n(${shown.length} row${shown.length === 1 ? "" : "s"}${more ? ", more not shown; add LIMIT/WHERE or --max-rows" : ""})`;
  } finally {
    conn.closeSync();
    instance.closeSync();
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((a) => a !== "--readonly");
  const maxIdx = args.indexOf("--max-rows");
  const maxRows = maxIdx >= 0 ? Number(args.splice(maxIdx, 2)[1]) : 200;
  const sql = args.join(" ").trim();
  if (!sql) {
    console.error('usage: node scripts/sql.mts "SELECT …"  (tables: SHOW TABLES; columns: DESCRIBE <table>)');
    process.exit(2);
  }
  try {
    process.stdout.write(`${await runQuery(sql, maxRows)}\n`);
  } catch (err) {
    console.error(`SQL error: ${(err as Error).message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) void main();
