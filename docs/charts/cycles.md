---
title: Cycles Charts
tags: [burrito, charts, cycles]
---

# Cycles Charts

15 charts. Part of the [[charts/index|chart reference]].

## ROI After Halving

*Price multiples following each of Bitcoin's four halvings, overlaid day by day.*

Each line starts at 1× on a halving day (2012, 2016, 2020, 2024) and tracks the multiple of that day's price forward, on a shared days-since axis with a logarithmic y-axis — without the log scale, 2012's 90× would flatten every later cycle into invisibility. This is the chart behind the entire halving-cycle thesis: historically, the 12–18 months after each halving contained the bulk of the cycle's gains.

Note the shrinking amplitude — each successive halving cycle has delivered a smaller multiple, consistent with diminishing returns as market cap grows. Comparing the current halving line against its predecessors at the same day-count is the cleanest "where are we in the cycle" view this framework offers.

The controls under the legend draw the average of the finished cycles as a thick line with a dashed ±1σ band. The average is the plain arithmetic mean of the multiples on each day and the band is the population standard deviation (dividing by the number of cycles), the same convention the YTD averages use; on a log axis an outsized early cycle pulls an arithmetic mean up more than it looks, so read the band alongside it. The cycle still in progress is left out of the average and marked with its current day count, so it can be read directly against it; hiding a line with its pill also drops it from the average, which is how to extend the average past the end of a short cycle. "Normalise at day" re-bases every line to 1× on a chosen day, lining the paths up after the first leg instead of at the event itself, and the window inputs clip the chart and the stats table to a range of days. The table gives each line's low and the day it printed, its deepest peak-to-trough fall, its high and its latest value, all measured from the normalisation day.

**Available for:** crypto

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-halving)

## ROI After Cycle Bottom

*Recovery paths from each bear-market low, overlaid on a shared timeline.*

Each line starts at 1× on a bear-market bottom — for Bitcoin, 2011, 2015, 2018 and 2022; for other coins, every low that followed a drawdown of at least 60% — and shows the recovery multiple from that low on a days-since axis (log scale, since early cycles reached 100×+). Bottoms are only knowable in hindsight, so the anchor dates are fixed historical lows, not predictions.

The recoveries rhyme: roughly two years of choppy appreciation, then a steep leg. Overlaying the current cycle on the old ones shows whether the market is running hot or cold against its own precedent — and the shrinking peak multiples echo the same diminishing-returns story as the halving chart.

The controls under the legend draw the average of the finished cycles as a thick line with a dashed ±1σ band. The average is the plain arithmetic mean of the multiples on each day and the band is the population standard deviation (dividing by the number of cycles), the same convention the YTD averages use; on a log axis an outsized early cycle pulls an arithmetic mean up more than it looks, so read the band alongside it. The cycle still in progress is left out of the average and marked with its current day count, so it can be read directly against it; hiding a line with its pill also drops it from the average, which is how to extend the average past the end of a short cycle. "Normalise at day" re-bases every line to 1× on a chosen day, lining the paths up after the first leg instead of at the event itself, and the window inputs clip the chart and the stats table to a range of days. The table gives each line's low and the day it printed, its deepest peak-to-trough fall, its high and its latest value, all measured from the normalisation day.

**Available for:** crypto · equities · indices · metals

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-cycle-bottom)

## ROI After Cycle Peak

*Drawdown-and-recovery paths from each cycle top, overlaid day by day.*

The mirror image of ROI After Cycle Bottom: each line starts at 1× on a cycle top — for Bitcoin, 2011, 2013, 2017, 2021 and 2025; for other coins, each all-time high that preceded a 60%+ drawdown — and tracks the drawdown-and-recovery multiple from that day, on a log axis so the deep-drawdown region stays readable next to the eventual recoveries. It answers the question every top-buyer asks: how long until break-even?

History's answer has been two to three years underwater, with the depth of the trough shrinking each cycle. It's also the best illustration of why the risk metric emphasizes selling into strength — the cost of buying the top is measured in years, not percent. For Bitcoin the 2011 line starts hidden: its 93% fall took five months and the next peak came only 909 days later, so it would cut the average short and dominate it. The default average is therefore the 2013, 2017 and 2021 cycles; clicking the 2011 pill adds it back.

