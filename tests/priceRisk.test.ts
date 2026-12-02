import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  commodityPriceAtRisk,
  commodityRisk,
  maPriceAtRisk,
  maRisk,
  maRiskAsOf,
  maRiskParams,
  partialSma,
  priceAtRisk,
  priceRisk,
  quantile,
  riskAtPrice,
  riskLadder,
  RISK_WARM,
} from "../scripts/lib/priceRisk";

function isoDates(n: number, start = "2020-01-01"): string[] {
  const t0 = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(t0 + i * 86_400_000).toISOString().slice(0, 10));
}

/** Deterministic wavy series with a drift: enough structure for distinct extremes. */
function wavy(n: number): number[] {
  return Array.from({ length: n }, (_, i) => 100 * Math.exp(0.002 * i + 0.4 * Math.sin(i / 23) + 0.2 * Math.sin(i / 7)));
}

describe("partialSma", () => {
  test("uses the rows available until the window fills", () => {
    assert.deepEqual(partialSma([2, 4, 6, 8], 3), [2, 3, 4, 6]);
  });
});

describe("maRisk formula", () => {
  const closes = wavy(500);
  const dates = isoDates(500);
  const p = { k: 0.5, q: 0.8 };
  const { risk, fit } = maRisk(dates, closes, p);

  test("matches a hand computation of x, lo, u, hi", () => {
    const sma = partialSma(closes, 350);
    const x = closes.map((c, i) => c / sma[i]);
    const lo = Math.min(...x.slice(RISK_WARM));
    const u = x.map((v, i) => (v - lo) * Math.sqrt(i + 1));
    const hi = Math.max(...u.slice(RISK_WARM));
    assert.ok(fit);
    assert.ok(Math.abs(fit.lo - lo) < 1e-12);
    assert.ok(Math.abs(fit.hi - hi) < 1e-9);
    for (const i of [30, 100, 250, 499]) {
      assert.ok(Math.abs(risk[i]! - Math.pow(u[i] / hi, 0.8)) < 1e-12, `row ${i}`);
    }
  });

  test("warm-up rows are null and everything after is within [0, 1]", () => {
    for (let i = 0; i < RISK_WARM; i++) assert.equal(risk[i], null);
    for (let i = RISK_WARM; i < 500; i++) assert.ok(risk[i]! >= 0 && risk[i]! <= 1);
  });

  test("the series' own extremes read 0 and 1", () => {
    const vals = risk.slice(RISK_WARM) as number[];
    assert.ok(Math.abs(Math.max(...vals) - 1) < 1e-12);
    assert.equal(Math.min(...vals), 0);
  });

  test("a series of WARM rows or fewer has no fit", () => {
    const short = maRisk(isoDates(RISK_WARM), closes.slice(0, RISK_WARM), p);
    assert.equal(short.fit, null);
    assert.ok(short.risk.every((v) => v === null));
  });

  test("an origin date switches T to calendar days since it, plus one", () => {
    const a = maRisk(dates, closes, { k: 1, q: 1, origin: "2019-12-31" });
    const b = maRisk(dates, closes, { k: 1, q: 1 });
    // origin one day before the first row: T = index + 2, a different weight than index + 1
    assert.notEqual(a.fit!.hi, b.fit!.hi);
    assert.equal(a.fit!.tLast, 501);
    assert.equal(b.fit!.tLast, 500);
  });
});

describe("price at risk", () => {
  const closes = wavy(600);
  const dates = isoDates(600);
  for (const p of [
    { k: 0.83, q: 0.52, origin: "2019-06-01" },
    { k: 0, q: 0.52 },
    { k: 0.1, q: 1.25 },
  ]) {
    test(`round-trips the last row (k=${p.k}, q=${p.q})`, () => {
      const { risk, fit } = maRisk(dates, closes, p);
      const last = risk[599]!;
      assert.ok(Math.abs(maPriceAtRisk(fit!, last) - closes[599]) / closes[599] < 1e-9);
      assert.ok(Math.abs(riskAtPrice(fit!, closes[599]) - last) < 1e-9);
    });
  }

  test("risk 0 is the price at the historical minimum extension; price rises with risk", () => {
    const { fit } = maRisk(dates, closes, { k: 0.1, q: 1.25 });
    assert.ok(Math.abs(priceAtRisk(fit!, 0) - fit!.smaLast * fit!.lo) < 1e-9);
    const ladder = riskLadder(fit!);
    assert.equal(ladder.length, 11);
    for (let i = 1; i < ladder.length; i++) assert.ok(ladder[i].price > ladder[i - 1].price);
  });
});

