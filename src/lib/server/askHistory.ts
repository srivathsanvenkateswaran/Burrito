/**
 * Saved Ask AI conversations, so past questions can be found and continued.
 *
 * They live in their own SQLite file, data/ask-history.sqlite, not in the
 * market database: the server opens burrito.duckdb read-only and the refresh
 * swaps that file for a new copy, so a chat written there would be lost or
 * would block the refresh. SQLite suits a handful of small writes from the
 * app and needs no dependency (`node:sqlite` ships with Node).
 *
 *   conversations  one row per conversation: title, the chart it was about
 *   exchanges      its questions in order, each with the answer, the lookups
 *                  behind it (steps, as JSON), model, timing and any error
 *
 * BURRITO_ASK_HISTORY overrides the file (tests use a temp file).
 */
import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";

export interface SavedStep {
  kind: string;
  title: string;
  detail?: string;
  result?: string;
  ms?: number;
  failed?: boolean;
}

export interface SavedExchange {
  question: string;
  answer: string;
  steps: SavedStep[];
  model: string;
  error?: string;
  stopped?: boolean;
  ms: number | null;
  usage?: { input: number; output: number };
  askedAt: number;
}

export interface ConversationSummary {
  id: string;
  title: string;
  /** Both null for a conversation about all charts. */
  asset: string | null;
  slug: string | null;
  createdAt: number;
  updatedAt: number;
  /** Number of questions asked. */
  count: number;
}

export interface Conversation extends ConversationSummary {
  /** The opencode session behind it; follow-ups continue it while it's fresh. */
  sessionId: string | null;
  exchanges: SavedExchange[];
}

export interface ConversationInput {
  id: string;
  asset: string | null;
  slug: string | null;
  sessionId: string | null;
  exchanges: SavedExchange[];
}

const SCHEMA_VERSION = 1;
const SCHEMA = `
  CREATE TABLE conversations (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    asset       TEXT,
    slug        TEXT,
    session_id  TEXT,
    created_at  INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL
  );
  CREATE INDEX conversations_updated ON conversations (updated_at DESC);
  CREATE TABLE exchanges (
    conversation_id TEXT NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
    position        INTEGER NOT NULL,
    question        TEXT NOT NULL,
    answer          TEXT NOT NULL,
    steps           TEXT NOT NULL,
    model           TEXT NOT NULL,
    error           TEXT,
    stopped         INTEGER NOT NULL DEFAULT 0,
    ms              REAL,
    tokens_in       INTEGER,
    tokens_out      INTEGER,
    asked_at        INTEGER NOT NULL,
    PRIMARY KEY (conversation_id, position)
  );
`;

export function historyPath(): string {
  return process.env.BURRITO_ASK_HISTORY || path.join(process.cwd(), "data", "ask-history.sqlite");
}

const G = globalThis as typeof globalThis & { __burritoAskHistory?: { path: string; db: DatabaseSync } };

function db(): DatabaseSync {
  const file = historyPath();
  const cur = G.__burritoAskHistory;
  if (cur?.path === file && cur.db.isOpen) return cur.db;
  cur?.db.close();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Loaded at run time: Next's bundler doesn't know node:sqlite and fails on a static import.
  const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
  const d = new sqlite.DatabaseSync(file);
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  const { user_version } = d.prepare("PRAGMA user_version").get() as { user_version: number };
  if (user_version < SCHEMA_VERSION) {
    d.exec(`BEGIN; ${SCHEMA} PRAGMA user_version = ${SCHEMA_VERSION}; COMMIT;`);
  }
  G.__burritoAskHistory = { path: file, db: d };
  return d;
}

/** Closes the file (tests, and before deleting it). */
export function closeHistory(): void {
  G.__burritoAskHistory?.db.close();
  G.__burritoAskHistory = undefined;
}

// ---------------------------------------------------------------- validation

export const ID_RE = /^[a-z0-9]{8,40}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SESSION_RE = /^ses_[A-Za-z0-9]{6,64}$/;
const MAX_EXCHANGES = 200;

