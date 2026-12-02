"use client";

/**
 * A 0–1 composite risk score whose inputs the reader can switch on and off.
 * The page ships each input already normalised to 0–1; the composite is the
 * per-date mean of whichever inputs are on, recomputed in the browser. Renders
 * price painted by the composite, then the composite with its active inputs.
 */
import { useMemo, useState } from "react";
import RiskColoredPrice from "./RiskColoredPrice";
import MultiSeriesChart, { type ChartMarker, type SeriesDef } from "./MultiSeriesChart";
import { averageInputs } from "@/lib/compositeRisk";
import { riskColor } from "@/lib/colors";

export interface CompositeRiskInput {
  key: string;
  label: string;
  color: string;
  defaultOn: boolean;
  /** 0–1, aligned with `dates`; null where the input has no score yet. */
  values: (number | null)[];
}

const NO_MARKERS: ChartMarker[] = [];
const NO_THRESHOLDS: { value: number; color: string; label: string }[] = [];

export default function CompositeRiskChart({
  dates,
  price,
  inputs,
  thresholds = NO_THRESHOLDS,
  priceLabel = "price",
}: {
  dates: string[];
  price: (number | null)[];
  inputs: CompositeRiskInput[];
  thresholds?: { value: number; color: string; label: string }[];
  priceLabel?: string;
}) {
  const [active, setActive] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(inputs.map((i) => [i.key, i.defaultOn])),
  );
  const on = useMemo(() => inputs.filter((i) => active[i.key]), [inputs, active]);
  const composite = useMemo(() => averageInputs(on.map((i) => i.values)), [on]);

  const pricePoints = useMemo(
    () =>
      dates.flatMap((date, i) => {
        const close = price[i];
        return close === null ? [] : [{ date, close, risk: composite[i] ?? null }];
      }),
    [dates, price, composite],
  );

  const series = useMemo<SeriesDef[]>(
    () => [
      {
        label: "composite",
        color: "#ede3d4",
        lineWidth: 2,
        points: dates.map((date, i) => ({ date, value: composite[i] ?? null })),
      },
      ...on.map((inp) => ({
        label: inp.label,
        // inputs sit behind the composite; hex colors get a translucent alpha
        color: /^#[0-9a-f]{6}$/i.test(inp.color) ? `${inp.color}99` : inp.color,
        lineWidth: 1,
        points: dates.map((date, i) => ({ date, value: inp.values[i] })),
      })),
    ],
    [dates, composite, on],
  );

  let lastIdx = composite.length - 1;
  while (lastIdx >= 0 && composite[lastIdx] === null) lastIdx--;
  const latest = lastIdx >= 0 ? composite[lastIdx] : null;

  return (
    <>
      <div
        data-chart-card
        className="rounded-xl border border-line bg-surface/50 px-4 py-3 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="font-mono text-xs text-muted">
            composite{" "}
            {latest === null ? (
              <span className="text-faint">n/a</span>
            ) : (
              <span className="font-semibold" style={{ color: riskColor(latest) }}>
                {latest.toFixed(3)}
              </span>
            )}
            {lastIdx >= 0 && <span className="text-faint"> on {dates[lastIdx]}</span>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {inputs.map((inp) => {
              const isOn = !!active[inp.key];
              const last = lastIdx >= 0 ? inp.values[lastIdx] : null;
              return (
                <button
                  key={inp.key}
                  aria-pressed={isOn}
                  onClick={() => setActive((a) => ({ ...a, [inp.key]: !a[inp.key] }))}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                    isOn ? "border-faint/60 text-fg" : "border-line text-faint hover:border-faint/60"
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: inp.color, opacity: isOn ? 1 : 0.35 }}
                  />
                  {inp.label}
                  {last !== null && last !== undefined && (
                    <span className="font-mono text-faint">{last.toFixed(2)}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {on.length === 0 && (
          <p className="mt-2 text-xs text-muted">Switch at least one input on to build the composite.</p>
        )}
      </div>
      <div className="mt-6">
        <RiskColoredPrice
          points={pricePoints}
          legendText={`${priceLabel} painted by the composite, low → high`}
        />
      </div>
      <div className="mt-6">
        <MultiSeriesChart series={series} markers={NO_MARKERS} thresholds={thresholds} height={360} />
      </div>
    </>
  );
}
