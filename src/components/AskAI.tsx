"use client";

/**
 * Ask AI: an analyst's panel docked beside the chart, backed by the app's own
 * /api/ask route (src/lib/server/ask.ts), which runs the opencode CLI with a
 * free model.
 *
 * On wide screens the panel is a column of the app layout (it portals into
 * `#askai-dock`), so the chart stays on screen and readable while you ask
 * about it; below 1100px it floats over the right edge, and on phones it is a
 * full-screen sheet. What it looks at follows the page: on a chart page it
 * reads that chart, elsewhere it answers about everything. A conversation
 * stays with the chart it started on, and each chart keeps its own.
 *
 * Mount once (the Header does). Chart pages open it with `openAskAI()`.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  contextForPath,
  contextKey,
  fallbackModel,
  modelLabel,
  modelList,
  starters,
  type AskContext,
} from "@/lib/askai";
import { pointChartsAt, useHasDateCharts } from "@/lib/chartFocus";
import { CHARTS } from "@/lib/charts";
import Exchange, { type ExchangeData, type Step } from "./ask-ai/Exchange";
import ModelPicker from "./ask-ai/ModelPicker";

const AI_URL = "/api/ask";
const OPEN_EVENT = "burrito:ask-ai";
const MODEL_KEY = "burrito.askai.model";
const OPEN_KEY = "burrito.askai.open";
/** From this width the panel is a column beside the page instead of floating over it. */
const DOCK_QUERY = "(min-width: 1100px)";
const SHEET_QUERY = "(max-width: 639px)";

/** Open the panel on the chart the page shows, from anywhere. */
export function openAskAI() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

// ------------------------------------------------------------- small stores

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage blocked; the choice just won't persist
  }
}

/** Whether the panel is open. A docked panel stays open across reloads; a sheet never reopens itself. */
const openStore = {
  value: false,
  restored: false,
  subs: new Set<() => void>(),
  subscribe(fn: () => void) {
    openStore.subs.add(fn);
    return () => {
      openStore.subs.delete(fn);
    };
  },
  get() {
    if (!openStore.restored) {
      openStore.restored = true;
      openStore.value = storageGet(OPEN_KEY) === "1" && window.matchMedia(DOCK_QUERY).matches;
    }
    return openStore.value;
  },
  set(open: boolean) {
    openStore.restored = true;
    openStore.value = open;
    storageSet(OPEN_KEY, open ? "1" : "0");
    openStore.subs.forEach((f) => f());
  },
};

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (fn) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", fn);
      return () => mq.removeEventListener("change", fn);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const noSubscribe = () => () => {};

// --------------------------------------------------------------------- types

type Health =
  | { state: "idle" | "checking" }
  | { state: "down"; error?: string }
  | { state: "ok"; models: string[]; defaultModel: string };

type StreamEvent =
  | { type: "status"; text: string }
  | ({ type: "step" } & Step)
  | { type: "text"; text: string }
  | { type: "done"; sessionId: string | null; model: string; usage?: { input: number; output: number } }
  | { type: "error"; message: string };

interface Thread {
  exchanges: ExchangeData[];
  sessionId: string | null;
}

const EMPTY: Thread = { exchanges: [], sessionId: null };

// --------------------------------------------------------------------- icons

/** A reading taken off a line: the panel's mark, in place of a generic sparkle. */
function AskIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 17l5-6 4 3 4-7" />
      <circle cx="18.5" cy="5.5" r="2.5" />
      <path d="M3 21h18" opacity=".45" />
    </svg>
  );
}

const iconButton =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-raise hover:text-fg";

/** The "Ask AI" button for a chart page's header. */
export function AskAIChartButton({ label }: { label: string }) {
  return (
    <button
      onClick={openAskAI}
      aria-label={`Ask AI about ${label}`}
      className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line px-2.5 text-xs text-muted transition-colors hover:border-accent/60 hover:text-fg"
    >
      <span className="text-accent">
        <AskIcon size={13} />
      </span>
      Ask AI
    </button>
  );
}

// --------------------------------------------------------------------- panel

