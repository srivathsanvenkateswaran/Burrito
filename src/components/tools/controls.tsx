"use client";

/** Form controls, panels and formatting shared by the /tools pages. */
import { useState } from "react";
import { groupAssets, type AssetClass } from "@/lib/assets";

export interface ToolAsset {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  class: AssetClass;
  quote: string;
}

export const inputCls =
  "w-full min-w-0 rounded-md border border-line bg-transparent px-2.5 py-1.5 font-mono text-sm text-fg outline-none transition-colors focus:border-faint/70";

const labelCls = "font-mono text-[10px] uppercase tracking-[0.15em] text-faint";

export function Panel({
  title,
  children,
  className = "",
  actions,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-xl border border-line bg-surface/50 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)] ${className}`}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line/70 px-4 py-2.5">
          {title && <h2 className={labelCls}>{title}</h2>}
          {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className={`mb-1 block ${labelCls}`}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] leading-snug text-faint">{hint}</span>}
    </label>
  );
}

/**
 * Number input that lets the field be empty or half-typed while editing;
 * `onChange` only fires with finite numbers. Re-syncs when `value` changes
 * from outside.
 */
export function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
  ariaLabel,
  className = inputCls,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number | "any";
  ariaLabel?: string;
  className?: string;
}) {
  const [text, setText] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    if (Number(text) !== value) setText(String(value));
  }
  return (
    <input
      type="number"
      inputMode="decimal"
      value={text}
      min={min}
      max={max}
      step={step ?? "any"}
      aria-label={ariaLabel}
      onChange={(e) => {
        setText(e.target.value);
        const v = e.target.valueAsNumber;
        if (Number.isFinite(v)) onChange(v);
      }}
      className={className}
    />
  );
}

export function DateInput({
  value,
  onChange,
  min,
  max,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  min?: string;
  max?: string;
  ariaLabel?: string;
}) {
  return (
    <input
      type="date"
      value={value}
      min={min}
      max={max}
      aria-label={ariaLabel}
      onChange={(e) => e.target.value && onChange(e.target.value)}
      className={inputCls}
    />
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="flex flex-wrap gap-0.5 rounded-md border border-line p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded px-2 py-1 text-xs transition-colors ${
            o.value === value ? "bg-raise text-fg" : "text-muted hover:text-fg"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function AssetSelect({
  assets,
  value,
  onChange,
  exclude = [],
  placeholder,
  ariaLabel,
}: {
  assets: ToolAsset[];
  value: string;
  onChange: (id: string) => void;
  exclude?: string[];
  placeholder?: string;
  ariaLabel?: string;
}) {
  const groups = groupAssets(assets.filter((a) => !exclude.includes(a.id)));
  return (
    <select
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => e.target.value && onChange(e.target.value)}
      className={`${inputCls} bg-surface`}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {groups.map((g) => (
        <optgroup key={g.sector} label={g.sector}>
          {g.items.map((a) => (
            <option key={a.id} value={a.id}>
              {a.symbol} · {a.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 accent-[var(--accent)]"
      />
      {label}
    </label>
  );
}

export function SmallButton({
  children,
  onClick,
  ariaLabel,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className="rounded-md border border-line px-2 py-1 font-mono text-xs text-muted transition-colors hover:border-faint/60 hover:text-fg disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function Loading({ height = 320 }: { height?: number }) {
  return (
    <div
      aria-busy="true"
      className="animate-pulse rounded-xl border border-line bg-surface/50"
      style={{ height }}
    />
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-line bg-surface/50 px-4 py-3 text-sm text-muted">{children}</p>;
}

/** Headline number tile; matches the dashboard's Stat. */
export function Tile({
  label,
  value,
  sub,
  tone = "text-fg",
  swatch,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  tone?: string;
  swatch?: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-surface/50 px-4 py-3">
      <div className={`flex items-center gap-1.5 ${labelCls}`}>
        {swatch && <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: swatch }} />}
        {label}
      </div>
      <div className={`mt-1 truncate font-mono text-lg ${tone}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-faint">{sub}</div>}
    </div>
  );
}

export const thCls = "px-3 py-2 text-left font-mono text-[10px] font-normal uppercase tracking-[0.12em] text-faint";
export const tdCls = "px-3 py-1.5 font-mono text-xs";

// --- formatting ------------------------------------------------------------

function prefix(quote: string): string {
  return quote === "KRW" ? "₩" : "$";
}

export function money(v: number | null | undefined, quote = "USD"): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  const sign = v < 0 ? "−" : "";
  const a = Math.abs(v);
  const digits = a >= 1000 ? 0 : a >= 1 ? 2 : 4;
  return `${sign}${prefix(quote)}${a.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function pct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  const x = v * 100;
  return `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(digits)}%`;
}

/** Unsigned percentage (weights, shares). */
export function share(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return `${(v * 100).toFixed(digits)}%`;
}

export function units(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  if (v >= 1000) return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (v >= 1) return v.toFixed(4);
  return v.toPrecision(4);
}

export function ratio(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return v.toFixed(digits);
}

export function tone(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v) || v === 0) return "text-fg";
  return v > 0 ? "text-gain" : "text-loss";
}

/** YYYY-MM-DD `years` before `date` (UTC), clamped to `min`. */
export function yearsBefore(date: string, years: number, min: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - years);
  const out = d.toISOString().slice(0, 10);
  return out < min ? min : out;
}
