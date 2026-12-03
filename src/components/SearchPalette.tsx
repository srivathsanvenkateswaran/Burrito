"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CHARTS, chartBySlug } from "@/lib/charts";
import { chartText, hasChartsPage } from "@/lib/chartText";
import { assetChartSlugs, PAGE_ASSETS, toChartAsset } from "@/lib/assets";
import { TOOLS } from "@/lib/tools/registry";

interface Entry {
  href: string;
  title: string;
  category: string;
  description: string;
  /** Set on asset and asset×chart entries; used to rank an exact ticker match first. */
  symbol?: string;
  /** The asset's name on asset×chart entries, whose titles carry only the ticker ("gold rate hike" → XAU). */
  name?: string;
}

const PAGE_ENTRIES: Entry[] = [
  { href: "/dashboard", title: "Dashboard", category: "Pages", description: "Stats, hero chart, and the full chart index." },
  { href: "/", title: "Home", category: "Pages", description: "Landing page with today's read." },
  { href: "/assets", title: "Assets", category: "Pages", description: "Every tracked asset, grouped by sector." },
  { href: "/tools", title: "Tools", category: "Tools", description: "DCA simulator, exit ladder, forward returns, portfolio optimizer." },
  ...TOOLS.map((t) => ({ href: `/tools/${t.slug}`, title: t.title, category: "Tools", description: t.description })),
  { href: "/docs", title: "Documentation", category: "Docs", description: "Methodology, data pipeline, chart reference, FAQ, Obsidian vault." },
  { href: "/docs/risk-metric", title: "Risk Metric Methodology", category: "Docs", description: "How the 0–1 price risk score is computed, what was recovered from ITC and what was fitted." },
  { href: "/docs/data-pipeline", title: "Data Sources & Pipeline", category: "Docs", description: "Where every number comes from; the self-updating loop." },
  { href: "/docs/snapshot", title: "Market Snapshot", category: "Docs", description: "Today's readings, regenerated daily." },
  { href: "/docs/ask-ai", title: "Ask AI", category: "Docs", description: "Ask questions about any chart, run locally with a free model." },
  { href: "/docs/faq", title: "FAQ", category: "Docs", description: "Why numbers differ, update cadence, licensing." },
];

// the /charts/* pages, with {name}/{symbol} resolved to Bitcoin as those pages do
const CHART_ENTRIES: Entry[] = CHARTS.filter(hasChartsPage).map((c) => {
  const text = chartText(c);
  return { href: `/charts/${c.slug}`, title: text.title, category: c.category, description: text.description };
});

/** Rank: exact symbol match > title prefix > title substring > category > description. 0 = no match. */
function score(entry: Entry, q: string): number {
  const query = q.toLowerCase().trim();
  if (query.length === 0) return 1;
  if (entry.symbol && entry.symbol.toLowerCase() === query) return 1_000_000;
  const t = entry.title.toLowerCase();
  const words = query.split(/\s+/).filter(Boolean);
  let total = 0;
  for (const w of words) {
    if (t.startsWith(w)) total += 100;
    else if (t.includes(w) || entry.name?.toLowerCase().includes(w)) total += 50;
    else if (entry.category.toLowerCase().includes(w)) total += 25;
    else if (entry.description.toLowerCase().includes(w)) total += 10;
    else return 0; // every word must match somewhere
  }
  return total;
}

export default function SearchPalette({ suiteIds }: { suiteIds: string[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // one entry per asset, plus one per asset × chart in its (computed) suite
  const entries = useMemo<Entry[]>(() => {
    const assetEntries: Entry[] = PAGE_ASSETS.flatMap((a) => {
      const chartAsset = toChartAsset(a);
      const assetEntry: Entry[] = [
        {
          href: `/assets/${a.id}`,
          title: `${a.symbol} · ${a.name}`,
          category: a.sector,
          description: a.about,
          symbol: a.symbol,
        },
      ];
      for (const slug of assetChartSlugs(a.id, suiteIds.includes(a.id))) {
        const def = chartBySlug(slug);
        if (!def) continue;
        const text = chartText(def, chartAsset);
        assetEntry.push({
          href: `/assets/${a.id}/${slug}`,
          title: `${a.symbol} · ${text.title}`,
          category: a.sector,
          description: text.description,
          symbol: a.symbol,
          name: a.name,
        });
      }
      return assetEntry;
    });
    return [...PAGE_ENTRIES, ...assetEntries, ...CHART_ENTRIES];
  }, [suiteIds]);

  const results = useMemo(() => {
    const scored = entries.map((e) => ({ e, s: score(e, query) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s);
    return scored.slice(0, 12).map((r) => r.e);
  }, [entries, query]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setSelected(0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-idx="${selected}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const go = (href: string) => {
    close();
    router.push(href);
  };

  return (
    <>
      <button
        onClick={() => {
          setOpen(true);
          setSelected(0);
        }}
        aria-label="Search charts"
        className="flex h-8 items-center gap-2 rounded-md border border-line px-2.5 text-muted transition-colors hover:border-faint/60 hover:text-fg"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <span className="hidden text-xs @[640px]:inline">Search</span>
        <kbd className="hidden rounded border border-line px-1 font-mono text-[10px] text-faint @[960px]:inline">
          ⌘K
        </kbd>
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh]">
            <button
              aria-label="Close search"
              onClick={close}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <div className="relative w-full max-w-lg rounded-xl border border-line bg-surface shadow-2xl">
              <div className="flex items-center gap-2 border-b border-line/70 px-4">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-faint">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelected(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setSelected((s) => Math.min(s + 1, results.length - 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setSelected((s) => Math.max(s - 1, 0));
                    } else if (e.key === "Enter" && results[selected]) {
                      go(results[selected].href);
                    }
                  }}
                  placeholder={`Search ${entries.length} entries… (AAPL, risk, halving, MVRV)`}
                  className="w-full bg-transparent py-3.5 text-sm text-fg outline-none placeholder:text-faint"
                />
              </div>
              <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-1.5">
                {results.length === 0 ? (
                  <div className="px-3 py-8 text-center text-sm text-faint">
                    No charts match &ldquo;{query}&rdquo;
                  </div>
                ) : (
                  results.map((r, i) => (
                    <button
                      key={r.href}
                      data-idx={i}
                      onClick={() => go(r.href)}
                      onMouseEnter={() => setSelected(i)}
                      className={`flex w-full items-baseline gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        i === selected ? "bg-raise" : ""
                      }`}
                    >
                      <span className="w-24 shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                        {r.category}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm text-fg">{r.title}</span>
                        <span className="block truncate text-xs text-muted">{r.description}</span>
                      </span>
                    </button>
                  ))
                )}
              </div>
              <div className="flex gap-4 border-t border-line/70 px-4 py-2 font-mono text-[10px] text-faint">
                <span>↑↓ navigate</span>
                <span>↵ open</span>
                <span>esc close</span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
