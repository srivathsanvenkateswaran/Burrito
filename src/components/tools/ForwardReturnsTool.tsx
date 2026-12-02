"use client";

import { useMemo, useState } from "react";
import MultiSeriesChart, { type ChartMarker, type SeriesDef } from "@/components/MultiSeriesChart";
import { ema, sma } from "../../../scripts/lib/metrics";
import { analyzeForward, HORIZONS, type Condition } from "@/lib/tools/forward";
import { rowsPerWeek, windowIndices } from "@/lib/tools/series";
import { useToolSeries } from "./useToolSeries";
import {
  AssetSelect,
  DateInput,
  Field,
  Loading,
  money,
  Notice,
  NumberInput,
  Panel,
  pct,
  Segmented,
  share,
  tdCls,
  thCls,
  Toggle,
  tone,
  type ToolAsset,
} from "./controls";

type Kind = Condition["kind"];

function describe(c: Condition, symbol: string): string {
  switch (c.kind) {
    case "ma-cross":
      return `${symbol} closes ${c.direction} its ${c.length}${c.unit === "weeks" ? "W" : "D"} ${c.ma.toUpperCase()}`;
    case "risk-cross":
      return `risk crosses ${c.direction} ${c.threshold}`;
    case "rsi":
      return `RSI(${c.length}) crosses ${c.direction} ${c.threshold}`;
    case "drawdown":
      return `drawdown from the all-time high exceeds ${c.pct}%`;
  }
}

/** Cell colouring for a forward return. */
function cellTone(v: number | null): string {
  if (v === null) return "text-faint";
  return v > 0 ? "text-gain" : v < 0 ? "text-loss" : "text-fg";
}

