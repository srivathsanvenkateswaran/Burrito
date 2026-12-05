/**
 * Chart membership and chart prose for the two classes added after the
 * original three: `commodity` (gold and silver spot) and `fx` (the US
 * Dollar Index). Kept out of `charts.ts` so the registry entries stay as
 * they were and a new chart doesn't have to list every class.
 *
 * Both classes are opt-in: only the slugs listed here render for them, and
 * the list overrides a chart's own `classes` (see `chartAppliesTo`).
 * Charts built on share counts, crypto cycles or a stock's listing date
 * (volume, halvings, Benford, milestones, DCA weekday, ...) say nothing
 * useful about a metal or an exchange rate, and the export is
 * close to Cloudflare's file limit, so each extra route has to earn its
 * place. A currency index has no growth trend at all, so DXY skips the
 * quantile fan and the cycle charts; its risk needs no trend (it is measured
 * against a moving average) and is offered. Both get the Fed and
 * presidential-term event studies (scripts/compute-events.ts computes them
 * for gold, silver and DXY) and the weekly-candle pages.
 */
import type { AssetClass } from "./chartText";

export const COMMODITY_CHARTS: ReadonlySet<string> = new Set([
  "price",
  "monthly-trend",
  "vs-benchmark",
  "weekly-streaks",
  "risk",
  "asymmetric-quantile-regression-fan",
  "risk-colorcoded",
  "risk-levels",
  "roi-after-cycle-bottom",
  "cycle-drawdown-stats",
  "cycle-analogues",
  "roi-after-first-rate-hike",
  "roi-after-september-midterm-hike",
  "roi-after-first-rate-cut",
  "roi-around-government-shutdown",
  "presidential-term-roi",
  "rsi",
  "sma-distance",
  "running-roi",
  "ytd-roi",
  "quarterly-returns",
  "historical-monthly-average-roi",
  "price-drawdown-ath",
  "volatility",
  "golden-death-crosses",
  "monthly-returns",
]);

export const FX_CHARTS: ReadonlySet<string> = new Set([
  "price",
  "monthly-trend",
  "weekly-streaks",
  "risk",
  "risk-colorcoded",
  "risk-levels",
  "roi-after-first-rate-hike",
  "roi-after-september-midterm-hike",
  "roi-after-first-rate-cut",
  "roi-around-government-shutdown",
  "presidential-term-roi",
  "rsi",
  "sma-distance",
  "running-roi",
  "ytd-roi",
  "quarterly-returns",
  "historical-monthly-average-roi",
  "price-drawdown-ath",
  "volatility",
  "golden-death-crosses",
  "monthly-returns",
]);

/** The opt-in list for a class, or null for a class that follows `DEFAULT_CHART_CLASSES`. */
export function optInCharts(cls: AssetClass): ReadonlySet<string> | null {
  if (cls === "commodity") return COMMODITY_CHARTS;
  if (cls === "fx") return FX_CHARTS;
  return null;
}

/**
 * Explanations for one asset, by chart slug then asset id. Checked before the
 * class text: gold's daily history reaches 1968 while silver's starts in 2000,
 * so the charts whose prose depends on the history length differ between them.
 */
