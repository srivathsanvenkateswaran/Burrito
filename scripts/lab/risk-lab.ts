/**
 * Risk-model lab: runs candidate price-risk formulas (scripts/lab/riskModels.ts)
 * over real raw series and scores them against Ben's quotes and known cycle
 * extremes (scripts/lab/riskCalibration.ts). Read-only: never writes data/.
 *
 *   npx tsx scripts/lab/risk-lab.ts                           # default assets, all models
 *   npx tsx scripts/lab/risk-lab.ts --models a,b1,d3 --assets gold,spx
 *   npx tsx scripts/lab/risk-lab.ts --assets full             # every full-suite asset
 *   npx tsx scripts/lab/risk-lab.ts --asof                    # + no-look-ahead readings at events
 *   npx tsx scripts/lab/risk-lab.ts --out /tmp/lab            # + per-asset series JSON
 *   npx tsx scripts/lab/risk-lab.ts --diagnose --assets gold,spx  # production fan anatomy
 *   npx tsx scripts/lab/risk-lab.ts --at 2026-11-27 --assets gold  # risk on one date
 */
import fs from "node:fs";
import path from "node:path";
import { byId, FULL_SUITE, type AssetDef } from "../lib/assets";
import { readSeries } from "../lib/marketData";
import { closeStore, loadDataset } from "../../src/lib/store";
import { daysBetween, fanPredictor, type FanParams } from "../lib/metrics";
import { productionDays, MODELS, type RiskInput, type RiskModel } from "./riskModels";
import { EVENTS, QUOTES, type RefEvent } from "./riskCalibration";

const DEFAULT_ASSETS = ["gold", "spx", "aapl", "nvda", "cat", "btc", "eth"];

interface Args {
  models: string[];
  assets: string[];
  asof: boolean;
  out: string | null;
  diagnose: boolean;
  at: string | null;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { models: Object.keys(MODELS), assets: DEFAULT_ASSETS, asof: false, out: null, diagnose: false, at: null };
  for (let i = 0; i < argv.length; i++) {
    const [k, inline] = argv[i].split("=");
    const val = () => inline ?? argv[++i];
    if (k === "--models") a.models = val().split(",");
    else if (k === "--assets") {
      const v = val();
      a.assets = v === "full" ? FULL_SUITE.map((d) => d.id) : v.split(",");
    } else if (k === "--asof") a.asof = true;
    else if (k === "--out") a.out = val();
    else if (k === "--diagnose") a.diagnose = true;
    else if (k === "--at") a.at = val();
    else throw new Error(`unknown argument ${k}`);
  }
  for (const m of a.models) if (!MODELS[m]) throw new Error(`unknown model ${m}; have ${Object.keys(MODELS).join(",")}`);
  return a;
}

export async function loadInput(id: string): Promise<RiskInput | null> {
  const def: AssetDef | undefined = byId(id);
  const series = await readSeries(id);
  if (!def || !series || series.rows.length < 200) return null;
  return {
    id,
    cls: def.class,
    dates: series.rows.map((r) => r.date),
    closes: series.rows.map((r) => r.close),
    ppy: def.periodsPerYear,
    origin: def.origin ?? series.rows[0].date,
  };
}

function truncate(input: RiskInput, endIdx: number): RiskInput {
  return { ...input, dates: input.dates.slice(0, endIdx + 1), closes: input.closes.slice(0, endIdx + 1) };
}

/** Index of the last row on or before `date`, or -1. */
function idxOnOrBefore(dates: string[], date: string): number {
  let ans = -1;
  for (let i = 0; i < dates.length && dates[i] <= date; i++) ans = i;
  return ans;
}

/** Row of the extreme close within ±window days of the event date, or -1. */
function eventIdx(input: RiskInput, e: RefEvent): number {
  const w = e.windowDays ?? 45;
  let best = -1;
  for (let i = 0; i < input.dates.length; i++) {
    if (Math.abs(daysBetween(e.date, input.dates[i])) > w) continue;
    if (best === -1) best = i;
    else if (e.kind === "top" ? input.closes[i] > input.closes[best] : input.closes[i] < input.closes[best]) best = i;
  }
  return best;
}

const f3 = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? "–" : v.toFixed(2));

interface Reading {
  model: string;
  asset: string;
  label: string;
  kind: "top" | "bottom" | "quote" | "current";
  date: string;
  close: number;
  value: number | null;
  asof: number | null;
  target?: number;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const loaded = await Promise.all(args.assets.map(async (id) => ({ id, input: await loadInput(id) })));
  const inputs = loaded.filter((x) => {
    if (!x.input) console.warn(`[${x.id}] no usable raw series; skipped`);
    return x.input !== null;
  }) as { id: string; input: RiskInput }[];

  if (args.diagnose) {
    for (const { id, input } of inputs) await diagnose(id, input);
    return;
  }

