/**
 * Turns a chart's `ChartSpec` (the exact blocks a chart page renders) into a
 * compact plain-text digest an LLM can reason over: per series the latest
 * value, changes over 7d/30d/1y, all-time extremes, yearly lows/highs and an
 * evenly downsampled history. Used by scripts/ai-bridge.ts for Ask AI.
 *
 * Pure: takes data in, returns strings. From the app it imports types and a
 * few pure helpers (event-study maths, anchor paths, the composite average),
 * never anything that reads files, so this module never touches the filesystem.
 */
import type {
  AnalogueProps,
  Block,
  ChartSpec,
  CompositeRiskProps,
  CycleDrawdownProps,
  CyclePhaseBarsProps,
  PriceProps,
  StatTableProps,
  Threshold,
} from "../../src/lib/chartSpec";
import type { AssetSummary } from "../../src/lib/data";
import type { EventStudyProps } from "../../src/components/EventStudyChart";
import { addDays, anchorPath } from "../../src/lib/analogueAnchors";
import { averageInputs } from "../../src/lib/compositeRisk";
import { CYCLE_PHASES, cyclePhase } from "../../src/lib/cyclePhase";
import { STAT_DAYS, matchesFilter, summarizeStudy, valueAt, type EventStats } from "./eventStudy";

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
    "risk is Burrito's 0-1 price-risk metric (distance of price above its 350-day average, scaled by its own historical extremes; not the quantile-fan position); suite=full assets have the whole chart suite.",
    ...assetRows(summary.assets),
  ].join("\n");
}

export interface CatalogEntry {
  slug: string;
  title: string;
  category: string;
  scope: "asset" | "btc" | "global";
  /** Asset-scoped charts offered only for these asset classes. */
  classes?: string[];
  /** Asset-scoped charts with data only for these asset ids (e.g. the event studies). */
  assets?: string[];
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
  const tag = (e: CatalogEntry) => {
    if (e.scope === "btc") return " [BTC only]";
    if (e.scope === "global") return " [market-wide]";
    if (e.assets?.length) return ` [only ${e.assets.join(", ")}]`;
    if (e.classes?.length) return ` [${e.classes.join("/")} only]`;
    return "";
  };
  return [
    `CHART CATALOG (site ${siteUrl}). URLs: /charts/<slug> (Bitcoin and market-wide charts), /assets/<id>/<slug> (per-asset charts for full-suite assets), /assets/<id> (asset dashboard), /docs/charts/<category> (full explanations).`,
    ...[...byCat.entries()].map(([cat, es]) => `${cat}: ${es.map((e) => `${e.slug} (${e.title}${tag(e)})`).join("; ")}`),
  ].join("\n");
}

// ---------------------------------------------------------------------------
// helpers for the richer blocks

const pctOrNa = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? "n/a" : fmtPct(v));
const dayLabel = (d: number) => `d${d >= 0 ? "+" : ""}${d}`;
/** A multiple of an anchor price (1.25×) as a % change (+25%). */
const multPct = (m: number | null | undefined) => (m === null || m === undefined ? "n/a" : fmtPct((m - 1) * 100));

function table(head: string[], rows: string[][]): string[] {
  return [head.join(" | "), ...rows.map((r) => r.join(" | "))];
}

