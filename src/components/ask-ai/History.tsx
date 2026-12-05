"use client";

/**
 * Past Ask AI conversations, newest first, grouped by day. Typing searches
 * every question and answer on the server; with an empty box the list is the
 * one the panel already holds. Opening one hands it back to the panel.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { contextFor, fmtWhen, historyGroup } from "@/lib/askai";
import type { ConversationSummary } from "@/lib/server/askHistory";

export type { ConversationSummary };

interface Props {
  /** The full list, newest first; null while it loads. */
  items: ConversationSummary[] | null;
  error: string | null;
  /** The conversation open in the panel, highlighted. */
  currentId: string | null;
  onOpen: (c: ConversationSummary) => void;
  /** Resolves true once it's gone. */
  onDelete: (c: ConversationSummary) => Promise<boolean>;
  onRetry: () => void;
}

export function scopeLabel(c: Pick<ConversationSummary, "asset" | "slug">): string {
  if (!c.asset) return "All charts";
  return contextFor(c.asset, c.slug)?.label ?? `${c.asset.toUpperCase()} · ${c.slug}`;
}

export default function History({ items, error, currentId, onOpen, onDelete, onRetry }: Props) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<ConversationSummary[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** Day headings are relative to when the list was opened. */
  const [now] = useState(() => Date.now());

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
  }, []);

  const q = query.trim();
  useEffect(() => {
    if (!q) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/ask/history?q=${encodeURIComponent(q)}&limit=200`, { signal: ctrl.signal, cache: "no-store" });
        const body = (await res.json()) as { conversations: ConversationSummary[] };
        setFound(body.conversations);
      } catch {
        if (!ctrl.signal.aborted) setFound([]);
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const list = q ? found : items;

  const remove = async (c: ConversationSummary) => {
    if (await onDelete(c)) setFound((f) => f?.filter((x) => x.id !== c.id) ?? null);
    setConfirming(null);
  };

  const groups = useMemo(() => {
    const out: { heading: string; rows: ConversationSummary[] }[] = [];
    for (const c of list ?? []) {
      const heading = historyGroup(c.updatedAt, now);
      if (out.at(-1)?.heading !== heading) out.push({ heading, rows: [] });
      out.at(-1)!.rows.push(c);
    }
    return out;
  }, [list, now]);

  return (
    <div className="px-3 pb-4 pt-3">
      <div className="relative">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <label htmlFor="askai-history-search" className="sr-only">
          Search past questions and answers
        </label>
        <input
          id="askai-history-search"
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions and answers"
          autoComplete="off"
          className="h-8 w-full rounded-md border border-line bg-ink pl-8 pr-2.5 text-sm text-fg outline-none transition-colors placeholder:text-faint focus:border-accent/60"
        />
      </div>

      {error && !q ? (
        <div className="px-1 pt-5 text-sm text-muted" role="alert">
          <p>Couldn&apos;t load your conversations. {error}</p>
          <button type="button" onClick={onRetry} className="mt-2 text-xs text-accent underline underline-offset-2">
            Try again
          </button>
        </div>
      ) : list === null || (q && searching && !found) ? (
        <p className="px-1 pt-5 text-sm text-faint" role="status">
          {q ? "Searching" : "Loading your conversations"}
        </p>
      ) : list.length === 0 ? (
        <p className="px-1 pt-5 text-sm leading-relaxed text-muted" role="status">
          {q
            ? `No question or answer mentions “${q}”.`
            : "No conversations yet. Each one you have is kept here, so you can come back to it, read it again or ask a follow-up."}
        </p>
      ) : (
        <div className="mt-2" aria-busy={searching}>
          {q && (
            <p className="px-1 pb-1 pt-2 text-[11px] text-faint" role="status">
              {list.length === 1 ? "1 conversation mentions" : `${list.length} conversations mention`} “{q}”
            </p>
          )}
          {groups.map((g) => (
            <section key={g.heading} aria-label={g.heading}>
              <h3 className="px-1 pb-1 pt-3 font-mono text-[10px] uppercase tracking-wider text-faint">{g.heading}</h3>
              <ul>
                {g.rows.map((c) => {
                  const current = c.id === currentId;
                  return (
                    <li key={c.id} className="group relative">
                      {confirming === c.id ? (
                        <div className="flex items-center gap-2 rounded-md bg-raise px-2 py-2 text-xs" role="alert">
                          <span className="min-w-0 flex-1 truncate text-muted">Delete “{c.title}”?</span>
                          <button
                            type="button"
                            autoFocus
                            onClick={() => void remove(c)}
                            className="shrink-0 rounded-md bg-loss px-2 py-1 font-medium text-ink"
                          >
                            Delete
                          </button>
                          <button type="button" onClick={() => setConfirming(null)} className="shrink-0 rounded-md px-2 py-1 text-muted hover:text-fg">
                            Keep
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpen(c)}
                            aria-current={current ? "true" : undefined}
                            className={`flex w-full flex-col gap-0.5 rounded-md py-2 pl-2 pr-9 text-left transition-colors hover:bg-raise/70 ${current ? "bg-raise" : ""}`}
                          >
                            <span className="line-clamp-2 text-sm leading-snug text-fg">{c.title}</span>
                            <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-faint">
                              <span className="min-w-0 truncate">{scopeLabel(c)}</span>
                              <span aria-hidden>·</span>
                              <span className="shrink-0">{c.count === 1 ? "1 question" : `${c.count} questions`}</span>
                              <span aria-hidden>·</span>
                              <span className="shrink-0 tabular-nums">{fmtWhen(c.updatedAt, now)}</span>
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirming(c.id)}
                            aria-label={`Delete “${c.title}”`}
                            title="Delete"
                            className="absolute right-1 top-1.5 flex h-7 w-7 items-center justify-center rounded-md text-faint opacity-0 transition-opacity hover:bg-ink hover:text-loss focus-visible:opacity-100 group-hover:opacity-100 [@media(pointer:coarse)]:opacity-100"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                            </svg>
                          </button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
