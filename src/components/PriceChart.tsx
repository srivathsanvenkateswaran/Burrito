"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChartColors } from "./ThemeProvider";
import { DateRangeBar, ExpandButton } from "./ChartControls";
import { useChartDatePointer } from "@/lib/chartFocus";
import { dailyCandles, resample, smaOf, type Timeframe } from "@/lib/candles";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  type ISeriesMarkersPluginApi,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  LineSeries,
  LineStyle,
  type MouseEventParams,
  PriceScaleMode,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";

export interface MetricRow {
  date: string;
  close: number;
  fair: number | null;
  bandLow: number | null;
  bandHigh: number | null;
  sma20w: number | null;
  ema21w: number | null;
  sma50w: number | null;
  sma200w: number | null;
  /** On-chain realized price (BTC/ETH only); absent elsewhere, which hides the toggle. */
  realized?: number | null;
  /** Daily open/high/low, present only where the source has real OHLC (candle mode). */
  o?: number;
  h?: number;
  l?: number;
}

type OverlayKey = "regression" | "bmsb" | "sma50w" | "sma200w" | "sma100d" | "sma200d" | "realized";

/** A dated marker on the price series; `date` is already one of the rows' dates. */
export interface PriceEvent {
  date: string;
  kind: "fomc" | "election" | "shutdown";
  text: string;
  color: string;
}

const EVENT_KINDS: { key: PriceEvent["kind"]; label: string; color: string }[] = [
  { key: "fomc", label: "FOMC", color: "#de6b5a" },
  { key: "election", label: "elections", color: "#8ba7c9" },
  { key: "shutdown", label: "shutdowns", color: "#b391bf" },
];

const NO_EVENTS: PriceEvent[] = [];

const RANGES = ["1Y", "2Y", "4Y", "8Y", "ALL"] as const;
type Range = (typeof RANGES)[number];
const TIMEFRAMES: Timeframe[] = ["D", "W", "M"];

const C = {
  text: "#a29382",
  grid: "rgba(237, 227, 212, 0.05)",
  accent: "#e6a144",
  accentFillTop: "rgba(230, 161, 68, 0.18)",
  regression: "#c9bba6",
  regressionBand: "rgba(201, 187, 166, 0.32)",
  gain: "#82b57a",
  loss: "#de6b5a",
  sma50w: "#8ba7c9",
  sma200w: "#b391bf",
  sma100d: "#7fb5a8",
  sma200d: "#c07a4a",
  level: "#e6a144",
  realized: "#cf8fa8",
};

const OVERLAYS: { key: OverlayKey; label: string; dots: string[] }[] = [
  { key: "regression", label: "log regression", dots: [C.regression] },
  { key: "bmsb", label: "BMSB 20w/21w", dots: [C.gain, C.loss] },
  { key: "sma50w", label: "50W SMA", dots: [C.sma50w] },
  { key: "sma200w", label: "200W SMA", dots: [C.sma200w] },
  { key: "sma100d", label: "100D SMA", dots: [C.sma100d] },
  { key: "sma200d", label: "200D SMA", dots: [C.sma200d] },
  { key: "realized", label: "realized price", dots: [C.realized] },
];

function ts(date: string): UTCTimestamp {
  return (Date.parse(`${date}T00:00:00Z`) / 1000) as UTCTimestamp;
}

const LEVELS_PREFIX = "burrito-levels:";

function readLevels(key: string | undefined): number[] {
  if (!key) return [];
  try {
    const raw = window.localStorage.getItem(LEVELS_PREFIX + key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is number => typeof v === "number" && v > 0) : [];
  } catch {
    return [];
  }
}

function writeLevels(key: string, levels: number[]): void {
  try {
    if (levels.length) window.localStorage.setItem(LEVELS_PREFIX + key, JSON.stringify(levels));
    else window.localStorage.removeItem(LEVELS_PREFIX + key);
  } catch {
    // storage blocked (private mode, sandboxed preview): levels last for this visit only
  }
}

function applyRange(chart: IChartApi, range: Range, lastDate: string | undefined) {
  if (range === "ALL" || !lastDate) {
    chart.timeScale().fitContent();
    return;
  }
  const to = ts(lastDate);
  const from = (to - Number(range[0]) * 365 * 86_400) as UTCTimestamp;
  chart.timeScale().setVisibleRange({ from, to });
}

