import fs from "node:fs";
const root="~/Documents/Personal/Finance/burrito-itc";
const { benchmarkRatio } = await import(root+"/src/lib/returnSpecs.ts");
const m=(a:string)=>JSON.parse(fs.readFileSync(`${root}/data/metrics/${a}/daily.json`,"utf8")).rows;
const common=benchmarkRatio(m("btc"),m("spx"));
console.log(common.length, common[0], common.at(-1));
const ye:Record<string,any>={};
for(const c of common) ye[c.date.slice(0,4)]=c;
const ys=Object.keys(ye).sort();
for(let i=1;i<ys.length;i++){const a=ye[ys[i-1]],b=ye[ys[i]]; console.log(ys[i],b.date,b.ratio.toFixed(4),((b.ratio/a.ratio-1)*100).toFixed(2), 'base',a.date)}
const at=(d:string)=>common.find((c:any)=>c.date===d);
for(const d of ["2026-11-29","2026-11-30","2026-12-01"]) console.log(d, at(d)?.ratio);