export const ASSET_EXPLANATIONS: Record<string, Record<string, string[]>> = {
  price: {
    gold: [
      "Gold's daily series runs from June 1968. Until the end of 1998 it is the Frankfurt Stock Exchange gold fixing, published in Deutsche Marks per kilogram by the Bundesbank and converted here to dollars per troy ounce at that day's Frankfurt dollar rate. No free daily gold price covers January 1999 to August 2000, so the line jumps across that gap. From 30 August 2000 to 17 November 2004 it is the COMEX front-month future, and from 18 November 2004 spot gold derived from the SPDR Gold Trust (GLD): the share price divided by the gold each share holds, which shrinks at exactly the trust's 0.40% annual fee. The futures and the Frankfurt fixing both sit within 0.3% of the World Bank's monthly average price, and the futures within about 0.1% of the trust at the 2004 seam, so the pieces are joined without scaling.",
      "The log regression line is a best-fit curve of log price against log time since mid-1968, with a one-standard-deviation band around it. Half a century of gold is two secular bull markets (1968–1980 and 2001–2011, with the run that followed) separated by a twenty-year bear, so the fit bends: it describes the average pace of that history rather than a law gold has to follow.",
      "The Bull Market Support Band (20-week SMA, 21-week EMA) and the 50W and 200W SMAs are computed from weekly closes (each week's last trading day), not from a count of sessions. Gold's bull markets have tended to hold the band on pullbacks and its bear markets to be capped by it; a weekly close back above a rising band is the first sign a correction is over. The monthly trend chart shows the same idea on monthly candles.",
    ],
  },
  risk: {
    gold: [
      "The risk metric compresses \"how stretched is price right now?\" into a number between 0 and 1. For gold it is the log distance of price above its 1,000-day average, minus 1.3 times the log distance below its 150-day average when price is under it, scaled linearly so that −0.425 reads 0 and +0.575 reads 1. Those two bounds are fixed, chosen so the model reproduces the price ladder ITC published for gold on 2026-11-23 (0.404 there against 0.413 here, on spot prices derived from GLD).",
      "Over the history the extremes line up with the turns: 0.98 at the August 2011 top, 0.05 at the November 2015 low, 0.85 in August 2020 and 1.00 at the October 2025 high. A reading near 0.9 says gold is as stretched against its own recent trend as it was late in its biggest bull markets, not that a top is in.",
      "Caveats: this is the least certain part of the risk model. The gold form was fitted to ITC's chart and ladder with hindsight and misses by about 0.05 on the chart and 0.02 on the ladder; ITC's 2024 gold ladder (0.688 at $2,719.65) reads 0.77 here. Gold answers to real interest rates and the dollar more than to any time trend, so a high reading can persist for as long as those forces do.",
    ],
  },
  "asymmetric-quantile-regression-fan": {
    gold: [
      "Each curve is a separate quadratic quantile regression of log price against log time since June 1968: the 0.50 curve is the median trend, the 0.01 and 0.99 curves bound the cheapest and most stretched extremes. Quantile regression ignores outliers rather than being dragged by them, and fitting each quantile separately lets the fan be wider above than below.",
      "Price on the upper curves marks the blow-offs — 1974, January 1980 and 2011 — and on the lower curves the end of the long bear in 2001. Because the 1970s rally was so steep and the twenty years after it so flat, the median curve flattens over time; it is a description of gold's own half-century, not a forecast. The fan no longer drives the risk metric (gold's risk is measured against moving averages); price's interpolated position between the curves is published as `fanPosition`.",
    ],
  },
  "roi-after-cycle-bottom": {
    gold: [
      "Each line starts at 1× on a bear-market bottom and shows the recovery multiple from that low on a days-since axis (log scale). A bottom is the lowest close between an all-time high that was followed by a drawdown of at least 35% and the next new high; the most recent 90 days are never counted as one.",
      "Gold's history since 1968 has three: August 1976 (after the first 1970s top), February 2001 (the end of the twenty-year bear after 1980) and December 2015 (after the 2011 top). Three paths make a comparison, not an average: the 1976 recovery ran into the 1980 blow-off within three and a half years, while the 2001 one took a decade to multiply as much.",
    ],
  },
  "running-roi": {
    gold: [
      "Each point is the multiple from buying a fixed time earlier: the close divided by the last close on or before that date (365 calendar days for the 1-year window drawn by default; the legend adds 90-day, 180-day, 2-year and 4-year windows), on a log axis with break even at 1×. Gold's one-year multiple since 1969 has ranged from about 0.58× (July 1981) to about 3.8× (January 1980); since 2000 the range has been far narrower, roughly 0.7× to 1.9×.",
      "Long runs above 1× mark the bull phases (the 1970s, 2002–2011 and the late 2010s on); the deepest stretches below it follow the tops, in 1981–82 and 2013. A one-year multiple dropping under 1× after a long stretch above it has been an early sign that an advance was over.",
    ],
  },
  "ytd-roi": {
    gold: [
      "Each line tracks one calendar year's cumulative return from the price at 1 January, which is the previous year's final close (the market is shut on 1 January), on a shared January-to-December axis, so any set of years can be overlaid and compared day by day. The daily series starts in June 1968 and has no data for 1999 or for 2000 before 30 August, so 1968 and 2000 are partial years and 1999 is missing.",
      "The presidential presets group years by the US political cycle. Mid-term years are the ones most often compared for gold because several included a Federal Reserve tightening phase: 2018 and 2022 both saw gold fall into a low in the second half while the dollar rose. Comparing the current year against those, and against the full set back to the 1970s, shows whether gold is following the usual mid-term shape or breaking from it.",
    ],
  },
  "price-drawdown-ath": {
    gold: [
      "The line shows how far gold sits below the highest close reached up to that point since 1968; zero is a new all-time high. The January 1980 top was not regained until December 2007, and the drawdown from it reached about 70% at the February 2001 low: the longest and deepest stretch underwater in the history.",
      "Corrections inside bull markets have been deep too — close to half in 1974–76, about 30% in 2008, and the decline from the January 2026 high — so depth alone does not separate a correction from a new bear. Time underwater is the other half of the story: the 2011 high took nine years to recover. The purple line, off by default, measures each day's low against the highest intraday high so far instead of closes: it puts the 2008 correction at about 33% and the fall from the January 2026 high at about 39% by late November 2026, against about 30% and 34% on closes. Before August 2000 the series is a once-a-day fixing, so the two lines coincide there.",
    ],
  },
  "monthly-returns": {
    gold: [
      "Each cell is one month's return for gold, close to close from the prior month's last daily close. Green closed up, red closed down; colour intensity scales with the size of the move. The months after the 1999–2000 gap in the daily data are left blank rather than showing the whole gap as one month.",
      "Scanning the columns tests seasonal folklore. Since 1968 January has been gold's strongest month on average and June its weakest, but even January closed up only a little over half the time: the effect is small next to the trend. Scanning the rows shows each year's character — the violent green of 1973–74 and 1979, the long red of the early 1980s and late 1990s, 2008's autumn and 2013's steady decline.",
    ],
  },
};