export default function ForwardReturnsTool({ assets }: { assets: ToolAsset[] }) {
  const [assetId, setAssetId] = useState("btc");
  const ids = useMemo(() => [assetId], [assetId]);
  const { data, error } = useToolSeries(ids);
  const s = data?.[assetId];
  const asset = assets.find((a) => a.id === assetId);
  const quote = asset?.quote ?? "USD";

  const [kind, setKind] = useState<Kind>("ma-cross");
  const [direction, setDirection] = useState<"above" | "below">("below");
  const [ma, setMa] = useState<"sma" | "ema">("sma");
  const [maLen, setMaLen] = useState(200);
  const [maUnit, setMaUnit] = useState<"days" | "weeks">("weeks");
  const [riskThr, setRiskThr] = useState(0.8);
  const [rsiThr, setRsiThr] = useState(30);
  const [rsiLen, setRsiLen] = useState(14);
  const [ddPct, setDdPct] = useState(50);
  const [cooldown, setCooldown] = useState(0);
  const [fromSel, setFrom] = useState<string | null>(null);
  const [toSel, setTo] = useState<string | null>(null);
  const [log, setLog] = useState(true);

  const first = s?.dates[0] ?? "";
  const last = s?.dates.at(-1) ?? "";
  const clampDate = (d: string) => (d < first ? first : d > last ? last : d);
  const from = s ? clampDate(fromSel ?? first) : "";
  const to = s ? clampDate(toSel ?? last) : "";

  const cond: Condition = useMemo(() => {
    switch (kind) {
      case "ma-cross":
        return { kind, direction, ma, length: Math.max(1, Math.round(maLen)), unit: maUnit };
      case "risk-cross":
        return { kind, direction, threshold: riskThr };
      case "rsi":
        return { kind, direction, threshold: rsiThr, length: Math.max(2, Math.round(rsiLen)) };
      case "drawdown":
        return { kind, pct: Math.min(Math.max(ddPct, 0.1), 99.9) };
    }
  }, [kind, direction, ma, maLen, maUnit, riskThr, rsiThr, rsiLen, ddPct]);

  const result = useMemo(() => {
    if (!s || from > to) return null;
    return analyzeForward(s, cond, from, to, Math.max(0, cooldown));
  }, [s, cond, from, to, cooldown]);

  const { series, markers } = useMemo(() => {
    if (!s || !result) return { series: [] as SeriesDef[], markers: [] as ChartMarker[] };
    const win = windowIndices(s.dates, from, to);
    if (!win) return { series: [] as SeriesDef[], markers: [] as ChartMarker[] };
    const [a, b] = win;
    const series: SeriesDef[] = [
      {
        label: `${s.symbol} close`,
        color: "#e6a144",
        points: s.dates.slice(a, b + 1).map((date, k) => ({ date, value: s.close[a + k] })),
      },
    ];
    if (cond.kind === "ma-cross") {
      const len = cond.unit === "weeks" ? cond.length * rowsPerWeek(s.ppy) : cond.length;
      const line = cond.ma === "sma" ? sma(s.close, len) : ema(s.close, len);
      series.push({
        label: `${cond.length}${cond.unit === "weeks" ? "W" : "D"} ${cond.ma.toUpperCase()}`,
        color: "#8ba7c9",
        lineWidth: 1,
        points: s.dates.slice(a, b + 1).map((date, k) => ({ date, value: line[a + k] })),
      });
    }
    const markers: ChartMarker[] = result.events.slice(-400).map((e) => ({
      date: e.date,
      position: direction === "above" && cond.kind !== "drawdown" ? "belowBar" : "aboveBar",
      color: "#de6b5a",
      shape: "circle",
    }));
    return { series, markers };
  }, [s, result, cond, from, to, direction]);

  const summaryRows: { label: string; get: (h: number) => React.ReactNode }[] = result
    ? [
        { label: "Events with data", get: (h) => String(result.summary[h].n) },
        { label: "Mean", get: (h) => <span className={tone(result.summary[h].mean)}>{pct(result.summary[h].mean)}</span> },
        { label: "Median", get: (h) => <span className={tone(result.summary[h].median)}>{pct(result.summary[h].median)}</span> },
        { label: "% positive", get: (h) => share(result.summary[h].pctPositive, 0) },
        { label: "Worst", get: (h) => <span className={cellTone(result.summary[h].min)}>{pct(result.summary[h].min)}</span> },
        { label: "Best", get: (h) => <span className={cellTone(result.summary[h].max)}>{pct(result.summary[h].max)}</span> },
        { label: "Base rate: mean", get: (h) => <span className="text-muted">{pct(result.baseline[h].mean)}</span> },
        { label: "Base rate: median", get: (h) => <span className="text-muted">{pct(result.baseline[h].median)}</span> },
        { label: "Base rate: % positive", get: (h) => <span className="text-muted">{share(result.baseline[h].pctPositive, 0)}</span> },
      ]
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title="Condition">
          <div className="space-y-3">
            <Field label="Asset">
              <AssetSelect assets={assets} value={assetId} onChange={setAssetId} ariaLabel="Asset" />
            </Field>
            <Field label="Trigger">
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as Kind)}
                aria-label="Trigger"
                className="w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-fg outline-none focus:border-faint/70"
              >
                <option value="ma-cross">Price crosses a moving average</option>
                <option value="risk-cross">Risk crosses a level</option>
                <option value="rsi">RSI crosses a level</option>
                <option value="drawdown">Drawdown from ATH exceeds</option>
              </select>
            </Field>
            {kind !== "drawdown" && (
              <Field label="Direction">
                <Segmented
                  value={direction}
                  onChange={setDirection}
                  ariaLabel="Direction"
                  options={[
                    { value: "above", label: "Crosses above" },
                    { value: "below", label: "Crosses below" },
                  ]}
                />
              </Field>
            )}
            {kind === "ma-cross" && (
              <>
                <Field label="Average">
                  <Segmented
                    value={ma}
                    onChange={setMa}
                    ariaLabel="Average type"
                    options={[
                      { value: "sma", label: "SMA" },
                      { value: "ema", label: "EMA" },
                    ]}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Length">
                    <NumberInput value={maLen} onChange={setMaLen} min={1} step={1} ariaLabel="Average length" />
                  </Field>
                  <Field label="Unit">
                    <Segmented
                      value={maUnit}
                      onChange={setMaUnit}
                      ariaLabel="Length unit"
                      options={[
                        { value: "days", label: "D" },
                        { value: "weeks", label: "W" },
                      ]}
                    />
                  </Field>
                </div>
              </>
            )}
            {kind === "risk-cross" && (
              <Field label="Risk level" hint="0 = cheapest, 1 = most stretched">
                <NumberInput value={riskThr} onChange={setRiskThr} min={0} max={1} step={0.05} ariaLabel="Risk level" />
              </Field>
            )}
            {kind === "rsi" && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="RSI level">
                  <NumberInput value={rsiThr} onChange={setRsiThr} min={0} max={100} step={1} ariaLabel="RSI level" />
                </Field>
                <Field label="RSI length">
                  <NumberInput value={rsiLen} onChange={setRsiLen} min={2} step={1} ariaLabel="RSI length" />
                </Field>
              </div>
            )}
            {kind === "drawdown" && (
              <Field label="Drawdown %" hint="close at least this far below the running all-time high">
                <NumberInput value={ddPct} onChange={setDdPct} min={1} max={99} step={5} ariaLabel="Drawdown percent" />
              </Field>
            )}
          </div>
        </Panel>
        <Panel title="Window">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="From">
                <DateInput value={from} onChange={setFrom} min={first} max={last} ariaLabel="From date" />
              </Field>
              <Field label="To">
                <DateInput value={to} onChange={setTo} min={first} max={last} ariaLabel="To date" />
              </Field>
            </div>
            <Field label="Cooldown (days)" hint="ignore events within this many days of the previous one">
              <NumberInput value={cooldown} onChange={setCooldown} min={0} step={7} ariaLabel="Cooldown days" />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="min-w-0 space-y-4">
        {error ? (
          <Notice>Couldn&apos;t load this asset&apos;s data ({error}). Reload the page to try again.</Notice>
        ) : !s ? (
          <>
            <Loading height={300} />
            <Loading height={380} />
          </>
        ) : !result ? (
          <Notice>This window holds no data. Widen the dates.</Notice>
        ) : (
          <>
            <p className="text-sm text-muted">
              <span className="font-mono text-fg">{result.events.length}</span> times {describe(cond, s.symbol)} between{" "}
              {from} and {to}
              {cooldown > 0 ? ` (with a ${cooldown}-day cooldown)` : ""}.
            </p>

            <Panel title="Forward returns after each event">
              <div className="-m-4 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead>
                    <tr className="border-b border-line/70">
                      <th className={thCls} />
                      {HORIZONS.map((h) => (
                        <th key={h.label} className={`${thCls} text-right`}>
                          {h.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summaryRows.map((r, i) => (
                      <tr key={r.label} className={`border-b border-line/40 last:border-0 ${i === 6 ? "border-t border-t-line" : ""}`}>
                        <td className="whitespace-nowrap px-3 py-1.5 text-xs text-muted">{r.label}</td>
                        {HORIZONS.map((h, hi) => (
                          <td key={h.label} className={`${tdCls} text-right`}>
                            {r.get(hi)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
                  Events on price{result.events.length > 400 ? " (latest 400 marked)" : ""}
                </span>
                <Toggle checked={log} onChange={setLog} label="Log scale" />
              </div>
              <MultiSeriesChart series={series} markers={markers} rightLog={log} height={380} />
            </div>

            <Panel title={`Events (${result.events.length})`}>
              {result.events.length === 0 ? (
                <p className="text-sm text-muted">The condition never switched on in this window.</p>
              ) : (
                <div className="-m-4 max-h-[28rem] overflow-auto">
                  <table className="w-full min-w-[38rem] text-sm">
                    <thead className="sticky top-0 bg-surface">
                      <tr className="border-b border-line/70">
                        <th className={thCls}>Date</th>
                        <th className={`${thCls} text-right`}>Close</th>
                        {HORIZONS.map((h) => (
                          <th key={h.label} className={`${thCls} text-right`}>
                            {h.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...result.events].reverse().map((e) => (
                        <tr key={e.date} className="border-b border-line/40 last:border-0">
                          <td className={`${tdCls} text-muted`}>{e.date}</td>
                          <td className={`${tdCls} text-right`}>{money(e.close, quote)}</td>
                          {e.returns.map((r, hi) => (
                            <td key={hi} className={`${tdCls} text-right ${cellTone(r)}`}>
                              {pct(r)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </>
        )}
      </div>
    </div>
  );
}
