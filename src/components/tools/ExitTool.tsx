"use client";

import { useMemo, useState } from "react";
import MultiSeriesChart, { type ChartMarker, type SeriesDef } from "@/components/MultiSeriesChart";
import { riskColor } from "@/lib/colors";
import { buildLadder, simulateExit, type LadderStep } from "@/lib/tools/exit";
import { lowerIndex } from "@/lib/tools/series";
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
  SmallButton,
  Segmented,
  tdCls,
  thCls,
  Tile,
  Toggle,
  tone,
  type ToolAsset,
  units as fmtUnits,
  yearsBefore,
} from "./controls";

const COLORS = { strategy: "#82b57a", hold: "#8ba7c9" };

function LadderEditor({ ladder, onChange }: { ladder: LadderStep[]; onChange: (l: LadderStep[]) => void }) {
  const [start, setStart] = useState(0.6);
  const [step, setStep] = useState(0.1);
  const [each, setEach] = useState(10);
  const set = (i: number, patch: Partial<LadderStep>) =>
    onChange(ladder.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const cell = "w-full min-w-0 rounded border border-line bg-transparent px-1.5 py-1 font-mono text-xs text-fg outline-none focus:border-faint/70";
  const total = ladder.reduce((a, s) => a + s.sellPct, 0);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        <Field label="From risk">
          <NumberInput value={start} onChange={setStart} min={0} max={1} step={0.05} className={cell} ariaLabel="Ladder start risk" />
        </Field>
        <Field label="Step">
          <NumberInput value={step} onChange={setStep} min={0.01} max={1} step={0.05} className={cell} ariaLabel="Ladder step" />
        </Field>
        <Field label="Sell %">
          <NumberInput value={each} onChange={setEach} min={0} max={100} step={1} className={cell} ariaLabel="Sell percent per level" />
        </Field>
      </div>
      <SmallButton onClick={() => onChange(buildLadder(start, step, each, 0.95))}>generate ladder</SmallButton>

      <div>
        <div className="grid grid-cols-[1fr_1fr_1.25rem] gap-1.5 pb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
          <span>risk ≥</span>
          <span>sell %</span>
          <span />
        </div>
        <div className="space-y-1">
          {ladder.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1.25rem] items-center gap-1.5">
              <NumberInput value={s.risk} onChange={(v) => set(i, { risk: v })} min={0} max={1} step={0.05} className={cell} ariaLabel={`Level ${i + 1} risk`} />
              <NumberInput value={s.sellPct} onChange={(v) => set(i, { sellPct: Math.max(0, Math.min(100, v)) })} min={0} max={100} step={1} className={cell} ariaLabel={`Level ${i + 1} sell percent`} />
              <button
                type="button"
                aria-label={`Remove level ${s.risk}`}
                onClick={() => onChange(ladder.filter((_, j) => j !== i))}
                className="text-faint transition-colors hover:text-loss"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <SmallButton
            onClick={() => {
              const lastRisk = ladder.at(-1)?.risk ?? 0.5;
              onChange([...ladder, { risk: Math.min(1, Math.round((lastRisk + 0.1) * 100) / 100), sellPct: 10 }]);
            }}
          >
            + level
          </SmallButton>
          <span className="text-xs text-faint">{ladder.length} levels · {total}% total</span>
        </div>
      </div>
    </div>
  );
}

