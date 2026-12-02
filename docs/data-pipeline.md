---
title: Data Sources & Pipeline
tags: [burrito, data, architecture]
---

# Data Sources & the Refresh Pipeline

Burrito is a local app. Its data lives in one DuckDB file, `data/burrito.duckdb`, and a
refresh (`npm run data:refresh`, or **Update** in the app's header) fetches everything
new since the last stored day, recomputes every metric (including the quantile fans) and
swaps the result in. This page documents each step, where the data lives, and how to
back it up.

## Refreshing

The header shows how current the data is. When it is behind it reads
"Data through Nov 28 · 4 days behind · Update"; otherwise a quiet "Dec 1 · updated 2h
ago". "Behind" counts the bars a series is missing against the newest one it should have:
the last closed UTC day for crypto (and the on-chain, market-cap and derivatives feeds),
the last NYSE trading day for US equities, indices, metals and the dollar (weekends and
NYSE holidays skipped). The popover lists every source group, the last run, and a setting
to update automatically when the app opens and the data is behind (stored in the
browser).

**Update** starts `scripts/pipeline.ts` as a background process and streams its progress
into the popover: each step's start, its result ("26 assets +4 days", "FRED: 3 of 60
updated") and its latest log line (a Yahoo 429 and the retry show up there). A second
click, a second tab or a refresh already running from the terminal attaches to the same
run. When it finishes, the charts on screen refetch and the page's numbers update without
a reload. `npm run data:refresh` prints the same progress in the terminal.

How a run works:

- **One at a time.** `data/.refresh.lock` holds the running pipeline's pid; a lock left by a
  crashed run is ignored.
- **On a copy.** The live file is cloned to `data/burrito.refresh.duckdb` and every step
  runs as its own process against the clone, so the app keeps serving the old data until
  the new data is complete, and a crash leaves the live file untouched.
- **Partial failures are fine.** A failing step is recorded and the remaining steps still
  run; optional steps (the workflow's `continue-on-error` ones) count as warnings.
- **At the end** the run is recorded in `update_runs` and `source_status`, the clone is
  compacted into a fresh file (replaced tables leave free blocks behind), exported to
  `data/backups/<run id>/` as Parquet (the last five are kept) and renamed over
  `data/burrito.duckdb`. Saving takes about two seconds.
- Progress events are NDJSON, on stdout with `--json` and always in `data/.refresh.log`,
  which the app tails.

A full refresh after four days away took about 5½ minutes on 2026-12-02, most of it the
equity fetch (Yahoo, about one symbol per second) and FRED (60 series); the compute steps
take about 35 seconds. `npm run data:refresh -- --compute` skips the fetchers and
`-- --only btc,crypto,compute` runs a subset.

## The steps

In order (`scripts/pipeline.ts`; each is also an `npm run` script):

1. `data:update` — rebuild BTC's last 10 days: close = Coin Metrics' USD reference rate (`PriceUSD`), candle = Binance BTC/USDT rescaled by its 7-day median level against that close; the newest day keeps the raw Binance candle until Coin Metrics publishes it, and blockchain.info is the last resort
2. `data:assets` — same for the other 26 tracked coins (TON continues from Kraken since Binance halted TONUSDT)
3. `data:external` — Fear & Greed, Fed balance sheet (FRED)
4. `data:fred` — 24 US macro series
5. `data:mcaps` — circulating market caps for the registry coins (Coin Metrics `CapMrktEstUSD`, backcast before mid-2019)
6. `data:universe` — daily top-150 coin snapshot (Coin Metrics, ~10 requests) for total market cap, dominance, altseason and breadth; non-fatal if it fails
7. `data:onchain` — Coin Metrics on-chain, blockchain.com network stats, Wikipedia views
8. `data:equities` — daily bar for each of the 29 equities, 3 indices, gold, silver and DXY (Yahoo, Nasdaq.com/Cboe/Naver fallback; gold and silver are spot derived from the GLD and SLV trusts); non-fatal if it fails
9. `data:stables` — USDT circulating supply (DefiLlama); non-fatal if it fails. `data:stables-total` then fetches the total stablecoin market cap (DefiLlama, all stablecoins) the same way
10. `data:sec` — SEC shares outstanding for equity market cap; runs when the stored counts are more than 7 days old, since filings update quarterly, not daily
11. `data:derivs` — futures/options OI and long/short positioning (upsert; history accumulates)
12. `data:compute` — the full per-asset suite (fans, risk, cycles, TA) for all 38 full-suite assets: BTC, ETH, SOL, 29 equities, 3 indices, gold, silver, DXY
13. `data:compute-assets` — cross-asset aggregates: the asset summary, market-cap aggregates over the top-150 universe (dominance variants, stablecoin total, SSR, mcap ratios; a gap is carried at the last value for up to 14 days), altseason (top 50), breadth (top 100)
14. `data:compute-stables` — USDT supply-only derived series
15. `data:compute-cross` — cross-asset correlations and normalized comparisons (crypto vs equities, BTC vs SPX/NVDA, …)
16. `data:compute-onchain` — Bitcoin on-chain derived metrics
17. `data:compute-events` — event studies (rate hikes, IPOs, shutdowns, …) and the `events` table
18. `docs:generate` — chart reference + [[snapshot]] regenerated
19. `data:check` — staleness guard: reports any full-suite or summary asset whose raw
    series is more than 4 days (crypto) or 5 days (equities/indices; Samsung 8 for KRX
    holidays) behind the newest BTC candle. Stale Binance futures series are warnings only.

A missed day self-heals: the price fetchers start from the last stored day (with a few
days of overlap to repair a provisional bar), Coin Metrics on-chain, blockchain.com and
Wikimedia fetch from a week before it and upsert, and the small series that providers
revise (FRED, Fear & Greed, DefiLlama, Coin Metrics market caps) are refetched whole and
replaced. `npm run data:backfill`, `data:backfill-equities` and `data:metals-history`
rebuild full histories and are not part of a refresh.

## Sources and their honesty notes

| Source | Provides | Caveat |
|---|---|---|
| Binance spot | daily OHLCV, 27 assets + SOL | listings start 2017+ (SOL 2020-08-11). For BTC only the candle shape is used: each candle is rescaled by the 7-day median of Coin Metrics' close ÷ Binance's (one day's gap would move real wicks by up to 12%), because BTC/USDT ran 1.5–6% above USD while USDT traded below par (Oct–Nov 2018). Fetched from `data-api.binance.vision` (public market-data mirror) first, `api.binance.com` second: the latter returns **HTTP 451 to US IPs**, including GitHub-hosted runners, which froze every alt from 2026-09-14 to 2026-12-01 |
| Kraken | TON/USD daily OHLCV after 2026-06-30 | Binance halted TONUSDT (status `BREAK`); Kraken volume is far smaller than Binance's was, so TON's volume steps down at the seam |
| Binance futures | OI, long/short | **only 30 days retro** — burrito accumulates history forward from July 2026. `fapi.binance.com` also returns 451 to US runners and has no unblocked mirror, so the cron cannot update these; history after 2026-07-04 only exists where a non-US run filled the trailing 30 days |
| Coin Metrics (community) | BTC's daily close (`PriceUSD` reference rate, 2010 →); circulating market caps (`CapMrktEstUSD`) for the registry coins and the top-150 universe; MVRV, addresses, fees, exchange flows | CC BY-NC 4.0. Free tier lacks SOPR/CDD/HODL; realized cap derived as mcap ÷ MVRV. `CapMrktEstUSD` starts 2019-06-22: earlier market caps are backcast from `CapMrktCurUSD` (or price) times the first Est/Cur ratio, which keeps XRP's escrow out. `CapMrktCurUSD` alone counted total supply (XRP $94.7B vs $59B circulating) |
| Yahoo BTC-USD | BTC intraday range 2014-09-17 → 2017-08-16 | candle shape only, rescaled to Coin Metrics' level (7-day median ratio); before 2014-09 BTC is close-only |
| Yahoo Finance | daily OHLCV + adjusted close for all 29 equities and 3 indices, the GLD and SLV trusts (gold and silver spot: share price ÷ metal per share, which decays at the 0.40% / 0.50% fee; GLD from 2004-11-18, SLV from 2006-04-28, COMEX front month before that) and DXY, full listing history | **429s from non-US IPs**, including this repo's local dev; GitHub-hosted runners are US-Azure IPs and work — see [[faq]]. Full history is requested with `period1/period2`: `range=max` silently returns weekly/monthly bars. The spoofed-browser UA is throttled first, so a 429 is retried once with a plain UA |
| World Bank Pink Sheet | gold and silver monthly average prices, 1968-04 onward (`data:metals-history`, one-off) | monthly averages, not closes; CC BY 4.0; used only before the futures history starts (2000-08) |
| Deutsche Bundesbank | gold 1968-06-18 → 1998-12-30: Frankfurt gold fixing (DEM/kg) ÷ Frankfurt USD fixing (`data:metals-history`, one-off) | series discontinued end-1998; no free daily gold for 1999-01 → 2000-08, so the daily file has a gap there |
| Nasdaq.com | equity/index OHLCV fallback when Yahoo 429s | **10-year window only**, split-adjusted but not dividend-adjusted |
| Cboe | S&P 500 close-only fallback (`SPX_History.csv`) | 1975 onward, no key, close only; Yahoo `^GSPC` (1927 onward) is primary |
| Naver Finance | Samsung Electronics (005930) daily OHLCV in KRW | primary source (Yahoo `005930.KS` as fallback); loose non-strict JSON |
| DefiLlama | USDT circulating supply; total stablecoin market cap | daily since 2017-11-29, no key. The total misses most early USDT before mid-2020, so the tracked USDT/USDC/DAI sum is used where it is larger |
| SEC (XBRL frames + companyfacts) | shares outstanding for equity market cap | quarterly cadence; requires a UA with contact info or requests are rejected |
| FRED | US macro | official; monthly/quarterly series lag by design |
| blockchain.com | hash rate, miner revenue | USD series start Aug 2010 |
| Deribit | options OI | snapshot-only; accumulates daily |
| alternative.me | Fear & Greed | begins Feb 2018 |
| Wikimedia | pageviews | begins Jul 2015; 2-day lag |

## Equity fetchers

`scripts/lib/equityData.ts` holds one function per source (`fetchYahooDaily`,
`fetchNasdaqDaily`, `fetchCboeSpx`, `fetchNaverDaily`) plus `fetchAssetDaily(def)`, which
dispatches on the asset's registry `price.kind` and falls through to `price.fallback` on
failure. `scripts/update-equities.ts` runs the daily incremental fetch (last ~10 days,
merged idempotently by date); `scripts/backfill-equities.ts` does the same for full
history and is what `backfill-equities.yml` runs from a US runner. A split is detected by
comparing a freshly fetched close against the stored one for the same date — a >5%
disagreement triggers a full refetch rather than a silently wrong appended bar.

## Where the data lives

`data/burrito.duckdb` (about 90 MB; gitignored, as are `data/backups/` and the refresh's
working files). Until 2026-12 the data was JSON committed to this repo (`data/raw`,
`data/metrics`); that history is still in git, and `npm run db:import -- --from-git`
builds a database from the last committed JSON (a fresh clone starts there, then runs
`npm run data:refresh`).

Every dataset keeps the name of the file it used to be (`raw/btc/daily`,
`raw/fred/dgs10`, `metrics/eth/ta`), and `src/lib/store/` returns exactly the object that
file held. Where the rows live:

| Table | Holds |
|---|---|
| `prices` | daily candles for every asset (`asset_id, date, open, high, low, close, adj_close, volume, volume_usd, source`); `source` is per row because some series are spliced (BTC: Coin Metrics close with Binance wicks; gold: Bundesbank fixing, then the GLD-derived spot) |
| `assets` | the registry: symbol, name, class, sector, quote currency, price source |
| `series` + `observations` | every single-value series, one row per day: `fred:<id>`, `coinmetrics:btc:<metric>`, `coinmetrics:mcap:<coin>`, `blockchain.info:<chart>`, `binance:<file>:<field>`, `deribit:…`, `defillama:stables:total`, `alternative.me:fear-greed`, `wikimedia:pageviews:<article>`, `bis:cbta:<area>`, `worldbank:<metal>-monthly`, `sec:shares:<id>` |
| `universe_snapshots` | the daily top-150 coins (rank, price, market cap) |
| `events` | named dates: FOMC decisions, rate hikes and cuts, first hikes, elections, shutdowns, IPOs, halvings, … |
| `asset_metrics`, `asset_ta`, `asset_fan`, `asset_monthly_returns`, `stable_supply` | the per-asset suite (risk, fair value, moving averages, TA, fan) |
| `mcap_aggregates`, `altseason`, `breadth`, `portfolios`, `onchain_btc`, `onchain_eth`, `onchain_risk_btc` | market-wide derived series |
| `blobs` | small irregular outputs kept as JSON (event studies, distributions, comparisons, correlations, the asset summary) |
| `datasets` | the catalog: one row per dataset with its kind, header, row count and first/last date |
| `update_runs`, `source_status`, `meta` | refresh history, last result per fetch step, the data version |

Schema changes are numbered SQL files in `src/lib/store/migrations/`, applied by any
script that opens the database for writing (or `npm run db:migrate`). A derived table
refuses a field it has no column for, so a new metric needs a migration rather than
disappearing silently. Raw data and derived metrics stay separate, so a formula change
recomputes without refetching (`npm run data:refresh -- --compute`).

The app opens the file read-only and only while it is reading, so a script can write to
it while the app runs (it waits for the lock). Charts are cached in memory per data
version (the file's identity); a refresh, a restore or a script writing to the file
clears the cache.

`npm run sql -- "SELECT …"` runs read-only SQL against it, with file access disabled.

## Backups

- Every successful refresh writes `data/backups/<run id>/` (DuckDB `EXPORT DATABASE`:
  Parquet per table plus the schema, about 55 MB) and keeps the last five.
- `npm run db:backup` writes one on demand.
- `npm run db:restore` rebuilds `data/burrito.duckdb` from the newest snapshot
  (`-- <stamp>` for another, `-- --list` to see them). The old file is kept as
  `data/burrito.before-restore.duckdb`.
- To keep a copy elsewhere, copy a snapshot directory, or the `.duckdb` file while no
  refresh is running.

## Known gaps

Tracked in the open: TON's Binance feed ended June 2026 (pair halted; continued from Kraken);
Binance futures OI/long-short cannot update from US runners (gap 2026-07-05 → 2026-11-02);
MKR retired after the Sky migration; total market cap is the top 150 coins on Coin Metrics'
free tier plus DefiLlama's stablecoin total. Mid-2021 BTC dominance ex-stablecoins reads
~0.5 pt above whole-market references, probably because the free tier misses some coins
that were large then (HEX, for one, is not covered). ~24 ITC-catalog charts
are unbuildable without paid data (Santiment social, X/YouTube history, CDD/SOPR family).
Equity history fetched from outside the US is capped at 10 years (Nasdaq.com's fallback
window) for most names. That only matters for a full backfill: a refresh fetches the last
few days, and the stored history already goes back to each listing (AAPL from 1980) — see
[[assets]] and [[faq]].