/** Latest OHLC, intraday extremes, the realized price and the optional event markers of a price chart. */
function priceExtras(p: PriceProps, level: Level): string[] {
  const lines: string[] = [];
  const ohlc = p.rows.filter((r) => typeof r.h === "number" && typeof r.l === "number");
  if (ohlc.length) {
    const fmtBar = (r: (typeof ohlc)[number]) =>
      `${r.date} O ${fmtNum(r.o)} H ${fmtNum(r.h)} L ${fmtNum(r.l)} C ${fmtNum(r.close)}`;
    let hi = ohlc[0];
    let lo = ohlc[0];
    for (const r of ohlc) {
      if (r.h! > hi.h!) hi = r;
      if (r.l! < lo.l!) lo = r;
    }
    lines.push(
      `daily candles (OHLC on ${ohlc.length} rows, ${ohlc[0].date} → ${ohlc[ohlc.length - 1].date}; earlier rows are close-only)`,
      `  latest candle ${fmtBar(ohlc[ohlc.length - 1])}`,
      `  intraday highest high ${fmtNum(hi.h)} (${hi.date}) · lowest low ${fmtNum(lo.l)} (${lo.date})`,
    );
    if (level.points > 0) lines.push(`  last 5 candles: ${ohlc.slice(-5).map(fmtBar).join("; ")}`);
  }
  const events = p.events ?? [];
  if (events.length) {
    const close = new Map(p.rows.map((r) => [r.date, r.close]));
    const kinds: { kind: (typeof events)[number]["kind"]; label: string }[] = [
      { kind: "fomc", label: "FOMC decisions" },
      { kind: "election", label: "US elections" },
      { kind: "shutdown", label: "government shutdowns" },
    ];
    lines.push("event markers (toggle, off by default), dated to the nearest trading day; close on that day:");
    for (const { kind, label } of kinds) {
      const ev = events.filter((e) => e.kind === kind);
      if (!ev.length) continue;
      const shown = ev.slice(-(level.points > 0 ? 8 : 4));
      lines.push(
        `  ${label} (${ev.length}, latest ${shown.length}): ${shown
          .map((e) => `${e.date} ${e.text || (kind === "fomc" ? "hold" : kind)} @ ${fmtNum(close.get(e.date))}`)
          .join("; ")}`,
      );
    }
  }
  return lines;
}

/**
 * Indexes where `values` is the lowest (or highest) value within ±`windowDays`
 * calendar days: the cycle lows and highs of a daily series. `provisional`
 * when the forward half of the window hasn't happened yet.
 */
export function majorTurns(
  dates: string[],
  values: (number | null)[],
  windowDays = 365,
): { i: number; kind: "low" | "high"; provisional: boolean }[] {
  const ms = dates.map(toMs);
  const span = windowDays * DAY_MS;
  const lastMs = ms[ms.length - 1];
  const out: { i: number; kind: "low" | "high"; provisional: boolean }[] = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v === null || !Number.isFinite(v)) continue;
    let isLow = true;
    let isHigh = true;
    // A flat window is neither a low nor a high.
    let anyAbove = false;
    let anyBelow = false;
    for (let j = i - 1; j >= 0 && ms[i] - ms[j] <= span && (isLow || isHigh); j--) {
      const w = values[j];
      if (w === null) continue;
      if (w <= v) isLow = false; // first occurrence wins ties
      if (w >= v) isHigh = false;
      if (w > v) anyAbove = true;
      if (w < v) anyBelow = true;
    }
    for (let j = i + 1; j < values.length && ms[j] - ms[i] <= span && (isLow || isHigh); j++) {
      const w = values[j];
      if (w === null) continue;
      if (w < v) isLow = false;
      if (w > v) isHigh = false;
      if (w > v) anyAbove = true;
      if (w < v) anyBelow = true;
    }
    const provisional = lastMs - ms[i] < span;
    if (isLow && anyAbove) out.push({ i, kind: "low", provisional });
    if (isHigh && anyBelow) out.push({ i, kind: "high", provisional });
  }
  return out;
}

function compositeRiskLines(p: CompositeRiskProps, level: Level): string[] {
  const on = p.inputs.filter((i) => i.defaultOn);
  const off = p.inputs.filter((i) => !i.defaultOn);
  const composite = averageInputs(on.map((i) => i.values));
  let last = composite.length - 1;
  while (last >= 0 && composite[last] === null) last--;
  const v3 = (v: number | null | undefined) => (v === null || v === undefined ? "n/a" : v.toFixed(3));
  const inputLabel = (i: (typeof p.inputs)[number]) => `${i.label}${i.defaultOn ? "" : " (off)"}`;
  const lines = [
    `chart: composite risk (0-1) = mean of the inputs switched on by default: ${on.map((i) => i.label).join(", ")}${
      off.length ? `; off by default (reader can toggle): ${off.map((i) => i.label).join(", ")}` : ""
    }. Each input is a 0-1 score; ${p.priceLabel ?? "price"} is painted by the composite.`,
    ...thresholdsLine(p.thresholds),
  ];
  if (last >= 0) {
    lines.push(
      `latest ${p.dates[last]}: composite ${v3(composite[last])} · ${p.priceLabel ?? "price"} ${fmtNum(p.price[last])} · ${p.inputs
        .map((i) => `${inputLabel(i)} ${v3(i.values[last])}`)
        .join(" · ")}`,
    );
  }
  const datedSeries = (name: string, values: (number | null)[], primary: boolean): DatedSeries => ({
    name,
    primary,
    points: dated(p.dates.map((date, k) => ({ date, value: values[k] ?? null }))),
  });
  lines.push(...describeSeries(datedSeries("composite", composite, true), level));
  lines.push(...describeSeries(datedSeries(`${p.priceLabel ?? "price"}`, p.price, false), level));
  for (const inp of p.inputs) lines.push(...describeSeries(datedSeries(`input ${inputLabel(inp)}`, inp.values, false), level));

  const turns = majorTurns(p.dates, p.price);
  if (turns.length) {
    lines.push(
      `at ${p.priceLabel ?? "price"} cycle lows and highs (lowest/highest close within ±365 days; "so far" = under a year ago):`,
      ...table(
        ["date", "turn", p.priceLabel ?? "price", "composite", ...p.inputs.map(inputLabel)],
        turns.map((t) => [
          p.dates[t.i],
          `${t.kind}${t.provisional ? " (so far)" : ""}`,
          fmtNum(p.price[t.i]),
          v3(composite[t.i]),
          ...p.inputs.map((inp) => v3(inp.values[t.i])),
        ]),
      ),
    );
  }
  return lines;
}

