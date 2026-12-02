/**
 * The `events` table: every named date the event studies and chart markers
 * use, flattened for SQL (`SELECT * FROM events WHERE kind = 'first-hike'`).
 * Rebuilt from scripts/lib/eventDates.ts plus the FRED Fed-target series on
 * import and by compute-events.
 */
import { tx } from "./db";
import { loadDataset } from "./datasets";
import { ASSETS } from "../../../scripts/lib/assets";
import {
  BTC_FAKE_OUTS,
  FOMC_DECISIONS,
  INAUGURATIONS,
  IPOS,
  SHUTDOWNS,
  elections,
  fedTargetChanges,
  firstCuts,
  firstHikes,
  mergeFedTarget,
  septemberMidtermHikes,
  thanksgivings,
  type DatedEvent,
  type RateRow,
} from "../../../scripts/lib/eventDates";

interface EventRow {
  kind: string;
  date: string;
  label: string | null;
  meta: Record<string, unknown> | null;
}

function dated(kind: string, list: DatedEvent[]): EventRow[] {
  return list.map((e) => ({
    kind,
    date: e.date,
    label: e.label,
    meta: e.tags || e.tentative ? { tags: e.tags ?? [], tentative: !!e.tentative } : null,
  }));
}

export async function seedEvents(): Promise<number> {
  const rows: EventRow[] = [
    ...FOMC_DECISIONS.map((d) => ({ kind: "fomc", date: d, label: "FOMC decision", meta: null })),
    ...dated("inauguration", INAUGURATIONS),
    ...dated("shutdown", SHUTDOWNS),
    ...dated("ipo", IPOS),
    ...dated("btc-fake-out", BTC_FAKE_OUTS),
    ...dated("election", elections(1928, 2028)),
    ...dated("thanksgiving", thanksgivings(1928, 2028)),
  ];
  for (const h of ASSETS.find((a) => a.id === "btc")?.halvings ?? []) {
    rows.push({ kind: "halving", date: h, label: "Bitcoin halving", meta: null });
  }
  const tar = await loadDataset<{ rows: RateRow[] }>("raw/fred/fed-target");
  const taru = await loadDataset<{ rows: RateRow[] }>("raw/fred/fed-target-upper");
  if (tar && taru) {
    const changes = fedTargetChanges(mergeFedTarget(tar.rows, taru.rows));
    for (const c of changes) {
      rows.push({ kind: c.change > 0 ? "rate-hike" : "rate-cut", date: c.date, label: `${c.from} → ${c.to}`, meta: { ...c } });
    }
    for (const c of firstHikes(changes)) rows.push({ kind: "first-hike", date: c.date, label: `${c.from} → ${c.to}`, meta: { ...c } });
    for (const c of firstCuts(changes)) rows.push({ kind: "first-cut", date: c.date, label: `${c.from} → ${c.to}`, meta: { ...c } });
    for (const c of septemberMidtermHikes(changes)) {
      rows.push({ kind: "september-midterm-hike", date: c.date, label: `${c.from} → ${c.to}`, meta: { ...c } });
    }
  }
  await tx(async (c) => {
    await c.run("DELETE FROM events");
    await c.append(
      "events",
      rows.map((r) => [r.kind, r.date, r.label, r.meta ? JSON.stringify(r.meta) : null]),
    );
  });
  return rows.length;
}