The controls under the legend draw the average of the finished cycles as a thick line with a dashed ±1σ band. The average is the plain arithmetic mean of the multiples on each day and the band is the population standard deviation (dividing by the number of cycles), the same convention the YTD averages use; on a log axis an outsized early cycle pulls an arithmetic mean up more than it looks, so read the band alongside it. The cycle still in progress is left out of the average and marked with its current day count, so it can be read directly against it; hiding a line with its pill also drops it from the average, which is how to extend the average past the end of a short cycle. "Normalise at day" re-bases every line to 1× on a chosen day, lining the paths up after the first leg instead of at the event itself, and the window inputs clip the chart and the stats table to a range of days. The table gives each line's low and the day it printed, its deepest peak-to-trough fall, its high and its latest value, all measured from the normalisation day.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-cycle-peak)

## Cycle Drawdown Stats

*Every BTC cycle in one table: peak and trough closes and dates, maximum drawdown, weeks from peak to trough, change vs the prior cycle, and the cycle in progress.*

Each row is one cycle, from an all-time-high close that preceded a deep drawdown to the lowest close before price got back above it. Bitcoin's peaks and troughs are the canonical cycle dates (2011, 2013, 2017, 2021 and 2025 tops); other assets use the mechanically detected peaks and bottoms behind the ROI After Cycle Peak and Bottom charts. Peaks and troughs are the highest and lowest daily closes (2013-12-04 and 2021-11-08 for the last two completed tops, not the intraday highs of 2013-11-30 and 2021-11-10), and a canonical date that sits a few days off the top close is moved to it. The toggle above the table switches to intraday measurement, highest daily high to lowest daily low, which runs a point or so deeper (Bitcoin's 2018 bear is −84% high to low against −83% on closes, the 2022 bear −78% against −77%) and can move the dates by a day or two; the bar chart below shows both.

The two columns that matter most are depth and duration. Bitcoin's bear markets have become shallower each cycle (about −93%, −85%, −83% and −77% on closes) while the peak-to-trough time has stayed close to a year (58, 52 and 54 weeks for the last three). The "vs prior" columns make that step change explicit: positive points mean the drawdown was shallower than the one before it, and the weeks column shows whether the bear ran longer or shorter.

The cycle in progress is summarised above the table: days and weeks since its peak, the drawdown at the latest close, and the deepest close so far with the day it printed. Read it against the completed rows to see whether the current bear is already as long and as deep as its predecessors were at their lows, keeping in mind that the trough of a running cycle is only the low so far.

**Available for:** crypto · equities · indices · metals

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/cycle-drawdown-stats)

## Cycle Analogues

*BTC's path around any set of anchor dates (fake-outs, cycle peaks and bottoms, midterm elections, or your own) on one days axis, with a selectable normalisation day.*

An analogue overlay lines past episodes up on a shared clock and asks whether the present is rhyming with one of them. Each line is Bitcoin's price as a multiple of its close on the anchor day, drawn from a chosen number of days before the anchor to a number of days after it. The presets load the cycle peaks and bottoms, US midterm election days and, for Bitcoin, the fake-out tops of July 2015, February 2020, March 2022 and September 2026: rallies above a prior high that failed within weeks and unwound below the 200-week SMA. Any date can be added as an anchor, and a preset is only a starting list.

"Normalise at day" re-bases every line to 1× on another day, such as the day a prior high was lost rather than the top itself, which is often the fairer alignment. The episode still running (its window reaches past the latest close) is drawn thicker and left out of the average of the finished episodes, which comes with a ±1σ band. The stats table lists each line's low and the day it printed, its deepest peak-to-trough fall and its latest value, measured from the normalisation day.

Analogues are a way to frame scenarios, not a forecast. With three or four precedents the average is a thin sample, and the episodes were picked after the fact for looking alike. The useful readings are the range: how deep and how long the precedents ran before turning, and whether the current line has already moved outside every one of them.

**Available for:** crypto · indices · metals

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/cycle-analogues)

## ROI After Latest Cycle Peak

*Bitcoin's multiple since its latest cycle peak, day by day.*

Every line starts at 1× on 2025-10-06 — the latest cycle's ATH close — and tracks each asset's path through the current drawdown. Toggle assets to compare who is weathering it and who is collapsing.

Drawdown dispersion is a leadership signal: assets falling least from a shared peak tend to lead the next advance, while the deepest fallers historically either die or produce the most violent (and least reliable) bounces.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-latest-cycle-peak)

## ROI After Latest Peak (Crypto Pairs)

*Each asset against BTC since the October 2025 peak.*

The current drawdown in BTC terms: lines above 1× have outperformed Bitcoin since the top — rare in down markets, since capital hides in BTC during fear.

Anything holding above 1× through a bear phase is showing genuine relative strength, the strongest single filter for next-cycle leadership that pair charts offer.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-latest-cycle-peak-for-crypto-pairs)

## Cycles Deviation

*How far the current cycle's ROI deviates from the average of past cycles.*

