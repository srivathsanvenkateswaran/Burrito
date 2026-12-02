/**
 * POST /api/data/refresh → start a refresh (or attach to the running one) and
 * stream its progress as NDJSON: start, step-start, log, step-end, phase, done.
 * GET  /api/data/refresh → attach to the current or last run's progress.
 */
import { startRefresh, tailRun } from "@/lib/server/refresh";

const HEADERS = { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const res = await startRefresh();
  if (res.error) return Response.json({ error: res.error }, { status: 500 });
  const hello = { type: "attached", started: res.started, running: res.running };
  return new Response(tailRun(request.signal, [hello]), { headers: HEADERS });
}

export async function GET(request: Request) {
  return new Response(tailRun(request.signal), { headers: HEADERS });
}
