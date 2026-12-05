import { notFound } from "next/navigation";
import { chartBySlug } from "@/lib/charts";
import { hasChartsPage } from "@/lib/chartText";
import ChartPage from "@/components/chart-page/ChartPage";
import type { ChartPageAsset } from "@/components/chart-page/types";

const BTC: ChartPageAsset = {
  id: "btc",
  symbol: "BTC",
  name: "Bitcoin",
  class: "crypto",
  benchmark: "spx",
  periodsPerYear: 365,
  quote: "USD",
};

export default async function ChartRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const def = chartBySlug(slug);
  if (!def) notFound();
  // Every chart except the asset-scoped ones that don't apply to BTC's class (e.g. stablecoin-supply).
  if (!hasChartsPage(def)) notFound();

  return <ChartPage def={def} asset={BTC} />;
}