describe("no-look-ahead variant", () => {
  const closes = wavy(700);
  const dates = isoDates(700);
  const p = { k: 0.3, q: 0.6 };

  test("equals the full-history series once both extremes are set", () => {
    // Extremes of the full series sit before the last 100 rows only if we
    // build it so: append a decline then a recovery that stays inside them.
    const full = maRisk(dates, closes, p);
    const asOf = maRiskAsOf(dates, closes, p);
    const x = closes.map((c, i) => c / partialSma(closes, 350)[i]);
    const loIdx = x.indexOf(Math.min(...x.slice(RISK_WARM)));
    const w = closes.map((_, i) => Math.pow(i + 1, p.k));
    const u = x.map((v, i) => (v - full.fit!.lo) * w[i]);
    const hiIdx = u.indexOf(Math.max(...u.slice(RISK_WARM)));
    const settled = Math.max(loIdx, hiIdx);
    for (let i = settled; i < 700; i++) {
      assert.ok(Math.abs(asOf[i]! - full.risk[i]!) < 1e-12, `row ${i}`);
    }
  });

  test("never sees the future: truncating the series leaves earlier values unchanged", () => {
    const a = maRiskAsOf(dates, closes, p);
    const b = maRiskAsOf(dates.slice(0, 400), closes.slice(0, 400), p);
    for (let i = 0; i < 400; i++) assert.equal(a[i], b[i]);
  });

  test("full-history values do change when the series is truncated", () => {
    const a = maRisk(dates, closes, p).risk;
    const b = maRisk(dates.slice(0, 400), closes.slice(0, 400), p).risk;
    assert.ok(a.some((v, i) => i < 400 && v !== b[i]));
  });
});

describe("commodityRisk", () => {
  const closes = wavy(1500);

  test("gold uses the fixed bounds and the knot formula", () => {
    const { risk, fit } = commodityRisk("gold", closes);
    assert.equal(fit!.lo, -0.425);
    assert.equal(fit!.hi, 0.575);
    const i = 1400;
    const s1 = partialSma(closes, 1000)[i];
    const s2 = partialSma(closes, 150)[i];
    const x = Math.log(closes[i] / s1) + 1.3 * Math.min(0, Math.log(closes[i] / s2));
    assert.ok(Math.abs(risk[i]! - Math.min(1, Math.max(0, (x + 0.425) / 1))) < 1e-12);
  });

  test("other commodities use the 0.75th and 93rd percentiles from row 1000", () => {
    const { fit } = commodityRisk("silver", closes);
    const s1 = partialSma(closes, 1000);
    const s2 = partialSma(closes, 150);
    const x = closes.map((c, i) => Math.log(c / s1[i]) + 1.3 * Math.min(0, Math.log(c / s2[i])));
    assert.ok(Math.abs(fit!.lo - quantile(x.slice(1000), 0.0075)) < 1e-12);
    assert.ok(Math.abs(fit!.hi - quantile(x.slice(1000), 0.93)) < 1e-12);
  });

  test("a shorter series falls back to rows from WARM on", () => {
    const short = closes.slice(0, 900);
    const { fit } = commodityRisk("silver", short);
    const s1 = partialSma(short, 1000);
    const s2 = partialSma(short, 150);
    const x = short.map((c, i) => Math.log(c / s1[i]) + 1.3 * Math.min(0, Math.log(c / s2[i])));
    assert.ok(Math.abs(fit!.hi - quantile(x.slice(RISK_WARM), 0.93)) < 1e-12);
  });

  test("price at risk inverts the piecewise-linear x on both sides of the knot", () => {
    const { fit } = commodityRisk("gold", closes);
    for (const r of [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1]) {
      const p = commodityPriceAtRisk(fit!, r);
      assert.ok(Math.abs(riskAtPrice(fit!, p) - r) < 1e-9, `r=${r}`);
    }
    const ladder = riskLadder(fit!);
    for (let i = 1; i < ladder.length; i++) assert.ok(ladder[i].price > ladder[i - 1].price);
  });

  test("round-trips the last row when it is unclamped", () => {
    // truncate to the first length whose last reading sits strictly inside (0, 1)
    let n = 1100;
    while (n < 1500) {
      const r = commodityRisk("gold", closes.slice(0, n)).risk[n - 1]!;
      if (r > 0.05 && r < 0.95) break;
      n++;
    }
    const { risk, fit } = commodityRisk("gold", closes.slice(0, n));
    const last = risk[n - 1]!;
    assert.ok(last > 0 && last < 1);
    assert.ok(Math.abs(commodityPriceAtRisk(fit!, last) - closes[n - 1]) / closes[n - 1] < 1e-9);
  });
});

describe("priceRisk dispatch", () => {
  test("parameters per class", () => {
    assert.deepEqual(maRiskParams("btc", "crypto"), { k: 0.83, q: 0.52, origin: "2010-07-17" });
    assert.deepEqual(maRiskParams("eth", "crypto"), { k: 0, q: 0.52 });
    assert.deepEqual(maRiskParams("spx", "index"), { k: 0.1, q: 1.25 });
    assert.deepEqual(maRiskParams("aapl", "equity"), { k: 0.1, q: 1.25 });
    assert.deepEqual(maRiskParams("dxy", "fx"), { k: 0, q: 0.52 });
    assert.equal(maRiskParams("gold", "commodity"), null);
    assert.equal(maRiskParams("usdt", "stablecoin"), null);
  });

  test("stablecoins get no risk, commodities go to the commodity model", () => {
    const closes = wavy(1200);
    const dates = isoDates(1200);
    assert.ok(priceRisk("usdt", "stablecoin", dates, closes).risk.every((v) => v === null));
    assert.equal(priceRisk("gold", "commodity", dates, closes).fit!.kind, "commodity");
    assert.equal(priceRisk("dxy", "fx", dates, closes).fit!.kind, "ma");
  });
});
