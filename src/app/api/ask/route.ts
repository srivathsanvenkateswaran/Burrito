/**
 * GET  /api/ask → { ok, opencode, models, defaultModel, error? }
 * POST /api/ask { question, asset?, slug?, model?, sessionId?, history? } → NDJSON stream
 * of {type: "status"|"step"|"text"|"done"|"error"} (see src/lib/server/ask.ts).
 */
import { ask, askHealth, type AskRequest } from "@/lib/server/ask";

export async function GET() {
  return Response.json(askHealth(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let body: AskRequest;
  try {
    const text = await request.text();
    if (text.length > 64_000) return Response.json({ error: "request body too large" }, { status: 413 });
    body = JSON.parse(text) as AskRequest;
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }
  const res = await ask(body, request.signal);
  if ("error" in res) return Response.json({ error: res.error }, { status: res.status });
  return new Response(res.stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
