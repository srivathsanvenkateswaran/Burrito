import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  businessCycle,
  calibrate,
  coincidentRecessionRisk,
  cpiYoy,
  liquidityRisk,
  quarterlyToMonthly,
  recessionMonths,
  toMonthly,
  trailingMonths,
  yoyPct,
} from "../src/lib/macroRisk";
import { daysSinceGenesis, fitLogLogTrend, trendAt, trendRisk } from "../scripts/lib/totalTrend";
import { groupScores, monthsBefore, valueAsOf, type GroupInput } from "../src/lib/riskGroups";
import { monthEnd, parseCbtaCsv } from "../scripts/fetch-cbta";
import { rankInFeed, upsertRow } from "../scripts/fetch-app-rank";

const months = (start: string, values: number[]) => {
  const [y0, m0] = start.split("-").map(Number);
  return values.map((value, i) => {
    const t = y0 * 12 + (m0 - 1) + i;
    return { date: `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}-01`, value };
  });
};

describe("macroRisk helpers", () => {
  test("toMonthly mean/last, yoyPct, trailingMonths", () => {
    const m = toMonthly([
      { date: "2024-01-03", value: 1 },
      { date: "2024-01-20", value: 3 },
      { date: "2024-02-05", value: 5 },
    ]);
    assert.deepEqual([...m], [["2024-01-01", 2], ["2024-02-01", 5]]);
    assert.equal(toMonthly([{ date: "2024-01-03", value: 1 }, { date: "2024-01-20", value: 3 }], "last").get("2024-01-01"), 3);
    const y = yoyPct(new Map(months("2023-01", [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 110]).map((r) => [r.date, r.value])));
    assert.ok(Math.abs(y.get("2024-01-01")! - 10) < 1e-9);
    const t = trailingMonths(new Map(months("2024-01", [1, 2, 3, 4]).map((r) => [r.date, r.value])), 3);
    assert.deepEqual([...t], [["2024-03-01", 2], ["2024-04-01", 3]]);
  });

  test("quarterly values fill their quarter", () => {
    const m = quarterlyToMonthly([{ date: "2024-04-01", value: 7 }]);
    assert.deepEqual([...m.keys()], ["2024-04-01", "2024-05-01", "2024-06-01"]);
  });

  test("recessionMonths windows and calibrate", () => {
    const usrec = months("2020-01", [0, 0, 1, 1, 0, 0]);
    const { months: rec, windows } = recessionMonths(usrec);
    assert.deepEqual(windows, [["2020-03-01", "2020-05-01"]]);
    assert.ok(rec.has("2020-04-01") && !rec.has("2020-05-01"));
    // expansion signal 0..3 (90th pct = 2.7), recession peak 10
    const sig = new Map([
      ["2020-01-01", 0],
      ["2020-02-01", 1],
      ["2020-03-01", 4],
      ["2020-04-01", 10],
      ["2020-05-01", 2],
      ["2020-06-01", 3],
    ]);
    const cal = calibrate(sig, rec, windows)!;
    assert.ok(Math.abs(cal.floor - 2.7) < 1e-9);
    assert.equal(cal.ceiling, 10);
  });

  test("coincident recession risk: weighted category mean, rates at 0.2", () => {
    // Two years of data, one recession in month 18–19. Unemployment gap and the
    // curve drive employment and rates; with only those two categories the
    // summary is (emp·1 + rates·0.2) / 1.2.
    const n = 48;
    const unrate = months("2018-01", Array.from({ length: n }, (_, i) => (i >= 29 && i <= 31 ? 8 : 4)));
    const usrec = months("2018-01", Array.from({ length: n }, (_, i) => (i === 29 || i === 30 ? 1 : 0)));
    const curve = Array.from({ length: n * 30 }, (_, d) => {
      const date = new Date(Date.UTC(2018, 0, 1) + d * 86_400_000).toISOString().slice(0, 10);
      return { date, value: -0.5 };
    });
    const res = coincidentRecessionRisk({ unrate, t10y3m: curve }, usrec, "2018-01-01");
    const row = res.rows.find((r) => r.date === "2020-07-01")!;
    assert.equal(row.rates, 0.5);
    assert.equal(row.income, null);
    assert.ok(Math.abs(row.summary - (row.employment! + 0.2 * 0.5) / 1.2) < 1e-3);
  });

  test("liquidity risk rescales the mean of five min–max scores to 0–1", () => {
    const n = 30;
    const daily = (f: (i: number) => number) =>
      Array.from({ length: n * 30 }, (_, d) => ({
        date: new Date(Date.UTC(2010, 0, 1) + d * 86_400_000).toISOString().slice(0, 10),
        value: f(Math.floor(d / 30)),
      }));
    const ramp = (i: number) => i;
    const rows = liquidityRisk(
      {
        ffr: months("2010-01", Array.from({ length: n }, (_, i) => i)),
        dgs10: daily(ramp),
        dxy: daily(ramp),
        netLiquidity: daily((i) => 100 - i),
        ted: daily(ramp),
        sofr: [],
        iorb: [],
      },
      "2010-01-01",
      "2099-01-01",
    );
    assert.equal(Math.min(...rows.map((r) => r.risk)), 0);
    assert.equal(Math.max(...rows.map((r) => r.risk)), 1);
    assert.ok(rows.at(-1)!.risk > rows[0].risk);
    for (const r of rows) assert.ok(r.risk >= 0 && r.risk <= 1);
  });

  test("business cycle = (SPX ÷ UNRATE²) × FFR × CPI YoY ÷ M2, CPI gap carries the prior YoY", () => {
    const cpi = [...months("2024-01", [100, 100, 100]), ...months("2025-01", [110, 112, 113])].filter((r) => r.date !== "2024-02-01");
    // 2025-02 has no base month (2024-02 missing) so the lookup carries January's 10% forward
    assert.equal(cpiYoy(cpi).has("2025-02-01"), false);
    const rows = businessCycle({
      spx: [
        { date: "2025-01-31", value: 5000 },
        { date: "2025-02-28", value: 6000 },
      ],
      unrate: months("2025-01", [4, 5]),
      ffr: months("2025-01", [4, 4]),
      cpi,
      m2: months("2025-01", [20000, 20000]),
    });
    // Jan: 5000/16 × 4 × 10 / 20000 = 0.625; Feb: 6000/25 × 4 × 10 / 20000 = 0.48
    assert.equal(rows[0].value, 0.625);
    assert.equal(rows[1].value, 0.48);
  });
});

