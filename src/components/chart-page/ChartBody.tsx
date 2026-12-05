import ChartRenderer from "./ChartRenderer";
import type { ChartPageAsset } from "./types";

/**
 * The chart itself. The series aren't in this page's HTML; `ChartRenderer`
 * fetches them from /api/chart/<asset>/<slug> in the browser.
 */
export default function ChartBody({ slug, asset }: { slug: string; asset: ChartPageAsset }) {
  return <ChartRenderer asset={asset.id} slug={slug} />;
}
