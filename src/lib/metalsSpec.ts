/**
 * Chart specs for the metals batch: the monthly trend band (any asset),
 * BTC/gold, BTC/silver and gold/silver ratios, the metals-vs-BTC/SPX
 * lead/lag table and the silver-vs-BTC analogue overlays. `chartSpec()`
 * calls `metalsChartSpec()` first and falls through when it returns null.
 * Build-time only (reads data/ through the filesystem).
 */
import fs from "node:fs";
import path from "node:path";
import {
  anchoredPath,
  bullAnchors,
  dayDiff,
  episodeLows,
  median,
  monthEndCloses,
  monthlyTrend,
  monthRuns,
  ratioSeries,
  spliceMonthly,
  ytdChange,
  type Close,
  type Episode,
  type MonthClose,
  type Point,
} from "../../scripts/lib/metals";
import { hasMetrics, loadMetrics } from "./data";
import type { Block, ChartSpec } from "./chartSpec";
import type { ChartPageAsset } from "../components/chart-page/types";

const GRAY = "rgba(162,147,130,0.5)";
const COLORS = { btc: "#e6a144", gold: "#d4bf4a", silver: "#8ba7c9", spx: "#82b57a", sma: "#de6b5a" };

function closes(id: string): Close[] {
  return loadMetrics(id).rows.map((r) => ({ date: r.date, close: r.close }));
}

function toPoints(points: Point[]): { date: string; value: number | null }[] {
  return points.map((p) => ({ date: p.date, value: Number(p.value.toPrecision(6)) }));
}

/** Simple moving average over `n` rows; null until the window fills. */
function smaPoints(points: Point[], n: number): { date: string; value: number | null }[] {
  let sum = 0;
  return points.map((p, i) => {
    sum += p.value;
    if (i >= n) sum -= points[i - n].value;
    return { date: p.date, value: i >= n - 1 ? Number((sum / n).toPrecision(6)) : null };
  });
}

const usd = (v: number) =>
  `$${v.toLocaleString("en-US", { maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : 2 })}`;
const pct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
const fmt = (v: number, digits = 2) => v.toLocaleString("en-US", { maximumFractionDigits: digits });

/** Long monthly history (World Bank Pink Sheet averages) for gold/silver, or null. */
function monthlyHistory(id: string): MonthClose[] | null {
  const file = path.join(process.cwd(), "data", "raw", id, "monthly-history.json");
  if (!fs.existsSync(file)) return null;
  return (JSON.parse(fs.readFileSync(file, "utf8")) as { rows: MonthClose[] }).rows;
}

function monthlyTrendSpec(asset: ChartPageAsset): ChartSpec {
  const recent = monthEndCloses(closes(asset.id));
  const history = monthlyHistory(asset.id);
  const months = history ? spliceMonthly(history, recent) : recent;
  const rows = monthlyTrend(months);
  const date = (m: string) => `${m}-01`;
  const r4 = (v: number | null) => (v === null ? null : Number(v.toPrecision(6)));
  const last = rows[rows.length - 1];
  const blocks: Block[] = [
    { kind: "heading", props: { text: `${asset.symbol} monthly close · 20-month SMA · 21-month EMA (log)` } },
    {
      kind: "multi-series",
      props: {
        rightLog: true,
        series: [
          { label: `${asset.symbol} monthly close`, color: COLORS.btc, points: rows.map((r) => ({ date: date(r.month), value: r.close })) },
          { label: "20M SMA", color: "#82b57a", lineWidth: 1, points: rows.map((r) => ({ date: date(r.month), value: r4(r.sma20) })) },
          { label: "21M EMA", color: COLORS.sma, lineWidth: 1, points: rows.map((r) => ({ date: date(r.month), value: r4(r.ema21) })) },
        ],
      },
    },
    { kind: "heading", props: { text: "Monthly RSI (14)" } },
    {
      kind: "metric",
      props: {
        points: rows.flatMap((r) => (r.rsi14 === null ? [] : [{ date: date(r.month), value: Number(r.rsi14.toFixed(1)) }])),
        color: "#b391bf",
        height: 260,
        thresholds: [
          { value: 70, color: "rgba(222,107,90,0.7)", label: "overbought" },
          { value: 30, color: "rgba(130,181,122,0.7)", label: "oversold" },
        ],
      },
    },
  ];
  const band = [last.sma20, last.ema21].filter((v): v is number => v !== null);
  const parts = [`Latest month (${last.month}, in progress until it closes): ${fmt(last.close)}`];
  if (band.length === 2) {
    const lo = Math.min(...band);
    const hi = Math.max(...band);
    const where = last.close > hi ? "above" : last.close < lo ? "below" : "inside";
    parts.push(`${where} the monthly band (${fmt(lo)}–${fmt(hi)})`);
  }
  if (last.rsi14 !== null) parts.push(`monthly RSI ${last.rsi14.toFixed(1)}`);
  blocks.push({ kind: "note", props: { text: `${parts.join(", ")}.` } });
  if (history && recent.length) {
    const have = new Set(recent.map((r) => r.month));
    const filled = months.filter((m) => !have.has(m.month)).map((m) => m.month);
    if (filled.length) {
      blocks.push({
        kind: "note",
        props: {
          text: `Months with no daily data (${monthRuns(filled).join(", ")}) are World Bank Pink Sheet monthly average prices; every other month is the month's last daily close.`,
        },
      });
    }
  }
  return { blocks };
}

