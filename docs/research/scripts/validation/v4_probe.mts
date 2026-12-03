// npx tsx v4_probe.mts <asset> <slug> <normDay> <label> <day> [<day>...]
import fs from "node:fs";
import path from "node:path";
const root = "~/Documents/Personal/Finance/burrito-itc";
const es = await import(path.join(root, "scripts/lib/eventStudy.ts"));
const [asset, slug, norm, ...rest] = process.argv.slice(2);
const f = JSON.parse(fs.readFileSync(path.join(root, "data/metrics", asset, "event-studies.json"), "utf8"));
const s = f.studies[slug];
const days = rest.filter((x) => /^-?\d+$/.test(x)).map(Number);
const labels = rest.filter((x) => !/^-?\d+$/.test(x));
for (const w of s.windows) {
  if (labels.length && !labels.includes(w.label)) continue;
  const p = es.renormalize(w.points, Number(norm));
  if (!p) continue;
  console.log(asset, slug, `norm=${norm}`, w.label, w.date, days.map((d) => `d${d}=${es.valueAt(p, d)}`).join(" "), "last", JSON.stringify(p.at(-1)));
}
