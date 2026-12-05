"use client";

import { useMemo, useState } from "react";
import MultiSeriesChart, { type SeriesDef } from "@/components/MultiSeriesChart";
import { riskColor } from "@/lib/colors";
import { DEFAULT_BANDS, riskMultiplier, simulateDca, type Frequency, type RiskBand } from "@/lib/tools/dca";
import { upperIndex } from "@/lib/tools/series";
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
  units,
  yearsBefore,
} from "./controls";

export const STRATEGY_COLORS = {
  lump: "#8ba7c9",
  plain: "#e6a144",
  dynamic: "#82b57a",
  invested: "#a29382",
};

function bandLabel(b: RiskBand): string {
  return `${b.from.toFixed(2)}–${b.to.toFixed(2)}`;
}

function BandsEditor({
  bands,
  onChange,
  counts,
}: {
  bands: RiskBand[];
  onChange: (b: RiskBand[]) => void;
  counts: number[];
}) {
  const set = (i: number, patch: Partial<RiskBand>) =>
    onChange(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const cell = "w-full min-w-0 rounded border border-line bg-transparent px-1.5 py-1 font-mono text-xs text-fg outline-none focus:border-faint/70";
  return (
    <div>
      <div className="grid grid-cols-[1fr_1fr_1fr_2.25rem_1.25rem] items-center gap-1.5 pb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
        <span>risk ≥</span>
        <span>risk &lt;</span>
        <span>× amt</span>
        <span className="text-right">buys</span>
        <span />
      </div>
      <div className="space-y-1">
        {bands.map((b, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2.25rem_1.25rem] items-center gap-1.5">
            <NumberInput value={b.from} onChange={(v) => set(i, { from: v })} min={0} max={1} step={0.05} ariaLabel={`Band ${i + 1} from`} className={cell} />
            <NumberInput value={b.to} onChange={(v) => set(i, { to: v })} min={0} max={1} step={0.05} ariaLabel={`Band ${i + 1} to`} className={cell} />
            <NumberInput value={b.multiplier} onChange={(v) => set(i, { multiplier: Math.max(0, v) })} min={0} step={0.25} ariaLabel={`Band ${i + 1} multiplier`} className={cell} />
            <span className="text-right font-mono text-xs text-faint">{counts[i] ?? 0}</span>
            <button
              type="button"
              aria-label={`Remove band ${bandLabel(b)}`}
              onClick={() => onChange(bands.filter((_, j) => j !== i))}
              className="text-faint transition-colors hover:text-loss"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <SmallButton
          onClick={() => {
            const lastTo = bands.at(-1)?.to ?? 0;
            onChange([...bands, { from: Math.min(lastTo, 1), to: 1, multiplier: 1 }]);
          }}
        >
          + band
        </SmallButton>
        <SmallButton onClick={() => onChange(DEFAULT_BANDS)}>reset</SmallButton>
      </div>
    </div>
  );
}

export default function DcaTool({ assets }: { assets: ToolAsset[] }) {
  const [assetId, setAssetId] = useState("btc");
  const ids = useMemo(() => [assetId], [assetId]);
  const { data, error } = useToolSeries(ids);
  const s = data?.[assetId];
  const asset = assets.find((a) => a.id === assetId);
  const quote = asset?.quote ?? "USD";

  const [fromSel, setFrom] = useState<string | null>(null);
  const [toSel, setTo] = useState<string | null>(null);
  const [amount, setAmount] = useState(100);
  const [freq, setFreq] = useState<Frequency>("weekly");
  const [feePct, setFee] = useState(0);
  const [bands, setBands] = useState<RiskBand[]>(DEFAULT_BANDS);
  const [log, setLog] = useState(false);

  const first = s?.dates[0] ?? "";
  const last = s?.dates.at(-1) ?? "";
  const clampDate = (d: string) => (d < first ? first : d > last ? last : d);
  const from = s ? clampDate(fromSel ?? yearsBefore(last, 4, first)) : "";
  const to = s ? clampDate(toSel ?? last) : "";

  const result = useMemo(() => {
    if (!s || !(amount > 0) || from > to) return null;
    return simulateDca({ dates: s.dates, close: s.close, risk: s.risk, from, to, amount, freq, bands, feePct });
  }, [s, from, to, amount, freq, bands, feePct]);

  const bandCounts = useMemo(() => {
    if (!s || !result) return [];
    return bands.map(
      (b) =>
        result.schedule.filter((i) => {
          const r = s.risk[i];
          return r !== null && r >= b.from && (r < b.to || (b.to >= 1 && r <= b.to));
        }).length,
    );
  }, [s, result, bands]);

  const series = useMemo<SeriesDef[]>(() => {
    if (!result) return [];
    return [
      { label: "Dynamic DCA", color: STRATEGY_COLORS.dynamic, points: result.dynamic.curve },
      { label: "DCA", color: STRATEGY_COLORS.plain, points: result.plain.curve },
      { label: "Lump sum", color: STRATEGY_COLORS.lump, points: result.lump.curve },
      { label: "Invested (DCA)", color: STRATEGY_COLORS.invested, dashed: true, lineWidth: 1, points: result.plain.investedCurve },
      { label: "Invested (dynamic)", color: STRATEGY_COLORS.dynamic, dashed: true, lineWidth: 1, points: result.dynamic.investedCurve },
    ];
  }, [result]);

  const latestRisk = s ? s.risk.at(-1) ?? null : null;

  const rows: { label: string; get: (k: "lump" | "plain" | "dynamic") => React.ReactNode }[] = result
    ? [
        { label: "Invested", get: (k) => money(result[k].invested, quote) },
        { label: "Final value", get: (k) => money(result[k].value, quote) },
        { label: "ROI", get: (k) => <span className={tone(result[k].roi)}>{pct(result[k].roi)}</span> },
        { label: "Profit", get: (k) => <span className={tone(result[k].value - result[k].invested)}>{money(result[k].value - result[k].invested, quote)}</span> },
        { label: "Units", get: (k) => units(result[k].units) },
        { label: "Avg cost", get: (k) => money(result[k].avgCost, quote) },
        { label: "Max drawdown", get: (k) => <span className="text-loss">{pct(result[k].maxDrawdown)}</span> },
        { label: "Buys", get: (k) => String(result[k].buys) },
      ]
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title="Setup">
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
              <Field label={`Amount (${quote})`} hint="per scheduled buy (×1)">
                <NumberInput value={amount} onChange={setAmount} min={0} step={10} ariaLabel="Amount per buy" />
              </Field>
              <Field label="Fee %" hint="per purchase">
                <NumberInput value={feePct} onChange={(v) => setFee(Math.min(Math.max(v, 0), 50))} min={0} max={50} step={0.05} ariaLabel="Fee percent" />
              </Field>
            </div>
            <Field label="Frequency">
              <Segmented
                value={freq}
                onChange={setFreq}
                ariaLabel="Frequency"
                options={[
                  { value: "daily", label: "Daily" },
                  { value: "weekly", label: "Weekly" },
                  { value: "monthly", label: "Monthly" },
                ]}
              />
            </Field>
          </div>
        </Panel>
        <Panel title="Dynamic DCA bands">
          <p className="mb-3 text-xs leading-relaxed text-muted">
            Each scheduled buy is the amount × the multiplier of the band its risk falls in. 0 skips the buy.
          </p>
          <BandsEditor bands={bands} onChange={setBands} counts={bandCounts} />
          {latestRisk !== null && (
            <p className="mt-3 text-xs text-faint">
              Latest risk{" "}
              <span className="font-mono" style={{ color: riskColor(latestRisk) }}>
                {latestRisk.toFixed(2)}
              </span>{" "}
              → buys ×{riskMultiplier(latestRisk, bands)}
            </p>
          )}
        </Panel>
      </div>

      <div className="min-w-0 space-y-4">
        {error ? (
          <Notice>Couldn&apos;t load this asset&apos;s data ({error}). Reload the page to try again.</Notice>
        ) : !s ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Loading height={78} />
              <Loading height={78} />
              <Loading height={78} />
            </div>
            <Loading height={420} />
          </>
        ) : !result ? (
          <Notice>No scheduled buys fall in this window. Widen the dates or raise the amount.</Notice>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["lump", "Lump sum"],
                  ["plain", "DCA"],
                  ["dynamic", "Dynamic DCA"],
                ] as const
              ).map(([k, label]) => (
                <Tile
                  key={k}
                  label={label}
                  swatch={STRATEGY_COLORS[k]}
                  value={money(result[k].value, quote)}
                  sub={
                    <>
                      <span className={tone(result[k].roi)}>{pct(result[k].roi)}</span> on {money(result[k].invested, quote)}
                    </>
                  }
                />
              ))}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
                  Portfolio value · {asset?.symbol}
                </span>
                <Toggle checked={log} onChange={setLog} label="Log scale" />
              </div>
              <MultiSeriesChart series={series} rightLog={log} height={400} />
            </div>

            <Panel title="Comparison">
              <div className="-m-4 overflow-x-auto">
                <table className="w-full min-w-[28rem] text-sm">
                  <thead>
                    <tr className="border-b border-line/70">
                      <th className={thCls} />
                      <th className={`${thCls} text-right`}>Lump sum</th>
                      <th className={`${thCls} text-right`}>DCA</th>
                      <th className={`${thCls} text-right`}>Dynamic DCA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.label} className="border-b border-line/40 last:border-0">
                        <td className="px-3 py-1.5 text-xs text-muted">{r.label}</td>
                        <td className={`${tdCls} text-right`}>{r.get("lump")}</td>
                        <td className={`${tdCls} text-right`}>{r.get("plain")}</td>
                        <td className={`${tdCls} text-right`}>{r.get("dynamic")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <p className="text-xs text-faint">
              {result.schedule.length} scheduled buys from {s.dates[result.schedule[0]]}; valued at the{" "}
              {result.plain.curve.at(-1)!.date} close of {money(s.close[upperIndex(s.dates, to)], quote)}.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
