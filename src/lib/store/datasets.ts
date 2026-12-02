/**
 * Datasets: the logical units the code reads and writes — what used to be one
 * JSON file each. A dataset key is that file's old path without `.json`
 * (`raw/btc/daily`, `raw/fred/dgs10`, `metrics/eth/ta`, `metrics/comparisons`).
 *
 * `loadDataset(key)` returns exactly the object the JSON file held, rebuilt
 * from the normalised tables; `saveDataset(key, value)` replaces the dataset
 * from such an object. Fetchers that only add days use the incremental
 * helpers in prices.ts / observations.ts instead.
 *
 *   raw/<asset>/daily          → prices (+ assets)
 *   raw/universe/top           → universe_snapshots
 *   raw/sec/shares             → observations 'sec:shares:<id>'
 *   raw/…  (everything else)   → series + observations, one series per value field
 *   metrics/… listed in frames → that typed table
 *   metrics/… (the rest)       → blobs (JSON kept whole)
 */
import { exec, tx, type Conn } from "./db";
import { FRAMES, frameForKey, snake, type FrameSpec } from "./frames";
import { dateKeyFor, seriesDefFor } from "./seriesIds";

export type DatasetKind = "prices" | "series" | "frame" | "blob" | "universe" | "shares";

export interface DatasetInfo {
  key: string;
  kind: DatasetKind;
  entity: string | null;
  rowCount: number;
  firstDate: string | null;
  lastDate: string | null;
  updatedAt: string | null;
  meta: Record<string, unknown>;
}

type Obj = Record<string, unknown>;
type PriceSource = string | ((row: Obj) => string);

export function kindForKey(key: string): DatasetKind {
  if (/^raw\/[a-z0-9]+\/daily$/.test(key)) return "prices";
  if (key === "raw/universe/top") return "universe";
  if (key === "raw/sec/shares") return "shares";
  if (key.startsWith("raw/")) return "series";
  if (frameForKey(key)) return "frame";
  return "blob";
}

/** Price fields in file order: JSON key → SQL column. */
export const PRICE_FIELDS: [string, string][] = [
  ["open", "open"],
  ["high", "high"],
  ["low", "low"],
  ["close", "close"],
  ["volumeUsd", "volume_usd"],
  ["adjClose", "adj_close"],
  ["volume", "volume"],
];

const DAY = "strftime(date, '%Y-%m-%d')";

function headerOf(value: Obj, rowsKey: string | null = "rows"): Obj {
  if (!rowsKey) return {};
  const h: Obj = {};
  for (const [k, v] of Object.entries(value)) if (k !== rowsKey) h[k] = v;
  return h;
}

function fieldsOf(rows: Obj[], skip: string[]): { fields: string[]; sparse: boolean } {
  const seen = new Set<string>();
  const fields: string[] = [];
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      if (skip.includes(k) || seen.has(k)) continue;
      seen.add(k);
      fields.push(k);
    }
  }
  const sparse = rows.some((r) => fields.some((f) => !(f in r)));
  return { fields, sparse };
}

const tableColumnCache = new Map<string, string[]>();

async function tableColumns(c: Conn, table: string): Promise<string[]> {
  const hit = tableColumnCache.get(table);
  if (hit) return hit;
  const rows = await c.all<{ name: string }>(
    "SELECT column_name AS name FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position",
    [table],
  );
  const cols = rows.map((r) => r.name);
  if (!cols.length) throw new Error(`no table ${table}`);
  tableColumnCache.set(table, cols);
  return cols;
}

async function writeCatalog(
  c: Conn,
  key: string,
  kind: DatasetKind,
  entity: string | null,
  columns: unknown,
  meta: Obj,
  stats: { rowCount: number; firstDate: string | null; lastDate: string | null },
): Promise<void> {
  await c.run(
    `INSERT OR REPLACE INTO datasets (key, kind, entity, columns, meta, row_count, first_date, last_date, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, current_timestamp)`,
    [
      key,
      kind,
      entity,
      columns === null ? null : JSON.stringify(columns),
      JSON.stringify(meta),
      stats.rowCount,
      stats.firstDate,
      stats.lastDate,
    ],
  );
}