  const readings: Reading[] = [];
  const pin: Record<string, Record<string, { hi: number; lo: number; mean: number }>> = {};
  for (const mid of args.models) {
    const model = MODELS[mid];
    pin[mid] = {};
    for (const { id, input } of inputs) {
      const t0 = performance.now();
      const out = model.run(input);
      const n = input.dates.length;
      const last = out.risk[n - 1];
      readings.push({ model: mid, asset: id, label: "now", kind: "current", date: input.dates[n - 1], close: input.closes[n - 1], value: last, asof: last });
      // pinning: share of the last 10 years at ≥0.9 / ≤0.1
      const from = idxOnOrBefore(input.dates, `${Number(input.dates[n - 1].slice(0, 4)) - 10}${input.dates[n - 1].slice(4)}`);
      const tail = out.risk.slice(Math.max(0, from)).filter((v): v is number => v !== null);
      pin[mid][id] = {
        hi: tail.filter((v) => v >= 0.9).length / (tail.length || 1),
        lo: tail.filter((v) => v <= 0.1).length / (tail.length || 1),
        mean: tail.reduce((a, b) => a + b, 0) / (tail.length || 1),
      };
      const asofAt = (i: number): number | null => {
        if (!model.lookahead) return out.risk[i];
        if (!args.asof) return null;
        if (i < input.ppy * 2) return null;
        return model.run(truncate(input, i)).risk[i];
      };
      for (const e of EVENTS.filter((x) => x.asset === id)) {
        const i = eventIdx(input, e);
        if (i === -1) continue;
        readings.push({ model: mid, asset: id, label: `${e.kind} ${input.dates[i]}`, kind: e.kind, date: input.dates[i], close: input.closes[i], value: out.risk[i], asof: asofAt(i) });
      }
      for (const q of QUOTES.filter((x) => x.asset === id)) {
        const i = idxOnOrBefore(input.dates, q.date);
        if (i === -1) continue;
        readings.push({ model: mid, asset: id, label: `Ben ${q.date}`, kind: "quote", date: input.dates[i], close: input.closes[i], value: out.risk[i], asof: asofAt(i), target: q.value });
      }
      if (args.at) {
        const i = idxOnOrBefore(input.dates, args.at);
        if (i !== -1) readings.push({ model: mid, asset: id, label: `at ${input.dates[i]}`, kind: "current", date: input.dates[i], close: input.closes[i], value: out.risk[i], asof: asofAt(i) });
      }
      if (args.out) {
        fs.mkdirSync(path.join(args.out, mid), { recursive: true });
        const k = Math.max(1, Math.round(input.ppy / 52));
        const rows = input.dates
          .map((d, i) => ({ d, c: input.closes[i], r: out.risk[i], f: out.fair?.[i] ?? null }))
          .filter((_, i) => i % k === 0 || i === n - 1);
        fs.writeFileSync(path.join(args.out, mid, `${id}.json`), JSON.stringify({ model: mid, label: model.label, asset: id, rows }));
      }
      console.error(`[${mid}/${id}] ${((performance.now() - t0) / 1000).toFixed(1)}s`);
    }
  }

  // ---- report (markdown) ----
  const models = args.models;
  const head = (cols: string[]) => `| ${cols.join(" | ")} |\n|${cols.map(() => "---").join("|")}|`;
  console.log("## Models\n");
  for (const m of models) console.log(`- **${m}** — ${MODELS[m].label}${MODELS[m].lookahead ? " _(look-ahead)_" : ""}`);

  console.log("\n## Current risk\n");
  console.log(head(["asset", "date", "close", ...models]));
  for (const { id } of inputs) {
    const rs = models.map((m) => readings.find((r) => r.model === m && r.asset === id && r.label === "now"));
    console.log(`| ${id} | ${rs[0]?.date} | ${rs[0]?.close} | ${rs.map((r) => f3(r?.value)).join(" | ")} |`);
  }

  console.log(`\n## Events and quotes (value${args.asof ? " / as-of" : ""})\n`);
  console.log(head(["asset", "event", "close", ...models]));
  const labels = [...new Set(readings.filter((r) => r.label !== "now").map((r) => `${r.asset}\u0000${r.label}`))];
  for (const key of labels) {
    const [asset, label] = key.split("\u0000");
    const rs = models.map((m) => readings.find((r) => r.model === m && r.asset === asset && r.label === label));
    const cell = (r?: Reading) => {
      if (!r) return "–";
      const asofPart = args.asof && MODELS[r.model].lookahead ? ` / ${f3(r.asof)}` : "";
      return `${f3(r.value)}${asofPart}`;
    };
    const tgt = rs[0]?.target !== undefined ? ` (Ben ${rs[0].target})` : "";
    console.log(`| ${asset} | ${label}${tgt} | ${rs[0]?.close} | ${rs.map(cell).join(" | ")} |`);
  }

