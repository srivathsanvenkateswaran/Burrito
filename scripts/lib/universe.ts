/**
 * The wide coin universe behind the market-wide aggregates: total market cap
 * and dominance, the altcoin season index and advance/decline breadth.
 *
 * Burrito's ~30 registry coins leave the total about 3% short of the whole
 * market and turn "top 50" and "top 100" indices into "top 22–27". The
 * universe is every coin on the Coin Metrics community API with an estimated
 * circulating market cap (CapMrktEstUSD, ~860 assets), stored as one daily
 * snapshot of the largest UNIVERSE_SIZE by market cap
 * (data/raw/universe/top.json, written by scripts/fetch-universe.ts).
 * Stablecoins (counted separately through the DefiLlama total) and wrapped,
 * staked or bridged copies of another coin (WBTC, stETH, jitoSOL…, which
 * would count the same BTC, ETH or SOL twice) are left out before ranking.
 * Gold tokens stay in the market total but are left out of the altcoin
 * season index and breadth, which ask how freely floating coins behave.
 *
 * These coins only feed the aggregates. Per-asset pages and the dashboard
 * still cover the registry (scripts/lib/assets.ts) alone.
 */

export const UNIVERSE_START = "2018-08-01";
/** Coins stored per day; also the market-total universe. */
export const UNIVERSE_SIZE = 150;
export const ALTSEASON_TOP = 50;
export const ALTSEASON_WINDOW = 90;
export const BREADTH_TOP = 100;
/** 20 weeks of daily closes. */
export const BREADTH_SMA_DAYS = 140;
/** First day of the published altseason and breadth series. */
export const INDEX_START = "2019-01-01";

/** Dollar (and other fiat) stablecoins on Coin Metrics; the price test below catches new ones. */
export const STABLECOINS = new Set([
  "usdt", "usdc", "dai", "busd", "tusd", "usdp", "pax", "gusd", "husd", "lusd", "frax", "frxusd",
  "crvusd", "gho", "usdd", "fdusd", "pyusd", "rlusd", "usde", "usds", "usd0", "usd1", "usdf", "usdg",
  "usdr", "usdy", "usat", "usdk", "cusd", "bfusd", "u_unitedstables", "susde", "sdai", "ageur",
  "eurc", "eurt", "tryb", "xsgd",
]);

/**
 * Wrapped, staked, restaked and bridged versions of another coin, plus
 * `rndr`, the pre-migration Render token Coin Metrics still prices beside
 * `render`. The ratio test below catches new ones.
 */
export const DERIVATIVES = new Set([
  "wbtc", "cbbtc", "lbtc", "fbtc", "solvbtc", "hbtc", "renbtc", "steth", "wsteth", "weth", "eeth",
  "weeth", "meth", "rseth", "sweth", "ethx", "frxeth", "lseth", "wbeth", "jitosol", "msol", "bnsol",
  "stsol", "wsol", "rndr",
]);

/** Commodity-backed tokens: part of the market total, not of the altcoin indices. */
export const PEGGED = new Set(["xaut", "paxg"]);

export type CoinClass = "coin" | "stable" | "derivative";

export interface PricePoint {
  date: string;
  price: number;
}

const DERIVATIVE_REFS = ["btc", "eth", "sol", "bnb"];

/**
 * Explicit lists first; otherwise, over the last 30 priced days, a coin is a
 * stablecoin when ≥ 90% of its prices sit within 3% of $1, and a derivative
 * when its price divided by BTC, ETH, SOL or BNB holds between 0.8 and 2
 * with under 1% relative spread (stETH ≈ 1.00 ETH, wstETH ≈ 1.17 ETH).
 * Fewer than 20 priced days: a coin.
 */
export function classifyCoin(
  id: string,
  prices: PricePoint[],
  refs: Map<string, Map<string, number>>,
): CoinClass {
  if (STABLECOINS.has(id)) return "stable";
  if (DERIVATIVES.has(id)) return "derivative";
  const recent = prices.filter((p) => p.price > 0).slice(-30);
  if (recent.length < 20) return "coin";
  const nearPar = recent.filter((p) => p.price > 0.97 && p.price < 1.03).length;
  if (nearPar >= 0.9 * recent.length) return "stable";
  for (const ref of DERIVATIVE_REFS) {
    if (ref === id) continue;
    const rp = refs.get(ref);
    if (!rp) continue;
    const ratios = recent.flatMap((p) => {
      const r = rp.get(p.date);
      return r && r > 0 ? [p.price / r] : [];
    });
    if (ratios.length < 20) continue;
    const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    const sd = Math.sqrt(ratios.reduce((a, b) => a + (b - mean) ** 2, 0) / ratios.length);
    if (mean > 0.8 && mean < 2 && sd / mean < 0.01) return "derivative";
  }
  return "coin";
}

/** `[id, price, market cap in $M]` */
export type SnapshotCoin = [string, number, number];
/** One day: the largest coins by market cap, descending. */
export type Snapshot = [string, SnapshotCoin[]];

export interface UniverseEntry {
  id: string;
  price: number;
  mcap: number; // USD
}

/** Rank one day's coins by market cap and keep the top `size`. */
export function buildSnapshot(date: string, entries: UniverseEntry[], size = UNIVERSE_SIZE): Snapshot {
  const coins = entries
    .filter((e) => e.price > 0 && e.mcap > 0)
    .sort((a, b) => b.mcap - a.mcap)
    .slice(0, size)
    .map((e): SnapshotCoin => [e.id, Number(e.price.toPrecision(6)), Math.round(e.mcap / 1e6)]);
  return [date, coins];
}