/**
 * Explanations for commodity and fx assets, by chart slug. `chartText` uses
 * these when the chart's own `explanationByClass` has no entry for the class.
 * Charts in the opt-in lists that are missing here read fine with their
 * default text (RSI, risk levels, the risk-coloured price, the monthly bars).
 */
export const CLASS_EXPLANATIONS: Record<string, Partial<Record<AssetClass, string[]>>> = {
  price: {
    commodity: [
      "{name} is charted at its spot price in US dollars per troy ounce. No free daily spot feed exists, so it is derived from the physically backed trust that holds the metal (SPDR Gold Trust for gold from November 2004, iShares Silver Trust for silver from April 2006): the share price divided by the metal each share holds, which shrinks at exactly the trust's fixed annual fee. That tracks the spot quotes on trading terminals to within about 0.2%; the daily high and low are the trust's US-session range, so a wick printed overnight in Asia can be missing. Before the trust launched the series is the COMEX front-month future (daily from August 2000). Futures are not used after that: in contango they sit a fraction of a percent above spot, enough to move a cycle low by weeks when two lows are close (gold's 2022 low is late September on spot, November on futures), and the continuous silver contract often rolls into one that barely trades. A logarithmic scale is the right default: a move from $300 to $600 is the same doubling as $2,000 to $4,000.",
      "The log regression line is a best-fit curve of log price against log time since the series starts, with a one-standard-deviation band around it. Metals don't compound the way an equity index does: they track the purchasing power of the dollar plus long swings in real interest rates and investor fear, so the fit describes this quarter-century rather than a law. The 2001–2011 bull, the 2011–2015 bear and the move that followed all sit around it.",
      "The Bull Market Support Band (20-week SMA, 21-week EMA) and the 50W and 200W SMAs are computed from weekly closes (each week's last trading day), not from a count of sessions. Metals bull markets have tended to hold the band on pullbacks and bear markets to be capped by it; a weekly close back above a rising band is the first sign a correction is over. For the multi-decade picture, including the 1970s, use the monthly trend chart instead.",
    ],
    fx: [
      "The US Dollar Index measures the dollar against a fixed, trade-weighted basket of six currencies (euro about 58%, then yen, pound, Canadian dollar, Swedish krona and Swiss franc), set to 100 in March 1973. The series here runs daily from January 1971. Unlike a stock or a coin, it has no tendency to grow: it was about 120 in 1971 and is near 100 again half a century later, with long swings in between (164 in 1985, 71 in 2008).",
      "Because there is no growth trend, no log regression or fair value is drawn for DXY; the overlay toggle has nothing to show. What matters is level and direction against the moving averages. The Bull Market Support Band (20-week SMA and 21-week EMA of weekly closes) and the 50W and 200W SMAs mark the dollar's medium- and long-term trend, and a dollar trending above them has usually meant tighter global financial conditions.",
      "The dollar's moves are slow compared with risk assets: a 10% change in a year is a large move. Strong-dollar stretches (1981–85, 2014–15, 2021–22) have tended to line up with weak commodities and stressed emerging markets, and dollar tops have often come near the end of Federal Reserve hiking cycles.",
    ],
  },
  "vs-benchmark": {
    commodity: [
      "The ratio line is {symbol}'s price divided by its benchmark's, rebased so the start of the series reads 1.0. It only moves when the two diverge: a rising line means {name} is beating its benchmark, a falling line means it is lagging, whatever the direction of either in dollars.",
      "Gold is measured against the S&P 500: the long-running question of whether the hedge is beating plain equity exposure. The ratio rose through the 2000s, when stocks went nowhere and gold rose about fivefold, and fell for most of the 2010s. Silver is measured against gold, so its ratio is the silver/gold ratio, the inverse of the familiar gold/silver ratio: silver tends to lag early in a metals bull and outrun gold late in it, which is when this line climbs fastest. The 90-period relative-strength line is the ratio's change over the trailing 90 trading days, in percent.",
      "A ratio making new highs while {name}'s own price is still below its high is early leadership. A falling ratio during a rally says the move is being carried by its benchmark rather than by {name} itself.",
    ],
  },
  risk: {
    commodity: [
      "The risk metric compresses \"how stretched is price right now?\" into a number between 0 and 1. For {name} it is the log distance of price above its 1,000-day average, minus 1.3 times the log distance below its 150-day average when price is under it, then scaled linearly between the 0.75th and 93rd percentiles of that quantity over the series' own history, so the extremes read 0 and 1. It measures how stretched {name} is against its own recent trend, not against anything else.",
      "Low readings (green, below 0.2) mark the least stretched fifth of {name}'s futures history, such as the 2015 lows; high readings (red, above 0.8) the most stretched, such as the 2011 peak. The series starts in 2000 and the 1,000-day average is partial for the first four years, so the percentiles are taken from row 1,000 (about four years in) on.",
      "Caveats: the form was fitted to ITC's published gold values; for {name} only the percentile bounds are its own, and nothing from ITC was available to check them. Treat the level as approximate. Metals answer to real interest rates and the dollar more than to any time trend, so a high reading can persist for as long as those forces do.",
    ],
    fx: [
      "The risk metric compresses \"how stretched is the dollar right now?\" into a number between 0 and 1. It divides the index by its 350-day average, subtracts the lowest ratio it has ever printed, scales by the largest such value, and raises the result to the power 0.52, the same form used for crypto with no age weight. It needs no growth trend, so DXY has a risk reading though it has no fair value or fan.",
      "Readings near 1 come when the dollar is far above its own trailing average, such as February 1985 (0.95) and September 2022 (0.92); readings near 0 when it is far below. A high dollar reading has tended to coincide with pressure on commodities and risk assets, but the metric says nothing about what comes next.",
      "Caveats: the only ITC value available for DXY is 0.783 on 2026-11-30, against 0.745 here, so the constants for this asset were fitted to a single point. Treat the level as approximate.",
    ],
  },
  "asymmetric-quantile-regression-fan": {
    commodity: [
      "Each curve is a separate quadratic quantile regression of log price against log time since the start of {name}'s futures history in 2000: the 0.50 curve is the median trend, the 0.01 and 0.99 curves bound the cheapest and most stretched extremes. Quantile regression ignores outliers rather than being dragged by them, and fitting each quantile separately lets the fan be wider above than below.",
      "Price on the lower curves has marked the deepest points of metals bear markets (late 2015 for both gold and silver); riding the upper curves, the blow-off phases (2011, and silver's spikes). The fit covers one secular bull and one bear, so it describes {name}'s own recent history rather than a long-run law, and the curves will shift as more cycles are added. The fan no longer drives the risk metric, which is measured against moving averages; price's interpolated position between the curves is published as `fanPosition`.",
    ],
  },
  "roi-after-cycle-bottom": {
    commodity: [
      "Each line starts at 1× on a bear-market bottom and shows the recovery multiple from that low on a days-since axis (log scale). A bottom is the lowest close between an all-time high that was followed by a drawdown of at least 35% and the next new high; the most recent 90 days are never counted as one.",
      "Metals cycles are long and few: gold's 2011 peak was not exceeded until 2020, and silver spent most of the 2010s and early 2020s below its 2011 high. With so few completed cycles in a series that starts in 2000, read the overlay as a comparison of a handful of episodes, not as an average path.",
    ],
  },
  "running-roi": {
    commodity: [
      "Each point is the multiple from buying a fixed time earlier: the close divided by the last close on or before that date (365 calendar days for the 1-year window drawn by default; the legend adds 90-day, 180-day, 2-year and 4-year windows), on a log axis with break even at 1×. Since 2000 {name}'s one-year multiple has ranged from about 0.56× to 3.7×, far wider than gold's over the same years (about 0.7× to 1.9×): the smaller, more industrial metal swings harder in both directions.",
      "Long runs above 1× mark the metals bull phases (2002–2011, and again from the late 2010s); the deepest readings below it cluster in 2013, after the 2011 peak. A one-year multiple dropping under 1× after a long stretch above it has been an early sign that a metals advance was over.",
    ],
    fx: [
      "Each point is the dollar index divided by its level a fixed time earlier (the last close on or before that date; 365 calendar days for the 1-year window drawn by default, with 90-day to 4-year windows in the legend), on a log axis with no change at 1×. A currency basket moves far less than any asset on this site: 1.10 over a year is a strong dollar year, and 1.20 or more has come only in a handful of episodes (the early 1980s, 2008–09, 2014–15 and 2022).",
      "Read it as a measure of how fast global dollar conditions are tightening or easing. Sharp rises in the one-year change have tended to coincide with stress in risk assets and commodities, and a roll-over from a high reading has often marked the dollar's top for the cycle.",
    ],
  },
  "ytd-roi": {
    commodity: [
      "Each line tracks one calendar year's cumulative return from the price at 1 January, which is the previous year's final close (the market is shut on 1 January), on a shared January-to-December axis, so any set of years can be overlaid and compared day by day. The series begins in 2000, so 2000 is a partial year.",
      "The presidential presets group years by the US political cycle. Mid-term years are the ones most often compared for metals because they have repeatedly included a Federal Reserve tightening phase: 2018 and 2022 both saw gold fall into a low in the second half while the dollar rose. Comparing the current year against those, and against the full set, shows whether {name} is following the usual mid-term shape or breaking from it.",
      "The shape matters more than the end value: a year that bled through the summer and turned in Q4 looks different from one that front-loaded its gains, even when both finish at the same number.",
    ],
    fx: [
      "Each line tracks one calendar year's cumulative change in the dollar index from the previous year's final close (its level going into 1 January), on a shared January-to-December axis. Because the index moves slowly, a year that ends ±5% is a decisive dollar year; most years end within a few percent of where they began.",
      "Use the presidential presets to compare the current year against past mid-term or election years. The dollar's path through a tightening year (2018, 2022) has tended to be a steady climb into the autumn, and what the current year does against those shapes is a quick read on whether financial conditions are still tightening.",
    ],
  },
  "price-drawdown-ath": {
    commodity: [
      "The line shows how far {name} sits below the highest close reached up to that point; zero is a new all-time high. Because the daily history starts in 2000, \"all-time\" here means since 2000: the January 1980 spike to about $50 is not in the series, so the 2011 high near $49 reads as a record.",
      "Metals bear markets are long. {name}'s drawdown from its 2011 high reached about 70% by late 2015, against about 45% for gold. Corrections inside bull markets have been deep too — {name} fell by more than half in 2008 before going on to its 2011 high — which is why depth alone does not separate a correction from a new bear. The purple line, off by default, measures each day's low against the highest intraday high so far, the high → low figure charting platforms quote.",
    ],
    fx: [
      "The line shows how far the dollar index sits below the highest close reached up to that point. DXY's all-time high is February 1985 (about 164), so almost the entire series reads as a drawdown from that peak: since the Plaza Accord the index has never come close to it.",
      "Read the shape rather than the level: the 1985–1992 and 2001–2008 declines were the two dollar bear markets, and every rally since has been measured against the 1985 peak. For a currency the drawdown says more about long policy regimes than about anything an investor could have held.",
    ],
  },
  volatility: {
    commodity: [
      "Each line is the standard deviation of daily log returns over a rolling window of 30, 60 or 180 trading days, in percent per day. Gold's 30-day reading has a median near 0.9% a day and silver's near 1.7%, with spikes far above that in panics and blow-offs.",
      "Volatility clusters: calm periods and violent periods each persist. Metals volatility has jumped at the turns — the 2008 deleveraging, the 2011 peak, the 2013 crash, the 2020 liquidity squeeze — and a long compression in all three lines has often come before the next large move in either direction.",
    ],
    fx: [
      "Each line is the standard deviation of the dollar index's daily log returns over a rolling 30, 60 or 180 trading days, in percent per day. A currency basket is the calmest series on this site: the 30-day reading's median is about 0.45% a day.",
      "Spikes mark the episodes when the dollar became the market's main story — the 1980s policy shifts, 2008, March 2020 and the 2022 hiking cycle. Rising dollar volatility alongside a rising dollar has usually meant tightening global financial conditions.",
    ],
  },
  "golden-death-crosses": {
    commodity: [
      "A golden cross is the 50-day SMA crossing above the 200-day SMA (both in trading days); a death cross is the reverse. Markers show each event on {name}'s price history with both averages plotted.",
      "Metals trends are long, so the crosses that held have marked major turns (gold's golden cross in early 2019 came near the start of its next bull run), but in sideways years the two averages braid together and produce whipsaws. Like every moving-average signal, a cross confirms a trend that is already months old.",
    ],
    fx: [
      "A golden cross is the 50-day SMA of the dollar index crossing above its 200-day SMA; a death cross is the reverse. Because the dollar trends slowly and for long stretches, the crosses are fewer and stickier than on a risk asset.",
      "A dollar golden cross has tended to come early in a strengthening phase that weighs on commodities and risk assets; a death cross, early in an easing phase. Expect whipsaws when the index moves sideways in a narrow range.",
    ],
  },
  "quarterly-returns": {
    commodity: [
      "Each cell is one quarter's return for {name}, measured from the prior quarter's final daily close. Green closed up, red closed down, intensity scaled to the size of the move.",
      "Metals have no reliable quarterly seasonality; what the grid shows instead is regime. Runs of green quarters mark bull phases, and the outliers — Q3 2011's blow-off, Q2 2013's crash, Q4 2008's deleveraging — are the quarters that defined their cycles. Silver's cells are usually about twice as intense as gold's for the same quarter.",
    ],
    fx: [
      "Each cell is one quarter's change in the dollar index, from the prior quarter's final close. A ±5% quarter is a large move for a currency basket.",
      "Strings of green quarters mark dollar bull phases (1981–84, 2014–15, 2021–22), which have tended to be hard environments for commodities and risk assets; strings of red, the easing phases that followed.",
    ],
  },
  "monthly-returns": {
    commodity: [
      "Each cell is one month's return for {name}, close to close from the prior month's last daily close. Green closed up, red closed down; colour intensity scales with the size of the move.",
      "Scanning the columns tests seasonal folklore; for the metals the effect is a percent or two on average against a trend that moves far more, so treat any month's edge as weak. Scanning the rows shows each year's character — 2008's violent autumn, 2013's steady red, and the long green runs of the bull phases.",
    ],
    fx: [
      "Each cell is one month's change in the dollar index, close to close. Most months move less than 2%; a ±4% month is unusual.",
      "There is little seasonality to find. The rows are the useful read: years of mostly green months are dollar-strength years, and those have usually been the years commodities and risk assets struggled.",
    ],
  },
  "weekly-streaks": {
    commodity: [
      "Each bar counts how many weekly candles in a row have closed the same colour: green bars climb while weeks keep closing above their open, red bars fall below zero while they keep closing below it, and a flat week resets the count. Futures weeks close on the last trading day of the week, normally Friday. The current, unfinished week is shown separately in the tiles above and is not counted in the streak tables.",
      "Metals streaks are short. Since 2000 gold has never closed more than seven red weeks in a row or more than nine green ones, and four of its five runs of six or more red weeks fell between late 2012 and late 2016, the years of its bear market. Silver's longest runs are ten weeks each way: red in mid-2015 and mid-2018, green in the summer of 2012. A red streak of six or more has more often meant a downtrend than a pullback inside a bull market.",
      "The lower panels measure how large single weeks get, on a scale sized for metals: 2-point buckets, with guide lines at −10% and −20%. Gold's worst weekly closes are near −10% (September 2011, March 2020 and twice in 2026); silver's reach −22% to −27% (May and September 2011, January 2026), and its typical weekly move is nearly twice gold's. The table lists the deepest weekly wicks with the week's close, because the gap between the low and the close separates a flush that was bought from a breakdown that kept going.",
    ],
    fx: [
      "Each bar counts how many weekly candles in a row have closed the same colour: green bars climb while weeks keep closing above their open, red bars fall below zero while they keep closing below it, and a flat week resets the count. Dollar index weeks close on Friday. The current, unfinished week is shown separately in the tiles above and is not counted in the streak tables.",
      "A currency basket can grind in one direction for months in small steps, so its streaks run longer than an asset's. The record is 20 red weeks in a row, from September 1974 to January 1975, which took 8% off the index; the longest green run is 12 weeks in the summer of 2014, the start of the 2014–15 dollar surge, followed by 11 weeks in the summer of 2023. Because each week is a fraction of a percent, the length of a streak says more about the trend's persistence than the size of the move does.",
      "The lower panels are scaled for a currency: 1-point buckets, with guide lines at −3% and −5%. The dollar index's worst weekly closes are around −6% (the week of the September 1985 Plaza Accord, and the February 1973 devaluation) and its best around +5% (the November 1978 dollar rescue package, and October 2008). A 2% week is already a large one.",
    ],
  },
  "sma-distance": {
    commodity: [
      "The lines show the weekly close divided by two long averages of weekly closes: the 50-week SMA, roughly the last year of prices, and the 200-week SMA, roughly the last four. 1.0 means price is sitting on the average and 0.7 is 30% below it, on a logarithmic scale; the tables and markers give the same distances in percent. The dashed line is the week's low against the 200W.",
      "At the peaks of their sharpest advances gold's weekly close has run 25–40% above its 50W SMA (May 2006, March 2008, August 2011, August 2020 and January 2026), and silver's 50–125% (May 2006, April 2011, August 2020 and January 2026). The 200W SMA has marked the long trend: both metals spent most of 2013–2016 below it, with gold closing as much as 24% under it in July 2015 and silver 44% under it in November 2014, the deepest readings in each series.",
      "The last table looks at reclaims: the first weekly close back above the 50W after at least eight weeks under it, how far price then ran above the average, and how long it held before the first close back below. Most metals reclaims have failed within a few weeks. The ones that held started the larger advances: gold's December 2018 reclaim stayed above the line for two years and preceded a 63% gain, and silver's of May 2020 and March 2024 ran 77% and 45%.",
    ],
    fx: [
      "The lines show the dollar index's weekly close divided by two long averages of weekly closes: the 50-week SMA, roughly the last year, and the 200-week SMA, roughly the last four. 1.0 means the index is on the average; the tables and markers give the distances in percent. A currency moves far less than an asset, so the scale stays close to 1.0.",
      "For the dollar a weekly close 10% above the 50W is already a strong-dollar phase, and the index has closed 15% or more above it only three times since 1971: August 1981, November 2008 and March 2015. The deepest reading against the 200W came at the end of the post-Plaza decline, when the index closed 30% under its four-year average in December 1987. Because DXY slips under its 200W in most years, the markers and the lows table only show breaks of 10% or more.",
      "The last table looks at reclaims: the first weekly close back above the 50W after at least eight weeks under it, how far the index then ran and how long it held. Reclaims that held have marked the start of the big dollar rallies: October 1980 (held 115 weeks, +44%), August 2008 (+18%) and July 2014 (65 weeks, +25%). Many others were lost within a few weeks as the index chopped around the line.",
    ],
  },
  "cycle-drawdown-stats": {
    commodity: [
      "Each row is one cycle, from an all-time-high close that preceded a drawdown of at least 35% to the lowest close before price got back above it, measured on daily closes since 2000 (futures until the trust's launch, spot after). The peaks and bottoms are the ones detected mechanically for the ROI After Cycle Bottom chart, so the dates can differ by a day or two from wick-based counts.",
      "Metals cycles are few and long. Gold has one completed cycle in this history: from its August 2011 close of about $1,889 it fell 44% to December 2015, 225 weeks later, and did not close above the old high again until July 2020. Silver has more because it swings harder: a 35% shakeout in 2006, a 58% fall in 2008, and the 2011–2020 bear, which took nearly nine years and 76% off the April 2011 close. Against roughly a year for a crypto bear market, the weeks column carries as much information as the depth.",
      "The cycle in progress, if there is one, is summarised above the table: days since its peak, the drawdown at the latest close and the deepest close so far. With one or a handful of completed cycles there is no average to lean on, so read the running cycle against each precedent on its own.",
    ],
  },
  "roi-after-first-rate-hike": {
    commodity: [
      "Each line is {name}'s return measured from the close on the day the Federal Reserve announced the first rate increase of a hiking cycle, on an axis of calendar days from that announcement. A first hike is a target increase whose previous change was a cut. The daily history here starts in 2000, so the earlier cycles are June 2004, December 2015 and March 2022, with September 2026 in progress.",
      "Higher rates raise the cost of holding a metal that pays no income, so the expectation is weakness after a first hike. Two of the three earlier cases went the other way: gold was up about 13% six months after the June 2004 hike and 19% after December 2015, which came a day before gold's bear-market low. Only 2022 fits the textbook, with gold down about 15% at its low 232 days in, as the dollar rose and real yields climbed. Silver followed the same three paths with larger swings, down 29% at its 2022 low.",
      "With three precedents the average is a thin sample, and a first hike is usually priced well before the statement. The useful read is which precedent the current cycle is tracking; switching the normalisation to day −30 includes the month of positioning before the announcement.",
    ],
    fx: [
      "Each line is the dollar index's change from the close on the day the Federal Reserve announced the first rate increase of a hiking cycle, on an axis of calendar days from that announcement. A first hike is a target increase whose previous change was a cut. The index runs back to 1971, so every first hike since the Fed began announcing its decisions in 1994 is here: 1994, 1997, 1999, 2004, 2015, 2022 and 2026.",
      "Higher US rates should lift the dollar, but markets price a hiking cycle before it starts, and the first hike has rarely been the turn. A year later the index was 9% lower after the February 1994 hike and roughly flat after June 2004; 1997, 1999 and 2015 saw gains of 4–5%. Only 2022, when the Fed hiked faster than the other major central banks, produced a large rally, peaking 16% higher in late September. The average of the earlier cycles stays within a couple of percent of zero.",
      "The spread between the lines is the useful read: what the dollar does after a first hike depends on whether the rest of the world is tightening too. Switching the normalisation to day −30 includes the month before the statement.",
    ],
  },
  "roi-after-september-midterm-hike": {
    commodity: [
      "This study stacks two calendars: the Fed raising rates in September, and the US midterm elections that follow in early November. Since 1994 there have been three such hikes — 26 September 2018, 21 September 2022 and 16 September 2026 — and each line is {name}'s return from the close on the statement day, by calendar days after it.",
      "For the metals both earlier cases marked the end of a decline rather than the start of one. After the 2018 hike gold never closed more than 1% below its statement-day close, and after 2022 no more than 3% below; a year on it was up 26% and 16%. Silver gained 24% and 21% over the same years. The thick line is the 2026 path with a marker for today's day count, the cream line the average of 2018 and 2022.",
      "With two prior cases the band is just the gap between them, so treat the average as a hypothesis to watch, not a forecast. The presidential-term study in this section asks the same seasonal question with a longer anchor.",
    ],
    fx: [
      "This study stacks two calendars: the Fed raising rates in September, and the US midterm elections that follow in early November. Since 1994 there have been three such hikes — 26 September 2018, 21 September 2022 and 16 September 2026 — and each line is the dollar index's change from the close on the statement day.",
      "The two completed cases point in opposite directions. After the September 2018 hike the dollar kept rising and was 5% higher a year later; the September 2022 hike came within a week of the index's highest close in twenty years, and it was 6% lower three months on and 10% lower at its low. The average of two opposite paths says little.",
      "The chart is useful for seeing which precedent the current path resembles. The thick line is the 2026 path with a marker for today's day count.",
    ],
  },
  "roi-after-first-rate-cut": {
    commodity: [
      "The mirror image of the first-hike study: each line is {name}'s return from the close on the day the Fed announced the first cut of an easing cycle, a decrease in the target whose previous change was an increase. The daily history covers four: January 2001, September 2007, July 2019 and September 2024.",
      "Cuts lower the cost of holding a metal and tend to weaken the dollar, and gold was higher a year after all four: by about 4% after 2001 and by 18%, 36% and 42% after the 2007, 2019 and 2024 cuts. The 2007 path is the one to study: gold was up 40% six months in, then gave much of it back in the 2008 deleveraging. Silver's paths are more extreme in both directions, up 61% six months after the 2007 cut and down 9% a year after it.",
      "Four events are not a distribution. The spread is the useful read: easing that came because a recession was arriving (2001, 2007) produced weaker or more volatile paths than easing that fine-tuned a growing economy (2019, 2024).",
    ],
    fx: [
      "The mirror image of the first-hike study: each line is the dollar index's change from the close on the day the Fed announced the first cut of an easing cycle, a decrease in the target whose previous change was an increase. Since 1994 that gives 1995, 1998, 2001, 2007, 2019 and 2024.",
      "A first cut has not reliably weakened the dollar. A year later the index was higher after the 1995, 1998 and 2001 cuts (+8%, +3% and +5%) and lower after 2007, 2019 and 2024 (−1%, −6% and −3%). In the late 1990s US growth was outpacing Europe and Japan; in 2007 the dollar was already deep in the bear market that bottomed in 2008. Relative growth and other central banks' moves mattered more than the cut itself.",
    ],
  },
  "presidential-term-roi": {
    commodity: [
      "Each line traces {name} over one presidential term, from the close on inauguration day (20 January) for 1,461 days, as a multiple of that close on a log scale. The thick line is the current term with today's day count; the cream line is the average of the earlier terms in the series, which starts in 2000.",
      "The paths follow the metals' own cycle, not the political one. Gold roughly doubled in both terms that fell inside its 2001–2011 bull market (Bush's second, +102%, and Obama's first, +97%) and lost 29% over Obama's second, which contained the 2013 crash and the 2015 low. Silver's terms range from close to a tripling (Obama's first, +186%) to a 47% loss (Obama's second).",
      "The 'Trump terms' filter puts 2017 and 2025 side by side; 'second terms' groups the re-elected presidents. Compare the timing of the lows rather than the size of the moves.",
    ],
    fx: [
      "Each line traces the dollar index over one presidential term, from the close on inauguration day (20 January) for 1,461 days, as a multiple of that close on a log scale. The index starts in 1971, so the comparison covers every term from Carter's. The thick line is the current term with today's day count; the cream line is the average of the earlier terms.",
      "The dollar's long swings line up with terms more neatly than most assets' do. It rose 69% over Reagan's first term, with high real rates and a strong economy, and fell 38% over his second, after the 1985 Plaza Accord set out to weaken it. Bush's first term from 2001 ended 24% lower; Obama's second ended 26% higher, carried by the 2014–15 surge.",
      "The 'Trump terms' filter puts 2017 and 2025 side by side: the index fell about 10% in the first year of each. Thirteen terms is a small sample, and the 1980s swings weigh heavily on the average.",
    ],
  },
};
