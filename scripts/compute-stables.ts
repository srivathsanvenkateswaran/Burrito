/**
 * Stablecoin supply metrics: raw/stables/<id> → metrics/<id>/supply
 * (stable_supply). Rows carry the circulating supply, its 30- and
 * 90-calendar-day % change and the running all-time-high supply.
 */
import { ASSETS } from "./lib/assets";
import { loadDataset, saveDataset } from "./lib/io";
import { dayNumber, roundSig } from "./lib/metrics";

interface RawSupply {
  updatedAt: string;
  rows: { date: string; supply: number }[];
}

export interface SupplyRow {
  date: string;
  supply: number;
  chg30d: number | null;
  chg90d: number | null;
  ath: number;
}

export function supplyMetrics(rows: { date: string; supply: number }[]): SupplyRow[] {
  const sorted = [...rows]
    .filter((r) => Number.isFinite(r.supply) && r.supply > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const dayNums = sorted.map((r) => dayNumber(r.date));
  // supply at the latest row dated at or before `day`, or null before the series starts
  const at = (day: number, hint: number): number | null => {
    let i = Math.min(hint, sorted.length - 1);
    while (i >= 0 && dayNums[i] > day) i--;
    return i < 0 ? null : sorted[i].supply;
  };
  let ath = 0;
  return sorted.map((r, i) => {
    ath = Math.max(ath, r.supply);
    const s30 = at(dayNums[i] - 30, i);
    const s90 = at(dayNums[i] - 90, i);
    return {
      date: r.date,
      supply: roundSig(r.supply)!,
      chg30d: s30 === null ? null : roundSig(Number(((r.supply / s30 - 1) * 100).toFixed(2))),
      chg90d: s90 === null ? null : roundSig(Number(((r.supply / s90 - 1) * 100).toFixed(2))),
      ath: roundSig(ath)!,
    };
  });
}

async function main() {
  const targets = ASSETS.filter((a) => a.suite === "supply");
  let written = 0;
  for (const def of targets) {
    const raw = await loadDataset<RawSupply>(`raw/stables/${def.id}`);
    if (!raw) {
      console.warn(`[${def.id}] no raw supply at raw/stables/${def.id}; skipped`);
      continue;
    }
    const rows = supplyMetrics(raw.rows ?? []);
    if (rows.length === 0) {
      console.warn(`[${def.id}] raw supply has no usable rows; skipped`);
      continue;
    }
    await saveDataset(`metrics/${def.id}/supply`, { updatedThrough: rows[rows.length - 1].date, rows });
    const last = rows[rows.length - 1];
    console.log(
      `[${def.id}] ${rows.length} rows through ${last.date}: supply=${last.supply} chg30d=${last.chg30d}% chg90d=${last.chg90d}% ath=${last.ath}`,
    );
    written++;
  }
  console.log(`${written}/${targets.length} supply series written`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
