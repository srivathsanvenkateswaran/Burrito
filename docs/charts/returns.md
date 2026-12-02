---
title: Returns Charts
tags: [burrito, charts, returns]
---

# Returns Charts

10 charts. Part of the [[charts/index|chart reference]].

## Best Day To DCA

*Whether any weekday has historically offered cheaper buys relative to trend.*

Each bar is the average extension of price above its 50-day SMA for that weekday, across the full history. The weekday with the lowest average extension has, historically, offered slightly cheaper buys relative to trend.

Honest framing: the differences are tiny — fractions of a percent against daily volatility measured in whole percents. If a weekday edge exists (weekend closes have historically been marginally softer), it's a tie-breaker for an existing DCA habit, not a strategy.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/best-day-to-dca)

## Running ROI

*Rolling return on investment as a multiple, over 90-day, 180-day, 1-year, 2-year and 4-year look-backs.*

Each point answers one question: if you had bought a fixed time earlier, what multiple of your money would you hold today? The line divides each close by the last close on or before the look-back date, so 2.5 means price is 2.5× what it was then and 0.5 means it halved; the dashed line at 1× is break even. The 1-year window is drawn by default, and the legend switches on the 90-day, 180-day, 2-year and 4-year windows; an n-year window looks back n × 365 calendar days. The axis is logarithmic, so a halving and a doubling sit the same distance from 1×.

The chart makes Bitcoin's cyclicality unmissable: the 1-year ROI oscillates in huge waves, from multiples in the tens and hundreds in the early manias to about 0.2× in the worst capitulations (June 2012, December 2018). Time spent below 1× has historically been the accumulation phase, and the steep climbs off the lows mark new cycle beginnings. For Bitcoin the 4-year window spans a whole cycle and has never closed below 1× (its low is 1.3×, in April 2025), which is the long holder's view of the same history.

Note the diminishing amplitude across cycles: Bitcoin's 1-year multiple peaked near 170× in 2011 and 90× in 2013, then 24× in 2017, 12× in 2021 and 3.4× in 2024. That decay of returns as Bitcoin's market cap grows is one of the core arguments behind the log-regression approach used elsewhere on this site.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/running-roi)

## YTD ROI

*Year-to-date return for each calendar year, overlayable to compare how different years unfolded.*

Each line tracks one calendar year's cumulative return from the price at 1 January: the 1 January daily close, which the market prints because it trades every day. All years are drawn on a shared January-to-December axis, so you can overlay any set of them and compare their paths day by day.

Use the year pills to toggle years on and off, or the presets to jump to a cycle view. Overlaying halving years (2012, 2016, 2020, 2024) reveals how similar their second-half accelerations were; post-halving years (2013, 2017, 2021, 2025) and bear years (2014, 2018, 2022) each have their own recognizable shapes. The presidential presets slice the same calendar by the US political cycle — and note the coincidence: election years and halving years are the same years, so the two 4-year rhythms are perfectly in phase, with pre-election years being the one phase the crypto presets don't cover.

Reading tip: the absolute levels matter less than the shape. Years that spent H1 flat and exploded in Q4 look very different from years that front-loaded their gains — and where the current year sits inside that family of shapes is a quick sanity check on cycle narratives.

The overlay row adds the average of the selected years, a dashed ±1σ band and a marker on the current year's latest close. The current year never feeds the average, so selecting the midterm preset compares this year with the mean of the previous midterm years, and the line under the chart prints both values for today's date. The start-month menu re-bases every year to its price on the 1st of that month (the last close on or before it), which turns the chart into a Q4-only (or any-month-onward) comparison. A first year that starts after January (Bitcoin's 2010 begins on 18 August) is marked as partial and left out of the presets and the average unless its checkbox is ticked.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/ytd-roi)

## Quarterly Returns

*Close-to-close returns for each calendar quarter across the full history.*

Each cell is one quarter's return, measured from the prior quarter's final daily close. Green closed up, red closed down, intensity scaled to the size of the move.

Quarters smooth out the noise that monthly cells still carry: Q4's historical strength and Q3's weakness stand out clearly, and each year compresses into four readable numbers. Q2 2011 or Q1 2013 style outliers also make it obvious which quarters defined their entire cycle.

The cycle-year pills keep only election, post-election, midterm or pre-election years. Bitcoin's halvings fall in US election years, so for crypto these are also the halving, post-halving, bear and pre-halving years. The average leaves out the current, unfinished year, so a question like "how has Q4 of a midterm year gone, and how is this one going?" can be read straight off the chart. A series that starts after the first week of January has a partial first year (Bitcoin's 2010, a stock's listing year). That year is left out of the phase filters and the averages unless its checkbox is ticked.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/quarterly-returns)

## Monthly Returns

*Month-by-month close-to-close returns across the full history.*

Each cell is one month's return, measured close-to-close from the prior month's final daily close. Green months closed up, red months closed down, and the color intensity scales with the size of the move (saturating at ±30%).

Scanning columns reveals crypto's seasonal folklore and how real it is: October ("Uptober") and November have historically skewed green, September has skewed red, and the strongest months cluster in Q4. Scanning rows shows each year's character at a glance — the relentless green of 2013 and 2017, the almost unbroken red of 2018 and 2022.

Seasonality in crypto is a weak effect layered on top of the cycle: a September in a raging bull market is still more likely green than an October in a deep bear. Use this as context, not as a signal on its own.

The cycle-year pills keep only election, post-election, midterm or pre-election years. Bitcoin's halvings fall in US election years, so for crypto these are also the halving, post-halving, bear and pre-halving years. The average leaves out the current, unfinished year, so a question like "how has Q4 of a midterm year gone, and how is this one going?" can be read straight off the chart. A series that starts after the first week of January has a partial first year (Bitcoin's 2010, a stock's listing year). That year is left out of the phase filters and the averages unless its checkbox is ticked.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/monthly-returns)

## Monthly Average ROI

*The average return of each calendar month across all years.*

Each bar averages every January, every February, and so on across Bitcoin's full history — the long-run seasonal fingerprint of the market.

Averages hide variance: a +10% average month can still lose money four years out of ten. Read this next to the Monthly Returns heatmap, which shows the spread behind each bar. Small-sample caveat applies — each bar has only as many observations as Bitcoin has years of history.

The cycle-year pills keep only election, post-election, midterm or pre-election years. Bitcoin's halvings fall in US election years, so for crypto these are also the halving, post-halving, bear and pre-halving years. The average leaves out the current, unfinished year, so a question like "how has Q4 of a midterm year gone, and how is this one going?" can be read straight off the chart. A series that starts after the first week of January has a partial first year (Bitcoin's 2010, a stock's listing year). That year is left out of the phase filters and the averages unless its checkbox is ticked. The current year's months are drawn as a second bar beside the average whenever it belongs to the selected phase.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/monthly-average-roi)

