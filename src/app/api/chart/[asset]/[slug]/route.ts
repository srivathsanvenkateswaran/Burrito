/**
 * GET /api/chart/<asset>/<slug>[?v=<data version>] → the chart's blocks as
 * JSON (see src/lib/server/charts.ts). The client adds the data version it
 * rendered with, so a URL never changes meaning: a matching `v` is cached by
 * the browser for good, anything else revalidates against the ETag.
 */
import { chartPayload } from "@/lib/server/charts";

export async function GET(request: Request, ctx: { params: Promise<{ asset: string; slug: string }> }) {
  const { asset, slug } = await ctx.params;
  const payload = await chartPayload(asset, slug);
  if (!payload) return Response.json({ error: `no chart ${asset}/${slug}` }, { status: 404 });
  const requested = new URL(request.url).searchParams.get("v");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ETag: payload.etag,
    "X-Data-Version": payload.version,
    "Cache-Control":
      requested === payload.version ? "private, max-age=31536000, immutable" : "private, no-cache",
  };
  if (request.headers.get("if-none-match") === payload.etag) return new Response(null, { status: 304, headers });
  return new Response(payload.json, { headers });
}
