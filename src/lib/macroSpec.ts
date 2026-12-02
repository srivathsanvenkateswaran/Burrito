/**
 * Chart specs for the macro charts that combine several FRED series, add
 * recession shading or offer an asset overlay. Kept apart from chartSpec.ts so
 * the macro batch stays in one file; chartSpec() asks here first.
 *
 * Server/build-only (reads data files), like chartSpec.ts.
 */
import fs from "node:fs";
import path from "node:path";
import type { Block, ChartSpec } from "./chartSpec";
import type { ChartMarker, SeriesDef } from "../components/MultiSeriesChart";
import { loadAssetDaily, loadFedAssets, loadFred, loadMetrics, yoy } from "./data";
import {
  addDays,
  asOf,
  changeOverDays,
  monthlyMoves,
  netLiquidity,
  ratio,
  rateMoves,
  recessionBands,
  recessionRisk,
  type Band,
  type Row,
} from "./macro";
import {
  businessCycle,
  coincidentRecessionRisk,
  liquidityRisk,
  LIQUIDITY_COMPONENTS,
  RECESSION_CATEGORY_LABELS,
  RECESSION_WEIGHTS,
} from "./macroRisk";

const GRID_GREY = "rgba(162,147,130,0.5)";
const OVERLAY = "rgba(237,227,212,0.55)";

const one = (block: Block): ChartSpec => ({ blocks: [block] });
const heading = (text: string): Block => ({ kind: "heading", props: { text } });
const note = (text: string): Block => ({ kind: "note", props: { text } });

function hasFred(id: string): boolean {
  return fs.existsSync(path.join(process.cwd(), "data", "raw", "fred", `${id}.json`));
}

function hasCbta(id: string): boolean {
  return fs.existsSync(path.join(process.cwd(), "data", "raw", "cbta", `${id}.json`));
}

/** data/raw/cbta/<id>.json (scripts/fetch-cbta.ts): central-bank total assets, local-currency billions, dated month-end. */
function loadCbta(id: string): { rows: Row[] } {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "raw", "cbta", `${id}.json`), "utf8"));
}

function bands(from: string): Band[] {
  return hasFred("usrec") ? recessionBands(loadFred("usrec").rows, from) : [];
}

const closes = (rows: { date: string; close: number }[], from = ""): Row[] =>
  rows.filter((r) => r.date >= from).map((r) => ({ date: r.date, value: r.close }));

const btc = (from = "") => closes(loadMetrics().rows, from);
const spx = (from = "") => closes(loadAssetDaily("spx").rows, from);
const ndx = (from = "") => closes(loadAssetDaily("ndx").rows, from);

/** Monday of `date`'s ISO week. */
function weekOf(date: string): string {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((dow + 6) % 7));
}

/**
 * Last value of each ISO week, keyed to that week's Monday so weekly series
 * from different calendars (BTC closes Sunday, stocks and Treasuries Friday)
 * share time points.
 */
function weekly(rows: Row[]): Row[] {
  const out: Row[] = [];
  for (const r of rows) {
    const key = weekOf(r.date);
    if (out.length && out[out.length - 1].date === key) out[out.length - 1] = { date: key, value: r.value };
    else out.push({ date: key, value: r.value });
  }
  return out;
}

/**
 * Last row of each calendar month, keyed to the first of the month so it
 * shares time points with monthly FRED series. The chart spaces bars by
 * index, not calendar time, so every series on one chart has to share a
 * frequency or the sparse stretch gets squeezed.
 */
function monthly(rows: Row[]): Row[] {
  const out: Row[] = [];
  for (const r of rows) {
    const key = `${r.date.slice(0, 7)}-01`;
    if (out.length && out[out.length - 1].date === key) out[out.length - 1] = { date: key, value: r.value };
    else out.push({ date: key, value: r.value });
  }
  return out;
}

const overlay = (label: string, color: string, points: Row[]): SeriesDef => ({
  label,
  color,
  scale: "left",
  lineWidth: 1,
  points,
});

