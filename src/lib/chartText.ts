import { CHARTS, type ChartDef } from "./charts";
import { ASSET_EXPLANATIONS, CLASS_EXPLANATIONS, optInCharts } from "./classCharts";

/** Mirrors `AssetClass` in scripts/lib/assets.ts; kept here so the app never imports from scripts/. */
export type AssetClass = "crypto" | "stablecoin" | "equity" | "index" | "commodity" | "fx";

/** The subset of an asset definition the chart prose needs. */
export interface ChartAsset {
  id: string;
  symbol: string;
  name: string;
  class: AssetClass;
}

/** What `/charts/<slug>` renders when no asset is given: the original Bitcoin text. */
export const DEFAULT_CHART_ASSET: ChartAsset = {
  id: "btc",
  symbol: "BTC",
  name: "Bitcoin",
  class: "crypto",
};

/**
 * Classes an asset-scoped chart applies to when it does not restrict itself
 * with `classes`. commodity and fx are opt-in instead (see `classCharts.ts`).
 */
export const DEFAULT_CHART_CLASSES: AssetClass[] = ["crypto", "equity", "index"];

export interface ChartTextResult {
  title: string;
  description: string;
  explanation: string[];
}

/** Replace `{name}` / `{symbol}` tokens. Unknown tokens are left untouched. */
export function interpolate(text: string, asset: ChartAsset): string {
  return text.replace(/\{(name|symbol)\}/g, (_, key: "name" | "symbol") =>
    key === "name" ? asset.name : asset.symbol,
  );
}

/**
 * Resolve a chart's prose for a given asset: interpolate tokens and swap in the
 * class-specific explanation when the chart defines one. With no asset the
 * result is the Bitcoin text, so existing `/charts/<slug>` pages are unchanged.
 */
export function chartText(def: ChartDef, asset: ChartAsset = DEFAULT_CHART_ASSET): ChartTextResult {
  const paras =
    ASSET_EXPLANATIONS[def.slug]?.[asset.id] ??
    def.explanationByClass?.[asset.class] ??
    CLASS_EXPLANATIONS[def.slug]?.[asset.class] ??
    def.explanation;
  return {
    title: interpolate(def.title, asset),
    description: interpolate(def.description, asset),
    explanation: paras.map((p) => interpolate(p, asset)),
  };
}

/**
 * True when an asset-scoped chart is meant to render for assets of this
 * class. For an opt-in class (commodity, fx) the list in `classCharts.ts` is
 * the whole answer: a chart's own `classes` only governs the default
 * classes, so opting a chart in doesn't also mean editing its registry entry.
 */
export function chartAppliesTo(def: ChartDef, cls: AssetClass): boolean {
  if (def.scope !== "asset") return false;
  const optIn = optInCharts(cls);
  if (optIn) return optIn.has(def.slug);
  return (def.classes ?? DEFAULT_CHART_CLASSES).includes(cls);
}

/**
 * The asset-scoped charts that make up an asset's suite, in registry order.
 * `roi-after-halving` is included only when the asset has halving dates.
 */
export function chartsForAsset(cls: AssetClass, opts: { hasHalvings?: boolean } = {}): ChartDef[] {
  return CHARTS.filter((def) => {
    if (!chartAppliesTo(def, cls)) return false;
    if (def.slug === "roi-after-halving" && !opts.hasHalvings) return false;
    return true;
  });
}

/**
 * True when the chart has a `/charts/<slug>` page: every BTC and market-wide
 * chart, plus the asset-scoped charts that apply to Bitcoin's class (so not
 * `stablecoin-supply`). The route, the chart-data build, the sidebar and the
 * search palette all list `/charts/*` links through this.
 */
export function hasChartsPage(def: ChartDef): boolean {
  return def.scope !== "asset" || chartAppliesTo(def, DEFAULT_CHART_ASSET.class);
}
