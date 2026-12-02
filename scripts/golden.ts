/**
 * Golden check for the storage migration: chart payloads must not change.
 *
 *   tsx scripts/golden.ts save    # record every route's spec hash + ~30 full specs
 *   tsx scripts/golden.ts check   # recompute and compare (exit 1 on any difference)
 *
 * Covers every chart route the app serves (/charts/<slug> for BTC, every
 * /assets/<id>/<slug>, USDT supply), the price chart and the tools series.
 * Every route is compared by a hash of its canonical JSON (keys sorted);
 * the representative set is also stored whole and compared value by value
 * with a 1e-9 float tolerance, so a difference can be read, not just seen.
 * Output: data/golden/ (gitignored).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ASSETS, FULL_SUITE, type AssetDef } from "./lib/assets";
import { CHARTS } from "../src/lib/charts";
import { chartsForAsset, hasChartsPage } from "../src/lib/chartText";
import { hasMetrics, loadMetrics } from "../src/lib/data";
import { chartSpec, priceSpec, type ChartSpec } from "../src/lib/chartSpec";
import type { ChartPageAsset } from "../src/components/chart-page/types";
import { encodeToolSeries } from "../src/lib/tools/series";
import { withData } from "../src/lib/store/sync";
import { configureStore } from "../src/lib/store/db";

configureStore({ readOnly: true });

const mode = process.argv[2];
const outDir = path.join(process.cwd(), "data", "golden");

function toChartAsset(def: AssetDef): ChartPageAsset {
  return {
    id: def.id,
    symbol: def.symbol,
    name: def.name,
    class: def.class,
    benchmark: def.benchmark,
    periodsPerYear: def.periodsPerYear,
    quote: def.quote,
  };
}

function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v).sort()) {
      const x = (v as Record<string, unknown>)[k];
      if (x !== undefined) out[k] = canonical(x);
    }
    return out;
  }
  return v;
}

const hash = (v: unknown) => crypto.createHash("sha256").update(JSON.stringify(canonical(v))).digest("hex");

/** Every block kind, plus each data family, at least once. */
const REPRESENTATIVE = [
  // per-asset suite, BTC
  "btc/price",
  "btc/risk",
  "btc/asymmetric-quantile-regression-fan",
  "btc/roi-after-halving",
  "btc/ytd-roi",
  "btc/monthly-returns",
  "btc/weekly-streaks",
  "btc/roi-after-first-rate-hike",
  "btc/cycle-analogues",
  "btc/benfords-law",
  "btc/price-milestone-crossings",
  "btc/best-day-to-dca",
  // on-chain, derivatives, sentiment
  "btc/onchain-risk",
  "btc/mvrv-z-score",
  "btc/hash-ribbons",
  "btc/futures-open-interest",
  "btc/long-short-ratios",
  "btc/fear-greed-index",
  "btc/wikipedia-page-views",
  // market-wide crypto
  "btc/market-cap-vs-fair-value",
  "btc/altcoin-season-index",
  "btc/advance-decline-index",
  "btc/heatmap",
  "btc/risk-dashboard",
  "btc/market-capitalization-hypotheticals",
  "btc/color-coded-moving-average-strength",
  "btc/correlation-coefficients",
  "btc/cross-asset-correlations",
  "btc/roi-after-bottom-comparison",
  // macro and metals
  "btc/global-net-liquidity",
  "btc/yield-curves",
  "btc/recession-risk",
  "btc/gold-silver-ratio",
  "btc/metals-lead-lag",
  "aapl/monthly-average-roi",
  // other assets and classes
  "eth/risk",
  "eth/roi-after-first-rate-hike",
  "sol/price",
  "spx/risk",
  "spx/cycle-drawdown-stats",
  "aapl/risk-levels",
  "samsung/price",
  "gold/price",
  "dxy/risk",
  "nvda/days-since-percentage-decline",
  "usdt/stablecoin-supply",
  // the price chart and the tools series
  "btc/_price",
  "spx/_tools",
];

interface Route {
  id: string;
  asset: ChartPageAsset;
  slug: string;
}

function routes(): Route[] {
  const out: Route[] = [];
  const seen = new Set<string>();
  const add = (asset: ChartPageAsset, slug: string) => {
    const id = `${asset.id}/${slug}`;
    if (seen.has(id)) return;
    seen.add(id);
    out.push({ id, asset, slug });
  };
  const btc = toChartAsset(ASSETS.find((a) => a.id === "btc")!);
  for (const def of CHARTS) if (hasChartsPage(def)) add(btc, def.slug);
  for (const a of FULL_SUITE) {
    if (!hasMetrics(a.id)) continue;
    for (const def of chartsForAsset(a.class, { hasHalvings: !!a.halvings })) add(toChartAsset(a), def.slug);
  }
  const usdt = ASSETS.find((a) => a.id === "usdt");
  if (usdt) add(toChartAsset(usdt), "stablecoin-supply");
  for (const a of FULL_SUITE) add(toChartAsset(a), "_price");
  for (const a of FULL_SUITE) if (hasMetrics(a.id)) add(toChartAsset(a), "_tools");
  return out;
}

