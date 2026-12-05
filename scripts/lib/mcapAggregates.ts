/**
 * Market-cap aggregates across the tracked universe (data/raw/mcap) → the rows
 * of data/metrics/mcap-aggregates.json. Pure; compute-assets.ts does the I/O.
 *
 * Robustness rules (each a deliberate choice, tested in tests/mcapAggregates.test.ts):
 *
 * 1. Bounded forward-fill. A coin with no row on a date contributes its last
 *    known market cap if that value is at most `ffillDays` (default 14) days
 *    old. One coin's fetcher failing, or lagging BTC by a day at the end of the
 *    series, no longer drops it from the denominator and steps every dominance
 *    figure (the 2026-09-15 jump: 13 alts ended on 09-14 and BTC dominance
 *    leapt from 61.2% to 66.7% overnight). Past the bound the coin drops out,
 *    so a coin that genuinely stops trading eventually leaves the total; the
 *    freshness check (scripts/check-freshness.ts) flags the stale file long
 *    before then. A "coins present on both dates" denominator was rejected
 *    because it only works for changes between two dates, not for levels.
 *
 * 2. Stablecoin total. The tracked USDT/USDC/DAI caps cover ~85% of the
 *    stablecoin market. When the DefiLlama aggregate (data/raw/stables/
 *    aggregate.json) is available the stablecoin total is
 *    max(DefiLlama, tracked sum): DefiLlama for the full market, and the
 *    tracked sum where DefiLlama's early history (before mid-2020 it misses
 *    most of USDT on Omni) undercounts. Where DefiLlama has no value within the
 *    forward-fill bound the tracked sum is scaled by the last known
 *    DefiLlama/tracked ratio, so a stale DefiLlama file doesn't step the series
 *    down by the untracked ~$35B.
 *
 * 3. `total` = non-stablecoin caps + the stablecoin total above, so every
 *    dominance shares one denominator and stablecoin dominance plus BTC
 *    dominance ex-stablecoins are consistent with BTC dominance.
 *
 * 4. Market universe. The non-stablecoin sum is the wide universe's
 *    (`universeNonStable`: the top 150 coins by circulating market cap, see
 *    lib/universe.ts) wherever it has a value within the forward-fill bound,
 *    not just the ~30 registry coins, which left the total ~3% short and BTC
 *    dominance ex-stablecoins ~2 points high. Before the universe starts
 *    (2018-08) only the registry coins exist; their non-BTC part is scaled by
 *    the universe ÷ registry ratio of the alts on the universe's first day, so
 *    the series doesn't step at the seam.
 */

export interface McapAggregateInput {
  /** Output dates, ascending (BTC's mcap dates). */
  dates: string[];
  /** id → (date → market cap in USD). Must include "btc"; "eth", "usdt", "usdc" are used when present. */
  mcapsById: Map<string, Map<string, number>>;
  /** Ids counted as stablecoins. */
  stableIds: Set<string>;
  /** date → total stablecoin market cap in USD (DefiLlama), optional. */
  stableTotal?: Map<string, number>;
  /** date → BTC close in USD, for the BTC ÷ USDT dominance ratio; optional. */
  btcClose?: Map<string, number>;
  /** date → summed market cap (USD) of the wide non-stablecoin universe (includes BTC and ETH); optional. */
  universeNonStable?: Map<string, number>;
  /** Max age in days of a forward-filled market cap (default 14). */
  ffillDays?: number;
}

export interface McapAggregateRow {
  date: string;
  /** $B, tracked non-stablecoins + stablecoin total */
  total: number;
  btcDom: number;
  ethDom: number;
  /** $B, total − BTC */
  alt: number;
  /** $B, total − BTC − ETH − stablecoins */
  altExEthStables: number;
  /** BTC market cap ÷ stablecoin total */
  ssr: number | null;
  /** $B, stablecoin total */
  stables: number;
  /** $B, tracked USDT / USDC market caps */
  usdt: number | null;
  usdc: number | null;
  /** % change of the stablecoin total over 30 / 90 calendar days */
  stablesChg30d: number | null;
  stablesChg90d: number | null;
  /** stablecoin total ÷ total, % */
  stableDom: number;
  /** USDT ÷ total, % */
  usdtDom: number | null;
  /** BTC ÷ (total − stablecoins), % */
  btcDomExStables: number;
  /** BTC close ÷ USDT dominance (%) */
  btcUsdtDom: number | null;
  /** (total − BTC − stablecoins) ÷ BTC */
  altBtc: number;
  /** (total − BTC − stablecoins + USDC) ÷ BTC */
  altBtcUsdc: number | null;
  /** ETH market cap ÷ BTC market cap */
  ethBtc: number | null;
}

const DAY_MS = 86_400_000;

