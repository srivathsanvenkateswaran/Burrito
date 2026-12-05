import fs from "node:fs";
import { monthEndCloses, monthlyTrend, spliceMonthly } from "../../../../../../../..scripts/lib/metals";
const R = "";
const daily = JSON.parse(fs.readFileSync(R + "data/raw/gold/daily.json", "utf8")).rows.filter((r: any) => r.date <= "2026-11-28");
const hist = JSON.parse(fs.readFileSync(R + "data/raw/gold/monthly-history.json", "utf8")).rows;
const variants: Record<string, any[]> = {
  dailyOnly: monthEndCloses(daily),
  splice: spliceMonthly(hist, monthEndCloses(daily)),
  wbOnly: hist,
};
for (const [k, months] of Object.entries(variants)) {
  const t = monthlyTrend(months);
  const pick = (m: string) => t.find((r) => r.month === m);
  console.log("==", k, "first", months[0].month, "n", months.length);
  for (const m of ["1974-12", "1975-01", "1976-08", "1976-09", "1980-01", "1980-09", "2008-02", "2008-03", "2011-08", "2011-09", "2025-12", "2026-01", "2026-02", "2026-03", "2026-10", "2026-11"]) {
    const r = pick(m);
    if (r) console.log(m, r.close.toFixed(1), "sma20", r.sma20?.toFixed(1), "ema21", r.ema21?.toFixed(1), "rsi14", r.rsi14?.toFixed(1));
  }
  const peaks = (s: string, e: string, f: (a: number, b: number) => boolean) => { let best: any = null; for (const r of t) if (r.month >= s && r.month <= e && r.rsi14 != null && (!best || f(r.rsi14, best.rsi14))) best = r; return best && `${best.month} ${best.rsi14.toFixed(1)}`; };
  console.log(" max RSI 1972-75", peaks("1972-01", "1975-12", (a, b) => a > b), " min RSI 1976", peaks("1976-01", "1977-06", (a, b) => a < b), " max 1978-80", peaks("1978-01", "1980-12", (a, b) => a > b), " max 2005-08", peaks("2005-01", "2008-12", (a, b) => a > b), " max 2009-11", peaks("2009-06", "2011-12", (a, b) => a > b), " max 2024-26", peaks("2024-01", "2026-11", (a, b) => a > b));
}
