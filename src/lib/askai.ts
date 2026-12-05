/**
 * Ask AI's pure logic: which chart a page is about, the questions it
 * suggests, readable model names, time formatting, error wording and the
 * dates it can find in an answer. No React, no DOM; see tests/ask-ai-ui.test.ts.
 */
import { getAsset, toChartAsset, type AssetClass } from "./assets";
import { chartBySlug } from "./charts";
import { chartAppliesTo, chartText } from "./chartText";
import { toolBySlug } from "./tools/registry";

// ------------------------------------------------------------------ context

export interface AskContext {
  asset: string;
  slug: string;
  /** Chart title with the asset's tokens resolved, e.g. "Risk Metric". */
  title: string;
  /** Ticker, e.g. "BTC"; null on market-wide charts, which belong to no one asset. */
  symbol: string | null;
  /** One line for accessible names and notices: "BTC · Risk Metric" or "Yield Curves". */
  label: string;
  category: string;
  assetClass: AssetClass;
}

export function contextKey(ctx: AskContext | null): string {
  return ctx ? `${ctx.asset}/${ctx.slug}` : "general";
}

/** The chart a URL shows, from either shape (/charts/<slug> is Bitcoin's), or null off chart pages. */
export function contextForPath(pathname: string): AskContext | null {
  let assetId = "btc";
  let slug: string | undefined;
  let m = pathname.match(/^\/assets\/([^/]+)\/([^/]+)\/?$/);
  if (m) [, assetId, slug] = m;
  else if ((m = pathname.match(/^\/charts\/([^/]+)\/?$/))) slug = m[1];
  if (!slug) return null;
  const def = chartBySlug(slug);
  const asset = getAsset(assetId);
  if (!def || !asset) return null;
  if (assetId !== "btc" && !chartAppliesTo(def, asset.class) && slug !== "stablecoin-supply") return null;
  const title = chartText(def, toChartAsset(asset)).title;
  const symbol = def.scope === "global" ? null : asset.symbol;
  return {
    asset: asset.id,
    slug,
    title,
    symbol,
    label: symbol ? `${symbol} · ${title}` : title,
    category: def.category,
    assetClass: asset.class,
  };
}

/** The chart a saved conversation was about; null for one about all charts, or a chart that no longer exists. */
export function contextFor(asset: string | null, slug: string | null): AskContext | null {
  return asset && slug ? contextForPath(`/assets/${asset}/${slug}`) : null;
}

/** The page a context's chart lives on. */
export function pathFor(ctx: AskContext): string {
  return ctx.asset === "btc" ? `/charts/${ctx.slug}` : `/assets/${ctx.asset}/${ctx.slug}`;
}

