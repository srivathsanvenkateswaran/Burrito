/**
 * Turns a chart's `ChartSpec` (the exact blocks a chart page renders) into a
 * compact plain-text digest an LLM can reason over: per series the latest
 * value, changes over 7d/30d/1y, all-time extremes, yearly lows/highs and an
 * evenly downsampled history. Used by scripts/ai-bridge.ts for Ask AI.
 *
 * Pure: takes data in, returns strings. Only *types* are imported from the
 * app, so this module never touches the filesystem.
 */
import type { Block, ChartSpec, Threshold } from "../../src/lib/chartSpec";
import type { AssetSummary } from "../../src/lib/data";

export interface DigestOptions {
  /** Soft cap on the digest's length in characters (~4 chars per token). */
  maxChars?: number;
  /** Downsampled history points per detailed series. */
  points?: number;
}

interface DatedPoint {
  date: string;
  value: number;
}

interface DatedSeries {
  name: string;
  points: DatedPoint[];
  /** Detailed series get history points and yearly extremes; brief ones only the summary line. */
  primary: boolean;
}

interface Level {
  points: number;
  yearly: boolean;
  /** When false, only primary series are detailed. */
  detailAll: boolean;
}

const DAY_MS = 86_400_000;

// ---------------------------------------------------------------------------
// formatting

