import fs from "node:fs";
import { renormalize, valueAt } from "scripts/lib/eventStudy";
const d = JSON.parse(fs.readFileSync("data/metrics/btc/event-studies.json", "utf8"));
for (const w of d.studies["roi-around-ipo"].windows) {
  if (!["SpaceX", "Anthropic"].includes(w.label)) continue;
  const p = renormalize(w.points, -30)!;
  console.log(w.label, [-30, -29, -18, -8, 0, 9, 11].map((x) => `${x}:${valueAt(p, x)}`).join("  "));
}