  console.log("\n## Scores\n");
  console.log("tops/bottoms: mean risk at reference extremes (lower is better for bottoms). hit: tops ≥ 0.8, bottoms ≤ 0.2. Ben err: |model − quote|. pin: share of the last 10y at ≥0.9 / ≤0.1, averaged over assets.\n");
  console.log(head(["model", "tops mean", "bottoms mean", "top hit", "bottom hit", "Ben err", "Ben err as-of", "pin ≥0.9", "pin ≤0.1"]));
  for (const m of models) {
    const rs = readings.filter((r) => r.model === m);
    const pick = (k: string, asof = false) =>
      rs.filter((r) => r.kind === k).map((r) => (asof ? r.asof : r.value)).filter((v): v is number => v !== null);
    const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
    const tops = pick("top");
    const bots = pick("bottom");
    const q = rs.filter((r) => r.kind === "quote" && r.value !== null);
    const benErr = mean(q.map((r) => Math.abs(r.value! - r.target!)));
    const qa = rs.filter((r) => r.kind === "quote" && r.asof !== null);
    const benErrAsof = mean(qa.map((r) => Math.abs(r.asof! - r.target!)));
    const pins = Object.values(pin[m]);
    console.log(
      `| ${m} | ${f3(mean(tops))} | ${f3(mean(bots))} | ${tops.filter((v) => v >= 0.8).length}/${tops.length} | ${bots.filter((v) => v <= 0.2).length}/${bots.length} | ${f3(benErr)} | ${f3(benErrAsof)} | ${f3(mean(pins.map((p) => p.hi)))} | ${f3(mean(pins.map((p) => p.lo)))} |`,
    );
  }
}

/** Anatomy of the production fan: bands vs price per decade, and the trend's growth rate now vs history. */
async function diagnose(id: string, input: RiskInput) {
  const params = await loadDataset<FanParams>(`metrics/${id}/fan-params`);
  if (!params) {
    console.log(`[${id}] no fan-params dataset`);
    return;
  }
  const predict = fanPredictor(params);
  const days = productionDays(input);
  const n = input.dates.length;
  const lv = (i: number) => params.taus.map((_, k) => predict(days[i], k));
  const growth = (i: number) => {
    // annualised growth of the median curve over the year ending at row i
    const t = days[i];
    return (Math.log(predict(t, 4) / predict(Math.max(1, t - 365), 4)) * 100);
  };
  const years = daysBetween(input.dates[0], input.dates[n - 1]) / 365.25;
  const cagr = (Math.log(input.closes[n - 1] / input.closes[0]) / years) * 100;
  const i10 = idxOnOrBefore(input.dates, `${Number(input.dates[n - 1].slice(0, 4)) - 10}${input.dates[n - 1].slice(4)}`);
  const cagr10 = (Math.log(input.closes[n - 1] / input.closes[i10]) / 10) * 100;
  const fanWidth = (i: number) => Math.log(lv(i)[8] / lv(i)[0]);
  console.log(`\n### ${id}: production fan (ln P vs ln t), z = (ln t − ${params.norm.mx.toFixed(3)}) / ${params.norm.sx.toFixed(3)}`);
  console.log(`history ${input.dates[0]} → ${input.dates[n - 1]} (${years.toFixed(1)}y); t now = ${days[n - 1]} days`);
  console.log(`log-CAGR whole history ${cagr.toFixed(1)}%/y, last 10y ${cagr10.toFixed(1)}%/y; median-curve growth now ${growth(n - 1).toFixed(1)}%/y`);
  console.log(`fan width q99/q01 at first fitted row ${Math.exp(fanWidth(input.ppy)).toFixed(1)}x, now ${Math.exp(fanWidth(n - 1)).toFixed(1)}x`);
  console.log("| date | close | q01 | q15 | q50 | q85 | q99 | close/q50 | risk | median growth %/y |\n|---|---|---|---|---|---|---|---|---|---|");
  const step = Math.max(1, Math.floor(n / 12));
  const idxs = [...new Set([...Array.from({ length: 12 }, (_, k) => k * step).filter((i) => i < n && i >= input.ppy), n - 1])];
  for (const i of idxs) {
    const l = lv(i);
    const pos = (() => {
      const ln = Math.log(input.closes[i]);
      const L = l.map(Math.log);
      if (ln <= L[0]) return params.taus[0];
      if (ln >= L[8]) return params.taus[8];
      for (let k = 1; k < 9; k++) if (ln <= L[k]) return params.taus[k - 1] + ((ln - L[k - 1]) / (L[k] - L[k - 1])) * (params.taus[k] - params.taus[k - 1]);
      return params.taus[8];
    })();
    console.log(
      `| ${input.dates[i]} | ${input.closes[i].toPrecision(5)} | ${l[0].toPrecision(4)} | ${l[2].toPrecision(4)} | ${l[4].toPrecision(4)} | ${l[6].toPrecision(4)} | ${l[8].toPrecision(4)} | ${(input.closes[i] / l[4]).toFixed(2)} | ${pos.toFixed(2)} | ${growth(i).toFixed(1)} |`,
    );
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) main().finally(() => closeStore());

export type { RiskModel };