interface RatioOpts {
  num: string;
  den: string;
  label: string;
  unit: string;
  target?: { value: number; label: string };
  medianLine?: boolean;
}

function ratioSpec(o: RatioOpts): ChartSpec {
  if (!hasMetrics(o.num) || !hasMetrics(o.den)) {
    return { blocks: [{ kind: "note", props: { text: `${o.label}: data not computed yet.` } }] };
  }
  const den = closes(o.den);
  const ratio = ratioSeries(closes(o.num), den);
  const last = ratio[ratio.length - 1];
  const thresholds: { value: number; color: string; label: string }[] = [];
  if (o.target) thresholds.push({ value: o.target.value, color: "rgba(222,107,90,0.7)", label: o.target.label });
  const med = o.medianLine ? median(ratio.map((p) => p.value)) : null;
  if (med !== null) thresholds.push({ value: Number(med.toFixed(1)), color: GRAY, label: `median since ${ratio[0].date.slice(0, 4)}` });

  const notes = [`Latest (${last.date}): ${fmt(last.value, last.value < 10 ? 3 : 1)} ${o.unit}.`];
  const ytd = ytdChange(ratio);
  if (ytd !== null) notes.push(`Year to date the ratio is ${pct(ytd)}.`);
  if (o.target) {
    const denLast = den[den.length - 1];
    notes.push(
      `At today's ${o.den} price (${usd(denLast.close)}), a ratio of ${o.target.value} corresponds to ${o.num.toUpperCase()} ≈ ${usd(o.target.value * denLast.close)}.`,
    );
  }
  if (med !== null) notes.push(`Median since ${ratio[0].date.slice(0, 4)}: ${med.toFixed(1)}.`);

  return {
    blocks: [
      {
        kind: "multi-series",
        props: {
          rightLog: true,
          series: [
            { label: o.label, color: COLORS.btc, points: toPoints(ratio) },
            // ratio rows are the denominator's trading days: 100 rows ≈ 20 weeks
            { label: "20W SMA", color: COLORS.silver, lineWidth: 1, points: smaPoints(ratio, 100) },
          ],
          thresholds,
        },
      },
      { kind: "note", props: { text: notes.join(" ") } },
    ],
  };
}

/**
 * Windows for the lead/lag table. Each starts on 1 January of a tightening
 * or crisis year and runs 18 months, long enough to catch a low that slips
 * into the next year (SPX in March 2009, BTC in December 2018).
 */
export const LEAD_LAG_EPISODES: Episode[] = [
  { label: "2008", from: "2008-01-01", to: "2009-06-30" },
  { label: "2014", from: "2014-01-01", to: "2015-06-30" },
  { label: "2018", from: "2018-01-01", to: "2019-06-30" },
  { label: "2022", from: "2022-01-01", to: "2023-06-30" },
  { label: "2026", from: "2026-01-01", to: "2027-06-30" },
];

const LEAD_LAG_ASSETS = [
  { id: "gold", label: "Gold", color: COLORS.gold },
  { id: "silver", label: "Silver", color: COLORS.silver },
  { id: "btc", label: "BTC", color: COLORS.btc },
  { id: "spx", label: "SPX", color: COLORS.spx },
];