function dateStats(dates: string[]): { rowCount: number; firstDate: string | null; lastDate: string | null } {
  let first: string | null = null;
  let last: string | null = null;
  for (const d of dates) {
    if (first === null || d < first) first = d;
    if (last === null || d > last) last = d;
  }
  return { rowCount: dates.length, firstDate: first, lastDate: last };
}

interface CatalogRow {
  key: string;
  kind: DatasetKind;
  entity: string | null;
  columns: string | null;
  meta: string | null;
}

async function catalogRow(c: Conn, key: string): Promise<CatalogRow | null> {
  const rows = await c.all<CatalogRow>(
    "SELECT key, kind, entity, columns::VARCHAR AS columns, meta::VARCHAR AS meta FROM datasets WHERE key = $1",
    [key],
  );
  return rows[0] ?? null;
}

const parse = (s: string | null): Obj => (s ? (JSON.parse(s) as Obj) : {});

// ------------------------------------------------------------------ prices

export function defaultPriceSource(assetId: string, row: Obj): string {
  void assetId;
  return typeof row.source === "string" ? row.source : "unknown";
}

async function writePrices(c: Conn, key: string, assetId: string, value: Obj, source?: PriceSource): Promise<void> {
  const rows = (value.rows as Obj[]) ?? [];
  const header = headerOf(value);
  await c.run("DELETE FROM prices WHERE asset_id = $1", [assetId]);
  const srcOf = (r: Obj) =>
    typeof source === "function" ? source(r) : (source ?? defaultPriceSource(assetId, r));
  await c.append(
    "prices",
    rows.map((r) => [
      assetId,
      r.date,
      r.open ?? null,
      r.high ?? null,
      r.low ?? null,
      r.close,
      r.adjClose ?? null,
      r.volume ?? null,
      r.volumeUsd ?? null,
      srcOf(r),
    ]),
  );
  await c.run(
    `INSERT INTO assets (asset_id, symbol, quote_ccy, listed_at)
     VALUES ($1, $2, $3, $4::DATE)
     ON CONFLICT (asset_id) DO UPDATE SET quote_ccy = excluded.quote_ccy, listed_at = excluded.listed_at`,
    [assetId, (header.asset as string) ?? assetId.toUpperCase(), (header.quote as string) ?? null, (rows[0]?.date as string) ?? null],
  );
  await writeCatalog(c, key, "prices", assetId, null, header, dateStats(rows.map((r) => r.date as string)));
}

/** Price rows in file shape: absent fields stay absent (close-only history rows have no volume). */
export async function readPriceRows(
  c: Conn,
  assetId: string,
  range: { from?: string; to?: string } = {},
): Promise<Obj[]> {
  const where = ["asset_id = $1"];
  const params: string[] = [assetId];
  if (range.from) {
    params.push(range.from);
    where.push(`date >= $${params.length}::DATE`);
  }
  if (range.to) {
    params.push(range.to);
    where.push(`date <= $${params.length}::DATE`);
  }
  const { cols } = await c.columns(
    `SELECT ${DAY} AS date, ${PRICE_FIELDS.map(([, col]) => col).join(", ")}
     FROM prices WHERE ${where.join(" AND ")} ORDER BY date`,
    params,
  );
  const n = cols[0]?.length ?? 0;
  const out: Obj[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const r: Obj = { date: cols[0][i] };
    for (let j = 0; j < PRICE_FIELDS.length; j++) {
      const v = cols[j + 1][i];
      if (v !== null && v !== undefined) r[PRICE_FIELDS[j][0]] = v;
    }
    out[i] = r;
  }
  return out;
}

async function readPrices(c: Conn, cat: CatalogRow, assetId: string): Promise<Obj> {
  const rows = await readPriceRows(c, assetId);
  return { ...parse(cat.meta), rows };
}

// ------------------------------------------------------------------ series

interface SeriesColumns {
  dateKey: "date" | "month";
  fields: { field: string; series: string }[];
}

