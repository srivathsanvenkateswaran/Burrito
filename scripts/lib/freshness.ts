/**
 * Staleness guard for the daily data job. A fetcher that logs and skips
 * (update-assets on HTTP 451, a Yahoo outage) leaves the job green while a
 * series quietly stops; this compares each series' last date against a
 * reference date and reports anything too far behind.
 */
import type { AssetClass, AssetDef } from "./assets";

const DAY_MS = 86_400_000;

/**
 * Allowed lag in calendar days. Crypto trades every day, so 4 days means
 * several consecutive missed runs. Exchange-listed series skip weekends and
 * holidays (Fri close → Wed with a Mon/Tue holiday is 5 days).
 */
export const MAX_LAG_DAYS: Record<AssetClass, number> = {
  crypto: 4,
  equity: 5,
  index: 5,
  stablecoin: 4,
  commodity: 5,
  fx: 5,
};

/** Per-asset exceptions. KRX closes for up to a week over Chuseok/Seollal. */
export const MAX_LAG_OVERRIDES: Record<string, number> = {
  samsung: 8,
};

export interface FreshnessInput {
  id: string;
  class: AssetClass;
  lastDate: string | null; // null = series file missing or empty
}

export interface FreshnessRow extends FreshnessInput {
  reference: string;
  lagDays: number | null;
  maxLagDays: number;
  ok: boolean;
}

/** Whole days from `from` to `to` (both YYYY-MM-DD); negative if `from` is later. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Assets the guard covers: every full-suite or summary asset with a price feed. */
export function freshnessTargets(assets: AssetDef[]): AssetDef[] {
  return assets.filter((a) => (a.suite === "full" || a.suite === "summary") && a.price.kind !== "none");
}

export function maxLagFor(input: Pick<FreshnessInput, "id" | "class">): number {
  return MAX_LAG_OVERRIDES[input.id] ?? MAX_LAG_DAYS[input.class];
}

export function checkFreshness(inputs: FreshnessInput[], reference: string): FreshnessRow[] {
  return inputs.map((input) => {
    const maxLagDays = maxLagFor(input);
    const lagDays = input.lastDate ? daysBetween(input.lastDate, reference) : null;
    return { ...input, reference, lagDays, maxLagDays, ok: lagDays !== null && lagDays <= maxLagDays };
  });
}

/** Failures first (most behind first), then the rest by id. */
export function sortForReport(rows: FreshnessRow[]): FreshnessRow[] {
  return [...rows].sort((a, b) => {
    if (a.ok !== b.ok) return a.ok ? 1 : -1;
    if (!a.ok) return (b.lagDays ?? Infinity) - (a.lagDays ?? Infinity) || a.id.localeCompare(b.id);
    return a.id.localeCompare(b.id);
  });
}

export function formatFreshnessTable(rows: FreshnessRow[]): string {
  const header = ["status", "asset", "class", "last date", "reference", "lag", "max"];
  const body = sortForReport(rows).map((r) => [
    r.ok ? "ok" : "STALE",
    r.id,
    r.class,
    r.lastDate ?? "missing",
    r.reference,
    r.lagDays === null ? "-" : `${r.lagDays}d`,
    `${r.maxLagDays}d`,
  ]);
  const widths = header.map((h, i) => Math.max(h.length, ...body.map((row) => row[i].length)));
  const line = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i])).join("  ").trimEnd();
  return [line(header), line(widths.map((w) => "-".repeat(w))), ...body.map(line)].join("\n");
}

export function formatFreshnessMarkdown(rows: FreshnessRow[]): string {
  const lines = [
    "| status | asset | class | last date | reference | lag | max |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const r of sortForReport(rows)) {
    lines.push(
      `| ${r.ok ? "ok" : "**STALE**"} | ${r.id} | ${r.class} | ${r.lastDate ?? "missing"} | ${r.reference} | ${
        r.lagDays === null ? "-" : `${r.lagDays}d`
      } | ${r.maxLagDays}d |`,
    );
  }
  return lines.join("\n");
}
