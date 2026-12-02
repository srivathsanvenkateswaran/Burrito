---
title: Price Charts
tags: [burrito, charts, price]
---

# Price Charts

5 charts. Part of the [[charts/index|chart reference]].

## Price + Moving Averages

*BTC as a line or candles on daily, weekly or monthly bars, with toggleable overlays: log regression bands, Bull Market Support Band (20W SMA / 21W EMA), 50W and 200W SMAs, 100D and 200D SMAs, and your own horizontal levels.*

Bitcoin's long-term history only makes sense on a logarithmic scale: each gridline step is a multiplication (10×), not an addition. On a linear scale the early years flatten into a line at zero; on a log scale a move from $1 to $100 is given the same visual weight as $1,000 to $100,000, which is how returns actually compound.

The log regression line is a best-fit curve through the entire price history in log-log space (log of price against log of time since Bitcoin's genesis block, or since a coin's first day of price history). It is a slow-moving estimate of fair value; the shaded band around it is one standard deviation of how far price has historically strayed. Price spends years above and below this line — the point is not that price follows it, but that price has always eventually reverted toward it.

The Bull Market Support Band (20-week SMA and 21-week EMA) is the zone that has repeatedly acted as support during bull markets and resistance during bear markets. Like the 50W and 200W lines it is computed from weekly closes (Sunday's close, the end of a Monday–Sunday UTC week), with the current day standing in for the close of the week in progress. Weekly closes above a rising band have historically indicated bull conditions. The 50W and 200W SMAs are the longer-term regime lines: the 200W SMA in particular has marked every major cycle bottom to date.

The D/W/M switch redraws the chart as daily, weekly or monthly bars. Weeks run Monday to Sunday UTC, so a weekly candle closes at the Sunday close, and every overlay is sampled at each bar's close. Candles show the period's open, high, low and close; where the history is close-only (Bitcoin before August 2017), a candle's body runs from the previous close and it has no wicks. The 100D and 200D SMAs are the shorter trend lines traders watch for a first test after a sell-off. The level tool pins horizontal lines at prices you pick; they are saved in this browser only.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/price)

## Volume

*Daily traded volume of BTC with a 30-period average, under price.*

Each bar is one day's traded volume of BTC — how many units changed hands — with a 30-period simple moving average drawn through it and price above for context. Volume is the one market series not derived from price: it measures how much conviction was behind a move, not just its direction.

The classic reads: rallies on expanding volume are being bought, rallies on shrinking volume are drifting; the largest bars of a decline tend to print at its end, when everyone who was going to sell has sold; and a breakout to new highs on thin volume is the one most likely to fail. Volume also tends to surge on the way down and build more slowly on the way up, which is why capitulation looks like a spike and accumulation looks like a plateau.

Crypto volume here comes from the venue the price series is built on, not from every exchange, and it is quoted in BTC's own units, so a bar's height cannot be compared across assets — read the shape against its own 30-day average. Weekends trade, but thinly, which gives the average a mild weekly ripple.

**Available for:** crypto · equities

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/volume)

## BTC vs Benchmark

*BTC divided by its benchmark — a ratio that rises when BTC outperforms — with a 90-period relative-strength line.*

The ratio line is BTC's price divided by its benchmark's price, rebased so the start of the series reads 1.0. It only moves when the two diverge: a flat ratio through a crash means BTC fell exactly as much as its benchmark; a rising ratio means it is winning, whichever way the market is going. Relative strength is the basis of every rotation strategy because it removes the market's own beta, which nobody controls.

Benchmarks follow the asset's class: coins are measured against Bitcoin, and Bitcoin itself against the S&P 500 — the question for BTC being whether it beats plain equity exposure, the question for every other coin being whether it beats just holding BTC. The 90-period relative-strength line is the ratio's change over the trailing 90 days, in percent: positive means BTC has beaten its benchmark over roughly the last quarter. The ratio is drawn on BTC's own calendar, with the benchmark's latest close carried over the days its market is shut, so Bitcoin's weekend closes divide by Friday's S&P 500 close and a calendar-year change runs from 31 December to 31 December.

Two reads matter more than the rest. A ratio making new highs while the absolute price is still below its own high is early leadership: the asset is being accumulated before the market turns. Price at new highs on a falling ratio is late-cycle beta: the whole market is rising and the asset is along for the ride. For coins, a ratio to Bitcoin that bleeds for years is the base rate, which is why holding above 1.0 here for any length of time is the strongest single filter for next-cycle leadership.

**Available for:** crypto · equities · indices · metals

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/vs-benchmark)

## Weekly Candle Streaks

*Consecutive red and green weekly candles for BTC, the longest streaks on record, and the size of 1-week and 2-week moves.*

Each bar counts how many weekly candles in a row have closed the same colour: green bars climb while weeks keep closing above their open, red bars fall below zero while they keep closing below it, and a flat week resets the count. Weeks run Monday to Sunday UTC, the same boundaries most crypto charting platforms use, so a week is only counted once its Sunday close is in. The current, unfinished week is shown separately in the tiles above and is not counted in the streak tables.

Long red streaks are rare in bull markets. For Bitcoin, runs of six or more red weeks have come almost only in bear markets (2011, 2014–15, 2022, 2026), with mid-2016's six-week pullback the exception, so a streak that long has usually meant the trend itself had turned. The reverse holds for green streaks: eight or more consecutive green weeks show up in the steepest phases of a bull market and rarely anywhere else.

The lower panels measure how large single weeks get. The bars are close-to-close weekly changes, the line is the two-week change, and the arrows mark the deepest weekly wicks: capitulation candles, where the week's low sat 30–50% under its open before buyers absorbed the selling. The table lists them with the week's close, because the gap between the wick and the close is what separates a flush that was bought from a breakdown that kept going.

**Available for:** crypto · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/weekly-streaks)

## Crypto vs Equities

*Bitcoin, Ethereum, the S&P 500, the Nasdaq-100 and Nvidia, each rebased to 100 — from January 2020 and from January 2023.*

Every line is a price rebased to 100 on a common start date, so the chart shows relative performance rather than levels: an asset at 300 has tripled since the start. Two rebasings are offered — January 2020, which spans the pandemic crash, the stimulus bull and the 2022 bear; and January 2023, which isolates the current cycle. Log scale, so a doubling takes the same vertical space at any level.

The comparison is the answer to "was the risk worth it?": Bitcoin and Ethereum have outrun the indices over multi-year windows that begin before a crypto bull, and lagged a plain index fund for years over windows that begin near a crypto top. Nvidia is included as the one large equity that has matched crypto's amplitude in this period — roughly a thirtyfold rise from the start of 2020 to its 2025 highs — which is exactly why its correlation with Bitcoin has become a fixture of the cross-asset chart.

Rebased charts are sensitive to the start date by construction — move it a few months and the ranking reshuffles — which is the point of offering two. Read the lines' slopes and drawdowns against each other, not their end values.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/crypto-vs-equities)
