import fs from "node:fs";
const R="";
import { monthEndCloses, monthlyTrend, spliceMonthly } from "scripts/lib/metals";
const daily = JSON.parse(fs.readFileSync(R+"data/raw/gold/daily.json","utf8")).rows.filter((r:any)=>r.date<="2026-11-27");
const hist = JSON.parse(fs.readFileSync(R+"data/raw/gold/monthly-history.json","utf8")).rows;
const months = spliceMonthly(hist, monthEndCloses(daily));
const t = monthlyTrend(months);
console.log("first",months[0]);
for (const m of ["1973-06","1974-12","1976-08","1980-01","2008-02","2011-08","2026-01","2026-02","2026-03","2026-10","2026-11"]) { const r=t.find(x=>x.month===m); if(r) console.log(m,r.close.toFixed(1),r.sma20?.toFixed(1),r.ema21?.toFixed(1),r.rsi14?.toFixed(1)); }
const pk=(s:string,e:string,f:(a:number,b:number)=>boolean)=>{let b:any=null;for(const r of t) if(r.month>=s&&r.month<=e&&r.rsi14!=null&&(!b||f(r.rsi14,b.rsi14)))b=r;return b&&`${b.month} ${b.rsi14.toFixed(1)}`};
console.log("max 1972-75",pk("1972-01","1975-12",(a,b)=>a>b),"min 1976",pk("1976-01","1977-06",(a,b)=>a<b),"max78-80",pk("1978-01","1980-12",(a,b)=>a>b),"max05-08",pk("2005-01","2008-12",(a,b)=>a>b),"max09-11",pk("2009-06","2011-12",(a,b)=>a>b),"max24-26",pk("2024-01","2026-11",(a,b)=>a>b));