/** A conversation id: unique enough for one person's history, and works without crypto.randomUUID (plain-http LAN pages). */
export function newConversationId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10).padEnd(8, "0")}`;
}

/**
 * A site path from an answer, checked against what exists: models invent
 * slugs. Returns the path to link and, for charts and assets, a name to show
 * instead of the raw path; null when the page isn't there.
 */
export function siteLink(href: string): { href: string; label?: string } | null {
  const path = href.replace(/[?#].*$/, "").replace(/(.)\/$/, "$1");
  if (/^\/(?:charts|assets\/[^/]+)\/[^/]+$/.test(path)) {
    const ctx = contextForPath(path);
    return ctx ? { href, label: ctx.label } : null;
  }
  const asset = path.match(/^\/assets\/([^/]+)$/);
  if (asset) {
    const def = getAsset(asset[1]);
    return def ? { href, label: def.name } : null;
  }
  const tool = path.match(/^\/tools\/([^/]+)$/);
  if (tool) return toolBySlug(tool[1]) ? { href } : null;
  if (/^\/(?:dashboard|assets|tools|docs(?:\/[a-z0-9-]+)?)?$/.test(path)) return { href };
  return null;
}

// ---------------------------------------------------------------- starters

const GENERAL_STARTERS = [
  "Which asset has the highest risk right now?",
  "Where is Bitcoin in its cycle?",
  "Which charts should I check first for a market overview?",
  "How do I read the risk metric?",
];

const BY_CATEGORY: Record<string, string[]> = {
  Risk: ["Where is risk now, and when was it last this level?", "What did risk read at past cycle lows and highs?"],
  Events: ["Where is price versus the average path?", "When did past events bottom, and how deep?"],
  Cycles: ["Where are we versus past cycles at this point?", "When did past cycles bottom and peak?"],
  "On-Chain": ["What is the latest reading, and is it high or low historically?", "What did this read at past cycle lows?"],
  Macro: ["What is the latest reading and its trend this year?", "What has this meant for markets in the past?"],
  Returns: ["Which periods were the best and worst?", "How does this year compare with the average?"],
  Momentum: ["What is this signalling right now?", "When did it last signal, and what followed?"],
  "Market Cap": ["What is the latest reading, and how has it moved this year?", "Where did this stand at past cycle tops?"],
  Breadth: ["Is the market broad or narrow right now?", "How does today compare with past extremes?"],
};

/** Three questions worth asking of this chart (or of everything, with no chart). */
export function starters(ctx: AskContext | null): string[] {
  if (!ctx) return GENERAL_STARTERS;
  const own = BY_CATEGORY[ctx.category] ?? [
    "What is this chart saying right now?",
    ctx.assetClass === "crypto" ? "How has this looked at past cycle bottoms?" : "How has this looked in past major drawdowns?",
  ];
  return [...own, "Explain this chart simply"];
}

// ------------------------------------------------------------------ models

const WORDS: Record<string, string> = { deepseek: "DeepSeek", hy4: "HY4", mimo: "MiMo", vl: "VL", gpt: "GPT", glm: "GLM", qwen: "Qwen" };

/** "opencode/deepseek-v4.1-flash-free" → "DeepSeek V4.1 Flash". */
export function modelLabel(id: string): string {
  const name = id.replace(/^[^/]+\//, "").replace(/-free$/, "");
  return name
    .split("-")
    .filter(Boolean)
    .map((w) => {
      const known = WORDS[w.toLowerCase()];
      if (known) return known;
      if (/^v\d/i.test(w) || /^\d+[a-z]$/i.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

export type ModelTag = "Recommended" | "Fastest" | "Slow" | "Unreliable";

export interface ModelInfo {
  id: string;
  label: string;
  tag?: ModelTag;
  /** Typical seconds for a chart question, where measured. */
  secs?: number;
  note?: string;
}

/** Measured on 2026-12-02 (docs/ask-ai.md): mean seconds over three questions. */
const MEASURED: Record<string, { secs?: number; tag?: ModelTag; note?: string }> = {
  "deepseek-v4.1-flash": { secs: 8, note: "Correct every time in testing, cleanest answers" },
  "big-pickle": { secs: 7, note: "Accurate; timed out once on a hard question" },
  "hy4-flash": { secs: 6, tag: "Fastest", note: "Quick, sometimes narrates its steps" },
  "nemotron-3.5-super-vl": { secs: 9, note: "Accurate" },
  "nemotron-3.5-lightning": { secs: 10, note: "Accurate, terse" },
  "mimo-v2.6-flash": { secs: 11, note: "Accurate, wordy" },
  "iceman": { secs: 12, note: "Accurate" },
  "flint-40b": { secs: 32, tag: "Slow", note: "Accurate but slow" },
  "seaglass-alpha": { tag: "Unreliable", note: "Gave no answer within 3 minutes in testing" },
  "tidepool-alpha": { tag: "Unreliable", note: "Was unavailable in testing" },
};

const TAG_ORDER: Record<string, number> = { Recommended: 0, Fastest: 1, Slow: 3, Unreliable: 4 };

/** The picker's rows: the default first, then by measured speed, the doubtful ones last. */
export function modelList(ids: string[], defaultModel: string): ModelInfo[] {
  return ids
    .map((id): ModelInfo => {
      const m = MEASURED[id.replace(/^[^/]+\//, "").replace(/-free$/, "")] ?? {};
      return { id, label: modelLabel(id), ...m, ...(id === defaultModel ? { tag: "Recommended" as const } : {}) };
    })
    .sort((a, b) => {
      const ta = TAG_ORDER[a.tag ?? ""] ?? 2;
      const tb = TAG_ORDER[b.tag ?? ""] ?? 2;
      return ta - tb || (a.secs ?? 99) - (b.secs ?? 99) || a.label.localeCompare(b.label);
    });
}

/** A model to offer when `current` failed: the best-ranked other one that isn't doubtful. */
export function fallbackModel(ids: string[], defaultModel: string, current: string | null): ModelInfo | null {
  return modelList(ids, defaultModel).find((m) => m.id !== current && m.tag !== "Unreliable" && m.tag !== "Slow") ?? null;
}

// -------------------------------------------------------------------- time

/** A running clock: 0:07, 1:42. */
export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A finished duration: 0.4 s, 9.4 s, 48 s, 1 min 48 s. */
export function fmtDuration(ms: number): string {
  const s = ms / 1000;
  if (s < 10) return `${s.toFixed(1)} s`;
  if (s < 60) return `${Math.round(s)} s`;
  const whole = Math.round(s);
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

export function fmtTokens(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n);
}

/** The collapsed line over a finished answer's working; `answered` is false when it was stopped or failed. */
export function trailSummary(steps: { kind: string; failed?: boolean }[], ms: number | null, answered = true): string {
  const lookups = steps.filter((s) => s.kind !== "context");
  const queries = lookups.filter((s) => s.kind === "sql").length;
  const other = lookups.length - queries;
  const parts: string[] = [];
  if (queries) parts.push(`${queries} ${queries === 1 ? "query" : "queries"}`);
  if (other) parts.push(`${other} ${other === 1 ? "file" : "files"} read`);
  if (!parts.length && answered) parts.push(steps.length ? "Answered from the attached data" : "Answered from the conversation");
  if (!parts.length && steps.length) parts.push("Data attached");
  if (ms !== null) parts.push(fmtDuration(ms));
  return parts.join(" · ");
}

// ----------------------------------------------------------------- history

function dayStart(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** The heading a saved conversation sits under: Today, Yesterday, Previous 7 days, then month and year. */
export function historyGroup(ts: number, now = Date.now()): string {
  const days = Math.round((dayStart(now) - dayStart(ts)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "Previous 7 days";
  return new Date(ts).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/** When a conversation was last active: 14:05 today, Tue 14:05 this week, Nov 28 after that. */
export function fmtWhen(ts: number, now = Date.now()): string {
  const d = new Date(ts);
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const days = Math.round((dayStart(now) - dayStart(ts)) / 86_400_000);
  if (days <= 0) return time;
  if (days < 7) return `${d.toLocaleDateString("en-US", { weekday: "short" })} ${time}`;
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

// ------------------------------------------------------------------ errors

export interface AskError {
  kind: "timeout" | "model" | "busy" | "offline" | "other";
  /** What happened, in a sentence. */
  title: string;
  /** The raw message, when it adds something. */
  detail?: string;
  /** Whether another model is the likely fix. */
  switchModel: boolean;
}

export function describeError(message: string, modelName?: string): AskError {
  const m = message.trim();
  const who = modelName ?? "The model";
  if (/^no answer after/i.test(m)) {
    return { kind: "timeout", title: `${who} gave no answer in time.`, detail: "Free models slow down under load.", switchModel: true };
  }
  if (/unavailable|overloaded|rate.?limit|quota|capacity|not found|no such model|non-free model|5\d\d\b/i.test(m)) {
    return { kind: "model", title: `${who} isn't answering right now.`, detail: m, switchModel: true };
  }
  if (/too many questions/i.test(m)) {
    return { kind: "busy", title: "Three questions are already running.", detail: "Wait for one to finish, then ask again.", switchModel: false };
  }
  if (/failed to fetch|networkerror|load failed|network/i.test(m)) {
    return { kind: "offline", title: "Burrito's server didn't respond.", detail: "Check that the app is still running.", switchModel: false };
  }
  return { kind: "other", title: "That question failed.", detail: m || undefined, switchModel: false };
}

