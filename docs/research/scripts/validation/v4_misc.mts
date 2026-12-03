// Run from burrito-itc: npx tsx v4_misc.mts
import fs from "node:fs";
import path from "node:path";
const root = "~/Documents/Personal/Finance/burrito-itc";
const C = await import(path.join(root, "src/lib/candles.ts"));
const WS = await import(path.join(root, "src/lib/weeklyStats.ts"));
const raw = (a: string) => JSON.parse(fs.readFileSync(path.join(root, "data/raw", a, "daily.json"), "utf8")).rows as any[];

const btc = raw("btc");
const daily = C.dailyCandles(btc);
const weekly = C.resample(daily, "W");
const closes = weekly.map((c: any) => c.close);
const s50 = C.smaOf(closes, 50);
const s20 = C.smaOf(closes, 20);
console.log("## BTC weekly candles (Mon-labelled) Sep..Dec 2026 + 50W/20W SMA of weekly closes");
weekly.forEach((c: any, i: number) => {
  if (c.date >= "2026-08-24")
    console.log(`  ${c.date}..${c.end} O=${c.open} H=${c.high} L=${c.low} C=${c.close} ${WS.candleColor(c)} sma50w=${s50[i]?.toFixed(0)} sma20w=${s20[i]?.toFixed(0)}`);
});
// daily-based 350/140-day SMA on dates
const dcl = btc.map((r) => r.close);
const sma = (n: number, i: number) => dcl.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n;
for (const d of ["2026-11-02", "2026-11-09", "2026-11-10", "2026-11-11", "2026-11-16"]) {
  const i = btc.findIndex((r) => r.date === d);
  console.log(`  daily ${d} close=${dcl[i]} sma350d=${sma(350, i).toFixed(0)} sma140d=${sma(140, i).toFixed(0)}`);
}
console.log("## streaks 2022 and 2026");
for (const s of WS.streaks(weekly)) if (s.color === "red" && (s.start >= "2022-01-01" && s.start <= "2022-12-31" || s.start >= "2026-01-01") && s.weeks >= 3) console.log("  ", JSON.stringify(s));
console.log("## reclaims of 50W (minBelow 1..4)");
for (const r of WS.reclaims(weekly, 50, 3)) if (r.date >= "2015-01-01") console.log("  ", JSON.stringify(r));
// weekly closes 2019, 2023, 2026 around reclaim
// 2018 summer low and 2026 summer low
const lowIn = (from: string, to: string, key = "low") => {
  const rows = btc.filter((r) => r.date >= from && r.date <= to);
  const m = rows.reduce((a, b) => (b[key] < a[key] ? b : a));
  return `${m.date} ${key}=${m[key]}`;
};
console.log("## 2018 summer low", lowIn("2018-06-01", "2018-08-31"), lowIn("2018-06-01", "2018-08-31", "close"));
console.log("## 2026 summer low", lowIn("2026-06-01", "2026-08-31"), lowIn("2026-06-01", "2026-08-31", "close"));
console.log("## 2026 Feb low", lowIn("2026-01-15", "2026-03-15"), lowIn("2026-01-15", "2026-03-15", "close"));
console.log("## BTC May 2026 high", lowIn("2026-04-15", "2026-06-15", "close"));
const hi = (rows: any[], from: string, to: string, key = "close") => {
  const r = rows.filter((x) => x.date >= from && x.date <= to);
  return r.reduce((a, b) => (b[key] > a[key] ? b : a));
};
console.log("  May 2026 high close", JSON.stringify(hi(btc, "2026-04-15", "2026-06-15")), "high", JSON.stringify(hi(btc, "2026-04-15", "2026-06-15", "high")));
console.log("  Sep-Oct 2026 high", JSON.stringify(hi(btc, "2026-08-15", "2026-11-01")), JSON.stringify(hi(btc, "2026-08-15", "2026-11-01", "high")));
// BTC prices around video dates
for (const d of ["2026-11-10", "2026-11-11", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26"]) {
  const r = btc.find((x) => x.date === d);
  console.log(`  btc ${d} O=${r?.open} H=${r?.high} L=${r?.low} C=${r?.close}`);
}

// drawdowns of SPX/NDX in midterm Q4 from local prior high
for (const a of ["spx", "ndx"]) {
  const rows = raw(a);
  for (const y of [2014, 2018, 2022, 2026]) {
    // peak: max close Jul 1..Dec 31 before the trough; trough: min close Sep..Dec (or Jan next)
    const win = rows.filter((r) => r.date >= `${y}-07-01` && r.date <= `${y}-12-31`);
    let peak = win[0], best = { dd: 0, peak: win[0], trough: win[0] };
    for (const r of win) {
      if (r.close > peak.close) peak = r;
      const dd = r.close / peak.close - 1;
      if (dd < best.dd) best = { dd, peak, trough: r };
    }
    console.log(`## ${a} ${y} H2 max DD close-to-close ${(best.dd * 100).toFixed(2)}% peak ${best.peak.date} ${best.peak.close} trough ${best.trough.date} ${best.trough.close}`);
  }
  const last = rows[rows.length - 1];
  const ath = rows.reduce((m, r) => (r.close > m.close ? r : m));
  console.log(`  ${a} last ${last.date} ${last.close} ATH close ${ath.date} ${ath.close} dd=${((last.close / ath.close - 1) * 100).toFixed(2)}%`);
  for (const d of ["2026-11-20", "2026-11-21", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"]) {
    const r = rows.find((x) => x.date === d);
    if (r) console.log(`  ${a} ${d} C=${r.close} dd-from-ATH=${((r.close / ath.close - 1) * 100).toFixed(2)}%`);
  }
}
// YTD ROI at dates (base = first close of year), and with prior-year last close
for (const a of ["spx", "ndx", "btc"]) {
  const rows = raw(a);
  for (const y of [2014, 2018, 2022, 2026]) {
    const yr = rows.filter((r) => r.date.startsWith(`${y}`));
    const prev = rows.filter((r) => r.date < `${y}-01-01`).at(-1);
    const at = (md: string) => yr.filter((r) => r.date.slice(5) <= md).at(-1);
    const out = ["03-31", "04-08", "06-30", "11-10", "11-20", "11-25", "12-24"].map((md) => {
      const r = at(md);
      return `${md}:${r ? ((r.close / yr[0].close - 1) * 100).toFixed(1) + "/" + (prev ? ((r.close / prev.close - 1) * 100).toFixed(1) : "-") : "-"}`;
    });
    const mn = yr.reduce((m, r) => (r.close < m.close ? r : m));
    console.log(`## ytd ${a} ${y} (firstclose/prevYearClose) ${out.join(" ")} min ${mn.date} ${((mn.close / yr[0].close - 1) * 100).toFixed(1)}%`);
  }
}
// dominance and stables
const agg = JSON.parse(fs.readFileSync(path.join(root, "data/metrics/mcap-aggregates.json"), "utf8")).rows as any[];
const pick = (d: string) => agg.find((r) => r.date === d);
for (const d of ["2025-06-01", "2025-07-01", "2025-08-01", "2026-05-15", "2026-11-01", "2026-11-10", "2026-11-11"]) {
  const r = pick(d);
  console.log(`  agg ${d} btcDom=${r?.btcDom} btcDomExStables=${r?.btcDomExStables} stables=${r?.stables}`);
}
const since = (from: string, key: string) => {
  const r = agg.filter((x) => x.date >= from && x.date <= "2026-11-11");
  return r.reduce((a, b) => (b[key] > a[key] ? b : a));
};
console.log("  max btcDomExStables since 2025-01-01:", JSON.stringify(since("2025-01-01", "btcDomExStables")).slice(0, 120));
const prior = agg.filter((x) => x.date < "2026-11-01" && x.btcDomExStables >= pick("2026-11-10")?.btcDomExStables).at(-1);
console.log("  last day before Nov 2026 with btcDomExStables >= 11-10 value:", prior?.date, prior?.btcDomExStables);
// stables lows 2026
const lowS = (from: string, to: string) => {
  const r = agg.filter((x) => x.date >= from && x.date <= to && x.stables != null);
  return r.reduce((a, b) => (b.stables < a.stables ? b : a));
};
for (const [f, t] of [["2026-01-01", "2026-03-31"], ["2026-06-01", "2026-09-15"], ["2026-10-01", "2026-11-11"]]) {
  const m = lowS(f, t);
  console.log(`  stables low ${f}..${t}: ${m.date} ${m.stables}`);
}
console.log("  stables high 2025-2026:", JSON.stringify(agg.filter(x=>x.date>='2025-06-01').reduce((a,b)=>b.stables>a.stables?b:a)).slice(0,90));
