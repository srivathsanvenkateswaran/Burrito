import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  asOf,
  changeOverDays,
  monthlyMean,
  monthlyMoves,
  netLiquidity,
  rateMoves,
  ratio,
  recessionBands,
  recessionRisk,
  sahm,
  type Row,
} from "../src/lib/macro";
import { parseFredCsv } from "../scripts/lib/fred";

const months = (start: string, values: number[]): Row[] => {
  const [y0, m0] = start.split("-").map(Number);
  return values.map((value, i) => {
    const y = y0 + Math.floor((m0 - 1 + i) / 12);
    const m = ((m0 - 1 + i) % 12) + 1;
    return { date: `${y}-${String(m).padStart(2, "0")}-01`, value };
  });
};

describe("parseFredCsv", () => {
  test("skips blank and '.' observations and handles CRLF", () => {
    const csv = "observation_date,X\n2020-01-01,1.5\n2020-01-02,\n2020-01-03,.\r\n2020-01-06,2\n";
    assert.deepEqual(parseFredCsv(csv), [
      { date: "2020-01-01", value: 1.5 },
      { date: "2020-01-06", value: 2 },
    ]);
  });
});

describe("asOf", () => {
  test("returns the last value on or before the date, null before the first", () => {
    const f = asOf([
      { date: "2024-01-03", value: 1 },
      { date: "2024-01-10", value: 2 },
    ]);
    assert.equal(f("2024-01-02"), null);
    assert.equal(f("2024-01-03"), 1);
    assert.equal(f("2024-01-09"), 1);
    assert.equal(f("2030-01-01"), 2);
  });
});

describe("netLiquidity", () => {
  test("Fed − TGA − RRP, plus ECB and BoJ in USD once they exist", () => {
    const rows = netLiquidity({
      fed: [
        { date: "2024-01-03", value: 7700 }, // $B
        { date: "2024-01-10", value: 7650 },
      ],
      tga: [{ date: "2024-01-03", value: 750_000 }], // $M → 750 $B
      rrp: [
        { date: "2024-01-02", value: 650 },
        { date: "2024-01-10", value: 600 },
      ],
      ecb: [{ date: "2024-01-05", value: 7_000_000 }], // €M × 1.1 → 7,700 $B
      boj: [{ date: "2023-12-01", value: 7_500_000 }], // ¥100M → ¥7.5e14 / 150 = 5,000 $B
      usdPerEur: [{ date: "2024-01-02", value: 1.1 }],
      jpyPerUsd: [{ date: "2024-01-02", value: 150 }],
    });
    assert.deepEqual(rows, [
      { date: "2024-01-03", us: 6.3, global: null, ecb: null, boj: 5 }, // 7700 − 750 − 650; ECB not yet reported
      { date: "2024-01-10", us: 6.3, global: 19, ecb: 7.7, boj: 5 }, // 7650 − 750 − 600 = 6300; + 7700 + 5000
    ]);
  });

  test("adds PBoC (CNY bn ÷ CNY/USD) and BoE (GBP bn × USD/GBP) when supplied", () => {
    const rows = netLiquidity({
      fed: [{ date: "2024-02-07", value: 7650 }],
      tga: [{ date: "2024-01-03", value: 750_000 }],
      rrp: [{ date: "2024-01-10", value: 600 }],
      ecb: [{ date: "2024-01-05", value: 7_000_000 }],
      boj: [{ date: "2023-12-01", value: 7_500_000 }],
      usdPerEur: [{ date: "2024-01-02", value: 1.1 }],
      jpyPerUsd: [{ date: "2024-01-02", value: 150 }],
      pboc: [{ date: "2023-12-31", value: 43_000 }], // ÷ 7.2 → 5,972.2 $B
      cnyPerUsd: [{ date: "2024-02-06", value: 7.2 }],
      boe: [{ date: "2024-01-31", value: 800 }], // × 1.25 → 1,000 $B
      usdPerGbp: [{ date: "2024-02-06", value: 1.25 }],
    });
    assert.deepEqual(rows, [
      // 6300 + 7700 + 5000 + 5972.2 + 1000 = 25,972.2 $B
      { date: "2024-02-07", us: 6.3, global: 25.972, ecb: 7.7, boj: 5, pboc: 5.972, boe: 1 },
    ]);
  });

  test("drops Fed dates before the TGA or RRP exist", () => {
    const rows = netLiquidity({
      fed: [{ date: "2002-12-18", value: 700 }],
      tga: [{ date: "2002-12-18", value: 5000 }],
      rrp: [{ date: "2003-02-07", value: 10 }],
      ecb: [],
      boj: [],
      usdPerEur: [],
      jpyPerUsd: [],
    });
    assert.deepEqual(rows, []);
  });
});

describe("changeOverDays", () => {
  test("compares against the value in force 365 days earlier", () => {
    const out = changeOverDays([
      { date: "2023-01-04", value: 100 },
      { date: "2023-06-01", value: null },
      { date: "2024-01-03", value: 110 }, // 2023-01-03 is before the first point
      { date: "2024-01-10", value: 120 }, // vs 2023-01-10 → 100
    ]);
    assert.deepEqual(out, [
      { date: "2023-01-04", value: null },
      { date: "2023-06-01", value: null },
      { date: "2024-01-03", value: null },
      { date: "2024-01-10", value: 20 },
    ]);
  });
});

