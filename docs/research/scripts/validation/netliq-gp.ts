import { netLiquidity } from "src/lib/macro";
import { loadFedAssets, loadFred } from "src/lib/data";
const liq = netLiquidity({
  fed: loadFedAssets().rows, tga: loadFred("tga").rows, rrp: loadFred("on-rrp").rows,
  ecb: loadFred("ecb-assets").rows, boj: loadFred("boj-assets").rows,
  usdPerEur: loadFred("usd-per-eur").rows, jpyPerUsd: loadFred("jpy-per-usd").rows,
});
const peak = liq.reduce((a, b) => ((b.global ?? 0) > (a.global ?? 0) ? b : a), liq[0]);
console.log("peak", peak);
for (const r of liq.filter((r) => r.date >= "2026-10-20" || (r.date>="2021-12-01" && r.date<="2022-04-01") || (r.date>="2018-01-01"&&r.date<="2018-02-10") || (r.date>="2019-08-01"&&r.date<="2019-09-20"))) console.log(r);
for (const r of liq.filter((r) => ["2025-08-20","2022-02-02","2022-01-05"].includes(r.date))) console.log("X", r);