/** Compact number: 1.80T, 245.3B, 12.4M, 59,978, 1.1263, 0.0123. */
export function fmtNum(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "n/a";
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${trim((n / 1e12).toFixed(2))}T`;
  if (abs >= 1e9) return `${trim((n / 1e9).toFixed(2))}B`;
  if (abs >= 1e6) return `${trim((n / 1e6).toFixed(2))}M`;
  if (abs >= 1000) return Math.round(n).toLocaleString("en-US");
  if (abs >= 1) return trim(n.toPrecision(5));
  if (abs === 0) return "0";
  return trim(n.toPrecision(3));
}

function trim(s: string): string {
  return s.includes(".") && !s.includes("e") ? s.replace(/\.?0+$/, "") : s;
}

function fmtPct(n: number): string {
  const r = Math.abs(n) >= 100 ? Math.round(n) : Number(n.toFixed(1));
  return `${r >= 0 ? "+" : ""}${r}%`;
}

const toMs = (date: string) => Date.parse(`${date.slice(0, 10)}T00:00:00Z`);

// ---------------------------------------------------------------------------
// series maths

/** `n` evenly spaced items, always including the first and the last. */
export function downsample<T>(items: T[], n: number): T[] {
  if (items.length <= n) return items.slice();
  if (n <= 1) return [items[items.length - 1]];
  const out: T[] = [];
  let prev = -1;
  for (let i = 0; i < n; i++) {
    const idx = Math.round((i * (items.length - 1)) / (n - 1));
    if (idx !== prev) out.push(items[idx]);
    prev = idx;
  }
  return out;
}

/** The last point on or before `date - days`, provided it is reasonably close to that date. */
export function valueDaysAgo(points: DatedPoint[], days: number): DatedPoint | null {
  if (points.length < 2) return null;
  const latest = toMs(points[points.length - 1].date);
  const target = latest - days * DAY_MS;
  if (toMs(points[0].date) > target) return null;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (toMs(points[mid].date) <= target) lo = mid;
    else hi = mid - 1;
  }
  const p = points[lo];
  // Tolerate the gaps of weekly/monthly series and market holidays, not a stale year-old point.
  const tolerance = Math.max(4, days * 0.35) * DAY_MS;
  return target - toMs(p.date) <= tolerance ? p : null;
}

function changeText(points: DatedPoint[], label: string, days: number, ratio: boolean): string | null {
  const then = valueDaysAgo(points, days);
  if (!then) return null;
  const now = points[points.length - 1].value;
  if (ratio && then.value > 0) return `${label} ${fmtPct((now / then.value - 1) * 100)} (from ${fmtNum(then.value)})`;
  const delta = now - then.value;
  return `${label} ${delta >= 0 ? "+" : ""}${fmtNum(delta)} (from ${fmtNum(then.value)})`;
}

function extremes(points: DatedPoint[]): { min: DatedPoint; max: DatedPoint } {
  let min = points[0];
  let max = points[0];
  for (const p of points) {
    if (p.value < min.value) min = p;
    if (p.value > max.value) max = p;
  }
  return { min, max };
}

function yearlyExtremes(points: DatedPoint[]): string {
  const byYear = new Map<string, DatedPoint[]>();
  for (const p of points) {
    const y = p.date.slice(0, 4);
    const arr = byYear.get(y);
    if (arr) arr.push(p);
    else byYear.set(y, [p]);
  }
  return [...byYear.entries()]
    .map(([y, pts]) => {
      const { min, max } = extremes(pts);
      return `${y} ${fmtNum(min.value)} (${min.date.slice(5)}) / ${fmtNum(max.value)} (${max.date.slice(5)})`;
    })
    .join("; ");
}

/** Summary (and, for detailed series, history) lines for one dated series. */
export function describeSeries(series: DatedSeries, level: Level): string[] {
  const pts = series.points;
  if (pts.length === 0) return [`- ${series.name}: no data`];
  const last = pts[pts.length - 1];
  const { min, max } = extremes(pts);
  // Percent changes read well for levels (price, supply, MVRV); a bounded 0-1
  // score like risk, or anything that crosses zero, gets an absolute delta.
  const ratio = min.value > 0 && max.value > 1.5;
  const lines = [`- ${series.name} (${pts.length} pts, ${pts[0].date} → ${last.date})`];
  const changes = [
    changeText(pts, "7d", 7, ratio),
    changeText(pts, "30d", 30, ratio),
    changeText(pts, "1y", 365, ratio),
  ].filter(Boolean);
  lines.push(`  latest ${fmtNum(last.value)} on ${last.date}${changes.length ? ` · ${changes.join(" · ")}` : ""}`);
  lines.push(`  all-time min ${fmtNum(min.value)} (${min.date}) · max ${fmtNum(max.value)} (${max.date})`);

  const detailed = series.primary || level.detailAll;
  if (!detailed) return lines;
  const spanDays = (toMs(last.date) - toMs(pts[0].date)) / DAY_MS;
  if (level.yearly && spanDays > 3 * 365) lines.push(`  yearly low / high: ${yearlyExtremes(pts)}`);
  if (level.points > 0) {
    lines.push(
      `  history: ${downsample(pts, level.points)
        .map((p) => `${p.date} ${fmtNum(p.value)}`)
        .join("; ")}`,
    );
  }
  return lines;
}

function dated(points: { date: string; value: number | null }[]): DatedPoint[] {
  const out: DatedPoint[] = [];
  for (const p of points) {
    if (typeof p.value === "number" && Number.isFinite(p.value)) out.push({ date: p.date, value: p.value });
  }
  return out;
}

/** Split row objects (`{date, close, fair, ...}`) into one dated series per numeric field. */
function rowSeries<T extends { date: string }>(
  rows: T[],
  fields: { key: keyof T; name: string }[],
  primaryCount = 1,
): DatedSeries[] {
  return fields.map((f, i) => ({
    name: f.name,
    primary: i < primaryCount,
    points: dated(rows.map((r) => ({ date: r.date, value: r[f.key] as unknown as number | null }))),
  }));
}

function thresholdsLine(thresholds: Threshold[] | undefined): string[] {
  if (!thresholds?.length) return [];
  return [`thresholds: ${thresholds.map((t) => `${fmtNum(t.value)} = ${t.label}`).join("; ")}`];
}

// ---------------------------------------------------------------------------
// tables

function assetRows(assets: AssetSummary[]): string[] {
  const head = "symbol | name | class | suite | close | 24h% | 30d% | 1y% | risk | mayer | >20w";
  const rows = assets.map((a) =>
    [
      a.symbol,
      a.name,
      a.class ?? "",
      a.suite ?? "",
      `${fmtNum(a.close)}${a.quote && a.quote !== "USD" && a.quote !== "USDT" ? ` ${a.quote}` : ""}`,
      a.chg24h ?? "",
      a.roi30d ?? "n/a",
      a.roi1y ?? "n/a",
      a.risk === null ? "n/a" : a.risk.toFixed(3),
      a.mayer === null ? "n/a" : a.mayer.toFixed(2),
      a.above20w === null ? "n/a" : a.above20w ? "yes" : "no",
    ].join(" | "),
  );
  return [head, ...rows];
}

/** One-row-per-asset table of the latest readings, for questions without a chart. */
export function marketOverview(summary: { updatedAt: string; assets: AssetSummary[] }): string {
  return [
    `MARKET OVERVIEW (data/metrics/assets-summary.json, updated ${summary.updatedAt.slice(0, 10)})`,
    "risk is Burrito's 0-1 quantile-fan risk metric; suite=full assets have the whole chart suite.",
    ...assetRows(summary.assets),
  ].join("\n");
}

export interface CatalogEntry {
  slug: string;
  title: string;
  category: string;
  scope: "asset" | "btc" | "global";
}

/**
 * Every chart by category, with the URL rules, so navigation questions
 * ("which chart shows X?") don't send the agent hunting through docs.
 */
export function chartCatalog(entries: CatalogEntry[], siteUrl: string): string {
  const byCat = new Map<string, CatalogEntry[]>();
  for (const e of entries) {
    const arr = byCat.get(e.category);
    if (arr) arr.push(e);
    else byCat.set(e.category, [e]);
  }
  const tag = (e: CatalogEntry) => (e.scope === "btc" ? " [BTC only]" : e.scope === "global" ? " [market-wide]" : "");
  return [
    `CHART CATALOG (site ${siteUrl}). URLs: /charts/<slug> (Bitcoin and market-wide charts), /assets/<id>/<slug> (per-asset charts for full-suite assets), /assets/<id> (asset dashboard), /docs/charts/<category> (full explanations).`,
    ...[...byCat.entries()].map(([cat, es]) => `${cat}: ${es.map((e) => `${e.slug} (${e.title}${tag(e)})`).join("; ")}`),
  ].join("\n");
}

// ---------------------------------------------------------------------------
// blocks

function blockLines(block: Block, level: Level): string[] {
  switch (block.kind) {
    case "multi-series": {
      const p = block.props;
      const series: DatedSeries[] = p.series.map((s, i) => ({
        name: `${s.label}${s.scale === "left" ? " [left axis]" : ""}`,
        primary: i < 3,
        points: dated(s.points),
      }));
      const lines = [`chart: line chart, ${series.length} series${p.leftLog || p.rightLog ? " (log scale)" : ""}`];
      lines.push(...thresholdsLine(p.thresholds));
      for (const s of series) lines.push(...describeSeries(s, level));
      if (p.markers?.length) {
        const recent = p.markers.slice(-12);
        lines.push(
          `markers (${p.markers.length}, latest ${recent.length}): ${recent
            .map((m) => `${m.date}${m.text ? ` ${m.text}` : ""}`)
            .join("; ")}`,
        );
      }
      return lines;
    }
    case "metric": {
      const p = block.props;
      return [
        "chart: single metric over time",
        ...thresholdsLine(p.thresholds),
        ...describeSeries({ name: "value", primary: true, points: dated(p.points) }, level),
      ];
    }
    case "price": {
      const series = rowSeries(block.props.rows, [
        { key: "close", name: "close" },
        { key: "fair", name: "log-regression fair value" },
        { key: "bandLow", name: "regression band low" },
        { key: "bandHigh", name: "regression band high" },
        { key: "sma20w", name: "20W SMA" },
        { key: "ema21w", name: "21W EMA" },
        { key: "sma50w", name: "50W SMA" },
        { key: "sma200w", name: "200W SMA" },
      ]);
      return ["chart: price with overlays (log scale)", ...series.flatMap((s) => describeSeries(s, level))];
    }
    case "risk-colored": {
      const series = rowSeries(
        block.props.points,
        [
          { key: "close", name: "close" },
          { key: "risk", name: "risk (0-1, colors the line)" },
        ],
        2,
      );
      return ["chart: price colored by risk", ...series.flatMap((s) => describeSeries(s, level))];
    }
    case "days-axis": {
      const p = block.props;
      const lines = [
        `chart: paths aligned by days since an event (x = day), ${p.series.length} series${p.log ? " (log scale)" : ""}`,
        ...thresholdsLine(p.thresholds),
      ];
      p.series.forEach((s, i) => {
        const pts = s.points.filter((q) => Number.isFinite(q.value));
        if (!pts.length) return void lines.push(`- ${s.label}: no data`);
        const last = pts[pts.length - 1];
        let min = pts[0];
        let max = pts[0];
        for (const q of pts) {
          if (q.value < min.value) min = q;
          if (q.value > max.value) max = q;
        }
        lines.push(
          `- ${s.label}: latest ${fmtNum(last.value)} at day ${last.day} · min ${fmtNum(min.value)} (day ${min.day}) · max ${fmtNum(max.value)} (day ${max.day})`,
        );
        if ((i < 3 || level.detailAll) && level.points > 0) {
          lines.push(
            `  history: ${downsample(pts, Math.max(8, Math.round(level.points / 2)))
              .map((q) => `d${q.day} ${fmtNum(q.value)}`)
              .join("; ")}`,
          );
        }
      });
      return lines;
    }
    case "milestone": {
      const ev = block.props.events;
      const first = new Map<number, string>();
      const count = new Map<number, number>();
      for (const e of ev) {
        if (!first.has(e.level)) first.set(e.level, e.date);
        count.set(e.level, (count.get(e.level) ?? 0) + 1);
      }
      return [
        `chart: price milestone crossings (${ev.length} crossings)`,
        `first crossing per level: ${[...first.entries()]
          .map(([lvl, d]) => `${fmtNum(lvl)} ${d} (${count.get(lvl)}×)`)
          .join("; ")}`,
        `latest crossings: ${ev
          .slice(-8)
          .map((e) => `${fmtNum(e.level)} ${e.date}`)
          .join("; ")}`,
      ];
    }
    case "ytd-roi": {
      const data = block.props.data;
      const lines = ["chart: year-to-date ROI per calendar year (%)"];
      for (const y of data) {
        const pts = y.points;
        if (!pts.length) continue;
        const last = pts[pts.length - 1];
        let min = pts[0];
        let max = pts[0];
        for (const q of pts) {
          if (q.pct < min.pct) min = q;
          if (q.pct > max.pct) max = q;
        }
        lines.push(
          `- ${y.year}: ${fmtPct(last.pct)} at ${last.md} · low ${fmtPct(min.pct)} (${min.md}) · high ${fmtPct(max.pct)} (${max.md})`,
        );
      }
      const cur = data[data.length - 1];
      if (cur && level.points > 0) {
        lines.push(
          `  ${cur.year} path: ${downsample(cur.points, Math.max(8, Math.round(level.points / 2)))
            .map((q) => `${q.md} ${fmtPct(q.pct)}`)
            .join("; ")}`,
        );
      }
      return lines;
    }
    case "period-heatmap": {
      const { columns, returns } = block.props;
      const years = [...new Set(returns.map((r) => r.year))].sort((a, b) => a - b);
      const cell = new Map(returns.map((r) => [`${r.year}:${r.period}`, r.pct]));
      const lines = [`chart: return heatmap (%), rows = years, columns = ${columns.join(" ")}`];
      for (const y of years) {
        lines.push(
          `${y}: ${columns
            .map((_, i) => {
              const v = cell.get(`${y}:${i + 1}`);
              return v === undefined ? "." : v.toFixed(1);
            })
            .join(" ")}`,
        );
      }
      const avg = columns.map((_, i) => {
        const vals = returns.filter((r) => r.period === i + 1).map((r) => r.pct);
        return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : ".";
      });
      lines.push(`average: ${avg.join(" ")}`);
      return lines;
    }
    case "category-bars": {
      const { categories, series, unit } = block.props;
      const lines = [`chart: bars${unit ? ` (${unit})` : ""}; columns = ${series.map((s) => s.label).join(" | ")}`];
      categories.forEach((c, i) => {
        lines.push(`${c}: ${series.map((s) => fmtNum(s.values[i])).join(" | ")}`);
      });
      return lines;
    }
    case "asset-table":
    case "crypto-heatmap":
    case "ma-strength":
    case "hypotheticals":
      return [`chart: table of ${block.props.assets.length} assets`, ...assetRows(block.props.assets)];
    case "correlation-matrix": {
      const { ids, matrix } = block.props;
      return [
        "chart: correlation matrix",
        `ids: ${ids.join(" ")}`,
        ...matrix.map((row, i) => `${ids[i]}: ${row.map((v) => (v === null ? "." : v.toFixed(2))).join(" ")}`),
      ];
    }
    case "note":
      return [`note: ${block.props.text}`];
    case "heading":
      return [`## ${block.props.text}`];
  }
}

