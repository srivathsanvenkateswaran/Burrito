import type { DataTableProps } from "@/lib/chartSpec";

/** A plain table of precomputed cells: first column is the row label, the rest are values. */
export default function DataTable({ columns, rows, caption }: DataTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface/50 p-3 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]">
      <table className="w-full border-collapse font-mono text-xs">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={c}
                className={`whitespace-nowrap border-b border-line px-2 py-1.5 font-medium text-muted ${i === 0 ? "text-left" : "text-right"}`}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-line/50 last:border-0">
              {row.map((cell, i) => (
                <td
                  key={i}
                  className={`whitespace-nowrap px-2 py-1.5 ${i === 0 ? "text-left font-sans font-medium text-fg" : "text-right text-muted"}`}
                >
                  {cell ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {caption && <div className="px-1 pt-2 text-[11px] text-faint">{caption}</div>}
    </div>
  );
}
