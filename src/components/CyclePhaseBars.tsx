"use client";

import { useState } from "react";
import CategoryBars, { type BarSeries } from "./CategoryBars";
import CyclePhaseFilter from "./CyclePhaseFilter";
import { filterYears, meanStd, type CyclePhase } from "@/lib/cyclePhase";

export interface YearValues {
  year: number;
  values: (number | null)[];
}

const YEAR_PALETTE = [
  "#e6a144", "#8ba7c9", "#82b57a", "#de6b5a", "#b391bf", "#7fb5a8",
  "#c07a4a", "#a8a862", "#cf8fa8", "#ede3d4", "#909c6b", "#c9a06a",
];
const AVG_COLOR = "#e6a144";
const CURRENT_COLOR = "#8ba7c9";

/**
 * Per-period returns (e.g. months) filtered by cycle year. `average` draws the
 * mean of the filtered years beside the latest year; `by-year` draws one bar
 * per filtered year, plus their mean once a cycle year is picked. The mean
 * leaves out the latest (unfinished) year and, unless opted in, a partial
 * first year.
 */
export default function CyclePhaseBars({
  categories,
  years,
  mode,
  partialYear,
  crypto = false,
  height,
}: {
  categories: string[];
  years: YearValues[];
  mode: "average" | "by-year";
  partialYear?: number;
  crypto?: boolean;
  height?: number;
}) {
  const [phase, setPhase] = useState<CyclePhase | "all">("all");
  const [includePartial, setIncludePartial] = useState(false);

  const all = [...years].sort((a, b) => a.year - b.year);
  const allYears = all.map((y) => y.year);
  const latest = allYears[allYears.length - 1];
  const byYear = new Map(all.map((y) => [y.year, y.values]));
  const avgYears = filterYears(allYears, phase, partialYear, includePartial).filter((y) => y !== latest);
  const avgValues = categories.map((_, i) => {
    const vals = avgYears.map((y) => byYear.get(y)![i]).filter((v): v is number => v !== null && v !== undefined);
    return meanStd(vals)?.mean ?? null;
  });
  const avgLabel = phase === "all" ? "average" : `${phase} average`;

  let series: BarSeries[];
  if (mode === "average") {
    series = [{ label: avgLabel, color: AVG_COLOR, values: avgValues }];
    if (filterYears([latest], phase, undefined, true).length > 0) {
      series.push({ label: String(latest), color: CURRENT_COLOR, values: byYear.get(latest)! });
    }
  } else {
    const shown = filterYears(allYears, phase, partialYear, includePartial || phase === "all");
    series = shown.map((y, i) => ({
      label: String(y),
      color:
        phase === "all"
          ? YEAR_PALETTE[allYears.indexOf(y) % YEAR_PALETTE.length]
          : YEAR_PALETTE[(i + 1) % YEAR_PALETTE.length],
      values: byYear.get(y)!,
    }));
    if (phase !== "all" && avgYears.length > 0) {
      series.push({ label: avgLabel, color: AVG_COLOR, values: avgValues });
    }
  }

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
      <CategoryBars categories={categories} series={series} height={height} showValues={mode === "average"} />
      <p className="font-mono text-[11px] text-faint">
        {avgLabel}: {avgYears.length} year{avgYears.length === 1 ? "" : "s"}
        {avgYears.length === 0
          ? ""
          : avgYears.length <= 8
            ? ` (${avgYears.join(", ")})`
            : ` (${avgYears[0]}–${avgYears[avgYears.length - 1]})`}
        , excluding {latest} (in progress)
        {partialYear !== undefined && !includePartial ? ` and ${partialYear} (partial first year)` : ""}.
      </p>
    </div>
  );
}
