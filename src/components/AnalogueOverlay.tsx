"use client";

import { useMemo, useState } from "react";
import DaysAxisChart, { type DaySeries } from "./DaysAxisChart";
import {
  anchorLabel,
  anchorPath,
  addDays,
  type AnalogueAnchor,
  type AnaloguePreset,
} from "@/lib/analogueAnchors";

const PALETTE = ["#8ba7c9", "#82b57a", "#b391bf", "#de6b5a", "#7fb5a8", "#c07a4a", "#a8a862", "#cf8fa8"];
const CURRENT_COLOR = "#e6a144";

function NumInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">{label}</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => {
          const n = Math.round(Number(e.target.value));
          if (Number.isFinite(n) && n >= 0) onChange(Math.min(n, 3000));
        }}
        className="w-20 rounded-md border border-line bg-ink px-2 py-1 font-mono text-xs text-fg"
      />
    </label>
  );
}

/**
 * Price paths around any set of anchor dates on one days axis: pick a preset
 * (fake-outs, cycle peaks, midterm elections …) or add dates of your own. The
 * chart below handles the normalisation day, the average of finished
 * episodes and the per-line stats.
 */
export default function AnalogueOverlay({
  start,
  closes,
  presets,
}: {
  /** Date of `closes[0]`; one entry per calendar day, null where there is no close. */
  start: string;
  closes: (number | null)[];
  presets: AnaloguePreset[];
}) {
  const lastDate = addDays(start, closes.length - 1);
  const [presetId, setPresetId] = useState(presets[0]?.id ?? "custom");
  const preset = presets.find((p) => p.id === presetId);
  const [anchors, setAnchors] = useState<AnalogueAnchor[]>(preset?.anchors ?? []);
  const [pre, setPre] = useState(preset?.pre ?? 30);
  const [post, setPost] = useState(preset?.post ?? 180);
  const [draft, setDraft] = useState("");
  const [version, setVersion] = useState(0);

  const choose = (p: AnaloguePreset) => {
    setPresetId(p.id);
    setAnchors(p.anchors);
    setPre(p.pre);
    setPost(p.post);
    setVersion((v) => v + 1);
  };

  const add = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft) || draft < start || draft > lastDate) return;
    if (anchors.some((a) => a.date === draft)) return;
    setAnchors((as) => [...as, { label: draft, date: draft }].sort((a, b) => a.date.localeCompare(b.date)));
    setPresetId("custom");
    setDraft("");
  };

  const remove = (date: string) => {
    setAnchors((as) => as.filter((a) => a.date !== date));
    setPresetId("custom");
  };

  const { series, exclude } = useMemo(() => {
    const out: DaySeries[] = [];
    const ex: string[] = [];
    const seen = new Set<string>();
    let k = 0;
    for (const a of anchors) {
      const path = anchorPath(start, closes, a.date, pre, post);
      if (!path || path.points.length === 0) continue;
      let label = a.label === a.date ? anchorLabel(a.date) : a.label;
      if (seen.has(label)) label = a.date;
      seen.add(label);
      if (path.truncated) ex.push(label);
      out.push({
        label,
        color: path.truncated ? CURRENT_COLOR : PALETTE[k++ % PALETTE.length],
        lineWidth: path.truncated ? 3 : 2,
        points: path.points,
      });
    }
    return { series: out, exclude: ex };
  }, [anchors, start, closes, pre, post]);

  const analysis = useMemo(
    () => ({ kind: "multiple" as const, exclude, averageLabel: "avg of finished episodes" }),
    [exclude],
  );
  const thresholds = useMemo(() => [{ value: 1, color: "rgba(162,147,130,0.5)", label: "1×" }], []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">anchors</span>
          <div className="flex flex-wrap gap-0.5 rounded-md bg-ink p-0.5">
            {presets.map((p) => (
              <button
                key={p.id}
                title={p.note}
                onClick={() => choose(p)}
                className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                  presetId === p.id ? "bg-fg text-ink" : "text-muted hover:bg-raise hover:text-fg"
                }`}
              >
                {p.label}
              </button>
            ))}
            <span
              className={`rounded px-2.5 py-1 font-mono text-xs ${presetId === "custom" ? "bg-fg text-ink" : "text-faint"}`}
            >
              custom
            </span>
          </div>
        </div>
        <NumInput label="days before" value={pre} onChange={setPre} />
        <NumInput label="days after" value={post} onChange={setPost} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {anchors.map((a) => (
          <span
            key={a.date}
            className="flex items-center gap-1 rounded-full border border-line px-2.5 py-1 font-mono text-xs text-muted"
          >
            {a.date}
            <button
              onClick={() => remove(a.date)}
              aria-label={`Remove ${a.date}`}
              className="text-faint hover:text-fg"
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="date"
          value={draft}
          min={start}
          max={lastDate}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
          aria-label="Anchor date"
          className="rounded-md border border-line bg-ink px-2 py-1 font-mono text-xs text-fg"
        />
        <button
          onClick={add}
          className="rounded-md border border-line px-2.5 py-1 font-mono text-xs text-muted hover:border-faint/60 hover:text-fg"
        >
          add anchor
        </button>
      </div>
      {preset && presetId !== "custom" && <p className="text-xs text-muted">{preset.note}</p>}
      {series.length === 0 ? (
        <p className="text-sm text-muted">Add an anchor date to draw its path.</p>
      ) : (
        <DaysAxisChart
          key={version}
          series={series}
          log
          thresholds={thresholds}
          analysis={analysis}
        />
      )}
    </div>
  );
}
