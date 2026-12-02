"use client";

/**
 * Ask AI: a chat drawer that talks to the local bridge (`npm run ai`,
 * scripts/ai-bridge.ts), which runs the opencode CLI with a free model.
 * The site is a static export, so there is no server to proxy through: the
 * browser calls http://127.0.0.1:7878 directly, and when nothing answers there
 * the drawer shows how to start it.
 *
 * One drawer lives in the Header. Chart pages open it with their chart as
 * context through `openAskAI()`; the Header's own button opens it without.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Marked } from "marked";

const AI_URL = (process.env.NEXT_PUBLIC_BURRITO_AI_URL ?? "http://127.0.0.1:7878").replace(/\/$/, "");
const OPEN_EVENT = "burrito:ask-ai";
const MODEL_KEY = "burrito.askai.model";

export interface AskAIContext {
  asset: string;
  slug: string;
  /** e.g. "BTC · Risk Metric" */
  label: string;
  assetClass?: string;
}

/** Open the drawer from anywhere; pass a chart to ask about it, or nothing for general questions. */
export function openAskAI(context: AskAIContext | null = null) {
  window.dispatchEvent(new CustomEvent<AskAIContext | null>(OPEN_EVENT, { detail: context }));
}

// ---------------------------------------------------------------------------
// markdown: model output is untrusted, so raw HTML is escaped, links are
// limited to http(s) and site-relative paths, and images become their alt text.

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const markdown = new Marked({
  gfm: true,
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
    image({ text }) {
      return escapeHtml(text);
    },
    link({ href, tokens }) {
      const label = this.parser.parseInline(tokens);
      if (/^\/(?!\/)/.test(href)) return `<a href="${escapeHtml(href)}">${label}</a>`;
      if (/^https?:\/\//i.test(href)) {
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      }
      return label;
    },
  },
});

function renderMarkdown(text: string): string {
  return markdown.parse(text, { async: false }) as string;
}

// ---------------------------------------------------------------------------

type Health = { state: "idle" | "checking" } | { state: "down" } | { state: "ok"; models: string[]; defaultModel: string };

interface Message {
  role: "user" | "assistant";
  text: string;
  status?: string;
  error?: string;
  pending?: boolean;
  meta?: string;
}

type StreamEvent =
  | { type: "status"; text: string }
  | { type: "text"; text: string }
  | { type: "done"; sessionId: string | null; model: string }
  | { type: "error"; message: string };

function starters(ctx: AskAIContext | null): string[] {
  if (!ctx) {
    return [
      "Which full-suite asset has the highest risk right now?",
      "Where is Bitcoin in its cycle by Burrito's data?",
      "How do I read the risk metric?",
      "Which charts should I check first for a market overview?",
    ];
  }
  const past =
    ctx.assetClass === "crypto"
      ? "How has this looked at past cycle bottoms?"
      : "How has this looked in past major drawdowns?";
  return ["What is this chart saying right now?", past, "Explain this chart simply"];
}

function readModel(): string | null {
  try {
    return localStorage.getItem(MODEL_KEY);
  } catch {
    return null;
  }
}

function saveModel(m: string) {
  try {
    localStorage.setItem(MODEL_KEY, m);
  } catch {
    // storage blocked; the choice just won't persist
  }
}

const shortModel = (m: string) => m.replace(/^opencode\//, "");

function SparkIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
    </svg>
  );
}

/** The "Ask AI" button for a chart page's header. */
export function AskAIChartButton(props: AskAIContext) {
  return (
    <button
      onClick={() => openAskAI(props)}
      aria-label={`Ask AI about ${props.label}`}
      className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line px-2.5 text-xs text-muted transition-colors hover:border-accent/60 hover:text-fg"
    >
      <span className="text-accent">
        <SparkIcon />
      </span>
      Ask AI
    </button>
  );
}

