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
