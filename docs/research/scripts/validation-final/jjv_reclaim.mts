import fs from "node:fs";
import path from "node:path";
const root = "~/Documents/Personal/Finance/burrito-itc";
const C = await import(path.join(root, "src/lib/candles.ts"));
const W = await import(path.join(root, "src/lib/weeklyStats.ts"));
const rows = JSON.parse(fs.readFileSync(path.join(root, "data/raw/btc/daily.json"), "utf8")).rows;
const w = C.resample(C.dailyCandles(rows), "W");
const sma = C.smaOf(w.map((c: any) => c.close), 50);
const rec = W.reclaims(w, 50, 3);
for (const r of rec.filter((r: any) => ["2019","2023","2026"].some(y => r.date?.startsWith(y) || r.reclaimDate?.startsWith(y)))) console.log(JSON.stringify(r));
console.log(rec.length, Object.keys(rec[0] ?? {}));
const st = W.streaks(w);
console.log(JSON.stringify(st.filter((s: any)=>s.color==="red").slice(-6)));
console.log(JSON.stringify(st.filter((s: any)=>s.color==="red" && s.start?.startsWith("2022"))));
for (const d of ["2019-04-22","2019-04-29","2023-03-13","2026-09-14"]) {
  const i = w.findIndex((c: any) => c.date === d); if (i<0) {console.log('no',d);continue;}
  const c=w[i];
  for (const n of [4,8]) { const seg=w.slice(i+1,i+1+n); console.log(d,n,'maxClose/close',((Math.max(...seg.map((x:any)=>x.close))/c.close-1)*100).toFixed(1),'maxHigh/close',((Math.max(...seg.map((x:any)=>x.high))/c.close-1)*100).toFixed(1),'maxClose/sma',((Math.max(...seg.map((x:any)=>x.close))/sma[i]-1)*100).toFixed(1)); }
  console.log(d,'close',c.close,'sma50',sma[i]);
}
const last=w.slice(-8).map((c:any)=>[c.date,c.open,c.close,c.inProgress, sma[w.indexOf(c)]]); console.log(JSON.stringify(last));
