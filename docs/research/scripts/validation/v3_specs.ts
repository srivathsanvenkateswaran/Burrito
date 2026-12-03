import { chartSpec } from "src/lib/chartSpec";
const slugs = process.argv.slice(2);
const asset: any = { id: "btc", symbol: "BTC", name: "Bitcoin", class: "crypto" };
for (const s of slugs) {
  const spec = chartSpec(s, asset);
  const txt = JSON.stringify(spec, (k, v) => (k === "points" && Array.isArray(v) ? `[${v.length} pts, last ${JSON.stringify(v.at(-1))}]` : v));
  console.log("==", s, txt.slice(0, 6000));
}
