"use client";

import { CYCLE_PHASES, type CyclePhase } from "@/lib/cyclePhase";

/**
 * "all / election / post-election / midterm / pre-election" pills plus, when
 * the series starts mid-year, an opt-in for that partial first year.
 */
export default function CyclePhaseFilter({
  phase,
  onPhase,
  crypto = false,
  partialYear,
  includePartial,
  onIncludePartial,
}: {
  phase: CyclePhase | "all";
  onPhase: (p: CyclePhase | "all") => void;
  /** Show the halving-cycle alias under each presidential label. */
  crypto?: boolean;
  partialYear?: number;
  includePartial: boolean;
  onIncludePartial: (v: boolean) => void;
}) {
  const options: { id: CyclePhase | "all"; label: string; title: string }[] = [
    { id: "all", label: "all", title: "Every year" },
    ...CYCLE_PHASES.map((p) => ({
      id: p.id,
      label: p.label,
      title: crypto ? `${p.label} years (${p.cryptoAlias} years in the crypto cycle)` : `${p.label} years`,
    })),
  ];
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">cycle year</span>
        <div className="flex flex-wrap gap-0.5 rounded-md bg-ink p-0.5">
          {options.map((o) => (
            <button
              key={o.id}
              title={o.title}
              onClick={() => onPhase(o.id)}
              className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                phase === o.id ? "bg-fg text-ink" : "text-muted hover:bg-raise hover:text-fg"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      {partialYear !== undefined && (
        <label
          className="flex cursor-pointer items-center gap-1.5 font-mono text-xs text-muted"
          title={`${partialYear} is a partial year: the series starts after January`}
        >
          <input
            type="checkbox"
            checked={includePartial}
            onChange={(e) => onIncludePartial(e.target.checked)}
            className="accent-current"
          />
          incl. {partialYear} (partial)
        </label>
      )}
    </div>
  );
}
