"use client";

import { useMemo, useState } from "react";
import MultiSeriesChart, { type SeriesDef } from "@/components/MultiSeriesChart";
import {
  alignCloses,
  asOf,
  backtestWeights,
  curveStats,
  efficientFrontier,
  observedPeriodsPerYear,
  ReturnsModel,
  simpleReturns,
  type CurveStats,
  type PortfolioStats,
  type Rebalance,
} from "@/lib/tools/portfolio";
import { dateFromDay, windowIndices } from "@/lib/tools/series";
import FrontierScatter, { type Highlight } from "./FrontierScatter";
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
  ratio,
  Segmented,
  share,
  tdCls,
  thCls,
  Tile,
  Toggle,
  tone,
  type ToolAsset,
  yearsBefore,
} from "./controls";

type Pick = "maxSharpe" | "maxSortino" | "minVol" | "equal" | "custom";

const PICKS: { value: Pick; label: string; short: string; color: string }[] = [
  { value: "maxSharpe", label: "Max Sharpe", short: "Sharpe", color: "#82b57a" },
  { value: "maxSortino", label: "Max Sortino", short: "Sortino", color: "#e6a144" },
  { value: "minVol", label: "Min vol", short: "Min vol", color: "#8ba7c9" },
  { value: "equal", label: "Equal", short: "Equal", color: "#a29382" },
  { value: "custom", label: "Custom", short: "Custom", color: "#c58fd0" },
];

const MAX_ASSETS = 8;
const SAMPLES = 3000;
const MIN_ROWS = 60;

