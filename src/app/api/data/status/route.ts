/** GET /api/data/status → how far behind the data is, the last refresh, a run in progress. */
import { getDataStatus } from "@/lib/server/status";

export async function GET() {
  return Response.json(await getDataStatus(), { headers: { "Cache-Control": "no-store" } });
}
