"use client";

/**
 * The data pill in the header. Current data shows a quiet "Dec 1 · updated
 * 2h ago"; data that is behind shows "Data through Nov 28 · 4 days behind ·
 * Update". Update starts the refresh pipeline (POST /api/data/refresh) and
 * streams its progress step by step; when it finishes the page's data
 * version moves on, so the charts refetch and the server-rendered numbers
 * refresh without a reload. A run already going (a second tab, or
 * `npm run data:refresh` in a terminal) is attached to, not restarted.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDataVersion } from "./DataVersion";

interface GroupStatus {
  group: string;
  through: string | null;
  newest: string | null;
  expected: string;
  behind: number;
  lagging: { id: string; lastDate: string | null; behind: number }[];
  count: number;
  headline: boolean;
}

interface Status {
  version: string;
  through: string | null;
  behind: number;
  groups: GroupStatus[];
  lastRun: { runId: string; finishedAt: string | null; status: string; trigger: string | null } | null;
  running: { runId: string; startedAt: string; trigger: string } | null;
}

interface StepState {
  id: string;
  label: string;
  optional: boolean;
  status: "pending" | "running" | "ok" | "failed" | "skipped";
  summary?: string;
  ms?: number;
  lastLine?: string;
}

interface RunState {
  steps: StepState[];
  phase?: string;
  done?: { status: string; through?: string | null; error?: string; ms: number };
  error?: string;
}

const AUTO_KEY = "burrito-auto-update";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(d: string | null | undefined): string {
  if (!d) return "—";
  return `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}`;
}

function ago(iso: string | null | undefined): string {
  if (!iso) return "never";
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 90) return "just now";
  if (s < 5400) return `${Math.round(s / 60)}m ago`;
  if (s < 172800) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

function readAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) === "1";
  } catch {
    return false;
  }
}

function applyEvent(run: RunState, ev: Record<string, unknown>): RunState {
  const steps = run.steps.map((s) => ({ ...s }));
  const find = (id: unknown) => steps.find((s) => s.id === id);
  switch (ev.type) {
    case "start":
      return {
        steps: (ev.steps as { id: string; label: string; optional: boolean }[]).map((s) => ({ ...s, status: "pending" })),
      };
    case "step-start": {
      const s = find(ev.step);
      if (s) s.status = "running";
      return { ...run, steps };
    }
    case "log": {
      const s = find(ev.step);
      if (s) s.lastLine = String(ev.line);
      return { ...run, steps };
    }
    case "step-end": {
      const s = find(ev.step);
      if (s) {
        s.status = ev.status as StepState["status"];
        s.summary = ev.summary as string;
        s.ms = ev.ms as number;
      }
      return { ...run, steps };
    }
    case "phase":
      return { ...run, steps, phase: String(ev.text) };
    case "done":
      return {
        ...run,
        steps,
        done: { status: String(ev.status), through: ev.through as string | null, error: ev.error as string | undefined, ms: ev.ms as number },
      };
    default:
      return run;
  }
}

export default function DataStatus({ date }: { date: string }) {
  const router = useRouter();
  const { setVersion } = useDataVersion();
  const [status, setStatus] = useState<Status | null>(null);
  const [run, setRun] = useState<RunState | null>(null);
  const [open, setOpen] = useState(false);
  const [auto, setAuto] = useState(false);
  const streaming = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const loadStatus = useCallback(async (): Promise<Status | null> => {
    try {
      const res = await fetch("/api/data/status", { cache: "no-store" });
      if (!res.ok) return null;
      const s = (await res.json()) as Status;
      setStatus(s);
      return s;
    } catch {
      return null;
    }
  }, []);

  const follow = useCallback(
    async (method: "POST" | "GET") => {
      if (streaming.current) return;
      streaming.current = true;
      setRun((r) => r ?? { steps: [] });
      try {
        const res = await fetch("/api/data/refresh", { method });
        if (!res.ok || !res.body) throw new Error(`refresh ${res.status}`);
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        let finished = false;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i: number;
          while ((i = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, i);
            buf = buf.slice(i + 1);
            if (!line) continue;
            const ev = JSON.parse(line) as Record<string, unknown>;
            if (ev.type === "done") finished = true;
            setRun((r) => applyEvent(r ?? { steps: [] }, ev));
          }
        }
        if (finished) {
          const s = await loadStatus();
          if (s) setVersion(s.version);
          router.refresh();
        }
      } catch (err) {
        setRun((r) => ({ ...(r ?? { steps: [] }), error: String((err as Error).message ?? err) }));
      } finally {
        streaming.current = false;
      }
    },
    [loadStatus, router, setVersion],
  );

  const update = useCallback(() => {
    setRun({ steps: [] });
    setOpen(true);
    void follow("POST");
  }, [follow]);

  // First look: attach to a running refresh, or start one when behind and auto-update is on.
  useEffect(() => {
    let cancelled = false;
    const autoOn = readAuto();
    setAuto(autoOn);
    void loadStatus().then((s) => {
      if (cancelled || !s) return;
      if (s.running) void follow("GET");
      else if (s.behind > 0 && autoOn) update();
    });
    const onVisible = () => {
      if (document.visibilityState === "visible" && !streaming.current) void loadStatus();
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(onVisible, 5 * 60_000);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [follow, loadStatus, update]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const toggleAuto = (v: boolean) => {
    setAuto(v);
    try {
      localStorage.setItem(AUTO_KEY, v ? "1" : "0");
    } catch {
      /* private mode: setting just doesn't persist */
    }
  };

  const active = run && !run.done && !run.error;
  const doneCount = run?.steps.filter((s) => s.status !== "pending" && s.status !== "running").length ?? 0;
  const current = run?.steps.find((s) => s.status === "running");
  const behind = status?.behind ?? 0;
  const through = status?.through ?? date;

  let pill: React.ReactNode;
  if (active) {
    pill = (
      <span className="flex items-center gap-2 rounded-full border border-accent/50 bg-accent/10 px-3 py-1 text-xs text-fg">
        <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
        <span className="hidden sm:inline">Updating</span>
        <span className="font-mono text-[11px] text-muted">
          {run.steps.length ? `${doneCount}/${run.steps.length}` : "…"}
        </span>
        <span className="hidden max-w-[16rem] truncate text-muted lg:inline">{run.phase ?? current?.label ?? "starting"}</span>
      </span>
    );
  } else if (run?.done || run?.error) {
    const ok = run.done && run.done.status !== "failed" && !run.error;
    pill = (
      <span
        className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
          ok ? "border-gain/50 text-gain" : "border-loss/50 text-loss"
        }`}
      >
        {ok ? `Updated · data through ${shortDate(run.done?.through)}` : "Update failed · details"}
      </span>
    );
  } else if (behind > 0) {
    pill = (
      <span className="flex items-center gap-2 whitespace-nowrap rounded-full border border-transparent py-1 text-xs text-fg @[520px]:border-accent/60 @[520px]:bg-accent/10 @[520px]:px-3">
        <span className="hidden @[900px]:inline">Data through {shortDate(through)}</span>
        <span className="hidden text-accent @[520px]:inline">
          {behind} {behind === 1 ? "day" : "days"} behind
        </span>
        <span className="rounded-full bg-fg px-2 py-0.5 text-[11px] font-medium text-ink">Update</span>
      </span>
    );
  } else {
    pill = (
      <span className="hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.15em] text-faint @[900px]:inline">
        {through}
        {status?.lastRun?.finishedAt && <span className="normal-case tracking-normal"> · updated {ago(status.lastRun.finishedAt)}</span>}
      </span>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        data-testid="data-status"
        onClick={() => {
          if (!active && !run?.done && behind > 0) update();
          else setOpen((o) => !o);
        }}
        className="flex items-center"
        aria-expanded={open}
        title="Data status"
      >
        {pill}
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-30 w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-4 text-xs shadow-xl">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <div className="font-medium text-fg">
                {active ? "Updating data" : run?.done ? "Update finished" : "Data status"}
              </div>
              <div className="text-faint">
                {active
                  ? "Fetching from the last stored day to now, then recomputing."
                  : `BTC through ${through} · last update ${ago(status?.lastRun?.finishedAt)}`}
              </div>
            </div>
            {!active && (
              <button
                type="button"
                onClick={update}
                className="shrink-0 rounded-md bg-fg px-2.5 py-1.5 text-[11px] font-medium text-ink transition-opacity hover:opacity-85"
              >
                Update now
              </button>
            )}
          </div>

          {run && run.steps.length > 0 && (
            <ol className="mb-3 max-h-72 space-y-1 overflow-y-auto pr-1" data-testid="refresh-steps">
              {run.steps.map((s) => (
                <li key={s.id} className="flex gap-2">
                  <span
                    className={`w-3 shrink-0 text-center ${
                      s.status === "ok"
                        ? "text-gain"
                        : s.status === "failed"
                          ? s.optional
                            ? "text-accent"
                            : "text-loss"
                          : s.status === "running"
                            ? "animate-pulse text-accent"
                            : "text-faint"
                    }`}
                  >
                    {s.status === "ok" ? "✓" : s.status === "failed" ? (s.optional ? "!" : "✗") : s.status === "running" ? "•" : s.status === "skipped" ? "–" : "·"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={s.status === "pending" ? "text-faint" : "text-fg"}>{s.label}</span>
                    {s.ms !== undefined && s.status !== "skipped" && (
                      <span className="ml-1 font-mono text-[10px] text-faint">{(s.ms / 1000).toFixed(1)}s</span>
                    )}
                    {(s.summary || (s.status === "running" && s.lastLine)) && (
                      <span className="block truncate text-muted" title={s.summary ?? s.lastLine}>
                        {s.status === "running" ? s.lastLine : s.summary}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {run?.phase && !run.done && <div className="mb-3 text-muted">{run.phase}</div>}
          {run?.done && (
            <div className={`mb-3 ${run.done.status === "failed" ? "text-loss" : "text-muted"}`}>
              {run.done.status === "failed"
                ? `Failed: ${run.done.error ?? "see the steps above"}. The previous data is untouched.`
                : `Done in ${(run.done.ms / 1000).toFixed(0)}s: data through ${run.done.through}.` +
                  (run.done.status === "partial" ? " Some sources failed; the rest were updated." : "")}
            </div>
          )}
          {run?.error && <div className="mb-3 text-loss">{run.error}</div>}

          {status && !active && (
            <table className="mb-3 w-full">
              <tbody>
                {status.groups.map((g) => (
                  <tr key={g.group} className="border-t border-line/60">
                    <td className="py-1 pr-2 text-muted">{g.group}</td>
                    <td className="py-1 pr-2 text-right font-mono text-fg">{g.through}</td>
                    <td className={`py-1 text-right ${g.headline && g.behind > 0 ? "text-accent" : "text-faint"}`}>
                      {g.headline ? (g.behind > 0 ? `${g.behind} behind` : "current") : ""}
                      {g.lagging.length > 0 && g.headline && (
                        <span className="block text-[10px] text-faint" title={g.lagging.map((l) => `${l.id} ${l.lastDate}`).join(", ")}>
                          {g.lagging.length} lagging
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-muted">
            <input type="checkbox" checked={auto} onChange={(e) => toggleAuto(e.target.checked)} />
            Update automatically when I open Burrito and the data is behind
          </label>
        </div>
      )}
    </div>
  );
}
