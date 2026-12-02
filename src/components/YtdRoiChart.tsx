"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChartColors } from "./ThemeProvider";
import { ExpandButton } from "./ChartControls";
import {
  ColorType,
  createChart,
  createSeriesMarkers,
  LineSeries,
  LineStyle,
  type UTCTimestamp,
} from "lightweight-charts";
import { filterYears, partialFirstYear, type CyclePhase } from "@/lib/cyclePhase";
import { rebaseYtd, ytdAverage } from "@/lib/overlayStats";

export interface YearSeries {
  year: number;
  points: { md: string; pct: number }[];
}

/** Categorical palette tuned to the comal theme; cycles past 12 years. */
const PALETTE = [
  "#e6a144",
  "#8ba7c9",
  "#82b57a",
  "#de6b5a",
  "#b391bf",
  "#7fb5a8",
  "#c07a4a",
  "#a8a862",
  "#cf8fa8",
  "#ede3d4",
  "#909c6b",
  "#c9a06a",
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** All series share dummy leap-year 2000 so Jan–Dec aligns across years. */
function ts(md: string): UTCTimestamp {
  return (Date.parse(`2000-${md}T00:00:00Z`) / 1000) as UTCTimestamp;
}

function fmtMd(md: string): string {
  return `${MONTHS[Number(md.slice(0, 2)) - 1]} ${Number(md.slice(3))}`;
}

function fmtPct(v: number): string {
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
}

interface Preset {
  label: string;
  /** Picks from the selectable years (the partial first year already removed unless opted in). */
  pick: (years: number[]) => number[];
}

const phase = (p: CyclePhase) => (ys: number[]) => filterYears(ys, p, undefined, true);

/**
 * Both rhythms are 4-year cycles keyed on `cyclePhase`, so they self-extend.
 * Halving years and US election years coincide exactly.
 */
const PRESET_GROUPS: { name: string; presets: Preset[] }[] = [
  {
    name: "cycle",
    presets: [
      { label: "last 3", pick: (ys) => ys.slice(-3) },
      { label: "halving", pick: phase("election") },
      { label: "post-halving", pick: phase("post-election") },
      { label: "bear", pick: phase("midterm") },
    ],
  },
  {
    name: "presidential",
    presets: [
      { label: "election", pick: phase("election") },
      { label: "post-election", pick: phase("post-election") },
      { label: "midterm", pick: phase("midterm") },
      { label: "pre-election", pick: phase("pre-election") },
    ],
  },
];

function sameSet(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
        on ? "bg-fg text-ink" : "text-muted hover:bg-raise hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

export default function YtdRoiChart({
  data,
  showCryptoCyclePresets = true,
}: {
  data: YearSeries[];
  /** Halving/post-halving/bear presets only make sense for crypto; hide them otherwise. */
  showCryptoCyclePresets?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cc = useChartColors();
  const years = useMemo(() => data.map((d) => d.year), [data]);
  const currentYear = years[years.length - 1];
  const partialYear = partialFirstYear(
    data[0]?.points[0] ? `${data[0].year}-${data[0].points[0].md}` : undefined,
  );
  const [selected, setSelected] = useState<number[]>(years.slice(-3));
  const [includePartial, setIncludePartial] = useState(false);
  const [startMonth, setStartMonth] = useState(1);
  const [showAvg, setShowAvg] = useState(true);
  const [showBand, setShowBand] = useState(true);
  const [showToday, setShowToday] = useState(true);
  const presetGroups = showCryptoCyclePresets
    ? PRESET_GROUPS
    : PRESET_GROUPS.filter((g) => g.name !== "cycle");
  const pickable = useMemo(
    () => (includePartial || partialYear === undefined ? years : years.filter((y) => y !== partialYear)),
    [years, includePartial, partialYear],
  );

  /** Years that feed the average: selected, not the current year, not a partial first year unless opted in. */
  const avgYears = useMemo(
    () => selected.filter((y) => y !== currentYear && (includePartial || y !== partialYear)),
    [selected, currentYear, includePartial, partialYear],
  );
  const band = useMemo(() => {
    if (avgYears.length === 0) return [];
    const paths = data.filter((d) => avgYears.includes(d.year)).map((d) => d.points);
    return ytdAverage(paths, startMonth);
  }, [data, avgYears, startMonth]);

  const current = useMemo(() => {
    const series = data.find((d) => d.year === currentYear);
    const pts = series ? rebaseYtd(series.points, startMonth) : [];
    return pts.length ? pts[pts.length - 1] : null;
  }, [data, currentYear, startMonth]);
  const bandToday = current ? band.find((b) => b.md === current.md) : undefined;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: cc.text,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: cc.grid },
      },
      rightPriceScale: { borderVisible: false },
      timeScale: {
        borderVisible: false,
        tickMarkFormatter: (time: number) =>
          new Date(time * 1000).toLocaleDateString("en-US", {
            month: "short",
            timeZone: "UTC",
          }),
      },
      localization: {
        timeFormatter: (time: number) =>
          new Date(time * 1000).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          }),
      },
      crosshair: {
        horzLine: { labelBackgroundColor: cc.crosshair },
        vertLine: { labelBackgroundColor: cc.crosshair },
      },
    });

    let first = true;
    const zeroLine = (line: ReturnType<typeof chart.addSeries>) => {
      if (!first) return;
      line.createPriceLine({
        price: 0,
        color: "rgba(162, 147, 130, 0.5)",
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: false,
        title: "",
      });
      first = false;
    };

    if (band.length > 0 && showBand && avgYears.length > 1) {
      for (const [key, title] of [
        ["hi", "+1σ"],
        ["lo", "−1σ"],
      ] as const) {
        const line = chart.addSeries(LineSeries, {
          color: cc.neutral,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          title,
        });
        line.setData(band.map((b) => ({ time: ts(b.md), value: b[key] })));
        zeroLine(line);
      }
    }

    for (const series of data) {
      if (!selected.includes(series.year)) continue;
      const pts = rebaseYtd(series.points, startMonth);
      if (pts.length === 0) continue;
      const isCurrent = series.year === currentYear;
      const line = chart.addSeries(LineSeries, {
        color: PALETTE[years.indexOf(series.year) % PALETTE.length],
        lineWidth: isCurrent ? 3 : 2,
        priceLineVisible: false,
        lastValueVisible: isCurrent,
        title: String(series.year),
      });
      line.setData(pts.map((p) => ({ time: ts(p.md), value: p.pct })));
      zeroLine(line);
      if (isCurrent && showToday) {
        const last = pts[pts.length - 1];
        createSeriesMarkers(line, [
          {
            time: ts(last.md),
            position: "aboveBar",
            color: cc.crosshair,
            shape: "arrowDown",
            text: `today ${fmtPct(last.pct)}`,
          },
        ]);
      }
    }

    if (band.length > 0 && showAvg) {
      const line = chart.addSeries(LineSeries, {
        color: cc.text,
        lineWidth: 3,
        priceLineVisible: false,
        lastValueVisible: false,
        title: "avg",
      });
      line.setData(band.map((b) => ({ time: ts(b.md), value: b.mean })));
      zeroLine(line);
    }

    const raf = requestAnimationFrame(() => chart.timeScale().fitContent());
    return () => {
      cancelAnimationFrame(raf);
      chart.remove();
    };
  }, [data, selected, years, cc, band, showAvg, showBand, showToday, startMonth, currentYear, avgYears]);

  const toggle = (year: number) =>
    setSelected((s) =>
      s.includes(year) ? s.filter((y) => y !== year) : [...s, year].sort(),
    );

  return (
    <div
      data-chart-card
      className="rounded-xl border border-line bg-surface/50 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-line/70 px-4 py-3">
        {presetGroups.map(({ name, presets }) => (
          <div key={name} className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
              {name}
            </span>
            <div className="flex flex-wrap gap-0.5 rounded-md bg-ink p-0.5">
              {presets.map(({ label, pick }) => {
                const active = sameSet(selected, pick(pickable));
                return (
                  <button
                    key={label}
                    onClick={() => setSelected(pick(pickable))}
                    className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                      active ? "bg-fg text-ink" : "text-muted hover:bg-raise hover:text-fg"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="h-4 w-px bg-line" />
        <div className="flex flex-wrap items-center gap-1.5">
        {years.map((y) => {
          const active = selected.includes(y);
          return (
            <button
              key={y}
              onClick={() => toggle(y)}
              title={y === partialYear ? `${y} is a partial year (series starts after January)` : undefined}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs transition-colors ${
                active
                  ? "border-faint/60 text-fg"
                  : "border-line text-faint hover:border-faint/60"
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{
                  backgroundColor: PALETTE[years.indexOf(y) % PALETTE.length],
                  opacity: active ? 1 : 0.35,
                }}
              />
              {y}
              {y === partialYear ? "*" : ""}
            </button>
          );
        })}
        </div>
        <div className="ml-auto">
          <ExpandButton />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-b border-line/70 px-4 py-2">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">overlay</span>
          <div className="flex gap-0.5 rounded-md bg-ink p-0.5">
            <Toggle on={showAvg} onClick={() => setShowAvg((v) => !v)}>avg</Toggle>
            <Toggle on={showBand} onClick={() => setShowBand((v) => !v)}>±1σ</Toggle>
            <Toggle on={showToday} onClick={() => setShowToday((v) => !v)}>today</Toggle>
          </div>
        </div>
        <label className="flex items-center gap-1.5 font-mono text-xs text-muted">
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">from</span>
          <select
            value={startMonth}
            onChange={(e) => setStartMonth(Number(e.target.value))}
            className="rounded-md border border-line bg-ink px-2 py-1 font-mono text-xs text-fg"
            aria-label="Start month"
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {i === 0 ? "Jan (YTD)" : i % 3 === 0 ? `${m} (Q${i / 3 + 1})` : m}
              </option>
            ))}
          </select>
        </label>
        {partialYear !== undefined && (
          <label
            className="flex cursor-pointer items-center gap-1.5 font-mono text-xs text-muted"
            title={`${partialYear} starts after January, so its path and the average it feeds are not comparable with full years`}
          >
            <input
              type="checkbox"
              checked={includePartial}
              onChange={(e) => setIncludePartial(e.target.checked)}
            />
            incl. {partialYear}* in presets and avg
          </label>
        )}
      </div>
      <div className="p-3">
        <div ref={containerRef} className="chart-host h-[52vh] min-h-[360px] w-full" />
      </div>
      <div className="border-t border-line/70 px-4 py-2 font-mono text-[11px] text-muted">
        {avgYears.length === 0 ? (
          <>Select one or more past years to draw their average.</>
        ) : (
          <>
            avg = mean of {avgYears.join(", ")}
            {avgYears.length > 1 ? ", band = ±1σ" : ""}
            {startMonth > 1 ? `, each re-based to its first close in ${MONTHS[startMonth - 1]}` : ""}
            {selected.includes(currentYear) ? ` (${currentYear} excluded: in progress)` : ""}.
            {current && bandToday && selected.includes(currentYear) && (
              <>
                {" "}
                On {fmtMd(current.md)}: {currentYear} {fmtPct(current.pct)} vs avg {fmtPct(bandToday.mean)}
                {avgYears.length > 1 ? ` (σ ${(bandToday.hi - bandToday.mean).toFixed(1)} pts)` : ""}.
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
