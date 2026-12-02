/**
 * Fails (exit 1) when any full-suite or summary asset's raw daily series is
 * further behind than its class allows. Reference date is the newest BTC
 * candle; BTC itself is checked against the last closed UTC day. Binance
 * futures files (data/raw/derivs) are reported as warnings only: fapi has no
 * unblocked mirror, so they cannot update from US-hosted runners.
 * Run: `npm run data:check`.
 */
import fs from "node:fs";
import path from "node:path";
import { ASSETS } from "./lib/assets";
import {
  checkFreshness,
  daysBetween,
  formatFreshnessMarkdown,
  formatFreshnessTable,
  freshnessTargets,
  MAX_LAG_DAYS,
  type FreshnessInput,
} from "./lib/freshness";
import { lastClosedUtcDate, readSeries } from "./lib/marketData";

function lastDateOf(id: string): string | null {
  return readSeries(id)?.rows.at(-1)?.date ?? null;
}

function derivsWarnings(reference: string): string[] {
  const dir = path.join(process.cwd(), "data", "raw", "derivs");
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const rows = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")).rows as { date: string }[];
    const last = rows.at(-1)?.date ?? null;
    const lag = last ? daysBetween(last, reference) : null;
    if (lag === null || lag > MAX_LAG_DAYS.crypto) {
      out.push(`derivs/${file}: last ${last ?? "missing"} (${lag ?? "-"}d behind ${reference})`);
    }
  }
  return out;
}

/**
 * The coin-universe snapshots (data/raw/universe/top.json) are optional for
 * the aggregates (forward-filled two weeks, then the registry coins stand
 * in), so a lag is a warning, not a failure.
 */
function universeWarnings(reference: string): string[] {
  const file = path.join(process.cwd(), "data", "raw", "universe", "top.json");
  if (!fs.existsSync(file)) return ["universe/top.json: missing (run npm run data:universe)"];
  const rows = JSON.parse(fs.readFileSync(file, "utf8")).rows as [string, unknown][];
  const last = rows.at(-1)?.[0] ?? null;
  const lag = last ? daysBetween(last, reference) : null;
  return lag === null || lag > MAX_LAG_DAYS.crypto
    ? [`universe/top.json: last ${last ?? "missing"} (${lag ?? "-"}d behind ${reference})`]
    : [];
}

function main() {
  const btcLast = lastDateOf("btc");
  const closed = lastClosedUtcDate();
  const reference = btcLast ?? closed;

  const btcRows = checkFreshness([{ id: "btc", class: "crypto", lastDate: btcLast }], closed);
  const others: FreshnessInput[] = freshnessTargets(ASSETS)
    .filter((a) => a.id !== "btc")
    .map((a) => ({ id: a.id, class: a.class, lastDate: lastDateOf(a.id) }));
  const rows = [...btcRows, ...checkFreshness(others, reference)];
  const stale = rows.filter((r) => !r.ok);

  console.log(`Freshness check: ${rows.length} series, reference ${reference} (newest BTC), last closed UTC day ${closed}\n`);
  console.log(formatFreshnessTable(rows));

  const warnings = [...derivsWarnings(reference), ...universeWarnings(reference)];
  if (warnings.length > 0) {
    console.log("\nWarnings (not failing the run):");
    for (const w of warnings) {
      console.log(`  ${w}`);
      if (process.env.GITHUB_ACTIONS) console.log(`::warning title=stale optional data::${w}`);
    }
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const summary = [
      `## Data freshness (reference ${reference})`,
      "",
      stale.length > 0 ? `**${stale.length} stale series.**` : "All series current.",
      "",
      formatFreshnessMarkdown(rows),
      ...(warnings.length > 0 ? ["", "### Warnings", "", ...warnings.map((w) => `- ${w}`)] : []),
      "",
    ].join("\n");
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }

  if (stale.length > 0) {
    console.error(`\n${stale.length} stale series: ${stale.map((r) => r.id).join(", ")}`);
    if (process.env.GITHUB_ACTIONS) {
      for (const r of stale) {
        console.log(
          `::error title=stale data::${r.id} last ${r.lastDate ?? "missing"}, ${r.lagDays ?? "-"}d behind ${r.reference} (max ${r.maxLagDays}d)`,
        );
      }
    }
    process.exit(1);
  }
  console.log("\nAll series within their staleness limits.");
}

main();
