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

*A 0–1 score averaging MVRV, MVRV-Z, Puell, MCap/Thermocap and fees, each ranked against its own history; price painted by the score, inputs toggleable.*

Each on-chain valuation metric has its own scale and its own quirks, so this chart puts them on a common one. On every date, each input is replaced by its percentile rank among all of its own earlier readings: 0.1 means lower than 90% of everything seen up to that day. The composite is the average of the inputs that are switched on. Because a rank only uses data that existed on the day, the history is what the score would actually have said at the time, with no refitting after the fact. Percentiles rather than a running min–max of log values were chosen because a single early extreme (MVRV and Puell both printed outliers in 2010–2011) would pin a min–max scale for ever and squash every later reading toward the middle, while a rank just counts it once.

MVRV, MVRV-Z and the Puell Multiple are oscillators already and are ranked as they are. Market cap ÷ thermocap and dollar fees trend over the years (thermocap only grows, fees grow with use), so they are ranked as a ratio to their own trailing average instead: MCTC against its 365-day mean, and the 7-day mean of fees against the 730-day mean. NUPL and RCap/Thermocap are available as toggles but off by default. NUPL is 1 − 1/MVRV, so it ranks identically to MVRV and switching it on just doubles MVRV's weight; RCTC moves too slowly to say much about timing. Each input needs a year of earlier history before it gets a score, and the default composite starts in mid-2013, once fees have enough history.

Read it like the other 0–1 risk scores on the site. The deep bear-market lows of January 2015, December 2018 and mid-to-late 2022 all printed below 0.1, and the 2013 and 2017 tops above 0.9. The 2021 double top scored lower (about 0.87 in April and 0.61 in November) because fees and miner revenue never got as stretched as price. It is a valuation gauge, not a timer: it can sit in the bottom decile for months. Inputs that are paywalled with full history, such as terminal price, supply in profit and miner balances, are deliberately left out instead of being approximated.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/onchain-risk)

## MVRV

*Market cap divided by realized cap — price relative to the market's aggregate cost basis.*

Realized cap values every coin at the price it last moved on-chain, making it the market's aggregate cost basis. MVRV is market cap divided by that: above 1, the average holder is in profit; below 1, underwater. It's the on-chain cousin of the risk metric — valuation measured from actual coin movements instead of price trend.

Historically, MVRV above ~3.5 marked euphoric tops (2013, 2017, 2021) and dips below 1 marked capitulation bottoms where the average market participant held at a loss. Today's reading near 1.2 sits in the low accumulation band. Realized cap here is derived as market cap ÷ Coin Metrics' MVRV series, since the raw series is paywalled — same number, different arithmetic.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/mvrv)

## MVRV Z-Score

*Market cap minus realized cap, in standard deviations of their historical gap.*

The Z-score version of MVRV: instead of a ratio, it measures how many standard deviations the gap between market cap and realized cap sits from its historical average. This normalization makes extremes comparable across cycles despite Bitcoin's growth.

Readings above ~7 flagged every cycle top within weeks; readings near or below 0 marked the deep-value zones of 2011, 2015, 2018 and 2022. It's slower and steadier than price-based oscillators because realized cap only moves when coins actually change hands.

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