function dayNum(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

const B = (usd: number) => Math.round(usd / 1e6) / 1e3; // USD → $B, 3 dp
const pct = (num: number, den: number) => Number(((num / den) * 100).toFixed(2));
const ratio = (num: number, den: number) => Number((num / den).toFixed(4));

/**
 * Returns a lookup that, called with ascending dates, gives each series' value
 * on that date or its last value if no older than `maxAge` days, else undefined.
 */
export function forwardFiller(series: Map<string, number>, maxAge: number): (date: string) => number | undefined {
  let lastDay = -Infinity;
  let lastVal: number | undefined;
  return (date: string) => {
    const v = series.get(date);
    const d = dayNum(date);
    if (v !== undefined) {
      lastDay = d;
      lastVal = v;
      return v;
    }
    return d - lastDay <= maxAge ? lastVal : undefined;
  };
}

export function aggregateMcaps(input: McapAggregateInput): McapAggregateRow[] {
  const { dates, mcapsById, stableIds, stableTotal, btcClose, universeNonStable } = input;
  const ffillDays = input.ffillDays ?? 14;
  const fill = new Map([...mcapsById].map(([id, m]) => [id, forwardFiller(m, ffillDays)]));
  const fillStableTotal = stableTotal ? forwardFiller(stableTotal, ffillDays) : null;
  const fillUniverse = universeNonStable ? forwardFiller(universeNonStable, ffillDays) : null;
  let lastRatio = 1; // DefiLlama total ÷ tracked stable sum, last date both were known

  const tracked = dates.map((date) => {
    let nonStable = 0;
    let tracked = 0;
    const val = new Map<string, number>();
    for (const [id, f] of fill) {
      const v = f(date);
      if (v === undefined) continue;
      val.set(id, v);
      if (stableIds.has(id)) tracked += v;
      else nonStable += v;
    }
    let stables = tracked;
    const llama = fillStableTotal?.(date);
    if (llama !== undefined) {
      if (tracked > 0) lastRatio = Math.max(1, llama / tracked);
      stables = Math.max(llama, tracked);
    } else if (fillStableTotal) {
      stables = tracked * lastRatio;
    }
    return { date, nonStable, stables, val, universe: fillUniverse?.(date) };
  });

  // Registry-only days (before the universe starts, or a universe outage
  // past the forward-fill bound): scale the non-BTC part by the universe ÷
  // registry ratio of the alts on the universe's first day.
  const seam = tracked.find((r) => r.universe !== undefined && r.val.get("btc") !== undefined);
  const altScale = (() => {
    if (!seam) return 1;
    const btc = seam.val.get("btc")!;
    const ratio = (seam.universe! - btc) / (seam.nonStable - btc);
    return Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
  })();
  const raw = tracked.map((r) => {
    if (r.universe !== undefined) return { ...r, nonStable: r.universe };
    const btc = r.val.get("btc");
    if (!seam || btc === undefined) return r;
    return { ...r, nonStable: btc + (r.nonStable - btc) * altScale };
  });

  const stablesByDate = new Map(raw.map((r) => [r.date, r.stables]));
  const chg = (date: string, now: number, days: number): number | null => {
    const then = stablesByDate.get(shiftDate(date, -days));
    return then && then > 0 && now > 0 ? Number(((now / then - 1) * 100).toFixed(2)) : null;
  };

  return raw.map(({ date, nonStable, stables, val }) => {
    const btc = val.get("btc");
    if (btc === undefined) throw new Error(`aggregateMcaps: no BTC market cap on ${date}`);
    const eth = val.get("eth");
    const usdt = val.get("usdt");
    const usdc = val.get("usdc");
    const total = nonStable + stables;
    const altEx = nonStable - btc; // alts excluding stablecoins
    const usdtDom = usdt !== undefined ? (usdt / total) * 100 : null;
    const close = btcClose?.get(date);
    return {
      date,
      total: B(total),
      btcDom: pct(btc, total),
      ethDom: pct(eth ?? 0, total),
      alt: B(total - btc),
      altExEthStables: B(altEx - (eth ?? 0)),
      ssr: stables > 0 ? Number((btc / stables).toFixed(2)) : null,
      stables: B(stables),
      usdt: usdt !== undefined ? B(usdt) : null,
      usdc: usdc !== undefined ? B(usdc) : null,
      stablesChg30d: chg(date, stables, 30),
      stablesChg90d: chg(date, stables, 90),
      stableDom: pct(stables, total),
      usdtDom: usdtDom !== null ? Number(usdtDom.toFixed(3)) : null,
      btcDomExStables: pct(btc, nonStable),
      btcUsdtDom:
        close !== undefined && usdtDom !== null && usdtDom > 0 ? Math.round(close / usdtDom) : null,
      altBtc: ratio(altEx, btc),
      altBtcUsdc: usdc !== undefined ? ratio(altEx + usdc, btc) : null,
      ethBtc: eth !== undefined ? ratio(eth, btc) : null,
    };
  });
}
