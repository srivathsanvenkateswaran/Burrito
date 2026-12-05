import fs from "node:fs";
import path from "node:path";
const root = "~/Documents/Personal/Finance/burrito-itc";
const C = await import(path.join(root, "src/lib/candles.ts"));
const rows = JSON.parse(fs.readFileSync(path.join(root, "data/raw/btc/daily.json"), "utf8")).rows;
const w = C.resample(C.dailyCandles(rows), "W");
const sma = C.smaOf(w.map((c: any) => c.close), 50);
for (const d of ["2019-04-01", "2019-04-08", "2019-04-15", "2019-04-22", "2019-04-29", "2023-01-09", "2023-01-16", "2023-03-13", "2026-09-14"]) {
  const i = w.findIndex((c: any) => c.date === d);
  if (i < 0) continue;
  const c = w[i];
  const out: string[] = [];
  for (const n of [4, 8, 12]) {
    const seg = w.slice(i + 1, i + 1 + n);
    const mh = Math.max(...seg.map((x: any) => x.high));
    const mc = Math.max(...seg.map((x: any) => x.close));
    out.push(`${n}w: maxHigh/close ${((mh / c.close - 1) * 100).toFixed(1)}% maxClose/close ${((mc / c.close - 1) * 100).toFixed(1)}% maxHigh/sma ${((mh / sma[i] - 1) * 100).toFixed(1)}%`);
  }
  console.log(d, `close=${c.close} sma50w=${sma[i]?.toFixed(0)} above=${c.close > sma[i]}`, out.join(" | "));
}
