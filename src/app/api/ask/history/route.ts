/**
 * GET /api/ask/history?q=&limit= → { conversations: ConversationSummary[] },
 * most recently active first; `q` searches every question and answer.
 * Saved by the Ask AI panel; see src/lib/server/askHistory.ts.
 */
import { listConversations } from "@/lib/server/askHistory";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const conversations = listConversations({
    query: url.searchParams.get("q") ?? undefined,
    limit: Number(url.searchParams.get("limit") ?? 100) || 100,
  });
  return Response.json({ conversations }, { headers: { "Cache-Control": "no-store" } });
}
