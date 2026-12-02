/**
 * FRED macro series → raw/fred/<id> (series 'fred:<FREDID>'). Full refetch
 * on every run: the series are small and FRED revises past values. Uses the keyed JSON API when FRED_API_KEY is set; without a key (or
 * when the API call fails) it falls back to FRED's keyless CSV download
 * (fredgraph.csv), which serves the same observations.
 *
 *   tsx scripts/fetch-fred.ts                       every series
 *   tsx scripts/fetch-fred.ts fed-target-upper ...  only the named registry ids
 */
import fs from "node:fs";
import path from "node:path";
import { saveDataset } from "./lib/io";

// registry id → FRED series id
const SERIES: Record<string, string> = {
  cpi: "CPIAUCSL", // CPI, all items (index)
  "core-cpi": "CPILFESL", // CPI ex food & energy
  m1: "M1SL",
  m2: "M2SL",
  "on-rrp": "RRPONTSYD", // overnight reverse repo
  "t10y2y": "T10Y2Y", // 10y–2y spread
  "t10y3m": "T10Y3M",
  ffr: "FEDFUNDS",
  unrate: "UNRATE",
  payems: "PAYEMS", // nonfarm payrolls
  gdp: "GDP",
  "debt-to-gdp": "GFDEGDQ188S",
  "saving-rate": "PSAVERT",
  "real-income": "W875RX1", // real personal income ex transfers
  "disposable-income": "DSPIC96",
  sentiment: "UMCSENT", // U. Michigan consumer sentiment
  "housing-starts": "HOUST",
  "new-home-sales": "HSN1F",
  "mortgage-30y": "MORTGAGE30US",
  "case-shiller": "CSUSHPINSA",
  "consumer-loans": "CCLACBW027SBOG",
  "business-loans": "BUSLOANS",
  "real-estate-loans": "REALLN",
  nfci: "NFCI",
  // Daily target rate, for exact hike/cut dates (FEDFUNDS above is a monthly
  // average). DFEDTAR is the single target, 1982-09-27 → 2008-12-15; after
  // that the FOMC sets a range and DFEDTARU is its upper limit (2008-12-16 →).
  // Read together by scripts/lib/eventDates.ts (fedTargetChanges).
  "fed-target": "DFEDTAR",
  "fed-target-upper": "DFEDTARU",
};

// Macro additions: prices, yields, liquidity and recession inputs.
Object.assign(SERIES, {
  pce: "PCEPI", // PCE price index
  "core-pce": "PCEPILFE", // PCE ex food & energy
  dgs10: "DGS10", // 10-year Treasury constant maturity, %
  dgs2: "DGS2", // 2-year Treasury constant maturity, %
  usrec: "USREC", // NBER recession indicator (1 = recession month)
  jolts: "JTSJOL", // JOLTS job openings, thousands
  unemployed: "UNEMPLOY", // unemployed persons, thousands
  icsa: "ICSA", // initial jobless claims, weekly
  tga: "WTREGEN", // Treasury General Account, $ millions (weekly, Wednesday)
  "ecb-assets": "ECBASSETSW", // Eurosystem total assets, € millions (weekly)
  "boj-assets": "JPNASSETS", // Bank of Japan total assets, ¥100 millions (monthly)
  "usd-per-eur": "DEXUSEU",
  "jpy-per-usd": "DEXJPUS",
  wti: "DCOILWTICO", // WTI crude spot, $/barrel
  "hy-spread": "BAMLH0A0HYM2", // ICE BofA US high-yield OAS, % (FRED keeps ~3 years)
  "fed-dots": "FEDTARMD", // FOMC SEP median, year-end fed funds projection
  "fed-dots-longrun": "FEDTARMDLR", // FOMC SEP median, longer run
} satisfies Record<string, string>);

