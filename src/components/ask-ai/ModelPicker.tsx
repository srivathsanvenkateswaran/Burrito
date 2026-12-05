"use client";

import { useEffect, useRef, useState } from "react";
import type { ModelInfo } from "@/lib/askai";

const TAG_STYLE: Record<string, string> = {
  Recommended: "text-accent",
  Fastest: "text-gain",
  Slow: "text-faint",
  Unreliable: "text-loss",
};

/** The model in use, as a name; opens a list with what is known about each one. */
export default function ModelPicker({
  models,
  value,
  onChange,
}: {
  models: ModelInfo[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const current = models.find((m) => m.id === value) ?? models[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (!current) return null;

  const move = (delta: number) => {
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + delta + items.length) % items.length]?.focus();
  };

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Model: ${current.label}. Change model`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-7 max-w-full items-center gap-1.5 rounded-md px-1.5 text-xs text-muted transition-colors hover:bg-raise hover:text-fg"
      >
        <span className="truncate">{current.label}</span>
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 text-faint" aria-hidden>
          <path d="m6 15 6-6 6 6" />
        </svg>
      </button>

      {open && (
        <div
          className="absolute bottom-full left-0 z-10 mb-2 w-[min(21rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface shadow-2xl"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setOpen(false);
              rootRef.current?.querySelector("button")?.focus();
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              move(1);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              move(-1);
            }
          }}
        >
          <div ref={listRef} role="listbox" aria-label="Model" className="max-h-[min(22rem,55vh)] overflow-y-auto p-1.5">
            {models.map((m) => (
              <button
                key={m.id}
                type="button"
                role="option"
                aria-selected={m.id === current.id}
                onClick={() => {
                  onChange(m.id);
                  setOpen(false);
                  rootRef.current?.querySelector("button")?.focus();
                }}
                className={`flex w-full items-baseline gap-3 rounded-lg px-2.5 py-2 text-left outline-none transition-colors hover:bg-raise focus-visible:bg-raise ${
                  m.id === current.id ? "bg-raise" : ""
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="truncate text-sm text-fg">{m.label}</span>
                    {m.tag && <span className={`shrink-0 text-[11px] ${TAG_STYLE[m.tag]}`}>{m.tag}</span>}
                  </span>
                  {m.note && <span className="mt-0.5 block text-xs text-faint">{m.note}</span>}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted">{m.secs ? `~${m.secs} s` : ""}</span>
              </button>
            ))}
          </div>
          <p className="border-t border-line/70 px-4 py-2 text-[11px] leading-snug text-faint">
            Free models from opencode. Times are for a chart question, measured 2 Dec 2026; they vary with load.
          </p>
        </div>
      )}
    </div>
  );
}
