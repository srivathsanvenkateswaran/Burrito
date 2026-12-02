---
title: Momentum Charts
tags: [burrito, charts, momentum]
---

# Momentum Charts

9 charts. Part of the [[charts/index|chart reference]].

## Supertrend

*An ATR-based trailing stop that flips between support and resistance with the trend.*

Supertrend places a trailing stop line a multiple of Average True Range (here 3× the 10-day ATR) below price in uptrends and above it in downtrends, flipping sides when price crosses it. Green segments mark uptrend support; red segments mark downtrend resistance.

Because ATR widens with volatility, the stop gives more room in wild markets and tightens in calm ones. It shines as a trend-following exit discipline; it chops badly in sideways markets, like every trend indicator. The series starts where true daily high/low data begins — 2017 for Bitcoin, the listing day for Binance-listed coins.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/supertrend)

## RSI (14d)

*Wilder's Relative Strength Index on daily closes. Overbought above 70, oversold below 30.*

The Relative Strength Index (J. Welles Wilder, 1978) measures the speed of recent price changes: it compares the average size of up-days against down-days over the last 14 days and maps the result to a 0–100 scale. Persistent buying pushes it toward 100, persistent selling toward 0.

The standard reading: above 70 is "overbought" (the rally is stretched and prone to a pause), below 30 is "oversold" (selling is exhausted). In strong uptrends the daily RSI can pin above 70 for weeks, so overbought is not an automatic sell — the more reliable signals are oversold readings during established uptrends, and divergences, where price makes a new high but RSI makes a lower high, hinting momentum is fading.

RSI is a fast momentum gauge, best for timing within a trend. It says nothing about valuation — pair it with the slower metrics (risk, Mayer) for the bigger picture.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/rsi)

## Monthly Trend Band + RSI

*BTC on monthly closes with a 20-month SMA / 21-month EMA band and a 14-month RSI: the bull market support band and RSI one timeframe up.*

Each point is one month's close, and the two lines are the 20-month simple and 21-month exponential moving averages: the weekly Bull Market Support Band rebuilt on monthly candles. On this timeframe a single month's spike barely moves the band, so it separates multi-year bull and bear regimes rather than corrections. In past secular advances, price has pulled back to the monthly band and held it; when a bear market takes hold, the band turns from support to a ceiling that rallies fail at. The current month is still open, so its point moves until the month closes.

The lower panel is Wilder's 14-period RSI on the same monthly closes. Monthly RSI readings above 90 are rare and have marked parabolic phases rather than ordinary bull markets; the more useful signal is divergence, where price makes a higher high on a lower RSI high, showing the advance is being carried by less momentum than the last one. A reset toward 30–40 inside a longer uptrend has been where the next leg started.

Gold and silver reach back to 1968. Months with no daily data — silver before August 2000, gold's April–May 1968 and its 1999–2000 gap — use the World Bank's monthly average prices, which smooth the intramonth highs and lows, so silver's pre-2000 peaks look slightly lower here than on a month-end chart. The note under the chart lists those months. For other assets the series starts with their daily history.

**Available for:** crypto · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/monthly-trend)

## Volatility

*Rolling standard deviation of daily log returns, over 30, 60, and 180-day windows.*

Each line is the standard deviation of daily log returns over a rolling window, in percent per day. The 30-day line reacts fast; the 180-day line shows the regime.

Volatility clusters: calm periods and violent periods each persist. Historically, multi-month volatility compression (all three lines low and converging) has preceded large directional moves — the coiled-spring pattern — while volatility peaks coincide with capitulations and blow-off tops. The long-term trend is also visibly downward as the asset matures.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/volatility)

## Golden/Death Crosses

*Golden crosses (50d SMA over 200d) and death crosses (under) marked on price, with the 100d SMA between them.*

A golden cross is the 50-day SMA crossing above the 200-day SMA; a death cross is the reverse. Markers show each event on the price history with both averages plotted. The 100-day SMA sits between them: after a sell-off it is usually the first of the three that price gets back to, and whether it holds there is an early read on the recovery.

The classical reading — golden bullish, death bearish — is right about half the time in crypto, because the signal lags: crosses confirm a trend that is already months old, and choppy markets produce whipsaws (a cross followed quickly by its opposite). The interesting historical pattern is that death crosses have often landed near local bottoms rather than before further decline.

**Available for:** crypto · equities · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/golden-death-crosses)

## Distance From 50W / 200W SMA

*How far BTC's weekly close sits above or below its 50-week and 200-week SMAs, with historical extremes and the follow-through after each 50W reclaim.*

The lines show the weekly close divided by two long averages of weekly closes: the 50-week SMA, roughly the last year of prices, and the 200-week SMA, roughly the last four. 1.0 means price is sitting on the average, 0.7 is 30% below it and 2.0 is 100% above; the scale is logarithmic so a −30% low and a +400% top are both readable, and the tables and markers give the same distances in percent. The dashed line is the week's low against the 200W, because bear-market lows are usually wicks that close back near the average rather than closes far beneath it.

For Bitcoin, the 200W SMA has been the cycle floor. Weekly closes have rarely spent long below it, but the final flush of a bear market has twice taken the weekly low 30–36% under it (March 2020 and November 2022), and the 2015 and 2018 lows wicked into it without closing far below. Tops run the other way: in the early cycles price closed several hundred percent above the 50W, while the recent highs have stretched it by far less, a reminder that each cycle's extension has been smaller than the last. The markers and tables list each extreme.

The last table looks at reclaims: the first weekly close back above the 50W after at least eight weeks under it, how far price then ran above the average, and how long it held before the first close back below. Durable reclaims, like those in 2019 and 2023, stretched well clear of the line within a couple of months. Reclaims that stalled a few percent above it and were lost within weeks have marked bear-market rallies rather than new trends.

**Available for:** crypto · indices · metals · DXY

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/sma-distance)

## MACD

*Momentum read from the gap between fast and slow EMAs, with signal line and histogram.*

MACD is the gap between the 12- and 26-day EMAs (the orange line), with a 9-day EMA of that gap as the signal line, and the histogram showing their difference. Positive and rising = accelerating upward momentum.

The standard signals: MACD crossing its signal line (short-term momentum shifts) and zero-line crossings (trend direction changes). On a volatile asset the daily MACD fires often — the higher-value readings are divergences at extremes, where price makes a new high or low that the MACD refuses to confirm.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/moving-average-convergence-divergence)

## Bollinger Bands

*A 20-day average with ±2σ bands that widen and squeeze with volatility.*

The bands sit two standard deviations above and below a 20-day moving average, so they widen when volatility rises and squeeze when it falls. Roughly 95% of closes fall inside them by construction.

Two classic reads: the squeeze (unusually narrow bands mark volatility compression that tends to resolve violently) and band walks (in strong trends price rides the upper or lower band for weeks — touching a band is not by itself a reversal signal).

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/bollinger-bands)

## Pi Cycle Bottom/Top

*The cycle-top signal that fires when the 111-day SMA crosses twice the 350-day SMA.*

When the fast 111-day SMA crosses above twice the 350-day SMA, the Pi Cycle Top has historically flagged cycle peaks with eerie precision — within days of Bitcoin's 2013, 2017 and 2021 tops. The name comes from 350/111 ≈ π.

It is a curve-fit discovery, not a theory — there is no economic reason the ratio should be π — so treat each new cycle as an out-of-sample test. It fires rarely (a handful of events in 15 years), which is exactly what makes it worth marking on the chart.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/pi-cycle-bottom-top)
