import { Stat } from "./StatTile";

/** Text colour for a cell or tile value. */
export type Tone = "gain" | "loss" | "accent" | "muted" | "fg";

const TONE: Record<Tone, string> = {
  gain: "text-gain",
  loss: "text-loss",
  accent: "text-accent",
  muted: "text-muted",
  fg: "text-fg",
};

export interface StatTileDef {
  label: string;
  value: string;
  sub?: string;
  tone?: Tone;
}

/** A row of stat tiles, wrapping to two columns on narrow screens. */
export function StatTiles({ tiles }: { tiles: StatTileDef[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((t) => (
        <Stat key={t.label} label={t.label} value={t.value} sub={t.sub} tone={TONE[t.tone ?? "fg"]} />
      ))}
    </div>
  );
}

export interface StatTableColumn {
  label: string;
  /** Numeric columns align right. */
  align?: "left" | "right";
}

export interface StatTableRow {
  cells: string[];
  /** Optional colour per cell; null or missing keeps the default. */
  tones?: (Tone | null)[];
  /** Highlights the whole row (e.g. the current or in-progress entry). */
  highlight?: boolean;
}

/** A plain, horizontally scrollable table of preformatted cells. */
export default function StatTable({
  columns,
  rows,
  caption,
}: {
  columns: StatTableColumn[];
  rows: StatTableRow[];
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface/50 p-3 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]">
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="border-b border-line/70 text-left text-[10px] uppercase tracking-[0.15em] text-faint">
            {columns.map((c) => (
              <th
                key={c.label}
                className={`whitespace-nowrap px-3 py-2 font-medium ${c.align === "right" ? "text-right" : ""}`}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={`border-b border-line/40 last:border-0 ${r.highlight ? "bg-raise/60" : ""}`}>
              {r.cells.map((cell, j) => (
                <td
                  key={j}
                  className={`whitespace-nowrap px-3 py-2 ${columns[j]?.align === "right" ? "text-right" : ""} ${
                    TONE[r.tones?.[j] ?? (j === 0 ? "fg" : "muted")]
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {caption && <p className="px-3 pt-2 text-xs text-faint">{caption}</p>}
    </div>
  );
}
