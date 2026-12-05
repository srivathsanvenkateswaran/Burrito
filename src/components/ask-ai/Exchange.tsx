"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { describeError, fmtClock, fmtDuration, fmtTokens, trailSummary, type ModelInfo } from "@/lib/askai";
import { renderMarkdown } from "./markdown";

export interface Step {
  kind: string;
  title: string;
  detail?: string;
  result?: string;
  ms?: number;
  failed?: boolean;
}

export interface ExchangeData {
  id: number;
  question: string;
  steps: Step[];
  /** What the model is doing now, while pending. */
  status: string | null;
  text: string;
  pending: boolean;
  startedAt: number;
  /** Total time, once finished. */
  ms: number | null;
  error?: string;
  stopped?: boolean;
  model: string;
  modelLabel: string;
  usage?: { input: number; output: number };
}

/** Re-renders a few times a second while `active`, for the running clock. */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

function StepRow({ step }: { step: Step }) {
  const [open, setOpen] = useState(false);
  const meta = [step.result, step.ms !== undefined && step.ms >= 100 ? fmtDuration(step.ms) : null].filter(Boolean).join(" · ");
  const expandable = !!step.detail && (step.kind === "sql" || step.kind === "search");
  const line = (
    <>
      <span aria-hidden className={`mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-[1px] ${step.failed ? "bg-loss" : "bg-faint"}`} />
      <span className="min-w-0 flex-1 text-muted">
        {step.title}
        {step.failed && !step.result && <span className="text-loss"> failed</span>}
      </span>
      {meta && (
        <span className={`shrink-0 text-[11px] ${step.failed ? "text-loss" : "text-faint"}`}>
          {step.failed ? "failed" : meta}
        </span>
      )}
    </>
  );
  return (
    <li>
      {expandable ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          title={open ? "Hide the query" : "Show the query"}
          className="askai-step flex w-full items-start gap-2.5 rounded-md py-1 pl-2 pr-2 text-left transition-colors hover:bg-raise/70"
        >
          {line}
        </button>
      ) : (
        <div className="flex items-start gap-2.5 py-1 pl-2 pr-2">{line}</div>
      )}
      {open && (
        <pre className="mb-1.5 ml-6 mr-2 mt-0.5 overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-line bg-ink px-2.5 py-2 font-mono text-[11px] leading-relaxed text-muted">
          {step.detail}
          {step.failed && step.result ? `\n\n${step.result}` : ""}
        </pre>
      )}
    </li>
  );
}

/** The lookups behind an answer: open while it runs, folded to one line after. */
function Working({ ex }: { ex: ExchangeData }) {
  const now = useNow(ex.pending);
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? ex.pending;
  const elapsed = now - ex.startedAt;

  if (!ex.pending && ex.steps.length === 0 && ex.ms === null) return null;

  return (
    <div className="mt-2.5 text-[13px] leading-snug">
      {!ex.pending && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setToggled(!open)}
          disabled={ex.steps.length === 0}
          className="group -ml-1 flex items-center gap-1.5 rounded-md px-1 py-0.5 text-xs text-faint transition-colors enabled:hover:text-fg"
        >
          {ex.steps.length > 0 && (
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden className={`transition-transform ${open ? "rotate-90" : ""}`}>
              <path d="m9 6 6 6-6 6" />
            </svg>
          )}
          {trailSummary(ex.steps, ex.ms, !!ex.text && !ex.error)}
        </button>
      )}
      {open && (
        <ol className={`border-l border-line ${ex.pending ? "" : "mt-1.5"}`} aria-label="What was looked up">
          {ex.steps.map((s, i) => (
            <StepRow key={i} step={s} />
          ))}
          {ex.pending && (
            <li className="flex items-start gap-2.5 py-1 pl-2 pr-2" role="status">
              <span aria-hidden className="askai-live mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-[1px] bg-accent" />
              <span className="min-w-0 flex-1 text-fg">{ex.status ?? "Working"}</span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted" aria-label={`${Math.floor(elapsed / 1000)} seconds elapsed`}>
                {fmtClock(elapsed)}
              </span>
            </li>
          )}
          {!ex.pending && ex.usage && (
            <li className="py-1 pl-6 pr-2 text-[11px] text-faint">
              {fmtTokens(ex.usage.input)} tokens read, {fmtTokens(ex.usage.output)} written
            </li>
          )}
        </ol>
      )}
      {ex.pending && elapsed > 25_000 && (
        <p className="mt-2 text-xs text-faint">Broad questions run many queries and can take up to two minutes.</p>
      )}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="rounded px-1 text-faint transition-colors hover:text-fg"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

interface Props {
  ex: ExchangeData;
  last: boolean;
  /** Whether dates in the answer can point a chart on the page. */
  liveDates: boolean;
  /** A sound model to offer when this one failed. */
  fallback: ModelInfo | null;
  onRetry: (ex: ExchangeData, model?: string) => void;
}

/** One question with its working and its answer, set as a note rather than a chat bubble. */
function Exchange({ ex, last, liveDates, fallback, onRetry }: Props) {
  const html = useMemo(() => (ex.text ? renderMarkdown(ex.text, liveDates) : ""), [ex.text, liveDates]);
  const err = ex.error ? describeError(ex.error, ex.modelLabel) : null;

  return (
    <article data-exchange={ex.id} className={`askai-exchange border-line/70 px-4 py-5 ${last ? "askai-last" : "border-b"}`}>
      <h3 className="font-display text-[15px] font-bold leading-snug tracking-tight text-fg">{ex.question}</h3>
      <Working ex={ex} />
      {html && <div className="ai-prose mt-3" dangerouslySetInnerHTML={{ __html: html }} />}

      {ex.stopped && !err && (
        <p className="mt-3 text-[13px] text-faint">
          Stopped{ex.ms !== null ? ` after ${fmtDuration(ex.ms)}` : ""}.{" "}
          <button type="button" onClick={() => onRetry(ex)} className="text-accent underline underline-offset-2">
            Ask again
          </button>
        </p>
      )}

      {err && (
        <div role="alert" className="mt-3 border-l-2 border-loss pl-3 text-[13px]">
          <p className="text-fg">{err.title}</p>
          {err.detail && err.detail !== err.title && <p className="mt-0.5 break-words text-muted">{err.detail}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {err.switchModel && fallback && fallback.id !== ex.model && (
              <button
                type="button"
                onClick={() => onRetry(ex, fallback.id)}
                className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-ink"
              >
                Ask {fallback.label} instead
              </button>
            )}
            <button
              type="button"
              onClick={() => onRetry(ex)}
              className="rounded-md border border-line px-2.5 py-1 text-xs text-muted transition-colors hover:border-faint/60 hover:text-fg"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {!ex.pending && ex.text && (
        <p className="mt-3 flex items-center gap-2 text-[11px] text-faint">
          <span>{ex.modelLabel}</span>
          <CopyButton text={ex.text} />
        </p>
      )}
    </article>
  );
}

export default memo(Exchange);
