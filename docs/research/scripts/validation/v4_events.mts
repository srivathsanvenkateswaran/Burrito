// Run from burrito-itc: npx tsx <this file> [itcRoot]
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2] ?? "~/Documents/Personal/Finance/burrito-itc";
const es = await import(path.join(root, "scripts/lib/eventStudy.ts"));
const { summarizeStudy, matchesFilter, valueAt } = es;

function study(asset: string, slug: string) {
  const f = JSON.parse(fs.readFileSync(path.join(root, "data/metrics", asset, "event-studies.json"), "utf8"));
  return { last: f.updatedThrough as string, s: f.studies[slug] };
}

function localMins(avg: { day: number; mean: number }[], from: number) {
  const out: string[] = [];
  for (let i = 3; i < avg.length - 3; i++) {
    if (avg[i].day < from) continue;
    const w = avg.slice(i - 3, i + 4).map((a) => a.mean);
    if (avg[i].mean === Math.min(...w)) out.push(`d${avg[i].day}:${avg[i].mean}`);
  }
  return out.join(" ");
}

function show(asset: string, slug: string, normDay: number, filterId: string | null, labels?: string[], probeDays: number[] = []) {
  const { last, s } = study(asset, slug);
  const f = filterId ? s.filters.find((x: any) => x.id === filterId) : undefined;
  const sum = summarizeStudy(s.windows, {
    normDay,
    post: s.post,
    lastDate: last,
    include: (w: any) => matchesFilter(w, f) && (!labels || labels.includes(w.label)),
  });
  console.log(`\n## ${asset} ${slug} norm=${normDay} filter=${filterId} labels=${labels ?? "-"} (through ${last}) current=${JSON.stringify(sum.current)}`);
  for (const p of sum.paths) {
    const probes = probeDays.map((d) => `@${d}=${valueAt(p.points, d)}`).join(" ");
    const lastPt = p.points[p.points.length - 1];
    console.log(`  ${p.label} ${p.date} min=${p.stats.min}@${p.stats.minDay} max=${p.stats.max}@${p.stats.maxDay} last=${JSON.stringify(lastPt)} ${probes}`);
  }
  if (sum.averageStats) {
    const a = sum.averageStats;
    const probes = probeDays.map((d) => `@${d}=${sum.average.find((x: any) => x.day === d)?.mean}`).join(" ");
    console.log(`  AVG min=${a.min}@${a.minDay} max=${a.max}@${a.maxDay} ${probes}`);
    console.log(`  AVG local mins: ${localMins(sum.average, Math.min(0, normDay))}`);
  }
}

const P = [-60, -30, 0, 22, 48, 90];
// Thanksgiving, BTC midterm
for (const n of [0, -60, -90]) show("btc", "roi-around-thanksgiving", n, "midterm", undefined, [-60, -1, 0, 1, 22, 48]);
// Thanksgiving NDX 2018 vs 2026
for (const n of [0, -60]) show("ndx", "roi-around-thanksgiving", n, null, ["2018", "2026"], [-1, 0, 5, 10, 20]);
// first rate hike BTC
show("btc", "roi-after-first-rate-hike", 0, null, undefined, [30, 60, 90, 180, 365]);
// september midterm hike
show("btc", "roi-after-september-midterm-hike", 0, null, undefined, [30, 45, 60]);
// IPO
for (const a of ["spx", "btc", "ndx"]) for (const n of [-30, -60, 0]) show(a, "roi-around-ipo", n, "mega", undefined, [-30, -15, -1, 0]);
// presidential term
for (const a of ["spx", "ndx"]) show(a, "presidential-term-roi", 0, "trump", undefined, [670, 675, 680]);