function leadLagSpec(): ChartSpec {
  const series: Record<string, Close[]> = {};
  for (const a of LEAD_LAG_ASSETS) series[a.id] = hasMetrics(a.id) ? closes(a.id) : [];
  const lastDate = [series.gold, series.btc].map((s) => s.at(-1)?.date ?? "").sort()[0];
  const eps = episodeLows(LEAD_LAG_EPISODES, series, "gold", lastDate);

  const cell = (c: Close | null) => (c ? `${c.date} · ${usd(c.close)}` : "—");
  const gap = (v: number | null) => (v === null ? "—" : `${v > 0 ? "+" : ""}${v}`);
  const rows = eps.map((e) => [
    `${e.label}${e.open ? " (open)" : ""}`,
    ...LEAD_LAG_ASSETS.map((a) => cell(e.lows[a.id])),
    gap(e.gapDays.silver),
    gap(e.gapDays.btc),
    gap(e.gapDays.spx),
  ]);

  // Current episode, rebased to 100 at its first common date, lows marked on gold's line.
  const cur = LEAD_LAG_EPISODES[LEAD_LAG_EPISODES.length - 1];
  const curEp = eps[eps.length - 1];
  const rebased = LEAD_LAG_ASSETS.map((a) => {
    const rows = series[a.id].filter((r) => r.date >= cur.from && r.date <= cur.to);
    const base = rows[0]?.close ?? 1;
    return { ...a, points: rows.map((r) => ({ date: r.date, value: Number(((r.close / base) * 100).toFixed(2)) })) };
  });
  const goldDates = new Set(rebased[0].points.map((p) => p.date));
  const nearestGoldDate = (d: string) => {
    for (const p of rebased[0].points) if (p.date >= d) return p.date;
    return rebased[0].points.at(-1)?.date ?? d;
  };

  return {
    blocks: [
      { kind: "heading", props: { text: "Lowest close in each window · gap in calendar days after gold's low" } },
      {
        kind: "data-table",
        props: {
          columns: ["Window", "Gold low", "Silver low", "BTC low", "SPX low", "Silver − gold (d)", "BTC − gold (d)", "SPX − gold (d)"],
          rows,
          caption:
            "Each window runs from 1 January of the listed year for 18 months. A positive gap means the asset bottomed that many days after gold; negative, before it. “Open” windows have not ended, so their lows can still be undercut.",
        },
      },
      { kind: "heading", props: { text: "Days from gold's low to each asset's low" } },
      {
        kind: "category-bars",
        props: {
          categories: eps.map((e) => e.label),
          series: LEAD_LAG_ASSETS.filter((a) => a.id !== "gold").map((a) => ({
            label: `${a.label} − gold`,
            color: a.color,
            values: eps.map((e) => e.gapDays[a.id]),
          })),
          unit: " d",
          showValues: true,
        },
      },
      { kind: "heading", props: { text: `${cur.label} so far, rebased to 100 on the first trading day · markers at each asset's low` } },
      {
        kind: "multi-series",
        props: {
          series: rebased.map((a) => ({ label: a.label, color: a.color, lineWidth: a.id === "gold" ? 2 : 1, points: a.points })),
          markers: LEAD_LAG_ASSETS.flatMap((a) => {
            const low = curEp.lows[a.id];
            if (!low) return [];
            const d = goldDates.has(low.date) ? low.date : nearestGoldDate(low.date);
            return [{ date: d, position: "belowBar" as const, color: a.color, shape: "arrowUp" as const, text: `${a.label} low` }];
          }),
          thresholds: [{ value: 100, color: GRAY, label: cur.from }],
        },
      },
    ],
  };
}