const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.length <= max ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

function parseStep(v: unknown): SavedStep | null {
  if (!v || typeof v !== "object") return null;
  const s = v as Record<string, unknown>;
  const kind = str(s.kind, 40);
  const title = str(s.title, 2000);
  if (!kind || title === null) return null;
  const out: SavedStep = { kind, title };
  const detail = str(s.detail, 20_000);
  const result = str(s.result, 2000);
  if (detail) out.detail = detail;
  if (result) out.result = result;
  if (num(s.ms) !== null) out.ms = num(s.ms)!;
  if (s.failed === true) out.failed = true;
  return out;
}

function parseExchange(v: unknown): SavedExchange | null {
  if (!v || typeof v !== "object") return null;
  const e = v as Record<string, unknown>;
  const question = str(e.question, 4000)?.trim();
  const answer = str(e.answer, 200_000);
  const model = str(e.model, 200);
  if (!question || answer === null || !model || !Array.isArray(e.steps) || e.steps.length > 200) return null;
  const steps = e.steps.map(parseStep);
  if (steps.some((s) => !s)) return null;
  const out: SavedExchange = {
    question,
    answer,
    steps: steps as SavedStep[],
    model,
    ms: num(e.ms),
    askedAt: num(e.askedAt) ?? Date.now(),
  };
  const error = str(e.error, 4000);
  if (error) out.error = error;
  if (e.stopped === true) out.stopped = true;
  const u = e.usage as Record<string, unknown> | undefined;
  if (u && num(u.input) !== null && num(u.output) !== null) out.usage = { input: num(u.input)!, output: num(u.output)! };
  return out;
}

/** The request body as a conversation, or the reason it isn't one. */
export function parseConversation(id: string, body: unknown): ConversationInput | { error: string } {
  if (!ID_RE.test(id)) return { error: "bad conversation id" };
  if (!body || typeof body !== "object") return { error: "expected a JSON object" };
  const b = body as Record<string, unknown>;
  const asset = b.asset == null ? null : typeof b.asset === "string" && SLUG_RE.test(b.asset) ? b.asset : undefined;
  const slug = b.slug == null ? null : typeof b.slug === "string" && SLUG_RE.test(b.slug) ? b.slug : undefined;
  if (asset === undefined || slug === undefined || (asset === null) !== (slug === null)) return { error: "bad asset or slug" };
  const sessionId = typeof b.sessionId === "string" && SESSION_RE.test(b.sessionId) ? b.sessionId : null;
  if (!Array.isArray(b.exchanges) || b.exchanges.length === 0 || b.exchanges.length > MAX_EXCHANGES) {
    return { error: `exchanges must hold 1-${MAX_EXCHANGES} questions` };
  }
  const exchanges = b.exchanges.map(parseExchange);
  if (exchanges.some((e) => !e)) return { error: "bad exchange" };
  return { id, asset, slug, sessionId, exchanges: exchanges as SavedExchange[] };
}

// ---------------------------------------------------------------- read/write

/** A one-line title from the first question. */
export function titleFor(question: string): string {
  const line = question.replace(/\s+/g, " ").trim();
  return line.length > 120 ? `${line.slice(0, 117).trimEnd()}…` : line;
}

