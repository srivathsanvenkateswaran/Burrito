/**
 * Event markers for the `price` chart: FOMC decisions (coloured by outcome),
 * US election days and government shutdowns, snapped to the asset's own
 * trading days. Build-time only (reads FRED through ./data).
 */
import {
  bpLabel,
  elections,
  fedTargetChanges,
  FOMC_DECISIONS,
  mergeFedTarget,
  SHUTDOWNS,
} from "../../scripts/lib/eventDates";
import type { PriceEvent } from "../components/PriceChart";
import { loadFred } from "./data";
import { hasDataset, onDataChange } from "./store/sync";

function hasFred(id: string): boolean {
  return hasDataset(`raw/fred/${id}`);
}

/** decision date → change in percentage points, for every target change on record. */
function targetChangesByDate(): Map<string, number> {
  if (!hasFred("fed-target") || !hasFred("fed-target-upper")) return new Map();
  const rows = mergeFedTarget(loadFred("fed-target").rows, loadFred("fed-target-upper").rows);
  return new Map(fedTargetChanges(rows).map((c) => [c.date, c.change]));
}

let cache: { date: string; kind: PriceEvent["kind"]; text: string; color: string }[] | null = null;
// Rebuilt from the Fed target series after a refresh.
onDataChange(() => {
  cache = null;
});

function allEvents() {
  if (cache) return cache;
  const changes = targetChangesByDate();
  const fomc = FOMC_DECISIONS.map((date) => {
    const ch = changes.get(date);
    return {
      date,
      kind: "fomc" as const,
      text: ch === undefined ? "" : bpLabel(ch),
      color: ch === undefined ? "#a29382" : ch > 0 ? "#de6b5a" : "#82b57a",
    };
  });
  const votes = elections(1976, new Date().getUTCFullYear()).map((e) => ({
    date: e.date,
    kind: "election" as const,
    text: e.tags?.includes("midterm") ? "midterm" : "election",
    color: "#8ba7c9",
  }));
  const shutdowns = SHUTDOWNS.filter((s) => !s.tentative).map((s) => ({
    date: s.date,
    kind: "shutdown" as const,
    text: "shutdown",
    color: "#b391bf",
  }));
  cache = [...fomc, ...votes, ...shutdowns].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return cache;
}

/**
 * Markers within the asset's history, each moved to the first trading day
 * on or after the event (a Saturday shutdown lands on Monday's bar).
 */
export function priceEventMarkers(dates: string[]): PriceEvent[] {
  if (dates.length === 0) return [];
  const out: PriceEvent[] = [];
  let i = 0;
  for (const e of allEvents()) {
    if (e.date < dates[0]) continue;
    while (i < dates.length && dates[i] < e.date) i++;
    if (i >= dates.length) break;
    out.push({ ...e, date: dates[i] });
  }
  return out;
}