/** Percent change from the value in force at the end of the previous year. */
function ytd(points: { date: string; value: number | null }[]): { pct: number; asOf: string } | null {
  const rows = points.filter((p): p is Row => p.value !== null);
  const last = rows.at(-1);
  if (!last) return null;
  const base = asOf(rows)(`${Number(last.date.slice(0, 4)) - 1}-12-31`);
  return base ? { pct: (last.value / base - 1) * 100, asOf: last.date } : null;
}

const pct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;

/** Fed target rate as one step series: DFEDTAR (1982–2008) then DFEDTARU's upper bound. */
function targetRate(): Row[] | null {
  if (!hasFred("fed-target-upper")) return null;
  const upper = loadFred("fed-target-upper").rows;
  const old = hasFred("fed-target") ? loadFred("fed-target").rows.filter((r) => r.date < upper[0].date) : [];
  return [...old, ...upper];
}

/** FRED file ids (data/raw/fred/<id>.json) behind each coincident-recession component key. */
const RECESSION_FRED: Record<string, string> = {
  jolts: "jolts",
  quits: "quits",
  icsa: "icsa",
  ccsa: "ccsa",
  unrate: "unrate",
  gdp: "real-gdp",
  gdi: "real-gdi",
  investment: "real-investment",
  imports: "real-imports",
  taxes: "fed-tax-receipts",
  gnp: "real-gnp",
  gni: "real-gni",
  indpro: "indpro",
  sales: "real-sales",
  inventories: "business-inventories",
  t10y3m: "t10y3m",
  t10y2y: "t10y2y",
};

/** Coincident recession risk from whichever component files exist. */
export function loadRecessionRisk() {
  const series: Record<string, Row[]> = {};
  for (const [key, id] of Object.entries(RECESSION_FRED)) if (hasFred(id)) series[key] = loadFred(id).rows;
  return coincidentRecessionRisk(series, loadFred("usrec").rows);
}

/** Monthly liquidity risk (null when an input file is missing). */
export function loadLiquidityRisk() {
  const need = ["ffr", "dgs10", "tga", "on-rrp", "ted-spread", "sofr", "iorb"];
  if (!need.every(hasFred)) return null;
  const liq = netLiquidity({
    fed: loadFedAssets().rows,
    tga: loadFred("tga").rows,
    rrp: loadFred("on-rrp").rows,
    ecb: [],
    boj: [],
    usdPerEur: [],
    jpyPerUsd: [],
  });
  return liquidityRisk({
    ffr: loadFred("ffr").rows,
    dgs10: loadFred("dgs10").rows,
    dxy: closes(loadAssetDaily("dxy").rows),
    netLiquidity: liq.map((r) => ({ date: r.date, value: r.us })),
    ted: loadFred("ted-spread").rows,
    sofr: loadFred("sofr").rows,
    iorb: loadFred("iorb").rows,
  });
}

