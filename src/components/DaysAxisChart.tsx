"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChartColors } from "./ThemeProvider";
import { ExpandButton } from "./ChartControls";
import OverlayStatsTable, { type OverlayStatsRow } from "./OverlayStatsTable";
import {
  averagePaths,
  normalizePath,
  pathStats,
  type PathKind,
} from "@/lib/overlayStats";
import {
  ColorType,
  createChart,
  createSeriesMarkers,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  type UTCTimestamp,
} from "lightweight-charts";

export interface DaySeries {
  label: string;
  color: string;
  lineWidth?: number;
  /** Dashed/dotted for reference lines (an average, a ±1σ band). Default solid. */
  lineStyle?: "solid" | "dashed" | "dotted";
  points: { day: number; value: number }[];
}

/** A labelled marker on one series at one day (e.g. "today = day 59"). */
export interface DayMarker {
  /** `label` of the series to attach to. */
  series: string;
  day: number;
  text: string;
  color: string;
  position?: "aboveBar" | "belowBar";
}

const NO_MARKERS: DayMarker[] = [];

const LINE_STYLES = { solid: LineStyle.Solid, dashed: LineStyle.Dashed, dotted: LineStyle.Dotted } as const;

/**
 * Opt-in analysis controls for an overlay of event paths: an average of the
 * visible lines with a ±1σ band, a normalisation day, a day window, and a
 * per-line stats table.
 */
export interface DaysAxisAnalysis {
  /** `multiple`: values are × the anchor price (1 = flat). `pct`: % change (0 = flat). */
  kind: PathKind;
  /** Lines never averaged — the cycle or episode still in progress. Their last point gets a day marker. */
  exclude?: string[];
  /** Label for the average line. */
  averageLabel?: string;
  /** Initial normalisation day and window. */
  normDay?: number;
  from?: number;
  to?: number;
}

/** Fake epoch so a "days since event" axis rides lightweight-charts' time scale. */
const BASE = Date.parse("2000-01-01T00:00:00Z") / 1000;
const DAY = 86_400;

function fmtDay(time: number): string {
  return `${Math.round((time - BASE) / DAY)}d`;
}

const toTime = (day: number) => (BASE + day * DAY) as UTCTimestamp;

function parseDay(s: string): number | undefined {
  if (s.trim() === "") return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : undefined;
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

function DayInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-20 rounded-md border border-line bg-ink px-2 py-1 font-mono text-xs text-fg"
      />
    </label>
  );
}