function statsCells(s: EventStats, eventDate: string): string[] {
  return [
    s.min === null || s.minDay === null ? "n/a" : `${fmtPct(s.min)} (${dayLabel(s.minDay)}, ${addDays(eventDate, s.minDay)})`,
    s.max === null || s.maxDay === null ? "n/a" : `${fmtPct(s.max)} (${dayLabel(s.maxDay)})`,
    ...STAT_DAYS.map((h) => pctOrNa(s.at[h])),
  ];
}

function eventStudyLines(p: EventStudyProps, level: Level): string[] {
  const normDay = p.normDays[0] ?? 0;
  const from = Math.min(0, normDay);
  const opts = { normDay, post: p.post, lastDate: p.lastDate };
  const all = summarizeStudy(p.windows, opts);
  const otherNorm = p.normDays.slice(1);
  const lines = [
    `chart: event study, ${p.symbol} around each ${p.eventNoun}; x = calendar days from the event (day 0), window ${dayLabel(-p.pre)} to ${dayLabel(p.post)}; y = % change from the close on day ${normDay}${
      otherNorm.length ? ` (reader can re-normalise to day ${otherNorm.join(" or ")})` : ""
    }; data through ${p.lastDate}.`,
    `event sets: ${p.filters
      .map((f) => `${f.label}${f.tags?.length ? ` (tags ${f.tags.join(", ")})` : " (every event)"}`)
      .join("; ")}`,
    `events (low/high measured from ${dayLabel(from)}; the low's calendar date in brackets):`,
    ...table(
      ["event", "date", "tags", "low (day, date)", "high (day)", ...STAT_DAYS.map((h) => `+${h}d`)],
      all.paths.map((path) => [
        `${path.label}${path.tentative ? " (tentative)" : ""}${path.inProgress ? " [in progress]" : ""}`,
        path.date,
        path.tags.join(",") || "-",
        ...statsCells(path.stats, path.date),
      ]),
    ),
  ];

  const cur = all.current;
  const curPath = cur ? all.paths.find((x) => x.date === cur.date) : undefined;
  const curNow = curPath ? valueAt(curPath.points, cur!.today) : null;

  for (const f of p.filters) {
    const s = f.tags?.length ? summarizeStudy(p.windows, { ...opts, include: (w) => matchesFilter(w, f) }) : all;
    const n = s.paths.length - (s.current ? 1 : 0);
    if (!s.averageStats || n === 0) {
      lines.push(`average of past events [${f.label}]: none (no finished events)`);
      continue;
    }
    const a = s.averageStats;
    let line = `average of past events [${f.label}] (n=${n}): low ${pctOrNa(a.min)} at ${a.minDay === null ? "n/a" : dayLabel(a.minDay)} · high ${pctOrNa(a.max)} at ${a.maxDay === null ? "n/a" : dayLabel(a.maxDay)} · ${STAT_DAYS.map((h) => `+${h}d ${pctOrNa(a.at[h])}`).join(" · ")}`;
    if (cur) {
      const avgToday = s.average.find((x) => x.day === cur.today);
      line += avgToday
        ? ` · at ${dayLabel(cur.today)}: ${pctOrNa(avgToday.mean)}${avgToday.sd === null ? "" : ` ±${avgToday.sd.toFixed(1)} (1σ)`}`
        : ` · average ends before ${dayLabel(cur.today)}`;
    }
    lines.push(line);
  }

  if (cur && curPath) {
    const avgToday = all.average.find((x) => x.day === cur.today)?.mean ?? null;
    const gap = curNow !== null && avgToday !== null ? ` (${curNow - avgToday >= 0 ? "+" : ""}${(curNow - avgToday).toFixed(1)} pts vs the all-events average)` : "";
    lines.push(
      `IN PROGRESS: ${cur.label} (${cur.date}), today = day ${cur.today} (data through ${p.lastDate}): now ${pctOrNa(curNow)} vs average of past events ${pctOrNa(avgToday)} at the same day${gap}; low so far ${statsCells(curPath.stats, cur.date)[0]}; high so far ${statsCells(curPath.stats, cur.date)[1]}`,
    );
  } else {
    const latest = all.paths[all.paths.length - 1];
    lines.push(`no event in progress${latest ? ` (latest: ${latest.label}, ${latest.date}, window finished)` : ""}`);
  }

  if (level.points > 0) {
    const n = Math.max(8, Math.round(level.points / 2));
    if (all.average.length) {
      lines.push(
        `average path (all events): ${downsample(all.average, n)
          .map((x) => `${dayLabel(x.day)} ${pctOrNa(x.mean)}`)
          .join("; ")}`,
      );
    }
    if (curPath) {
      lines.push(
        `${cur!.label} path so far: ${downsample(curPath.points, n)
          .map(([d, v]) => `${dayLabel(d)} ${pctOrNa(v)}`)
          .join("; ")}`,
      );
    }
  }
  return lines;
}

