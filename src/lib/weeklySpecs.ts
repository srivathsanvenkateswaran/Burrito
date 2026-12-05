/**
 * Chart specs for the weekly-candle pages (`weekly-streaks`, `sma-distance`)
 * and the OHLC rows behind the `price` chart's candle mode. Build-time only:
 * reads data through `./data`, like `chartSpec.ts`, which dispatches here.
 */
import { loadAssetDaily, type FullMetricRow } from "./data";
import { dailyCandles, resample, type Candle } from "./candles";
import { fmtPct, fmtPrice } from "./format";
import {
  candleColor,
  histogram,
  pctChanges,
  pickExtremes,
  reclaims,
  smaDistance,
  splitInProgress,
  streakSeries,
  streaks,
  worstWeeks,
  type Streak,
} from "./weeklyStats";
import type { ChartSpec } from "./chartSpec";
import type { MetricRow } from "../components/PriceChart";
import type { ChartPageAsset } from "../components/chart-page/types";
import type { StatTableRow, StatTileDef } from "../components/StatTable";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "5 Oct 2026" */
function fmtDay(date: string): string {
  const [y, m, d] = date.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

const GREEN = "#82b57a";
const RED = "#de6b5a";
const SMA50W = "#8ba7c9";
const SMA200W = "#b391bf";

function weeklyCandles(asset: ChartPageAsset): Candle[] {
  return resample(dailyCandles(loadAssetDaily(asset.id).rows), "W");
}

/**
 * Bucket width and range for the weekly-change histogram, and the guide
 * lines on the weekly-change chart. A currency basket rarely moves 3% in a
 * week and gold rarely 10%, so the crypto-sized ±30% scale would put almost
 * every DXY week in two buckets.
 */
function changeScale(asset: ChartPageAsset): { step: number; min: number; max: number; guides: number[] } {
  if (asset.class === "fx") return { step: 1, min: -6, max: 6, guides: [-3, -5] };
  if (asset.class === "commodity") return { step: 2, min: -20, max: 20, guides: [-10, -20] };
  return { step: 5, min: -30, max: 30, guides: [-20, -30] };
}

/** The dollar index is a level, not a dollar price: print it without a currency sign. */
function quoteOf(asset: ChartPageAsset): string {
  return asset.class === "fx" ? "pts" : asset.quote;
}

/** Crypto weeks close on Sunday; equity, index and futures weeks on Friday. */
function closeDow(asset: ChartPageAsset): number {
  return asset.class === "crypto" ? 0 : 5;
}

/** The first day with a real (not close-only) OHLC row, when the history starts close-only. */
function ohlcSince(asset: ChartPageAsset): string | null {
  const rows = loadAssetDaily(asset.id).rows;
  const first = rows.findIndex(
    (r) => r.open != null && r.high != null && r.low != null && !(r.open === r.high && r.high === r.low && r.low === r.close),
  );
  return first > 0 ? rows[first].date : null;
}

function closeOnlyCaption(asset: ChartPageAsset): string {
  const since = ohlcSince(asset);
  return since
    ? `${asset.symbol}'s history before ${fmtDay(since)} is daily closes only, so the lows and wicks of earlier weeks come from daily closes and understate the intraday extremes.`
    : "";
}

/**
 * Price rows for the `price` chart: only the fields PriceChart draws, plus
 * daily open/high/low (`o`/`h`/`l`) for candle mode. Close-only rows carry no
 * `o`/`h`/`l`; the chart gives them a body from the previous close. Raw OHLC
 * is rescaled to the metrics close so adjusted series stay consistent.
 */
export function priceRows(asset: ChartPageAsset, rows: FullMetricRow[]): MetricRow[] {
  const raw = new Map(loadAssetDaily(asset.id).rows.map((r) => [r.date, r]));
  return rows.map((r) => {
    const out: MetricRow = {
      date: r.date,
      close: r.close,
      fair: r.fair,
      bandLow: r.bandLow,
      bandHigh: r.bandHigh,
      sma20w: r.sma20w,
      ema21w: r.ema21w,
      sma50w: r.sma50w,
      sma200w: r.sma200w,
    };
    const d = raw.get(r.date);
    if (
      d &&
      d.open != null &&
      d.high != null &&
      d.low != null &&
      d.close > 0 &&
      !(d.open === d.high && d.high === d.low && d.low === d.close)
    ) {
      const k = r.close / d.close;
      out.o = d.open * k;
      out.h = d.high * k;
      out.l = d.low * k;
    }
    return out;
  });
}

function streakRows(list: Streak[], current: Streak | null): StatTableRow[] {
  return list.map((s) => ({
    cells: [
      `${s.weeks}`,
      fmtDay(s.start),
      fmtDay(s.end),
      fmtPct(s.pct),
    ],
    tones: [s.color === "red" ? "loss" : "gain", null, null, s.pct >= 0 ? "gain" : "loss"],
    highlight: current !== null && s.start === current.start,
  }));
}

function longest(all: Streak[], color: "red" | "green", n: number): Streak[] {
  return all
    .filter((s) => s.color === color)
    .sort((a, b) => b.weeks - a.weeks || b.start.localeCompare(a.start))
    .slice(0, n);
}

export function weeklyStreaksSpec(asset: ChartPageAsset): ChartSpec {
  const weekly = weeklyCandles(asset);
  const { complete, current } = splitInProgress(weekly, closeDow(asset));
  const all = streaks(complete);
  const last = all.at(-1) ?? null;
  // the run is "current" only if it reaches the last completed week
  const live = last && complete.length && last.end === complete.at(-1)!.date ? last : null;

  const tiles: StatTileDef[] = [];
  if (live) {
    tiles.push({
      label: "Current streak",
      value: `${live.weeks} ${live.color} week${live.weeks === 1 ? "" : "s"}`,
      tone: live.color === "red" ? "loss" : "gain",
      sub: `since week of ${fmtDay(live.start)}, ${fmtPct(live.pct)}`,
    });
  }
  if (current) {
    const col = candleColor(current);
    const chg = (current.close / current.open - 1) * 100;
    const extends_ = live && col === live.color;
    tiles.push({
      label: "This week (in progress)",
      value: `${col} ${fmtPct(chg)}`,
      tone: col === "red" ? "loss" : col === "green" ? "gain" : "fg",
      sub: extends_
        ? `would make it ${live!.weeks + 1} in a row; closes ${fmtDay(nextClose(current.date, closeDow(asset)))}`
        : `week of ${fmtDay(current.date)}, data through ${fmtDay(current.end)}`,
    });
  }
  const [maxRed] = longest(all, "red", 1);
  const [maxGreen] = longest(all, "green", 1);
  if (maxRed)
    tiles.push({
      label: "Longest red streak",
      value: `${maxRed.weeks} weeks`,
      tone: "loss",
      sub: `${fmtDay(maxRed.start)} → ${fmtDay(maxRed.end)}`,
    });
  if (maxGreen)
    tiles.push({
      label: "Longest green streak",
      value: `${maxGreen.weeks} weeks`,
      tone: "gain",
      sub: `${fmtDay(maxGreen.start)} → ${fmtDay(maxGreen.end)}`,
    });

  const series = streakSeries(weekly);
  const worst = worstWeeks(weekly, 12);
  const w1 = pctChanges(weekly, 1);
  const w2 = pctChanges(weekly, 2);
  // a young market's +100% weeks flatten everything after them, so the change
  // chart starts once four years of weekly history exist (the table keeps them)
  const changeFrom = weekly[Math.min(200, weekly.length - 1)]?.date ?? "";
  const recent = <T extends { date: string }>(xs: T[]) => xs.filter((x) => x.date >= changeFrom);
  const scale = changeScale(asset);
  const h1 = histogram(w1.map((p) => p.value), scale.step, scale.min, scale.max);
  const h2 = histogram(w2.map((p) => p.value), scale.step, scale.min, scale.max);
  const caption = closeOnlyCaption(asset);
  const cols = [
    { label: "Weeks", align: "right" as const },
    { label: "First week" },
    { label: "Last week" },
    { label: "Change", align: "right" as const },
  ];

  return {
    blocks: [
      { kind: "stat-tiles", props: { tiles } },
      { kind: "heading", props: { text: "Consecutive weekly candles (bars) and weekly close" } },
      {
        kind: "multi-series",
        props: {
          leftLog: true,
          series: [
            {
              label: "red-week streak",
              color: RED,
              type: "histogram",
              points: series.filter((p) => p.value < 0),
            },
            {
              label: "green-week streak",
              color: GREEN,
              type: "histogram",
              points: series.filter((p) => p.value > 0),
            },
            {
              label: `${asset.symbol} weekly close`,
              color: "rgba(230,161,68,0.85)",
              lineWidth: 1,
              scale: "left",
              points: weekly.map((c) => ({ date: c.date, value: c.close })),
            },
          ],
          thresholds: [{ value: -6, color: "rgba(222,107,90,0.6)", label: "6 red" }],
          height: 420,
        },
      },
      { kind: "heading", props: { text: "Longest red-week streaks" } },
      {
        kind: "stat-table",
        props: {
          columns: cols,
          rows: streakRows(longest(all, "red", 10), live),
          caption: "Change runs from the first week's open to the last week's close. Completed weeks only.",
        },
      },
      { kind: "heading", props: { text: "Longest green-week streaks" } },
      { kind: "stat-table", props: { columns: cols, rows: streakRows(longest(all, "green", 10), live) } },
      {
        kind: "heading",
        props: { text: `Weekly % change (bars) and 2-week % change (line), from ${changeFrom.slice(0, 4)}` },
      },
      {
        kind: "multi-series",
        props: {
          series: [
            {
              label: "1-week change %",
              color: "rgba(139,167,201,0.7)",
              type: "histogram",
              points: recent(w1),
            },
            { label: "2-week change %", color: "#e6a144", lineWidth: 1, points: recent(w2) },
          ],
          markers: recent(worst).slice(0, 8).map((m) => ({
            date: m.date,
            position: "belowBar" as const,
            color: RED,
            shape: "arrowUp" as const,
            text: `${Math.round(m.openToLowPct)}%`,
          })).sort((a, b) => a.date.localeCompare(b.date)),
          thresholds: [
            { value: scale.guides[0], color: "rgba(222,107,90,0.45)", label: `−${-scale.guides[0]}%` },
            { value: scale.guides[1], color: "rgba(222,107,90,0.7)", label: `−${-scale.guides[1]}%` },
          ],
          height: 380,
        },
      },
      {
        kind: "heading",
        props: {
          text: `Distribution of 1-week and 2-week changes: number of weeks per ${scale.step}-point bucket, labelled by its lower edge`,
        },
      },
      {
        kind: "category-bars",
        props: {
          categories: h1.labels,
          series: [
            { label: "1-week change", color: SMA50W, values: h1.counts },
            { label: "2-week change", color: "#e6a144", values: h2.counts },
          ],
          unit: "",
          showValues: true,
        },
      },
      { kind: "heading", props: { text: "Capitulation candles: deepest weekly wicks" } },
      {
        kind: "stat-table",
        props: {
          columns: [
            { label: "Week of" },
            { label: "Open", align: "right" },
            { label: "Low", align: "right" },
            { label: "Close", align: "right" },
            { label: "Open → low", align: "right" },
            { label: "Week change", align: "right" },
            { label: "2-week change", align: "right" },
          ],
          rows: worst.map((m) => ({
            cells: [
              fmtDay(m.date),
              fmtPrice(m.open, quoteOf(asset)),
              fmtPrice(m.low, quoteOf(asset)),
              fmtPrice(m.close, quoteOf(asset)),
              fmtPct(m.openToLowPct),
              fmtPct(m.weekPct),
              fmtPct(m.twoWeekPct),
            ],
            tones: [null, null, null, null, "loss", m.weekPct < 0 ? "loss" : "gain", (m.twoWeekPct ?? 0) < 0 ? "loss" : "gain"],
          })),
          caption: [
            "Open → low is the depth of the week's wick; week change is close to close.",
            caption,
          ]
            .filter(Boolean)
            .join(" "),
        },
      },
    ],
  };
}

/** The date a week starting `monday` closes: Sunday for crypto, Friday otherwise. */
function nextClose(monday: string, dow: number): string {
  const offset = (dow + 6) % 7;
  return new Date(Date.parse(`${monday}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);
}

/** Close ÷ SMA from a % distance, for the log-scale chart. */
const ratio = (pctDist: number) => Number((1 + pctDist / 100).toFixed(4));

/** "+417%", "−31%", but "−0.7%" when rounding would print a misleading zero. */
function shortPct(v: number): string {
  const s = fmtPct(v);
  return Math.abs(v) >= 10 ? s.replace(/\.\d%$/, "%") : s;
}

export function smaDistanceSpec(asset: ChartPageAsset): ChartSpec {
  const weekly = weeklyCandles(asset);
  const d50 = smaDistance(weekly, 50);
  const d200 = smaDistance(weekly, 200);
  const caption = closeOnlyCaption(asset);
  // crypto tops run far further above the 50W than an index's, so the bar for a "high" differs;
  // the dollar index has closed 15% above its 50W only three times since 1971
  const highBar = asset.class === "crypto" ? 30 : asset.class === "fx" ? 10 : 15;
  // DXY dips under its 200W most years; only the deeper breaks are worth a marker
  const lowBar = asset.class === "fx" ? -10 : 0;
  const lows200 = pickExtremes(d200, (p) => p.lowPct, { mode: "min", threshold: lowBar, gapWeeks: 52 });
  const highs50 = pickExtremes(d50, (p) => p.closePct, { mode: "max", threshold: highBar, gapWeeks: 52 });
  const events = reclaims(weekly, 50, 8, 8);
  const now50 = d50.at(-1);
  const now200 = d200.at(-1);
  const start = d200[0]?.date ?? d50[0]?.date ?? "";

  let below50 = 0;
  for (let i = d50.length - 1; i >= 0 && d50[i].closePct < 0; i--) below50++;

  const tiles: StatTileDef[] = [];
  if (now50)
    tiles.push({
      label: "vs 50W SMA",
      value: fmtPct(now50.closePct),
      tone: now50.closePct >= 0 ? "gain" : "loss",
      sub: `50W SMA ${fmtPrice(now50.sma, quoteOf(asset))}`,
    });
  if (now200)
    tiles.push({
      label: "vs 200W SMA",
      value: fmtPct(now200.closePct),
      tone: now200.closePct >= 0 ? "gain" : "loss",
      sub: `200W SMA ${fmtPrice(now200.sma, quoteOf(asset))}; low ${fmtPct(now200.lowPct)}`,
    });
  tiles.push({
    label: "Weekly closes under 50W",
    value: `${below50}`,
    tone: below50 > 0 ? "loss" : "gain",
    sub: below50 > 0 ? "in a row, counting this week" : "closing above it",
  });
  const deepest = [...d200].sort((a, b) => a.lowPct - b.lowPct)[0];
  if (deepest)
    tiles.push({
      label: "Deepest wick vs 200W",
      value: fmtPct(deepest.lowPct),
      tone: "loss",
      sub: `week of ${fmtDay(deepest.date)}`,
    });

  return {
    blocks: [
      { kind: "stat-tiles", props: { tiles } },
      {
        kind: "heading",
        props: { text: "Weekly close ÷ 50W and 200W SMA (log scale: 1.0 is on the average, 0.7 is 30% below)" },
      },
      {
        kind: "multi-series",
        props: {
          rightLog: true,
          series: [
            {
              label: "vs 200W SMA",
              color: SMA200W,
              points: d200.map((p) => ({ date: p.date, value: ratio(p.closePct) })),
            },
            {
              label: "weekly low vs 200W",
              color: "rgba(179,145,191,0.45)",
              lineWidth: 1,
              dashed: true,
              points: d200.map((p) => ({ date: p.date, value: ratio(p.lowPct) })),
            },
            {
              label: "vs 50W SMA",
              color: SMA50W,
              points: d50.filter((p) => p.date >= start).map((p) => ({ date: p.date, value: ratio(p.closePct) })),
            },
          ],
          markers: [
            ...lows200.map((p) => ({
              date: p.date,
              position: "belowBar" as const,
              color: RED,
              shape: "arrowUp" as const,
              text: `${shortPct(p.lowPct)} vs 200W`,
            })),
            ...highs50
              .filter((p) => p.date >= start)
              .map((p) => ({
                date: p.date,
                position: "aboveBar" as const,
                color: SMA50W,
                shape: "arrowDown" as const,
                text: `${shortPct(p.closePct)} vs 50W`,
              })),
          ].sort((a, b) => a.date.localeCompare(b.date)),
          thresholds: [
            { value: 1, color: "rgba(162,147,130,0.5)", label: "" },
            { value: 0.7, color: "rgba(222,107,90,0.6)", label: "−30%" },
          ],
          height: 460,
        },
      },
      { kind: "heading", props: { text: "Lows against the 200W SMA" } },
      {
        kind: "stat-table",
        props: {
          columns: [
            { label: "Week of" },
            { label: "Low vs 200W", align: "right" },
            { label: "Close vs 200W", align: "right" },
            { label: "200W SMA", align: "right" },
          ],
          rows: lows200.map((p) => ({
            cells: [fmtDay(p.date), fmtPct(p.lowPct), fmtPct(p.closePct), fmtPrice(p.sma, quoteOf(asset))],
            tones: [null, p.lowPct < 0 ? "loss" : "gain", p.closePct < 0 ? "loss" : "gain", null],
          })),
          caption: [
            lowBar < 0
              ? `The deepest weekly low within each 52-week window that reached ${-lowBar}% or more below the 200W SMA.`
              : "The deepest weekly low below the 200W SMA within each 52-week window.",
            caption,
          ]
            .filter(Boolean)
            .join(" "),
        },
      },
      { kind: "heading", props: { text: "Highs against the 50W SMA" } },
      {
        kind: "stat-table",
        props: {
          columns: [
            { label: "Week of" },
            { label: "Close vs 50W", align: "right" },
            { label: "High vs 50W", align: "right" },
            { label: "50W SMA", align: "right" },
          ],
          rows: highs50.map((p) => ({
            cells: [fmtDay(p.date), fmtPct(p.closePct), fmtPct(p.highPct), fmtPrice(p.sma, quoteOf(asset))],
            tones: [null, "gain", "gain", null],
          })),
          caption: `The highest weekly close within each 52-week window that finished ${highBar}% or more above the 50W SMA.`,
        },
      },
      { kind: "heading", props: { text: "After reclaiming the 50W SMA" } },
      {
        kind: "stat-table",
        props: {
          columns: [
            { label: "Reclaim week" },
            { label: "Weeks below before", align: "right" },
            { label: "Close", align: "right" },
            { label: "Peak vs 50W, first 8 wks", align: "right" },
            { label: "Peak vs 50W, whole run", align: "right" },
            { label: "Max gain", align: "right" },
            { label: "Weeks held", align: "right" },
            { label: "Lost on", align: "right" },
          ],
          rows: events
            .slice()
            .reverse()
            .map((e) => ({
              cells: [
                fmtDay(e.date),
                `${e.weeksBelow}`,
                fmtPrice(e.close, quoteOf(asset)),
                fmtPct(e.peakEarlyPct),
                fmtPct(e.peakRunPct),
                fmtPct(e.maxGainPct),
                e.lostOn ? `${e.weeksHeld}` : `${e.weeksHeld}+`,
                e.lostOn ? fmtDay(e.lostOn) : "still above",
              ],
              tones: [null, null, null, "gain", "gain", "gain", null, e.lostOn ? "loss" : "gain"],
              highlight: e === events.at(-1),
            })),
          caption:
            "A reclaim is the first weekly close back above the 50W SMA after at least 8 weekly closes below it. Peaks use weekly closes; max gain is the highest weekly high before the first close back below, measured from the reclaim week's close.",
        },
      },
    ],
  };
}
