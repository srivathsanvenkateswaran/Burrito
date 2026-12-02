"use client";

/**
 * An event study: one asset's path around each event on a days-from-event
 * axis, with the average of past events, a ±1σ band, the in-progress event
 * highlighted with a "today = day N" marker, and a per-event stats table.
 *
 * The paths arrive pre-computed (scripts/compute-events.ts); re-normalising
 * to another day and averaging a different event set happen here, with the
 * same functions the compute step uses (scripts/lib/eventStudy.ts).
 */
import { useMemo, useState } from "react";
import DaysAxisChart, { type DayMarker, type DaySeries } from "./DaysAxisChart";
import { useChartColors } from "./ThemeProvider";
import {
  matchesFilter,
  STAT_DAYS,
  summarizeStudy,
  type EventStats,
  type StudyData,
  type StudySummary,
} from "../../scripts/lib/eventStudy";

export interface EventStudyProps extends StudyData {
  /** Last close in the asset's data, for the "today = day N" counter. */
  lastDate: string;
  symbol: string;
}

const PALETTE = [
  "#8ba7c9", "#82b57a", "#de6b5a", "#b391bf", "#7fb5a8", "#c07a4a",
  "#a8a862", "#cf8fa8", "#909c6b", "#c9a06a",
];
const CURRENT = "#e6a144";
const AVG_LABEL = "average of past events";
const BAND_LABEL = "±1σ";

function fmtPct(v: number | null): string {
  if (v === null) return "—";
  return `${v > 0 ? "+" : ""}${Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)}%`;
}

function fmtDay(d: number): string {
  return d > 0 ? `+${d}` : String(d);
}

function tone(v: number | null): string {
  if (v === null) return "text-faint";
  return v >= 0 ? "text-gain" : "text-loss";
}

function StatCells({ s }: { s: EventStats }) {
  return (
    <>
      <td className={`px-3 py-1.5 text-right ${tone(s.min)}`}>
        {fmtPct(s.min)}
        {s.minDay !== null && <span className="ml-1 text-faint">d{fmtDay(s.minDay)}</span>}
      </td>
      <td className={`px-3 py-1.5 text-right ${tone(s.max)}`}>
        {fmtPct(s.max)}
        {s.maxDay !== null && <span className="ml-1 text-faint">d{fmtDay(s.maxDay)}</span>}
      </td>
      {STAT_DAYS.map((h) => (
        <td key={h} className={`px-3 py-1.5 text-right ${tone(s.at[h])}`}>
          {fmtPct(s.at[h])}
        </td>
      ))}
    </>
  );
}

/** Chart lines for one summary: past paths, the current path, the average and its ±1σ band, plus markers. */
function buildSeries(
  summary: StudySummary,
  showPaths: boolean,
  log: boolean,
  textColor: string,
): { series: DaySeries[]; markers: DayMarker[] } {
  // On a log axis the value is a multiple of the normalisation close (1× = 0%).
  const toValue = (pct: number) => (log ? 1 + pct / 100 : pct);
  const out: DaySeries[] = [];
  const ms: DayMarker[] = [];
  const current = summary.current;
  let k = 0;
  for (const p of summary.paths) {
    const isCurrent = current?.date === p.date;
    if (!isCurrent && !showPaths) continue;
    out.push({
      label: p.label,
      color: isCurrent ? CURRENT : PALETTE[k++ % PALETTE.length],
      lineWidth: isCurrent ? 3 : 1,
      points: p.points.map(([day, pct]) => ({ day, value: toValue(pct) })),
    });
  }
  if (summary.average.length > 0) {
    out.push({
      label: AVG_LABEL,
      color: textColor,
      lineWidth: 3,
      points: summary.average.map((a) => ({ day: a.day, value: toValue(a.mean) })),
    });
    const band = summary.average.filter((a) => a.sd !== null);
    // A log axis can't show a band edge at or below −100%.
    const edge = (sign: 1 | -1) =>
      band
        .map((a) => ({ day: a.day, value: toValue(a.mean + sign * (a.sd as number)) }))
        .filter((p) => !log || p.value > 0);
    if (band.length > 0) {
      out.push({ label: BAND_LABEL, color: textColor, lineWidth: 1, lineStyle: "dotted", points: edge(1) });
      out.push({ label: BAND_LABEL, color: textColor, lineWidth: 1, lineStyle: "dotted", points: edge(-1) });
    }
    const low = summary.averageStats;
    if (low?.minDay != null) {
      ms.push({
        series: AVG_LABEL,
        day: low.minDay,
        text: `avg low day ${low.minDay}`,
        color: textColor,
        position: "belowBar",
      });
    }
  }
  if (current) {
    const cur = summary.paths.find((p) => p.date === current.date);
    const lastPoint = cur?.points.at(-1);
    if (cur && lastPoint) {
      ms.push({
        series: cur.label,
        day: lastPoint[0],
        text: `today = day ${current.today}`,
        color: CURRENT,
      });
    }
  }
  return { series: out, markers: ms };
}

