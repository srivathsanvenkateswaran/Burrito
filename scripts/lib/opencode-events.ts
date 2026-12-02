/**
 * Parses `opencode run --format json` output (newline-delimited JSON events)
 * into the small event vocabulary Ask AI streams to the browser.
 *
 *   opencode: {"type":"tool_use","sessionID":"ses_…","part":{"tool":"read","state":{"input":{…}}}}
 *   bridge:   {"type":"status","text":"Reading data/metrics/btc/daily.json…"}
 *
 * Pure apart from its own buffer; no process or network access.
 */

export type BridgeEvent =
  | { type: "status"; text: string }
  | { type: "text"; text: string }
  | { type: "done"; sessionId: string | null; model: string }
  | { type: "error"; message: string };

interface ToolInput {
  filePath?: string;
  path?: string;
  pattern?: string;
  include?: string;
  url?: string;
  [key: string]: unknown;
}

/** Make an absolute path inside the repo relative to it, so status lines stay short. */
function rel(p: string | undefined, root: string): string {
  if (!p) return "";
  const r = root.endsWith("/") ? root : `${root}/`;
  return p.startsWith(r) ? p.slice(r.length) : p === root ? "." : p;
}

function clip(s: string, n = 60): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** A human status line for one tool call. */
export function describeTool(tool: string, input: ToolInput | undefined, root = ""): string {
  const i = input ?? {};
  const where = rel(i.filePath ?? i.path, root);
  switch (tool) {
    case "read":
      return `Reading ${where || "a file"}…`;
    case "grep":
      return `Searching ${where || "the repo"} for ${clip(String(i.pattern ?? ""))}…`;
    case "glob":
      return `Looking for ${clip(String(i.pattern ?? "files"))}${where ? ` in ${where}` : ""}…`;
    case "list":
      return `Listing ${where || "the repo"}…`;
    default:
      return `Using ${tool}…`;
  }
}

function errorMessage(err: unknown): string {
  if (!err) return "opencode reported an error";
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const e = err as { message?: unknown; name?: unknown; data?: { message?: unknown } };
    if (typeof e.data?.message === "string") return e.data.message;
    if (typeof e.message === "string") return e.message;
    if (typeof e.name === "string") return e.name;
  }
  return JSON.stringify(err);
}

interface RawEvent {
  type?: string;
  sessionID?: string;
  error?: unknown;
  part?: {
    type?: string;
    text?: string;
    tool?: string;
    state?: { status?: string; input?: ToolInput; error?: unknown };
  };
}

/**
 * Translate one line of opencode output. Returns the session id it carries (if
 * any) and zero or more bridge events. Unknown or malformed lines yield none.
 */
export function parseOpencodeLine(line: string, root = ""): { sessionId: string | null; events: BridgeEvent[] } {
  const trimmed = line.trim();
  if (!trimmed.startsWith("{")) return { sessionId: null, events: [] };
  let ev: RawEvent;
  try {
    ev = JSON.parse(trimmed) as RawEvent;
  } catch {
    return { sessionId: null, events: [] };
  }
  const sessionId = typeof ev.sessionID === "string" ? ev.sessionID : null;
  const events: BridgeEvent[] = [];
  switch (ev.type) {
    case "text": {
      const text = ev.part?.text;
      if (typeof text === "string" && text.trim()) events.push({ type: "text", text });
      break;
    }
    case "tool_use": {
      const tool = ev.part?.tool ?? "tool";
      const state = ev.part?.state;
      if (state?.status === "error") {
        events.push({ type: "status", text: `${describeTool(tool, state.input, root).replace(/…$/, "")} failed` });
      } else {
        events.push({ type: "status", text: describeTool(tool, state?.input, root) });
      }
      break;
    }
    case "error":
      events.push({ type: "error", message: errorMessage(ev.error) });
      break;
  }
  return { sessionId, events };
}

/**
 * Line-buffering wrapper around `parseOpencodeLine` for a stdout stream that
 * arrives in arbitrary chunks. Separate text parts (opencode emits one per
 * step) are joined with a blank line so markdown paragraphs stay apart.
 */
export class OpencodeStream {
  sessionId: string | null = null;
  textSeen = false;
  private buf = "";

  constructor(private readonly root = "") {}

  push(chunk: string): BridgeEvent[] {
    this.buf += chunk;
    const lines = this.buf.split("\n");
    this.buf = lines.pop() ?? "";
    return lines.flatMap((l) => this.line(l));
  }

  /** Flush a final line that arrived without a trailing newline. */
  end(): BridgeEvent[] {
    const rest = this.buf;
    this.buf = "";
    return rest ? this.line(rest) : [];
  }

  private line(l: string): BridgeEvent[] {
    const { sessionId, events } = parseOpencodeLine(l, this.root);
    if (sessionId) this.sessionId = sessionId;
    return events.map((e) => {
      if (e.type !== "text") return e;
      const out = this.textSeen ? { type: "text" as const, text: `\n\n${e.text}` } : e;
      this.textSeen = true;
      return out;
    });
  }
}

/** Free models from `opencode models` output: ids ending in `-free`, plus big-pickle. */
export function freeModels(modelsOutput: string): string[] {
  return modelsOutput
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^[\w.-]+\/[\w.:-]+$/.test(l))
    .filter((l) => l.endsWith("-free") || l.endsWith("/big-pickle"));
}
