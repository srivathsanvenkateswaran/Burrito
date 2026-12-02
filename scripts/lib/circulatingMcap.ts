/**
 * Circulating-supply market caps from the Coin Metrics community API.
 *
 * `CapMrktCurUSD` is price × *current supply*, which for coins with large
 * locked or escrowed balances is total supply: XRP read $94.7B against a
 * circulating $59B, LINK $8.9B against $6.8B, XLM almost three times its
 * circulating value. `CapMrktEstUSD` is price × Coin Metrics' estimate of
 * the freely circulating supply and lands within ~3% of CoinGecko for every
 * tracked coin, but it only starts on 2019-06-22 (later for younger coins).
 *
 * So each day takes `CapMrktEstUSD` where it exists. Days before it starts
 * are backcast from `CapMrktCurUSD` (or, without that, from `PriceUSD`)
 * times the median Est/Cur (Est/Price) ratio of the first 30 days both
 * exist: XRP's pre-2019 history is scaled to its circulating share instead
 * of counting the escrow. Gaps and days after the last estimate use the
 * median ratio of the 30 most recent days that had both.
 */

export interface CmMcapRow {
  date: string;
  /** CapMrktEstUSD */
  est: number | null;
  /** CapMrktCurUSD */
  cur: number | null;
  /** PriceUSD */
  price: number | null;
}

export interface McapPoint {
  date: string;
  mcap: number;
}

const WINDOW = 30;

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const ok = (v: number | null | undefined): v is number => v != null && Number.isFinite(v) && v > 0;

/**
 * Daily circulating market cap, whole dollars, ascending. With
 * `estOnly` the series is just the days that have an estimate (used for a
 * secondary id that would double count if backcast, e.g. MATIC beside POL).
 */
export function circulatingMcap(rows: CmMcapRow[], { estOnly = false } = {}): McapPoint[] {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const firstEst = sorted.findIndex((r) => ok(r.est));
  if (firstEst === -1) {
    // No estimate at all: current supply is the only measure there is.
    return estOnly ? [] : sorted.filter((r) => ok(r.cur)).map((r) => ({ date: r.date, mcap: Math.round(r.cur!) }));
  }

  const firstCur: number[] = [];
  const firstPrice: number[] = [];
  for (const r of sorted.slice(firstEst)) {
    if (!ok(r.est)) continue;
    if (ok(r.cur) && firstCur.length < WINDOW) firstCur.push(r.est / r.cur);
    if (ok(r.price) && firstPrice.length < WINDOW) firstPrice.push(r.est / r.price);
    if (firstCur.length >= WINDOW && firstPrice.length >= WINDOW) break;
  }
  const kCurFirst = median(firstCur);
  const kPriceFirst = median(firstPrice);

  const recentCur: number[] = [];
  const recentPrice: number[] = [];
  const out: McapPoint[] = [];
  sorted.forEach((r, i) => {
    if (ok(r.est)) {
      out.push({ date: r.date, mcap: Math.round(r.est) });
      if (ok(r.cur)) recentCur.push(r.est / r.cur);
      if (ok(r.price)) recentPrice.push(r.est / r.price);
      if (recentCur.length > WINDOW) recentCur.shift();
      if (recentPrice.length > WINDOW) recentPrice.shift();
      return;
    }
    if (estOnly) return;
    const before = i < firstEst;
    const kCur = before ? kCurFirst : median(recentCur);
    const kPrice = before ? kPriceFirst : median(recentPrice);
    let v: number | null = null;
    if (ok(r.cur) && kCur !== null) v = r.cur * kCur;
    else if (ok(r.price) && kPrice !== null) v = r.price * kPrice;
    if (v !== null && v > 0) out.push({ date: r.date, mcap: Math.round(v) });
  });
  return out;
}

/** Sum several ids' series by date (each already a full series). */
export function sumByDate(series: McapPoint[][]): McapPoint[] {
  const m = new Map<string, number>();
  for (const s of series) for (const p of s) m.set(p.date, (m.get(p.date) ?? 0) + p.mcap);
  return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([date, mcap]) => ({ date, mcap }));
}