## Historical Monthly ROI by Year

*Each month's return shown separately for every year.*

The grouped bars break the Monthly Average ROI apart: within each month, one bar per year. This shows the distribution behind the seasonal average — how often October actually delivered, and how wild the spread is.

Hover any bar for its exact year and value. The dominance of a few enormous early-cycle months (2011–2013) is a useful reminder of why averages alone mislead.

The cycle-year pills keep only election, post-election, midterm or pre-election years. Bitcoin's halvings fall in US election years, so for crypto these are also the halving, post-halving, bear and pre-halving years. The average leaves out the current, unfinished year, so a question like "how has Q4 of a midterm year gone, and how is this one going?" can be read straight off the chart. A series that starts after the first week of January has a partial first year (Bitcoin's 2010, a stock's listing year). That year is left out of the phase filters and the averages unless its checkbox is ticked. With a cycle year picked, an average bar joins each month's group.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/historical-monthly-average-roi)

## Average Daily Returns

*Bitcoin's average daily move for each calendar day of the month.*

Each bar is the average daily % change for that day of the month across all years — day 1 averages every 1st of the month in history, and so on.

This is the chart behind "best day to DCA" folklore. The honest reading: differences between days are small relative to daily volatility, so treat any pattern here as weak evidence — which is itself useful to know before over-optimizing a DCA schedule.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/average-daily-returns)

## Price Drawdown From ATH

*How far price sits below the highest close ever reached, and below its 52-week high.*

The line shows how far price sits below the highest close ever reached up to that point. Zero means a new all-time high; the deep troughs are the bear-market capitulations (for Bitcoin, −93% in 2011, −84% in 2015, −83% in 2018, −77% in 2022).

Two uses: gauging where the current decline ranks against history, and internalizing Bitcoin's true risk profile — every cycle so far has spent years more than 50% below its high. Note the progressively shallower cycle lows, consistent with a maturing (lower-volatility) asset.

The orange line measures the same drop from the highest close of the trailing 52 weeks instead, so it resets after every cycle and shows the corrections inside one: Bitcoin fell 63% from its June 2019 high into the March 2020 crash while the all-time-high line still read from 2017. The dashed −10% and −20% lines are the conventional thresholds for a correction and a bear market. The purple line, off by default and switched on from the legend, measures each day's low against the highest intraday high so far: the high → low drawdown that charting platforms report. It runs a point or a few deeper than the close-based line at the big lows: Bitcoin's 2018 low reads −84% on it against −83% on closes, the 2022 low −78% against −77%, and the November 2026 low −56% against −52%. Before August 2017 the history is close-only, so the two lines coincide.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/price-drawdown-ath)

## Altcoin Season Index

*The share of the top 50 coins outperforming Bitcoin over the trailing 90 days.*

For each day, the index asks: of the 50 largest coins by circulating market cap that day, what fraction beat Bitcoin's return over the previous 90 days? Bitcoin counts toward the 50 but is not compared with itself; stablecoins, wrapped or staked copies of other coins and gold tokens are left out before ranking, and a coin with no price 90 days earlier sits the day out, so the denominator is usually 46–49. Above 75 is conventionally "altcoin season"; below 25 is "Bitcoin season."

Alt seasons are the euphoric late phase of bull markets — capital rotating down the risk curve — and they historically cluster just before cycle tops, which makes this as much a warning gauge as a celebration. Membership is decided on each day, so a coin that pumped its way into the top 50 is counted while it is there; a list fixed at today's top 50 would bias the history toward coins that survived.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/altcoin-season-index)
