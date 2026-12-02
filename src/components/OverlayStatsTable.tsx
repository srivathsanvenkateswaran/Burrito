import type { PathStats } from "@/lib/overlayStats";

export interface OverlayStatsRow {
  label: string;
  color: string;
  stats: PathStats | null;
  /** Why a line has no stats (e.g. it does not reach the normalisation day). */
  note?: string;
}

function pct(v: number): string {
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
}

/** Per-line low / high / deepest drawdown / last value for a days-axis overlay. */
export default function OverlayStatsTable({
  rows,
  normDay,
}: {
  rows: OverlayStatsRow[];
  normDay: number;
}) {
  if (rows.length === 0) return null;
  const vs = `vs day ${normDay}`;
  return (
    <div className="overflow-x-auto">
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="text-faint">
            <th className="px-2 py-1 text-left font-medium">line</th>
            <th className="px-2 py-1 text-right font-medium" title={`Lowest value in the window, ${vs}`}>
              low {vs}
            </th>
            <th className="px-2 py-1 text-right font-medium">day of low</th>
            <th className="px-2 py-1 text-right font-medium" title="Deepest peak-to-trough fall inside the window">
              max drawdown
            </th>
            <th className="px-2 py-1 text-right font-medium" title={`Highest value in the window, ${vs}`}>
              high {vs}
            </th>
            <th className="px-2 py-1 text-right font-medium">day of high</th>
            <th className="px-2 py-1 text-right font-medium" title={`Last value in the window, ${vs}`}>
              last
            </th>
            <th className="px-2 py-1 text-right font-medium">last day</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line/60">
              <td className="px-2 py-1 text-left text-fg">
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
                {r.label}
              </td>
              {r.stats ? (
                <>
                  <td className="px-2 py-1 text-right tabular-nums">{pct(r.stats.lowPct)}</td>
                  <td className="px-2 py-1 text-right tabular-nums text-muted">{r.stats.lowDay}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{pct(r.stats.maxDdPct)}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{pct(r.stats.highPct)}</td>
                  <td className="px-2 py-1 text-right tabular-nums text-muted">{r.stats.highDay}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{pct(r.stats.lastPct)}</td>
                  <td className="px-2 py-1 text-right tabular-nums text-muted">{r.stats.lastDay}</td>
                </>
              ) : (
                <td colSpan={7} className="px-2 py-1 text-right text-faint">
                  {r.note ?? "no data in window"}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