export default function PriceChart({
  rows,
  levelsKey,
  events = NO_EVENTS,
}: {
  rows: MetricRow[];
  levelsKey?: string;
  events?: PriceEvent[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cc = useChartColors();
  const chartRef = useRef<IChartApi | null>(null);
  useChartDatePointer(chartRef, containerRef, rows[0]?.date ?? "", rows.at(-1)?.date ?? "");
  const mainRef = useRef<ISeriesApi<"Area" | "Candlestick"> | null>(null);
  const seriesRef = useRef<Partial<Record<OverlayKey, ISeriesApi<"Line">[]>>>({});
  const levelLinesRef = useRef<IPriceLine[]>([]);
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const [shownEvents, setShownEvents] = useState<PriceEvent["kind"][]>([]);

  const hasOhlc = useMemo(() => rows.some((r) => r.o !== undefined), [rows]);
  const [scale, setScale] = useState<"log" | "linear">("log");
  const [range, setRange] = useState<Range>("ALL");
  const [timeframe, setTimeframe] = useState<Timeframe>("D");
  const [style, setStyle] = useState<"line" | "candles">("line");
  const [overlays, setOverlays] = useState<Record<OverlayKey, boolean>>({
    regression: true,
    bmsb: true,
    sma50w: false,
    sma200w: false,
    sma100d: false,
    sma200d: false,
    realized: false,
  });
  const hasRealized = rows.some((r) => r.realized != null);
  // Rendered only on the client (ChartRenderer fetches the spec first), so
  // reading storage in the initializer cannot cause a hydration mismatch.
  const [levels, setLevels] = useState<number[]>(() =>
    typeof window === "undefined" ? [] : readLevels(levelsKey),
  );
  const [addingLevel, setAddingLevel] = useState(false);

  // The chart is rebuilt when data, theme, timeframe or style change; these
  // refs let the rebuild restore the current scale, range, overlays and levels.
  const stateRef = useRef({ scale, range, overlays, levels, addingLevel });
  useEffect(() => {
    stateRef.current = { scale, range, overlays, levels, addingLevel };
  });

  /** Candles for the timeframe, plus each candle's last daily row index for sampling overlays. */
  const data = useMemo(() => {
    const daily = dailyCandles(rows.map((r) => ({ date: r.date, close: r.close, open: r.o, high: r.h, low: r.l })));
    const candles = resample(daily, timeframe);
    const index = new Map(rows.map((r, i) => [r.date, i]));
    const endIdx = candles.map((c) => index.get(c.end)!);
    const closes = rows.map((r) => r.close);
    return { candles, endIdx, sma100d: smaOf(closes, 100), sma200d: smaOf(closes, 200) };
  }, [rows, timeframe]);

  const effectiveStyle = hasOhlc ? style : "line";

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const { candles, endIdx } = data;

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: cc.text,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: cc.grid },
        horzLines: { color: cc.grid },
      },
      rightPriceScale: {
        borderVisible: false,
        mode:
          stateRef.current.scale === "log" ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
      },
      timeScale: { borderVisible: false, minBarSpacing: 0.001 },
      crosshair: {
        horzLine: { labelBackgroundColor: cc.crosshair },
        vertLine: { labelBackgroundColor: cc.crosshair },
      },
    });
    chartRef.current = chart;

    let main: ISeriesApi<"Area" | "Candlestick">;
    if (effectiveStyle === "candles") {
      main = chart.addSeries(CandlestickSeries, {
        upColor: C.gain,
        downColor: C.loss,
        wickUpColor: C.gain,
        wickDownColor: C.loss,
        borderVisible: false,
        priceLineVisible: false,
      });
      main.setData(
        candles.map((c) => ({ time: ts(c.date), open: c.open, high: c.high, low: c.low, close: c.close })),
      );
    } else {
      main = chart.addSeries(AreaSeries, {
        lineColor: C.accent,
        lineWidth: 2,
        topColor: C.accentFillTop,
        bottomColor: "rgba(230, 161, 68, 0.0)",
        priceLineVisible: false,
      });
      main.setData(candles.map((c) => ({ time: ts(c.date), value: c.close })));
    }
    mainRef.current = main;
    markersRef.current = createSeriesMarkers(main, []);

    const addLine = (
      key: OverlayKey,
      pick: (i: number) => number | null,
      color: string,
      lineStyle: LineStyle = LineStyle.Solid,
    ) => {
      const s = chart.addSeries(LineSeries, {
        color,
        lineWidth: 1,
        lineStyle,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
        visible: stateRef.current.overlays[key],
      });
      // sample each overlay at the candle's close date, so weekly and monthly
      // candles carry the value the average had when the period closed
      s.setData(
        candles.flatMap((c, k) => {
          const v = pick(endIdx[k]);
          return v === null ? [] : [{ time: ts(c.date), value: v }];
        }),
      );
      (seriesRef.current[key] ??= []).push(s);
    };

    seriesRef.current = {};
    addLine("regression", (i) => rows[i].fair, C.regression, LineStyle.Dashed);
    addLine("regression", (i) => rows[i].bandLow, C.regressionBand);
    addLine("regression", (i) => rows[i].bandHigh, C.regressionBand);
    addLine("bmsb", (i) => rows[i].sma20w, C.gain);
    addLine("bmsb", (i) => rows[i].ema21w, C.loss);
    addLine("sma50w", (i) => rows[i].sma50w, C.sma50w);
    addLine("sma200w", (i) => rows[i].sma200w, C.sma200w);
    addLine("sma100d", (i) => data.sma100d[i], C.sma100d);
    addLine("sma200d", (i) => data.sma200d[i], C.sma200d);
    if (hasRealized) addLine("realized", (i) => rows[i].realized ?? null, C.realized);

    levelLinesRef.current = [];

    const onClick = (param: MouseEventParams<Time>) => {
      if (!stateRef.current.addingLevel || !param.point) return;
      const price = main.coordinateToPrice(param.point.y);
      if (price === null || !(price > 0)) return;
      setLevels((l) => [...l, Number(price.toPrecision(5))]);
      setAddingLevel(false);
    };
    chart.subscribeClick(onClick);

    const raf = requestAnimationFrame(() =>
      applyRange(chart, stateRef.current.range, rows.at(-1)?.date),
    );
    return () => {
      cancelAnimationFrame(raf);
      chart.unsubscribeClick(onClick);
      chart.remove();
      chartRef.current = null;
      mainRef.current = null;
      levelLinesRef.current = [];
      markersRef.current = null;
    };
  }, [rows, data, cc, effectiveStyle, hasRealized]);

  useEffect(() => {
    // Snap each event onto the bar that contains it, so markers land on weekly/monthly candles too.
    const { candles } = data;
    const barFor = (date: string): string | null => {
      let lo = 0;
      let hi = candles.length - 1;
      if (hi < 0 || date > candles[hi].end) return null;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (candles[mid].end < date) lo = mid + 1;
        else hi = mid;
      }
      return candles[lo].date;
    };
    markersRef.current?.setMarkers(
      events
        .filter((e) => shownEvents.includes(e.kind))
        .map((e) => ({ e, bar: barFor(e.date) }))
        .filter((x): x is { e: PriceEvent; bar: string } => x.bar !== null)
        .sort((a, b) => (a.bar < b.bar ? -1 : a.bar > b.bar ? 1 : 0))
        .map(({ e, bar }) => ({
          time: ts(bar),
          position: e.kind === "fomc" ? ("aboveBar" as const) : ("belowBar" as const),
          color: e.color,
          shape: e.kind === "fomc" ? ("circle" as const) : e.kind === "election" ? ("arrowUp" as const) : ("square" as const),
          text: e.text,
        })),
    );
    // re-run after a theme change recreates the chart
  }, [events, shownEvents, data, cc, effectiveStyle]);

  useEffect(() => {
    chartRef.current?.priceScale("right").applyOptions({
      mode: scale === "log" ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
    });
  }, [scale]);

  useEffect(() => {
    for (const { key } of OVERLAYS) {
      for (const s of seriesRef.current[key] ?? []) {
        s.applyOptions({ visible: overlays[key] });
      }
    }
  }, [overlays]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || rows.length === 0) return;
    applyRange(chart, range, rows.at(-1)?.date);
  }, [range, rows]);

  // draw the user's levels on the current main series (re-run after a rebuild)
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    for (const line of levelLinesRef.current) main.removePriceLine(line);
    levelLinesRef.current = levels.map((price) =>
      main.createPriceLine({
        price,
        color: C.level,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: "",
      }),
    );
  }, [levels, data, cc, effectiveStyle]);

  useEffect(() => {
    if (levelsKey) writeLevels(levelsKey, levels);
  }, [levels, levelsKey]);

  const btn = (active: boolean) =>
    `rounded px-2.5 py-1 font-mono text-xs transition-colors ${
      active ? "bg-fg text-ink" : "text-muted hover:bg-raise hover:text-fg"
    }`;

  const applyDates = (from: string, to: string) =>
    chartRef.current?.timeScale().setVisibleRange({ from: ts(from), to: ts(to) });

  return (
    <div
      data-chart-card
      className="rounded-xl border border-line bg-surface/50 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]"
    >
      <div className="flex flex-wrap items-center gap-4 border-b border-line/70 px-4 py-3">
        <div className="flex gap-0.5 rounded-md bg-ink p-0.5">
          {RANGES.map((r) => (
            <button key={r} className={btn(range === r)} onClick={() => setRange(r)}>
              {r}
            </button>
          ))}
        </div>
        <div className="flex gap-0.5 rounded-md bg-ink p-0.5" role="group" aria-label="Timeframe">
          {TIMEFRAMES.map((t) => (
            <button
              key={t}
              className={btn(timeframe === t)}
              onClick={() => setTimeframe(t)}
              title={t === "D" ? "Daily" : t === "W" ? "Weekly (Mon–Sun UTC)" : "Monthly"}
            >
              {t}
            </button>
          ))}
        </div>
        {hasOhlc && (
          <div className="flex gap-0.5 rounded-md bg-ink p-0.5" role="group" aria-label="Chart style">
            {(["line", "candles"] as const).map((s) => (
              <button key={s} className={btn(style === s)} onClick={() => setStyle(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-0.5 rounded-md bg-ink p-0.5">
          {(["log", "linear"] as const).map((s) => (
            <button key={s} className={btn(scale === s)} onClick={() => setScale(s)}>
              {s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {OVERLAYS.filter(({ key }) => key !== "realized" || hasRealized).map(({ key, label, dots }) => (
            <button
              key={key}
              onClick={() => setOverlays((o) => ({ ...o, [key]: !o[key] }))}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                overlays[key]
                  ? "border-faint/60 text-fg"
                  : "border-line text-faint hover:border-faint/60"
              }`}
            >
              {dots.map((d) => (
                <span
                  key={d}
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: d, opacity: overlays[key] ? 1 : 0.35 }}
                />
              ))}
              {label}
            </button>
          ))}
        </div>
        {levelsKey && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setAddingLevel((a) => !a)}
              aria-pressed={addingLevel}
              title="Click the chart to place a horizontal level"
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                addingLevel
                  ? "border-accent/70 text-accent"
                  : "border-line text-faint hover:border-faint/60 hover:text-fg"
              }`}
            >
              <span className="inline-block h-px w-3" style={{ backgroundColor: C.level }} />
              {addingLevel ? "click chart…" : "+ level"}
            </button>
            {levels.length > 0 && (
              <button
                onClick={() => setLevels([])}
                className="rounded-full px-2 py-1 font-mono text-xs text-faint transition-colors hover:text-fg"
              >
                clear {levels.length}
              </button>
            )}
          </div>
        )}
        {events.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {EVENT_KINDS.filter(({ key }) => events.some((e) => e.kind === key)).map(({ key, label, color }) => {
              const on = shownEvents.includes(key);
              return (
                <button
                  key={key}
                  onClick={() => setShownEvents((s) => (on ? s.filter((k) => k !== key) : [...s, key]))}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                    on ? "border-faint/60 text-fg" : "border-line text-faint hover:border-faint/60"
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rotate-45"
                    style={{ backgroundColor: color, opacity: on ? 1 : 0.35 }}
                  />
                  {label}
                </button>
              );
            })}
          </div>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <DateRangeBar
            min={rows[0]?.date ?? ""}
            max={rows.at(-1)?.date ?? ""}
            onApply={applyDates}
            onReset={() => chartRef.current?.timeScale().fitContent()}
          />
          <ExpandButton />
        </div>
      </div>
      <div className="p-3">
        <div
          ref={containerRef}
          className={`chart-host h-[58vh] min-h-[380px] w-full ${addingLevel ? "cursor-crosshair" : ""}`}
        />
      </div>
    </div>
  );
}
