/**
 * Chart specs for the running-ROI and flippening pages. Build-time only:
 * reads data through `./data`, like `chartSpec.ts`, which dispatches here.
 */
import { loadMcapAggregates, type FullMetricRow } from "./data";
import { asOf } from "./macro";
import { runningRoi, weekCloseFlags } from "../../scripts/lib/seriesMath";
import type { ChartSpec } from "./chartSpec";

const GRID = "rgba(162,147,130,0.5)";

/**
 * Which rows of a long daily series to draw: every row when the series has at
 * most `maxRows`, otherwise every row of the last `recentDays` calendar days
 * plus one row per week (the weekly close) before that. A century of S&P 500
 * closes is ~25,000 rows per line; at chart widths the weekly closes draw the
 * same picture at a fifth of the size, and recent history keeps its days.
 */
export function displayRows(dates: string[], maxRows = 8000, recentDays = 3650): boolean[] {
  if (dates.length <= maxRows) return dates.map(() => true);
  const last = Date.parse(`${dates[dates.length - 1]}T00:00:00Z`);
  const cutoff = new Date(last - recentDays * 86_400_000).toISOString().slice(0, 10);
  const weekly = weekCloseFlags(dates);
  return dates.map((d, i) => d >= cutoff || weekly[i]);
}

/**
 * Asset ÷ benchmark on the asset's own dates, with the benchmark's last close
 * on or before each date carried forward (weekend BTC closes divide by
 * Friday's S&P close), as a ratio chart on the asset's calendar does. An inner
 * join would drop every weekend and anchor each year on a Friday. Dates before
 * the benchmark's first close are left out.
 */
export function benchmarkRatio(
  rows: { date: string; close: number }[],
  benchRows: { date: string; close: number }[],
): { date: string; ratio: number }[] {
  const benchAt = asOf(benchRows.map((r) => ({ date: r.date, value: r.close })));
  return rows.flatMap((r) => {
    const b = benchAt(r.date);
    return b ? [{ date: r.date, ratio: r.close / b }] : [];
  });
}

/** Look-back windows for the running-ROI chart; n-year windows are n × 365 days. */
export const RUNNING_ROI_WINDOWS = [
  { label: "90d", days: 90 },
  { label: "180d", days: 180 },
  { label: "1y", days: 365 },
  { label: "2y", days: 730 },
  { label: "4y", days: 1460 },
] as const;

const round4 = (v: number | null) => (v === null ? null : Number(v.toPrecision(5)));

/**
 * Running ROI as a multiple (1 = break even) for each window, on a log axis:
 * the close divided by the last close on or before 90/180/365/730/1,460
 * calendar days earlier. Only the 1-year window is shown at first.
 */
export function runningRoiSpec(rows: FullMetricRow[]): ChartSpec {
  const dates = rows.map((r) => r.date);
  const closes = rows.map((r) => r.close);
  const keep = displayRows(dates);
  const colors = ["#8ba7c9", "#5fb3b3", "#82b57a", "#e6a144", "#de6b5a"];
  const series = RUNNING_ROI_WINDOWS.map((w, i) => {
    const roi = runningRoi(dates, closes, w.days);
    return {
      label: `${w.label} ROI (×)`,
      color: colors[i],
      lineWidth: w.days === 365 ? 2 : 1,
      points: dates.flatMap((date, j) => (roi[j] === null || !keep[j] ? [] : [{ date, value: round4(roi[j]) }])),
    };
  });
  return {
    blocks: [
      {
        kind: "multi-series",
        props: {
          rightLog: true,
          height: 460,
          defaultHidden: series.filter((s) => !s.label.startsWith("1y")).map((s) => s.label),
          series,
          thresholds: [{ value: 1, color: GRID, label: "1× (break even)" }],
        },
      },
    ],
  };
}

/**
 * The flippening index: ETH market cap ÷ BTC market cap, with the flip at 1.0
 * and the ETH gain (with BTC flat) that would close the gap today.
 */
export function flippeningSpec(): ChartSpec {
  const rows = loadMcapAggregates().rows.filter((r) => r.ethBtc != null && r.ethBtc > 0);
  const last = rows.at(-1);
  const high = rows.reduce<{ date: string; value: number } | null>(
    (best, r) => (best === null || r.ethBtc! > best.value ? { date: r.date, value: r.ethBtc! } : best),
    null,
  );
  const blocks: ChartSpec["blocks"] = [];
  if (last && high) {
    const need = (1 / last.ethBtc! - 1) * 100;
    blocks.push({
      kind: "stat-tiles",
      props: {
        tiles: [
          { label: "Flippening index", value: last.ethBtc!.toFixed(3), sub: `ETH ÷ BTC market cap, ${last.date}` },
          {
            label: "ETH gain to flip",
            value: `+${need.toFixed(0)}%`,
            sub: "with BTC's market cap unchanged",
          },
          { label: "Record", value: high.value.toFixed(3), sub: high.date },
        ],
      },
    });
  }
  blocks.push({
    kind: "multi-series",
    props: {
      rightLog: true,
      height: 460,
      series: [
        {
          label: "ETH ÷ BTC market cap",
          color: "#8ba7c9",
          points: rows.map((r) => ({ date: r.date, value: r.ethBtc })),
        },
      ],
      thresholds: [{ value: 1, color: "rgba(222,107,90,0.7)", label: "flippening (1.0)" }],
    },
  });
  return { blocks };
}
