---
title: Market Cap Charts
tags: [burrito, charts, market-cap]
---

# Market Cap Charts

12 charts. Part of the [[charts/index|chart reference]].

## Crypto Heatmap

*Relative market-cap sizes with the day's biggest gainers and losers.*

Each tile's area scales with the square root of the asset's market cap; color shows the 24-hour move. One glance answers two questions: what dominates the market, and what's moving today.

Uniformly red or green boards mean macro is driving everything at once; a mixed board means idiosyncratic, rotational trading — the healthier regime for alt selection.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/heatmap)

## Market Cap Hypotheticals

*What each asset's price would be at another asset's market cap.*

The classic "if X had Y's market cap" table: each cell scales an asset's price by the ratio of the target's market cap to its own. The small multiplier shows how many × away that scenario is.

Its real use is as a plausibility filter: seeing that a favorite small cap needs 100× to reach ETH's cap converts vague dreams into arithmetic. Market cap — not price per coin — is what growth actually has to buy.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/market-capitalization-hypotheticals)

## Portfolios Weighted By Market Cap

*Historical performance of top-5/10/20 market-cap-weighted portfolios vs. holding BTC.*

Three index portfolios — the top 5, 10, and 20 tracked assets, weighted by market cap and rebalanced monthly — against simply holding Bitcoin, all indexed to 100 at the start of 2019.

The uncomfortable finding this chart usually delivers: broad diversification into alts has mostly underperformed just holding BTC across full cycles, because alt drawdowns are deeper than their rallies are higher. Diversification earns its keep only in the alt-season windows — which the gap between the lines makes visible.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/portfolios-weighted-by-market-cap)

## Bitcoin Supply

*Circulating supply of BTC over time, with 30- and 90-day changes and the all-time high.*

The line is BTC's circulating supply: every token issued minus every token redeemed and burned, aggregated across the chains it lives on (source: DefiLlama). For a dollar-pegged stablecoin the supply is the market cap, and it is the cleanest available measure of how many dollars are parked inside crypto rather than on the sidelines.

Stablecoin supply is a flow signal with a long memory. It grows when new capital enters — the issuer mints against dollar deposits, mostly to exchanges — and shrinks only when capital leaves for good, through redemptions the issuer honours by burning. Expansion has accompanied every sustained crypto advance, and the contractions — mid-2022 after the Terra collapse being the sharpest — mark the periods when the market was bleeding capital rather than rotating it. The 30-day and 90-day changes put the current trend in one number each; the all-time high says whether the pool of dry powder is at a record.

Supply is not demand: tokens minted to an exchange treasury can sit idle for months, and growth on one chain can be migration from another. Read it alongside the Stablecoin Supply Ratio, which compares this pool to Bitcoin's market cap.

**Available for:** stablecoins

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/stablecoin-supply)

## Dominance

*BTC and ETH market cap as a share of the total crypto market cap, with toggles for BTC dominance ex-stablecoins, USDT dominance and stablecoin dominance.*

Dominance is an asset's market cap divided by the whole market's. BTC dominance is the market's risk dial: money rotates from BTC into alts as cycles heat up (dominance falls) and flees back to BTC, or out of crypto entirely, in fear (dominance rises). The classic pattern is dominance peaking near bear-market bottoms and troughing in alt-season manias.

Stablecoins complicate the reading. When holders sell coins for dollars without leaving crypto, the stablecoin share of the market grows and every other dominance falls, including Bitcoin's, even though nobody rotated into alts. BTC dominance ex-stablecoins removes them from the denominator and asks only how Bitcoin is doing against other volatile assets; it is the cleaner rotation gauge. USDT dominance and total stablecoin dominance show the other side of the same trade: they rise when the market de-risks into dollars and fall when those dollars are put back to work, which makes them move inversely to crypto prices.

The denominator is the 150 largest coins by circulating market cap (Coin Metrics' free-float estimates, re-ranked daily, with stablecoins and wrapped or staked copies such as WBTC and stETH left out so nothing is counted twice) plus the whole stablecoin market (DefiLlama's aggregate). That lands within a few tenths of a point of whole-market data sets today; coins below the top 150 add well under 1% of the total. Circulating estimates start in mid-2019, so the 2018–19 values are backcast from each coin's price and its first estimated supply, and the years before August 2018 use the registry coins scaled up to the wider universe. A coin whose data stops for a few days is carried at its last market cap for up to two weeks, so a feed outage doesn't step the series.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/dominance)