describe("totalTrend", () => {
  test("recovers an exact power law in days since genesis", () => {
    const pts = ["2014-01-01", "2016-06-01", "2020-01-01", "2024-01-01"].map((date) => ({
      date,
      value: Math.exp(-40 + 6 * Math.log(daysSinceGenesis(date))),
    }));
    const fit = fitLogLogTrend(pts);
    assert.ok(Math.abs(fit.b - 6) < 1e-9 && Math.abs(fit.a + 40) < 1e-6);
    assert.ok(Math.abs(trendAt(fit, "2024-01-01") / pts[3].value - 1) < 1e-9);
  });

  test("risk spans the residual range", () => {
    const pts = [
      { date: "2015-01-01", value: 1 },
      { date: "2016-01-01", value: 4 },
      { date: "2017-01-01", value: 2 },
      { date: "2018-01-01", value: 16 },
    ];
    const fit = fitLogLogTrend(pts);
    const risks = pts.map((p) => trendRisk(fit, p.date, p.value)!);
    assert.ok(Math.abs(Math.min(...risks)) < 1e-12);
    assert.ok(Math.abs(Math.max(...risks) - 1) < 1e-12);
  });
});

describe("riskGroups", () => {
  const inp = (group: GroupInput["group"], v: [string, number][], counted = true): GroupInput => ({
    key: Math.random().toString(),
    label: "x",
    group,
    counted,
    values: new Map(v),
  });
  test("as-of lookup, weightless inputs excluded, summary over groups with data", () => {
    const s = groupScores(
      [
        inp("price", [["2024-01-01", 0.2]]),
        inp("price", [["2024-01-03", 0.4]]),
        inp("price", [["2024-01-03", 1]], false),
        inp("onchain", [["2024-01-02", 0.6]]),
      ],
      "2024-01-03",
    );
    assert.ok(Math.abs(s.groups.price! - 0.3) < 1e-12);
    assert.equal(s.groups.social, null);
    assert.ok(Math.abs(s.summary! - 0.45) < 1e-12);
    assert.equal(valueAsOf(new Map([["2024-01-01", 1]]), "2024-01-20"), null);
  });
  test("monthsBefore clamps the day", () => {
    assert.equal(monthsBefore("2026-03-31", 1), "2026-02-28");
    assert.equal(monthsBefore("2026-11-29", 48), "2022-11-29");
  });
});

describe("fetchers", () => {
  test("BIS CSV: local-currency, untransformed rows dated month-end", () => {
    const csv = [
      "DATAFLOW,FREQ,REF_AREA,COMP_METHOD,UNIT_MEASURE,CURRENCY,TRANSFORMATION,TIME_PERIOD,OBS_VALUE",
      "x,M,CN,B,USD,_Z,N,2026-09,7532.2",
      "x,M,CN,B,XDC,CNY,B,2026-09,1.5",
      "x,M,CN,B,XDC,CNY,N,2026-09,50500.3",
      "x,M,CN,B,XDC,CNY,N,2026-08,50100",
    ].join("\n");
    assert.deepEqual(parseCbtaCsv(csv, "CNY"), [
      { date: "2026-08-31", value: 50100 },
      { date: "2026-09-30", value: 50500.3 },
    ]);
    assert.equal(monthEnd("2024-02"), "2024-02-29");
  });

  test("Apple RSS rank and daily upsert", () => {
    const feed = { feed: { entry: [{ id: { attributes: { "im:id": "1" } } }, { id: { attributes: { "im:id": "886427730" } } }] } };
    assert.equal(rankInFeed(feed, "886427730"), 2);
    assert.equal(rankInFeed(feed, "999"), null);
    assert.deepEqual(
      upsertRow(
        [
          { date: "2026-12-02", finance: 50, overall: null },
          { date: "2026-12-01", finance: 48, overall: null },
        ],
        { date: "2026-12-02", finance: 49, overall: null },
      ),
      [
        { date: "2026-12-01", finance: 48, overall: null },
        { date: "2026-12-02", finance: 49, overall: null },
      ],
    );
  });
});
