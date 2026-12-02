---
title: On-Chain Charts
tags: [burrito, charts, on-chain]
---

# On-Chain Charts

12 charts. Part of the [[charts/index|chart reference]].

## Realized Price

*Bitcoin and Ethereum price against realized price — the average price at which every coin last moved on-chain.*

Realized price is realized cap divided by circulating supply. Realized cap values each coin at the price it had when it last moved on-chain rather than at today's price, so dividing by supply gives the average cost basis of the whole network. Because coins only change their recorded price when they move, the line drifts slowly: it rises when coins bought cheaply change hands at higher prices and sags when coins are dumped at a loss. Here it is derived as market cap ÷ MVRV ÷ supply from Coin Metrics' free series, since the realized-cap series itself is paywalled.

Price below realized price means the average holder is underwater, and that has been rare and brief. Bitcoin traded below it from September 2011 into early 2012, for most of 2015, from November 2018 to April 2019, for a few days in March 2020 and through most of the second half of 2022. The arrows mark each break and reclaim that held for at least a week, which is why the March 2020 dip has none. Every one of those stretches sat at or near a cycle low, which is why the line is watched as a floor in bear markets, and why a reclaim after a long stretch below it has tended to mark the turn. The lower panel is the same comparison as a ratio, which is simply the MVRV multiple: 1.0 is the realized price itself.

The Ethereum panel applies the same arithmetic to ETH. Ethereum's realized price is noisier as a floor: its supply schedule changed twice (fee burning from August 2021, then the 2022 move to proof of stake), and a large share of ETH sits in staking and contracts where it rarely moves, which slows the line. Read it the same way, as the market's average entry, but expect price to spend longer away from it in either direction.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/realized-price)

## On-Chain Risk Composite

*A 0–1 score averaging MVRV, MVRV-Z, Puell, MCap/Thermocap and fee share, each scaled between its own cycle floor and ceiling; price painted by the score, inputs toggleable.*

Each on-chain valuation metric has its own scale and its own drift, so this chart puts them on a common one. The history is split into market cycles at the bear-market lows of November 2011, January 2015, December 2018 and November 2022. Within a cycle every input is scaled between a floor and a ceiling and clipped to 0–1: for finished cycles the floor is the input's value at the low that opened the cycle and the ceiling is its highest reading before the next low. So each input reads 0 at every major low and 1 at its own top, and the shrinking peaks of later cycles (MVRV topped near 5.9 in 2013, 4.7 in 2017, 4.0 in 2021 and 2.8 in 2024) still register as tops. The composite is the plain average of whichever inputs are switched on.

The current cycle has no finished top, so its floor and ceiling are fixed constants: MVRV 0.633–2.65, MVRV-Z −0.555–4.57, the 7-day mean Puell Multiple 0.343–2.47 (log scale), market cap ÷ thermocap 11.3–46.3 (log scale), and fees as a share of miner revenue (30-day mean) 0.7%–13%. They were fitted to published readings of an established version of this composite between November 2022 and November 2026, and over those four years each input's readings fit one fixed band to within about 0.01. Fees are measured as a share of what miners earn rather than in dollars, because dollar fees trend up with price and adoption while the share has sat at its floor (under 1%) since 2025. The method uses hindsight: a past cycle's ceiling was not known until its top, so treat the history as a description of each cycle, not a backtest. The lower panel keeps the previous, look-ahead-free version (each input's percentile rank among its own earlier readings) for comparison; it runs higher at mid-range levels.

Read it like the other 0–1 risk scores on the site. The 2011, 2015, 2018 and 2022 lows all scored under 0.1, and the 2011, 2013, 2017 and early-2021 tops above 0.8. The reference version also includes terminal price and miner cap ÷ thermocap, which need coin-days-destroyed and miner-balance data that are not available for free with full history, so they are left out rather than approximated. Both have read near zero through late 2026, so this five-input average runs about 0.02 above that seven-input version at current levels. It is a valuation gauge, not a timer: it can sit near the floor for months.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/onchain-risk)

## MVRV

*Market cap divided by realized cap — price relative to the market's aggregate cost basis.*

Realized cap values every coin at the price it last moved on-chain, making it the market's aggregate cost basis. MVRV is market cap divided by that: above 1, the average holder is in profit; below 1, underwater. It's the on-chain cousin of the risk metric — valuation measured from actual coin movements instead of price trend.

Historically, MVRV above ~3.5 marked euphoric tops (2013, 2017, 2021) and dips below 1 marked capitulation bottoms where the average market participant held at a loss. Today's reading near 1.2 sits in the low accumulation band. Realized cap here is derived as market cap ÷ Coin Metrics' MVRV series, since the raw series is paywalled — same number, different arithmetic.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/mvrv)

## MVRV Z-Score

*Market cap minus realized cap, in standard deviations of market cap's own history.*

The Z-score version of MVRV: instead of a ratio, it takes the gap between market cap and realized cap and divides it by the standard deviation of market cap over all history up to that day (population σ, starting with the first Coin Metrics row in 2010). Dividing by a spread that widens as Bitcoin grows keeps the extremes of different cycles on one scale, and because the window only reaches back from each day, no point is computed with prices from its future.

