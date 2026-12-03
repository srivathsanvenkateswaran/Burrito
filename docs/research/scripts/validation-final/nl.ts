import fs from "node:fs";
import { netLiquidity } from "src/lib/macro";
import { loadFedAssets, loadFred } from "src/lib/data";
const cb = (id: string) => JSON.parse(fs.readFileSync(`data/raw/cbta/${id}.json`, "utf8")).rows;
const liq = netLiquidity({
  fed: loadFedAssets().rows, tga: loadFred("tga").rows, rrp: loadFred("on-rrp").rows,
  ecb: loadFred("ecb-assets").rows, boj: loadFred("boj-assets").rows,
  usdPerEur: loadFred("usd-per-eur").rows, jpyPerUsd: loadFred("jpy-per-usd").rows,
  pboc: cb("pboc"), cnyPerUsd: loadFred("cny-per-usd").rows, boe: cb("boe"), usdPerGbp: loadFred("usd-per-gbp").rows,
});
const peak = liq.reduce((a, b) => ((b.global ?? 0) > (a.global ?? 0) ? b : a), liq[0]);
console.log("peak", JSON.stringify(peak));
console.log("last", JSON.stringify(liq.at(-1)));
for (const d of ["2025-08-20","2022-01-05","2022-02-02"]) console.log(d, JSON.stringify(liq.find(r=>r.date>=d)));
const sub = liq.filter(r=>r.date>="2021-06-01"&&r.date<="2022-06-30"); console.log("2021-22 peak", JSON.stringify(sub.reduce((a,b)=>((b.global??0)>(a.global??0)?b:a))));
console.log(liq.slice(-4).map(r=>JSON.stringify(r)).join("\n"));
