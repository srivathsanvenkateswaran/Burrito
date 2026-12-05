import fs from "node:fs";
import { renormalize, valueAt } from "scripts/lib/eventStudy";
const [asset, slug, norm, ...rest] = process.argv.slice(2);
const root = fs.existsSync(`data/metrics/${asset}/event-studies.json`) ? "burrito-itc" : "burrito-metals";
const d = JSON.parse(fs.readFileSync(`~/Documents/Personal/Finance/${root}/data/metrics/${asset}/event-studies.json`, "utf8"));
const days = rest.map(Number);
for (const w of d.studies[slug].windows) {
  const p = renormalize(w.points, Number(norm));
  if (!p) continue;
  console.log(w.label.padEnd(22), w.date, w.baseDate, days.map((x) => `${x}:${valueAt(p, x)}`).join("  "));
}