// Coincident recession risk (employment, national income and product,
// production and business, interest rates), liquidity risk and global
// liquidity FX. Read by src/lib/recession.ts, src/lib/liquidityRisk.ts and
// src/lib/macro.ts.
Object.assign(SERIES, {
  quits: "JTSQUL", // JOLTS quits, thousands
  ccsa: "CCSA", // continued jobless claims, weekly
  "real-gdp": "GDPC1", // real GDP, quarterly
  "real-gdi": "A261RX1Q020SBEA", // real gross domestic income, quarterly
  "real-investment": "GPDIC1", // real gross private domestic investment, quarterly
  "real-imports": "IMPGSC1", // real imports of goods & services, quarterly
  "fed-tax-receipts": "W006RC1Q027SBEA", // federal current tax receipts, quarterly
  "real-gnp": "GNPC96", // real GNP, quarterly
  "real-gni": "A023RX1Q020SBEA", // real gross national income, quarterly
  indpro: "INDPRO", // industrial production index
  "real-sales": "CMRMTSPL", // real manufacturing and trade sales
  "business-inventories": "BUSINV", // total business inventories
  "ted-spread": "TEDRATE", // 3m LIBOR − 3m T-bill, % (ended Jan 2022)
  sofr: "SOFR",
  iorb: "IORB", // interest on reserve balances (from Jul 2021)
  "cny-per-usd": "DEXCHUS",
  "usd-per-gbp": "DEXUSUK",
} satisfies Record<string, string>);

type Row = { date: string; value: number };

async function fetchApi(fredId: string, key: string): Promise<Row[]> {
  const res = await fetch(
    `https://api.stlouisfed.org/fred/series/observations?series_id=${fredId}&api_key=${key}&file_type=json`,
  );
  if (!res.ok) throw new Error(`${res.status}`);
  const body = (await res.json()) as { observations: { date: string; value: string }[] };
  return body.observations
    .filter((o) => o.value !== ".")
    .map((o) => ({ date: o.date, value: Number(o.value) }));
}

/** Keyless fallback: `observation_date,<ID>` CSV; blank or "." marks a missing value. */
export function parseFredCsv(csv: string): Row[] {
  const rows: Row[] = [];
  for (const line of csv.trim().split(/\r?\n/).slice(1)) {
    const [date, raw] = line.split(",");
    if (!date || raw === undefined || raw === "" || raw === ".") continue;
    const value = Number(raw);
    if (Number.isFinite(value)) rows.push({ date, value });
  }
  return rows;
}

async function fetchCsv(fredId: string): Promise<Row[]> {
  const res = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${fredId}`);
  if (!res.ok) throw new Error(`csv ${res.status}`);
  const rows = parseFredCsv(await res.text());
  if (rows.length === 0) throw new Error("csv: no rows");
  return rows;
}

function getKey(): string | null {
  if (process.env.FRED_API_KEY) return process.env.FRED_API_KEY;
  try {
    const env = fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8");
    return env.match(/^FRED_API_KEY=(.+)$/m)?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
}

async function main() {
  const key = getKey();
  if (!key) console.warn("fred: FRED_API_KEY not set — using the keyless CSV download");
  const only = process.argv.slice(2);
  const entries = Object.entries(SERIES).filter(([id]) => only.length === 0 || only.includes(id));
  let ok = 0;
  for (const [id, fredId] of entries) {
    try {
      let rows: Row[];
      try {
        if (!key) throw new Error("no key");
        rows = await fetchApi(fredId, key);
      } catch (err) {
        if (key) console.warn(`${id} (${fredId}): API failed (${err}); trying CSV`);
        rows = await fetchCsv(fredId);
      }
      // Full history each time: FRED revises past values (GDP, payrolls), so
      // the whole series is replaced rather than appended to.
      await saveDataset(`raw/fred/${id}`, { updatedAt: new Date().toISOString(), fredId, rows });
      console.log(`${id} (${fredId}): ${rows.length} rows (${rows[0]?.date} → ${rows.at(-1)?.date})`);
      ok++;
    } catch (err) {
      console.error(`${id} (${fredId}) failed:`, err);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (ok === 0) process.exit(1);
}

if (process.argv[1]?.endsWith("fetch-fred.ts")) main();