function cyclePhaseBarsLines(p: CyclePhaseBarsProps): string[] {
  const years = [...p.years].sort((a, b) => a.year - b.year);
  const latest = years[years.length - 1]?.year;
  const phaseName = (y: number) => {
    const ph = CYCLE_PHASES.find((c) => c.id === cyclePhase(y))!;
    return p.crypto ? `${ph.label}/${ph.cryptoAlias}` : ph.label;
  };
  const cell = (v: number | null | undefined) => (v === null || v === undefined ? "." : v.toFixed(1));
  const mean = (ys: typeof years) =>
    p.categories.map((_, i) => {
      const vals = ys.map((y) => y.values[i]).filter((v): v is number => v !== null && v !== undefined);
      return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
    });
  const full = years.filter((y) => y.year !== latest && y.year !== p.partialYear);
  const lines = [
    `chart: returns (%) per ${p.categories.length === 12 ? "month" : "period"} by year, ${
      p.mode === "average" ? `average of past years beside ${latest}` : "one bar per year"
    }; reader can filter by presidential-cycle year${p.crypto ? " (crypto aliases: halving, post-halving, bear, pre-halving)" : ""}. Averages leave out ${latest} (unfinished)${p.partialYear ? ` and the partial first year ${p.partialYear}` : ""}.`,
    ...table(
      ["year (cycle year)", ...p.categories],
      years.map((y) => [
        `${y.year} (${phaseName(y.year)})${y.year === latest ? " [current]" : y.year === p.partialYear ? " [partial]" : ""}`,
        ...y.values.map(cell),
      ]),
    ),
    `average all years (n=${full.length}) | ${mean(full).map(cell).join(" | ")}`,
  ];
  for (const ph of CYCLE_PHASES) {
    const ys = full.filter((y) => cyclePhase(y.year) === ph.id);
    if (ys.length) {
      lines.push(
        `average ${p.crypto ? `${ph.label}/${ph.cryptoAlias}` : ph.label} years (n=${ys.length}: ${ys.map((y) => y.year).join(",")}) | ${mean(ys).map(cell).join(" | ")}`,
      );
    }
  }
  return lines;
}

