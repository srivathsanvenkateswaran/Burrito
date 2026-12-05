import { chartSpec } from "src/lib/chartSpec";
const [id, sym, ...slugs] = process.argv.slice(2);
const asset: any = { id, symbol: sym, name: sym, class: "crypto" };
import fs from "node:fs";
for (const s of slugs) {
  const spec: any = chartSpec(s, asset);
  fs.writeFileSync(`docs/research/scripts/validation-final/spec_${id}_${s}.json`, JSON.stringify(spec));
}
