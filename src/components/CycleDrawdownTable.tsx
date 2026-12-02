"use client";

import { useState } from "react";
import type { CycleDrawdown } from "@/lib/cycleStats";

function price(v: number): string {
  if (v >= 1000) return `$${Math.round(v).toLocaleString("en-US")}`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  return `$${v.toPrecision(3)}`;
}

function pct(v: number): string {
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
}

function signed(v: number, unit: string, digits = 1): string {
  return `${v >= 0 ? "+" : ""}${v.toFixed(digits)}${unit}`;
}

const btn = (active: boolean) =>
  `rounded px-2.5 py-1 font-mono text-xs transition-colors ${
    active ? "bg-fg text-ink" : "text-muted hover:bg-raise hover:text-fg"
  }`;

/**
 * One row per cycle: peak, trough, depth, duration, recovery and change vs the
 * prior cycle. With `intraday` the table can switch between close-to-close
 * and high → low measurement.
 */
export default function CycleDrawdownTable({
  cycles: closeCycles,
  intraday,
}: {
  cycles: CycleDrawdown[];
  intraday?: CycleDrawdown[];
}) {
  const [measure, setMeasure] = useState<"close" | "intraday">("close");
  const hl = measure === "intraday" && intraday !== undefined;
  const cycles = hl ? intraday : closeCycles;
  const current = cycles.find((c) => c.inProgress);
  return (
    <div className="rounded-xl border border-line bg-surface/50 p-4 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]">
      {intraday && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="flex gap-0.5 rounded-md bg-ink p-0.5" role="group" aria-label="Drawdown measure">
            <button type="button" className={btn(!hl)} aria-pressed={!hl} onClick={() => setMeasure("close")}>
              closes
            </button>
            <button type="button" className={btn(hl)} aria-pressed={hl} onClick={() => setMeasure("intraday")}>
              intraday high → low
            </button>
          </div>
          <span className="font-mono text-[11px] text-faint">
            {hl ? "highest daily high to lowest daily low; close-only history uses the close" : "daily close to daily close"}
          </span>
        </div>
      )}
      {current && (
        <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2 font-mono text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-[0.15em] text-faint">cycle in progress</div>
            <div className="text-fg">peak {current.peakDate} at {price(current.peakPrice)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.15em] text-faint">since peak</div>
            <div className="text-fg">
              {current.daysSincePeak} days ({(current.daysSincePeak / 7).toFixed(1)} weeks)
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.15em] text-faint">drawdown now</div>
            <div className="text-fg">
              {pct(current.currentDrawdownPct)} at {price(current.lastPrice)} ({current.lastDate})
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.15em] text-faint">deepest so far</div>
            <div className="text-fg">
              {pct(current.drawdownPct)} on {current.troughDate}, day {current.daysToTrough}
            </div>
          </div>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full font-mono text-xs">
          <thead>
            <tr className="text-faint">
              <th className="px-2 py-1 text-left font-medium">peak</th>
              <th className="px-2 py-1 text-right font-medium">{hl ? "peak high" : "peak close"}</th>
              <th className="px-2 py-1 text-left font-medium">trough</th>
              <th className="px-2 py-1 text-right font-medium">{hl ? "trough low" : "trough close"}</th>
              <th className="px-2 py-1 text-right font-medium">max drawdown</th>
              <th className="px-2 py-1 text-right font-medium" title="Change in percentage points vs the prior cycle (positive = shallower)">
                vs prior
              </th>
              <th className="px-2 py-1 text-right font-medium">peak→trough</th>
              <th className="px-2 py-1 text-right font-medium" title="Change in weeks vs the prior cycle">
                vs prior
              </th>
              <th className="px-2 py-1 text-right font-medium" title={hl ? "Days from the peak to the first high above it" : "Days from the peak to the first close above it"}>
                back above peak
              </th>
            </tr>
          </thead>
          <tbody>
            {cycles.map((c) => (
              <tr key={c.peakDate} className="border-t border-line/60">
                <td className="px-2 py-1 text-left text-fg">{c.peakDate}</td>
                <td className="px-2 py-1 text-right tabular-nums">{price(c.peakPrice)}</td>
                <td className="px-2 py-1 text-left text-fg">
                  {c.troughDate}
                  {c.inProgress ? <span className="text-faint"> (so far)</span> : null}
                </td>
                <td className="px-2 py-1 text-right tabular-nums">{price(c.troughPrice)}</td>
                <td className="px-2 py-1 text-right tabular-nums">{pct(c.drawdownPct)}</td>
                <td className="px-2 py-1 text-right tabular-nums text-muted">
                  {c.drawdownChangePts === null ? "" : signed(c.drawdownChangePts, " pts")}
                </td>
                <td className="px-2 py-1 text-right tabular-nums">
                  {c.weeksToTrough.toFixed(1)} wk <span className="text-faint">({c.daysToTrough} d)</span>
                </td>
                <td className="px-2 py-1 text-right tabular-nums text-muted">
                  {c.weeksChange === null ? "" : signed(c.weeksChange, " wk")}
                </td>
                <td className="px-2 py-1 text-right tabular-nums text-muted">
                  {c.daysUnderwater === null ? "not yet" : `${c.daysUnderwater} d`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