## BTC Price ÷ USDT Dominance

*Bitcoin's price divided by Tether's share of the crypto market: a single line for risk appetite.*

The line is Bitcoin's dollar price divided by USDT dominance (Tether's market cap as a percentage of the total crypto market cap), on a log scale, with USDT dominance itself on the left axis. The two inputs usually move in opposite directions. In a sell-off BTC falls while holders park the proceeds in Tether, so USDT dominance rises, and the ratio falls faster than price alone. In a recovery both effects reverse. The ratio is therefore a sharper picture of risk-on versus risk-off than either input.

The useful reads are levels and structure: whether the ratio holds the area of its prior lows or breaks below it, and how today's level compares with the same point in earlier bear markets. Because both inputs feed it, a break can come from price falling or from Tether's share rising while price is flat, so check which one did the work before drawing conclusions.

Tether's supply has grown structurally for a decade, which pushes USDT dominance up over time and drags the ratio down. That makes comparisons across cycles approximate: a level that marked a low in 2018 does not have to mark one now. The series starts in 2015, once USDT's share is large enough for the ratio to mean something; it uses the same total market cap as the dominance chart (top 150 coins plus all stablecoins) as the denominator.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/btc-usdt-dominance)

## Flippening Index

*Ethereum's market cap divided by Bitcoin's: the flippening is this ratio crossing 1.0.*

The flippening is the scenario in which Ethereum's market cap overtakes Bitcoin's. The index is simply ETH market cap ÷ BTC market cap, drawn on a log scale with the flip marked at 1.0, and the tiles give today's reading, the record and the ETH gain that would close the gap with Bitcoin's market cap held where it is (1 ÷ index − 1).

It has come close once. In June 2017, at the height of the ICO boom, the index reached 0.82, and it was still 0.65 in February 2018. The 2021 cycle peaked lower, at about 0.55 in December 2021, and every high since has been lower again: about 0.37 in January 2024 and about 0.26 in August 2025. A falling series of highs says the market has been pricing ETH less as a challenger to Bitcoin and more as the largest altcoin.

This is a market-cap ratio, not the ETH/BTC price ratio traders quote (roughly 0.02 to 0.15 over the same years, about a sixth of the index because ETH has about six times as many coins). The two move together, but the market-cap version also carries the difference in supply growth: ETH's supply grew quickly before 2022 and has been roughly flat since, while Bitcoin's issuance keeps falling at each halving.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/flippening-index)

## Total Crypto Market Cap & Trendline

*Aggregate crypto market cap against a log-log regression trendline counted from Bitcoin's genesis block.*

The total market cap of the tracked assets (log scale) with a long-run trendline. The trendline is an ordinary least-squares fit of the log of market cap against the log of days since Bitcoin's genesis block on 3 January 2009, using every day with equal weight. Counting time from genesis rather than from the first row of data is what bends the line: each year adds a smaller share to the elapsed time, so the trend's growth rate falls over time, which is the diminishing-returns shape the market has followed. The outer lines are the 15th and 85th percentiles of the distance from the trend, drawn parallel to it on the log scale.

The tracked aggregate starts in 2014. To let the fit see the 2011 and 2013 cycles, Bitcoin's own market cap stands in for the total from January 2011 to the end of 2013, when Bitcoin was over 90% of the whole market; that stretch is drawn as a thinner line. Total market cap is a better cycle gauge than Bitcoin's price alone because it absorbs rotation, though early history undercounts the then-fragmented long tail of coins.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/market-cap-logarithmic-regression)

## Total Crypto Valuation vs. Trendline

*Total market cap divided by its long-run trendline, and the same extension as a 0–1 risk.*

This is the trendline chart flattened into a single oscillator: the total market cap divided by the regression trendline from the companion chart. 1.0 means the market sits exactly on trend, 2.0 at double it, 0.5 at half. Cycle tops have pushed the ratio far above 1 (about 10× in January 2018 and 4× in November 2021) and bear-market lows well below it.

