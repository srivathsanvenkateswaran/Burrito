/**
 * Small external series (sentiment, macro) — refetched in full daily since
 * they're tiny. Runs in the cron between data:update and data:compute.
 * DXY used to be fetched here; it is now a registry asset (`dxy`) updated
 * with the equities by update-equities.ts, same file, full OHLC rows.
 */
import fs from "node:fs";
import path from "node:path";
import { toUtcDate } from "./lib/marketData";
import { saveDataset } from "./lib/io";

async function getJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (burrito)" },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

/** Replaces raw/<rel> (both series are tiny and revised upstream, so each run stores the full history). */
async function write(rel: string, data: unknown) {
  await saveDataset(`raw/${rel.replace(/\.json$/, "")}`, data);
}

/** alternative.me crypto Fear & Greed — full history, 0 (fear) to 100 (greed). */
async function fearGreed() {
  const body = await getJson("https://api.alternative.me/fng/?limit=0&format=json");
  const rows = (body.data as any[])
    .map((d) => ({ date: toUtcDate(Number(d.timestamp) * 1000), value: Number(d.value) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  await write("fear-greed.json", { updatedAt: new Date().toISOString(), rows });
  console.log(`fear-greed: ${rows.length} rows (${rows[0].date} → ${rows.at(-1)!.date})`);
}

/** Fed total assets (WALCL, weekly, $ millions → billions) via FRED. */
async function fedAssets() {
  let key = process.env.FRED_API_KEY;
  if (!key) {
    // local convenience: read .env.local (gitignored)
    try {
      const env = fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8");
      key = env.match(/^FRED_API_KEY=(.+)$/m)?.[1]?.trim();
    } catch {}
  }
  if (!key) {
    console.warn("fed-assets: FRED_API_KEY not set — skipping");
    return;
  }
  const body = await getJson(
    `https://api.stlouisfed.org/fred/series/observations?series_id=WALCL&api_key=${key}&file_type=json`,
  );
  const rows = (body.observations as any[])
    .filter((o) => o.value !== ".")
    .map((o) => ({ date: o.date as string, value: Number((Number(o.value) / 1000).toFixed(1)) }));
  await write("fed-assets.json", { updatedAt: new Date().toISOString(), unit: "USD billions", rows });
  console.log(`fed-assets: ${rows.length} rows (${rows[0].date} → ${rows.at(-1)!.date})`);
}

async function main() {
  const results = await Promise.allSettled([fearGreed(), fedAssets()]);
  const failed = results.filter((r) => r.status === "rejected");
  for (const f of failed) console.error("fetch failed:", (f as PromiseRejectedResult).reason);
  // partial failure is fine (the stored series stays); total failure fails the step
  if (failed.length === results.length) process.exit(1);
}

main();