async function upsertSeriesDefs(c: Conn, key: string, header: Obj, fields: string[]): Promise<SeriesColumns> {
  const dateKey = dateKeyFor(key);
  const out: SeriesColumns = { dateKey, fields: [] };
  for (const field of fields) {
    const d = seriesDefFor(key, header, field);
    await c.run(
      `INSERT OR REPLACE INTO series (series_id, provider, provider_key, name, unit, frequency, meta)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [d.seriesId, d.provider, d.providerKey, d.name, d.unit, d.frequency, JSON.stringify({ dataset: key, field })],
    );
    out.fields.push({ field, series: d.seriesId });
  }
  return out;
}

function obsDate(dateKey: "date" | "month", v: unknown): string {
  return dateKey === "month" ? `${v as string}-01` : (v as string);
}

async function writeSeries(c: Conn, key: string, value: Obj, source?: string): Promise<void> {
  const rows = (value.rows as Obj[]) ?? [];
  const header = headerOf(value);
  const dateKey = dateKeyFor(key);
  const { fields } = fieldsOf(rows, [dateKey]);
  const prev = await catalogRow(c, key);
  const prevFields = prev ? ((parse(prev.columns) as unknown as SeriesColumns).fields ?? []) : [];
  const columns = await upsertSeriesDefs(c, key, header, fields);
  const ids = [...new Set([...columns.fields.map((f) => f.series), ...prevFields.map((f) => f.series)])];
  if (ids.length) {
    await c.run(`DELETE FROM observations WHERE series_id IN (${ids.map((_, i) => `$${i + 1}`).join(", ")})`, ids);
  }
  const provider = new Map(columns.fields.map((f) => [f.series, f.series.split(":")[0]]));
  const obs: unknown[][] = [];
  for (const r of rows) {
    const d = obsDate(dateKey, r[dateKey]);
    for (const f of columns.fields) {
      if (!(f.field in r)) continue;
      obs.push([f.series, d, r[f.field] ?? null, source ?? provider.get(f.series)]);
    }
  }
  await c.append("observations", obs);
  await writeCatalog(c, key, "series", null, columns, header, dateStats(rows.map((r) => obsDate(dateKey, r[dateKey]))));
}

async function readSeries(c: Conn, cat: CatalogRow): Promise<Obj> {
  const columns = parse(cat.columns) as unknown as SeriesColumns;
  const ids = columns.fields.map((f) => f.series);
  const fieldOf = new Map(columns.fields.map((f) => [f.series, f.field]));
  const rows: Obj[] = [];
  if (ids.length) {
    const { cols } = await c.columns(
      `SELECT ${DAY} AS date, series_id, value FROM observations
       WHERE series_id IN (${ids.map((_, i) => `$${i + 1}`).join(", ")}) ORDER BY date`,
      ids,
    );
    const [dates, sids, values] = cols as [string[], string[], (number | null)[]];
    let cur: Obj | null = null;
    let curDate = "";
    for (let i = 0; i < dates.length; i++) {
      if (cur === null || dates[i] !== curDate) {
        curDate = dates[i];
        cur = { [columns.dateKey]: columns.dateKey === "month" ? curDate.slice(0, 7) : curDate };
        for (const f of columns.fields) cur[f.field] = null;
        rows.push(cur);
      }
      cur[fieldOf.get(sids[i])!] = values[i];
    }
  }
  return { ...parse(cat.meta), rows };
}

// ------------------------------------------------------------------ frames

async function writeFrame(c: Conn, key: string, spec: FrameSpec, assetId: string | null, value: unknown): Promise<void> {
  const rows = (spec.rowsKey ? ((value as Obj)[spec.rowsKey] as Obj[]) : (value as Obj[])) ?? [];
  const header = spec.rowsKey ? headerOf(value as Obj, spec.rowsKey) : {};
  const { fields, sparse } = fieldsOf(rows, []);
  const tableCols = await tableColumns(c, spec.table);
  const colToField = new Map(fields.map((f) => [snake(f), f]));
  for (const [col, field] of colToField) {
    if (!tableCols.includes(col)) {
      throw new Error(`${key}: field "${field}" has no column ${spec.table}.${col}; add a migration`);
    }
  }
  if (spec.perAsset) await c.run(`DELETE FROM ${spec.table} WHERE asset_id = $1`, [assetId]);
  else await c.run(`DELETE FROM ${spec.table}`);
  await c.append(
    spec.table,
    rows.map((r) =>
      tableCols.map((col) => {
        if (col === "asset_id") return assetId;
        const f = colToField.get(col);
        return f === undefined ? null : (r[f] ?? null);
      }),
    ),
  );
  const dates = rows.map((r) => (typeof r.date === "string" ? r.date : `${r.year}-${String(r.month).padStart(2, "0")}`));
  await writeCatalog(c, key, "frame", assetId, { table: spec.table, fields, sparse }, header, dateStats(dates));
}

export async function readFrameRows(
  c: Conn,
  spec: FrameSpec,
  assetId: string | null,
  fields: string[],
  sparse = false,
): Promise<Obj[]> {
  const select = fields.map((f) => (f === "date" ? `${DAY} AS date` : `"${snake(f)}"`)).join(", ");
  const { cols } = await c.columns(
    `SELECT ${select} FROM ${spec.table} ${spec.perAsset ? "WHERE asset_id = $1" : ""} ORDER BY ${spec.orderBy}`,
    spec.perAsset ? [assetId] : [],
  );
  const n = cols[0]?.length ?? 0;
  const rows: Obj[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const r: Obj = {};
    for (let j = 0; j < fields.length; j++) {
      const v = cols[j][i];
      if (sparse && (v === null || v === undefined)) continue;
      r[fields[j]] = v;
    }
    rows[i] = r;
  }
  return rows;
}

async function readFrame(c: Conn, cat: CatalogRow): Promise<unknown> {
  const columns = parse(cat.columns) as { table: string; fields: string[]; sparse?: boolean };
  const spec = FRAMES[columns.table];
  const rows = await readFrameRows(c, spec, cat.entity, columns.fields, !!columns.sparse);
  return spec.rowsKey ? { ...parse(cat.meta), [spec.rowsKey]: rows } : rows;
}

// ------------------------------------------------------------------- blobs

async function writeBlob(c: Conn, key: string, value: unknown): Promise<void> {
  await c.run("INSERT OR REPLACE INTO blobs (key, json, updated_at) VALUES ($1, $2, current_timestamp)", [
    key,
    JSON.stringify(value),
  ]);
  const entity = /^metrics\/([a-z0-9-]+)\//.exec(key)?.[1] ?? null;
  await writeCatalog(c, key, "blob", entity, null, {}, { rowCount: 1, firstDate: null, lastDate: null });
}

async function readBlob(c: Conn, key: string): Promise<unknown> {
  const rows = await c.all<{ json: string }>("SELECT json::VARCHAR AS json FROM blobs WHERE key = $1", [key]);
  return rows[0] ? JSON.parse(rows[0].json) : null;
}

// ---------------------------------------------------------------- universe

type UniverseRow = [string, [string, number | null, number | null][]];

async function writeUniverse(c: Conn, key: string, value: Obj): Promise<void> {
  const rows = (value.rows as UniverseRow[]) ?? [];
  await c.run("DELETE FROM universe_snapshots");
  const out: unknown[][] = [];
  for (const [date, coins] of rows) coins.forEach(([id, p, m], i) => out.push([date, i + 1, id, p, m]));
  await c.append("universe_snapshots", out);
  await writeCatalog(c, key, "universe", null, null, headerOf(value), dateStats(rows.map((r) => r[0])));
}

async function readUniverse(c: Conn, cat: CatalogRow): Promise<Obj> {
  const { cols } = await c.columns(
    `SELECT ${DAY} AS date, coin_id, price_usd, mcap_usd_millions FROM universe_snapshots ORDER BY date, rank`,
  );
  const [dates, ids, prices, mcaps] = cols as [string[], string[], (number | null)[], (number | null)[]];
  const rows: UniverseRow[] = [];
  let cur: UniverseRow | null = null;
  for (let i = 0; i < dates.length; i++) {
    if (!cur || cur[0] !== dates[i]) {
      cur = [dates[i], []];
      rows.push(cur);
    }
    cur[1].push([ids[i], prices[i], mcaps[i]]);
  }
  return { ...parse(cat.meta), rows };
}

// ------------------------------------------------------------------ shares

interface ShareEntry {
  shares: number;
  asOf: string;
  source: string;
  /** Any further per-filer facts (adrRatio) ride along in series.meta.extra. */
  [extra: string]: unknown;
}

async function writeShares(c: Conn, key: string, value: Obj): Promise<void> {
  const byId = (value.byId as Record<string, ShareEntry>) ?? {};
  const ids = Object.keys(byId);
  for (const id of ids) {
    const e = byId[id];
    const extra: Obj = {};
    for (const [k, v] of Object.entries(e)) if (k !== "shares" && k !== "asOf" && k !== "source") extra[k] = v;
    const sid = `sec:shares:${id}`;
    await c.run(
      `INSERT OR REPLACE INTO series (series_id, provider, provider_key, name, unit, frequency, meta)
       VALUES ($1, 'sec', $2, $3, 'shares', 'quarterly', $4)`,
      [sid, id, `${id} shares outstanding`, JSON.stringify({ dataset: key, extra })],
    );
    await c.run("INSERT OR REPLACE INTO observations (series_id, date, value, source) VALUES ($1, $2::DATE, $3, $4)", [
      sid,
      e.asOf,
      e.shares,
      e.source,
    ]);
  }
  const meta = headerOf(value, "byId");
  await writeCatalog(c, key, "shares", null, { ids }, meta, dateStats(ids.map((id) => byId[id].asOf)));
}

async function readShares(c: Conn, cat: CatalogRow): Promise<Obj> {
  const { ids } = parse(cat.columns) as { ids: string[] };
  const rows = await c.all<{ sid: string; date: string; value: number; source: string; meta: string | null }>(
    `SELECT o.series_id AS sid, strftime(o.date, '%Y-%m-%d') AS date, o.value, o.source, s.meta::VARCHAR AS meta
     FROM observations o JOIN series s USING (series_id)
     WHERE o.series_id LIKE 'sec:shares:%'
     QUALIFY row_number() OVER (PARTITION BY o.series_id ORDER BY o.date DESC) = 1`,
  );
  const latest = new Map(rows.map((r) => [r.sid.slice("sec:shares:".length), r]));
  const byId: Record<string, ShareEntry> = {};
  for (const id of ids) {
    const r = latest.get(id);
    if (!r) continue;
    const extra = (parse(r.meta).extra as Obj | undefined) ?? {};
    byId[id] = { shares: r.value, asOf: r.date, source: r.source, ...extra };
  }
  return { ...parse(cat.meta), byId };
}

// ----------------------------------------------------------------- public

export interface SaveOptions {
  /** Price/observation `source`; defaults to the series provider (or the row's own `source`). */
  source?: PriceSource;
}

async function saveIn(c: Conn, key: string, raw: unknown, opts: SaveOptions = {}): Promise<void> {
  // Store exactly what the JSON file would have held: undefined fields drop
  // out and non-finite numbers become null, as JSON.stringify did on write.
  const value = JSON.parse(JSON.stringify(raw)) as unknown;
  const kind = kindForKey(key);
  switch (kind) {
    case "prices":
      return writePrices(c, key, key.split("/")[1], value as Obj, opts.source);
    case "series":
      return writeSeries(c, key, value as Obj, typeof opts.source === "string" ? opts.source : undefined);
    case "frame": {
      const f = frameForKey(key)!;
      return writeFrame(c, key, f.spec, f.assetId, value);
    }
    case "universe":
      return writeUniverse(c, key, value as Obj);
    case "shares":
      return writeShares(c, key, value as Obj);
    case "blob":
      return writeBlob(c, key, value);
  }
}

/** Replaces a whole dataset from its file-shaped object, in one transaction. */
export function saveDataset(key: string, value: unknown, opts: SaveOptions = {}): Promise<void> {
  return tx((c) => saveIn(c, key, value, opts));
}

/** Several datasets in one transaction (a compute step's outputs land together or not at all). */
export function saveDatasets(entries: [string, unknown][], opts: SaveOptions = {}): Promise<void> {
  return tx(async (c) => {
    for (const [key, value] of entries) await saveIn(c, key, value, opts);
  });
}

export async function loadDatasetIn(c: Conn, key: string): Promise<unknown | null> {
  const cat = await catalogRow(c, key);
  if (!cat) return null;
  switch (cat.kind) {
    case "prices":
      return readPrices(c, cat, cat.entity!);
    case "series":
      return readSeries(c, cat);
    case "frame":
      return readFrame(c, cat);
    case "universe":
      return readUniverse(c, cat);
    case "shares":
      return readShares(c, cat);
    case "blob":
      return readBlob(c, key);
  }
}

/** The file-shaped object for `key`, or null when the dataset doesn't exist. */
export function loadDataset<T = unknown>(key: string): Promise<T | null> {
  return exec((c) => loadDatasetIn(c, key)) as Promise<T | null>;
}

/** Several datasets on one connection turn. */
export function loadDatasets(keys: string[]): Promise<Map<string, unknown | null>> {
  return exec(async (c) => {
    const out = new Map<string, unknown | null>();
    for (const k of keys) out.set(k, await loadDatasetIn(c, k));
    return out;
  });
}

export async function deleteDataset(key: string): Promise<void> {
  await tx(async (c) => {
    const cat = await catalogRow(c, key);
    if (!cat) return;
    if (cat.kind === "prices") await c.run("DELETE FROM prices WHERE asset_id = $1", [cat.entity]);
    else if (cat.kind === "blob") await c.run("DELETE FROM blobs WHERE key = $1", [key]);
    else if (cat.kind === "frame") {
      const spec = FRAMES[(parse(cat.columns) as { table: string }).table];
      if (spec.perAsset) await c.run(`DELETE FROM ${spec.table} WHERE asset_id = $1`, [cat.entity]);
      else await c.run(`DELETE FROM ${spec.table}`);
    } else if (cat.kind === "series") {
      const ids = (parse(cat.columns) as unknown as SeriesColumns).fields.map((f) => f.series);
      if (ids.length) {
        await c.run(`DELETE FROM observations WHERE series_id IN (${ids.map((_, i) => `$${i + 1}`).join(", ")})`, ids);
      }
    } else if (cat.kind === "universe") await c.run("DELETE FROM universe_snapshots");
    await c.run("DELETE FROM datasets WHERE key = $1", [key]);
  });
}

export async function listDatasets(prefix = ""): Promise<DatasetInfo[]> {
  const rows = await exec((c) =>
    c.all<{
      key: string;
      kind: DatasetKind;
      entity: string | null;
      row_count: number;
      first_date: string | null;
      last_date: string | null;
      updated_at: string | null;
      meta: string | null;
    }>(
      `SELECT key, kind, entity, row_count, first_date, last_date, updated_at::VARCHAR AS updated_at, meta::VARCHAR AS meta
       FROM datasets WHERE starts_with(key, $1) ORDER BY key`,
      [prefix],
    ),
  );
  return rows.map((r) => ({
    key: r.key,
    kind: r.kind,
    entity: r.entity,
    rowCount: r.row_count,
    firstDate: r.first_date,
    lastDate: r.last_date,
    updatedAt: r.updated_at,
    meta: parse(r.meta),
  }));
}

/** All dataset keys (the sync cache uses this as its catalog). */
export async function datasetKeys(): Promise<string[]> {
  const rows = await exec((c) => c.all<{ key: string }>("SELECT key FROM datasets ORDER BY key"));
  return rows.map((r) => r.key);
}

/** Recomputes a dataset's catalog stats after incremental writes. */
export async function refreshDatasetStats(c: Conn, key: string, metaPatch: Obj = {}): Promise<void> {
  const cat = await catalogRow(c, key);
  if (!cat) return;
  let stats: { n: number; a: string | null; b: string | null } | undefined;
  if (cat.kind === "prices") {
    [stats] = await c.all(
      `SELECT count(*)::INTEGER AS n, ${DAY.replace("date", "min(date)")} AS a, ${DAY.replace("date", "max(date)")} AS b
       FROM prices WHERE asset_id = $1`,
      [cat.entity],
    );
  } else if (cat.kind === "series") {
    const ids = (parse(cat.columns) as unknown as SeriesColumns).fields.map((f) => f.series);
    if (ids.length) {
      [stats] = await c.all(
        `SELECT count(DISTINCT date)::INTEGER AS n, ${DAY.replace("date", "min(date)")} AS a, ${DAY.replace("date", "max(date)")} AS b
         FROM observations WHERE series_id IN (${ids.map((_, i) => `$${i + 1}`).join(", ")})`,
        ids,
      );
    }
  }
  const meta = { ...parse(cat.meta), ...metaPatch };
  await c.run(
    `UPDATE datasets SET meta = $2, row_count = coalesce($3, row_count), first_date = coalesce($4, first_date),
       last_date = coalesce($5, last_date), updated_at = current_timestamp WHERE key = $1`,
    [key, JSON.stringify(meta), stats?.n ?? null, stats?.a ?? null, stats?.b ?? null],
  );
}

export { catalogRow };
