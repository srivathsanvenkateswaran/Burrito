/**
 * Parses `opencode run --format json` output (newline-delimited JSON events)
 * into the small event vocabulary Ask AI streams to the browser.
 *
 *   opencode: {"type":"tool_use","part":{"tool":"burrito_sql","state":{"input":{"query":"SELECT …"},"output":"…\n(12 rows)","time":{…}}}}
 *   bridge:   {"type":"step","kind":"sql","title":"Queried daily prices for BTC","detail":"SELECT …","result":"12 rows","ms":41}
 *
 * opencode reports a tool call once it has finished, so a `step` is always a
 * completed lookup; `status` says what the model is doing in between.
 *
 * Pure apart from its own buffer; no process or network access.
 */

export type StepKind = "context" | "sql" | "read" | "search" | "list" | "tool";

export interface StepEvent {
  type: "step";
  kind: StepKind;
  /** Plain-language past-tense line: "Queried daily prices for BTC". */
  title: string;
  /** The SQL text, file path or search pattern behind it. */
  detail?: string;
  /** What came back: "12 rows", or the first line of an error. */
  result?: string;
  ms?: number;
  failed?: boolean;
}

export interface Usage {
  /** Tokens the model read, cached ones included. */
  input: number;
  /** Tokens the model wrote, reasoning included. */
  output: number;
}

export type BridgeEvent =
  | { type: "status"; text: string }
  | StepEvent
  | { type: "text"; text: string }
  | { type: "done"; sessionId: string | null; model: string; usage?: Usage }
  | { type: "error"; message: string };

interface ToolInput {
  filePath?: string;
  path?: string;
  pattern?: string;
  include?: string;
  url?: string;
  query?: string;
  offset?: number;
  limit?: number;
  [key: string]: unknown;
}

interface ToolState {
  status?: string;
  input?: ToolInput;
  output?: unknown;
  error?: unknown;
  time?: { start?: number; end?: number };
}

export interface DescribeOptions {
  /** Repo root, so absolute paths are shown relative to it. */
  root?: string;
  /** Chart slug → title, for digest files under .ai-cache/charts/. */
  chartTitle?: (slug: string) => string | undefined;
}

/** Make an absolute path inside the repo relative to it, so lines stay short. */
function rel(p: string | undefined, root: string): string {
  if (!p) return "";
  const r = root.endsWith("/") ? root : `${root}/`;
  return p.startsWith(r) ? p.slice(r.length) : p === root ? "." : p;
}

function clip(s: string, n = 60): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** What each table holds, in the words a reader of the charts would use. */
const TABLE_NAMES: Record<string, string> = {
  prices: "daily prices",
  assets: "the asset list",
  asset_metrics: "risk and valuation metrics",
  asset_ta: "technical indicators",
  asset_fan: "the regression fan",
  asset_monthly_returns: "monthly returns",
  observations: "macro and on-chain series",
  series: "the series list",
  events: "event dates",
  universe_snapshots: "top-150 market caps",
  onchain_btc: "Bitcoin on-chain data",
  onchain_eth: "Ethereum on-chain data",
  onchain_risk_btc: "on-chain risk scores",
  mcap_aggregates: "market-cap aggregates",
  altseason: "the altseason index",
  breadth: "market breadth",
  portfolios: "top-N portfolios",
  stable_supply: "stablecoin supply",
  blobs: "computed chart data",
  datasets: "the dataset inventory",
  update_runs: "the refresh history",
};

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** "Queried daily prices for BTC" from the SQL the agent ran. */
export function describeSql(query: string): string {
  const q = query.replace(/--[^\n]*/g, " ").replace(/\s+/g, " ").trim();
  if (!q) return "Ran a query";
  if (/^show\s+tables/i.test(q)) return "Listed the database tables";
  const desc = q.match(/^(?:describe|desc)\s+([a-z_][a-z0-9_]*)/i);
  if (desc) return `Checked the columns of ${TABLE_NAMES[desc[1].toLowerCase()] ?? desc[1]}`;

  const ctes = new Set([...q.matchAll(/(?:\bwith|,)\s+([a-z_][a-z0-9_]*)\s+as\s*\(/gi)].map((m) => m[1].toLowerCase()));
  const tables: string[] = [];
  for (const m of q.matchAll(/\b(?:from|join)\s+([a-z_][a-z0-9_]*)/gi)) {
    const t = m[1].toLowerCase();
    if (!ctes.has(t) && !tables.includes(t)) tables.push(t);
  }
  if (!tables.length) return "Ran a calculation";
  const named = tables.map((t) => TABLE_NAMES[t] ?? t);
  const what = named.length > 3 ? `${named.slice(0, 2).join(", ")} and ${named.length - 2} more tables` : joinList(named);

  const ids: string[] = [];
  for (const m of q.matchAll(/asset_id\s*(?:=|in)\s*\(?((?:\s*'[a-z0-9-]+'\s*,?)+)/gi)) {
    for (const id of m[1].matchAll(/'([a-z0-9-]+)'/gi)) {
      const sym = id[1].toUpperCase();
      if (!ids.includes(sym)) ids.push(sym);
    }
  }
  const who = ids.length === 0 ? "" : ids.length > 3 ? ` for ${ids.length} assets` : ` for ${joinList(ids)}`;
  return `Queried ${what}${who}`;
}

function outputText(output: unknown): string {
  return typeof output === "string" ? output : "";
}

function sqlResult(output: string): { result?: string; failed?: boolean } {
  const err = output.match(/^SQL error:\s*(.*)/);
  if (err) return { result: clip(err[1].split("\n")[0], 120), failed: true };
  const rows = output.match(/\((\d+) rows?(, more not shown)?[^)]*\)\s*$/);
  if (!rows) return {};
  const n = Number(rows[1]);
  return { result: rows[2] ? `first ${n} rows` : n === 1 ? "1 row" : `${n} rows` };
}

function readTitle(where: string, opts: DescribeOptions): string {
  const digest = where.match(/(?:^|\/)\.ai-cache\/charts\/([a-z0-9-]+)\.md$/);
  if (digest) return `Read the ${opts.chartTitle?.(digest[1]) ?? digest[1]} chart's data`;
  const chartDocs = where.match(/(?:^|\/)docs\/charts\/([a-z0-9-]+)\.md$/);
  if (chartDocs) return `Read the ${chartDocs[1]} chart explanations`;
  const doc = where.match(/(?:^|\/)docs\/([a-z0-9-]+)\.md$/);
  if (doc) return doc[1] === "snapshot" ? "Read today's market snapshot" : `Read the ${doc[1].replace(/-/g, " ")} docs`;
  return `Read ${where || "a file"}`;
}

/** One finished tool call as a line of the answer's working. */
export function describeStep(tool: string, state: ToolState | undefined, opts: DescribeOptions = {}): StepEvent {
  const i = state?.input ?? {};
  const where = rel(i.filePath ?? i.path, opts.root ?? "");
  const out = outputText(state?.output);
  const step: StepEvent = { type: "step", kind: "tool", title: `Used ${tool}` };
  if (tool === "sql" || tool.endsWith("_sql")) {
    const query = String(i.query ?? "").trim();
    Object.assign(step, { kind: "sql", title: describeSql(query), ...(query ? { detail: query } : {}), ...sqlResult(out) });
  } else if (tool === "read") {
    step.kind = "read";
    step.title = readTitle(where, opts);
    if (where) step.detail = where;
  } else if (tool === "grep") {
    step.kind = "search";
    step.title = `Searched ${where || "the repo"} for “${clip(String(i.pattern ?? ""), 40)}”`;
    if (i.pattern) step.detail = String(i.pattern);
  } else if (tool === "glob") {
    step.kind = "search";
    step.title = `Looked for files matching ${clip(String(i.pattern ?? "a pattern"), 40)}`;
  } else if (tool === "list") {
    step.kind = "list";
    step.title = `Listed ${where || "the repo"}`;
  }
  const t = state?.time;
  if (typeof t?.start === "number" && typeof t.end === "number" && t.end >= t.start) step.ms = Math.round(t.end - t.start);
  if (state?.status === "error") {
    step.failed = true;
    step.result ??= clip(errorMessage(state.error).split("\n")[0], 120);
  }
  return step;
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
    state?: ToolState;
    tokens?: { input?: number; output?: number; reasoning?: number; cache?: { read?: number; write?: number } };
  };
}

