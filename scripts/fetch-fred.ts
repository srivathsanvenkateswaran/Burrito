/**
 * FRED macro series → data/raw/fred/<id>.json. Full refetch daily (files are
 * small). Uses the JSON API when FRED_API_KEY is set; without a key (or when an
 * API call fails) it falls back to FRED's keyless graph CSV, which serves the
 * same observations.
 */
import fs from "node:fs";
import path from "node:path";
import { parseFredCsv } from "./lib/fred";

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

function getKey(): string | null {
  if (process.env.FRED_API_KEY) return process.env.FRED_API_KEY;
  try {
    const env = fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8");
    return env.match(/^FRED_API_KEY=(.+)$/m)?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
}

type Row = { date: string; value: number };

async function fromApi(fredId: string, key: string): Promise<Row[]> {
  const res = await fetch(
    `https://api.stlouisfed.org/fred/series/observations?series_id=${fredId}&api_key=${key}&file_type=json`,
  );
  if (!res.ok) throw new Error(`${res.status}`);
  const body = (await res.json()) as { observations: { date: string; value: string }[] };
  return body.observations
    .filter((o) => o.value !== ".")
    .map((o) => ({ date: o.date, value: Number(o.value) }));
}

async function fromCsv(fredId: string): Promise<Row[]> {
  const res = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${fredId}`);
  if (!res.ok) throw new Error(`${res.status}`);
  const rows = parseFredCsv(await res.text());
  if (rows.length === 0) throw new Error("empty CSV");
  return rows;
}

async function main() {
  const key = getKey();
  if (!key) console.warn("fred: FRED_API_KEY not set — using the keyless CSV endpoint");
  const dir = path.join(process.cwd(), "data", "raw", "fred");
  fs.mkdirSync(dir, { recursive: true });
  let ok = 0;
  for (const [id, fredId] of Object.entries(SERIES)) {
    try {
      let rows: Row[];
      if (key) {
        try {
          rows = await fromApi(fredId, key);
        } catch (err) {
          console.warn(`${id} (${fredId}) API failed (${err}); trying CSV`);
          rows = await fromCsv(fredId);
        }
      } else {
        rows = await fromCsv(fredId);
      }
      fs.writeFileSync(
        path.join(dir, `${id}.json`),
        JSON.stringify({ updatedAt: new Date().toISOString(), fredId, rows }),
      );
      console.log(`${id} (${fredId}): ${rows.length} rows (${rows[0]?.date} → ${rows.at(-1)?.date})`);
      ok++;
    } catch (err) {
      console.error(`${id} (${fredId}) failed:`, err);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (ok === 0) process.exit(1);
}

main();