function cycleDrawdownLines(p: CycleDrawdownProps): string[] {
  const lines = ["chart: drawdown per cycle, peak close to trough close"];
  lines.push(
    ...table(
      ["peak", "peak close", "trough", "trough close", "drawdown", "days (weeks) to trough", "recovered", "days underwater", "vs prior cycle"],
      p.cycles.map((c) => [
        `${c.peakDate}${c.inProgress ? " [in progress]" : ""}`,
        fmtNum(c.peakPrice),
        `${c.troughDate}${c.inProgress ? " (low so far)" : ""}`,
        fmtNum(c.troughPrice),
        fmtPct(c.drawdownPct),
        `${c.daysToTrough} (${c.weeksToTrough})`,
        c.recoveryDate ?? "not yet",
        c.daysUnderwater === null ? "-" : String(c.daysUnderwater),
        c.drawdownChangePts === null
          ? "-"
          : `${c.drawdownChangePts >= 0 ? "+" : ""}${c.drawdownChangePts.toFixed(1)} pts${
              c.weeksChange === null ? "" : `, ${c.weeksChange >= 0 ? "+" : ""}${c.weeksChange} wk`
            }`,
      ]),
    ),
  );
  for (const c of p.cycles.filter((x) => x.inProgress)) {
    lines.push(
      `cycle in progress since ${c.peakDate}: day ${c.daysSincePeak}, latest close ${fmtNum(c.lastPrice)} on ${c.lastDate} = ${fmtPct(c.currentDrawdownPct)} from the peak; deepest so far ${fmtPct(c.drawdownPct)} on ${c.troughDate}`,
    );
  }
  if (p.intraday?.length) {
    lines.push("intraday toggle (highest high to lowest low):");
    lines.push(
      ...table(
        ["peak", "peak high", "trough", "trough low", "drawdown", "days (weeks) to trough"],
        p.intraday.map((c) => [
          `${c.peakDate}${c.inProgress ? " [in progress]" : ""}`,
          fmtNum(c.peakPrice),
          `${c.troughDate}${c.inProgress ? " (low so far)" : ""}`,
          fmtNum(c.troughPrice),
          fmtPct(c.drawdownPct),
          `${c.daysToTrough} (${c.weeksToTrough})`,
        ]),
      ),
    );
  }
  return lines;
}

function analogueLines(p: AnalogueProps, level: Level): string[] {
  let lastIdx = p.closes.length - 1;
  while (lastIdx >= 0 && p.closes[lastIdx] === null) lastIdx--;
  const lines = [
    `chart: analogue overlay; each line is price as a multiple of its close on an anchor day, x = calendar days from the anchor; values below are % change from the anchor close. Presets follow; the reader can add any date as an anchor. Latest close ${fmtNum(p.closes[lastIdx])} on ${addDays(p.start, lastIdx)}.`,
  ];
  const at = (pts: { day: number; value: number }[], day: number) => {
    if (!pts.length || day < pts[0].day || day > pts[pts.length - 1].day) return null;
    let v: number | null = null;
    for (const q of pts) {
      if (q.day > day) break;
      v = q.value;
    }
    return v;
  };
  for (const preset of p.presets) {
    const horizons = [...STAT_DAYS.filter((h) => h < preset.post), preset.post];
    lines.push(`preset "${preset.label}" (${dayLabel(-preset.pre)} to ${dayLabel(preset.post)}): ${preset.note}`);
    const rows: string[][] = [];
    const finished: { day: number; value: number }[][] = [];
    let live: { label: string; today: number; now: number } | null = null;
    for (const a of preset.anchors) {
      const path = anchorPath(p.start, p.closes, a.date, preset.pre, preset.post);
      if (!path || !path.points.length) {
        rows.push([a.label, a.date, "outside the data"]);
        continue;
      }
      const after = path.points.filter((q) => q.day >= 0);
      let lo = after[0];
      let hi = after[0];
      for (const q of after) {
        if (q.value < lo.value) lo = q;
        if (q.value > hi.value) hi = q;
      }
      const lastPt = path.points[path.points.length - 1];
      if (path.truncated) live = { label: a.label, today: lastPt.day, now: lastPt.value };
      else finished.push(path.points);
      rows.push([
        `${a.label}${path.truncated ? ` [in progress, today = day ${lastPt.day}]` : ""}`,
        path.anchorDate,
        fmtNum(p.closes[Math.round((toMs(path.anchorDate) - toMs(p.start)) / DAY_MS)]),
        ...(preset.pre > 0 ? [multPct(path.points[0].day <= -preset.pre ? path.points[0].value : null)] : []),
        lo ? `${multPct(lo.value)} (${dayLabel(lo.day)}, ${addDays(path.anchorDate, lo.day)})` : "n/a",
        hi ? `${multPct(hi.value)} (${dayLabel(hi.day)})` : "n/a",
        ...horizons.map((h) => multPct(at(path.points, h))),
        path.truncated ? `${multPct(lastPt.value)} now` : "-",
      ]);
    }
    lines.push(
      ...table(
        ["anchor", "date", "anchor close", ...(preset.pre > 0 ? [dayLabel(-preset.pre)] : []), "low after (day, date)", "high after (day)", ...horizons.map((h) => `+${h}d`), "latest"],
        rows,
      ),
    );
    if (finished.length) {
      // The chart's average is the arithmetic mean of the multiples.
      const avgAt = (day: number) => {
        const vals = finished.map((pts) => at(pts, day)).filter((v): v is number => v !== null);
        return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
      };
      let avg = `arithmetic average of finished episodes (n=${finished.length}): ${horizons.map((h) => `+${h}d ${multPct(avgAt(h))}`).join(" · ")}`;
      if (live) avg += ` · at ${dayLabel(live.today)} ${multPct(avgAt(live.today))} vs ${live.label} ${multPct(live.now)}`;
      lines.push(avg);
      if (level.points > 0 && level.detailAll) {
        const step = Math.max(1, Math.round((preset.pre + preset.post) / 12));
        const days: number[] = [];
        for (let d = -preset.pre; d <= preset.post; d += step) days.push(d);
        lines.push(`  average path: ${days.map((d) => `${dayLabel(d)} ${multPct(avgAt(d))}`).join("; ")}`);
      }
    }
  }
  return lines;
}