export function macroSpec(slug: string): ChartSpec | null {
  switch (slug) {
    case "inflation-yoy": {
      const from = "1959-01-01";
      return one({
        kind: "multi-series",
        props: {
          series: [
            { label: "CPI YoY %", color: "#e6a144", points: yoy(loadFred("cpi").rows.filter((r) => r.date >= from)) },
            { label: "core CPI YoY %", color: "#8ba7c9", points: yoy(loadFred("core-cpi").rows.filter((r) => r.date >= from)) },
            { label: "PCE YoY %", color: "#82b57a", lineWidth: 1, points: yoy(loadFred("pce").rows) },
            { label: "core PCE YoY %", color: "#b391bf", lineWidth: 1, points: yoy(loadFred("core-pce").rows) },
          ],
          thresholds: [{ value: 2, color: "rgba(130,181,122,0.6)", label: "Fed target" }],
          bands: bands(from),
          defaultHidden: [],
        },
      });
    }

    case "yield-curves":
      return one({
        kind: "multi-series",
        props: {
          series: [
            { label: "10y − 2y", color: "#e6a144", points: loadFred("t10y2y").rows },
            { label: "10y − 3m", color: "#8ba7c9", lineWidth: 1, points: loadFred("t10y3m").rows },
          ],
          thresholds: [{ value: 0, color: "rgba(222,107,90,0.6)", label: "inversion" }],
          bands: bands("1976-01-01"),
        },
      });

    case "ten-year-yield": {
      const btcLabel = "BTC/USD (log, left)";
      return one({
        kind: "multi-series",
        props: {
          leftLog: true,
          series: [
            // Weekly throughout: one frequency keeps the time axis even, at a third of the daily payload.
            { label: "10y Treasury yield %", color: "#e6a144", points: weekly(loadFred("dgs10").rows) },
            { label: "2y Treasury yield %", color: "#8ba7c9", lineWidth: 1, points: weekly(loadFred("dgs2").rows) },
            overlay("Nasdaq-100 (log, left)", "#82b57a", weekly(ndx())),
            overlay(btcLabel, OVERLAY, weekly(btc())),
          ],
          bands: bands("1962-01-01"),
          defaultHidden: [btcLabel],
        },
      });
    }

    case "fed-funds-rate": {
      const ffr = loadFred("ffr").rows;
      const target = targetRate();
      const ffrMonths = new Set(ffr.map((r) => r.date));
      const markers: ChartMarker[] = target
        ? monthlyMoves(rateMoves(target))
            .filter((m) => ffrMonths.has(m.month))
            .map((m) => {
              const hike = m.change > 0;
              return {
                date: m.month,
                position: hike ? ("aboveBar" as const) : ("belowBar" as const),
                color: hike ? "#de6b5a" : "#82b57a",
                shape: hike ? ("arrowDown" as const) : ("arrowUp" as const),
                // Labels from 1994, when the FOMC began announcing target changes;
                // the 1980s target flipped direction too often to label legibly.
                text: m.turn && m.month >= "1994-01-01" ? (hike ? "first hike" : "first cut") : undefined,
              };
            })
        : [];
      const last = ffr[ffr.length - 1];
      const dots = hasFred("fed-dots") ? loadFred("fed-dots").rows : [];
      const longRun = hasFred("fed-dots-longrun") ? loadFred("fed-dots-longrun").rows.at(-1) : undefined;
      const spxLabel = "S&P 500 (log, left)";
      const btcLabel = "BTC/USD (log, left)";
      const series: SeriesDef[] = [
        { label: "fed funds effective rate %", color: "#e6a144", points: ffr },
      ];
      if (target) {
        series.push({ label: "target rate (upper bound, month-end) %", color: "#8ba7c9", lineWidth: 1, points: monthly(target) });
      }
      if (dots.length) {
        series.push({
          label: "FOMC median projection %",
          color: "#b391bf",
          dashed: true,
          dots: true,
          points: [
            { date: last.date, value: last.value },
            ...dots.map((d) => ({ date: `${d.date.slice(0, 4)}-12-31`, value: d.value })),
          ],
        });
      }
      series.push(overlay(spxLabel, "#82b57a", monthly(spx())), overlay(btcLabel, OVERLAY, monthly(btc())));
      return one({
        kind: "multi-series",
        props: {
          leftLog: true,
          series,
          markers,
          thresholds: longRun
            ? [{ value: longRun.value, color: GRID_GREY, label: `longer-run median ${longRun.value}%` }]
            : [],
          bands: bands("1954-01-01"),
          defaultHidden: [spxLabel, btcLabel],
        },
      });
    }

    case "employment": {
      const unemployed = new Map(loadFred("unemployed").rows.map((r) => [r.date, r.value]));
      const perUnemployed = loadFred("jolts").rows.flatMap((r) => {
        const u = unemployed.get(r.date);
        return u ? [{ date: r.date, value: Number((r.value / u).toFixed(3)) }] : [];
      });
      return {
        blocks: [
          heading("Unemployment rate & nonfarm payrolls"),
          {
            kind: "multi-series",
            props: {
              series: [
                { label: "unemployment % (left)", color: "#de6b5a", scale: "left", points: loadFred("unrate").rows },
                { label: "nonfarm payrolls (thousands)", color: "#82b57a", points: loadFred("payems").rows },
              ],
              bands: bands("1939-01-01"),
            },
          },
          heading("Job openings per unemployed person (JOLTS)"),
          {
            kind: "multi-series",
            props: {
              height: 340,
              series: [{ label: "openings ÷ unemployed", color: "#e6a144", points: perUnemployed }],
              thresholds: [{ value: 1, color: GRID_GREY, label: "1 opening per job seeker" }],
              bands: bands("2000-12-01"),
            },
          },
        ],
      };
    }

    case "nfci":
      return one({
        kind: "multi-series",
        props: {
          series: [{ label: "NFCI", color: "#b391bf", points: loadFred("nfci").rows }],
          thresholds: [{ value: 0, color: GRID_GREY, label: "long-run average" }],
          showLegend: false,
          bands: bands("1971-01-01"),
        },
      });

    case "global-net-liquidity": {
      const fedRows = loadFedAssets().rows;
      const withChina = hasCbta("pboc") && hasFred("cny-per-usd");
      const withUk = hasCbta("boe") && hasFred("usd-per-gbp");
      const liq = netLiquidity({
        fed: fedRows,
        tga: loadFred("tga").rows,
        rrp: loadFred("on-rrp").rows,
        ecb: loadFred("ecb-assets").rows,
        boj: loadFred("boj-assets").rows,
        usdPerEur: loadFred("usd-per-eur").rows,
        jpyPerUsd: loadFred("jpy-per-usd").rows,
        ...(withChina ? { pboc: loadCbta("pboc").rows, cnyPerUsd: loadFred("cny-per-usd").rows } : {}),
        ...(withUk ? { boe: loadCbta("boe").rows, usdPerGbp: loadFred("usd-per-gbp").rows } : {}),
      });
      const fedT = new Map(fedRows.map((r) => [r.date, Number((r.value / 1000).toFixed(3))]));
      const bank = (k: "ecb" | "boj" | "pboc" | "boe") => liq.map((r) => ({ date: r.date, value: r[k] ?? null }));
      const start = liq[0]?.date ?? "";
      const global = liq.map((r) => ({ date: r.date, value: r.global }));
      const us = liq.map((r) => ({ date: r.date, value: r.us }));
      const spxLabel = "S&P 500 (log, left)";
      const lastRow = liq.at(-1);
      const peak = liq.reduce((a, b) => ((b.global ?? 0) > (a.global ?? 0) ? b : a), liq[0]);
      return {
        blocks: [
          heading("Net liquidity, $ trillions"),
          {
            kind: "multi-series",
            props: {
              leftLog: true,
              series: [
                { label: "global net liquidity $T", color: "#e6a144", points: global },
                { label: "US net liquidity $T", color: "#8ba7c9", points: us },
                overlay("BTC/USD (log, left)", OVERLAY, weekly(btc(start))),
                overlay(spxLabel, "#82b57a", weekly(spx(start))),
              ],
              bands: bands(start),
              defaultHidden: [spxLabel],
            },
          },
          heading("Year-over-year change, %"),
          {
            kind: "multi-series",
            props: {
              height: 300,
              series: [
                { label: "global YoY %", color: "#e6a144", points: changeOverDays(global) },
                { label: "US YoY %", color: "#8ba7c9", lineWidth: 1, points: changeOverDays(us) },
              ],
              thresholds: [{ value: 0, color: GRID_GREY, label: "0%" }],
              bands: bands(start),
            },
          },
          heading("Central-bank total assets in dollars, $ trillions"),
          {
            kind: "multi-series",
            props: {
              height: 300,
              series: [
                { label: "Fed", color: "#8ba7c9", lineWidth: 1, points: liq.map((r) => ({ date: r.date, value: fedT.get(r.date) ?? null })) },
                { label: "ECB", color: "#82b57a", lineWidth: 1, points: bank("ecb") },
                { label: "BoJ", color: "#b391bf", lineWidth: 1, points: bank("boj") },
                ...(withChina ? [{ label: "PBoC", color: "#de6b5a", lineWidth: 1, points: bank("pboc") }] : []),
                ...(withUk ? [{ label: "BoE", color: "#c9a06a", lineWidth: 1, points: bank("boe") }] : []),
              ],
            },
          },
          ...(lastRow && peak?.global && lastRow.global
            ? [
                note(
                  `Latest (${lastRow.date}): global $${lastRow.global.toFixed(2)}T, US $${lastRow.us.toFixed(2)}T` +
                    `${lastRow.ecb != null ? `, ECB $${lastRow.ecb.toFixed(2)}T` : ""}${lastRow.boj != null ? `, BoJ $${lastRow.boj.toFixed(2)}T` : ""}` +
                    `${lastRow.pboc != null ? `, PBoC $${lastRow.pboc.toFixed(2)}T` : ""}${lastRow.boe != null ? `, BoE $${lastRow.boe.toFixed(2)}T` : ""}. ` +
                    `The global measure peaked at $${peak.global.toFixed(2)}T on ${peak.date} and is ` +
                    `$${(peak.global - lastRow.global).toFixed(2)}T below that peak.`,
                ),
              ]
            : []),
        ],
      };
    }

    case "btc-vs-m1": {
      const from = "2010-07-18";
      const m1 = loadFred("m1").rows;
      const m2 = loadFred("m2").rows;
      const price = btc(from);
      // M1/M2 are in $ billions; divide by 1,000 so the ratio reads as BTC price per $1T.
      const perT = (rows: Row[]) => rows.map((r) => ({ date: r.date, value: r.value / 1000 }));
      return one({
        kind: "multi-series",
        props: {
          rightLog: true,
          series: [
            { label: "BTC ÷ M1 ($T)", color: "#e6a144", points: ratio(price, perT(m1), 1, 3) },
            { label: "BTC ÷ M2 ($T)", color: "#8ba7c9", lineWidth: 1, points: ratio(price, perT(m2), 1, 3) },
          ],
          markers: [
            { date: "2020-05-01", position: "aboveBar", color: GRID_GREY, shape: "circle", text: "M1 redefined" },
          ],
        },
      });
    }

    case "oil": {
      const wti = loadFred("wti").rows;
      const price = btc("2010-07-18");
      const barrels = ratio(price, wti); // full precision: 2010 BTC buys ~0.001 barrels
      const r = ytd(barrels);
      const w = ytd(wti);
      const b = ytd(price);
      return {
        blocks: [
          heading("WTI crude oil, $ per barrel"),
          {
            kind: "multi-series",
            props: {
              height: 340,
              series: [{ label: "WTI spot $/bbl", color: "#c07a4a", points: wti }],
              showLegend: false,
              bands: bands("1986-01-01"),
            },
          },
          heading("Bitcoin priced in oil: barrels per BTC (log)"),
          {
            kind: "multi-series",
            props: {
              rightLog: true,
              series: [{ label: "barrels per BTC", color: "#e6a144", points: barrels }],
              showLegend: false,
            },
          },
          ...(r && w && b
            ? [
                note(
                  `Year to date through ${r.asOf}: BTC ${pct(b.pct)}, WTI ${pct(w.pct)}, BTC priced in oil ${pct(r.pct)}.`,
                ),
              ]
            : []),
        ],
      };
    }

    case "high-yield-spread": {
      const hy = loadFred("hy-spread").rows;
      const from = hy[0]?.date ?? "";
      const spxLabel = "S&P 500 (log, left)";
      const btcLabel = "BTC/USD (log, left)";
      return one({
        kind: "multi-series",
        props: {
          leftLog: true,
          series: [
            { label: "high-yield OAS %", color: "#de6b5a", points: hy },
            overlay(spxLabel, "#82b57a", spx(from)),
            overlay(btcLabel, OVERLAY, btc(from)),
          ],
          defaultHidden: [spxLabel, btcLabel],
        },
      });
    }

    case "recession-risk": {
      const { rows, calibration } = loadRecessionRisk();
      const from = rows[0]?.date ?? "";
      const pick = (k: "summary" | "employment" | "income" | "production" | "rates") =>
        rows.map((r) => ({ date: r.date, value: r[k] }));
      const spxLabel = "S&P 500 (log, left)";
      const last = rows.at(-1);
      const cats = ["employment", "income", "production", "rates"] as const;
      const catColors = { employment: "#8ba7c9", income: "#e6a144", production: "#82b57a", rates: "#b391bf" };
      const nCal = Object.values(calibration).filter(Boolean).length;
      return {
        blocks: [
          heading("Coincident recession risk (0 = expansion, 1 = every category in recession territory)"),
          {
            kind: "multi-series",
            props: {
              leftLog: true,
              series: [
                { label: "recession risk", color: "#de6b5a", points: pick("summary") },
                overlay(spxLabel, "#82b57a", monthly(spx(from))),
              ],
              thresholds: [{ value: 0.5, color: GRID_GREY, label: "0.5" }],
              bands: bands(from),
              defaultHidden: [spxLabel],
            },
          },
          heading("Categories (each 0–1)"),
          {
            kind: "multi-series",
            props: {
              height: 340,
              series: cats.map((c) => ({
                label: `${RECESSION_CATEGORY_LABELS[c]} (weight ${RECESSION_WEIGHTS[c]})`,
                color: catColors[c],
                lineWidth: 1,
                points: pick(c),
              })),
              bands: bands(from),
              defaultHidden: [`${RECESSION_CATEGORY_LABELS.rates} (weight ${RECESSION_WEIGHTS.rates})`],
            },
          },
          ...(last
            ? [
                note(
                  `Latest (${last.date.slice(0, 7)}): ${last.summary.toFixed(3)} — ` +
                    cats
                      .map((c) => `${RECESSION_CATEGORY_LABELS[c]} ${last[c] === null ? "n/a" : last[c]!.toFixed(3)}`)
                      .join(", ") +
                    `. ${nCal} components; quarterly and monthly inputs carry forward up to four months until the next release.`,
                ),
              ]
            : []),
        ],
      };
    }

    case "recession-risk-leading": {
      const risk = recessionRisk({
        t10y3m: loadFred("t10y3m").rows,
        unrate: loadFred("unrate").rows,
        icsa: loadFred("icsa").rows,
        nfci: loadFred("nfci").rows,
      });
      const from = risk[0]?.date ?? "";
      const pick = (k: "composite" | "curve" | "sahm" | "claims" | "nfci") =>
        risk.map((r) => ({ date: r.date, value: r[k] }));
      const last = risk.at(-1);
      return {
        blocks: [
          heading("Recession-risk composite (0 = calm, 1 = every input flashing)"),
          {
            kind: "multi-series",
            props: {
              series: [{ label: "composite", color: "#de6b5a", points: pick("composite") }],
              thresholds: [{ value: 0.5, color: GRID_GREY, label: "0.5" }],
              showLegend: false,
              bands: bands(from),
            },
          },
          heading("Components (each 0–1)"),
          {
            kind: "multi-series",
            props: {
              height: 340,
              series: [
                { label: "yield curve: months inverted / 12", color: "#e6a144", lineWidth: 1, points: pick("curve") },
                { label: "Sahm rule ÷ 0.5", color: "#8ba7c9", lineWidth: 1, points: pick("sahm") },
                { label: "claims rise ÷ 20%", color: "#82b57a", lineWidth: 1, points: pick("claims") },
                { label: "NFCI ÷ 0.5", color: "#b391bf", lineWidth: 1, points: pick("nfci") },
              ],
              bands: bands(from),
              defaultHidden: [],
            },
          },
          ...(last
            ? [
                note(
                  `Latest (${last.date.slice(0, 7)}): composite ${last.composite.toFixed(2)} — yield curve ${last.curve.toFixed(2)}, ` +
                    `Sahm ${last.sahm.toFixed(2)}, claims ${last.claims.toFixed(2)}, NFCI ${last.nfci.toFixed(2)}.`,
                ),
              ]
            : []),
        ],
      };
    }

    case "liquidity-risk": {
      const rows = loadLiquidityRisk();
      if (!rows || rows.length === 0) return one(note("Liquidity risk inputs have not been fetched yet."));
      const from = rows[0].date;
      const btcLabel = "BTC/USD (log, left)";
      const spxLabel = "S&P 500 (log, left)";
      const last = rows.at(-1)!;
      const colors = ["#e6a144", "#8ba7c9", "#82b57a", "#b391bf", "#de6b5a"];
      return {
        blocks: [
          heading("Liquidity risk (0 = loosest, 1 = tightest since 2004)"),
          {
            kind: "multi-series",
            props: {
              leftLog: true,
              series: [
                { label: "liquidity risk", color: "#e6a144", points: rows.map((r) => ({ date: r.date, value: r.risk })) },
                overlay(btcLabel, OVERLAY, monthly(btc(from))),
                overlay(spxLabel, "#82b57a", monthly(spx(from))),
              ],
              thresholds: [
                { value: 0.75, color: "rgba(222,107,90,0.6)", label: "very tight" },
                { value: 0.5, color: GRID_GREY, label: "tight" },
                { value: 0.25, color: "rgba(130,181,122,0.6)", label: "loose" },
              ],
              bands: bands(from),
              defaultHidden: [spxLabel],
            },
          },
          heading("Components (each 0–1 across the period)"),
          {
            kind: "multi-series",
            props: {
              height: 320,
              series: LIQUIDITY_COMPONENTS.map((c, i) => ({
                label: c.label,
                color: colors[i],
                lineWidth: 1,
                points: rows.map((r) => ({ date: r.date, value: r.components[c.key] })),
              })),
              bands: bands(from),
            },
          },
          note(
            `Latest (${last.date.slice(0, 7)}): ${last.risk.toFixed(3)} — ` +
              LIQUIDITY_COMPONENTS.map((c) => `${c.label} ${last.components[c.key].toFixed(2)}`).join(", ") +
              ".",
          ),
        ],
      };
    }

    case "business-cycles": {
      const rows = businessCycle({
        spx: closes(loadAssetDaily("spx").rows),
        unrate: loadFred("unrate").rows,
        ffr: loadFred("ffr").rows,
        cpi: loadFred("cpi").rows,
        m2: loadFred("m2").rows,
      });
      const from = rows[0]?.date ?? "";
      const last = rows.at(-1);
      const spxLabel = "S&P 500 (log, left)";
      return {
        blocks: [
          heading("(S&P 500 ÷ unemployment²) × fed funds × CPI YoY ÷ M2"),
          {
            kind: "multi-series",
            props: {
              leftLog: true,
              series: [
                { label: "business cycle ÷ M2", color: "#e6a144", points: rows.map((r) => ({ date: r.date, value: r.value })) },
                overlay(spxLabel, "#82b57a", monthly(spx(from))),
              ],
              bands: bands(from),
              defaultHidden: [spxLabel],
            },
          },
          heading("Without the M2 division"),
          {
            kind: "multi-series",
            props: {
              height: 300,
              series: [{ label: "(SPX ÷ UNRATE²) × FEDFUNDS × CPI YoY", color: "#8ba7c9", points: rows.map((r) => ({ date: r.date, value: r.raw })) }],
              bands: bands(from),
              showLegend: false,
            },
          },
          ...(last
            ? [note(`Latest (${last.date.slice(0, 7)}, S&P 500 month-end close with the latest published macro inputs): ${last.value.toFixed(3)} (${last.raw.toFixed(0)} before dividing by M2).`)]
            : []),
        ],
      };
    }

    default:
      return null;
  }
}