function silverVsBtcSpec(): ChartSpec {
  if (!hasMetrics("silver")) return { blocks: [{ kind: "note", props: { text: "Silver data not computed yet." } }] };
  const silver = closes("silver");
  const btc = closes("btc");
  const last = (rows: Close[]) => rows[rows.length - 1];
  const sNow = bullAnchors(silver, "2023-01-01", last(silver).date, 1460);
  const bNow = bullAnchors(btc, "2023-01-01", last(btc).date, 1460);
  const s2011 = bullAnchors(silver, "2010-01-01", "2012-12-31", 1460);
  const b2021 = bullAnchors(btc, "2021-01-01", "2022-06-30", 1460);
  if (!sNow || !bNow || !s2011 || !b2021) return { blocks: [{ kind: "note", props: { text: "Not enough history to align the bull markets." } }] };

  const dp = (pts: { day: number; value: number }[] | null) =>
    (pts ?? []).map((p) => ({ day: p.day, value: Number(p.value.toPrecision(5)) }));
  const lowLen = (a: { low: Close; peak: Close }) => dayDiff(a.low.date, a.peak.date);
  const fromLow = [
    { label: `Silver ${sNow.low.date.slice(0, 4)}–`, color: COLORS.silver, a: sNow, rows: silver, after: 100000 },
    { label: `BTC ${bNow.low.date.slice(0, 4)}–`, color: COLORS.btc, a: bNow, rows: btc, after: 100000 },
    { label: `Silver ${s2011.low.date.slice(0, 4)}–${s2011.peak.date.slice(0, 4)}`, color: "#b391bf", a: s2011, rows: silver, after: lowLen(s2011) + 900 },
  ];
  const fromPeak = [
    { label: `Silver peak ${s2011.peak.date}`, color: "#b391bf", a: s2011, rows: silver },
    { label: `Silver peak ${sNow.peak.date}`, color: COLORS.silver, a: sNow, rows: silver },
    { label: `BTC peak ${b2021.peak.date}`, color: "#7fb5a8", a: b2021, rows: btc },
    { label: `BTC peak ${bNow.peak.date}`, color: COLORS.btc, a: bNow, rows: btc },
  ];

  const sinceDate = sNow.low.date < bNow.low.date ? sNow.low.date : bNow.low.date;
  const describe = (name: string, a: { low: Close; peak: Close }, rows: Close[]) => {
    const now = last(rows);
    return `${name}: ${usd(a.low.close)} (${a.low.date}) → ${usd(a.peak.close)} (${a.peak.date}), ×${(a.peak.close / a.low.close).toFixed(1)} in ${lowLen(a)} days; now ${usd(now.close)}, ${pct((now.close / a.peak.close - 1) * 100)} from the peak, ${dayDiff(a.peak.date, now.date)} days after it.`;
  };

  return {
    blocks: [
      { kind: "heading", props: { text: "Same dates, two axes (log): silver left, BTC right" } },
      {
        kind: "multi-series",
        props: {
          rightLog: true,
          leftLog: true,
          series: [
            { label: "BTC (right)", color: COLORS.btc, points: btc.filter((r) => r.date >= sinceDate).map((r) => ({ date: r.date, value: r.close })) },
            { label: "Silver (left)", color: COLORS.silver, scale: "left", lineWidth: 1, points: silver.filter((r) => r.date >= sinceDate).map((r) => ({ date: r.date, value: r.close })) },
          ],
        },
      },
      { kind: "heading", props: { text: "Bull markets aligned at their lows · multiple of the low (log) vs days since the low" } },
      {
        kind: "days-axis",
        props: {
          log: true,
          series: fromLow.map((s) => ({ label: s.label, color: s.color, points: dp(anchoredPath(s.rows, s.a.low.date, 0, s.after)) })),
          thresholds: [{ value: 1, color: GRAY, label: "1×" }],
        },
      },
      { kind: "heading", props: { text: "Aligned at their peaks · multiple of the peak (log) vs days from the peak" } },
      {
        kind: "days-axis",
        props: {
          log: true,
          series: fromPeak.map((s) => ({ label: s.label, color: s.color, points: dp(anchoredPath(s.rows, s.a.peak.date, 400, 900)) })),
          thresholds: [{ value: 1, color: GRAY, label: "peak" }],
        },
      },
      { kind: "note", props: { text: [describe("Silver", sNow, silver), describe("BTC", bNow, btc)].join(" ") } },
    ],
  };
}

/** The spec for one of this module's slugs, or null to let `chartSpec` handle it. */
export function metalsChartSpec(slug: string, asset: ChartPageAsset): ChartSpec | null {
  switch (slug) {
    case "monthly-trend":
      return monthlyTrendSpec(asset);
    case "btc-gold-ratio":
      return ratioSpec({ num: "btc", den: "gold", label: "BTC / gold (oz per BTC)", unit: "oz of gold per BTC", target: { value: 10, label: "10 oz" } });
    case "btc-silver-ratio":
      return ratioSpec({ num: "btc", den: "silver", label: "BTC / silver (oz per BTC)", unit: "oz of silver per BTC" });
    case "gold-silver-ratio":
      return ratioSpec({ num: "gold", den: "silver", label: "Gold / silver (oz of silver per oz of gold)", unit: "oz of silver per oz of gold", medianLine: true });
    case "metals-lead-lag":
      return leadLagSpec();
    case "silver-vs-btc":
      return silverVsBtcSpec();
    default:
      return null;
  }
}
