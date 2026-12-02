---
title: FAQ
tags: [burrito, faq]
---

# FAQ

## Why do your numbers differ from Into The Cryptoverse / Glassnode / CoinMarketCap?

Three honest reasons. (1) **Different models**: the risk metric is burrito's reconstruction of
ITC's, exact in form for Bitcoin and fitted to a handful of published values for everything
else (see [[risk-metric]]), so values differ by a few hundredths for Bitcoin and more for
other assets. (2) **Different universes**: dominance and total-market-cap use
burrito's ~31 tracked assets, not every coin in existence — shapes match, levels sit a few
points apart. (3) **Different sources**: free-tier data (see [[data-pipeline]]) sometimes
means estimates where paid platforms have exact figures (some alt market caps).

## How often does it update?

When you ask it to. The header shows how far behind the data is ("Data through Nov 28 ·
4 days behind"); **Update** there (or `npm run data:refresh`) fetches everything from the
last stored day to now and recomputes. You can also tell it to update by itself whenever
you open Burrito and the data is behind. See [[data-pipeline]]. The footer of every chart
shows the data-through date. Intraday moves won't appear — by design; this is a
daily-granularity app.

## Is the risk metric financial advice?

No. It's a statistical description of where price sits relative to its own history —
see [[risk-metric]] for exactly what it can and cannot say. Nothing here is advice.
Just a burrito.

## Why is [some coin] missing?

The universe is coins with a Binance USDT spot pair plus reliable market-cap data.
Adding one is a single registry line + a backfill run — the pipeline handles the rest.

## How far back does equity and index history go?

To each stock's listing (AAPL 1980-12-12, MSFT 1986, AMZN 1997, NVDA 1999, TSLA 2010)
and, for the indices, as far as Yahoo serves daily bars: S&P 500 from 1927-12-30 (close
only until 1962), Nasdaq Composite from 1971, Nasdaq-100 from 1985. Until December 2026
most equities stopped at 2016: Yahoo's `range=max` quietly returns weekly or monthly bars
for long histories, and its browser-UA requests were being rate-limited from this
machine, so the backfill fell back to Nasdaq.com's 10-year window. The fetcher now asks
for an explicit 1900 → today window and retries a 429 with a plain UA, and the full
backfill runs locally as well as from the `backfill-equities.yml` workflow (manual
trigger, see [[data-pipeline]]). Prices are split-adjusted closes (Yahoo `close`), not
dividend-adjusted. The fetch is idempotent: running it again only fills gaps unless a
source disagrees with the stored series, in which case the longer series is kept whole.

## Why is there no chart for SpaceX (SPCX) yet on some pages?

There is a SpaceX asset in the registry and it does have charts — but SPCX only listed on
Nasdaq on 2026-06-12, so as of this writing its price history is 64 trading days long.
Charts that need a meaningful lookback (200-day moving averages, the quantile fan, cycle
detection) will look sparse or flat-lined until more history accumulates; nothing is
broken, the company is just three months old on the exchange.

## What benchmark does each asset compare itself against?

Coins compare against Bitcoin (the question being "did this beat just holding BTC");
Bitcoin itself compares against the S&P 500 (the question being "did this beat plain
equity exposure"); every other equity and the Nasdaq indices compare against the S&P 500;
and the S&P 500 compares against the Nasdaq-100. See the `vs-benchmark` chart in
[[charts/index|the chart reference]].

## Why did a chart's history change slightly overnight?

Derived metrics (risk, fans, aggregates) are recomputed from scratch daily. Risk takes its
low and high from the whole history, so a new extreme moves every earlier reading, and the
fan refits on all data — so curves shift as each day arrives.
Raw price history never changes.

## Can I use the data / fork the site?

Yes — MIT-licensed code. The data lives in your local database (`npm run sql` queries it,
`npm run db:backup` exports it as Parquet); the JSON it started from is in the repo's git
history. The underlying data
belongs to its sources (Binance, Coin Metrics, FRED, etc.); check their terms before
commercial use. Attribution appreciated. 🌯