/** date → summed market cap (USD) of each day's top `top` coins. */
export function universeTotals(snaps: Snapshot[], top = UNIVERSE_SIZE): Map<string, number> {
  return new Map(snaps.map(([date, coins]) => [date, coins.slice(0, top).reduce((s, c) => s + c[2], 0) * 1e6]));
}

function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function priceIndex(snaps: Snapshot[]): Map<string, Map<string, number>> {
  const byDate = new Map<string, Map<string, number>>();
  for (const [date, coins] of snaps) byDate.set(date, new Map(coins.map((c) => [c[0], c[1]])));
  return byDate;
}

/** The day's top `top` coins that are free-floating (no gold tokens), descending. */
function topCoins(coins: SnapshotCoin[], top: number, exclude: Set<string>): SnapshotCoin[] {
  return coins.filter((c) => !exclude.has(c[0])).slice(0, top);
}

export interface AltseasonRow {
  date: string;
  /** % of compared alts whose return beat the benchmark's */
  value: number;
  /** alts compared (top-N members with a price `windowDays` earlier) */
  count: number;
}

/**
 * Altcoin season index: of each day's top `top` coins (gold tokens left
 * out; the benchmark itself counts toward the top but is not compared), the
 * share whose `windowDays` return beat the benchmark's. Membership is taken
 * on the day itself. A coin without a snapshot price `windowDays` earlier
 * (outside the stored universe then, or not yet listed) is not counted.
 */
export function altseasonIndex(
  snaps: Snapshot[],
  {
    top = ALTSEASON_TOP,
    windowDays = ALTSEASON_WINDOW,
    benchmark = "btc",
    from = INDEX_START,
    exclude = PEGGED,
    minCount = 10,
  }: { top?: number; windowDays?: number; benchmark?: string; from?: string; exclude?: Set<string>; minCount?: number } = {},
): AltseasonRow[] {
  const prices = priceIndex(snaps);
  const out: AltseasonRow[] = [];
  for (const [date, coins] of snaps) {
    if (date < from) continue;
    const past = prices.get(shiftDate(date, -windowDays));
    const now = prices.get(date)!;
    const b0 = past?.get(benchmark);
    const b1 = now.get(benchmark);
    if (!past || !b0 || !b1) continue;
    const bench = b1 / b0;
    let beat = 0;
    let count = 0;
    for (const [id, price] of topCoins(coins, top, exclude)) {
      if (id === benchmark) continue;
      const then = past.get(id);
      if (!then) continue;
      count++;
      if (price / then > bench) beat++;
    }
    if (count >= minCount) out.push({ date, value: Number(((beat / count) * 100).toFixed(1)), count });
  }
  return out;
}

export interface BreadthRow {
  date: string;
  adv: number;
  dec: number;
  advPct: number | null;
  /** running sum of advances − declines since `from` */
  adi: number;
  /** |advances − declines| */
  abi: number;
  /** % of members with a full 20-week window whose close is above its 20-week SMA */
  above20wPct: number | null;
}

/**
 * Advance/decline breadth over each day's top `top` coins (gold tokens left
 * out): a coin advances when its close is above the previous day's close
 * (for a 24/7 market the same as close above open). Members without the
 * previous day's price are not counted. The 20-week SMA needs `smaDays`
 * consecutive daily prices; members without them don't count toward
 * `above20wPct`, which needs at least `minMa` members with one.
 */
export function breadthIndex(
  snaps: Snapshot[],
  {
    top = BREADTH_TOP,
    smaDays = BREADTH_SMA_DAYS,
    from = INDEX_START,
    exclude = PEGGED,
    minMa = 10,
  }: { top?: number; smaDays?: number; from?: string; exclude?: Set<string>; minMa?: number } = {},
): BreadthRow[] {
  const prices = priceIndex(snaps);
  // Rolling SMA per coin over runs of consecutive days.
  const sma = new Map<string, Map<string, number>>();
  const runs = new Map<string, { last: string; window: number[]; sum: number }>();
  for (const [date, coins] of snaps) {
    for (const [id, price] of coins) {
      let run = runs.get(id);
      if (!run || shiftDate(run.last, 1) !== date) {
        run = { last: date, window: [], sum: 0 };
        runs.set(id, run);
      }
      run.last = date;
      run.window.push(price);
      run.sum += price;
      if (run.window.length > smaDays) run.sum -= run.window.shift()!;
      if (run.window.length === smaDays) {
        let m = sma.get(id);
        if (!m) sma.set(id, (m = new Map()));
        m.set(date, run.sum / smaDays);
      }
    }
  }

  const out: BreadthRow[] = [];
  let adi = 0;
  for (const [date, coins] of snaps) {
    if (date < from) continue;
    const prev = prices.get(shiftDate(date, -1));
    let adv = 0;
    let dec = 0;
    let above = 0;
    let withMa = 0;
    for (const [id, price] of topCoins(coins, top, exclude)) {
      const p0 = prev?.get(id);
      if (p0) {
        if (price > p0) adv++;
        else if (price < p0) dec++;
      }
      const m = sma.get(id)?.get(date);
      if (m !== undefined) {
        withMa++;
        if (price > m) above++;
      }
    }
    adi += adv - dec;
    out.push({
      date,
      adv,
      dec,
      advPct: adv + dec > 0 ? Number(((adv / (adv + dec)) * 100).toFixed(1)) : null,
      adi,
      abi: Math.abs(adv - dec),
      above20wPct: withMa >= minMa ? Number(((above / withMa) * 100).toFixed(1)) : null,
    });
  }
  return out;
}

/** Parse data/raw/universe/top.json's rows. */
export function parseUniverse(json: { rows: Snapshot[] }): Snapshot[] {
  return [...json.rows].sort((a, b) => a[0].localeCompare(b[0]));
}
