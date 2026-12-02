---
title: Data Sources & Pipeline
tags: [burrito, data, architecture]
---

# Data Sources & the Self-Updating Pipeline

Burrito runs unattended. Every day a GitHub Actions cron fetches new data, recomputes
every metric (including refitting all quantile fans), commits the result to git, and the
site redeploys. This page documents each link in that chain.

## The daily loop

1. `data:update` — rebuild BTC's last 10 days: close = Coin Metrics' USD reference rate (`PriceUSD`), candle = Binance BTC/USDT rescaled by its 7-day median level against that close; the newest day keeps the raw Binance candle until Coin Metrics publishes it, and blockchain.info is the last resort
2. `data:assets` — same for the other 26 tracked coins (TON continues from Kraken since Binance halted TONUSDT)
3. `data:external` — Fear & Greed, Fed balance sheet (FRED)
4. `data:fred` — 24 US macro series
5. `data:mcaps` — circulating market caps for the registry coins (Coin Metrics `CapMrktEstUSD`, backcast before mid-2019)
6. `data:universe` — daily top-150 coin snapshot (Coin Metrics, ~10 requests) for total market cap, dominance, altseason and breadth; non-fatal if it fails
7. `data:onchain` — Coin Metrics on-chain, blockchain.com network stats, Wikipedia views
8. `data:equities` — daily bar for each of the 29 equities, 3 indices, gold, silver and DXY (Yahoo, Nasdaq.com/Cboe/Naver fallback; gold and silver are spot derived from the GLD and SLV trusts); non-fatal if it fails
9. `data:stables` — USDT circulating supply (DefiLlama); non-fatal if it fails. `data:stables-total` then fetches the total stablecoin market cap (DefiLlama, all stablecoins) the same way
10. `data:sec` — SEC shares outstanding for equity market cap; **runs Mondays only** (and on manual dispatch) since filings update quarterly, not daily
11. `data:derivs` — futures/options OI and long/short positioning (upsert; history accumulates)
12. `data:compute` — the full per-asset suite (fans, risk, cycles, TA) for all 38 full-suite assets: BTC, ETH, SOL, 29 equities, 3 indices, gold, silver, DXY
13. `data:compute-assets` — cross-asset aggregates: `assets-summary.json`, market-cap aggregates over the top-150 universe (dominance variants, stablecoin total, SSR, mcap ratios; a gap is carried at the last value for up to 14 days), altseason (top 50), breadth (top 100)
14. `data:compute-stables` — USDT supply-only derived series
15. `data:compute-cross` — cross-asset correlations and normalized comparisons (crypto vs equities, BTC vs SPX/NVDA, …)
16. `data:compute-onchain` — Bitcoin on-chain derived metrics
17. `docs:generate` — chart reference + daily [[snapshot]] regenerated
18. git commit → GitHub Actions deploys the static export to Cloudflare Workers
18. `data:check` — staleness guard: fails the run when any full-suite or summary asset's
    raw series is more than 4 days (crypto) or 5 days (equities/indices; Samsung 8 for KRX
    holidays) behind the newest BTC candle. It runs after the commit, so partial updates
    still land and deploy, but the run goes red. Stale Binance futures files are printed as
    warnings only.

A missed day self-heals: every fetcher requests *everything since its last stored candle*.
A **separate** `backfill-equities.yml` workflow (manual trigger only) re-runs the equity
full-history backfill from a GitHub-hosted (US) runner, where Yahoo answers instead of
429ing — see below.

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

## Storage philosophy

All data is **flat JSON committed to the repo** (~40MB). Historical daily data is
immutable, so files are append-only; every cron commit is a human-reviewable diff. Raw
data (`data/raw/`) and derived metrics (`data/metrics/`) are separated so formula changes
recompute without refetching. The site is fully static — visitors never hit an API.

## Known gaps

Tracked in the open: TON's Binance feed ended June 2026 (pair halted; continued from Kraken);
Binance futures OI/long-short cannot update from US runners (gap 2026-07-05 → 2026-11-02);
MKR retired after the Sky migration; total market cap is the top 150 coins on Coin Metrics'
free tier plus DefiLlama's stablecoin total. Mid-2021 BTC dominance ex-stablecoins reads
~0.5 pt above whole-market references, probably because the free tier misses some coins
that were large then (HEX, for one, is not covered). ~24 ITC-catalog charts
are unbuildable without paid data (Santiment social, X/YouTube history, CDD/SOPR family).
Equity history committed to the repo from local development is capped at 10 years
(Nasdaq.com's fallback window) for most names, until `backfill-equities.yml` runs from a
US-based GitHub runner and lands full listing history — see [[assets]] and [[faq]].