function statTableLines(p: StatTableProps): string[] {
  return [
    ...(p.caption ? [`table note: ${p.caption}`] : []),
    ...table(
      p.columns.map((c) => c.label),
      p.rows.map((r) => {
        const cells = r.cells.map((c) => c || "-");
        // The page highlights the current or in-progress entry.
        if (r.highlight && cells.length) cells[cells.length - 1] += " (highlighted: current)";
        return cells;
      }),
    ),
  ];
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
      const rows = block.props.rows;
      const fields: { key: keyof (typeof rows)[number]; name: string }[] = [
        { key: "close", name: "close" },
        { key: "fair", name: "log-regression fair value" },
        { key: "bandLow", name: "regression band low" },
        { key: "bandHigh", name: "regression band high" },
        { key: "sma20w", name: "20W SMA" },
        { key: "ema21w", name: "21W EMA" },
        { key: "sma50w", name: "50W SMA" },
        { key: "sma200w", name: "200W SMA" },
      ];
      if (rows.some((r) => typeof r.realized === "number")) {
        fields.push({ key: "realized", name: "realized price (on-chain cost basis; overlay toggle)" });
      }
      const series = rowSeries(rows, fields);
      return [
        "chart: price with overlays (log scale)",
        ...series.flatMap((s) => describeSeries(s, level)),
        ...priceExtras(block.props, level),
      ];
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
    case "composite-risk":
      return compositeRiskLines(block.props, level);
    case "event-study":
      return eventStudyLines(block.props, level);
    case "cycle-phase-bars":
      return cyclePhaseBarsLines(block.props);
    case "cycle-drawdown":
      return cycleDrawdownLines(block.props);
    case "analogue":
      return analogueLines(block.props, level);
    case "stat-tiles":
      return block.props.tiles.map((t) => `${t.label}: ${t.value}${t.sub ? ` (${t.sub})` : ""}`);
    case "stat-table":
      return statTableLines(block.props);
    case "data-table": {
      const p = block.props;
      const cell = (v: string | number | null) => (v === null ? "—" : typeof v === "number" ? fmtNum(v) : v);
      return [
        `table${p.caption ? `: ${p.caption}` : ""} (${p.rows.length} rows)`,
        p.columns.join(" | "),
        ...p.rows.map((r) => r.map(cell).join(" | ")),
      ];
    }
    case "note":
      return [`note: ${block.props.text}`];
    case "heading":
      return [`## ${block.props.text}`];
    default: {
      // A new Block kind fails the type check here until it gets a digest.
      const unhandled: never = block;
      return [`(no digest for block kind ${(unhandled as Block).kind})`];
    }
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
