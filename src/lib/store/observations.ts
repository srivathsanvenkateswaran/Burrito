/**
 * Single-value series, incrementally. A "series dataset" (raw/fred/dgs10,
 * raw/derivs/long-short-btc …) is one or more series sharing a date axis;
 * `upsertSeriesRows` merges file-shaped rows into it by date and leaves
 * older days alone, `getObservations` reads one series directly.
 */
import { exec, tx } from "./db";
import { catalogRow, refreshDatasetStats, saveDataset } from "./datasets";
import { dateKeyFor, seriesDefFor } from "./seriesIds";

type Obj = Record<string, unknown>;

export interface Observation {
  date: string;
  value: number | null;
}

export function getObservations(seriesId: string, range: { from?: string; to?: string } = {}): Promise<Observation[]> {
  const where = ["series_id = $1"];
  const params: string[] = [seriesId];
  if (range.from) {
    params.push(range.from);
    where.push(`date >= $${params.length}::DATE`);
  }
  if (range.to) {
    params.push(range.to);
    where.push(`date <= $${params.length}::DATE`);
  }
  return exec((c) =>
    c.all<Observation>(
      `SELECT strftime(date, '%Y-%m-%d') AS date, value FROM observations WHERE ${where.join(" AND ")} ORDER BY date`,
      params,
    ),
  );
}

/** Last date with any value in a series dataset (raw/fred/dgs10), or null. */
export async function lastSeriesDate(datasetKey: string): Promise<string | null> {
  const rows = await exec((c) =>
    c.all<{ d: string | null }>("SELECT last_date AS d FROM datasets WHERE key = $1", [datasetKey]),
  );
  const d = rows[0]?.d ?? null;
  return d && dateKeyFor(datasetKey) === "month" ? d.slice(0, 7) : d;
}

/**
 * Merges rows into a series dataset by date (creating it if needed): rows on
 * stored dates replace them, new dates are added, everything else stays.
 * `header` patches the dataset header (updatedAt, unit …).
 */
export async function upsertSeriesRows(
  datasetKey: string,
  rows: Obj[],
  header: Obj = {},
  source?: string,
): Promise<{ added: number; updated: number }> {
  const existing = await exec((c) => catalogRow(c, datasetKey));
  if (!existing) {
    await saveDataset(datasetKey, { ...header, rows }, source ? { source } : {});
    return { added: rows.length, updated: 0 };
  }
  const dateKey = dateKeyFor(datasetKey);
  return tx(async (c) => {
    const meta = JSON.parse(
      (await c.all<{ m: string }>("SELECT meta::VARCHAR AS m FROM datasets WHERE key = $1", [datasetKey]))[0].m,
    ) as Obj;
    const columns = JSON.parse(
      (await c.all<{ m: string }>("SELECT columns::VARCHAR AS m FROM datasets WHERE key = $1", [datasetKey]))[0].m,
    ) as { dateKey: string; fields: { field: string; series: string }[] };
    // New value fields get their own series.
    const known = new Set(columns.fields.map((f) => f.field));
    for (const r of rows) {
      for (const k of Object.keys(r)) {
        if (k === dateKey || known.has(k)) continue;
        const d = seriesDefFor(datasetKey, { ...meta, ...header }, k);
        await c.run(
          `INSERT OR REPLACE INTO series (series_id, provider, provider_key, name, unit, frequency, meta)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [d.seriesId, d.provider, d.providerKey, d.name, d.unit, d.frequency, JSON.stringify({ dataset: datasetKey, field: k })],
        );
        columns.fields.push({ field: k, series: d.seriesId });
        known.add(k);
      }
    }
    const toDate = (v: unknown) => (dateKey === "month" ? `${v as string}-01` : (v as string));
    const ids = columns.fields.map((f) => f.series);
    const stored = new Set(
      (
        await c.all<{ d: string }>(
          `SELECT DISTINCT strftime(date, '%Y-%m-%d') AS d FROM observations WHERE series_id IN (${ids
            .map((_, i) => `$${i + 1}`)
            .join(", ")})`,
          ids,
        )
      ).map((r) => r.d),
    );
    let updated = 0;
    const obs: unknown[][] = [];
    for (const r of rows) {
      const d = toDate(r[dateKey]);
      if (stored.has(d)) updated++;
      for (const f of columns.fields) {
        if (!(f.field in r)) continue;
        obs.push([f.series, d, r[f.field] ?? null, source ?? f.series.split(":")[0]]);
      }
    }
    await c.run("CREATE OR REPLACE TEMP TABLE _obs_in AS SELECT * FROM observations LIMIT 0");
    await c.append("_obs_in", obs);
    await c.run("INSERT OR REPLACE INTO observations SELECT * FROM _obs_in");
    await c.run("DROP TABLE _obs_in");
    await c.run("UPDATE datasets SET columns = $2 WHERE key = $1", [datasetKey, JSON.stringify(columns)]);
    await refreshDatasetStats(c, datasetKey, { ...header, updatedAt: (header.updatedAt as string) ?? new Date().toISOString() });
    return { added: rows.length - updated, updated };
  });
}