describe("ratio", () => {
  test("divides by the as-of denominator and gaps non-positive ones", () => {
    const out = ratio(
      [
        { date: "2020-01-01", value: 1 }, // before the denominator starts: dropped
        { date: "2020-01-02", value: 100 },
        { date: "2020-01-03", value: 200 },
        { date: "2020-01-04", value: 300 },
      ],
      [
        { date: "2020-01-02", value: 50 },
        { date: "2020-01-03", value: -1 },
      ],
    );
    assert.deepEqual(out, [
      { date: "2020-01-02", value: 2 },
      { date: "2020-01-03", value: null },
      { date: "2020-01-04", value: null },
    ]);
  });
});

describe("recessionBands", () => {
  const usrec = months("2020-01", [0, 1, 1, 0, 1]);
  test("one band per run of 1s, exclusive end; an open run ends a month after the data", () => {
    assert.deepEqual(recessionBands(usrec), [
      { from: "2020-02-01", to: "2020-04-01" },
      { from: "2020-05-01", to: "2020-06-01" },
    ]);
  });
  test("bands ending on or before `from` are dropped", () => {
    assert.deepEqual(recessionBands(usrec, "2020-04-01"), [{ from: "2020-05-01", to: "2020-06-01" }]);
  });
  test("an open run in December rolls into January", () => {
    assert.deepEqual(recessionBands(months("2020-11", [0, 1])), [{ from: "2020-12-01", to: "2021-01-01" }]);
  });
});

describe("rateMoves / monthlyMoves", () => {
  test("rateMoves lists each change in a step series", () => {
    const target = [5, 5, 5.25, 5.25, 5].map((value, i) => ({ date: `2023-01-0${i + 1}`, value }));
    assert.deepEqual(rateMoves(target), [
      { date: "2023-01-03", change: 0.25 },
      { date: "2023-01-05", change: -0.25 },
    ]);
  });

  test("monthlyMoves nets moves per month, flags direction changes, drops net-zero months", () => {
    const out = monthlyMoves([
      { date: "2020-03-03", change: -0.5 },
      { date: "2020-03-15", change: -1 },
      { date: "2022-03-17", change: 0.25 },
      { date: "2022-05-05", change: 0.5 },
      { date: "2022-06-16", change: 0.75 },
      { date: "2023-01-05", change: 0.25 },
      { date: "2023-01-20", change: -0.25 },
    ]);
    assert.deepEqual(out, [
      { month: "2020-03-01", change: -1.5, turn: false },
      { month: "2022-03-01", change: 0.25, turn: true },
      { month: "2022-05-01", change: 0.5, turn: false },
      { month: "2022-06-01", change: 0.75, turn: false },
    ]);
  });
});

describe("monthlyMean", () => {
  test("averages observations within each calendar month", () => {
    assert.deepEqual(
      monthlyMean([
        { date: "2024-01-03", value: 1 },
        { date: "2024-01-10", value: 3 },
        { date: "2024-02-07", value: 5 },
      ]),
      [
        { date: "2024-01-01", value: 2 },
        { date: "2024-02-01", value: 5 },
      ],
    );
  });
});

describe("sahm", () => {
  test("3-month average minus the lowest 3-month average of the prior 12 months", () => {
    // 13 months at 4.0, then 4.3, 4.6, 4.9 (months 13–15).
    const unrate = months("2020-01", [...Array(13).fill(4), 4.3, 4.6, 4.9]);
    // Month 14: avg(4.0, 4.3, 4.6) = 4.3, prior low 4.0 → 0.3.
    // Month 15: avg(4.3, 4.6, 4.9) = 4.6, prior low 4.0 → 0.6.
    assert.deepEqual(sahm(unrate), [
      { date: "2021-03-01", value: 0.3 },
      { date: "2021-04-01", value: 0.6 },
    ]);
  });
});

describe("recessionRisk", () => {
  test("equal-weight mean of four capped component scores", () => {
    const out = recessionRisk({
      // 9 positive months then 3 inverted → 3/12 = 0.25
      t10y3m: months("2000-01", [...Array(9).fill(1), -0.2, -0.2, -0.2]),
      // flat 4.0 for 23 months, then 4.6 → avg3 4.2 − 4.0 = 0.2 → 0.2 / 0.5 = 0.4
      unrate: months("1999-01", [...Array(23).fill(4), 4.6]),
      // 11 months at 200, then 230 → 15% above the 12-month low → 0.15 / 0.2 = 0.75
      icsa: months("2000-01", [...Array(11).fill(200), 230]),
      // 0.25 / 0.5 = 0.5
      nfci: months("2000-01", [...Array(11).fill(-0.5), 0.25]),
    });
    assert.deepEqual(out, [
      {
        date: "2000-12-01",
        composite: 0.475, // (0.25 + 0.4 + 0.75 + 0.5) / 4
        curve: 0.25,
        sahm: 0.4,
        claims: 0.75,
        nfci: 0.5,
      },
    ]);
  });

  test("scores are capped at 0 and 1", () => {
    const [row] = recessionRisk({
      t10y3m: months("2000-01", Array(12).fill(-1)),
      unrate: months("1999-01", [...Array(23).fill(4), 6]),
      icsa: months("2000-01", [...Array(11).fill(200), 400]),
      nfci: months("2000-01", Array(12).fill(-2)),
    });
    assert.deepEqual(row, { date: "2000-12-01", composite: 0.75, curve: 1, sahm: 1, claims: 1, nfci: 0 });
  });
});