function build(r: Route): ChartSpec | unknown | null {
  if (r.slug === "_price") return priceSpec(r.asset.id, r.asset.symbol);
  if (r.slug === "_tools") {
    const a = r.asset;
    return encodeToolSeries({ id: a.id, symbol: a.symbol, name: a.name, quote: a.quote, ppy: a.periodsPerYear }, loadMetrics(a.id).rows);
  }
  return chartSpec(r.slug, r.asset);
}

function kinds(spec: unknown): string[] {
  const blocks = (spec as ChartSpec | null)?.blocks;
  return Array.isArray(blocks) ? [...new Set(blocks.map((b) => b.kind))] : [];
}

/** First difference beyond a 1e-9 (absolute or relative) float tolerance. */
function diff(a: unknown, b: unknown, at = ""): string | null {
  if (typeof a === "number" && typeof b === "number") {
    const tol = 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    return Math.abs(a - b) <= tol || (Number.isNaN(a) && Number.isNaN(b)) ? null : `${at}: ${a} vs ${b}`;
  }
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return a === b ? null : `${at}: ${JSON.stringify(a)?.slice(0, 60)} vs ${JSON.stringify(b)?.slice(0, 60)}`;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return `${at}: array vs object`;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${at}: length ${a.length} vs ${b.length}`;
    for (let i = 0; i < a.length; i++) {
      const d = diff(a[i], b[i], `${at}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  const ka = Object.keys(a as object).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
  const kb = Object.keys(b as object).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
  for (const k of new Set([...ka, ...kb])) {
    const d = diff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`);
    if (d) return d;
  }
  return null;
}

const fileFor = (id: string) => path.join(outDir, "specs", `${id.replace("/", "__")}.json`);

async function main() {
  if (mode !== "save" && mode !== "check") throw new Error("usage: tsx scripts/golden.ts save|check");
  const t0 = Date.now();
  const list = await withData(() => routes());
  const hashes: Record<string, string> = {};
  const kindsBy: Record<string, string[]> = {};
  const specs = new Map<string, unknown>();
  for (const r of list) {
    const spec = await withData(() => build(r));
    hashes[r.id] = hash(spec);
    kindsBy[r.id] = kinds(spec);
    if (REPRESENTATIVE.includes(r.id)) specs.set(r.id, JSON.parse(JSON.stringify(spec)));
  }
  const missing = REPRESENTATIVE.filter((id) => !specs.has(id));
  if (missing.length) throw new Error(`representative routes not served: ${missing.join(", ")}`);
  const covered = new Set(REPRESENTATIVE.flatMap((id) => kindsBy[id]));
  const allKinds = new Set(Object.values(kindsBy).flat());
  const uncovered = [...allKinds].filter((k) => !covered.has(k));
  console.log(`${list.length} routes in ${((Date.now() - t0) / 1000).toFixed(1)}s; block kinds ${allKinds.size}, ${uncovered.length ? `uncovered by the representative set: ${uncovered.join(", ")}` : "all covered by the representative set"}`);

  if (mode === "save") {
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(path.join(outDir, "specs"), { recursive: true });
    fs.writeFileSync(path.join(outDir, "hashes.json"), JSON.stringify({ savedAt: new Date().toISOString(), hashes, kinds: kindsBy }, null, 1));
    for (const [id, spec] of specs) fs.writeFileSync(fileFor(id), JSON.stringify(spec));
    console.log(`saved ${list.length} hashes and ${specs.size} full specs → ${outDir}`);
    return;
  }

  const saved = JSON.parse(fs.readFileSync(path.join(outDir, "hashes.json"), "utf8")) as { hashes: Record<string, string> };
  const problems: string[] = [];
  for (const id of new Set([...Object.keys(saved.hashes), ...Object.keys(hashes)])) {
    if (!(id in hashes)) problems.push(`${id}: route no longer served`);
    else if (!(id in saved.hashes)) problems.push(`${id}: new route`);
    else if (saved.hashes[id] !== hashes[id] && !specs.has(id)) problems.push(`${id}: hash differs`);
  }
  let deepOk = 0;
  for (const [id, spec] of specs) {
    const before = JSON.parse(fs.readFileSync(fileFor(id), "utf8"));
    const d = diff(before, spec);
    if (d) problems.push(`${id}: ${d}`);
    else deepOk++;
  }
  const hashOk = Object.keys(hashes).filter((id) => saved.hashes[id] === hashes[id]).length;
  console.log(`hash-identical: ${hashOk}/${Object.keys(saved.hashes).length}; representative deep-equal (1e-9): ${deepOk}/${specs.size}`);
  for (const p of problems) console.log(`  DIFF ${p}`);
  if (problems.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
