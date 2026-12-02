import { notFound } from "next/navigation";
import { byId, type AssetDef } from "../../../../../../scripts/lib/assets";
import { chartBySlug } from "@/lib/charts";
import { chartAppliesTo } from "@/lib/chartText";
import { hasMetrics } from "@/lib/data";
import { pageData } from "@/lib/server/data";
import ChartPage from "@/components/chart-page/ChartPage";
import type { ChartPageAsset } from "@/components/chart-page/types";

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

export default async function AssetChartPage({
  params,
}: {
  params: Promise<{ asset: string; slug: string }>;
}) {
  const { asset: assetId, slug } = await params;
  const def = chartBySlug(slug);
  if (!def) notFound();

  const assetDef = byId(assetId);
  if (!assetDef) notFound();

  const isUsdtSupply = assetDef.id === "usdt" && slug === "stablecoin-supply";
  if (assetDef.suite !== "full" && !isUsdtSupply) notFound();
  if (!chartAppliesTo(def, assetDef.class)) notFound();
  if (def.slug === "roi-after-halving" && !assetDef.halvings) notFound();
  // A full-suite asset whose metrics aren't computed yet (spcx) has no chart pages.
  if (!isUsdtSupply && !(await pageData(() => hasMetrics(assetDef.id)))) notFound();

  return <ChartPage def={def} asset={toChartAsset(assetDef)} />;
}