// ------------------------------------------------------------------- dates

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_RE = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
/** 2022-06-18 · June 18, 2022 · 18 June 2022 (a day is required: a bare month can't be pointed at). */
const DATE_SRC = `\\b(?:(\\d{4})-(\\d{2})-(\\d{2})|(${MONTH_RE})\\.? (\\d{1,2})(?:st|nd|rd|th)?,? (\\d{4})|(\\d{1,2})(?:st|nd|rd|th)? (${MONTH_RE})\\.?,? (\\d{4}))\\b`;
const DATE_AT_START = new RegExp(`^${DATE_SRC}`);
const DATE_ANYWHERE = new RegExp(DATE_SRC);

function iso(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1) return null;
  if (d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function toIso(m: RegExpMatchArray): string | null {
  if (m[1]) return iso(+m[1], +m[2], +m[3]);
  const month = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  if (m[4]) return iso(+m[6], month(m[4]), +m[5]);
  return iso(+m[9], month(m[8]), +m[7]);
}

/** A full calendar date at the very start of `src`, as written and as ISO. */
export function dateAtStart(src: string): { raw: string; iso: string } | null {
  const m = src.match(DATE_AT_START);
  if (!m) return null;
  const d = toIso(m);
  return d ? { raw: m[0], iso: d } : null;
}

/** Index of the next thing in `src` that looks like a date, or -1. */
export function nextDateIndex(src: string): number {
  const m = src.match(DATE_ANYWHERE);
  return m?.index ?? -1;
}
