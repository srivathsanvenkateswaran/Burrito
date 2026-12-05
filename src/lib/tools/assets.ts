/**
 * Server-side list of assets the tools can load: the full chart suite with
 * computed metrics (so /api/chart/<id>/_tools exists). Reads the dataset
 * catalog, so call it inside `pageData()`/`withData()` on the server.
 */
import { FULL_SUITE } from "../../../scripts/lib/assets";
import { hasMetrics } from "@/lib/data";
import type { ToolAsset } from "@/components/tools/controls";

export function toolAssets(): ToolAsset[] {
  return FULL_SUITE.filter((a) => hasMetrics(a.id)).map((a) => ({
    id: a.id,
    symbol: a.symbol,
    name: a.name,
    sector: a.sector,
    class: a.class,
    quote: a.quote,
  }));
}
