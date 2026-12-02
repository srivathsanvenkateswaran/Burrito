/**
 * World Bank Pink Sheet parsing for the long gold and silver monthly series
 * (see scripts/fetch-metals-history.ts for provenance).
 */
import { readSheet, type Cell } from "./xlsx";
import type { MonthClose } from "./metals";

/** "1971M08" → "1971-08"; null for anything else. */
export function pinkSheetMonth(label: Cell): string | null {
  const m = typeof label === "string" ? /^(\d{4})M(\d{2})$/.exec(label.trim()) : null;
  return m ? `${m[1]}-${m[2]}` : null;
}

/**
 * One commodity column of the Pink Sheet's "Monthly Prices" sheet. The
 * header row is the first one whose cells include `column` exactly; data
 * rows are those whose first cell is a `YYYYMmm` label. Blank and
 * non-numeric cells ("…") are skipped.
 */
export function monthlyColumn(grid: Cell[][], column: string): MonthClose[] {
  const headerRow = grid.findIndex((row) => row.some((c) => typeof c === "string" && c.trim() === column));
  if (headerRow === -1) throw new Error(`pink sheet: no "${column}" column`);
  const col = grid[headerRow].findIndex((c) => typeof c === "string" && c.trim() === column);
  const out: MonthClose[] = [];
  for (const row of grid.slice(headerRow + 1)) {
    const month = pinkSheetMonth(row[0] ?? null);
    const v = row[col];
    if (!month || typeof v !== "number" || !Number.isFinite(v) || v <= 0) continue;
    out.push({ month, close: Number(v.toPrecision(6)) });
  }
  return out;
}

export function pinkSheetSeries(xlsx: Buffer, column: string): MonthClose[] {
  return monthlyColumn(readSheet(xlsx, "Monthly Prices"), column);
}

/** Binary GET with a plain UA and a 60 s timeout. */
export async function fetchWithUa(url: string): Promise<Buffer> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (burrito)" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

// ------------------------------------------------- Bundesbank daily gold

/** Troy ounces in one kilogram. */
export const TROY_OZ_PER_KG = 32.1507466;

export interface DatedValue {
  date: string;
  value: number;
}

/**
 * Parse a Bundesbank SDMX-CSV export (`format=sdmx_csv`): the TIME_PERIOD and
 * OBS_VALUE columns, skipping "." (no observation). Header names locate the
 * columns, so added metadata columns don't break the parser.
 */
export function parseBundesbankCsv(text: string): DatedValue[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return [];
  const header = lines[0].split(",");
  const iDate = header.indexOf("TIME_PERIOD");
  const iValue = header.indexOf("OBS_VALUE");
  if (iDate === -1 || iValue === -1) throw new Error("bundesbank: TIME_PERIOD/OBS_VALUE columns not found");
  const out: DatedValue[] = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(",");
    const date = cells[iDate];
    const value = Number(cells[iValue]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || cells[iValue] === "." || !Number.isFinite(value) || value <= 0) continue;
    out.push({ date, value });
  }
  return out;
}

/**
 * USD per troy ounce from the Frankfurt fixing (DEM per kg) and the Frankfurt
 * USD rate (DEM per USD), on the dates both were quoted.
 */
export function goldUsdPerOz(goldDemPerKg: DatedValue[], demPerUsd: DatedValue[]): DatedValue[] {
  const fx = new Map(demPerUsd.map((r) => [r.date, r.value]));
  const out: DatedValue[] = [];
  for (const g of goldDemPerKg) {
    const rate = fx.get(g.date);
    if (!rate) continue;
    out.push({ date: g.date, value: Number((g.value / rate / TROY_OZ_PER_KG).toPrecision(6)) });
  }
  return out;
}

/** Monthly mean of a daily series, keyed YYYY-MM. */
export function monthlyMeans(rows: { date: string; value: number }[]): Map<string, number> {
  const acc = new Map<string, { sum: number; n: number }>();
  for (const r of rows) {
    const k = r.date.slice(0, 7);
    const a = acc.get(k) ?? { sum: 0, n: 0 };
    a.sum += r.value;
    a.n += 1;
    acc.set(k, a);
  }
  return new Map([...acc].map(([k, a]) => [k, a.sum / a.n]));
}

/**
 * Median of daily-series monthly mean ÷ reference monthly value over the
 * months both cover: how far a daily source sits from a common monthly
 * yardstick (1.0 = same level). Null when they share no month.
 */
export function levelVsReference(rows: { date: string; value: number }[], reference: MonthClose[]): number | null {
  const means = monthlyMeans(rows);
  const ratios = reference.flatMap((m) => {
    const mean = means.get(m.month);
    return mean === undefined ? [] : [mean / m.close];
  });
  if (ratios.length === 0) return null;
  ratios.sort((a, b) => a - b);
  const mid = Math.floor(ratios.length / 2);
  return ratios.length % 2 ? ratios[mid] : (ratios[mid - 1] + ratios[mid]) / 2;
}

/**
 * Prepend close-only history rows dated before the first row of `recent`.
 * History rows get open = high = low = close and zero volume (a close-only
 * source, like the pre-2017 BTC rows); `recent` is kept untouched.
 */
export function prependHistory<T extends { date: string; close: number }>(
  history: DatedValue[],
  recent: T[],
): (T | { date: string; open: number; high: number; low: number; close: number; volumeUsd: number })[] {
  const first = recent[0]?.date ?? "9999-12-31";
  const older = history
    .filter((h) => h.date < first)
    .map((h) => ({ date: h.date, open: h.value, high: h.value, low: h.value, close: h.value, volumeUsd: 0 }));
  return [...older, ...recent];
}
