/**
 * GET    /api/ask/history/<id> → the conversation with every exchange
 * PUT    /api/ask/history/<id> { asset, slug, sessionId, exchanges } → saves it whole
 * DELETE /api/ask/history/<id>
 */
import { deleteConversation, getConversation, parseConversation, saveConversation } from "@/lib/server/askHistory";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(_req: Request, ctx: RouteContext<"/api/ask/history/[id]">) {
  const { id } = await ctx.params;
  const conversation = getConversation(id);
  if (!conversation) return Response.json({ error: "not found" }, { status: 404, headers: NO_STORE });
  return Response.json(conversation, { headers: NO_STORE });
}

export async function PUT(request: Request, ctx: RouteContext<"/api/ask/history/[id]">) {
  const { id } = await ctx.params;
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 4_000_000) return Response.json({ error: "conversation too large" }, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }
  const parsed = parseConversation(id, body);
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });
  return Response.json(saveConversation(parsed));
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/ask/history/[id]">) {
  const { id } = await ctx.params;
  return deleteConversation(id) ? new Response(null, { status: 204 }) : Response.json({ error: "not found" }, { status: 404 });
}