export default function DaysAxisChart({
  series,
  log = false,
  thresholds = [],
  height = 460,
  defaultHidden = [],
  markers = NO_MARKERS,
  axisLabel = "x-axis: days since event",
  analysis,
}: {
  series: DaySeries[];
  log?: boolean;
  thresholds?: { value: number; color: string; label: string }[];
  height?: number;
  defaultHidden?: string[];
  markers?: DayMarker[];
  axisLabel?: string;
  analysis?: DaysAxisAnalysis;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cc = useChartColors();
  const [hidden, setHidden] = useState<string[]>(defaultHidden);
  const [normInput, setNormInput] = useState(String(analysis?.normDay ?? 0));
  const [fromInput, setFromInput] = useState(analysis?.from === undefined ? "" : String(analysis.from));
  const [toInput, setToInput] = useState(analysis?.to === undefined ? "" : String(analysis.to));
  const [showAvg, setShowAvg] = useState(true);
  const [showBand, setShowBand] = useState(true);
  const [showStats, setShowStats] = useState(true);

  const normDay = parseDay(normInput) ?? 0;
  const from = parseDay(fromInput);
  const to = parseDay(toInput);

  /** Visible lines, normalised at `normDay` and clipped to the window when analysis is on. */
  const prepared = useMemo(() => {
    const visible = series.filter((s) => !hidden.includes(s.label));
    if (!analysis) return visible.map((s) => ({ def: s, points: s.points as { day: number; value: number }[] | null }));
    const lo = from ?? -Infinity;
    const hi = to ?? Infinity;
    return visible.map((s) => {
      const norm = normalizePath(s.points, normDay, analysis.kind);
      return { def: s, points: norm ? norm.filter((p) => p.day >= lo && p.day <= hi) : null };
    });
  }, [series, hidden, analysis, normDay, from, to]);

  const avgInputs = useMemo(
    () =>
      analysis
        ? prepared.filter((p) => p.points && p.points.length > 0 && !(analysis.exclude ?? []).includes(p.def.label))
        : [],
    [prepared, analysis],
  );
  const band = useMemo(
    () => (analysis && avgInputs.length > 0 ? averagePaths(avgInputs.map((p) => p.points!), analysis.kind) : []),
    [analysis, avgInputs],
  );
  const avgLabel = analysis?.averageLabel ?? "average";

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
      rightPriceScale: {
        borderVisible: false,
        mode: log ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
      },
      timeScale: {
        borderVisible: false,
        minBarSpacing: 0.001,
        tickMarkFormatter: (time: number) => fmtDay(time),
      },
      localization: { timeFormatter: (time: number) => `day ${fmtDay(time).slice(0, -1)}` },
      crosshair: {
        horzLine: { labelBackgroundColor: cc.crosshair },
        vertLine: { labelBackgroundColor: cc.crosshair },
      },
    });

    let thresholdsDrawn = false;
    const drawThresholds = (s: ReturnType<typeof chart.addSeries>) => {
      if (thresholdsDrawn) return;
      for (const t of thresholds) {
        s.createPriceLine({
          price: t.value,
          color: t.color,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: t.label,
        });
      }
      thresholdsDrawn = true;
    };

    prepared.forEach(({ def, points }, idx) => {
      if (!points || points.length === 0) return;
      const s = chart.addSeries(LineSeries, {
        color: def.color,
        lineWidth: (def.lineWidth ?? 2) as 1 | 2 | 3 | 4,
        lineStyle: LINE_STYLES[def.lineStyle ?? "solid"],
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: idx === 0,
      });
      s.setData(points.map((p) => ({ time: toTime(p.day), value: p.value })));
      drawThresholds(s);
      const own = markers.filter((m) => m.series === def.label);
      if (own.length > 0) {
        createSeriesMarkers(
          s,
          own.map((m) => ({
            time: toTime(m.day),
            position: m.position ?? "aboveBar",
            color: m.color,
            shape: m.position === "belowBar" ? "arrowUp" : "arrowDown",
            text: m.text,
          })),
        );
      }
      if (analysis?.exclude?.includes(def.label)) {
        const last = points[points.length - 1];
        createSeriesMarkers(s, [
          { time: toTime(last.day), position: "belowBar", color: def.color, shape: "arrowUp", text: `${def.label}: day ${last.day}` },
        ]);
      }
    });

    if (analysis && band.length > 0) {
      if (showBand && avgInputs.length > 1) {
        for (const key of ["hi", "lo"] as const) {
          const s = chart.addSeries(LineSeries, {
            color: cc.neutral,
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            priceLineVisible: false,
            lastValueVisible: false,
            crosshairMarkerVisible: false,
          });
          // a log axis cannot draw a lower band at or below zero
          s.setData(band.filter((b) => !log || b[key] > 0).map((b) => ({ time: toTime(b.day), value: b[key] })));
          drawThresholds(s);
        }
      }
      if (showAvg) {
        const s = chart.addSeries(LineSeries, {
          color: cc.text,
          lineWidth: 3,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
        s.setData(band.map((b) => ({ time: toTime(b.day), value: b.mean })));
        drawThresholds(s);
      }
    }

    const raf = requestAnimationFrame(() => chart.timeScale().fitContent());
    return () => {
      cancelAnimationFrame(raf);
      chart.remove();
    };
  }, [prepared, band, avgInputs, analysis, showAvg, showBand, log, thresholds, markers, cc]);

  const toggle = (label: string) =>
    setHidden((h) => (h.includes(label) ? h.filter((l) => l !== label) : [...h, label]));

  // stats start at the normalisation day unless a window start is set: the
  // question is how far each line fell after the point they are aligned on
  const statsFrom = from ?? normDay;
  const statsRows: OverlayStatsRow[] = analysis
    ? [
        ...prepared.map(({ def, points }) => ({
          label: def.label,
          color: def.color,
          stats: points ? pathStats(points, analysis.kind, statsFrom) : null,
          note: points ? undefined : `does not reach day ${normDay}`,
        })),
        ...(band.length > 0
          ? [
              {
                label: `${avgLabel} (${avgInputs.length})`,
                color: cc.text,
                stats: pathStats(
                  band.map((b) => ({ day: b.day, value: b.mean })),
                  analysis.kind,
                  statsFrom,
                ),
              },
            ]
          : []),
      ]
    : [];

  return (
    <div
      data-chart-card
      className="rounded-xl border border-line bg-surface/50 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]"
    >
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line/70 px-4 py-3">
        {/* one legend chip per label: series sharing a label (a ±1σ band's two edges) toggle together */}
        {series.filter((s, i) => series.findIndex((t) => t.label === s.label) === i).map((s) => {
          const active = !hidden.includes(s.label);
          return (
            <button
              key={s.label}
              onClick={() => toggle(s.label)}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs transition-colors ${
                active
                  ? "border-faint/60 text-fg"
                  : "border-line text-faint hover:border-faint/60"
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: s.color, opacity: active ? 1 : 0.35 }}
              />
              {s.label}
            </button>
          );
        })}
        <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
          {axisLabel}
        </span>
        <ExpandButton />
      </div>
      {analysis && (
        <div className="flex flex-wrap items-center gap-3 border-b border-line/70 px-4 py-2">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">overlay</span>
            <div className="flex gap-0.5 rounded-md bg-ink p-0.5">
              <Toggle on={showAvg} onClick={() => setShowAvg((v) => !v)}>avg</Toggle>
              <Toggle on={showBand} onClick={() => setShowBand((v) => !v)}>±1σ</Toggle>
              <Toggle on={showStats} onClick={() => setShowStats((v) => !v)}>stats</Toggle>
            </div>
          </div>
          <DayInput label="normalise at day" value={normInput} onChange={setNormInput} />
          <DayInput label="from day" value={fromInput} onChange={setFromInput} placeholder="start" />
          <DayInput label="to day" value={toInput} onChange={setToInput} placeholder="end" />
        </div>
      )}
      <div className="p-3">
        <div ref={containerRef} style={{ height }} className="chart-host w-full" />
      </div>
      {analysis && (
        <div className="space-y-2 border-t border-line/70 px-4 py-3">
          <p className="font-mono text-[11px] text-muted">
            {avgInputs.length === 0
              ? "No visible line feeds the average."
              : `${avgLabel} = arithmetic mean of ${avgInputs
                  .map((p) => p.def.label)
                  .join(", ")}${avgInputs.length > 1 ? ", band = ±1σ (population)" : ""}, over the days all of them cover`}
            {analysis.exclude?.length ? `; ${analysis.exclude.join(", ")} excluded (in progress)` : ""}. Lines are
            re-based to {analysis.kind === "multiple" ? "1×" : "0%"} on day {normDay}; the table covers day {statsFrom}
            {to !== undefined ? ` to ${to}` : " onward"}.
          </p>
          {showStats && <OverlayStatsTable rows={statsRows} normDay={normDay} />}
        </div>
      )}
    </div>
  );
}
