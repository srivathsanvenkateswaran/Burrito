/** Composites batch: Ben calibration points for composite and macro metrics. */
/**
 * Calibration against values read off the reference dashboard in the
 * validation videos (scratchpad/validation/*.md). Each check runs on the real
 * data files and asserts Burrito reproduces the published number within the
 * validator's tolerance. Batch-specific blocks are namespaced in `describe`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { recordCalibration } from "./helpers/calibration";
import { loadAssetDaily, loadFred, loadMcapAggregates, loadMetrics, loadOnchainBtc, loadOnchainRisk } from "../src/lib/data";
import { businessCycle } from "../src/lib/macroRisk";
import { macroSpec, loadLiquidityRisk, loadRecessionRisk } from "../src/lib/macroSpec";
import { groupScores, type GroupInput } from "../src/lib/riskGroups";
import { SKIP_NO_DB, loadRealData } from "./helpers/data";
import { readDatasetOrNull } from "../src/lib/store/sync";
import { fitTotalTrend, trendRisk } from "../scripts/lib/totalTrend";

const ready = loadRealData(["raw/", "metrics/btc/", "metrics/onchain-btc", "metrics/onchain-risk-btc", "metrics/mcap-aggregates"]);

const near = (actual: number | null | undefined, expected: number, tol: number, what: string) => {
  recordCalibration(__filename, what, actual, expected);
  assert.ok(typeof actual === "number", `${what}: no value`);
  assert.ok(Math.abs(actual - expected) <= tol, `${what}: ${actual} vs ${expected} (±${tol})`);
};

describe("composites: MVRV-Z uses σ(market cap)", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const z = new Map(loadOnchainBtc().rows.map((r) => [r.date, r.mvrvZ]));
  // 7XTLBzDzOHA (11-12 data), HNuV6mayKmk (11-17), 6EpZVnKKrOE (11-19)
  for (const [date, ben] of [
    ["2026-11-12", 0.565],
    ["2026-11-17", 0.37],
    ["2026-11-19", 0.274],
  ] as const)
    test(`${date} = ${ben}`, () => near(z.get(date), ben, 0.01, `MVRV-Z ${date}`));
});

describe("composites: on-chain risk inputs match the dashboard table", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const rows = new Map(loadOnchainRisk().rows.map((r) => [r.date, r]));
  // Dashboard input tables: 7XTL ("13 Nov" = 11-12 data), hj5y (11-13), HNu (11-17),
  // L62 (11-23), Kx7 (11-29 now, 10-29 1M, 2025-11-29 1Y, 2022-11-29 4Y).
  const TABLE: Record<string, Partial<Record<"puell" | "mvrv" | "mvrvZ" | "fees" | "mctc", number>>> = {
    "2026-11-12": { puell: 0.47, mvrv: 0.338, mvrvZ: 0.215, fees: 0, mctc: 0.142 },
    "2026-11-13": { puell: 0.446, mvrv: 0.309, mvrvZ: 0.194, fees: 0 },
    "2026-11-17": { puell: 0.48, mvrv: 0.294, mvrvZ: 0.184, fees: 0, mctc: 0.095 },
    "2026-11-23": { puell: 0.48, mvrv: 0.254, mvrvZ: 0.156, fees: 0, mctc: 0.049 },
    "2026-11-29": { puell: 0.432, mvrv: 0.24, mvrvZ: 0.146, fees: 0, mctc: 0.031 },
    "2026-10-29": { puell: 0.592, mvrv: 0.412, mvrvZ: 0.267, fees: 0, mctc: 0.221 },
    "2025-11-29": { puell: 0.446, mvrv: 0.483, mvrvZ: 0.343, fees: 0, mctc: 0.421 },
    "2022-11-29": { puell: 0.151, mvrv: 0.093, mvrvZ: 0.063, fees: 0.156, mctc: 0 },
  };
  for (const [date, inputs] of Object.entries(TABLE))
    test(date, () => {
      for (const [k, ben] of Object.entries(inputs)) near(rows.get(date)?.[k] as number, ben, 0.025, `${k} ${date}`);
    });

  test("five-input composite = the dashboard's mean of the same five inputs (±0.02)", () => {
    for (const [date, inputs] of Object.entries(TABLE)) {
      if (Object.keys(inputs).length < 5) continue;
      const benMean = Object.values(inputs).reduce((s, v) => s + v, 0) / 5;
      near(rows.get(date)?.risk as number, benMean, 0.02, `composite ${date}`);
    }
  });

  test("headline within 0.03 of the seven-input composite in Nov 2026", () => {
    // 0.217 (11-12), 0.188 (11-17), 0.165 (11-23), 0.151 (11-29)
    for (const [date, ben] of [
      ["2026-11-12", 0.217],
      ["2026-11-17", 0.188],
      ["2026-11-23", 0.165],
      ["2026-11-29", 0.151],
    ] as const)
      near(rows.get(date)?.risk as number, ben, 0.03, `on-chain risk ${date}`);
  });

  test("cycle lows read below 0.1", () => {
    for (const date of ["2011-11-18", "2015-01-14", "2018-12-15", "2022-11-21"])
      assert.ok((rows.get(date)?.risk as number) < 0.1, `${date}: ${rows.get(date)?.risk}`);
  });
});

describe("composites: short-term bubble risk is price ÷ 20W SMA", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("2026-11-29 = 0.815 (Ben, Kx7 notes)", () => {
    const r = loadMetrics("btc").rows.find((x) => x.date === "2026-11-29")!;
    near(r.close / r.sma20w!, 0.815, 0.005, "bubble ratio");
  });
});

describe("composites: total crypto market cap trendline risk", { skip: SKIP_NO_DB }, async () => {
  await ready;
  // Risk is scaled between the record low and high distance from trend, so a
  // later record (the 2026-12-04 crash) moves every past value. Each reading is
  // checked with the fit Ben's dashboard had on the day he showed it.
  const rows = loadMcapAggregates().rows;
  const totals = new Map(rows.map((r) => [r.date, r.total]));
  const btcMcap = readDatasetOrNull<{ rows: { date: string; mcap: number }[] }>("raw/mcap/btc")?.rows ?? [];
  const riskAsOf = (asOf: string, date: string) => {
    const { fit } = fitTotalTrend(btcMcap, rows, asOf);
    return trendRisk(fit, date, totals.get(date)!);
  };
  // Kx7 dashboard on 11-29: now / 1M / 1Y / 4Y; HNu dashboard on 11-17
  for (const [asOf, date, ben] of [
    ["2026-11-29", "2026-11-29", 0],
    ["2026-11-29", "2026-10-29", 0.066],
    ["2026-11-29", "2025-11-29", 0.217],
    ["2026-11-29", "2022-11-29", 0.223],
    ["2026-11-17", "2026-11-17", 0.008],
  ] as const)
    test(`${date} = ${ben} (as of ${asOf})`, () => near(riskAsOf(asOf, date), ben, 0.04, `trend risk ${date}`));
});

describe("composites: macro recession risk (coincident)", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const { rows } = loadRecessionRisk();
  const last = rows.at(-1)!;
  test("latest summary and categories near 0 (Ben 0.011; 0.006 / 0.018 / 0.010)", () => {
    near(last.summary, 0.011, 0.02, "summary");
    near(last.employment, 0.006, 0.02, "employment");
    near(last.income, 0.018, 0.02, "income");
    near(last.production, 0.01, 0.02, "production");
  });
  test("history from 1947 and every postwar recession lifts it above 0.3", () => {
    assert.equal(rows[0].date, "1947-01-01");
    for (const m of ["1949-10-01", "1954-04-01", "1958-04-01", "1975-01-01", "1982-08-01", "1991-03-01", "2001-11-01", "2009-03-01", "2020-04-01"])
      assert.ok(rows.find((r) => r.date === m)!.summary > 0.3, m);
  });
});

describe("composites: liquidity risk", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("latest month ≈ 0.892 (Ben, 2026-11)", () => {
    const rows = loadLiquidityRisk()!;
    near(rows.at(-1)!.risk, 0.892, 0.03, "liquidity risk");
  });
});

describe("composites: business cycle indicator", { skip: SKIP_NO_DB }, async () => {
  await ready;
  test("the chart plots the computed series", () => {
    const spec = macroSpec("business-cycles")!;
    const pts = (spec.blocks[1].props as { series: { points: { date: string; value: number | null }[] }[] }).series[0].points;
    assert.ok(pts.some((p) => p.date === "2026-11-01" && typeof p.value === "number"));
  });
  // Ben's November reading used October's macro prints: November's (UNRATE
  // 4.0%, out 2026-12-04) came later and moves the month by about 4%.
  test("Nov 2026 ≈ 0.270 (with the prints out in November)", () => {
    const before = (rows: { date: string; value: number }[]) => rows.filter((r) => r.date < "2026-11-01");
    const rows = businessCycle({
      spx: loadAssetDaily("spx").rows.map((r) => ({ date: r.date, value: r.close })),
      unrate: before(loadFred("unrate").rows),
      ffr: before(loadFred("ffr").rows),
      cpi: before(loadFred("cpi").rows),
      m2: before(loadFred("m2").rows),
    });
    near(rows.find((r) => r.date === "2026-11-01")?.value, 0.27, 0.01, "business cycle");
  });
});

describe("composites: global net liquidity includes PBoC and BoE", { skip: SKIP_NO_DB }, async () => {
  await ready;
  const spec = macroSpec("global-net-liquidity")!;
  const pts = (spec.blocks[1].props as { series: { points: { date: string; value: number | null }[] }[] }).series[0].points;
  for (const [date, ben] of [
    ["2026-11-25", 25.004],
    ["2025-08-20", 25.518],
  ] as const)
    test(`${date} ≈ $${ben}T (±2%)`, () => near(pts.find((p) => p.date === date)?.value, ben, ben * 0.02, `global liquidity ${date}`));
});

describe("composites: dashboard arithmetic", () => {
  const input = (key: string, group: GroupInput["group"], v: number, counted = true): GroupInput => ({
    key,
    label: key,
    group,
    counted,
    values: new Map([["2026-11-17", v]]),
  });
  test("HNuV6mayKmk 11-17 table: price 0.235, on-chain 0.188, social 0.078, summary 0.167", () => {
    const s = groupScores(
      [
        ...[0.374, 0.409, 0.008, 0, 0.117, 0.504].map((v, i) => input(`p${i}`, "price", v)),
        input("running-roi", "price", 0.419, false),
        ...[0.48, 0.294, 0.184, 0, 0.242, 0.095, 0.017].map((v, i) => input(`o${i}`, "onchain", v)),
        input("rhodl", "onchain", 0.257, false),
        ...[0.14, 0.087, 0, 0.326, 0, 0, 0].map((v, i) => input(`s${i}`, "social", v)),
        input("wikipedia", "social", 0.231, false),
      ],
      "2026-11-17",
    );
    near(s.groups.price, 0.235, 0.001, "price");
    near(s.groups.onchain, 0.188, 0.001, "on-chain");
    near(s.groups.social, 0.079, 0.001, "social");
    near(s.summary, 0.167, 0.001, "summary");
  });
});
