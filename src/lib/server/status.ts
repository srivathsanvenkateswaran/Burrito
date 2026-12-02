/**
 * GET /api/data/status: how current the data is and what the last refresh
 * did. Reads the dataset catalog (last date per series) and update_runs from
 * the database, and the refresh lock for a run in progress.
 */
import "./data";
import { ASSETS } from "../../../scripts/lib/assets";
import { exec } from "../store/db";
import { dataVersion } from "../store/sync";
import { readLock, refreshPaths, type LockInfo } from "../store/refreshLock";
import { summarizeStatus, type Calendar, type SourceInput, type StatusSummary } from "../dataStatus";

export interface LastRun {
  runId: string;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  trigger: string | null;
  steps: { id: string; label: string; status: string; summary: string; optional: boolean }[];
}

export interface DataStatus extends StatusSummary {
  version: string;
  lastRun: LastRun | null;
  running: LockInfo | null;
}

/** Group, calendar and headline flag for a raw dataset key; null = not tracked. */
function classify(key: string): Omit<SourceInput, "lastDate"> | null {
  const price = /^raw\/([a-z0-9]+)\/daily$/.exec(key);
  if (price) {
    const def = ASSETS.find((a) => a.id === price[1]);
    if (!def || def.price.kind === "none" || def.suite === "supply") return null;
    if (def.id === "samsung") return { group: "Korea (KRX)", id: def.id, calendar: "weekdays", headline: false };
    if (def.class === "crypto") return { group: "Crypto prices", id: def.id, calendar: "daily", headline: true };
    const group = def.class === "equity" || def.class === "index" ? "US equities and indices" : "Metals and the dollar";
    return { group, id: def.id, calendar: "nyse", headline: true };
  }
  const groups: [RegExp, string, Calendar][] = [
    [/^raw\/onchain\//, "On-chain", "daily"],
    [/^raw\/onchain-bc\//, "On-chain", "daily"],
    [/^raw\/(mcap|universe)\//, "Market caps", "daily"],
    [/^raw\/stables\//, "Stablecoins", "daily"],
    [/^raw\/derivs\//, "Derivatives", "daily"],
    [/^raw\/(fred|cbta)\//, "Macro (FRED, BIS)", "daily"],
    [/^raw\/(fear-greed|wiki|social)/, "Sentiment", "daily"],
  ];
  for (const [re, group, calendar] of groups) {
    if (re.test(key)) return { group, id: key.slice(4), calendar, headline: false };
  }
  return null;
}

export async function getDataStatus(now = new Date()): Promise<DataStatus> {
  const version = dataVersion();
  const running = readLock(refreshPaths().lock);
  const { datasets, run } = await exec(async (c) => {
    const datasets = await c.all<{ key: string; last_date: string | null }>(
      "SELECT key, last_date FROM datasets WHERE starts_with(key, 'raw/')",
    );
    const run = await c.all<{
      run_id: string;
      started_at: string;
      finished_at: string | null;
      status: string;
      trigger: string | null;
      steps: string | null;
    }>(
      `SELECT run_id, started_at::VARCHAR AS started_at, finished_at::VARCHAR AS finished_at, status, trigger, steps::VARCHAR AS steps
       FROM update_runs ORDER BY started_at DESC LIMIT 1`,
    );
    return { datasets, run: run[0] ?? null };
  });
  const inputs: SourceInput[] = [];
  for (const d of datasets) {
    const c = classify(d.key);
    if (c) inputs.push({ ...c, lastDate: d.last_date });
  }
  const summary = summarizeStatus(inputs, now);
  const lastRun: LastRun | null = run && {
    runId: run.run_id,
    startedAt: `${run.started_at.replace(" ", "T")}Z`,
    finishedAt: run.finished_at ? `${run.finished_at.replace(" ", "T")}Z` : null,
    status: run.status,
    trigger: run.trigger,
    steps: (JSON.parse(run.steps ?? "[]") as LastRun["steps"]).map(({ id, label, status, summary, optional }) => ({
      id,
      label,
      status,
      summary,
      optional,
    })),
  };
  return { ...summary, version, lastRun, running };
}
