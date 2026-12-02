---
title: Risk Charts
tags: [burrito, charts, risk]
---

# Risk Charts

8 charts. Part of the [[charts/index|chart reference]].

## Risk Metric

*0–1 price risk: how far price sits above its 350-day average, scaled by the asset's own history.*

The risk metric compresses "how stretched is price right now?" into a number between 0 and 1. It divides price by its 350-day simple moving average, subtracts the lowest ratio Bitcoin has ever printed, and scales the result by the largest value of the same quantity, so 0 is the cheapest reading in the history and 1 the most extended. For Bitcoin the extension is also multiplied by the market's age in days raised to 0.83, so a later cycle's top is judged against a smaller multiple than an earlier one, and the result is raised to the power 0.52, which lifts the middle of the range. Other coins use the same form with no age weight.

How to use it: low readings (green, below 0.2) have coincided with bear-market bottoms and accumulation zones; high readings (red, above 0.8) with euphoric tops where risk-reward favors taking profit. For Bitcoin the model reads 0.98 at the April 2013 top, 1.00 on 2017-12-16, 0.11 at the December 2018 low, 0.19 at the November 2022 low and 0.00 at the January 2015 low. It is a slow valuation signal, not a trade timer.

Provenance: the Bitcoin formula was recovered from the risk ladder and chart Benjamin Cowen publishes at IntoTheCryptoverse (ITC). It reproduces his 2024-07-23 ladder within 3% and four dated readings within 0.03. The constants for the other coins were fitted to seven dashboard values and miss by 0.09 on average (TRX by 0.22). All constants were fitted with hindsight, and the low and high are full-history extremes, so every reading moves when a new extreme arrives.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/risk)

## Quantile Regression Fan

*Fan chart from asymmetric quadratic quantile regression: the range of price around its own long-run trend.*

Each curve is a separate quadratic quantile regression of log price against log time: the 0.50 curve is the median trend (fair value), while the 0.01 and 0.99 curves bound the historically cheapest and most euphoric extremes. Unlike a least-squares fit, quantile regression is robust to bubbles — the median curve ignores outliers instead of being dragged by them — and fitting each quantile separately lets the fan be asymmetric, wider above than below, like Bitcoin's actual return distribution.

Every band is fit on the full history and rearranged so curves can't cross. Price touching the lower curves has marked every major bottom; riding the upper curves, every mania phase. Price's interpolated position between the curves is published as `fanPosition` in the daily data. It is not the risk metric, which is measured against a moving average instead.

For Bitcoin the chart also draws the all-data logarithmic regression, a plain least-squares fit of ln(price) on ln(days since the 2009-01-03 genesis block) over every daily close, refit on each run. It is the line ITC labels "(Legacy) Fair Value Logarithmic Regression"; the fan itself mirrors ITC's "rearranged asymmetric quadratic quantile regression", independently implemented, so the exact curves differ.

**Available for:** crypto · equities · indices · metals

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/asymmetric-quantile-regression-fan)

## Price Color Coded By Risk

*The full price history, colored by the risk metric at each point in time.*

Same data as the Risk Metric chart, painted directly onto price: green stretches are low-risk accumulation zones, red stretches are euphoric extension. The mapping makes the strategy visceral — the green you'd want to have bought is always at the bottom of crashes, which is exactly when buying feels worst.

This is also the fastest way to sanity-check the risk model itself: red lining up with the crypto market's 2013/2017/2021 tops and green with the 2015/2018/2022 bottoms is the calibration the moving-average model was fitted to.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/risk-colorcoded)

## Time In Risk Bands

*How many of Bitcoin's trading days fall into each 0.1-wide risk bucket.*

Each bar counts the days spent in one 0.1-wide risk band across the full history. The shape tells you what "normal" looks like: the middle bands hold most of Bitcoin's days, and the top and bottom bands are rare because each rests on a single historical extreme.

Practical use: it calibrates patience. If the sub-0.1 band holds only a small fraction of all days, then deep-value windows are short — when the metric gets there, hesitation has historically been expensive. The same logic applies in reverse for the 0.9+ band.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/risk-time)

## Current Risk Levels

*Risk 0 to 1.0 projected onto the price scale, with today's reading.*

