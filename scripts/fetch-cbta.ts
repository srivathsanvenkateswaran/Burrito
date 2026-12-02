/**
 * Central-bank total assets from the BIS "Central bank total assets" dataset
 * (WS_CBTA), for the banks FRED doesn't carry: the People's Bank of China and
 * the Bank of England. Free, keyless SDMX CSV; monthly, in billions of local
 * currency (CNY, GBP). Writes data/raw/cbta/<area>.json with rows dated to the
 * last day of the reference month, so a month's balance sheet is only "known"
 * once that month is over.
 *
 *   tsx scripts/fetch-cbta.ts
 */
import fs from "node:fs";
import path from "node:path";

const AREAS: Record<string, { area: string; currency: string; name: string }> = {
  pboc: { area: "CN", currency: "CNY", name: "People's Bank of China" },
  boe: { area: "GB", currency: "GBP", name: "Bank of England" },
};

type Row = { date: string; value: number };

/** Last calendar day of a YYYY-MM period. */
export function monthEnd(period: string): string {
  const [y, m] = period.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

/**
 * Parse a BIS SDMX CSV (header row, comma-separated, no quoted commas in the
 * fields used) and keep the local-currency, non-transformed series.
 */
export function parseCbtaCsv(csv: string, currency: string): Row[] {
  const lines = csv.trim().split(/\r?\n/);
  const head = lines[0].split(",");
  const col = (k: string) => head.indexOf(k);
  const [iUnit, iCur, iTr, iT, iV] = ["UNIT_MEASURE", "CURRENCY", "TRANSFORMATION", "TIME_PERIOD", "OBS_VALUE"].map(col);
  if ([iUnit, iCur, iTr, iT, iV].some((i) => i < 0)) throw new Error("cbta: unexpected CSV header");
  const rows: Row[] = [];
  for (const line of lines.slice(1)) {
    const f = line.split(",");
    if (f[iUnit] !== "XDC" || f[iCur] !== currency || f[iTr] !== "N") continue;
    const value = Number(f[iV]);
    if (!/^\d{4}-\d{2}$/.test(f[iT]) || f[iV] === "" || !Number.isFinite(value)) continue;
    rows.push({ date: monthEnd(f[iT]), value });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

async function main() {
  const dir = path.join(process.cwd(), "data", "raw", "cbta");
  fs.mkdirSync(dir, { recursive: true });
  let ok = 0;
  for (const [id, { area, currency, name }] of Object.entries(AREAS)) {
    try {
      const res = await fetch(`https://stats.bis.org/api/v2/data/dataflow/BIS/WS_CBTA/1.0/M.${area}?detail=dataonly`, {
        headers: { Accept: "application/vnd.sdmx.data+csv;version=1.0.0", "User-Agent": "burrito-data-fetch" },
      });
      if (!res.ok) throw new Error(`${res.status}`);
      // FRED's ECB/BoJ series start in 1998–99; older history isn't needed.
      const rows = parseCbtaCsv(await res.text(), currency).filter((r) => r.date >= "1998-01-01");
      if (rows.length === 0) throw new Error("no rows");
      fs.writeFileSync(
        path.join(dir, `${id}.json`),
        JSON.stringify({ updatedAt: new Date().toISOString(), source: `BIS WS_CBTA M.${area}`, name, unit: `${currency} billions`, rows }),
      );
      console.log(`${id} (${name}): ${rows.length} rows (${rows[0].date} → ${rows.at(-1)!.date}), latest ${rows.at(-1)!.value}`);
      ok++;
    } catch (err) {
      console.error(`${id} (BIS WS_CBTA ${area}) failed:`, err);
    }
  }
  if (ok === 0) process.exit(1);
}

if (process.argv[1]?.endsWith("fetch-cbta.ts")) main();