export interface ParsedLine {
  sessionId: string | null;
  events: BridgeEvent[];
  /** Set on step boundaries: the model started a turn, or finished one and reported its tokens. */
  boundary?: "start" | "finish";
  usage?: Usage;
}

/**
 * Translate one line of opencode output. Returns the session id it carries (if
 * any) and zero or more bridge events. Unknown or malformed lines yield none.
 */
export function parseOpencodeLine(line: string, opts: DescribeOptions | string = {}): ParsedLine {
  const o = typeof opts === "string" ? { root: opts } : opts;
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
    case "tool_use":
      events.push(describeStep(ev.part?.tool ?? "tool", ev.part?.state, o));
      break;
    case "step_start":
      return { sessionId, events, boundary: "start" };
    case "step_finish": {
      const t = ev.part?.tokens;
      const usage = t
        ? { input: (t.input ?? 0) + (t.cache?.read ?? 0), output: (t.output ?? 0) + (t.reasoning ?? 0) }
        : undefined;
      return { sessionId, events, boundary: "finish", usage };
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
 * step) are joined with a blank line so markdown paragraphs stay apart. Each
 * model turn opens with a `status` saying what it is doing, and token counts
 * are summed into `usage`.
 */
export class OpencodeStream {
  sessionId: string | null = null;
  textSeen = false;
  usage: Usage | null = null;
  private buf = "";
  private turns = 0;
  private steps = 0;
  private readonly opts: DescribeOptions;

  constructor(opts: DescribeOptions | string = {}) {
    this.opts = typeof opts === "string" ? { root: opts } : opts;
  }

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
    const { sessionId, events, boundary, usage } = parseOpencodeLine(l, this.opts);
    if (sessionId) this.sessionId = sessionId;
    if (usage) {
      this.usage = { input: (this.usage?.input ?? 0) + usage.input, output: (this.usage?.output ?? 0) + usage.output };
    }
    if (boundary === "start") {
      this.turns++;
      const text = this.turns === 1 ? "Working out what to look up" : this.steps ? "Reading what came back" : "Thinking";
      return [{ type: "status", text }];
    }
    return events.flatMap((e): BridgeEvent[] => {
      // A lookup has come back; the model reads it next (opencode reports nothing until its next turn).
      if (e.type === "step") return this.steps++ ? [e] : [e, { type: "status", text: "Reading what came back" }];
      if (e.type !== "text") return [e];
      const out = this.textSeen ? { type: "text" as const, text: `\n\n${e.text}` } : e;
      this.textSeen = true;
      return [out];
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