The horizontal lines answer "what price would move risk to 0.3? To 0.8?" — each line is the price that gives a risk level from 0 to 1.0 in steps of 0.1, holding today's 350-day average and the historical low and high fixed. The last line marks today's close and its risk reading, drawn over the recent price action.

This turns the risk metric into a planning tool: instead of watching the score, you can set alerts or ladder orders at the prices where your strategy says to act. The levels drift with the moving average and jump when a new historical extreme resets the low or high, so re-read them before acting on an old ladder.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/risk-levels)

## Short Term Bubble Risk

*Price divided by its 20-week SMA: how far it has run above or fallen below the bull-market baseline.*

The headline line is the closing price divided by the 20-week simple moving average, the same baseline as the Bull Market Support Band. 1.0 means price sits on the average; 1.33 means it is 33% above it; 0.8 means 20% below. Where the main risk metric measures extension from a multi-year fair value, this measures extension from a few months of trend, so it captures short-term froth rather than cycle-scale valuation. The 20-week SMA here is the mean of the last 140 daily closes, which tracks an average of weekly closes to within about 1%.

Bitcoin's short-term peaks have shrunk each cycle: the ratio passed 6 in April 2013, reached about 3.1 at the December 2017 top and 2.5 in January 2021, and the local tops since (October 2021, March and November 2024) came in at 1.5–1.6; the 2025 high only reached about 1.25. The reference lines at 1.4 and 2.0 mark the extended and bubble zones. Readings well below 1 come with capitulation and have historically marked the deeper parts of bear markets.

The lower panel ranks the same extension (in logs) within a trailing four-year window and scales it to 0–1, which makes different assets comparable: a stock that rarely strays 20% from its average and a coin that routinely strays 60% both read near 1 at their own extremes.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/short-term-bubble-risk)

## Risk Dashboard

*A grouped crypto risk summary (price and on-chain metrics) plus current risk, momentum and cycle position for every tracked asset.*

The top of the page rolls the site's 0–1 crypto risk readings into groups. Price metrics averages Bitcoin's risk metric and the total crypto market cap's position against its long-run trendline. On-chain metrics averages the five inputs of the on-chain risk composite: MVRV, MVRV-Z, the Puell Multiple, market cap ÷ thermocap and fees as a share of miner revenue. Each group is the plain mean of its inputs, and the summary is the plain mean of the groups that have data; nothing is re-normalised. The table shows each input now, a month ago, a year ago and four years ago. A social group (search interest, app-store rank, YouTube and X activity) is listed but empty: none of those inputs has free history, so the summary currently averages two groups rather than three.

Below it, every tracked asset gets the same treatment BTC does: price over its 350-day average, scaled by that asset's own lowest and highest history, with constants set by asset class. The table sorts by market cap and adds 24h/30d/1y returns, the Mayer Multiple, and whether price sits above its 20-week SMA (the bull-market line).

This is the screen for relative positioning: which majors are stretched, which are washed out, and whether risk is broadly synchronized (macro-driven markets) or dispersed (rotation markets). Assets marked * have under two years of history — their low and high come from a single partial cycle, so read those risk values loosely.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/risk-dashboard)

## Equity Risk Dashboard

*Current risk, momentum and drawdown position across every tracked stock and index.*

Every tracked stock and index gets the same treatment Bitcoin does: price over its 350-day average, scaled by that asset's own lowest and highest history (the equity form, with an age weight of 0.1 and an output power of 1.25). The table adds 24h/30d/1y returns, the 30-day return relative to each asset's benchmark, the Mayer Multiple (price over the 200-day SMA), and whether price sits above its 20-week SMA — computed over 100 trading days, since these markets trade about 252 days a year.

The grouping is by sector — big tech, semiconductors, AI infrastructure and power, indices — because that is how equity risk clusters: a semiconductor sell-off reprices every name in that row at once. Risk dispersed across sectors is a rotation market; risk uniformly high or low across the board is a macro market, the same read the crypto dashboard offers.

Calibration caveat: the low and high are taken per asset, so 0.9 means "close to the most extended that stock has ever been against its own 350-day average", and a company in a secular re-rating can stay there for years. Only the S&P 500 form was checked against ITC's published values. Names marked * have under two years of history — their extremes come from a fragment — and companies that changed shape through a spin-off or SPAC listing (Vertiv, GE Vernova, Constellation Energy) start their series at the relevant listing date.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/equity-risk-dashboard)
