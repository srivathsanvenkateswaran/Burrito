/**
 * Fails (exit 1) when any full-suite or summary asset's raw daily series is
 * further behind than its class allows. Reference date is the newest BTC
 * candle; BTC itself is checked against the last closed UTC day. Binance
 * futures series (raw/derivs/*) are reported as warnings only: fapi has no
 * unblocked mirror, so they cannot update from US-hosted runners.
 * Run: `npm run data:check`.
 */
import fs from "node:fs";
import { ASSETS } from "./lib/assets";
import { listDatasets } from "../src/lib/store/datasets";
import {
  checkFreshness,
  daysBetween,
  formatFreshnessMarkdown,
  formatFreshnessTable,
  freshnessTargets,
  MAX_LAG_DAYS,
  type FreshnessInput,
} from "./lib/freshness";
import { lastClosedUtcDate } from "./lib/marketData";

/** Last stored date per raw dataset key, from the catalog. */
let lastDates = new Map<string, string | null>();

function lastDateOf(id: string): string | null {
  return lastDates.get(`raw/${id}/daily`) ?? null;
}

function derivsWarnings(reference: string): string[] {
  const out: string[] = [];
  for (const [key, last] of [...lastDates].filter(([k]) => k.startsWith("raw/derivs/")).sort()) {
    const lag = last ? daysBetween(last, reference) : null;
    if (lag === null || lag > MAX_LAG_DAYS.crypto) {
      out.push(`${key.slice(4)}: last ${last ?? "missing"} (${lag ?? "-"}d behind ${reference})`);
    }
  }
  return out;
}

/**
 * The coin-universe snapshots (raw/universe/top) are optional for
 * the aggregates (forward-filled two weeks, then the registry coins stand
 * in), so a lag is a warning, not a failure.
 */
function universeWarnings(reference: string): string[] {
  if (!lastDates.has("raw/universe/top")) return ["universe/top: missing (run npm run data:universe)"];
  const last = lastDates.get("raw/universe/top") ?? null;
  const lag = last ? daysBetween(last, reference) : null;
  return lag === null || lag > MAX_LAG_DAYS.crypto
    ? [`universe/top: last ${last ?? "missing"} (${lag ?? "-"}d behind ${reference})`]
    : [];
}

async function main() {
  lastDates = new Map((await listDatasets("raw/")).map((d) => [d.key, d.lastDate]));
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

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