/** Header entry point plus the drawer itself. Mount once. */
export default function AskAI() {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<AskAIContext | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [health, setHealthState] = useState<Health>({ state: "idle" });
  const healthRef = useRef<Health>(health);
  const [model, setModel] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contextKey = useRef<string>("");
  /** Bumped per request and per conversation reset, so a stale stream can't write into a new thread. */
  const requestId = useRef(0);

  const setHealth = useCallback((h: Health) => {
    healthRef.current = h;
    setHealthState(h);
  }, []);

  const busy = messages.some((m) => m.pending);

  const checkHealth = useCallback(async () => {
    setHealth({ state: "checking" });
    try {
      const res = await fetch(`${AI_URL}/health`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { models: string[]; defaultModel: string };
      setHealth({ state: "ok", models: body.models, defaultModel: body.defaultModel });
      setModel((cur) => {
        const saved = cur ?? readModel();
        return saved && body.models.includes(saved) ? saved : body.defaultModel;
      });
    } catch {
      setHealth({ state: "down" });
    }
  }, [setHealth]);

  const show = useCallback(
    (ctx: AskAIContext | null) => {
      const key = ctx ? `${ctx.asset}/${ctx.slug}` : "";
      if (key !== contextKey.current) {
        // A different chart is a different conversation.
        abortRef.current?.abort();
        requestId.current++;
        contextKey.current = key;
        setContext(ctx);
        setMessages([]);
        setSessionId(null);
      }
      setOpen(true);
      const h = healthRef.current.state;
      if (h !== "ok" && h !== "checking") void checkHealth();
    },
    [checkHealth],
  );

  // Chart pages open the drawer through a window event.
  useEffect(() => {
    const onOpen = (e: Event) => show((e as CustomEvent<AskAIContext | null>).detail ?? null);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [show]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    inputRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || busy || health.state !== "ok") return;
    const id = ++requestId.current;
    const updateLast = (fn: (m: Message) => Message) => {
      if (requestId.current !== id) return;
      setMessages((ms) => (ms.length ? [...ms.slice(0, -1), fn(ms[ms.length - 1])] : ms));
    };
    setInput("");
    setMessages((ms) => [...ms, { role: "user", text: q }, { role: "assistant", text: "", pending: true, status: "Connecting…" }]);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const started = performance.now();
    try {
      const res = await fetch(`${AI_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, asset: context?.asset, slug: context?.slug, model, sessionId }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error ?? `bridge answered ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line) as StreamEvent;
          if (ev.type === "status") updateLast((m) => ({ ...m, status: ev.text }));
          else if (ev.type === "text") updateLast((m) => ({ ...m, text: m.text + ev.text, status: undefined }));
          else if (ev.type === "error") updateLast((m) => ({ ...m, error: ev.message }));
          else if (ev.type === "done") {
            if (ev.sessionId) setSessionId(ev.sessionId);
            const secs = ((performance.now() - started) / 1000).toFixed(1);
            updateLast((m) => ({ ...m, meta: `${shortModel(ev.model)} · ${secs}s` }));
          }
        }
      }
    } catch (err) {
      if (ctrl.signal.aborted) updateLast((m) => ({ ...m, error: m.text ? undefined : "Stopped." }));
      else {
        updateLast((m) => ({ ...m, error: (err as Error).message || "The request failed." }));
        if (err instanceof TypeError) setHealth({ state: "down" });
      }
    } finally {
      updateLast((m) => ({ ...m, pending: false, status: undefined }));
      if (abortRef.current === ctrl) abortRef.current = null;
    }
  };

  const suggestions = useMemo(() => starters(context), [context]);

  const drawer = (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Close Ask AI" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="askai-title"
        className="papel-edge relative flex h-full w-full flex-col border-line bg-surface shadow-2xl sm:max-w-[440px] sm:border-l"
      >
        <header className="flex items-start gap-3 border-b border-line/70 px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 id="askai-title" className="flex items-center gap-1.5 font-display text-base font-bold tracking-tight">
              <span className="text-accent">
                <SparkIcon size={14} />
              </span>
              Ask AI
            </h2>
            <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
              {context ? context.label : "General"}
            </p>
          </div>
          {health.state === "ok" && health.models.length > 0 && (
            <label className="flex items-center gap-1.5">
              <span className="sr-only">Model</span>
              <select
                value={model ?? health.defaultModel}
                onChange={(e) => {
                  setModel(e.target.value);
                  saveModel(e.target.value);
                }}
                disabled={busy}
                className="h-8 max-w-[8.5rem] rounded-md sm:max-w-[11rem] border border-line bg-ink px-1.5 font-mono text-[11px] text-muted outline-none focus:border-accent/60"
              >
                {health.models.map((m) => (
                  <option key={m} value={m}>
                    {shortModel(m)}
                    {m === health.defaultModel ? " (default)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            onClick={() => setOpen(false)}
            aria-label="Close Ask AI"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-faint/60 hover:text-fg"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
          {health.state === "down" ? (
            <SetupCard onRetry={checkHealth} />
          ) : health.state !== "ok" ? (
            <p className="text-sm text-faint">Connecting to the local AI bridge…</p>
          ) : messages.length === 0 ? (
            <div>
              <p className="text-sm text-muted">
                {context
                  ? `Ask about the ${context.label} chart: what it says right now, how it looked in past cycles, or how to read it.`
                  : "Ask about any chart, Burrito's data, or how to read and navigate the site."}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => ask(s)}
                    className="rounded-lg border border-line px-3 py-2 text-left text-sm text-fg transition-colors hover:border-accent/50 hover:bg-raise"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="ml-8 self-end rounded-xl rounded-br-sm bg-raise px-3 py-2 text-sm text-fg">
                    {m.text}
                  </div>
                ) : (
                  <div key={i} className="min-w-0">
                    {m.text && <div className="ai-prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.text) }} />}
                    {m.pending && m.status && (
                      <p className="mt-1 flex items-center gap-2 font-mono text-[11px] text-faint">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
                        {m.status}
                      </p>
                    )}
                    {m.error && <p className="mt-1 text-sm text-loss">{m.error}</p>}
                    {m.meta && !m.pending && <p className="mt-1.5 font-mono text-[10px] text-faint">{m.meta}</p>}
                  </div>
                ),
              )}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
          className="border-t border-line/70 p-3"
        >
          <div className="flex items-end gap-2 rounded-lg border border-line bg-ink px-3 py-2 focus-within:border-accent/60">
            <label htmlFor="askai-input" className="sr-only">
              Your question
            </label>
            <textarea
              id="askai-input"
              ref={inputRef}
              value={input}
              rows={1}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void ask(input);
                }
              }}
              placeholder={messages.length ? "Ask a follow-up…" : "Ask a question…"}
              disabled={health.state !== "ok"}
              className="max-h-32 min-h-[1.5rem] flex-1 resize-none bg-transparent text-sm text-fg outline-none placeholder:text-faint disabled:opacity-60"
            />
            {busy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="shrink-0 rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:text-fg"
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() || health.state !== "ok"}
                aria-label="Send question"
                className="shrink-0 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-ink transition-opacity disabled:opacity-40"
              >
                Send
              </button>
            )}
          </div>
          <p className="mt-1.5 px-1 text-[10px] text-faint">
            Runs locally via opencode with a free model. Answers can be wrong; not financial advice.
          </p>
        </form>
      </section>
    </div>
  );

  return (
    <>
      <button
        onClick={() => show(null)}
        aria-label="Ask AI"
        className="flex h-8 w-8 items-center justify-center gap-1.5 rounded-md border border-line text-muted transition-colors hover:border-accent/60 hover:text-fg sm:w-auto sm:px-2.5"
      >
        <span className="text-accent">
          <SparkIcon />
        </span>
        <span className="hidden text-xs sm:inline">Ask AI</span>
      </button>
      {open && createPortal(drawer, document.body)}
    </>
  );
}

function SetupCard({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-line bg-ink/60 p-4 text-sm">
      <h3 className="font-display text-sm font-bold">Start the local AI bridge</h3>
      <p className="mt-1.5 text-muted">
        Ask AI runs on your own machine through the free{" "}
        <a href="https://opencode.ai" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
          opencode
        </a>{" "}
        CLI. Nothing answered at <code className="font-mono text-xs">{AI_URL}</code>.
      </p>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
        <li>
          Install opencode:
          <pre className="mt-1 overflow-x-auto rounded-md border border-line bg-surface px-2 py-1.5 font-mono text-[11px] text-fg">
            curl -fsSL https://opencode.ai/install | bash
          </pre>
        </li>
        <li>
          In a clone of the Burrito repo:
          <pre className="mt-1 overflow-x-auto rounded-md border border-line bg-surface px-2 py-1.5 font-mono text-[11px] text-fg">
            npm install && npm run ai
          </pre>
        </li>
        <li>Then retry.</li>
      </ol>
      <div className="mt-4 flex items-center gap-3">
        <button onClick={onRetry} className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-ink">
          Retry
        </button>
        <Link href="/docs/ask-ai" className="text-xs text-accent underline underline-offset-2">
          How it works
        </Link>
      </div>
    </div>
  );
}
