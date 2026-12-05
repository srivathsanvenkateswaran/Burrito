/**
 * Spec for the crypto risk dashboard: the grouped price / on-chain / social
 * summary on top, then the per-asset table. Build-time only (reads data).
 */
import type { Block, ChartSpec } from "./chartSpec";
import type { StatTableRow, StatTileDef, Tone } from "../components/StatTable";
import { loadAssetsSummary, loadMcapAggregates, loadMetrics, loadOnchainRisk } from "./data";
import { groupScores, monthsBefore, RISK_GROUP_LABELS, valueAsOf, type GroupInput, type RiskGroup } from "./riskGroups";

const toMap = (points: { date: string; value: number | null | undefined }[]) => {
  const m = new Map<string, number>();
  for (const p of points) if (typeof p.value === "number" && Number.isFinite(p.value)) m.set(p.date, p.value);
  return m;
};

/** Inputs the site has for each group, in the order the dashboard lists them. */
export function dashboardInputs(): GroupInput[] {
  const btc = loadMetrics("btc").rows;
  const agg = loadMcapAggregates().rows;
  const oc = loadOnchainRisk();
  const inputs: GroupInput[] = [
    { key: "btc-risk", label: "Bitcoin risk", group: "price", counted: true, values: toMap(btc.map((r) => ({ date: r.date, value: r.risk }))) },
    {
      key: "total-trend",
      label: "Total crypto market cap vs. trendline",
      group: "price",
      counted: true,
      values: toMap(agg.map((r) => ({ date: r.date, value: r.trendRisk }))),
    },
  ];
  for (const inp of oc.inputs) {
    inputs.push({
      key: `onchain-${inp.key}`,
      label: inp.label,
      group: "onchain",
      counted: inp.default,
      values: toMap(oc.rows.map((r) => ({ date: r.date, value: r[inp.key] as number | null }))),
    });
  }
  return inputs;
}

/** Inputs of the reference dashboard that the site can't build from free data. */
const MISSING: Record<RiskGroup, string> = {
  price: "total market cap risk, the legacy log-regression risk, the Cowen corridor and a Fear & Greed input",
  onchain: "terminal price and miner cap ÷ thermocap (need coin-days-destroyed and miner balances)",
  social: "Google Trends, Coinbase app rank, YouTube and X follower data (no free history)",
};

const fmt = (v: number | null) => (v === null ? "—" : v.toFixed(3));
const tone = (v: number | null): Tone | null => (v === null ? null : v >= 0.7 ? "loss" : v <= 0.3 ? "gain" : "fg");

export function riskDashboardSpec(): ChartSpec {
  const inputs = dashboardInputs();
  // The newest date every counted input has reached (inputs update on different days).
  const latest = inputs
    .filter((i) => i.counted && i.values.size > 0)
    .map((i) => [...i.values.keys()].sort().at(-1)!)
    .sort()[0];
  const blocks: Block[] = [];
  if (latest) {
    const dates = [latest, monthsBefore(latest, 1), monthsBefore(latest, 12), monthsBefore(latest, 48)];
    const scores = dates.map((d) => groupScores(inputs, d));
    const now = scores[0];
    const tiles: StatTileDef[] = [
      { label: "Summary", value: fmt(now.summary), sub: "mean of the groups with data", tone: tone(now.summary) ?? "fg" },
      ...(Object.keys(RISK_GROUP_LABELS) as RiskGroup[]).map((g) => ({
        label: RISK_GROUP_LABELS[g],
        value: now.groups[g] === null ? "n/a" : fmt(now.groups[g]),
        sub: now.groups[g] === null ? "no free inputs yet" : `mean of ${inputs.filter((i) => i.group === g && i.counted).length} inputs`,
        tone: now.groups[g] === null ? ("muted" as Tone) : (tone(now.groups[g]) ?? "fg"),
      })),
    ];
    const rows: StatTableRow[] = [];
    rows.push({ cells: ["Summary", ...scores.map((s) => fmt(s.summary))], tones: [null, ...scores.map((s) => tone(s.summary))], highlight: true });
    for (const g of Object.keys(RISK_GROUP_LABELS) as RiskGroup[]) {
      rows.push({
        cells: [RISK_GROUP_LABELS[g], ...scores.map((s) => fmt(s.groups[g]))],
        tones: [null, ...scores.map((s) => tone(s.groups[g]))],
        highlight: true,
      });
      for (const inp of inputs.filter((i) => i.group === g)) {
        const vals = dates.map((d) => valueAsOf(inp.values, d));
        rows.push({ cells: [`  ${inp.label}${inp.counted ? "" : " (not counted)"}`, ...vals.map(fmt)], tones: [null, ...vals.map(tone)] });
      }
    }
    blocks.push(
      { kind: "stat-tiles", props: { tiles } },
      {
        kind: "stat-table",
        props: {
          columns: [
            { label: "group / input" },
            { label: `now (${dates[0]})`, align: "right" },
            { label: "1M ago", align: "right" },
            { label: "1Y ago", align: "right" },
            { label: "4Y ago", align: "right" },
          ],
          rows,
          caption: `Each group is the plain mean of its inputs; the summary is the mean of the groups that have data. Not available from free data: ${(
            Object.keys(MISSING) as RiskGroup[]
          )
            .map((g) => `${RISK_GROUP_LABELS[g].toLowerCase()}: ${MISSING[g]}`)
            .join("; ")}.`,
        },
      },
    );
    // history of the summary and groups, weekly to keep the payload small
    const start = "2014-01-05";
    const hist: { date: string; s: ReturnType<typeof groupScores> }[] = [];
    for (let t = Date.parse(`${start}T00:00:00Z`); ; t += 7 * 86_400_000) {
      const d = new Date(t).toISOString().slice(0, 10);
      if (d > latest) break;
      hist.push({ date: d, s: groupScores(inputs, d) });
    }
    const r3 = (v: number | null) => (v === null ? null : Number(v.toFixed(3)));
    blocks.push(
      { kind: "heading", props: { text: "Summary and group risk, weekly" } },
      {
        kind: "multi-series",
        props: {
          height: 320,
          series: [
            { label: "summary", color: "#ede3d4", points: hist.map((h) => ({ date: h.date, value: r3(h.s.summary) })) },
            { label: "price metrics", color: "#e6a144", lineWidth: 1, points: hist.map((h) => ({ date: h.date, value: r3(h.s.groups.price) })) },
            { label: "on-chain metrics", color: "#8ba7c9", lineWidth: 1, points: hist.map((h) => ({ date: h.date, value: r3(h.s.groups.onchain) })) },
          ],
          thresholds: [
            { value: 0.8, color: "rgba(222,107,90,0.6)", label: "0.8" },
            { value: 0.2, color: "rgba(130,181,122,0.6)", label: "0.2" },
          ],
        },
      },
    );
  }
  blocks.push({ kind: "heading", props: { text: "Per-asset risk" } }, { kind: "asset-table", props: { assets: loadAssetsSummary().assets } });
  return { blocks };
}