export default function PortfolioTool({ assets }: { assets: ToolAsset[] }) {
  const [selected, setSelected] = useState<string[]>(["btc", "eth", "nvda", "spx"]);
  const [benchmark, setBenchmark] = useState("spx");
  const [fromSel, setFrom] = useState<string | null>(null);
  const [toSel, setTo] = useState<string | null>(null);
  const [rfPct, setRf] = useState(0);
  const [rebalance, setRebalance] = useState<Rebalance>("quarterly");
  const [pick, setPick] = useState<Pick>("maxSharpe");
  const [custom, setCustom] = useState<Record<string, number>>({});
  const [log, setLog] = useState(true);

  const ids = useMemo(() => [...new Set([...selected, benchmark])].sort(), [selected, benchmark]);
  const { data, error } = useToolSeries(ids);
  const ready = data && selected.every((id) => data[id]) && data[benchmark];

  // the window can't start before the youngest selected asset's history
  const first = ready ? selected.map((id) => data[id].dates[0]).reduce((a, b) => (a > b ? a : b)) : "";
  const last = ready ? selected.map((id) => data[id].dates.at(-1)!).reduce((a, b) => (a < b ? a : b)) : "";
  const clampDate = (d: string) => (d < first ? first : d > last ? last : d);
  const from = ready ? clampDate(fromSel ?? yearsBefore(last, 8, first)) : "";
  const to = ready ? clampDate(toSel ?? last) : "";

  const aligned = useMemo(() => {
    if (!ready || from >= to) return null;
    const parts = selected.map((id) => {
      const s = data[id];
      const w = windowIndices(s.dates, from, to);
      return w ? { days: s.days.slice(w[0], w[1] + 1), close: s.close.slice(w[0], w[1] + 1) } : { days: [], close: [] };
    });
    const a = alignCloses(parts);
    return a.days.length >= MIN_ROWS ? a : null;
  }, [ready, data, selected, from, to]);

  const model = useMemo(() => {
    if (!aligned) return null;
    return new ReturnsModel(aligned.closes.map(simpleReturns), observedPeriodsPerYear(aligned.days), rfPct / 100);
  }, [aligned, rfPct]);

  const frontier = useMemo(() => (model ? efficientFrontier(model, SAMPLES, 42) : null), [model]);

  const customWeights = useMemo(() => {
    const raw = selected.map((id) => Math.max(0, custom[id] ?? 100 / selected.length));
    const sum = raw.reduce((a, b) => a + b, 0);
    return raw.map((x) => (sum > 0 ? x / sum : 1 / selected.length));
  }, [selected, custom]);

  const portfolios = useMemo(() => {
    if (!frontier || !model) return null;
    const out: Record<Pick, { weights: number[]; stats: PortfolioStats }> = {
      maxSharpe: { weights: frontier.maxSharpe.weights, stats: frontier.maxSharpe },
      maxSortino: { weights: frontier.maxSortino.weights, stats: frontier.maxSortino },
      minVol: { weights: frontier.minVol.weights, stats: frontier.minVol },
      equal: { weights: frontier.equal.weights, stats: frontier.equal },
      custom: { weights: customWeights, stats: model.stats(customWeights) },
    };
    return out;
  }, [frontier, model, customWeights]);

  const backtest = useMemo(() => {
    if (!aligned || !portfolios || !data?.[benchmark]) return null;
    const w = portfolios[pick].weights;
    const { values, rebalances } = backtestWeights(aligned.days, aligned.closes, w, rebalance, 10_000);
    const b = data[benchmark];
    const bench = asOf(b.days, b.close, aligned.days);
    const b0 = bench[0];
    const benchValues = b0 === null ? null : bench.map((c) => (c === null ? NaN : (10_000 * c) / b0));
    const rf = rfPct / 100;
    return {
      values,
      rebalances,
      stats: curveStats(values, aligned.days, rf),
      benchValues,
      benchStats: benchValues ? curveStats(benchValues, aligned.days, rf) : null,
    };
  }, [aligned, portfolios, pick, rebalance, data, benchmark, rfPct]);

  const series = useMemo<SeriesDef[]>(() => {
    if (!aligned || !backtest) return [];
    const dates = aligned.days.map(dateFromDay);
    const color = PICKS.find((p) => p.value === pick)!.color;
    const out: SeriesDef[] = [
      { label: `${PICKS.find((p) => p.value === pick)!.label} portfolio`, color, points: dates.map((date, i) => ({ date, value: backtest.values[i] })) },
    ];
    if (backtest.benchValues) {
      const sym = assets.find((a) => a.id === benchmark)?.symbol ?? benchmark;
      out.push({ label: `${sym} buy & hold`, color: "#a29382", points: dates.map((date, i) => ({ date, value: backtest.benchValues![i] })) });
    }
    return out;
  }, [aligned, backtest, pick, assets, benchmark]);

  const highlights = useMemo<Highlight[]>(() => {
    if (!frontier || !portfolios || !model) return [];
    const singles: Highlight[] = selected.map((id, k) => {
      const st = model.stats(selected.map((_, j) => (j === k ? 1 : 0)));
      return { label: assets.find((a) => a.id === id)?.symbol ?? id, vol: st.vol, ret: st.ret, color: "", kind: "asset" };
    });
    const ps: Highlight[] = PICKS.filter((p) => p.value !== "equal" || pick === "equal").map((p) => ({
      label: p.label,
      vol: portfolios[p.value].stats.vol,
      ret: portfolios[p.value].stats.ret,
      color: p.color,
      kind: "portfolio",
    }));
    return [...singles, ...ps.filter((p) => p.label !== "Custom" || pick === "custom")];
  }, [frontier, portfolios, model, selected, assets, pick]);

  const symbolOf = (id: string) => assets.find((a) => a.id === id)?.symbol ?? id;
  const quoteNote = selected.some((id) => assets.find((a) => a.id === id)?.quote === "KRW");

  const statRows: { label: string; get: (s: CurveStats) => React.ReactNode }[] = [
    { label: "Final value", get: (s) => money(s.final) },
    { label: "Total return", get: (s) => <span className={tone(s.totalReturn)}>{pct(s.totalReturn)}</span> },
    { label: "CAGR", get: (s) => <span className={tone(s.cagr)}>{pct(s.cagr)}</span> },
    { label: "Volatility", get: (s) => share(s.vol) },
    { label: "Sharpe", get: (s) => ratio(s.sharpe) },
    { label: "Sortino", get: (s) => ratio(s.sortino) },
    { label: "Max drawdown", get: (s) => <span className="text-loss">{pct(s.maxDrawdown)}</span> },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title={`Assets (${selected.length}/${MAX_ASSETS})`}>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {selected.map((id) => (
                <span key={id} className="flex items-center gap-1 rounded-md border border-line bg-raise/60 py-0.5 pl-2 pr-1 font-mono text-xs text-fg">
                  {symbolOf(id)}
                  <button
                    type="button"
                    aria-label={`Remove ${symbolOf(id)}`}
                    disabled={selected.length <= 2}
                    onClick={() => setSelected(selected.filter((x) => x !== id))}
                    className="px-1 text-faint transition-colors hover:text-loss disabled:opacity-30"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            {selected.length < MAX_ASSETS && (
              <AssetSelect
                assets={assets}
                value=""
                exclude={selected}
                placeholder="+ add asset…"
                onChange={(id) => setSelected([...selected, id])}
                ariaLabel="Add asset"
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <Field label="From">
                <DateInput value={from} onChange={setFrom} min={first} max={last} ariaLabel="From date" />
              </Field>
              <Field label="To">
                <DateInput value={to} onChange={setTo} min={first} max={last} ariaLabel="To date" />
              </Field>
            </div>
            <Field label="Risk-free rate %" hint="annual, for Sharpe and Sortino">
              <NumberInput value={rfPct} onChange={setRf} min={0} max={20} step={0.25} ariaLabel="Risk-free rate" />
            </Field>
          </div>
        </Panel>
        <Panel title="Backtest">
          <div className="space-y-3">
            <Field label="Weights">
              <Segmented value={pick} onChange={setPick} ariaLabel="Backtest weights" options={PICKS.map((p) => ({ value: p.value, label: p.short }))} />
            </Field>
            <Field label="Rebalance">
              <Segmented
                value={rebalance}
                onChange={setRebalance}
                ariaLabel="Rebalance schedule"
                options={[
                  { value: "none", label: "Never" },
                  { value: "monthly", label: "Monthly" },
                  { value: "quarterly", label: "Quarterly" },
                  { value: "yearly", label: "Yearly" },
                ]}
              />
            </Field>
            <Field label="Benchmark">
              <AssetSelect assets={assets} value={benchmark} onChange={setBenchmark} ariaLabel="Benchmark" />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="min-w-0 space-y-4">
        {error ? (
          <Notice>Couldn&apos;t load the data ({error}). Reload the page to try again.</Notice>
        ) : !ready ? (
          <>
            <Loading height={380} />
            <Loading height={260} />
          </>
        ) : !aligned || !frontier || !portfolios || !model ? (
          <Notice>
            These assets share fewer than {MIN_ROWS} trading days in the window. Widen the dates or drop the newest
            listing.
          </Notice>
        ) : (
          <>
            <Panel title="Efficient frontier">
              <div className="-mx-2 -my-1">
                <FrontierScatter cloud={frontier.cloud} front={frontier.front} highlights={highlights} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                {PICKS.filter((p) => p.value !== "equal" && (p.value !== "custom" || pick === "custom")).map((p) => (
                  <span key={p.value} className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: p.color }} />
                    {p.label}
                  </span>
                ))}
                <span className="text-faint">
                  {frontier.cloud.length.toLocaleString("en-US")} random portfolios, greener = higher Sharpe ·{" "}
                  {aligned.days.length.toLocaleString("en-US")} common days, {Math.round(model.ppy)}/yr
                </span>
              </div>
            </Panel>

            <Panel title="Weights">
              <div className="-m-4 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-line/70">
                      <th className={thCls} />
                      {PICKS.map((p) => (
                        <th key={p.value} className={`${thCls} text-right`}>
                          <button
                            type="button"
                            onClick={() => setPick(p.value)}
                            className={`inline-flex items-center gap-1.5 uppercase ${pick === p.value ? "text-fg" : "hover:text-fg"}`}
                          >
                            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                            {p.label}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selected.map((id, k) => (
                      <tr key={id} className="border-b border-line/40">
                        <td className="px-3 py-1.5 font-mono text-xs text-fg">{symbolOf(id)}</td>
                        {PICKS.map((p) => (
                          <td key={p.value} className={`${tdCls} text-right ${pick === p.value ? "bg-raise/40" : ""}`}>
                            {p.value === "custom" ? (
                              <NumberInput
                                value={Math.round((custom[id] ?? 100 / selected.length) * 100) / 100}
                                onChange={(v) => setCustom({ ...custom, [id]: Math.max(0, v) })}
                                min={0}
                                step={5}
                                ariaLabel={`Custom weight ${symbolOf(id)}`}
                                className="w-16 rounded border border-line bg-transparent px-1.5 py-0.5 text-right font-mono text-xs text-fg outline-none focus:border-faint/70"
                              />
                            ) : (
                              <span className={portfolios[p.value].weights[k] < 0.0005 ? "text-faint" : ""}>
                                {share(portfolios[p.value].weights[k])}
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                    {(
                      [
                        ["Return", (s: PortfolioStats) => pct(s.ret)],
                        ["Volatility", (s: PortfolioStats) => share(s.vol)],
                        ["Sharpe", (s: PortfolioStats) => ratio(s.sharpe)],
                        ["Sortino", (s: PortfolioStats) => ratio(s.sortino)],
                      ] as const
                    ).map(([label, f], i) => (
                      <tr key={label} className={`border-b border-line/40 last:border-0 ${i === 0 ? "border-t border-t-line" : ""}`}>
                        <td className="px-3 py-1.5 text-xs text-muted">{label}</td>
                        {PICKS.map((p) => (
                          <td key={p.value} className={`${tdCls} text-right text-muted ${pick === p.value ? "bg-raise/40" : ""}`}>
                            {f(portfolios[p.value].stats)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-6 text-xs text-faint">
                Custom weights are normalized to 100%. Return and volatility are annualized from daily data in the
                window.
              </p>
            </Panel>

            {backtest && (
              <>
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  <Tile
                    label="Portfolio"
                    swatch={PICKS.find((p) => p.value === pick)!.color}
                    value={money(backtest.stats.final)}
                    sub={<span className={tone(backtest.stats.cagr)}>{pct(backtest.stats.cagr)} CAGR</span>}
                  />
                  <Tile
                    label={`${symbolOf(benchmark)} buy & hold`}
                    swatch="#a29382"
                    value={money(backtest.benchStats?.final)}
                    sub={backtest.benchStats ? `${pct(backtest.benchStats.cagr)} CAGR` : "no data at the start date"}
                  />
                  <Tile label="Max drawdown" value={pct(backtest.stats.maxDrawdown)} tone="text-loss" sub={`benchmark ${pct(backtest.benchStats?.maxDrawdown)}`} />
                  <Tile label="Rebalances" value={String(backtest.rebalances)} sub={rebalance === "none" ? "buy and hold" : `${rebalance}`} />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">Growth of $10,000</span>
                    <Toggle checked={log} onChange={setLog} label="Log scale" />
                  </div>
                  <MultiSeriesChart series={series} rightLog={log} height={360} />
                </div>

                <Panel title="Backtest statistics">
                  <div className="-m-4 overflow-x-auto">
                    <table className="w-full min-w-[22rem] text-sm">
                      <thead>
                        <tr className="border-b border-line/70">
                          <th className={thCls} />
                          <th className={`${thCls} text-right`}>{PICKS.find((p) => p.value === pick)!.label}</th>
                          <th className={`${thCls} text-right`}>{symbolOf(benchmark)}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {statRows.map((r) => (
                          <tr key={r.label} className="border-b border-line/40 last:border-0">
                            <td className="px-3 py-1.5 text-xs text-muted">{r.label}</td>
                            <td className={`${tdCls} text-right`}>{r.get(backtest.stats)}</td>
                            <td className={`${tdCls} text-right`}>{backtest.benchStats ? r.get(backtest.benchStats) : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </>
            )}
            <p className="text-xs text-faint">
              Weights are fitted on the same window they are backtested on, so the backtest is in-sample.
              {quoteNote ? " Samsung is priced in KRW; its returns are used without FX conversion." : ""}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