const LEVELS: Level[] = [
  { points: 40, yearly: true, detailAll: true },
  { points: 40, yearly: true, detailAll: false },
  { points: 24, yearly: true, detailAll: false },
  { points: 16, yearly: false, detailAll: false },
  { points: 0, yearly: false, detailAll: false },
];

/**
 * Digest every block of a chart. Starts at full detail and steps down until
 * the text fits `maxChars`; as a last resort it truncates.
 */
export function digestSpec(spec: ChartSpec, opts: DigestOptions = {}): string {
  const maxChars = opts.maxChars ?? 24_000;
  const levels = opts.points === undefined ? LEVELS : LEVELS.map((l) => ({ ...l, points: Math.min(l.points, opts.points!) }));
  let text = "";
  for (const level of levels) {
    text = spec.blocks
      .map((b, i) => (spec.blocks.length > 1 ? [`[block ${i + 1}: ${b.kind}]`] : []).concat(blockLines(b, level)).join("\n"))
      .join("\n\n");
    if (text.length <= maxChars) return text;
  }
  return `${text.slice(0, maxChars)}\n… (digest truncated)`;
}

export interface ChartContextInput {
  slug: string;
  assetLabel: string;
  title: string;
  description: string;
  explanation: string[];
  spec: ChartSpec | null;
  /** Shown as the chart's data freshness. */
  updatedThrough?: string;
}

/** The full CHART CONTEXT block: prose from the registry plus the numeric digest. */
export function chartContext(input: ChartContextInput, opts: DigestOptions = {}): string {
  return [
    `CHART CONTEXT: "${input.title}" for ${input.assetLabel} (slug ${input.slug})`,
    `Description: ${input.description}`,
    input.updatedThrough ? `Data through: ${input.updatedThrough}` : "",
    ...(input.explanation.length
      ? ["Explanation shown under the chart:", ...input.explanation.map((p) => `> ${p}`)]
      : []),
    "",
    "DATA DIGEST (what the chart plots):",
    input.spec ? digestSpec(input.spec, opts) : "(no data for this chart)",
  ]
    .filter((l) => l !== "")
    .join("\n");
}
