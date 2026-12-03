import fs from "node:fs";
import { quantileFanParams, fanPredictor, daysBetween } from "scripts/lib/metrics";
const rows = JSON.parse(fs.readFileSync("data/raw/btc/daily.json", "utf8")).rows as { date: string; close: number }[];
const taus = [0.01, 0.1, 0.25, 0.5, 0.75, 0.95, 0.99];
const ben: Record<string, number[]> = { "2026-01-10": [55.11, 65.74, 77.69, 99.5, 120.17, 150.5, 183.61], "2026-11-30": [74.18, NaN, NaN, 130.35, NaN, NaN, 216.34] };
for (const [from, to] of [["2010-08-18", "2026-11-29"], ["2010-08-18", "2026-01-10"], ["2010-08-18", "2025-10-06"], ["2010-08-18", "2025-06-30"], ["2011-01-01", "2026-11-29"]]) {
  const r = rows.filter((x) => x.date >= from && x.date <= to);
  const days = r.map((x) => daysBetween("2009-01-03", x.date));
  const p = fanPredictor(quantileFanParams(days, r.map((x) => x.close), taus, 4000));
  for (const d of Object.keys(ben)) {
    const t = daysBetween("2009-01-03", d);
    console.log(`fit ${from}..${to} @${d}:`, taus.map((_, k) => (p(t, k) / 1000).toFixed(2)).join(" "), "| ben", ben[d].join(" "));
  }
}