/** Creates the conversation or replaces it with this version of it. */
export function saveConversation(c: ConversationInput): ConversationSummary {
  const d = db();
  const now = Date.now();
  const createdAt = Math.min(...c.exchanges.map((e) => e.askedAt));
  const title = titleFor(c.exchanges[0].question);
  d.exec("BEGIN IMMEDIATE");
  try {
    d.prepare(
      `INSERT INTO conversations (id, title, asset, slug, session_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET title = excluded.title, asset = excluded.asset, slug = excluded.slug,
         session_id = excluded.session_id, updated_at = excluded.updated_at`,
    ).run(c.id, title, c.asset, c.slug, c.sessionId, createdAt, now);
    d.prepare("DELETE FROM exchanges WHERE conversation_id = ?").run(c.id);
    const insert = d.prepare(
      `INSERT INTO exchanges (conversation_id, position, question, answer, steps, model, error, stopped, ms, tokens_in, tokens_out, asked_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    c.exchanges.forEach((e, i) =>
      insert.run(
        c.id,
        i,
        e.question,
        e.answer,
        JSON.stringify(e.steps),
        e.model,
        e.error ?? null,
        e.stopped ? 1 : 0,
        e.ms,
        e.usage?.input ?? null,
        e.usage?.output ?? null,
        e.askedAt,
      ),
    );
    d.exec("COMMIT");
  } catch (err) {
    d.exec("ROLLBACK");
    throw err;
  }
  return { id: c.id, title, asset: c.asset, slug: c.slug, createdAt, updatedAt: now, count: c.exchanges.length };
}

interface SummaryRow {
  id: string;
  title: string;
  asset: string | null;
  slug: string | null;
  created_at: number;
  updated_at: number;
  count: number;
}

const toSummary = (r: SummaryRow): ConversationSummary => ({
  id: r.id,
  title: r.title,
  asset: r.asset,
  slug: r.slug,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  count: r.count,
});

/**
 * Conversations, most recently active first. `query` matches words in any
 * question or answer; every word must appear somewhere in the conversation.
 */
export function listConversations(opts: { query?: string; limit?: number } = {}): ConversationSummary[] {
  const limit = Math.min(Math.max(1, Math.floor(opts.limit ?? 100)), 500);
  const words = (opts.query ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  const where = words
    .map(
      () =>
        `EXISTS (SELECT 1 FROM exchanges x WHERE x.conversation_id = c.id
           AND (instr(lower(x.question), ?) > 0 OR instr(lower(x.answer), ?) > 0))`,
    )
    .join(" AND ");
  const rows = db()
    .prepare(
      `SELECT c.id, c.title, c.asset, c.slug, c.created_at, c.updated_at,
              (SELECT count(*) FROM exchanges x WHERE x.conversation_id = c.id) AS count
       FROM conversations c ${where ? `WHERE ${where}` : ""}
       ORDER BY c.updated_at DESC, c.created_at DESC LIMIT ?`,
    )
    .all(...words.flatMap((w) => [w, w]), limit) as unknown as SummaryRow[];
  return rows.map(toSummary);
}

interface ExchangeRow {
  question: string;
  answer: string;
  steps: string;
  model: string;
  error: string | null;
  stopped: number;
  ms: number | null;
  tokens_in: number | null;
  tokens_out: number | null;
  asked_at: number;
}

export function getConversation(id: string): Conversation | null {
  if (!ID_RE.test(id)) return null;
  const d = db();
  const row = d
    .prepare("SELECT id, title, asset, slug, session_id, created_at, updated_at FROM conversations WHERE id = ?")
    .get(id) as (Omit<SummaryRow, "count"> & { session_id: string | null }) | undefined;
  if (!row) return null;
  const rows = d
    .prepare("SELECT * FROM exchanges WHERE conversation_id = ? ORDER BY position")
    .all(id) as unknown as ExchangeRow[];
  const exchanges = rows.map((r): SavedExchange => {
    const e: SavedExchange = {
      question: r.question,
      answer: r.answer,
      steps: JSON.parse(r.steps) as SavedStep[],
      model: r.model,
      ms: r.ms,
      askedAt: r.asked_at,
    };
    if (r.error) e.error = r.error;
    if (r.stopped) e.stopped = true;
    if (r.tokens_in !== null && r.tokens_out !== null) e.usage = { input: r.tokens_in, output: r.tokens_out };
    return e;
  });
  return { ...toSummary({ ...row, count: exchanges.length }), sessionId: row.session_id, exchanges };
}

export function deleteConversation(id: string): boolean {
  if (!ID_RE.test(id)) return false;
  return db().prepare("DELETE FROM conversations WHERE id = ?").run(id).changes > 0;
}
