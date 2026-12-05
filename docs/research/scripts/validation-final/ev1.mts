import fs from "node:fs";
import path from "node:path";
const root = "~/Documents/Personal/Finance/burrito-itc";
const es = await import(path.join(root, "scripts/lib/eventStudy.ts"));
const { summarizeStudy, matchesFilter, valueAt } = es;
function study(asset: string, slug: string) {
  const f = JSON.parse(fs.readFileSync(path.join(root, "data/metrics", asset, "event-studies.json"), "utf8"));
  return { last: f.updatedThrough as string, s: f.studies[slug] };
}
function show(asset: string, slug: string, normDay: number, filterId: string | null, labels?: string[], probeDays: number[] = []) {
  const { last, s } = study(asset, slug);
  const f = filterId ? s.filters.find((x: any) => x.id === filterId) : undefined;
  const sum = summarizeStudy(s.windows, { normDay, post: s.post, lastDate: last,
    include: (w: any) => matchesFilter(w, f) && (!labels || labels.includes(w.label)) });
  console.log(`\n## ${asset} ${slug} norm=${normDay} filter=${filterId} (through ${last}) current=${JSON.stringify(sum.current)}`);
  for (const p of sum.paths) {
    const probes = probeDays.map((d) => `@${d}=${valueAt(p.points, d)}`).join(" ");
    const lastPt = p.points[p.points.length - 1];
    console.log(`  ${p.label} ${p.date} base=${(s.windows.find((w:any)=>w.label===p.label)||{}).baseDate} min=${p.stats.min}@${p.stats.minDay} last=${JSON.stringify(lastPt)} ${probes}`);
  }
  if (sum.averageStats) {
    const a = sum.averageStats;
    const probes = probeDays.map((d) => `@${d}=${sum.average.find((x: any) => x.day === d)?.mean}`).join(" ");
    console.log(`  AVG min=${a.min}@${a.minDay} max=${a.max}@${a.maxDay} ${probes}`);
  }
}
const mode = process.argv[2];
if (mode==="a") {
show("btc","roi-after-first-rate-hike",0,null,undefined,[5,259]);
show("btc","roi-after-september-midterm-hike",0,null,undefined,[124]);
show("btc","roi-around-ipo",-30,"mega",undefined,[-14,-4,0,11,18]);
show("btc","roi-around-government-shutdown",0,null,undefined,[-28,-11,16]);
show("btc","roi-around-government-shutdown",-30,null,undefined,[-28,-11,16]);
}
if (mode==="b") {
for (const n of [0,-60,-90]) show("btc","roi-around-thanksgiving",n,"midterm",undefined,[-60,-57,-9,-6,-1,0,1,22,23,48,49,60]);
for (const n of [-60]) show("ndx","roi-around-thanksgiving",n,null,["2018","2026"],[-6,-1,0,10,32]);
}
if (mode==="c") { show("btc","roi-around-ipo",-30,"mega",undefined,[-18,-14,0,11]); }
if (mode==="d") { for (const a of ["spx","ndx"]) show(a,"presidential-term-roi",0,"trump",undefined,[78,624,674,1158,1461]); 
 const f=JSON.parse(fs.readFileSync(path.join(root,"data/metrics/spx/event-studies.json"),"utf8")); console.log(f.studies["presidential-term-roi"].windows.map((w:any)=>w.label+" "+w.date+" base "+w.baseDate)); }
if (mode==="e") { show("btc","roi-around-thanksgiving",0,"midterm",undefined,[18,19,20,21,22,23,24,25,26]); }
