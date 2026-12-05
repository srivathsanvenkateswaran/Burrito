"use client";

/**
 * Risk/return scatter for the efficient frontier: x = annualized
 * volatility, y = annualized return. Plain SVG (lightweight-charts has a
 * time x-axis only); colors come from the theme's CSS variables.
 */
import { riskColor } from "@/lib/colors";

export interface ScatterPoint {
  vol: number;
  ret: number;
  sharpe: number;
}

export interface Highlight {
  label: string;
  vol: number;
  ret: number;
  color: string;
  /** Larger ring marker for optimized portfolios; small labelled dot for single assets. */
  kind: "portfolio" | "asset";
}

function niceStep(span: number, target: number): number {
  const raw = span / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  return (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
}

function ticks(min: number, max: number, target = 5): number[] {
  const step = niceStep(max - min || 1, target);
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-12; v += step) out.push(Math.round(v / step) * step);
  return out;
}

const W = 640;
const H = 380;
const PAD = { l: 52, r: 16, t: 14, b: 38 };

export default function FrontierScatter({
  cloud,
  front,
  highlights,
}: {
  cloud: ScatterPoint[];
  front: number[];
  highlights: Highlight[];
}) {
  const all = [...cloud, ...highlights];
  const xMax = Math.max(...all.map((p) => p.vol)) * 1.06;
  const yMinRaw = Math.min(0, ...all.map((p) => p.ret));
  const yMaxRaw = Math.max(...all.map((p) => p.ret));
  const yPad = (yMaxRaw - yMinRaw) * 0.06 || 0.1;
  const yMin = yMinRaw < 0 ? yMinRaw - yPad : 0;
  const yMax = yMaxRaw + yPad;
  const x = (v: number) => PAD.l + (v / xMax) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - yMin) / (yMax - yMin)) * (H - PAD.t - PAD.b);

  const sharpes = cloud.map((p) => p.sharpe).filter(Number.isFinite);
  const sMin = Math.min(...sharpes);
  const sMax = Math.max(...sharpes);
  const sNorm = (s: number) => (Number.isFinite(s) && sMax > sMin ? (s - sMin) / (sMax - sMin) : 0.5);

  const frontPath = front.map((i, k) => `${k ? "L" : "M"}${x(cloud[i].vol).toFixed(1)},${y(cloud[i].ret).toFixed(1)}`).join("");
  const pctLabel = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Efficient frontier: annualized volatility vs return">
      {ticks(yMin, yMax).map((t) => (
        <g key={`y${t}`}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={t === 0 ? 1.2 : 0.6} />
          <text x={PAD.l - 6} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill="var(--faint)" fontFamily="var(--font-mono)">
            {pctLabel(t)}
          </text>
        </g>
      ))}
      {ticks(0, xMax).map((t) => (
        <text key={`x${t}`} x={x(t)} y={H - PAD.b + 15} textAnchor="middle" fontSize="10" fill="var(--faint)" fontFamily="var(--font-mono)">
          {pctLabel(t)}
        </text>
      ))}
      <text x={(PAD.l + W - PAD.r) / 2} y={H - 4} textAnchor="middle" fontSize="10" fill="var(--muted)">
        annualized volatility
      </text>
      <text x={12} y={(PAD.t + H - PAD.b) / 2} textAnchor="middle" fontSize="10" fill="var(--muted)" transform={`rotate(-90 12 ${(PAD.t + H - PAD.b) / 2})`}>
        annualized return
      </text>

      <g>
        {cloud.map((p, i) => (
          <circle key={i} cx={x(p.vol)} cy={y(p.ret)} r={1.8} fill={riskColor(1 - sNorm(p.sharpe))} opacity={0.45} />
        ))}
      </g>
      <path d={frontPath} fill="none" stroke="var(--fg)" strokeWidth={1.4} opacity={0.7} />

      {highlights.map((h) =>
        h.kind === "asset" ? (
          <g key={h.label}>
            <circle cx={x(h.vol)} cy={y(h.ret)} r={3} fill="var(--muted)" />
            <text x={x(h.vol) + 6} y={y(h.ret) + 13} fontSize="10" fill="var(--muted)" fontFamily="var(--font-mono)">
              {h.label}
            </text>
          </g>
        ) : (
          <g key={h.label}>
            <circle cx={x(h.vol)} cy={y(h.ret)} r={6.5} fill="none" stroke={h.color} strokeWidth={2.2} />
            <circle cx={x(h.vol)} cy={y(h.ret)} r={2} fill={h.color} />
            <title>{h.label}</title>
          </g>
        ),
      )}
    </svg>
  );
}