The line is the current cycle's return (from the latest bear-market bottom — for Bitcoin, November 2022) minus the average return of the prior cycles at the same day-count. Above zero: running hotter than the historical average; below: colder.

It compresses the whole overlay-the-cycles exercise into one series. Persistent negative deviation is the quantitative form of the "lengthening/weakening cycles" argument; a crossover back above zero would mean the current cycle started outperforming its precedent.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/cycles-deviation)

## ROI Bands

*The amount of days it took to 2×, 4×, 6×, 8×, 10×, 20×, 50× and 100× a purchase from each date.*

For every historical buy date, the lines show how many calendar days that purchase took to reach 2×, 4×, 6×, 8×, 10×, 20×, 50× or 100× its price, counted to the first daily close at or above the target, with gaps where it simply never happened (yet). The y-axis is days on a log scale, so lower means faster, and the legend toggles each multiple. The fastest doubling of the 2020–21 bull was 23 days (bought 15 December 2020) and the fastest 4× was 109 days (bought 2 November 2020).

The pattern is stark: buys made in bear-market depths multiplied within a few hundred days, while buys near tops show multi-thousand-day waits or open gaps. Each higher multiple stops earlier: the last purchases that have gone on to 100× were made in April 2017 (reaching it only at the October 2025 top), the last 50× in July 2017, the last 20× in March 2020 and the last 10× in October 2020 — the bluntest possible statement of diminishing returns.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-bands)

## SMA Cycle-Top Breakout

*Marks where the 20W SMA crosses above the previous cycle's top price.*

Each marker flags the day the 20-week SMA — not price itself, but its smoothed trend — climbed above the previous cycle's peak close. Price crosses old highs many times amid volatility; the slow average doing it is a stronger statement that the market has durably outgrown the last cycle.

Historically these breakouts have landed early in the steep phase of bull markets (2013, 2017, 2021), making this one of the simpler regime-confirmation signals in the cycle toolkit.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/sma-cycle-top-breakout)

## ROI After Bottom (Multiple Coins)

*Each asset's multiple from the November 2022 cycle bottom.*

Every line starts at 1× on 2022-11-21 — the cycle low — and tracks that asset's multiple since, on a log axis. Toggle assets to compare recoveries.

Dispersion is the story: the same bottom produced wildly different recoveries, and the ranking reshuffles between market phases. BTC leading the early recovery with alts catching up later (or never) is the classic post-bottom sequence.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-bottom-comparison)

## ROI After Bottom (Crypto Pairs)

*Each asset's performance against BTC since the November 2022 bottom.*

Same anchor as the multiple-coins chart, but every line is the asset's BTC pair — above 1× means it beat Bitcoin since the bottom, below means it lagged. This strips out the market's beta and leaves pure relative strength.

Far fewer lines hold above 1× here than on the USD version — the recurring lesson of pair charts. The ones that do are the cycle's genuine outperformers rather than passengers.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-cycle-bottom-for-crypto-pairs)

## ROI After Inception (Multiple Coins)

*Each asset's multiple since its own first trading day, on a shared days axis.*

All assets aligned at day 0 = their Binance listing, tracking the multiple since. This normalizes for age: a 2017 coin and a 2023 coin can be compared at the same point in their lifecycle.

Two patterns recur: early listings during bull markets start with a crash (listing pops fade), and the long-run distribution is brutally skewed — a few compounders, many round-trips to zero-ish. Day-matched comparison shows whether a young coin is tracking a compounder's path or a bleeder's.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-inception-comparison)

## ROI After Inception (Crypto Pairs)

*Each asset against BTC since its own listing day.*

The inception chart in BTC terms: from each asset's first day, did holding it beat just holding Bitcoin? Lines below 1× — the majority, most of the time — answer no.

This is the cleanest long-horizon version of the alts-vs-BTC question, aligned by asset age instead of calendar. The handful of lines that sustain above 1× for years are the short list of alts that have genuinely compounded against BTC.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-inception-for-crypto-pairs)

## ROI After Sub-Cycle Bottom (ETH)

*Ethereum's recovery multiple from each of its major lows.*

Ethereum's cycle lows don't always coincide with Bitcoin's — the 2020 COVID crash and the mid-2022 capitulation were ETH-specific extremes. Each line tracks ETH's multiple from one of those lows, plus its latest 400-day low, on a shared days axis.

Comparing the current recovery against 2018/2020/2022 paths answers whether ETH is tracking its own historical rhythm or breaking it — relevant right now, with ETH's latest drawdown deeper than BTC's.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/roi-after-sub-cycle-bottom)