The lower panel turns the extension into a 0–1 risk: the log of the ratio placed between the lowest and the highest values it has taken since 2011, so 0 is the furthest below trend the market has been and 1 the furthest above. Because the range uses the whole history, a new record low or high rescales every past date. Late 2026 set a new record low, with the market at about a third of the trendline, so the risk reads near 0.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/market-cap-vs-fair-value)

## Altcoin Market Capitalizations

*What the market is worth once Bitcoin is removed (and then Ethereum and stablecoins too), plus altcoin and ETH market cap as ratios to BTC.*

Two views of the market without its anchor: total minus BTC (everything that isn't Bitcoin), and total minus BTC, ETH, and stablecoins (the speculative long tail). Log scale. The second line is the purest alt-season gauge: stablecoins don't speculate and ETH half-behaves like a major, so what's left is the risk appetite frontier. Its cycles are more violent than BTC's in both directions — the same chart shape, amplified.

The lower panel divides by Bitcoin's market cap instead. Altcoins ÷ BTC is the combined market cap of every non-stablecoin altcoin in the top 150, ETH included, per dollar of Bitcoin: it falls through Bitcoin-led phases and turns up when capital rotates down the risk curve, so past alt seasons started near the low end of its range rather than the middle. The USDC toggle adds USDC to the altcoin side, as altcoin indices that keep some stablecoins in their total do; the gap between the two lines is how much of the level depends on that choice. ETH ÷ BTC market cap is the two majors' relative size. It has moved between recurring range highs and lows for most of its history, and long stays near the lows (2019, 2025) came while Bitcoin led the market.

Levels depend on the universe. Ours is the 150 largest coins by circulating market cap, with stablecoins and wrapped or staked copies of other coins left out, so the altcoin side misses only the smallest tail; the ratio still differs from indices that treat stablecoins differently (TOTAL2 or TOTAL3 minus USDT, for example), so compare today's value with its own history before borrowing thresholds quoted for other data sets.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/altcoin-market-capitalizations)

## Total Stablecoin Market Cap

*Market cap of every stablecoin combined, with USDT and USDC broken out and 30- and 90-day changes.*

The area is the combined market cap of every stablecoin DefiLlama tracks, across all chains and all pegs, valued in dollars; USDT and USDC, the two largest, are drawn as lines. Before mid-2020 DefiLlama misses most early Tether issuance, so for those years the series uses the sum of the tracked USDT, USDC and DAI market caps whenever it is larger. The panel below gives the total's change over the trailing 30 and 90 days.

Stablecoins are the dollars already inside crypto. The total grows when new money arrives (issuers mint against fresh deposits) and shrinks only when holders redeem and take the money out, so it measures capital entering or leaving the asset class rather than rotation within it. Every sustained advance has come with a rising total, and the long contractions (late 2018, most of 2022 and 2023) lined up with bear markets. The swing lows matter: a total that holds above its previous lows while prices fall says the money is waiting on the sidelines, and one that breaks below them says the money is leaving.

Supply is not buying pressure. Newly minted coins can sit in an exchange's treasury for weeks, and growth on one chain can be a migration from another. The total also includes yield-bearing and synthetic dollars whose supply follows interest-rate spreads as much as risk appetite. Read it alongside the Stablecoin Supply Ratio, which sets this pool against Bitcoin's market cap.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/stablecoin-market-cap)

## Stablecoin Supply Ratio (SSR)

*Bitcoin market cap divided by the aggregate stablecoin market cap.*

SSR compares Bitcoin's market cap to the combined market cap of every stablecoin (DefiLlama's aggregate, falling back to the tracked USDT, USDC and DAI where DefiLlama's early history is thinner). Stablecoins are the market's dry powder — capital parked on-exchange, one click from buying.

Low SSR means stablecoin buying power is large relative to Bitcoin — historically a supportive setup — while high SSR means little sideline capital remains relative to BTC's size. The metric trends structurally downward as stablecoins grow, so compare against the recent regime rather than 2018 levels.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/ssr)