The tops of 2011, 2013, 2017 and early 2021 all printed above 7 (10.7 in April 2013, 10.1 in December 2017, 7.2 in February 2021); the November 2021 high reached only 3.5 and the December 2024 one 3.4, so the later tops have come in lower. Readings below 0 marked the deep-value zones of 2011, 2015, 2018 and 2022, when market cap sat under the aggregate cost basis. It's slower and steadier than price-based oscillators because realized cap only moves when coins actually change hands.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/mvrv-z-score)

## NUPL

*Net unrealized profit/loss: the share of market cap that is unrealized gain.*

NUPL is (market cap − realized cap) ÷ market cap: the fraction of Bitcoin's value that exists as paper profit. At 0.75, three quarters of the market cap is unrealized gain (historic euphoria); below 0, the market in aggregate holds at a loss (historic capitulation).

The classic band labels — belief above 0.5, optimism 0.25–0.5, hope/fear around 0–0.25, capitulation below 0 — map cleanly onto past cycles. NUPL is algebraically 1 − 1/MVRV, so the two charts always agree; NUPL just reads more intuitively as "percent of the market that is profit."

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/nupl)

## Puell Multiple

*Daily issuance value divided by its 365-day moving average.*

The Puell Multiple measures miner revenue stress: the USD value of newly issued coins today versus its one-year average. High values mean mining is extraordinarily profitable (historically at cycle tops); low values mean miners earn far below trend (capitulation zones, where weak miners shut off).

Sub-0.5 readings marked the 2015, 2018 and 2022 bottoms; readings above ~4 flagged tops. Halvings mechanically cut the numerator in half, which is why each halving briefly craters the multiple — the market has historically re-rated price upward over the following year, restoring it.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/puell-multiple)

## Stock to Flow (S2F)

*Current supply divided by annualized issuance — Bitcoin's scarcity ratio.*

Stock-to-flow divides what exists (supply) by what's produced per year (flow). Each halving doubles the ratio in one step — the staircase in the line. Bitcoin's S2F now exceeds 100, i.e. over a century of current production to replicate the existing supply, putting it beyond gold (~60).

The infamous S2F price model (scarcity → price power law) overshot badly after 2021 and is widely considered broken; we chart the ratio itself, which is just arithmetic fact, alongside price for context — scarcity rises on schedule regardless of what price does with it.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/stock-to-flow)

## Supply Issued & Inflation

*Daily issuance in USD and the annualized supply inflation rate.*

Two views of new supply: the dollar value of coins issued each day (what miners can sell), and the annualized inflation rate of the supply. Bitcoin's inflation is now ~0.8%/yr — below gold's and most fiat targets — and halves again every four years.

The issuance line in USD is what actually pressures price: it's the daily sell-side flow the market must absorb at worst. Post-2024-halving it runs around $20–30M/day — down from over $50M equivalent at the 2021 cycle's rate.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/issuance)

## Ethereum Supply Dynamics vs Bitcoin

*Circulating supply of ETH and BTC over time.*

BTC's supply follows a fixed asymptote toward 21M — the smooth flattening curve. ETH's is policy-driven: fast early inflation, slowed by successive issuance cuts, then post-Merge (Sep 2022) burn mechanics that made it roughly flat and at times deflationary.

The contrast is the point: one asset's monetary policy is an algorithm frozen in 2009; the other's is an evolving social agreement. Both charts are plain supply counts — no USD anywhere.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/supply-eth-btc)

## Address Activity

*Daily count of unique active addresses on Bitcoin and Ethereum.*

Active addresses are the closest thing to a daily-users metric that a public ledger offers — every address that sent or received that day. It's a network-usage pulse independent of price.

Divergences are the signal: usage holding firm through a price crash (2019, 2023) has marked durable bottoms, while price rallying on flat activity is the on-chain version of low-volume rallies. Caveats: one entity can control thousands of addresses, and exchange batching distorts levels — trends matter, absolutes don't.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/address-activity)

## Transfer Count Statistics

*Daily on-chain transactions and value-transfer counts for Bitcoin.*

Two counts: total transactions (every on-chain operation) and transfers (those that actually moved value between distinct parties). The gap between them reflects batching, consolidation, and protocol overhead like inscriptions.

Throughput on Bitcoin's base layer is capacity-bound (~300–700k tx/day), so this chart saturates rather than trends — spikes above the band usually mean fee events (2017, 2023 inscriptions), while collapses mark demand droughts.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/transfer-count-statistics)

## Transaction Fees

*Total daily fees paid on Bitcoin and Ethereum, in USD.*

Fees are the purest demand signal a chain has: what users actually pay for block space. Log scale, because fee days range from thousands of dollars to the $70M+ frenzy days of 2017 and 2021.

The two chains tell different stories: Bitcoin fees spike episodically (bull manias, inscription waves) on an otherwise low base; Ethereum's fee floor is structurally higher from DeFi/NFT activity but has fallen an order of magnitude since L2s absorbed volume. Fee droughts historically coincide with bear-market apathy phases.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/transaction-fees)