export default function EventStudyChart(props: EventStudyProps) {
  const { windows, normDays, filters, valueMode, eventNoun, post, lastDate, symbol } = props;
  const cc = useChartColors();
  const [normDay, setNormDay] = useState(normDays[0] ?? 0);
  const [filterId, setFilterId] = useState(filters[0]?.id ?? "all");
  const [showPaths, setShowPaths] = useState(true);
  const [log, setLog] = useState(valueMode === "multiple");
  const filter = filters.find((f) => f.id === filterId);

  const summary = useMemo(
    () => summarizeStudy(windows, { normDay, post, lastDate, include: (w) => matchesFilter(w, filter) }),
    [windows, normDay, post, lastDate, filter],
  );

  const { series, markers } = useMemo(
    () => buildSeries(summary, showPaths, log, cc.text),
    [summary, showPaths, log, cc.text],
  );

  const thresholds = useMemo(
    () => [
      {
        value: log ? 1 : 0,
        color: "rgba(162,147,130,0.5)",
        label: normDay === 0 ? `${eventNoun} day` : `day ${normDay}`,
      },
    ],
    [log, normDay, eventNoun],
  );

  const btn = (active: boolean) =>
    `rounded px-2.5 py-1 font-mono text-xs transition-colors ${
      active ? "bg-fg text-ink" : "text-muted hover:bg-raise hover:text-fg"
    }`;

  const avgLow = summary.averageStats;
  const pastCount = summary.paths.length - (summary.current ? 1 : 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {normDays.length > 1 && (
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">normalise at</span>
            <div className="flex gap-0.5 rounded-md bg-ink p-0.5">
              {normDays.map((d) => (
                <button key={d} className={btn(normDay === d)} onClick={() => setNormDay(d)}>
                  day {d}
                </button>
              ))}
            </div>
          </div>
        )}
        {filters.length > 1 && (
          <div className="flex gap-0.5 rounded-md bg-ink p-0.5">
            {filters.map((f) => (
              <button key={f.id} className={btn(filterId === f.id)} onClick={() => setFilterId(f.id)}>
                {f.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-0.5 rounded-md bg-ink p-0.5">
          {([false, true] as const).map((l) => (
            <button key={String(l)} className={btn(log === l)} onClick={() => setLog(l)}>
              {l ? "log ×" : "linear %"}
            </button>
          ))}
        </div>
        <button className={btn(!showPaths)} onClick={() => setShowPaths((v) => !v)}>
          {showPaths ? "hide past paths" : "show past paths"}
        </button>
        <div className="ml-auto flex flex-wrap gap-3 font-mono text-xs text-muted">
          {summary.current && (
            <span>
              <span style={{ color: CURRENT }}>●</span> {summary.current.label}: today = day{" "}
              {summary.current.today}
            </span>
          )}
          {avgLow?.minDay != null && pastCount > 0 && (
            <span>
              average low {fmtPct(avgLow.min)} on day {avgLow.minDay} ({pastCount} past)
            </span>
          )}
        </div>
      </div>

      {series.length === 0 ? (
        <p className="text-sm text-muted">
          No {eventNoun} in this set falls inside {symbol}&apos;s price history.
        </p>
      ) : (
        <DaysAxisChart
          series={series}
          log={log}
          thresholds={thresholds}
          markers={markers}
          axisLabel={`x-axis: days from ${eventNoun}`}
        />
      )}

      {summary.paths.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface/50 p-3 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="border-b border-line/70 text-left text-[10px] uppercase tracking-[0.15em] text-faint">
                <th className="px-3 py-2 font-medium">Event</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 text-right font-medium">Low (day)</th>
                <th className="px-3 py-2 text-right font-medium">High (day)</th>
                {STAT_DAYS.map((h) => (
                  <th key={h} className="px-3 py-2 text-right font-medium">
                    +{h}d
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summary.paths.map((p) => {
                const isCurrent = summary.current?.date === p.date;
                return (
                  <tr key={p.date} className="border-b border-line/40 last:border-0">
                    <td className="px-3 py-1.5 font-sans font-medium text-fg">
                      {isCurrent && <span style={{ color: CURRENT }}>● </span>}
                      {p.label}
                      {p.tentative && <span className="ml-1 text-faint">(tentative)</span>}
                    </td>
                    <td className="px-3 py-1.5 text-muted">{p.date}</td>
                    <StatCells s={p.stats} />
                  </tr>
                );
              })}
              {summary.averageStats && (
                <tr className="border-t border-line/70">
                  <td className="px-3 py-1.5 font-sans font-medium text-fg">Average</td>
                  <td className="px-3 py-1.5 text-muted">{pastCount} past</td>
                  <StatCells s={summary.averageStats} />
                </tr>
              )}
            </tbody>
          </table>
          <p className="mt-2 px-3 text-[11px] text-faint">
            Returns are from the close on day {normDay}
            {normDay === 0 ? ` (the ${eventNoun} day, or the last close before it)` : ""}. Low and high are
            measured from day {Math.min(0, normDay)}; days are calendar days.
          </p>
        </div>
      )}
    </div>
  );
}
