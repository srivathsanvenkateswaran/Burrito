"use client";

import { useState } from "react";
import CyclePhaseFilter from "./CyclePhaseFilter";
import { filterYears, meanStd, type CyclePhase } from "@/lib/cyclePhase";

/** Year × period heatmap (months, quarters, …) of % returns. */
export interface PeriodReturn {
  year: number;
  period: number; // 1-based column index
  pct: number;
}

function cellStyle(pct: number | undefined) {
  if (pct === undefined) return {};
  const alpha = Math.min(Math.abs(pct) / 30, 1) * 0.55 + 0.08;
  return {
    backgroundColor:
      pct >= 0 ? `rgba(130, 181, 122, ${alpha})` : `rgba(222, 107, 90, ${alpha})`,
  };
}

export default function PeriodHeatmap({
  returns,
  columns,
  phaseFilter = false,
  partialYear,
  crypto = false,
}: {
  returns: PeriodReturn[];
  columns: string[];
  /**
   * Adds the cycle-year filter and average / % positive rows. The summary rows
   * leave out the latest (unfinished) year and, unless opted in, a partial
   * first year.
   */
  phaseFilter?: boolean;
  partialYear?: number;
  crypto?: boolean;
}) {
  const [phase, setPhase] = useState<CyclePhase | "all">("all");
  const [includePartial, setIncludePartial] = useState(false);

  const byYear = new Map<number, Map<number, number>>();
  for (const r of returns) {
    if (!byYear.has(r.year)) byYear.set(r.year, new Map());
    byYear.get(r.year)!.set(r.period, r.pct);
  }
  const allYears = [...byYear.keys()].sort((a, b) => a - b);
  const latest = allYears[allYears.length - 1];
  const years = (
    phaseFilter ? filterYears(allYears, phase, partialYear, includePartial || phase === "all") : allYears
  ).sort((a, b) => b - a);
  const summaryYears = filterYears(allYears, phase, partialYear, includePartial).filter((y) => y !== latest);

  const summary = phaseFilter
    ? columns.map((_, i) => {
        const vals = summaryYears
          .map((y) => byYear.get(y)!.get(i + 1))
          .filter((v): v is number => v !== undefined);
        return {
          avg: meanStd(vals)?.mean,
          up: vals.length ? (vals.filter((v) => v > 0).length / vals.length) * 100 : undefined,
          n: vals.length,
        };
      })
    : [];

  const table = (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0.5 font-mono text-xs">
        <thead>
          <tr>
            <th className="px-2 py-1 text-left font-medium text-muted">Year</th>
            {columns.map((c) => (
              <th key={c} className="px-1 py-1 text-right font-medium text-muted">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {years.map((y) => (
            <tr key={y}>
              <td className="px-2 py-1 text-muted">{y}</td>
              {columns.map((_, i) => {
                const pct = byYear.get(y)!.get(i + 1);
                return (
                  <td
                    key={i}
                    className="rounded-sm px-1 py-1 text-right tabular-nums"
                    style={cellStyle(pct)}
                  >
                    {pct === undefined ? "" : pct.toFixed(1)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        {phaseFilter && summaryYears.length > 0 && (
          <tfoot>
            <tr>
              <td className="border-t border-line px-2 py-1 text-fg" title={`Average of ${summaryYears.join(", ")}`}>
                avg
              </td>
              {summary.map((s, i) => (
                <td
                  key={i}
                  className="rounded-sm border-t border-line px-1 py-1 text-right font-semibold tabular-nums"
                  style={cellStyle(s.avg)}
                  title={`${s.n} years`}
                >
                  {s.avg === undefined ? "" : s.avg.toFixed(1)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-2 py-1 text-muted">% up</td>
              {summary.map((s, i) => (
                <td key={i} className="px-1 py-1 text-right tabular-nums text-muted">
                  {s.up === undefined ? "" : s.up.toFixed(0)}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  if (!phaseFilter) return table;

  return (
    <div className="space-y-3">
      <CyclePhaseFilter
        phase={phase}
        onPhase={setPhase}
        crypto={crypto}
        partialYear={partialYear}
        includePartial={includePartial}
        onIncludePartial={setIncludePartial}
      />
      {table}
      <p className="font-mono text-[11px] text-faint">
        avg and % up: {summaryYears.length} year{summaryYears.length === 1 ? "" : "s"}
        {summaryYears.length === 0
          ? ""
          : summaryYears.length <= 8
            ? ` (${summaryYears.join(", ")})`
            : ` (${summaryYears[0]}–${summaryYears[summaryYears.length - 1]})`}
        ,
        excluding {latest} (in progress)
        {partialYear !== undefined && !includePartial ? ` and ${partialYear} (partial first year)` : ""}.
      </p>
    </div>
  );
}