/** Header entry point plus the panel itself. `dataDate` is the latest day in the database. */
export default function AskAI({ dataDate }: { dataDate?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const open = useSyncExternalStore(openStore.subscribe, openStore.get, () => false);
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const docked = useMedia(DOCK_QUERY);
  const sheet = useMedia(SHEET_QUERY);
  const hasDateCharts = useHasDateCharts();
  const liveDates = docked && hasDateCharts;

  const pageCtx = useMemo(() => contextForPath(pathname), [pathname]);
  /** Set once a conversation starts or a scope is chosen by hand; null means "follow the page". */
  const [pinned, setPinned] = useState<{ ctx: AskContext | null; path: string } | null>(null);
  const activeCtx = pinned ? pinned.ctx : pageCtx;
  const key = contextKey(activeCtx);
  const [threads, setThreads] = useState<Record<string, Thread>>({});
  const thread = threads[key] ?? EMPTY;
  const busy = thread.exchanges.some((e) => e.pending);

  const [health, setHealthState] = useState<Health>({ state: "idle" });
  const healthRef = useRef<Health>(health);
  const [model, setModel] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const panelRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const wantFocus = useRef(false);
  const controllers = useRef(new Map<number, AbortController>());
  const seq = useRef(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setHealth = useCallback((h: Health) => {
    healthRef.current = h;
    setHealthState(h);
  }, []);

  const checkHealth = useCallback(async () => {
    healthRef.current = { state: "checking" };
    try {
      const res = await fetch(AI_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { ok: boolean; models: string[]; defaultModel: string; error?: string };
      if (!body.ok) {
        setHealth({ state: "down", error: body.error });
        return;
      }
      setHealth({ state: "ok", models: body.models, defaultModel: body.defaultModel });
      setModel((cur) => {
        const saved = cur ?? storageGet(MODEL_KEY);
        return saved && body.models.includes(saved) ? saved : body.defaultModel;
      });
    } catch {
      setHealth({ state: "down" });
    }
  }, [setHealth]);

  const openPanel = useCallback(() => {
    if (!openStore.get()) returnFocus.current = document.activeElement as HTMLElement | null;
    wantFocus.current = true;
    openStore.set(true);
    // Already open: the effect below won't run again, so focus here.
    inputRef.current?.focus();
  }, []);

  const closePanel = useCallback(() => {
    openStore.set(false);
    pointChartsAt(null);
    const back = returnFocus.current;
    (back?.isConnected && back !== document.body ? back : triggerRef.current)?.focus();
    returnFocus.current = null;
  }, []);

  // Chart pages open the panel on their chart.
  useEffect(() => {
    const onOpen = () => {
      setPinned(null);
      openPanel();
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [openPanel]);

  // Cmd/Ctrl+J: open; when open, jump to the question box, or close from inside it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "j") return;
      e.preventDefault();
      if (openStore.get() && panelRef.current?.contains(document.activeElement)) closePanel();
      else openPanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPanel, closePanel]);

  useEffect(() => {
    if (!open) return;
    const h = healthRef.current.state;
    if (h === "idle" || h === "down") void checkHealth();
    if (wantFocus.current) {
      wantFocus.current = false;
      // On a phone the keyboard would cover the suggested questions.
      if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
      else panelRef.current?.focus();
    }
  }, [open, checkHealth]);

  // A full-screen sheet owns the screen: the page behind must not scroll.
  useEffect(() => {
    if (!(open && sheet)) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, sheet]);

  useEffect(() => {
    const map = controllers.current;
    return () => {
      map.forEach((c) => c.abort());
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  // The newest question goes to the top of the view, so its answer reads from the first line.
  const lastId = thread.exchanges.at(-1)?.id;
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || lastId === undefined) return;
    const el = box.querySelector<HTMLElement>(`[data-exchange="${lastId}"]`);
    if (el) box.scrollTop = el.offsetTop;
  }, [lastId, key, open]);

  // The last note is at least as tall as the view, so a new question can sit at its top.
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || !open) return;
    const sync = () => box.style.setProperty("--askai-view", `${box.clientHeight}px`);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(box);
    return () => ro.disconnect();
  }, [open]);

  const flash = (text: string) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4000);
  };

  const ask = async (question: string, opts: { model?: string; replace?: number } = {}) => {
    const q = question.trim();
    if (!q || health.state !== "ok") return;
    const k = key;
    const current = threads[k] ?? EMPTY;
    if (current.exchanges.some((e) => e.pending)) return;
    const useModel = opts.model ?? model ?? health.defaultModel;
    if (opts.model) {
      setModel(opts.model);
      storageSet(MODEL_KEY, opts.model);
    }
    const id = ++seq.current;
    const ex: ExchangeData = {
      id,
      question: q,
      steps: [],
      status: "Connecting",
      text: "",
      pending: true,
      startedAt: Date.now(),
      ms: null,
      model: useModel,
      modelLabel: modelLabel(useModel),
    };
    setPinned((p) => p ?? { ctx: activeCtx, path: pathname });
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "";
    setThreads((ts) => {
      const t = ts[k] ?? EMPTY;
      return { ...ts, [k]: { ...t, exchanges: [...t.exchanges.filter((e) => e.id !== opts.replace), ex] } };
    });
    const patch = (fn: (e: ExchangeData) => ExchangeData) =>
      setThreads((ts) => {
        const t = ts[k];
        if (!t?.exchanges.some((e) => e.id === id)) return ts;
        return { ...ts, [k]: { ...t, exchanges: t.exchanges.map((e) => (e.id === id ? fn(e) : e)) } };
      });

    const ctrl = new AbortController();
    controllers.current.set(id, ctrl);
    const started = performance.now();
    try {
      const res = await fetch(AI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          asset: activeCtx?.asset,
          slug: activeCtx?.slug,
          model: useModel,
          sessionId: current.sessionId,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error ?? `Ask AI answered ${res.status}`);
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
          if (ev.type === "status") patch((e) => ({ ...e, status: ev.text }));
          else if (ev.type === "step") {
            const step: Step = { kind: ev.kind, title: ev.title, detail: ev.detail, result: ev.result, ms: ev.ms, failed: ev.failed };
            patch((e) => ({ ...e, steps: [...e.steps, step] }));
          } else if (ev.type === "text") patch((e) => ({ ...e, text: e.text + ev.text, status: "Writing the answer" }));
          else if (ev.type === "error") patch((e) => ({ ...e, error: ev.message }));
          else if (ev.type === "done") {
            patch((e) => ({ ...e, usage: ev.usage }));
            if (ev.sessionId) {
              setThreads((ts) => (ts[k]?.exchanges.some((e) => e.id === id) ? { ...ts, [k]: { ...ts[k], sessionId: ev.sessionId } } : ts));
            }
          }
        }
      }
    } catch (err) {
      if (ctrl.signal.aborted) patch((e) => ({ ...e, stopped: true }));
      else {
        patch((e) => ({ ...e, error: (err as Error).message || "The request failed." }));
      }
    } finally {
      const ms = performance.now() - started;
      patch((e) => ({ ...e, pending: false, status: null, ms }));
      controllers.current.delete(id);
    }
  };

  const stop = () => {
    for (const e of thread.exchanges) if (e.pending) controllers.current.get(e.id)?.abort();
  };

  const newThread = () => {
    for (const e of thread.exchanges) controllers.current.get(e.id)?.abort();
    setThreads((ts) => {
      const rest = { ...ts };
      delete rest[key];
      return rest;
    });
    setPinned(null);
    pointChartsAt(null);
    inputRef.current?.focus();
  };

  const onRetry = (ex: ExchangeData, withModel?: string) => void ask(ex.question, { model: withModel, replace: ex.id });

  /** Dates point the chart; site links navigate without a page load. */
  const onThreadClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const dateEl = target.closest<HTMLElement>("[data-date]");
    if (dateEl) {
      const date = dateEl.dataset.date!;
      e.currentTarget.querySelectorAll(".ai-date[aria-pressed]").forEach((el) => el.removeAttribute("aria-pressed"));
      if (pointChartsAt(date)) dateEl.setAttribute("aria-pressed", "true");
      else flash(`The chart on this page has no data for ${date}.`);
      return;
    }
    const link = target.closest<HTMLAnchorElement>("a[data-nav]");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    router.push(link.getAttribute("href")!);
    if (!docked) closePanel();
  };

  const onPanelKey = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closePanel();
    } else if (e.key === "Tab" && sheet) {
      // A sheet is modal: keep Tab inside it.
      const items = [...(panelRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], textarea:not(:disabled)") ?? [])];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const models = useMemo(
    () => (health.state === "ok" ? modelList(health.models, health.defaultModel) : []),
    [health],
  );
  const fallback = useMemo(
    () => (health.state === "ok" ? fallbackModel(health.models, health.defaultModel, model) : null),
    [health, model],
  );
  const suggestions = useMemo(() => starters(activeCtx), [activeCtx]);

  /** The chart the scope switch offers: the conversation's, else the page's. */
  const scopeChart = activeCtx ?? pageCtx;
  /** The page moved on to another chart while this conversation stayed put. */
  const elsewhere = pinned && pageCtx && pinned.path !== pathname && contextKey(pageCtx) !== key ? pageCtx : null;

  const segment = (active: boolean) =>
    `flex h-7 min-w-0 items-center gap-1.5 rounded-[5px] px-2.5 text-xs transition-colors ${
      active ? "bg-raise text-fg shadow-[inset_0_0_0_1px_var(--line)]" : "text-muted hover:text-fg"
    }`;

  const panel = (
    <aside
      ref={panelRef}
      tabIndex={-1}
      role={sheet ? "dialog" : "complementary"}
      aria-modal={sheet ? true : undefined}
      aria-label="Ask AI"
      onKeyDown={onPanelKey}
      className={`askai-panel papel-edge flex flex-col border-line bg-surface outline-none ${liveDates ? "askai-dates-live" : ""}`}
    >
      <header className="flex h-12 shrink-0 items-center gap-1 border-b border-line pl-3 pr-2">
        {scopeChart ? (
          <div role="radiogroup" aria-label="What to ask about" className="flex min-w-0 items-center gap-0.5 rounded-md bg-ink p-0.5">
            <button
              type="button"
              role="radio"
              aria-checked={!!activeCtx}
              title={`Ask about the ${scopeChart.label} chart`}
              onClick={() => setPinned(pageCtx && !activeCtx ? null : pinned)}
              className={segment(!!activeCtx)}
            >
              {scopeChart.symbol && <span className="shrink-0 font-mono text-[10px] text-faint">{scopeChart.symbol}</span>}
              <span className="truncate">{scopeChart.title}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={!activeCtx}
              title="Ask about any chart, asset or the data as a whole"
              onClick={() => setPinned({ ctx: null, path: pathname })}
              className={`${segment(!activeCtx)} shrink-0`}
            >
              All charts
            </button>
          </div>
        ) : (
          <h2 className="flex min-w-0 items-baseline gap-2 pl-1">
            <span className="font-display text-sm font-bold tracking-tight">Ask AI</span>
            <span className="truncate text-xs text-faint">all charts and data</span>
          </h2>
        )}
        <div className="ml-auto flex shrink-0 items-center">
          {thread.exchanges.length > 0 && (
            <button type="button" onClick={newThread} aria-label="Start a new conversation" title="New conversation" className={iconButton}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          )}
          <button type="button" onClick={closePanel} aria-label="Close Ask AI" title="Close (Esc)" className={iconButton}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </header>

      <div ref={scrollRef} onClick={onThreadClick} className="askai-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {health.state === "down" ? (
          <SetupCard onRetry={checkHealth} error={health.error} />
        ) : health.state !== "ok" ? (
          <p className="px-4 py-6 text-sm text-faint" role="status">
            Looking for opencode on this machine
          </p>
        ) : thread.exchanges.length === 0 ? (
          <div className="px-4 pb-4 pt-6">
            <h2 className="font-display text-2xl font-bold leading-tight tracking-tight">{activeCtx ? activeCtx.title : "All of Burrito"}</h2>
            <p className="mt-1.5 font-mono text-[11px] text-muted">
              {activeCtx
                ? [activeCtx.symbol, activeCtx.category, dataDate && `data through ${dataDate}`].filter(Boolean).join(" · ")
                : [`${CHARTS.length} charts`, dataDate && `data through ${dataDate}`].filter(Boolean).join(" · ")}
            </p>
            <p className="mt-3 max-w-[34rem] text-sm leading-relaxed text-muted">
              {activeCtx
                ? "Answers are worked out from the series this chart plots, and from Burrito's database when a question needs more."
                : "Ask what the data says today, how an asset compares with its history, or which chart answers a question."}
              {liveDates && activeCtx ? " Click a date in an answer to mark that day on the chart." : ""}
            </p>
            <ul className="mt-5 border-t border-line/70">
              {suggestions.map((s) => (
                <li key={s} className="border-b border-line/70">
                  <button
                    type="button"
                    onClick={() => void ask(s)}
                    className="group flex w-full items-center gap-3 py-2.5 pl-1 pr-1 text-left text-sm text-fg transition-colors hover:bg-raise/60"
                  >
                    <span className="min-w-0 flex-1">{s}</span>
                    <span aria-hidden className="shrink-0 font-mono text-[10px] text-faint opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      ask
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div aria-live="polite">
            {thread.exchanges.map((ex, i) => (
              <Exchange
                key={ex.id}
                ex={ex}
                last={i === thread.exchanges.length - 1}
                fallback={fallback}
                liveDates={liveDates}
                onRetry={onRetry}
              />
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
        className="shrink-0 border-t border-line px-3 pb-2.5 pt-3"
      >
        {(notice || elsewhere) && (
          <p className="mb-2 flex items-baseline gap-2 px-1 text-xs text-muted" role="status">
            {notice ? (
              notice
            ) : (
              <>
                <span className="min-w-0 truncate">You&apos;re now on {elsewhere!.label}.</span>
                <button type="button" onClick={() => setPinned(null)} className="shrink-0 text-accent underline underline-offset-2">
                  Ask about it
                </button>
              </>
            )}
          </p>
        )}
        <div className="rounded-lg border border-line bg-ink transition-colors focus-within:border-accent/60">
          <label htmlFor="askai-input" className="sr-only">
            Your question. Enter sends, Shift+Enter adds a line.
          </label>
          <textarea
            id="askai-input"
            ref={inputRef}
            value={input}
            rows={1}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void ask(input);
              }
            }}
            placeholder={
              thread.exchanges.length ? "Ask a follow-up" : activeCtx ? `Ask about ${activeCtx.title}` : "Ask about any chart or asset"
            }
            disabled={health.state === "down"}
            className="block max-h-40 min-h-[2.5rem] w-full resize-none bg-transparent px-3 pb-1 pt-2.5 text-sm leading-relaxed text-fg outline-none placeholder:text-faint disabled:opacity-60"
          />
          <div className="flex items-center gap-2 pb-1.5 pl-1.5 pr-1.5">
            {models.length > 0 && (
              <ModelPicker
                models={models}
                value={model ?? (health.state === "ok" ? health.defaultModel : "")}
                onChange={(m) => {
                  setModel(m);
                  storageSet(MODEL_KEY, m);
                  inputRef.current?.focus();
                }}
              />
            )}
            <span className="ml-auto" />
            {busy ? (
              <button
                type="button"
                onClick={stop}
                className="flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs text-fg transition-colors hover:border-faint/60"
              >
                <span aria-hidden className="h-2 w-2 rounded-[1px] bg-loss" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() || health.state !== "ok"}
                className="flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-ink transition-opacity disabled:opacity-35"
              >
                Ask
                <kbd className="hidden font-mono text-[10px] opacity-70 sm:inline">↵</kbd>
              </button>
            )}
          </div>
        </div>
        <p className="mt-1.5 px-1 text-[10px] leading-snug text-faint">
          A free model reads Burrito&apos;s numbers for you; it can misread them. Not financial advice.
        </p>
      </form>
    </aside>
  );

  return (
    <>
      <button
        ref={triggerRef}
        onClick={() => (open ? closePanel() : openPanel())}
        aria-label="Ask AI"
        aria-expanded={open}
        title="Ask AI (⌘J)"
        className={`flex h-8 w-8 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border text-muted transition-colors hover:text-fg @[640px]:w-auto @[640px]:px-2.5 ${
          open ? "border-accent/60 text-fg" : "border-line hover:border-accent/60"
        }`}
      >
        <span className="text-accent">
          <AskIcon size={13} />
        </span>
        <span className="hidden text-xs @[640px]:inline">Ask AI</span>
        <kbd className="hidden rounded border border-line px-1 font-mono text-[10px] text-faint @[960px]:inline">⌘J</kbd>
      </button>
      {mounted && open && createPortal(panel, document.getElementById("askai-dock") ?? document.body)}
    </>
  );
}

function SetupCard({ onRetry, error }: { onRetry: () => void; error?: string }) {
  return (
    <div className="px-4 pb-4 pt-6 text-sm">
      <h2 className="font-display text-xl font-bold tracking-tight">Ask AI needs opencode</h2>
      <p className="mt-2 leading-relaxed text-muted">
        Answers come from a free model that runs through the{" "}
        <a href="https://opencode.ai" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
          opencode
        </a>{" "}
        CLI on this machine. {error?.split(/(?<=\.)\s/)[0] ?? "Burrito's server didn't respond, so it couldn't check for it."}
      </p>
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-muted">
        <li>
          Install it:
          <pre className="mt-1.5 overflow-x-auto rounded-md border border-line bg-ink px-2.5 py-2 font-mono text-[11px] text-fg">
            curl -fsSL https://opencode.ai/install | bash
          </pre>
        </li>
        <li>
          Run <code className="font-mono text-xs text-fg">opencode</code> once to sign in to its free tier.
        </li>
      </ol>
      <div className="mt-5 flex items-center gap-4">
        <button type="button" onClick={onRetry} className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-ink">
          Check again
        </button>
        <Link href="/docs/ask-ai" data-nav className="text-xs text-accent underline underline-offset-2">
          How Ask AI works
        </Link>
      </div>
    </div>
  );
}
