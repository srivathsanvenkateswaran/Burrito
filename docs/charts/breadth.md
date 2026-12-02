---
title: Breadth Charts
tags: [burrito, charts, breadth]
---

# Breadth Charts

8 charts. Part of the [[charts/index|chart reference]].

## Advance Decline Ratios

*The daily share of the 100 largest coins closing up.*

Each day, what fraction of the 100 largest coins closed higher than the day before? The universe is re-ranked daily by circulating market cap and leaves out stablecoins, wrapped or staked copies of other coins (WBTC, stETH) and gold tokens; for a market that trades around the clock, closing above yesterday's close is the same as closing above the day's open. Smoothed over time this is the market's participation rate — rallies where 80% of coins advance are broad and healthy; rallies where 40% advance are narrow, carried by a few names.

Breadth divergences lead price: market highs made on deteriorating advance ratios (fewer and fewer assets participating) have historically preceded corrections — the crypto version of a classic equity-market signal.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/advance-decline-ratios)

## Advance Decline Index (ADI)

*The running sum of daily advances minus declines.*

ADI accumulates each day's (advances − declines) among the 100 largest coins into a single line, starting from zero on 1 January 2019 — the market's cumulative participation. Rising ADI means most coins are winning most days, regardless of what the total market cap says.

Watch for divergence against price: total market cap making new highs while ADI trends down means the average coin is already in decline — distribution hiding behind a strong index. Convergent new highs in both are the confirmation signal.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/advance-decline-index)

## Absolute Breadth Index (ABI)

*The absolute gap between advances and declines — directionless market intensity.*

ABI is |advances − declines|: how one-sided the day was, ignoring direction. High readings mean the market moved as one block (everything up or everything down); low readings mean an even, mixed tape.

Persistently high ABI marks macro-driven regimes — correlation ≈ 1 days cluster in crashes and manias. Low-ABI stretches are the stock-picker phases where individual assets trade on their own stories.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/absolute-breadth-index)

## Coins Above/Below Moving Average

*The percentage of the 100 largest coins trading above their 20-week SMA.*

The bull-market participation gauge: what share of the 100 largest coins sit above their own 20-week (140-day) average — the same line the Bull Market Support Band is built on. A coin needs 140 consecutive days of prices to count, so very new listings are left out until they have them. Above ~80%: broad bull. Below ~20%: broad bear, and historically the washout zone where bottoms form.

This series turns before price at both extremes: bottoms show breadth improving while price still falls (fewer new lows), and tops show breadth decaying while price grinds higher on narrowing leadership.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/above-below-ma)

## Color-Coded MA Strength

*Each asset's moving-average stack: green where the faster average is above the slower.*

Four checks per asset — price above the 20-day, 20 above 50, 50 above 100, 100 above 200 — colored green when true. A full green row is a perfectly bullish MA stack; full red, a perfect downtrend.

The table reads as the market's trend X-ray: transitions matter more than states, and rows flipping from red to mixed to green in sequence trace new uptrends forming asset by asset.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/color-coded-moving-average-strength)

## Alts vs BTC

*Altcoin prices measured in BTC, indexed — which alts actually hold their value against Bitcoin?*

Every line is an alt's BTC-denominated price, indexed to 1.0 two years ago. Below 1.0: you'd hold more value in Bitcoin — the alt "bleeds." The USD chart flatters alts in bull markets; the BTC pair is the honest benchmark.

The sobering base rate: over multi-year windows, most alts bleed most of the time, with brief violent exceptions during alt seasons. This chart is the antidote to survivorship memory — and the toggles let you check any specific coin's verdict.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/alts-vs-btc)

## Correlation Coefficients

*90-day return correlations between the top assets and the dollar index.*

Pearson correlation of daily returns over the trailing 90 days, for the top tracked assets plus DXY. Red cells move together; blue cells move opposite. The BTC row is the one to read: how tightly is everything chained to Bitcoin right now?

Crypto's dirty secret is visible here — intra-crypto correlations usually sit at 0.6–0.9, so diversification across coins diversifies little. The DXY column shows the macro chain: strongly negative in Fed-driven regimes, near zero when crypto trades on its own news.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/correlation-coefficients)

## Cross-Asset Correlations

*90-day return correlations between the major cryptocurrencies, the US indices and the largest technology stocks.*

Pearson correlation of daily log returns over the trailing 90 trading days, computed on the dates the assets share — crypto trades every day, stocks and indices only on exchange sessions, so the overlap is the equity calendar. Red cells move together, blue cells move opposite. The matrix covers Bitcoin, Ethereum and Solana against the S&P 500, the Nasdaq-100 and Composite, the largest technology stocks, and the dollar index where its data is present.

The rolling lines below track the pairs that define the regime: BTC–S&P 500, BTC–Nasdaq-100, ETH–Nasdaq-100 and BTC–Nvidia. Before 2020 Bitcoin's correlation with equities hovered near zero — the "uncorrelated asset" era. From the March 2020 crash onward it has run positive and at times above 0.5, peaking during the 2022 tightening cycle, when everything liquidity-sensitive sold together. The Nvidia pair became a story of its own once both traded as proxies for AI enthusiasm and dollar liquidity at the same time.

How to read it: high, rising correlation means macro is driving prices and diversification across these assets is doing little; a correlation falling back toward zero means crypto is trading on its own news again. Ninety days is short enough to catch a regime change and long enough that single days barely move it — but every reading is a window average, so it turns late.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/cross-asset-correlations)