export default function ExitTool({ assets }: { assets: ToolAsset[] }) {
  const [assetId, setAssetId] = useState("btc");
  const ids = useMemo(() => [assetId], [assetId]);
  const { data, error } = useToolSeries(ids);
  const s = data?.[assetId];
  const asset = assets.find((a) => a.id === assetId);
  const quote = asset?.quote ?? "USD";

  const [fromSel, setFrom] = useState<string | null>(null);
  const [toSel, setTo] = useState<string | null>(null);
  const [holding, setHolding] = useState(1);
  const [costSel, setCost] = useState<number | null>(null);
  const [ladder, setLadder] = useState<LadderStep[]>(() => buildLadder(0.6, 0.1, 10, 0.95));
  const [basis, setBasis] = useState<"initial" | "remaining">("initial");
  const [rearm, setRearm] = useState(false);
  const [rearmBelow, setRearmBelow] = useState(0.3);
  const [feePct, setFee] = useState(0);
  const [log, setLog] = useState(true);

  const first = s?.dates[0] ?? "";
  const last = s?.dates.at(-1) ?? "";
  const clampDate = (d: string) => (d < first ? first : d > last ? last : d);
  const from = s ? clampDate(fromSel ?? yearsBefore(last, 8, first)) : "";
  const to = s ? clampDate(toSel ?? last) : "";
  const startPrice = s ? s.close[Math.min(lowerIndex(s.dates, from), s.close.length - 1)] : 0;
  const avgCost = costSel ?? startPrice;

  const result = useMemo(() => {
    if (!s || from > to || !(holding > 0)) return null;
    return simulateExit({
      dates: s.dates,
      close: s.close,
      risk: s.risk,
      from,
      to,
      units: holding,
      avgCost,
      ladder,
      basis,
      rearmBelow: rearm ? rearmBelow : null,
      feePct,
    });
  }, [s, from, to, holding, avgCost, ladder, basis, rearm, rearmBelow, feePct]);

  const { series, markers } = useMemo(() => {
    if (!result) return { series: [] as SeriesDef[], markers: [] as ChartMarker[] };
    const series: SeriesDef[] = [
      { label: "Ladder (cash + units held)", color: COLORS.strategy, points: result.strategyCurve },
      { label: "Hold", color: COLORS.hold, points: result.holdCurve },
    ];
    // one marker per sale day
    const saleDates = [...new Set(result.sales.map((sale) => sale.date))];
    const markers: ChartMarker[] = saleDates.map((date) => ({
      date,
      position: "aboveBar",
      color: "#de6b5a",
      shape: "arrowDown",
    }));
    return { series, markers };
  }, [result]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title="Holding">
          <div className="space-y-3">
            <Field label="Asset">
              <AssetSelect assets={assets} value={assetId} onChange={setAssetId} ariaLabel="Asset" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Start">
                <DateInput value={from} onChange={setFrom} min={first} max={last} ariaLabel="Start date" />
              </Field>
              <Field label="End">
                <DateInput value={to} onChange={setTo} min={first} max={last} ariaLabel="End date" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Units">
                <NumberInput value={holding} onChange={setHolding} min={0} step={0.1} ariaLabel="Units held" />
              </Field>
              <Field label={`Avg cost (${quote})`} hint={costSel === null ? "start-date close" : undefined}>
                <NumberInput
                  value={Number(avgCost.toPrecision(6))}
                  onChange={(v) => setCost(v)}
                  min={0}
                  ariaLabel="Average cost"
                />
              </Field>
            </div>
            {costSel !== null && (
              <SmallButton onClick={() => setCost(null)}>use start-date close</SmallButton>
            )}
            <Field label="Fee %" hint="per sale">
              <NumberInput value={feePct} onChange={(v) => setFee(Math.min(Math.max(v, 0), 50))} min={0} max={50} step={0.05} ariaLabel="Fee percent" />
            </Field>
          </div>
        </Panel>
        <Panel title="Sell ladder">
          <div className="space-y-3">
            <LadderEditor ladder={ladder} onChange={setLadder} />
            <Field label="Size each sale as % of">
              <Segmented
                value={basis}
                onChange={setBasis}
                ariaLabel="Sale sizing"
                options={[
                  { value: "initial", label: "Starting units" },
                  { value: "remaining", label: "Units left" },
                ]}
              />
            </Field>
            <Toggle checked={rearm} onChange={setRearm} label="Re-arm levels when risk falls below" />
            {rearm && (
              <NumberInput value={rearmBelow} onChange={setRearmBelow} min={0} max={1} step={0.05} ariaLabel="Re-arm below risk" />
            )}
          </div>
        </Panel>
      </div>

      <div className="min-w-0 space-y-4">
        {error ? (
          <Notice>Couldn&apos;t load this asset&apos;s data ({error}). Reload the page to try again.</Notice>
        ) : !s ? (
          <>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Loading key={i} height={78} />
              ))}
            </div>
            <Loading height={420} />
          </>
        ) : !result ? (
          <Notice>Pick a window with data and a holding above zero.</Notice>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <Tile
                label="Ladder total"
                swatch={COLORS.strategy}
                value={money(result.total, quote)}
                sub={<span className={tone(result.total - result.holdValue)}>{pct(result.total / result.holdValue - 1)} vs hold</span>}
              />
              <Tile
                label="Hold"
                swatch={COLORS.hold}
                value={money(result.holdValue, quote)}
                sub={`${pct(result.holdValue / result.costBasis - 1)} on cost`}
              />
              <Tile
                label="Cash raised"
                value={money(result.proceeds, quote)}
                sub={`${fmtUnits(result.unitsSold)} sold · avg ${money(result.avgSellPrice, quote)}`}
              />
              <Tile
                label="Realized P&L"
                value={money(result.realizedPnl, quote)}
                tone={tone(result.realizedPnl)}
                sub={`${fmtUnits(result.unitsLeft)} units left (${money(result.leftValue, quote)})`}
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
                  Position value · {asset?.symbol}
                </span>
                <Toggle checked={log} onChange={setLog} label="Log scale" />
              </div>
              <MultiSeriesChart series={series} markers={markers} rightLog={log} height={400} />
            </div>

            <Panel title={`Sales (${result.sales.length})`}>
              {result.sales.length === 0 ? (
                <p className="text-sm text-muted">
                  Risk never reached the lowest level ({Math.min(...ladder.map((l) => l.risk)).toFixed(2)}) in this window,
                  so nothing was sold.
                </p>
              ) : (
                <div className="-m-4 max-h-96 overflow-auto">
                  <table className="w-full min-w-[32rem] text-sm">
                    <thead className="sticky top-0 bg-surface">
                      <tr className="border-b border-line/70">
                        <th className={thCls}>Date</th>
                        <th className={`${thCls} text-right`}>Level</th>
                        <th className={`${thCls} text-right`}>Risk</th>
                        <th className={`${thCls} text-right`}>Price</th>
                        <th className={`${thCls} text-right`}>Units</th>
                        <th className={`${thCls} text-right`}>Proceeds</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.sales.map((sale, i) => (
                        <tr key={i} className="border-b border-line/40 last:border-0">
                          <td className={`${tdCls} text-muted`}>{sale.date}</td>
                          <td className={`${tdCls} text-right`}>{sale.level.toFixed(2)}</td>
                          <td className={`${tdCls} text-right`} style={{ color: riskColor(sale.risk) }}>
                            {sale.risk.toFixed(2)}
                          </td>
                          <td className={`${tdCls} text-right`}>{money(sale.price, quote)}</td>
                          <td className={`${tdCls} text-right`}>{fmtUnits(sale.units)}</td>
                          <td className={`${tdCls} text-right`}>{money(sale.proceeds, quote)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <p className="text-xs text-faint">
              Cost basis {money(result.costBasis, quote)}; valued at the {result.holdCurve.at(-1)!.date} close of{" "}
              {money(result.endPrice, quote)}.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
