"use client";

import { useEffect, useRef, useState } from "react";
import { useChartColors } from "./ThemeProvider";
import { ExpandButton } from "./ChartControls";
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

/** Fake epoch so a "days since event" axis rides lightweight-charts' time scale. */
const BASE = Date.parse("2000-01-01T00:00:00Z") / 1000;
const DAY = 86_400;

function fmtDay(time: number): string {
  return `${Math.round((time - BASE) / DAY)}d`;
}

export default function DaysAxisChart({
  series,
  log = false,
  thresholds = [],
  height = 460,
  defaultHidden = [],
  markers = NO_MARKERS,
  axisLabel = "x-axis: days since event",
}: {
  series: DaySeries[];
  log?: boolean;
  thresholds?: { value: number; color: string; label: string }[];
  height?: number;
  defaultHidden?: string[];
  markers?: DayMarker[];
  axisLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cc = useChartColors();
  const [hidden, setHidden] = useState<string[]>(defaultHidden);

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
    series.forEach((def, idx) => {
      if (hidden.includes(def.label)) return;
      const s = chart.addSeries(LineSeries, {
        color: def.color,
        lineWidth: (def.lineWidth ?? 2) as 1 | 2 | 3 | 4,
        lineStyle: LINE_STYLES[def.lineStyle ?? "solid"],
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: idx === 0,
      });
      s.setData(
        def.points.map((p) => ({
          time: (BASE + p.day * DAY) as UTCTimestamp,
          value: p.value,
        })),
      );
      const own = markers.filter((m) => m.series === def.label);
      if (own.length > 0) {
        createSeriesMarkers(
          s,
          own.map((m) => ({
            time: (BASE + m.day * DAY) as UTCTimestamp,
            position: m.position ?? "aboveBar",
            color: m.color,
            shape: m.position === "belowBar" ? "arrowUp" : "arrowDown",
            text: m.text,
          })),
        );
      }
      if (!thresholdsDrawn) {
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
      }
    });

    const raf = requestAnimationFrame(() => chart.timeScale().fitContent());
    return () => {
      cancelAnimationFrame(raf);
      chart.remove();
    };
  }, [series, log, thresholds, hidden, markers, cc]);

  const toggle = (label: string) =>
    setHidden((h) => (h.includes(label) ? h.filter((l) => l !== label) : [...h, label]));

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
      <div className="p-3">
        <div ref={containerRef} style={{ height }} className="chart-host w-full" />
      </div>
    </div>
  );
}
