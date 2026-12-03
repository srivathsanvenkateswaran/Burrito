import fs from "node:fs";
import { priceRisk, riskAtPrice, maRiskParams } from "scripts/lib/priceRisk";
const R = "data";
const raw = (id: string) => JSON.parse(fs.readFileSync(`${R}/raw/${id}/daily.json`, "utf8")).rows as { date: string; close: number }[];
const through = (id: string, date: string) => { const r = raw(id).filter((x) => x.date <= date); return { dates: r.map((x) => x.date), closes: r.map((x) => x.close) }; };
const cls: Record<string, any> = { btc: "crypto", eth: "crypto", xrp: "crypto", bnb: "crypto", sol: "crypto", trx: "crypto", doge: "crypto", link: "crypto", spx: "index", dxy: "fx" };
const quote: Record<string, number> = { btc: 58117.17, eth: 1624.72, xrp: 0.9247, bnb: 71.82e9 / 131.5e6, sol: 41.696e9 / 592.9e6, trx: 28.09e9 / 95.0e9, doge: 9.07e9 / 157e9, link: 8.998, spx: 7355.16, dxy: 104.014 };
const ben: Record<string, number> = { btc: .380, eth: .472, xrp: .272, bnb: .295, sol: .327, trx: .541, doge: .057, link: .343, spx: .622, dxy: .783 };
for (const id of Object.keys(cls)) {
  const t = through(id, "2026-11-30");
  const pr = priceRisk(id, cls[id], t.dates, t.closes);
  const i = t.dates.length - 1;
  const close = pr.risk[i];
  const atq = pr.fit ? riskAtPrice(pr.fit, quote[id]) : null;
  console.log(id.padEnd(5), "ben", ben[id], "close", t.closes[i], "stored-close-risk", close, "quote", quote[id].toFixed(4), "risk@quote", atq === null ? null : +atq.toFixed(3), "d@quote", atq === null ? null : +(atq - ben[id]).toFixed(3));
}
// BTC history
for (const [d, b] of [["2026-11-30", .381], ["2026-10-30", .473], ["2025-11-30", .412], ["2022-11-30", .234]] as const) {
  const t = through("btc", d); const pr = priceRisk("btc", "crypto", t.dates, t.closes);
  const full = raw("btc"); const pf = priceRisk("btc", "crypto", full.map(x=>x.date), full.map(x=>x.close));
  const i = full.findIndex(x=>x.date===d);
  console.log("btc", d, "ben", b, "through-date model", pr.risk[pr.risk.length-1], "full-history model", pf.risk[i]);
}
