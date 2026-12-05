import fs from "node:fs";
import { priceRisk, priceAtRisk, riskAtPrice } from "scripts/lib/priceRisk";
const rows = JSON.parse(fs.readFileSync("data/raw/gold/daily.json","utf8")).rows;
for (const date of ["2026-11-23","2026-11-27"]) {
  const t = rows.filter((r:any)=>r.date<=date);
  const {risk, fit} = priceRisk("gold","commodity",t.map((r:any)=>r.date),t.map((r:any)=>r.close));
  console.log(date,"close",t[t.length-1].close,"risk",risk[risk.length-1]);
  console.log(" at ITC 3654.62:", riskAtPrice(fit!,3654.62));
  for (const r of [0,0.1,0.2,0.25,0.3,0.5,1]) console.log(" ladder",r,priceAtRisk(fit!,r).toFixed(2));
  console.log(" risk at 3000", riskAtPrice(fit!,3000));
}
