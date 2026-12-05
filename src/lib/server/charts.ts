/**
 * Chart payloads for /api/chart/<asset>/<slug>: the JSON ChartRenderer
 * draws, built on request by `chartSpec()` and cached in memory per data
 * version. Two pseudo-slugs: `_price` (the price chart on /dashboard and
 * /assets/<id>) and `_tools` (the compact series the /tools pages run on).
 *
 * The route set matches the pages: every chart /charts/<slug> serves for
 * BTC, every chart of a computed full-suite asset, USDT's supply chart.
 */
import crypto from "node:crypto";
import "./data";
import { ASSETS, byId, FULL_SUITE, type AssetDef } from "../../../scripts/lib/assets";
import { chartBySlug } from "../charts";
import { chartsForAsset, hasChartsPage } from "../chartText";
import { chartSpec, priceSpec } from "../chartSpec";
import { hasMetrics, loadMetrics } from "../data";
import { encodeToolSeries } from "../tools/series";
import { dataVersion, onDataChange, withData } from "../store/sync";
import type { ChartPageAsset } from "../../components/chart-page/types";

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

/**
 * Six significant digits is well past a chart pixel's worth of precision and
 * cuts the payload roughly in half. Integers (counts, day offsets, supply)
 * stay exact.
 */
function round(_key: string, value: unknown): unknown {
  if (typeof value === "number" && Number.isFinite(value) && !Number.isInteger(value)) {
    return Number(value.toPrecision(6));
  }
  return value;
}

/** Whether `slug` is a chart the app serves for `def` (needs the dataset catalog). */
function served(def: AssetDef, slug: string): boolean {
  if (slug === "_price") return FULL_SUITE.includes(def);
  if (slug === "_tools") return FULL_SUITE.includes(def) && hasMetrics(def.id);
  const chart = chartBySlug(slug);
  if (!chart) return false;
  if (def.id === "usdt") return slug === "stablecoin-supply";
  if (def.id === "btc" && hasChartsPage(chart)) return true;
  if (!FULL_SUITE.includes(def) || !hasMetrics(def.id)) return false;
  return chartsForAsset(def.class, { hasHalvings: !!def.halvings }).some((c) => c.slug === slug);
}

function build(def: AssetDef, slug: string): unknown | null {
  if (!served(def, slug)) return null;
  const asset = toChartAsset(def);
  if (slug === "_price") return priceSpec(def.id, def.symbol);
  if (slug === "_tools") {
    const meta = { id: def.id, symbol: def.symbol, name: def.name, quote: def.quote, ppy: def.periodsPerYear };
    return encodeToolSeries(meta, loadMetrics(def.id).rows);
  }
  return chartSpec(slug, asset);
}

interface PayloadCache {
  version: string | null;
  entries: Map<string, string>;
  bytes: number;
  inflight: Map<string, Promise<string | null>>;
}

const G = globalThis as typeof globalThis & { __burritoCharts?: PayloadCache };
const fresh = !G.__burritoCharts;
const P: PayloadCache = (G.__burritoCharts ??= { version: null, entries: new Map(), bytes: 0, inflight: new Map() });
/** Payloads kept per data version; the oldest go first past this. */
const MAX_BYTES = 200 * 1024 * 1024;

function reset(version: string): void {
  P.version = version;
  P.entries.clear();
  P.inflight.clear();
  P.bytes = 0;
}

if (fresh) onDataChange((v) => reset(v));

export interface ChartPayload {
  json: string;
  version: string;
  etag: string;
}

/** The serialized payload, or null when the app doesn't serve that chart. */
export async function chartPayload(assetId: string, slug: string): Promise<ChartPayload | null> {
  const def = byId(assetId) ?? ASSETS.find((a) => a.id === assetId);
  if (!def) return null;
  const version = dataVersion();
  if (P.version !== version) reset(version);
  const key = `${assetId}/${slug}`;
  let json = P.entries.get(key) ?? null;
  if (json === null) {
    let pending = P.inflight.get(key);
    if (!pending) {
      pending = withData(() => {
        const spec = build(def, slug);
        return spec === null ? null : JSON.stringify(spec, round);
      });
      P.inflight.set(key, pending);
    }
    try {
      json = await pending;
    } finally {
      P.inflight.delete(key);
    }
    if (json === null) return null;
    if (P.version === version && !P.entries.has(key)) {
      P.entries.set(key, json);
      P.bytes += json.length;
      for (const [k, v] of P.entries) {
        if (P.bytes <= MAX_BYTES) break;
        P.entries.delete(k);
        P.bytes -= v.length;
      }
    }
  } else {
    // Most recently used goes to the back of the eviction order.
    P.entries.delete(key);
    P.entries.set(key, json);
  }
  const etag = `"${crypto.createHash("sha1").update(`${version}|${key}`).digest("hex").slice(0, 20)}"`;
  return { json, version, etag };
}
