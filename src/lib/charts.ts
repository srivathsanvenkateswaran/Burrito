import type { AssetClass } from "./chartText";

export interface ChartDef {
  slug: string;
  /** May contain `{name}` / `{symbol}` tokens on asset-scoped charts; resolve with `chartText()`. */
  title: string;
  category: string;
  description: string;
  /** Longer educational text rendered below the chart, one string per paragraph. */
  explanation: string[];
  /**
   * `asset`: rendered per asset under /assets/[asset]/[slug] (and for BTC under /charts/[slug]).
   * `btc`: Bitcoin-only data (on-chain, mining, derivatives, ...), only under /charts/[slug].
   * `global`: market-wide or macro, not tied to one asset.
   */
  scope: "asset" | "btc" | "global";
  /** Asset-scoped only: restrict to these classes. Absent means crypto, equity and index. */
  classes?: AssetClass[];
  /** Asset-scoped only: replaces `explanation` wholesale for the given class. */
  explanationByClass?: Partial<Record<AssetClass, string[]>>;
}

/** Stocks and indices share the 252-trading-day calendar, so most of their variants are identical. */
function forEquities(paras: string[]): Partial<Record<AssetClass, string[]>> {
  return { equity: paras, index: paras };
}

/** Shared paragraph for the event overlays that carry the average / normalise / stats controls. */
const OVERLAY_CONTROLS =
  "The controls under the legend draw the average of the finished cycles as a thick line with a dashed ±1σ band. The average is the plain arithmetic mean of the multiples on each day and the band is the population standard deviation (dividing by the number of cycles), the same convention the YTD averages use; on a log axis an outsized early cycle pulls an arithmetic mean up more than it looks, so read the band alongside it. The cycle still in progress is left out of the average and marked with its current day count, so it can be read directly against it; hiding a line with its pill also drops it from the average, which is how to extend the average past the end of a short cycle. \"Normalise at day\" re-bases every line to 1× on a chosen day, lining the paths up after the first leg instead of at the event itself, and the window inputs clip the chart and the stats table to a range of days. The table gives each line's low and the day it printed, its deepest peak-to-trough fall, its high and its latest value, all measured from the normalisation day.";

/** Shared paragraph for the return charts that carry the cycle-year filter. */
const PHASE_FILTER =
  "The cycle-year pills keep only election, post-election, midterm or pre-election years. Bitcoin's halvings fall in US election years, so for crypto these are also the halving, post-halving, bear and pre-halving years. The average leaves out the current, unfinished year, so a question like \"how has Q4 of a midterm year gone, and how is this one going?\" can be read straight off the chart. A series that starts after the first week of January has a partial first year (Bitcoin's 2010, a stock's listing year). That year is left out of the phase filters and the averages unless its checkbox is ticked.";

export const CHARTS: ChartDef[] = [
  {
    slug: "price",
    title: "Price + Moving Averages",
    category: "Price",
    scope: "asset",
    description:
      "{symbol} as a line or candles on daily, weekly or monthly bars, with toggleable overlays: log regression bands, Bull Market Support Band (20W SMA / 21W EMA), 50W and 200W SMAs, 100D and 200D SMAs, and your own horizontal levels.",
    explanation: [
      "{name}'s long-term history only makes sense on a logarithmic scale: each gridline step is a multiplication (10×), not an addition. On a linear scale the early years flatten into a line at zero; on a log scale a move from $1 to $100 is given the same visual weight as $1,000 to $100,000, which is how returns actually compound.",
      "The log regression line is a best-fit curve through the entire price history in log-log space (log of price against log of time since Bitcoin's genesis block, or since a coin's first day of price history). It is a slow-moving estimate of fair value; the shaded band around it is one standard deviation of how far price has historically strayed. Price spends years above and below this line — the point is not that price follows it, but that price has always eventually reverted toward it.",
      "The Bull Market Support Band (20-week SMA and 21-week EMA) is the zone that has repeatedly acted as support during bull markets and resistance during bear markets. Like the 50W and 200W lines it is computed from weekly closes (Sunday's close, the end of a Monday–Sunday UTC week), with the current day standing in for the close of the week in progress. Weekly closes above a rising band have historically indicated bull conditions. The 50W and 200W SMAs are the longer-term regime lines: the 200W SMA in particular has marked every major cycle bottom to date.",
      "The D/W/M switch redraws the chart as daily, weekly or monthly bars. Weeks run Monday to Sunday UTC, so a weekly candle closes at the Sunday close, and every overlay is sampled at each bar's close. Candles show the period's open, high, low and close; where the history is close-only (Bitcoin before August 2017), a candle's body runs from the previous close and it has no wicks. The 100D and 200D SMAs are the shorter trend lines traders watch for a first test after a sell-off. The level tool pins horizontal lines at prices you pick; they are saved in this browser only.",
    ],
    explanationByClass: forEquities([
      "{name}'s long-term history only makes sense on a logarithmic scale: each gridline step is a multiplication (10×), not an addition. On a linear scale the early decades flatten into a line near zero; on a log scale a move from $1 to $10 is given the same visual weight as $100 to $1,000, which is how returns actually compound. Prices are split-adjusted, so the early history is in today's share terms.",
      "The log regression line is a best-fit curve through the entire price history in log-log space (log of price against log of time since {name}'s listing). It is a slow-moving estimate of fair value; the shaded band around it is one standard deviation of how far price has historically strayed. The fit is least stable in the first few years after a listing, when the time axis is short, and most informative on names with decades of history.",
      "The Bull Market Support Band (20-week SMA and 21-week EMA) is the zone that has tended to act as support in uptrends and resistance in downtrends. All four weekly averages are computed from weekly closes (the last trading day of each week, normally Friday), not from a count of trading days: holidays make 1,000 sessions closer to 207 weeks than 200. On a day inside a week the average uses that day's close as the provisional close of the week in progress, the value a weekly chart shows on its live bar. The 200W line is roughly a four-year average; stocks and indices have spent long stretches below it only in severe bear markets, which is what makes it a regime line rather than a trading level.",
      "The D/W/M switch redraws the chart as daily, weekly or monthly bars; a weekly bar closes on the week's last trading day, normally Friday, and every overlay is sampled at each bar's close. The 100D and 200D SMAs are computed over trading days, the convention charting platforms use. The level tool pins horizontal lines at prices you pick; they are saved in this browser only.",
    ]),
  },
  {
    slug: "volume",
    title: "Volume",
    category: "Price",
    scope: "asset",
    classes: ["crypto", "equity"],
    description: "Daily traded volume of {symbol} with a 30-period average, under price.",
    explanation: [
      "Each bar is one day's traded volume of {symbol} — how many units changed hands — with a 30-period simple moving average drawn through it and price above for context. Volume is the one market series not derived from price: it measures how much conviction was behind a move, not just its direction.",
      "The classic reads: rallies on expanding volume are being bought, rallies on shrinking volume are drifting; the largest bars of a decline tend to print at its end, when everyone who was going to sell has sold; and a breakout to new highs on thin volume is the one most likely to fail. Volume also tends to surge on the way down and build more slowly on the way up, which is why capitulation looks like a spike and accumulation looks like a plateau.",
      "Crypto volume here comes from the venue the price series is built on, not from every exchange, and it is quoted in {symbol}'s own units, so a bar's height cannot be compared across assets — read the shape against its own 30-day average. Weekends trade, but thinly, which gives the average a mild weekly ripple.",
    ],
    explanationByClass: {
      equity: [
        "Each bar is one day's traded volume of {symbol} — how many shares changed hands across US exchanges — with a 30-period simple moving average drawn through it and price above for context. Volume is the one market series not derived from price: it measures how much conviction was behind a move, not just its direction.",
        "The classic reads: rallies on expanding volume are being bought, rallies on shrinking volume are drifting; the largest bars of a decline tend to print at its end, when everyone who was going to sell has sold; and a breakout to new highs on thin volume is the one most likely to fail. Volume also tends to surge on the way down and build more slowly on the way up, which is why capitulation looks like a spike and accumulation looks like a plateau.",
        "Share counts are split-adjusted, so a bar from 2005 is comparable to one from today. Options-expiration Fridays, index rebalances and earnings days print outsized bars that say little about the trend; the 30-period average (30 trading days, about six weeks) smooths them out. Indices have no volume of their own, which is why this chart is not offered for them.",
      ],
    },
  },
  {
    slug: "vs-benchmark",
    title: "{symbol} vs Benchmark",
    category: "Price",
    scope: "asset",
    description:
      "{symbol} divided by its benchmark — a ratio that rises when {symbol} outperforms — with a 90-period relative-strength line.",
    explanation: [
      "The ratio line is {symbol}'s price divided by its benchmark's price, rebased so the start of the series reads 1.0. It only moves when the two diverge: a flat ratio through a crash means {symbol} fell exactly as much as its benchmark; a rising ratio means it is winning, whichever way the market is going. Relative strength is the basis of every rotation strategy because it removes the market's own beta, which nobody controls.",
      "Benchmarks follow the asset's class: coins are measured against Bitcoin, and Bitcoin itself against the S&P 500 — the question for BTC being whether it beats plain equity exposure, the question for every other coin being whether it beats just holding BTC. The 90-period relative-strength line is the ratio's change over the trailing 90 days, in percent: positive means {symbol} has beaten its benchmark over roughly the last quarter. The ratio is drawn on {symbol}'s own calendar, with the benchmark's latest close carried over the days its market is shut, so Bitcoin's weekend closes divide by Friday's S&P 500 close and a calendar-year change runs from 31 December to 31 December.",
      "Two reads matter more than the rest. A ratio making new highs while the absolute price is still below its own high is early leadership: the asset is being accumulated before the market turns. Price at new highs on a falling ratio is late-cycle beta: the whole market is rising and the asset is along for the ride. For coins, a ratio to Bitcoin that bleeds for years is the base rate, which is why holding above 1.0 here for any length of time is the strongest single filter for next-cycle leadership.",
    ],
    explanationByClass: {
      equity: [
        "The ratio line is {symbol}'s price divided by its benchmark's level, rebased so the start of the series reads 1.0. It only moves when the two diverge: a flat ratio through a crash means {symbol} fell exactly as much as its benchmark; a rising ratio means it is winning, whichever way the market is going. Relative strength is the basis of every rotation strategy because it removes the market's own beta, which nobody controls.",
        "Stocks are measured against the S&P 500, the broadest large-cap benchmark and the one most funds are judged by. The 90-period relative-strength line is the ratio's change over the trailing 90 trading days (about four months), in percent: positive means {symbol} has beaten the index over roughly the last quarter.",
        "Two reads matter more than the rest. A ratio making new highs while the absolute price is still below its own high is early leadership: the stock is being accumulated before the market turns. Price at new highs on a falling ratio is late-cycle beta: the whole market is rising and the stock is along for the ride. Most stocks underperform the index over long windows — a handful of large winners carry the average — so a ratio that has risen for years is rarer than the price chart makes it look.",
      ],
      index: [
        "The ratio line is {symbol} divided by its benchmark index, rebased so the start of the series reads 1.0. It only moves when the two diverge: a flat ratio through a crash means {symbol} fell exactly as much as its benchmark; a rising ratio means it is winning, whichever way the market is going.",
        "The Nasdaq-100 and Nasdaq Composite are measured against the S&P 500, and the S&P 500 against the Nasdaq-100, so the ratio always reads as large-cap technology against the broad market. The 90-period relative-strength line is the ratio's change over the trailing 90 trading days (about four months), in percent.",
        "The ratio is a cleaner growth-versus-everything-else gauge than either index alone. It rose through the late 1990s, collapsed from 2000 to 2002, and has climbed almost without interruption since 2009 as the largest technology companies became the largest companies; the 2022 reversal, when rates rose and long-duration growth stocks were hit hardest, is the exception that shows what a regime change looks like on this line.",
      ],
    },
  },
  {
    slug: "weekly-streaks",
    title: "Weekly Candle Streaks",
    category: "Price",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "Consecutive red and green weekly candles for {symbol}, the longest streaks on record, and the size of 1-week and 2-week moves.",
    explanation: [
      "Each bar counts how many weekly candles in a row have closed the same colour: green bars climb while weeks keep closing above their open, red bars fall below zero while they keep closing below it, and a flat week resets the count. Weeks run Monday to Sunday UTC, the same boundaries most crypto charting platforms use, so a week is only counted once its Sunday close is in. The current, unfinished week is shown separately in the tiles above and is not counted in the streak tables.",
      "Long red streaks are rare in bull markets. For Bitcoin, runs of six or more red weeks have come almost only in bear markets (2011, 2014–15, 2022, 2026), with mid-2016's six-week pullback the exception, so a streak that long has usually meant the trend itself had turned. The reverse holds for green streaks: eight or more consecutive green weeks show up in the steepest phases of a bull market and rarely anywhere else.",
      "The lower panels measure how large single weeks get. The bars are close-to-close weekly changes, the line is the two-week change, and the arrows mark the deepest weekly wicks: capitulation candles, where the week's low sat 30–50% under its open before buyers absorbed the selling. The table lists them with the week's close, because the gap between the wick and the close is what separates a flush that was bought from a breakdown that kept going.",
    ],
    explanationByClass: {
      index: [
        "Each bar counts how many weekly candles in a row have closed the same colour: green bars climb while weeks keep closing above their open, red bars fall below zero while they keep closing below it, and a flat week resets the count. Index weeks close on the last trading day of the week, normally Friday. The current, unfinished week is shown separately in the tiles above and is not counted in the streak tables.",
        "Long red streaks are rare for a broad index: a run of six or more red weeks has mostly come in recessions and rate shocks (1980, 1990, 2000–2002, 2008, 2022). The longest green streaks tend to follow a correction, as the nine-week run out of the October 2023 low did, when short covering and reallocation keep buying steady for months. Because an index spreads its risk across hundreds of names, a streak here says more about the macro backdrop than any single stock's streak would.",
        "The lower panels measure how large single weeks get. The bars are close-to-close weekly changes, the line is the two-week change, and the arrows mark the deepest weekly wicks. For the S&P 500 a 10% week is crisis-sized (October 1987, October 2008 and March 2020 are the reference points), so an index's distribution is much narrower than a cryptocurrency's and its tails are where the regime changes sit.",
      ],
    },
  },
  {
    slug: "risk",
    title: "Risk Metric",
    category: "Risk",
    scope: "asset",
    description:
      "0–1 price risk: how far price sits above its 350-day average, scaled by the asset's own history.",
    explanation: [
      "The risk metric compresses \"how stretched is price right now?\" into a number between 0 and 1. It divides price by its 350-day simple moving average, subtracts the lowest ratio {name} has ever printed, and scales the result by the largest value of the same quantity, so 0 is the cheapest reading in the history and 1 the most extended. For Bitcoin the extension is also multiplied by the market's age in days raised to 0.83, so a later cycle's top is judged against a smaller multiple than an earlier one, and the result is raised to the power 0.52, which lifts the middle of the range. Other coins use the same form with no age weight.",
      "How to use it: low readings (green, below 0.2) have coincided with bear-market bottoms and accumulation zones; high readings (red, above 0.8) with euphoric tops where risk-reward favors taking profit. For Bitcoin the model reads 0.98 at the April 2013 top, 1.00 on 2017-12-16, 0.11 at the December 2018 low, 0.19 at the November 2022 low and 0.00 at the January 2015 low. It is a slow valuation signal, not a trade timer.",
      "Provenance: the Bitcoin formula was recovered from the risk ladder and chart Benjamin Cowen publishes at IntoTheCryptoverse (ITC). It reproduces his 2024-07-23 ladder within 3% and four dated readings within 0.03. The constants for the other coins were fitted to seven dashboard values and miss by 0.09 on average (TRX by 0.22). All constants were fitted with hindsight, and the low and high are full-history extremes, so every reading moves when a new extreme arrives.",
    ],
    explanationByClass: forEquities([
      "The risk metric compresses \"how stretched is price right now?\" into a number between 0 and 1. It divides price by its 350-day simple moving average, subtracts the lowest ratio {name} has ever printed, and scales the result by the largest value of the same quantity, so 0 is the cheapest reading in the history and 1 the most extended. For stocks and indices the extension is multiplied by the number of trading days in the history raised to 0.1, and the result is raised to the power 1.25, which pulls the middle of the range down.",
      "How to use it: low readings (green, below 0.2) mark the times {symbol} traded close to the least extended point of its own history, such as the 2009 low for the S&P 500 (0.12); high readings (red, above 0.8) mark the most stretched (0.86 in April 2021 for the S&P 500). Stocks and indices have no four-year cycle, and a company in a multi-year re-rating can hold above 0.9 for a long time while the business grows into its price, so read a high value as \"expensive against its own past\", not as a top call. It is a slow valuation signal, not a trade timer.",
      "Provenance: the form was fitted to the S&P 500 chart and dashboard value ITC publishes (0.622 on 2026-11-30; this model reads 0.62) and has not been tested on single stocks, whose history, and so whose low and high, is far shorter. The constants were fitted with hindsight, the low and high are full-history extremes, and the first 30 trading days carry no reading.",
    ]),
  },
  {
    slug: "asymmetric-quantile-regression-fan",
    title: "Quantile Regression Fan",
    category: "Risk",
    scope: "asset",
    description:
      "Fan chart from asymmetric quadratic quantile regression: the range of price around its own long-run trend.",
    explanation: [
      "Each curve is a separate quadratic quantile regression of log price against log time: the 0.50 curve is the median trend (fair value), while the 0.01 and 0.99 curves bound the historically cheapest and most euphoric extremes. Unlike a least-squares fit, quantile regression is robust to bubbles — the median curve ignores outliers instead of being dragged by them — and fitting each quantile separately lets the fan be asymmetric, wider above than below, like {name}'s actual return distribution.",
      "Every band is fit on the full history and rearranged so curves can't cross. Price touching the lower curves has marked every major bottom; riding the upper curves, every mania phase. Price's interpolated position between the curves is published as `fanPosition` in the daily data. It is not the risk metric, which is measured against a moving average instead.",
      "For Bitcoin the chart also draws the all-data logarithmic regression, a plain least-squares fit of ln(price) on ln(days since the 2009-01-03 genesis block) over every daily close, refit on each run. It is the line ITC labels \"(Legacy) Fair Value Logarithmic Regression\"; the fan itself mirrors ITC's \"rearranged asymmetric quadratic quantile regression\", independently implemented, so the exact curves differ.",
    ],
    explanationByClass: forEquities([
      "Each curve is a separate quadratic quantile regression of log price against log time since {name}'s listing: the 0.50 curve is the median trend (fair value), while the 0.01 and 0.99 curves bound the historically cheapest and most stretched extremes. Unlike a least-squares fit, quantile regression is robust to outliers — the median curve ignores a blow-off instead of being dragged by it — and fitting each quantile separately lets the fan be asymmetric, wider above than below, like {name}'s actual return distribution.",
      "Every band is fit on the full history and rearranged so curves can't cross. Price touching the lower curves has marked {symbol}'s deepest drawdown lows; riding the upper curves, its strongest multi-year runs. The curves bend hardest in the first years after a listing, when the time axis is shortest and the fit least stable, so a young stock's fan should be read loosely. Price's interpolated position between the curves is published as `fanPosition` in the daily data; it is not the risk metric, which is measured against a moving average.",
      "This mirrors the methodology ITC uses for crypto (they describe theirs as a \"rearranged asymmetric quadratic quantile regression\") — ours is an independent implementation applied to a stock or index, so the curves are a description of {symbol}'s own history rather than a model with any track record on equities.",
    ]),
  },
  {
    slug: "risk-colorcoded",
    title: "Price Color Coded By Risk",
    category: "Risk",
    scope: "asset",
    description: "The full price history, colored by the risk metric at each point in time.",
    explanation: [
      "Same data as the Risk Metric chart, painted directly onto price: green stretches are low-risk accumulation zones, red stretches are euphoric extension. The mapping makes the strategy visceral — the green you'd want to have bought is always at the bottom of crashes, which is exactly when buying feels worst.",
      "This is also the fastest way to sanity-check the risk model itself: red lining up with the crypto market's 2013/2017/2021 tops and green with the 2015/2018/2022 bottoms is the calibration the moving-average model was fitted to.",
    ],
    explanationByClass: forEquities([
      "Same data as the Risk Metric chart, painted directly onto price: green stretches are low-risk zones, red stretches are extension far above the 350-day average. The mapping makes the strategy visceral — the green you'd want to have bought is always at the bottom of drawdowns, which is exactly when buying feels worst.",
      "This is also the fastest way to sanity-check the model on {name}: red should line up with the peaks before its biggest drawdowns and green with the troughs beneath them. Where it doesn't — a long green stretch that never resolved into a rally, or red that kept climbing for years — the asset's trend changed, and the model, which only knows its own history, did not see it coming.",
    ]),
  },
  {
    slug: "risk-time",
    title: "Time In Risk Bands",
    category: "Risk",
    scope: "asset",
    description: "How many of {name}'s trading days fall into each 0.1-wide risk bucket.",
    explanation: [
      "Each bar counts the days spent in one 0.1-wide risk band across the full history. The shape tells you what \"normal\" looks like: the middle bands hold most of {name}'s days, and the top and bottom bands are rare because each rests on a single historical extreme.",
      "Practical use: it calibrates patience. If the sub-0.1 band holds only a small fraction of all days, then deep-value windows are short — when the metric gets there, hesitation has historically been expensive. The same logic applies in reverse for the 0.9+ band.",
    ],
  },
  {
    slug: "risk-levels",
    title: "Current Risk Levels",
    category: "Risk",
    scope: "asset",
    description: "Risk 0 to 1.0 projected onto the price scale, with today's reading.",
    explanation: [
      "The horizontal lines answer \"what price would move risk to 0.3? To 0.8?\" — each line is the price that gives a risk level from 0 to 1.0 in steps of 0.1, holding today's 350-day average and the historical low and high fixed. The last line marks today's close and its risk reading, drawn over the recent price action.",
      "This turns the risk metric into a planning tool: instead of watching the score, you can set alerts or ladder orders at the prices where your strategy says to act. The levels drift with the moving average and jump when a new historical extreme resets the low or high, so re-read them before acting on an old ladder.",
    ],
  },
  {
    slug: "short-term-bubble-risk",
    title: "Short Term Bubble Risk",
    category: "Risk",
    scope: "asset",
    description: "Price divided by its 20-week SMA: how far it has run above or fallen below the bull-market baseline.",
    explanation: [
      "The headline line is the closing price divided by the 20-week simple moving average, the same baseline as the Bull Market Support Band. 1.0 means price sits on the average; 1.33 means it is 33% above it; 0.8 means 20% below. Where the main risk metric measures extension from a multi-year fair value, this measures extension from a few months of trend, so it captures short-term froth rather than cycle-scale valuation. The 20-week SMA here is the mean of the last 140 daily closes, which tracks an average of weekly closes to within about 1%.",
      "Bitcoin's short-term peaks have shrunk each cycle: the ratio passed 6 in April 2013, reached about 3.1 at the December 2017 top and 2.5 in January 2021, and the local tops since (October 2021, March and November 2024) came in at 1.5–1.6; the 2025 high only reached about 1.25. The reference lines at 1.4 and 2.0 mark the extended and bubble zones. Readings well below 1 come with capitulation and have historically marked the deeper parts of bear markets.",
      "The lower panel ranks the same extension (in logs) within a trailing four-year window and scales it to 0–1, which makes different assets comparable: a stock that rarely strays 20% from its average and a coin that routinely strays 60% both read near 1 at their own extremes.",
    ],
    explanationByClass: forEquities([
      "The headline line is the closing price divided by the 20-week simple moving average of weekly closes, the same baseline as the Bull Market Support Band. 1.0 means price sits on the average; 1.2 means it is 20% above it. It captures short-term froth rather than long-run valuation, which is what the main risk metric measures.",
      "Stocks and indices stray far less from their 20-week average than crypto does, so the reference lines at 1.4 and 2.0 are rarely reached outside a squeeze or a mania; for an index, 1.15–1.2 is already stretched. Gaps after earnings, index inclusions and short squeezes produce the spikes.",
      "The lower panel ranks the same extension (in logs) within a trailing four-year window of 1,008 trading days and scales it to 0–1, so {symbol}'s reading can be compared with other assets: near 1 means as stretched as it has been in four years.",
    ]),
  },
  {
    slug: "roi-after-halving",
    title: "ROI After Halving",
    category: "Cycles",
    scope: "asset",
    classes: ["crypto"],
    description: "Price multiples following each of Bitcoin's four halvings, overlaid day by day.",
    explanation: [
      "Each line starts at 1× on a halving day (2012, 2016, 2020, 2024) and tracks the multiple of that day's price forward, on a shared days-since axis with a logarithmic y-axis — without the log scale, 2012's 90× would flatten every later cycle into invisibility. This is the chart behind the entire halving-cycle thesis: historically, the 12–18 months after each halving contained the bulk of the cycle's gains.",
      "Note the shrinking amplitude — each successive halving cycle has delivered a smaller multiple, consistent with diminishing returns as market cap grows. Comparing the current halving line against its predecessors at the same day-count is the cleanest \"where are we in the cycle\" view this framework offers.",
      OVERLAY_CONTROLS,
    ],
  },
  {
    slug: "roi-after-cycle-bottom",
    title: "ROI After Cycle Bottom",
    category: "Cycles",
    scope: "asset",
    description: "Recovery paths from each bear-market low, overlaid on a shared timeline.",
    explanation: [
      "Each line starts at 1× on a bear-market bottom — for Bitcoin, 2011, 2015, 2018 and 2022; for other coins, every low that followed a drawdown of at least 60% — and shows the recovery multiple from that low on a days-since axis (log scale, since early cycles reached 100×+). Bottoms are only knowable in hindsight, so the anchor dates are fixed historical lows, not predictions.",
      "The recoveries rhyme: roughly two years of choppy appreciation, then a steep leg. Overlaying the current cycle on the old ones shows whether the market is running hot or cold against its own precedent — and the shrinking peak multiples echo the same diminishing-returns story as the halving chart.",
      OVERLAY_CONTROLS,
    ],
    explanationByClass: {
      equity: [
        "Each line starts at 1× on a bear-market bottom and shows the recovery multiple from that low on a days-since axis (log scale). Bottoms are detected mechanically: a peak is any all-time-high close that was followed by a drawdown of at least 35%, and the bottom is the lowest close between that peak and the recovery to a new high. Bottoms are only knowable in hindsight, so the most recent 90 days are never counted as one.",
        "Stock recoveries rhyme less than crypto cycles do: some lows were followed by a V-shaped recovery within a year (March 2020), others by years of sideways repair (2000–2003 for most technology names). Overlaying the current path on the old ones shows whether {name} is running hot or cold against its own precedent, and how many calendar days each past recovery needed to reach a given multiple.",
        OVERLAY_CONTROLS,
      ],
      index: [
        "Each line starts at 1× on a bear-market bottom and shows the recovery multiple from that low on a days-since axis. Bottoms are detected mechanically: a peak is any all-time-high close that was followed by a drawdown of at least 19%, and the bottom is the lowest close between that peak and the recovery to a new high. Bottoms are only knowable in hindsight, so the most recent 90 days are never counted as one.",
        "Index recoveries range from months (2020, when the low was in and out within weeks) to years: the S&P 500's 2000 and 2007 tops were not reclaimed until 2007 and 2013. Overlaying the current path on the old ones shows whether {name} is running hot or cold against its own precedent, and how many calendar days each past recovery needed to reach a given multiple.",
        OVERLAY_CONTROLS,
      ],
    },
  },
  {
    slug: "roi-after-cycle-peak",
    title: "ROI After Cycle Peak",
    category: "Cycles",
    scope: "asset",
    description: "Drawdown-and-recovery paths from each cycle top, overlaid day by day.",
    explanation: [
      "The mirror image of ROI After Cycle Bottom: each line starts at 1× on a cycle top — for Bitcoin, 2011, 2013, 2017, 2021 and 2025; for other coins, each all-time high that preceded a 60%+ drawdown — and tracks the drawdown-and-recovery multiple from that day, on a log axis so the deep-drawdown region stays readable next to the eventual recoveries. It answers the question every top-buyer asks: how long until break-even?",
      "History's answer has been two to three years underwater, with the depth of the trough shrinking each cycle. It's also the best illustration of why the risk metric emphasizes selling into strength — the cost of buying the top is measured in years, not percent. For Bitcoin the 2011 line starts hidden: its 93% fall took five months and the next peak came only 909 days later, so it would cut the average short and dominate it. The default average is therefore the 2013, 2017 and 2021 cycles; clicking the 2011 pill adds it back.",
      OVERLAY_CONTROLS,
    ],
    explanationByClass: {
      equity: [
        "The mirror image of ROI After Cycle Bottom: each line starts at 1× on a cycle top — every all-time-high close that was followed by a drawdown of at least 35% — and tracks the drawdown-and-recovery multiple from that day, on a log axis so the deep-drawdown region stays readable next to the eventual recoveries. It answers the question every top-buyer asks: how long until break-even?",
        "For a single stock the answer has ranged from months to never; technology names bought at the 2000 top needed a decade or more, and some never recovered. It's the best illustration of why the risk metric emphasizes selling into strength — the cost of buying the top is measured in years, not percent.",
        OVERLAY_CONTROLS,
      ],
      index: [
        "The mirror image of ROI After Cycle Bottom: each line starts at 1× on a cycle top — every all-time-high close that was followed by a drawdown of at least 19% — and tracks the drawdown-and-recovery multiple from that day, on a log axis so the deep-drawdown region stays readable next to the eventual recoveries. It answers the question every top-buyer asks: how long until break-even?",
        "For an index the answer has ranged from months (2020) to well over a decade: the Nasdaq Composite's March 2000 close was not reclaimed until 2015, and the S&P 500's 2000 top took until 2007, then again until 2013. It's the best illustration of why the risk metric emphasizes selling into strength — the cost of buying the top is measured in years, not percent.",
        OVERLAY_CONTROLS,
      ],
    },
  },
  {
    slug: "cycle-drawdown-stats",
    title: "Cycle Drawdown Stats",
    category: "Cycles",
    scope: "asset",
    description:
      "Every {symbol} cycle in one table: peak and trough closes and dates, maximum drawdown, weeks from peak to trough, change vs the prior cycle, and the cycle in progress.",
    explanation: [
      "Each row is one cycle, from an all-time-high close that preceded a deep drawdown to the lowest close before price got back above it. Bitcoin's peaks and troughs are the canonical cycle dates (2011, 2013, 2017, 2021 and 2025 tops); other assets use the mechanically detected peaks and bottoms behind the ROI After Cycle Peak and Bottom charts. Peaks and troughs are the highest and lowest daily closes (2013-12-04 and 2021-11-08 for the last two completed tops, not the intraday highs of 2013-11-30 and 2021-11-10), and a canonical date that sits a few days off the top close is moved to it. The toggle above the table switches to intraday measurement, highest daily high to lowest daily low, which runs a point or so deeper (Bitcoin's 2018 bear is −84% high to low against −83% on closes, the 2022 bear −78% against −77%) and can move the dates by a day or two; the bar chart below shows both.",
      "The two columns that matter most are depth and duration. Bitcoin's bear markets have become shallower each cycle (about −93%, −85%, −83% and −77% on closes) while the peak-to-trough time has stayed close to a year (58, 52 and 54 weeks for the last three). The \"vs prior\" columns make that step change explicit: positive points mean the drawdown was shallower than the one before it, and the weeks column shows whether the bear ran longer or shorter.",
      "The cycle in progress is summarised above the table: days and weeks since its peak, the drawdown at the latest close, and the deepest close so far with the day it printed. Read it against the completed rows to see whether the current bear is already as long and as deep as its predecessors were at their lows, keeping in mind that the trough of a running cycle is only the low so far.",
    ],
    explanationByClass: forEquities([
      "Each row is one cycle, from an all-time-high close that was followed by a deep drawdown (at least 35% for a stock, 19% for an index) to the lowest close before price got back above it. Peaks and bottoms are detected mechanically from daily closes, the same ones behind the ROI After Cycle Peak and Bottom charts, so the drawdowns are close-to-close and the most recent 90 days are never confirmed as a bottom. Where the history has daily highs and lows, the toggle above the table re-measures the same cycles from the highest high to the lowest low, and the bar chart shows both.",
      "Depth and duration are the two columns to compare. Index bear markets cluster around one of two shapes: fast crashes measured in weeks (1987, 2020) and grinding bears that took more than a year to find a low (2000–2002, 2007–2009). The \"vs prior\" columns show the step change from one cycle to the next, and the last column shows how many days each top took to be reclaimed.",
      "If {symbol} is below a cycle peak right now, the summary above the table gives the days since that peak, the drawdown at the latest close and the deepest close so far. Against the completed rows, that answers whether the current decline is already long and deep by {name}'s own standards or still short of them.",
    ]),
  },
  {
    slug: "cycle-analogues",
    title: "Cycle Analogues",
    category: "Cycles",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol}'s path around any set of anchor dates (fake-outs, cycle peaks and bottoms, midterm elections, or your own) on one days axis, with a selectable normalisation day.",
    explanation: [
      "An analogue overlay lines past episodes up on a shared clock and asks whether the present is rhyming with one of them. Each line is {name}'s price as a multiple of its close on the anchor day, drawn from a chosen number of days before the anchor to a number of days after it. The presets load the cycle peaks and bottoms, US midterm election days and, for Bitcoin, the fake-out tops of July 2015, February 2020, March 2022 and September 2026: rallies above a prior high that failed within weeks and unwound below the 200-week SMA. Any date can be added as an anchor, and a preset is only a starting list.",
      "\"Normalise at day\" re-bases every line to 1× on another day, such as the day a prior high was lost rather than the top itself, which is often the fairer alignment. The episode still running (its window reaches past the latest close) is drawn thicker and left out of the average of the finished episodes, which comes with a ±1σ band. The stats table lists each line's low and the day it printed, its deepest peak-to-trough fall and its latest value, measured from the normalisation day.",
      "Analogues are a way to frame scenarios, not a forecast. With three or four precedents the average is a thin sample, and the episodes were picked after the fact for looking alike. The useful readings are the range: how deep and how long the precedents ran before turning, and whether the current line has already moved outside every one of them.",
    ],
  },
  {
    slug: "roi-after-latest-cycle-peak",
    title: "ROI After Latest Cycle Peak",
    category: "Cycles",
    scope: "asset",
    description: "{name}'s multiple since its latest cycle peak, day by day.",
    explanation: [
      "Every line starts at 1× on 2025-10-06 — the latest cycle's ATH close — and tracks each asset's path through the current drawdown. Toggle assets to compare who is weathering it and who is collapsing.",
      "Drawdown dispersion is a leadership signal: assets falling least from a shared peak tend to lead the next advance, while the deepest fallers historically either die or produce the most violent (and least reliable) bounces.",
    ],
    explanationByClass: forEquities([
      "The line starts at 1× on {symbol}'s most recent all-time-high close and tracks its path since, on a calendar-day axis. If {symbol} is at a new high the line is only a point long; the longer and deeper it runs, the further the current drawdown has gone.",
      "How a stock or index behaves after its own peak is a leadership signal: shallow, short drawdowns that resolve into new highs are the signature of a name still in secular favour, while a deep and long one means the market is repricing the business — or the whole asset class — rather than just trimming the multiple.",
    ]),
  },
  {
    slug: "roi-after-latest-cycle-peak-for-crypto-pairs",
    title: "ROI After Latest Peak (Crypto Pairs)",
    category: "Cycles",
    scope: "global",
    description: "Each asset against BTC since the October 2025 peak.",
    explanation: [
      "The current drawdown in BTC terms: lines above 1× have outperformed Bitcoin since the top — rare in down markets, since capital hides in BTC during fear.",
      "Anything holding above 1× through a bear phase is showing genuine relative strength, the strongest single filter for next-cycle leadership that pair charts offer.",
    ],
  },
  {
    slug: "cycles-deviation",
    title: "Cycles Deviation",
    category: "Cycles",
    scope: "asset",
    description: "How far the current cycle's ROI deviates from the average of past cycles.",
    explanation: [
      "The line is the current cycle's return (from the latest bear-market bottom — for Bitcoin, November 2022) minus the average return of the prior cycles at the same day-count. Above zero: running hotter than the historical average; below: colder.",
      "It compresses the whole overlay-the-cycles exercise into one series. Persistent negative deviation is the quantitative form of the \"lengthening/weakening cycles\" argument; a crossover back above zero would mean the current cycle started outperforming its precedent.",
    ],
    explanationByClass: forEquities([
      "The line is the current cycle's return — from {symbol}'s latest detected bear-market bottom — minus the average return of its prior cycles at the same day-count in calendar days. Above zero: running hotter than {symbol}'s own historical average recovery; below: colder. Cycles are the drawdown-and-recovery episodes detected on the ROI After Cycle Bottom chart, so an asset with a single past cycle compares against one precedent only.",
      "It compresses the whole overlay-the-cycles exercise into one series. Persistent negative deviation means the current recovery is slower than {symbol}'s past recoveries; a crossover back above zero would mean it started outperforming its own precedent. Equity cycles are less regular than crypto's, so read the sign and the trend rather than the exact level.",
    ]),
  },
  {
    slug: "roi-bands",
    title: "ROI Bands",
    category: "Cycles",
    scope: "asset",
    description: "The amount of days it took to 2×, 4×, 6×, 8×, 10×, 20×, 50× and 100× a purchase from each date.",
    explanation: [
      "For every historical buy date, the lines show how many calendar days that purchase took to reach 2×, 4×, 6×, 8×, 10×, 20×, 50× or 100× its price, counted to the first daily close at or above the target, with gaps where it simply never happened (yet). The y-axis is days on a log scale, so lower means faster, and the legend toggles each multiple. The fastest doubling of the 2020–21 bull was 23 days (bought 15 December 2020) and the fastest 4× was 109 days (bought 2 November 2020).",
      "The pattern is stark: buys made in bear-market depths multiplied within a few hundred days, while buys near tops show multi-thousand-day waits or open gaps. Each higher multiple stops earlier: the last purchases that have gone on to 100× were made in April 2017 (reaching it only at the October 2025 top), the last 50× in July 2017, the last 20× in March 2020 and the last 10× in October 2020 — the bluntest possible statement of diminishing returns.",
    ],
    explanationByClass: forEquities([
      "For every historical buy date, the lines show how many calendar days that purchase took to reach 2×, 4×, 6×, 8×, 10×, 20×, 50× or 100× its price, counted to the first daily close at or above the target, with gaps where it simply never happened (yet). The y-axis is days on a log scale, so lower means faster, and the legend toggles each multiple.",
      "For a stock or index the 2× and 4× lines carry the information: buys made at drawdown lows doubled within a few years, while buys near tops show decade-long waits or open gaps. The 10× and higher lines exist only for the great compounders and only for purchases early in their history, and the 50× and 100× lines are sparse or empty; for an index they are empty across any history this site holds, and a multiple no purchase has reached is not drawn at all.",
    ]),
  },
  {
    slug: "sma-cycle-top-breakout",
    title: "SMA Cycle-Top Breakout",
    category: "Cycles",
    scope: "asset",
    description: "Marks where the 20W SMA crosses above the previous cycle's top price.",
    explanation: [
      "Each marker flags the day the 20-week SMA — not price itself, but its smoothed trend — climbed above the previous cycle's peak close. Price crosses old highs many times amid volatility; the slow average doing it is a stronger statement that the market has durably outgrown the last cycle.",
      "Historically these breakouts have landed early in the steep phase of bull markets (2013, 2017, 2021), making this one of the simpler regime-confirmation signals in the cycle toolkit.",
    ],
    explanationByClass: {
      equity: [
        "Each marker flags the day the 20-week SMA (of weekly closes) — not price itself, but its smoothed trend — climbed above the previous cycle's peak close, where a cycle peak is an all-time high that preceded a drawdown of at least 35%. Price crosses old highs many times amid volatility; the slow average doing it is a stronger statement that the stock has durably outgrown its last bear market.",
        "On a stock these breakouts mark the point where a recovery becomes a new advance: the old high stops being resistance. They are rare by construction — one per completed cycle — and the interesting cases are the ones that never arrive, when a stock spends years below a prior peak.",
      ],
      index: [
        "Each marker flags the day the 20-week SMA (of weekly closes) — not price itself, but its smoothed trend — climbed above the previous cycle's peak close, where a cycle peak is an all-time high that preceded a drawdown of at least 19%. Price crosses old highs many times amid volatility; the slow average doing it is a stronger statement that the index has durably outgrown its last bear market.",
        "On an index these breakouts have landed at the start of each new leg of a secular bull market — for the S&P 500, 2013 after the 2007 top, 2020 after the pandemic bear and 2024 after the 2022 bear — making this one of the simpler regime-confirmation signals in the toolkit.",
      ],
    },
  },
  {
    slug: "roi-after-first-rate-hike",
    title: "ROI After the First Rate Hike",
    category: "Events",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol} from 30 days before to a year after the first Fed hike of each tightening cycle, with the average path, a ±1σ band and today's position in the current cycle.",
    explanation: [
      "Each line is {name}'s return measured from the close on the day the Federal Reserve announced the first rate increase of a hiking cycle, on an axis of calendar days from that announcement. A first hike is defined here as an increase in the target whose previous change was a cut: 1994, 1997, 1999, 2004, 2015, 2022 and 2026 in the period since the Fed began announcing its decisions. Dates come from the Fed's daily target series (the target rate to 2008, the upper bound of the target range after), shifted to the statement day.",
      "The thick line is the cycle still in progress, with a marker showing how many days have passed since its first hike; the cream line is the average of the earlier cycles and the dotted lines one standard deviation either side. The question the chart answers is narrow: when the Fed turned from easing to tightening, how did {symbol} behave over the following weeks and months, and where in that pattern does the current cycle sit? For Bitcoin only 2015 and 2022 precede the current cycle, so the average is two paths and the band says more about how different they were than about any distribution.",
      "Read the average's low and the day it printed with care. Both earlier Bitcoin cases fell in the months after the first hike, but 2015 came as a bear market was ending and 2022 a few months into one, so the shared drawdown may say as much about where each cycle stood as about the hike itself. Switching the normalisation to day −30 shows the run-up into the decision, which is often where the market did its repricing.",
    ],
    explanationByClass: {
      index: [
        "Each line is {name}'s return measured from the close on the day the Federal Reserve announced the first rate increase of a hiking cycle, on an axis of calendar days from that announcement. A first hike is defined here as an increase in the target whose previous change was a cut: 1994, 1997, 1999, 2004, 2015, 2022 and 2026 in the period since the Fed began announcing its decisions in February 1994. Dates come from the Fed's daily target series (the target rate to 2008, the upper bound of the target range after), shifted to the statement day.",
        "The thick line is the cycle still in progress, with a marker showing how many days have passed since its first hike; the cream line is the average of the earlier cycles and the dotted lines one standard deviation either side. Equity history is long enough here to give five or six earlier cycles (the Nasdaq-100's starts in 1996), which makes this one of the few event studies on the site where the average is more than a pair of anecdotes.",
        "The common pattern for stocks is a shallow, early wobble rather than a bear market: first hikes usually arrive in a growing economy, and the market tends to have priced the move before the statement. 1994 and 2022 are the exceptions worth studying: 1994's unexpectedly fast series of hikes turned a calm market choppy for the rest of the year, and the 2022 hike came a few months into a bear market that ran until October. The '2015 onward' filter limits the average to the cycles that also appear in the crypto version of this chart.",
      ],
    },
  },
  {
    slug: "roi-after-september-midterm-hike",
    title: "ROI After a September Hike in a Midterm Year",
    category: "Events",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol} around each Fed hike announced in September of a US midterm-election year (2018, 2022, 2026), with the average of past cases and today's day count.",
    explanation: [
      "This study stacks two calendars on top of each other: the Fed raising rates in September, and the US midterm elections that follow in early November. Since 1994 there have been three such hikes — 26 September 2018, 21 September 2022 and 16 September 2026 — and each line is {name}'s return from the close on the statement day, by calendar days after it.",
      "For Bitcoin, both earlier cases ran into a fourth-quarter low: December 2018 and November 2022 were the bottoms of their bear markets. The thick line is the 2026 path with a marker for today's day count, the cream line is the average of 2018 and 2022, and the dotted band is one standard deviation around it. With two prior cases the band is just the gap between them, so treat the average's low and its timing as a hypothesis to watch, not a forecast.",
      "The overlap with the midterm cycle is the reason the chart exists: midterm years have tended to be weak for risk assets until the election and stronger after it, and a September hike lands right in that window. The Thanksgiving and presidential-term studies in this section are the same seasonal question asked with a different anchor.",
    ],
    explanationByClass: {
      index: [
        "This study stacks two calendars on top of each other: the Fed raising rates in September, and the US midterm elections that follow in early November. Since the Fed began announcing its decisions in 1994 there have been three such hikes — 26 September 2018, 21 September 2022 and 16 September 2026 — and each line is {name}'s return from the close on the statement day, by calendar days after it.",
        "Both earlier cases ran into a fourth-quarter low: the S&P 500 fell about 20% into Christmas Eve 2018, and October 2022 was the bottom of that year's bear market. The thick line is the 2026 path with a marker for today's day count, the cream line is the average of 2018 and 2022, and the dotted band is one standard deviation around it. With two prior cases the band is just the gap between them.",
        "The overlap with the midterm cycle is the reason the chart exists: midterm years have historically been the weakest of the four-year presidential cycle for US stocks until the election, and the strongest stretch of the cycle has tended to follow it. A September hike lands right in that window.",
      ],
    },
  },
  {
    slug: "roi-after-first-rate-cut",
    title: "ROI After the First Rate Cut",
    category: "Events",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol} from 30 days before to a year after the first Fed cut of each easing cycle, with the average path and a ±1σ band.",
    explanation: [
      "The mirror image of the first-hike study: each line is {name}'s return from the close on the day the Fed announced the first cut of an easing cycle, defined as a decrease in the target whose previous change was an increase. Since 1994 that gives 1995, 1998, 2001, 2007, 2019 and 2024; Bitcoin's history covers the last two.",
      "A first cut means different things depending on why it came. Cuts that fine-tune a healthy economy (1995, 1998, 2019) have tended to be followed by gains, while cuts made because a recession was arriving (2001, 2007) came before the worst of a bear market. The average blends both, so the spread between the lines is the more useful read: it is the range of outcomes a first cut has preceded, not a prediction for the next one.",
    ],
    explanationByClass: {
      index: [
        "The mirror image of the first-hike study: each line is {name}'s return from the close on the day the Fed announced the first cut of an easing cycle, defined as a decrease in the target whose previous change was an increase. Since the Fed began announcing its decisions in 1994 that gives 1995, 1998, 2001, 2007, 2019 and 2024.",
        "A first cut means different things depending on why it came. Cuts that fine-tune a healthy economy (1995, 1998, 2019, 2024) have tended to be followed by gains, while cuts made because a recession was arriving (January 2001, September 2007) came before the worst of a bear market — the S&P 500 was lower a year after both. The average blends the two kinds, so the spread between the lines is the more useful read: it is the range of outcomes a first cut has preceded.",
      ],
    },
  },
  {
    slug: "roi-around-ipo",
    title: "ROI Around Major IPOs",
    category: "Events",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol} from 60 days before to 180 days after the first trading day of large tech IPOs, from Facebook (2012) to SpaceX and Anthropic (2026).",
    explanation: [
      "Each line is {name}'s return around the first trading day of a large technology listing: Facebook (2012), Alibaba (2014), Uber (2019), Coinbase's direct listing and Rivian (2021), Arm (2023), SpaceX (12 June 2026) and Anthropic (19 November 2026). Day 0 is the first day the shares traded, not the pricing day the evening before.",
      "The idea behind the chart is that a very large IPO pulls money out of the rest of the risk market: funds sell other holdings to buy an allocation, and the listing tends to arrive when appetite for risk is near a local high. The '−60' and '−30' normalisations show the run into the listing; day 0 shows what happened after. The thick line is the most recent listing with its day count, and the 'SpaceX & Anthropic' filter compares just the two 2026 mega-listings.",
      "The sample is small and the listings sit in very different markets — Facebook in a quiet 2012, Coinbase and Rivian at the 2021 peak — so no single path is a template. What the chart does show is the timing of lows after each listing, which is the number to compare against the current one.",
    ],
    explanationByClass: {
      index: [
        "Each line is {name}'s return around the first trading day of a large technology listing: Facebook (2012), Alibaba (2014), Uber (2019), Coinbase's direct listing and Rivian (2021), Arm (2023), SpaceX (12 June 2026) and Anthropic (19 November 2026). Day 0 is the first day the shares traded, not the pricing day the evening before.",
        "For an index the question is whether a mega-listing marks a local top for the market it joins: funds sell other holdings to make room for an allocation, and issuers time listings for strong markets. The '−60' and '−30' normalisations show the run into the listing; day 0 shows what happened after. The 'SpaceX & Anthropic' filter compares just the two 2026 mega-listings.",
        "Rivian listed within days of the Nasdaq's November 2021 peak, and the Nasdaq-100 was about 24% lower six months later; Facebook, Uber and Arm listed into markets that went on to rise. The sample is small, so read the spread of outcomes rather than the average.",
      ],
    },
  },
  {
    slug: "roi-around-government-shutdown",
    title: "ROI Around Government Shutdowns",
    category: "Events",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol} from 60 days before to 90 days after each US government shutdown, normalised a month before it, with the average path and the next funding deadline.",
    explanation: [
      "Each line is {name}'s path around the first day of a lapse in federal appropriations: October 2013, January, February and December 2018, October 2025 (the 43-day shutdown), and the two Homeland Security lapses of January and February 2026. Paths are normalised to the close 30 days before the shutdown by default, because the market trades the deadline in the weeks before it, not just the day it arrives.",
      "The current funding runs out on 11 December 2026, so 12 December is plotted as a tentative event: the thick line shows the path into it and the marker the days remaining (negative days are before the deadline). If Congress passes funding in time, the event will be removed.",
      "Shutdowns themselves rarely change much for markets — the government reopens and back pay is approved — but they have tended to land during risk-off stretches. The 'government-wide only' filter drops the two partial DHS lapses of 2026.",
    ],
    explanationByClass: {
      index: [
        "Each line is {name}'s path around the first day of a lapse in federal appropriations since 1990: October 1990, the two 1995–96 shutdowns, October 2013, January, February and December 2018, October 2025 (the 43-day shutdown), and the two Homeland Security lapses of January and February 2026. Paths are normalised to the close 30 days before the shutdown by default, because the market trades the deadline in the weeks before it.",
        "The current funding runs out on 11 December 2026, so 12 December is plotted as a tentative event: the thick line shows the path into it and the marker the days remaining (negative days are before the deadline). If Congress passes funding in time, the event will be removed.",
        "For US stocks the shutdowns themselves have mostly been non-events: the average path barely dips and drifts higher afterwards, and the one large move, December 2018, owes more to that month's Fed decision and the end of a correction than to the shutdown that began the same weekend. The 'government-wide only' filter drops the two partial DHS lapses of 2026.",
      ],
    },
  },
  {
    slug: "roi-around-thanksgiving",
    title: "ROI Around Thanksgiving",
    category: "Events",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol} from 90 days before to 90 days after US Thanksgiving, by year, with the midterm-year average and a choice of normalisation day.",
    explanation: [
      "Each line is one year of {name}, aligned on US Thanksgiving (the fourth Thursday of November) and measured from a chosen day's close: Thanksgiving itself, or 30, 60 or 90 days before it. The default set is midterm-election years, where the late-November window has coincided with cycle lows: November 2018 and November 2022 were both near the bottom of their bear markets, and early 2015 followed a long slide through the end of 2014.",
      "Moving the normalisation day changes the question. From day 0 the chart asks what happened after the holiday; from day −90 it asks how much of the year's damage was already done going into it. Bitcoin history before 2011 is left out because 2010's prices come from a handful of thin early trades.",
      "Thanksgiving is a calendar anchor rather than a cause: it stands in for late November, when the midterm elections have just passed and tax-loss selling and year-end positioning are underway. The 'every year' filter shows how much a midterm year differs from an ordinary one.",
    ],
    explanationByClass: {
      index: [
        "Each line is one year of {name}, aligned on US Thanksgiving (the fourth Thursday of November) and measured from a chosen day's close: Thanksgiving itself, or 30, 60 or 90 days before it. The default set is midterm-election years; 'every year' shows the full history, and 'presidential-election years' the other half of the cycle.",
        "For US stocks the holiday sits inside one of the calendar's most reliable stretches: the days around Thanksgiving and the run into year-end have historically been positive more often than not, and in midterm years the election in early November has often marked the low of a weak autumn. Moving the normalisation to day −60 or −90 shows how much of that autumn weakness was already in the price by the holiday.",
      ],
    },
  },
  {
    slug: "presidential-term-roi",
    title: "Presidential Term ROI",
    category: "Events",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "{symbol} over each four-year US presidential term, from inauguration day, as a multiple of the inauguration-day close (log scale).",
    explanation: [
      "Each line traces {name} over one presidential term, starting from the close on inauguration day (20 January) and running 1,461 days, as a multiple of that close on a log scale. The thick line is the current term with today's day count; the cream line is the average of the earlier terms in {symbol}'s history.",
      "For Bitcoin the comparison covers Obama's second term (from 2013), Trump's first (2017) and Biden's (2021): each contains one full four-year crypto cycle, because the halvings and the US elections share a four-year rhythm. That is why the paths look alike in shape while differing enormously in size, and why the average is dominated by the early terms when {symbol} was smallest. Compare shapes and the timing of lows, not levels.",
      "The 'Trump terms' filter puts 2017 and 2025 side by side, the comparison people most often reach for this cycle; 'second terms' groups the re-elected presidents.",
    ],
    explanationByClass: {
      index: [
        "Each line traces {name} over one presidential term, starting from the close on inauguration day (20 January) and running 1,461 days, as a multiple of that close on a log scale. The thick line is the current term with today's day count; the cream line is the average of the earlier terms in the index's history.",
        "The pattern this chart is built to show is the four-year presidential cycle: the first two years of a term, and the midterm year especially, have historically been weaker for US stocks than the third and fourth, when administrations push for growth ahead of the next election. The two Bush terms are the only ones here to finish lower: the first spanned the 2000–02 bear market and the second ended in the 2008 crash; the strongest, Obama's first and Clinton's two, began at the end of a downturn or early in a long expansion.",
        "The 'Trump terms' filter puts 2017 and 2025 side by side; 'second terms' groups the re-elected presidents. Party and policy matter less to the paths than where each term started in the business cycle.",
      ],
    },
  },
  {
    slug: "best-day-to-dca",
    title: "Best Day To DCA",
    category: "Returns",
    scope: "asset",
    description: "Whether any weekday has historically offered cheaper buys relative to trend.",
    explanation: [
      "Each bar is the average extension of price above its 50-day SMA for that weekday, across the full history. The weekday with the lowest average extension has, historically, offered slightly cheaper buys relative to trend.",
      "Honest framing: the differences are tiny — fractions of a percent against daily volatility measured in whole percents. If a weekday edge exists (weekend closes have historically been marginally softer), it's a tie-breaker for an existing DCA habit, not a strategy.",
    ],
    explanationByClass: forEquities([
      "Each bar is the average extension of price above its 50-day SMA (50 trading days) for that weekday, across the full history. Only Monday to Friday trade, so the weekend bars are empty. The weekday with the lowest average extension has, historically, offered slightly cheaper buys relative to trend.",
      "Honest framing: the differences are tiny — fractions of a percent against daily volatility measured in whole percents. The old \"Monday effect\" in US equities, where Monday closes were on average the softest of the week, has faded since the 1990s; if an edge shows up here it's a tie-breaker for an existing DCA habit, not a strategy.",
    ]),
  },
  {
    slug: "supertrend",
    title: "Supertrend",
    category: "Momentum",
    scope: "asset",
    description: "An ATR-based trailing stop that flips between support and resistance with the trend.",
    explanation: [
      "Supertrend places a trailing stop line a multiple of Average True Range (here 3× the 10-day ATR) below price in uptrends and above it in downtrends, flipping sides when price crosses it. Green segments mark uptrend support; red segments mark downtrend resistance.",
      "Because ATR widens with volatility, the stop gives more room in wild markets and tightens in calm ones. It shines as a trend-following exit discipline; it chops badly in sideways markets, like every trend indicator. The series starts where true daily high/low data begins — 2017 for Bitcoin, the listing day for Binance-listed coins.",
    ],
    explanationByClass: forEquities([
      "Supertrend places a trailing stop line a multiple of Average True Range (here 3× the 10-day ATR) below price in uptrends and above it in downtrends, flipping sides when price crosses it. Green segments mark uptrend support; red segments mark downtrend resistance.",
      "Because ATR widens with volatility, the stop gives more room in wild markets and tightens in calm ones. It shines as a trend-following exit discipline; it chops badly in sideways markets, like every trend indicator. Exchange data carries daily highs and lows for {symbol}'s whole history, so the series runs from the first listed day; overnight gaps count as range, which is why an earnings gap can flip the line in a single session.",
    ]),
  },
  {
    slug: "mayer",
    title: "Mayer Multiple",
    category: "Valuation",
    scope: "asset",
    description: "Price divided by the 200-day SMA. Historically hot above 2.4, cheap below 0.8.",
    explanation: [
      "The Mayer Multiple, named after Trace Mayer, is simply the current price divided by its 200-day simple moving average. At 1.0, price sits exactly on its long-term trend; at 2.0 it is double the trend; below 1.0 it trades under it.",
      "The classic thresholds come from backtests over Bitcoin's history: buying when the multiple exceeded 2.4 has historically produced poor forward returns (price far above trend, late in a rally), while readings below 0.8 marked the deep-value zones of bear markets. The multiple mean-reverts: extended periods above 2 have always been followed by a return to the 200-day average.",
      "Its weakness is the same as any moving-average metric: after a violent crash the 200-day SMA itself falls, so the multiple can look \"normal\" while the market is still damaged. Read it together with the risk metric, which uses a much slower baseline.",
    ],
    explanationByClass: {
      equity: [
        "The Mayer Multiple, named after Trace Mayer, is simply the current price divided by its 200-day simple moving average — 200 trading days for {symbol}, about ten months. At 1.0, price sits exactly on its long-term trend; at 2.0 it is double the trend; below 1.0 it trades under it.",
        "The classic thresholds (hot above 2.4, cheap below 0.8) come from crypto backtests, where trading 140% above the 200-day average is routine. The arithmetic is the same for a stock but the scale compresses: a large-cap rarely runs more than 50% above its 200-day line, so a reading of 1.5 on {symbol} is about as stretched as 2.4 is on a cryptocurrency, and the names that do print 2+ are in the vertical phase of a re-rating. Readings below 0.8 still mark the deep drawdowns, and the multiple still mean-reverts to the average.",
        "Its weakness is the same as any moving-average metric: after a violent crash the 200-day SMA itself falls, so the multiple can look \"normal\" while the stock is still damaged. Read it together with the risk metric, which uses a much slower baseline.",
      ],
      index: [
        "The Mayer Multiple, named after Trace Mayer, is simply the current level divided by its 200-day simple moving average — 200 trading days for {symbol}, about ten months. At 1.0, the index sits exactly on its long-term trend; below 1.0 it trades under it.",
        "The classic thresholds (hot above 2.4, cheap below 0.8) come from crypto backtests and are far out of an index's range: the S&P 500 has rarely traded more than 20% above its 200-day average, and readings below 0.8 have been confined to the worst bear markets (late 2008, March 2020). For {symbol}, read 1.1 and above as extended and anything under 0.9 as a washout. The multiple still mean-reverts to the average, on a gentler scale.",
        "Its weakness is the same as any moving-average metric: after a violent crash the 200-day SMA itself falls, so the multiple can look \"normal\" while the market is still damaged. Read it together with the risk metric, which uses a much slower baseline.",
      ],
    },
  },
  {
    slug: "rsi",
    title: "RSI (14d)",
    category: "Momentum",
    scope: "asset",
    description: "Wilder's Relative Strength Index on daily closes. Overbought above 70, oversold below 30.",
    explanation: [
      "The Relative Strength Index (J. Welles Wilder, 1978) measures the speed of recent price changes: it compares the average size of up-days against down-days over the last 14 days and maps the result to a 0–100 scale. Persistent buying pushes it toward 100, persistent selling toward 0.",
      "The standard reading: above 70 is \"overbought\" (the rally is stretched and prone to a pause), below 30 is \"oversold\" (selling is exhausted). In strong uptrends the daily RSI can pin above 70 for weeks, so overbought is not an automatic sell — the more reliable signals are oversold readings during established uptrends, and divergences, where price makes a new high but RSI makes a lower high, hinting momentum is fading.",
      "RSI is a fast momentum gauge, best for timing within a trend. It says nothing about valuation — pair it with the slower metrics (risk, Mayer) for the bigger picture.",
    ],
  },
  {
    slug: "monthly-trend",
    title: "Monthly Trend Band + RSI",
    category: "Momentum",
    scope: "asset",
    classes: ["crypto", "index", "commodity", "fx"],
    description:
      "{symbol} on monthly closes with a 20-month SMA / 21-month EMA band and a 14-month RSI: the bull market support band and RSI one timeframe up.",
    explanation: [
      "Each point is one month's close, and the two lines are the 20-month simple and 21-month exponential moving averages: the weekly Bull Market Support Band rebuilt on monthly candles. On this timeframe a single month's spike barely moves the band, so it separates multi-year bull and bear regimes rather than corrections. In past secular advances, price has pulled back to the monthly band and held it; when a bear market takes hold, the band turns from support to a ceiling that rallies fail at. The current month is still open, so its point moves until the month closes.",
      "The lower panel is Wilder's 14-period RSI on the same monthly closes. Monthly RSI readings above 90 are rare and have marked parabolic phases rather than ordinary bull markets; the more useful signal is divergence, where price makes a higher high on a lower RSI high, showing the advance is being carried by less momentum than the last one. A reset toward 30–40 inside a longer uptrend has been where the next leg started.",
      "Gold and silver reach back to 1968. Months with no daily data — silver before August 2000, gold's April–May 1968 and its 1999–2000 gap — use the World Bank's monthly average prices, which smooth the intramonth highs and lows, so silver's pre-2000 peaks look slightly lower here than on a month-end chart. The note under the chart lists those months. For other assets the series starts with their daily history.",
    ],
  },
  {
    slug: "running-roi",
    title: "Running ROI",
    category: "Returns",
    scope: "asset",
    description: "Rolling return on investment as a multiple, over 90-day, 180-day, 1-year, 2-year and 4-year look-backs.",
    explanation: [
      "Each point answers one question: if you had bought a fixed time earlier, what multiple of your money would you hold today? The line divides each close by the last close on or before the look-back date, so 2.5 means price is 2.5× what it was then and 0.5 means it halved; the dashed line at 1× is break even. The 1-year window is drawn by default, and the legend switches on the 90-day, 180-day, 2-year and 4-year windows; an n-year window looks back n × 365 calendar days. The axis is logarithmic, so a halving and a doubling sit the same distance from 1×.",
      "The chart makes {name}'s cyclicality unmissable: the 1-year ROI oscillates in huge waves, from multiples in the tens and hundreds in the early manias to about 0.2× in the worst capitulations (June 2012, December 2018). Time spent below 1× has historically been the accumulation phase, and the steep climbs off the lows mark new cycle beginnings. For Bitcoin the 4-year window spans a whole cycle and has never closed below 1× (its low is 1.3×, in April 2025), which is the long holder's view of the same history.",
      "Note the diminishing amplitude across cycles: Bitcoin's 1-year multiple peaked near 170× in 2011 and 90× in 2013, then 24× in 2017, 12× in 2021 and 3.4× in 2024. That decay of returns as {name}'s market cap grows is one of the core arguments behind the log-regression approach used elsewhere on this site.",
    ],
    explanationByClass: forEquities([
      "Each point answers one question: if you had bought a fixed time earlier, what multiple of your money would you hold today? The line divides each close by the last close on or before the look-back date (365 calendar days for the 1-year window, n × 365 for n years), so 2.5 means price is 2.5× what it was then and 0.5 means it halved; the dashed line at 1× is break even. The 1-year window is drawn by default; the legend adds the 90-day, 180-day, 2-year and 4-year windows. The axis is logarithmic, so a halving and a doubling sit the same distance from 1×.",
      "The waves are gentler than a cryptocurrency's: a broad index's 1-year ROI has ranged roughly from 0.55× (early 2009) to 1.7× (early 2021, measured off the pandemic low), and a single stock swings wider. The 1× line plays the same role either way: extended time below it has been the accumulation phase, and the steep climbs off the lows mark the start of new advances.",
      "For {name} the amplitude does not decay with age the way a young asset's does, but the arithmetic still binds: the larger the company or the index, the more capital each further doubling requires, which is why multi-year runs of 2× a year are the exception for large caps and the rule only for small ones.",
    ]),
  },
  {
    slug: "ytd-roi",
    title: "YTD ROI",
    category: "Returns",
    scope: "asset",
    description:
      "Year-to-date return for each calendar year, overlayable to compare how different years unfolded.",
    explanation: [
      "Each line tracks one calendar year's cumulative return from the price at 1 January: the 1 January daily close, which the market prints because it trades every day. All years are drawn on a shared January-to-December axis, so you can overlay any set of them and compare their paths day by day.",
      "Use the year pills to toggle years on and off, or the presets to jump to a cycle view. Overlaying halving years (2012, 2016, 2020, 2024) reveals how similar their second-half accelerations were; post-halving years (2013, 2017, 2021, 2025) and bear years (2014, 2018, 2022) each have their own recognizable shapes. The presidential presets slice the same calendar by the US political cycle — and note the coincidence: election years and halving years are the same years, so the two 4-year rhythms are perfectly in phase, with pre-election years being the one phase the crypto presets don't cover.",
      "Reading tip: the absolute levels matter less than the shape. Years that spent H1 flat and exploded in Q4 look very different from years that front-loaded their gains — and where the current year sits inside that family of shapes is a quick sanity check on cycle narratives.",
      "The overlay row adds the average of the selected years, a dashed ±1σ band and a marker on the current year's latest close. The current year never feeds the average, so selecting the midterm preset compares this year with the mean of the previous midterm years, and the line under the chart prints both values for today's date. The start-month menu re-bases every year to its price on the 1st of that month (the last close on or before it), which turns the chart into a Q4-only (or any-month-onward) comparison. A first year that starts after January (Bitcoin's 2010 begins on 18 August) is marked as partial and left out of the presets and the average unless its checkbox is ticked.",
    ],
    explanationByClass: forEquities([
      "Each line tracks one calendar year's cumulative return from the price at 1 January. Markets are closed that day, so the base is the previous year's final close, carried forward to a 0% point on 1 January, and the year's first session already shows its own move. All years are drawn on a shared January-to-December axis, so you can overlay any set of them and compare their paths day by day.",
      "Use the year pills to toggle years on and off, or the presets to jump to a group of years. The presidential presets slice the calendar by the US political cycle, which has a documented pattern for equities: the pre-election year has historically been the strongest of the four and the mid-term year the weakest, with mid-term-year lows often marking the start of the next advance. The crypto-cycle presets group years by the four-year rhythm of that market; on a stock or index they are just another way to pick four years at a time.",
      "Reading tip: the absolute levels matter less than the shape. Years that spent H1 flat and rallied in Q4 look very different from years that front-loaded their gains or broke in the autumn (2008, 2018) — and where the current year sits inside that family of shapes is a quick sanity check on any seasonal narrative.",
      "The overlay row adds the average of the selected years, a dashed ±1σ band and a marker on the current year's latest close. The current year never feeds the average, so the midterm preset compares this year with the mean of the previous midterm years, and the line under the chart prints both values for today's date. The start-month menu re-bases every year to its price on the 1st of that month (the previous month's last close when the 1st is not a trading day), for a Q4-only comparison. A listing year that starts after January is marked as partial and left out of the presets and the average unless its checkbox is ticked.",
    ]),
  },
  {
    slug: "quarterly-returns",
    title: "Quarterly Returns",
    category: "Returns",
    scope: "asset",
    description: "Close-to-close returns for each calendar quarter across the full history.",
    explanation: [
      "Each cell is one quarter's return, measured from the prior quarter's final daily close. Green closed up, red closed down, intensity scaled to the size of the move.",
      "Quarters smooth out the noise that monthly cells still carry: Q4's historical strength and Q3's weakness stand out clearly, and each year compresses into four readable numbers. Q2 2011 or Q1 2013 style outliers also make it obvious which quarters defined their entire cycle.",
      PHASE_FILTER,
    ],
    explanationByClass: forEquities([
      "Each cell is one quarter's return, measured from the prior quarter's final daily close. Green closed up, red closed down, intensity scaled to the size of the move.",
      "Quarters smooth out the noise that monthly cells still carry, and each year compresses into four readable numbers. For US equities Q4 has historically been the strongest quarter and Q3 the weakest, and the outliers — Q4 2008, Q1 2020 and the Q2 2020 rebound — make it obvious which quarters defined their year. For {symbol}, single earnings reports can do the same to a quarter.",
      PHASE_FILTER,
    ]),
  },
  {
    slug: "monthly-returns",
    title: "Monthly Returns",
    category: "Returns",
    scope: "asset",
    description: "Month-by-month close-to-close returns across the full history.",
    explanation: [
      "Each cell is one month's return, measured close-to-close from the prior month's final daily close. Green months closed up, red months closed down, and the color intensity scales with the size of the move (saturating at ±30%).",
      "Scanning columns reveals crypto's seasonal folklore and how real it is: October (\"Uptober\") and November have historically skewed green, September has skewed red, and the strongest months cluster in Q4. Scanning rows shows each year's character at a glance — the relentless green of 2013 and 2017, the almost unbroken red of 2018 and 2022.",
      "Seasonality in crypto is a weak effect layered on top of the cycle: a September in a raging bull market is still more likely green than an October in a deep bear. Use this as context, not as a signal on its own.",
      PHASE_FILTER,
    ],
    explanationByClass: forEquities([
      "Each cell is one month's return, measured close-to-close from the prior month's final daily close. Green months closed up, red months closed down, and the color intensity scales with the size of the move (saturating at ±30%).",
      "Scanning columns shows the equity seasonal folklore and how real it is: September has been the weakest month for US stocks on average, November through January among the strongest (the year-end rally and the January effect), and \"sell in May\" refers to the historically softer May–October half. Scanning rows shows each year's character at a glance — the near-unbroken green of 2017, the red of 2008 and 2022.",
      "Seasonality is a weak effect layered on top of the trend: a September in a strong bull market is still more likely green than a November in a bear. Use this as context, not as a signal on its own.",
      PHASE_FILTER,
    ]),
  },
  {
    slug: "monthly-average-roi",
    title: "Monthly Average ROI",
    category: "Returns",
    scope: "asset",
    description: "The average return of each calendar month across all years.",
    explanation: [
      "Each bar averages every January, every February, and so on across {name}'s full history — the long-run seasonal fingerprint of the market.",
      "Averages hide variance: a +10% average month can still lose money four years out of ten. Read this next to the Monthly Returns heatmap, which shows the spread behind each bar. Small-sample caveat applies — each bar has only as many observations as {name} has years of history.",
      PHASE_FILTER + " The current year's months are drawn as a second bar beside the average whenever it belongs to the selected phase.",
    ],
  },
  {
    slug: "historical-monthly-average-roi",
    title: "Historical Monthly ROI by Year",
    category: "Returns",
    scope: "asset",
    description: "Each month's return shown separately for every year.",
    explanation: [
      "The grouped bars break the Monthly Average ROI apart: within each month, one bar per year. This shows the distribution behind the seasonal average — how often October actually delivered, and how wild the spread is.",
      "Hover any bar for its exact year and value. The dominance of a few enormous early-cycle months (2011–2013) is a useful reminder of why averages alone mislead.",
      PHASE_FILTER + " With a cycle year picked, an average bar joins each month's group.",
    ],
    explanationByClass: forEquities([
      "The grouped bars break the Monthly Average ROI apart: within each month, one bar per year. This shows the distribution behind the seasonal average — how often a \"strong\" month actually delivered, and how wide the spread is.",
      "Hover any bar for its exact year and value. A few outsized months — crisis months such as October 2008 and March 2020, or rebound months such as April 2020, where {symbol}'s history reaches back that far — are a useful reminder of why averages alone mislead.",
      PHASE_FILTER + " With a cycle year picked, an average bar joins each month's group.",
    ]),
  },
  {
    slug: "average-daily-returns",
    title: "Average Daily Returns",
    category: "Returns",
    scope: "asset",
    description: "{name}'s average daily move for each calendar day of the month.",
    explanation: [
      "Each bar is the average daily % change for that day of the month across all years — day 1 averages every 1st of the month in history, and so on.",
      "This is the chart behind \"best day to DCA\" folklore. The honest reading: differences between days are small relative to daily volatility, so treat any pattern here as weak evidence — which is itself useful to know before over-optimizing a DCA schedule.",
    ],
    explanationByClass: forEquities([
      "Each bar is the average daily % change for that day of the month across all years — day 1 averages every 1st of the month on which {symbol} traded, and so on. Weekends and holidays fall on different calendar days each year, so every day of the month has observations, but fewer than the year count.",
      "This is the chart behind \"best day to DCA\" folklore, and for equities behind the turn-of-the-month effect — the documented tendency for the last and first few trading days of a month to be stronger, attributed to payroll and fund inflows. The honest reading: differences between days are small relative to daily volatility, so treat any pattern here as weak evidence.",
    ]),
  },
  {
    slug: "price-drawdown-ath",
    title: "Price Drawdown From ATH",
    category: "Returns",
    scope: "asset",
    description: "How far price sits below the highest close ever reached, and below its 52-week high.",
    explanation: [
      "The line shows how far price sits below the highest close ever reached up to that point. Zero means a new all-time high; the deep troughs are the bear-market capitulations (for Bitcoin, −93% in 2011, −84% in 2015, −83% in 2018, −77% in 2022).",
      "Two uses: gauging where the current decline ranks against history, and internalizing {name}'s true risk profile — every cycle so far has spent years more than 50% below its high. Note the progressively shallower cycle lows, consistent with a maturing (lower-volatility) asset.",
      "The orange line measures the same drop from the highest close of the trailing 52 weeks instead, so it resets after every cycle and shows the corrections inside one: Bitcoin fell 63% from its June 2019 high into the March 2020 crash while the all-time-high line still read from 2017. The dashed −10% and −20% lines are the conventional thresholds for a correction and a bear market. The purple line, off by default and switched on from the legend, measures each day's low against the highest intraday high so far: the high → low drawdown that charting platforms report. It runs a point or a few deeper than the close-based line at the big lows: Bitcoin's 2018 low reads −84% on it against −83% on closes, the 2022 low −78% against −77%, and the November 2026 low −56% against −52%. Before August 2017 the history is close-only, so the two lines coincide.",
    ],
    explanationByClass: {
      equity: [
        "The line shows how far price sits below the highest close ever reached up to that point. Zero means a new all-time high; the troughs are the bear markets. Single stocks fall further than indices — drawdowns of 80–90% are common in the histories of companies that later became the largest in the world — which is why the log price chart alone understates what holding {symbol} has required.",
        "Two uses: gauging where the current decline ranks against {symbol}'s own history, and internalizing the time spent underwater, which matters as much as the depth: a stock that needs a decade to reclaim a high has cost its top-buyers a decade of compounding, whatever the eventual recovery.",
        "The orange line measures the same drop from the highest close of the trailing 52 weeks instead, which shows each correction on its own terms even while the stock is still under an older peak. The dashed −10% and −20% lines are the conventional thresholds for a correction and a bear market. The purple line, off by default and switched on from the legend, measures each day's low against the highest intraday high so far: the high → low drawdown that charting platforms report, usually a point or two deeper than the close-based line at a low. Where the history is close-only, the two lines coincide.",
      ],
      index: [
        "The line shows how far the index sits below the highest close ever reached up to that point. Zero means a new all-time high; the deep troughs are the bear markets — for the S&P 500, roughly −49% in 2000–2002, −57% in 2007–2009, −34% in early 2020 and −25% in 2022.",
        "Two uses: gauging where the current decline ranks against {symbol}'s own history, and internalizing the time spent underwater, which matters as much as the depth: the Nasdaq Composite needed fifteen years to reclaim its March 2000 high. An index recovers by construction — losers are replaced — which is one reason its drawdowns are shallower and shorter than most of its constituents'.",
        "The orange line measures the same drop from the highest close of the trailing 52 weeks instead, which shows each correction on its own terms; for the S&P 500 it reached −34% in March 2020 and −25% in October 2022. The dashed −10% and −20% lines are the conventional thresholds for a correction and a bear market. The purple line, off by default and switched on from the legend, measures each day's low against the highest intraday high so far: the high → low drawdown that charting platforms report, usually a point or two deeper than the close-based line at a low. Where the history is close-only, the two lines coincide.",
      ],
    },
  },
  {
    slug: "volatility",
    title: "Volatility",
    category: "Momentum",
    scope: "asset",
    description: "Rolling standard deviation of daily log returns, over 30, 60, and 180-day windows.",
    explanation: [
      "Each line is the standard deviation of daily log returns over a rolling window, in percent per day. The 30-day line reacts fast; the 180-day line shows the regime.",
      "Volatility clusters: calm periods and violent periods each persist. Historically, multi-month volatility compression (all three lines low and converging) has preceded large directional moves — the coiled-spring pattern — while volatility peaks coincide with capitulations and blow-off tops. The long-term trend is also visibly downward as the asset matures.",
    ],
    explanationByClass: {
      equity: [
        "Each line is the standard deviation of daily log returns over a rolling window of 30, 60 or 180 trading days, in percent per day. The 30-day line reacts fast; the 180-day line shows the regime.",
        "Volatility clusters: calm periods and violent periods each persist. Multi-month compression (all three lines low and converging) has tended to precede large directional moves, while the spikes are the crises — 2008, March 2020 — and, for a single stock, its own events: earnings gaps, guidance cuts, index inclusion. A calm large-cap runs near 1% a day; {symbol} above 3% a day for months is a stock in a regime change.",
      ],
      index: [
        "Each line is the standard deviation of daily log returns over a rolling window of 30, 60 or 180 trading days, in percent per day. The 30-day line reacts fast; the 180-day line shows the regime.",
        "Volatility clusters: calm periods and violent periods each persist. Multi-month compression (all three lines low and converging) has tended to precede large directional moves, while the spikes are the crises — October 1987 where the history reaches back that far, 2008, and March 2020, when the 30-day line briefly exceeded 5% a day. The calm baseline for {symbol} is well under 1% a day, an order of magnitude below a cryptocurrency's.",
      ],
    },
  },
  {
    slug: "golden-death-crosses",
    title: "Golden/Death Crosses",
    category: "Momentum",
    scope: "asset",
    description: "Golden crosses (50d SMA over 200d) and death crosses (under) marked on price, with the 100d SMA between them.",
    explanation: [
      "A golden cross is the 50-day SMA crossing above the 200-day SMA; a death cross is the reverse. Markers show each event on the price history with both averages plotted. The 100-day SMA sits between them: after a sell-off it is usually the first of the three that price gets back to, and whether it holds there is an early read on the recovery.",
      "The classical reading — golden bullish, death bearish — is right about half the time in crypto, because the signal lags: crosses confirm a trend that is already months old, and choppy markets produce whipsaws (a cross followed quickly by its opposite). The interesting historical pattern is that death crosses have often landed near local bottoms rather than before further decline.",
    ],
    explanationByClass: forEquities([
      "A golden cross is the 50-day SMA crossing above the 200-day SMA (50 and 200 trading days for {symbol}); a death cross is the reverse. Markers show each event on the price history with both averages plotted. The 100-day SMA sits between them: after a sell-off it is usually the first of the three that price gets back to, and whether it holds there is an early read on the recovery.",
      "The classical reading — golden bullish, death bearish — has a better record on indices than on individual stocks, but the same lag applies: crosses confirm a trend that is already months old, and sideways markets produce whipsaws (a cross followed quickly by its opposite). Death crosses on {symbol} have often landed near the end of a decline rather than the start of one, which is why some traders read them as contrarian rather than as a sell signal.",
    ]),
  },
  {
    slug: "sma-distance",
    title: "Distance From 50W / 200W SMA",
    category: "Momentum",
    scope: "asset",
    classes: ["crypto", "index"],
    description:
      "How far {symbol}'s weekly close sits above or below its 50-week and 200-week SMAs, with historical extremes and the follow-through after each 50W reclaim.",
    explanation: [
      "The lines show the weekly close divided by two long averages of weekly closes: the 50-week SMA, roughly the last year of prices, and the 200-week SMA, roughly the last four. 1.0 means price is sitting on the average, 0.7 is 30% below it and 2.0 is 100% above; the scale is logarithmic so a −30% low and a +400% top are both readable, and the tables and markers give the same distances in percent. The dashed line is the week's low against the 200W, because bear-market lows are usually wicks that close back near the average rather than closes far beneath it.",
      "For Bitcoin, the 200W SMA has been the cycle floor. Weekly closes have rarely spent long below it, but the final flush of a bear market has twice taken the weekly low 30–36% under it (March 2020 and November 2022), and the 2015 and 2018 lows wicked into it without closing far below. Tops run the other way: in the early cycles price closed several hundred percent above the 50W, while the recent highs have stretched it by far less, a reminder that each cycle's extension has been smaller than the last. The markers and tables list each extreme.",
      "The last table looks at reclaims: the first weekly close back above the 50W after at least eight weeks under it, how far price then ran above the average, and how long it held before the first close back below. Durable reclaims, like those in 2019 and 2023, stretched well clear of the line within a couple of months. Reclaims that stalled a few percent above it and were lost within weeks have marked bear-market rallies rather than new trends.",
    ],
    explanationByClass: {
      index: [
        "The lines show the weekly close divided by two long averages of weekly closes: the 50-week SMA, roughly the last year of prices, and the 200-week SMA, roughly the last four. 1.0 means price is sitting on the average and 0.7 is 30% below it, on a logarithmic scale; the tables and markers give the same distances in percent. The dashed line is the week's low against the 200W, because the worst weeks of a sell-off usually close back above their lows.",
        "For a broad index the 200W SMA has been a line that only severe bear markets break: the S&P 500 closed more than 30% under it in 2002 and 2009, and only a few percent under it, briefly, in March 2020. On the S&P 500, weekly closes 15–25% above the 50W have marked the strongest phases of bull markets (1983, 1987, 1997, 2009); the Nasdaq indices stretch further, past 50% in 1999–2000. The tables list each extreme.",
        "The last table looks at reclaims: the first weekly close back above the 50W after at least eight weeks under it, how far price then ran above the average, and how long it held before the first close back below. Reclaims that held have usually led to new highs within a year. Reclaims lost within weeks have been bear-market rallies.",
      ],
    },
  },
  {
    slug: "moving-average-convergence-divergence",
    title: "MACD",
    category: "Momentum",
    scope: "asset",
    description: "Momentum read from the gap between fast and slow EMAs, with signal line and histogram.",
    explanation: [
      "MACD is the gap between the 12- and 26-day EMAs (the orange line), with a 9-day EMA of that gap as the signal line, and the histogram showing their difference. Positive and rising = accelerating upward momentum.",
      "The standard signals: MACD crossing its signal line (short-term momentum shifts) and zero-line crossings (trend direction changes). On a volatile asset the daily MACD fires often — the higher-value readings are divergences at extremes, where price makes a new high or low that the MACD refuses to confirm.",
    ],
  },
  {
    slug: "bollinger-bands",
    title: "Bollinger Bands",
    category: "Momentum",
    scope: "asset",
    description: "A 20-day average with ±2σ bands that widen and squeeze with volatility.",
    explanation: [
      "The bands sit two standard deviations above and below a 20-day moving average, so they widen when volatility rises and squeeze when it falls. Roughly 95% of closes fall inside them by construction.",
      "Two classic reads: the squeeze (unusually narrow bands mark volatility compression that tends to resolve violently) and band walks (in strong trends price rides the upper or lower band for weeks — touching a band is not by itself a reversal signal).",
    ],
  },
  {
    slug: "pi-cycle-bottom-top",
    title: "Pi Cycle Bottom/Top",
    category: "Momentum",
    scope: "asset",
    description: "The cycle-top signal that fires when the 111-day SMA crosses twice the 350-day SMA.",
    explanation: [
      "When the fast 111-day SMA crosses above twice the 350-day SMA, the Pi Cycle Top has historically flagged cycle peaks with eerie precision — within days of Bitcoin's 2013, 2017 and 2021 tops. The name comes from 350/111 ≈ π.",
      "It is a curve-fit discovery, not a theory — there is no economic reason the ratio should be π — so treat each new cycle as an out-of-sample test. It fires rarely (a handful of events in 15 years), which is exactly what makes it worth marking on the chart.",
    ],
    explanationByClass: forEquities([
      "The signal was discovered on crypto, where the fast 111-day SMA crossing above twice the 350-day SMA landed within days of three successive cycle tops. The name comes from 350/111 ≈ π. On {name} it is an out-of-sample test on a different kind of market: for the fast average to reach double the slow one, price must roughly double within a few months, which a stock does only in its most violent rallies and an index essentially never.",
      "It is a curve-fit discovery, not a theory — there is no economic reason the ratio should be π. Expect few or no markers here; where one does appear on a stock, read it as a note that the move is extreme by any standard, not as a top call with a track record.",
    ]),
  },
  {
    slug: "heatmap",
    title: "Crypto Heatmap",
    category: "Market Cap",
    scope: "global",
    description: "Relative market-cap sizes with the day's biggest gainers and losers.",
    explanation: [
      "Each tile's area scales with the square root of the asset's market cap; color shows the 24-hour move. One glance answers two questions: what dominates the market, and what's moving today.",
      "Uniformly red or green boards mean macro is driving everything at once; a mixed board means idiosyncratic, rotational trading — the healthier regime for alt selection.",
    ],
  },
  {
    slug: "market-capitalization-hypotheticals",
    title: "Market Cap Hypotheticals",
    category: "Market Cap",
    scope: "global",
    description: "What each asset's price would be at another asset's market cap.",
    explanation: [
      "The classic \"if X had Y's market cap\" table: each cell scales an asset's price by the ratio of the target's market cap to its own. The small multiplier shows how many × away that scenario is.",
      "Its real use is as a plausibility filter: seeing that a favorite small cap needs 100× to reach ETH's cap converts vague dreams into arithmetic. Market cap — not price per coin — is what growth actually has to buy.",
    ],
  },
  {
    slug: "portfolios-weighted-by-market-cap",
    title: "Portfolios Weighted By Market Cap",
    category: "Market Cap",
    scope: "global",
    description: "Historical performance of top-5/10/20 market-cap-weighted portfolios vs. holding BTC.",
    explanation: [
      "Three index portfolios — the top 5, 10, and 20 tracked assets, weighted by market cap and rebalanced monthly — against simply holding Bitcoin, all indexed to 100 at the start of 2019.",
      "The uncomfortable finding this chart usually delivers: broad diversification into alts has mostly underperformed just holding BTC across full cycles, because alt drawdowns are deeper than their rallies are higher. Diversification earns its keep only in the alt-season windows — which the gap between the lines makes visible.",
    ],
  },
  {
    slug: "stablecoin-supply",
    title: "{name} Supply",
    category: "Market Cap",
    scope: "asset",
    classes: ["stablecoin"],
    description: "Circulating supply of {symbol} over time, with 30- and 90-day changes and the all-time high.",
    explanation: [
      "The line is {symbol}'s circulating supply: every token issued minus every token redeemed and burned, aggregated across the chains it lives on (source: DefiLlama). For a dollar-pegged stablecoin the supply is the market cap, and it is the cleanest available measure of how many dollars are parked inside crypto rather than on the sidelines.",
      "Stablecoin supply is a flow signal with a long memory. It grows when new capital enters — the issuer mints against dollar deposits, mostly to exchanges — and shrinks only when capital leaves for good, through redemptions the issuer honours by burning. Expansion has accompanied every sustained crypto advance, and the contractions — mid-2022 after the Terra collapse being the sharpest — mark the periods when the market was bleeding capital rather than rotating it. The 30-day and 90-day changes put the current trend in one number each; the all-time high says whether the pool of dry powder is at a record.",
      "Supply is not demand: tokens minted to an exchange treasury can sit idle for months, and growth on one chain can be migration from another. Read it alongside the Stablecoin Supply Ratio, which compares this pool to Bitcoin's market cap.",
    ],
  },
  {
    slug: "advance-decline-ratios",
    title: "Advance Decline Ratios",
    category: "Breadth",
    scope: "global",
    description: "The daily share of the 100 largest coins closing up.",
    explanation: [
      "Each day, what fraction of the 100 largest coins closed higher than the day before? The universe is re-ranked daily by circulating market cap and leaves out stablecoins, wrapped or staked copies of other coins (WBTC, stETH) and gold tokens; for a market that trades around the clock, closing above yesterday's close is the same as closing above the day's open. Smoothed over time this is the market's participation rate — rallies where 80% of coins advance are broad and healthy; rallies where 40% advance are narrow, carried by a few names.",
      "Breadth divergences lead price: market highs made on deteriorating advance ratios (fewer and fewer assets participating) have historically preceded corrections — the crypto version of a classic equity-market signal.",
    ],
  },
  {
    slug: "advance-decline-index",
    title: "Advance Decline Index (ADI)",
    category: "Breadth",
    scope: "global",
    description: "The running sum of daily advances minus declines.",
    explanation: [
      "ADI accumulates each day's (advances − declines) among the 100 largest coins into a single line, starting from zero on 1 January 2019 — the market's cumulative participation. Rising ADI means most coins are winning most days, regardless of what the total market cap says.",
      "Watch for divergence against price: total market cap making new highs while ADI trends down means the average coin is already in decline — distribution hiding behind a strong index. Convergent new highs in both are the confirmation signal.",
    ],
  },
  {
    slug: "absolute-breadth-index",
    title: "Absolute Breadth Index (ABI)",
    category: "Breadth",
    scope: "global",
    description: "The absolute gap between advances and declines — directionless market intensity.",
    explanation: [
      "ABI is |advances − declines|: how one-sided the day was, ignoring direction. High readings mean the market moved as one block (everything up or everything down); low readings mean an even, mixed tape.",
      "Persistently high ABI marks macro-driven regimes — correlation ≈ 1 days cluster in crashes and manias. Low-ABI stretches are the stock-picker phases where individual assets trade on their own stories.",
    ],
  },
  {
    slug: "above-below-ma",
    title: "Coins Above/Below Moving Average",
    category: "Breadth",
    scope: "global",
    description: "The percentage of the 100 largest coins trading above their 20-week SMA.",
    explanation: [
      "The bull-market participation gauge: what share of the 100 largest coins sit above their own 20-week (140-day) average — the same line the Bull Market Support Band is built on. A coin needs 140 consecutive days of prices to count, so very new listings are left out until they have them. Above ~80%: broad bull. Below ~20%: broad bear, and historically the washout zone where bottoms form.",
      "This series turns before price at both extremes: bottoms show breadth improving while price still falls (fewer new lows), and tops show breadth decaying while price grinds higher on narrowing leadership.",
    ],
  },
  {
    slug: "color-coded-moving-average-strength",
    title: "Color-Coded MA Strength",
    category: "Breadth",
    scope: "global",
    description: "Each asset's moving-average stack: green where the faster average is above the slower.",
    explanation: [
      "Four checks per asset — price above the 20-day, 20 above 50, 50 above 100, 100 above 200 — colored green when true. A full green row is a perfectly bullish MA stack; full red, a perfect downtrend.",
      "The table reads as the market's trend X-ray: transitions matter more than states, and rows flipping from red to mixed to green in sequence trace new uptrends forming asset by asset.",
    ],
  },
  {
    slug: "alts-vs-btc",
    title: "Alts vs BTC",
    category: "Breadth",
    scope: "global",
    description: "Altcoin prices measured in BTC, indexed — which alts actually hold their value against Bitcoin?",
    explanation: [
      "Every line is an alt's BTC-denominated price, indexed to 1.0 two years ago. Below 1.0: you'd hold more value in Bitcoin — the alt \"bleeds.\" The USD chart flatters alts in bull markets; the BTC pair is the honest benchmark.",
      "The sobering base rate: over multi-year windows, most alts bleed most of the time, with brief violent exceptions during alt seasons. This chart is the antidote to survivorship memory — and the toggles let you check any specific coin's verdict.",
    ],
  },
  {
    slug: "correlation-coefficients",
    title: "Correlation Coefficients",
    category: "Breadth",
    scope: "global",
    description: "90-day return correlations between the top assets and the dollar index.",
    explanation: [
      "Pearson correlation of daily returns over the trailing 90 days, for the top tracked assets plus DXY. Red cells move together; blue cells move opposite. The BTC row is the one to read: how tightly is everything chained to Bitcoin right now?",
      "Crypto's dirty secret is visible here — intra-crypto correlations usually sit at 0.6–0.9, so diversification across coins diversifies little. The DXY column shows the macro chain: strongly negative in Fed-driven regimes, near zero when crypto trades on its own news.",
    ],
  },
  {
    slug: "cross-asset-correlations",
    title: "Cross-Asset Correlations",
    category: "Breadth",
    scope: "global",
    description:
      "90-day return correlations between the major cryptocurrencies, the US indices and the largest technology stocks.",
    explanation: [
      "Pearson correlation of daily log returns over the trailing 90 trading days, computed on the dates the assets share — crypto trades every day, stocks and indices only on exchange sessions, so the overlap is the equity calendar. Red cells move together, blue cells move opposite. The matrix covers Bitcoin, Ethereum and Solana against the S&P 500, the Nasdaq-100 and Composite, the largest technology stocks, and the dollar index where its data is present.",
      "The rolling lines below track the pairs that define the regime: BTC–S&P 500, BTC–Nasdaq-100, ETH–Nasdaq-100 and BTC–Nvidia. Before 2020 Bitcoin's correlation with equities hovered near zero — the \"uncorrelated asset\" era. From the March 2020 crash onward it has run positive and at times above 0.5, peaking during the 2022 tightening cycle, when everything liquidity-sensitive sold together. The Nvidia pair became a story of its own once both traded as proxies for AI enthusiasm and dollar liquidity at the same time.",
      "How to read it: high, rising correlation means macro is driving prices and diversification across these assets is doing little; a correlation falling back toward zero means crypto is trading on its own news again. Ninety days is short enough to catch a regime change and long enough that single days barely move it — but every reading is a window average, so it turns late.",
    ],
  },
  {
    slug: "crypto-vs-equities",
    title: "Crypto vs Equities",
    category: "Price",
    scope: "global",
    description:
      "Bitcoin, Ethereum, the S&P 500, the Nasdaq-100 and Nvidia, each rebased to 100 — from January 2020 and from January 2023.",
    explanation: [
      "Every line is a price rebased to 100 on a common start date, so the chart shows relative performance rather than levels: an asset at 300 has tripled since the start. Two rebasings are offered — January 2020, which spans the pandemic crash, the stimulus bull and the 2022 bear; and January 2023, which isolates the current cycle. Log scale, so a doubling takes the same vertical space at any level.",
      "The comparison is the answer to \"was the risk worth it?\": Bitcoin and Ethereum have outrun the indices over multi-year windows that begin before a crypto bull, and lagged a plain index fund for years over windows that begin near a crypto top. Nvidia is included as the one large equity that has matched crypto's amplitude in this period — roughly a thirtyfold rise from the start of 2020 to its 2025 highs — which is exactly why its correlation with Bitcoin has become a fixture of the cross-asset chart.",
      "Rebased charts are sensitive to the start date by construction — move it a few months and the ranking reshuffles — which is the point of offering two. Read the lines' slopes and drawdowns against each other, not their end values.",
    ],
  },
  {
    slug: "roi-after-bottom-comparison",
    title: "ROI After Bottom (Multiple Coins)",
    category: "Cycles",
    scope: "global",
    description: "Each asset's multiple from the November 2022 cycle bottom.",
    explanation: [
      "Every line starts at 1× on 2022-11-21 — the cycle low — and tracks that asset's multiple since, on a log axis. Toggle assets to compare recoveries.",
      "Dispersion is the story: the same bottom produced wildly different recoveries, and the ranking reshuffles between market phases. BTC leading the early recovery with alts catching up later (or never) is the classic post-bottom sequence.",
    ],
  },
  {
    slug: "roi-after-cycle-bottom-for-crypto-pairs",
    title: "ROI After Bottom (Crypto Pairs)",
    category: "Cycles",
    scope: "global",
    description: "Each asset's performance against BTC since the November 2022 bottom.",
    explanation: [
      "Same anchor as the multiple-coins chart, but every line is the asset's BTC pair — above 1× means it beat Bitcoin since the bottom, below means it lagged. This strips out the market's beta and leaves pure relative strength.",
      "Far fewer lines hold above 1× here than on the USD version — the recurring lesson of pair charts. The ones that do are the cycle's genuine outperformers rather than passengers.",
    ],
  },
  {
    slug: "roi-after-inception-comparison",
    title: "ROI After Inception (Multiple Coins)",
    category: "Cycles",
    scope: "global",
    description: "Each asset's multiple since its own first trading day, on a shared days axis.",
    explanation: [
      "All assets aligned at day 0 = their Binance listing, tracking the multiple since. This normalizes for age: a 2017 coin and a 2023 coin can be compared at the same point in their lifecycle.",
      "Two patterns recur: early listings during bull markets start with a crash (listing pops fade), and the long-run distribution is brutally skewed — a few compounders, many round-trips to zero-ish. Day-matched comparison shows whether a young coin is tracking a compounder's path or a bleeder's.",
    ],
  },
  {
    slug: "roi-after-inception-for-crypto-pairs",
    title: "ROI After Inception (Crypto Pairs)",
    category: "Cycles",
    scope: "global",
    description: "Each asset against BTC since its own listing day.",
    explanation: [
      "The inception chart in BTC terms: from each asset's first day, did holding it beat just holding Bitcoin? Lines below 1× — the majority, most of the time — answer no.",
      "This is the cleanest long-horizon version of the alts-vs-BTC question, aligned by asset age instead of calendar. The handful of lines that sustain above 1× for years are the short list of alts that have genuinely compounded against BTC.",
    ],
  },
  {
    slug: "roi-after-sub-cycle-bottom",
    title: "ROI After Sub-Cycle Bottom (ETH)",
    category: "Cycles",
    scope: "global",
    description: "Ethereum's recovery multiple from each of its major lows.",
    explanation: [
      "Ethereum's cycle lows don't always coincide with Bitcoin's — the 2020 COVID crash and the mid-2022 capitulation were ETH-specific extremes. Each line tracks ETH's multiple from one of those lows, plus its latest 400-day low, on a shared days axis.",
      "Comparing the current recovery against 2018/2020/2022 paths answers whether ETH is tracking its own historical rhythm or breaking it — relevant right now, with ETH's latest drawdown deeper than BTC's.",
    ],
  },
  {
    slug: "realized-price",
    title: "Realized Price",
    category: "On-Chain",
    scope: "btc",
    description:
      "Bitcoin and Ethereum price against realized price — the average price at which every coin last moved on-chain.",
    explanation: [
      "Realized price is realized cap divided by circulating supply. Realized cap values each coin at the price it had when it last moved on-chain rather than at today's price, so dividing by supply gives the average cost basis of the whole network. Because coins only change their recorded price when they move, the line drifts slowly: it rises when coins bought cheaply change hands at higher prices and sags when coins are dumped at a loss. Here it is derived as market cap ÷ MVRV ÷ supply from Coin Metrics' free series, since the realized-cap series itself is paywalled.",
      "Price below realized price means the average holder is underwater, and that has been rare and brief. Bitcoin traded below it from September 2011 into early 2012, for most of 2015, from November 2018 to April 2019, for a few days in March 2020 and through most of the second half of 2022. The arrows mark each break and reclaim that held for at least a week, which is why the March 2020 dip has none. Every one of those stretches sat at or near a cycle low, which is why the line is watched as a floor in bear markets, and why a reclaim after a long stretch below it has tended to mark the turn. The lower panel is the same comparison as a ratio, which is simply the MVRV multiple: 1.0 is the realized price itself.",
      "The Ethereum panel applies the same arithmetic to ETH. Ethereum's realized price is noisier as a floor: its supply schedule changed twice (fee burning from August 2021, then the 2022 move to proof of stake), and a large share of ETH sits in staking and contracts where it rarely moves, which slows the line. Read it the same way, as the market's average entry, but expect price to spend longer away from it in either direction.",
    ],
  },
  {
    slug: "onchain-risk",
    title: "On-Chain Risk Composite",
    category: "On-Chain",
    scope: "btc",
    description:
      "A 0–1 score averaging MVRV, MVRV-Z, Puell, MCap/Thermocap and fee share, each scaled between its own cycle floor and ceiling; price painted by the score, inputs toggleable.",
    explanation: [
      "Each on-chain valuation metric has its own scale and its own drift, so this chart puts them on a common one. The history is split into market cycles at the bear-market lows of November 2011, January 2015, December 2018 and November 2022. Within a cycle every input is scaled between a floor and a ceiling and clipped to 0–1: for finished cycles the floor is the input's value at the low that opened the cycle and the ceiling is its highest reading before the next low. So each input reads 0 at every major low and 1 at its own top, and the shrinking peaks of later cycles (MVRV topped near 5.9 in 2013, 4.7 in 2017, 4.0 in 2021 and 2.8 in 2024) still register as tops. The composite is the plain average of whichever inputs are switched on.",
      "The current cycle has no finished top, so its floor and ceiling are fixed constants: MVRV 0.633–2.65, MVRV-Z −0.555–4.57, the 7-day mean Puell Multiple 0.343–2.47 (log scale), market cap ÷ thermocap 11.3–46.3 (log scale), and fees as a share of miner revenue (30-day mean) 0.7%–13%. They were fitted to published readings of an established version of this composite between November 2022 and November 2026, and over those four years each input's readings fit one fixed band to within about 0.01. Fees are measured as a share of what miners earn rather than in dollars, because dollar fees trend up with price and adoption while the share has sat at its floor (under 1%) since 2025. The method uses hindsight: a past cycle's ceiling was not known until its top, so treat the history as a description of each cycle, not a backtest. The lower panel keeps the previous, look-ahead-free version (each input's percentile rank among its own earlier readings) for comparison; it runs higher at mid-range levels.",
      "Read it like the other 0–1 risk scores on the site. The 2011, 2015, 2018 and 2022 lows all scored under 0.1, and the 2011, 2013, 2017 and early-2021 tops above 0.8. The reference version also includes terminal price and miner cap ÷ thermocap, which need coin-days-destroyed and miner-balance data that are not available for free with full history, so they are left out rather than approximated. Both have read near zero through late 2026, so this five-input average runs about 0.02 above that seven-input version at current levels. It is a valuation gauge, not a timer: it can sit near the floor for months.",
    ],
  },
  {
    slug: "mvrv",
    title: "MVRV",
    category: "On-Chain",
    scope: "btc",
    description: "Market cap divided by realized cap — price relative to the market's aggregate cost basis.",
    explanation: [
      "Realized cap values every coin at the price it last moved on-chain, making it the market's aggregate cost basis. MVRV is market cap divided by that: above 1, the average holder is in profit; below 1, underwater. It's the on-chain cousin of the risk metric — valuation measured from actual coin movements instead of price trend.",
      "Historically, MVRV above ~3.5 marked euphoric tops (2013, 2017, 2021) and dips below 1 marked capitulation bottoms where the average market participant held at a loss. Today's reading near 1.2 sits in the low accumulation band. Realized cap here is derived as market cap ÷ Coin Metrics' MVRV series, since the raw series is paywalled — same number, different arithmetic.",
    ],
  },
  {
    slug: "mvrv-z-score",
    title: "MVRV Z-Score",
    category: "On-Chain",
    scope: "btc",
    description: "Market cap minus realized cap, in standard deviations of market cap's own history.",
    explanation: [
      "The Z-score version of MVRV: instead of a ratio, it takes the gap between market cap and realized cap and divides it by the standard deviation of market cap over all history up to that day (population σ, starting with the first Coin Metrics row in 2010). Dividing by a spread that widens as Bitcoin grows keeps the extremes of different cycles on one scale, and because the window only reaches back from each day, no point is computed with prices from its future.",
      "The tops of 2011, 2013, 2017 and early 2021 all printed above 7 (10.7 in April 2013, 10.1 in December 2017, 7.2 in February 2021); the November 2021 high reached only 3.5 and the December 2024 one 3.4, so the later tops have come in lower. Readings below 0 marked the deep-value zones of 2011, 2015, 2018 and 2022, when market cap sat under the aggregate cost basis. It's slower and steadier than price-based oscillators because realized cap only moves when coins actually change hands.",
    ],
  },
  {
    slug: "nupl",
    title: "NUPL",
    category: "On-Chain",
    scope: "btc",
    description: "Net unrealized profit/loss: the share of market cap that is unrealized gain.",
    explanation: [
      "NUPL is (market cap − realized cap) ÷ market cap: the fraction of Bitcoin's value that exists as paper profit. At 0.75, three quarters of the market cap is unrealized gain (historic euphoria); below 0, the market in aggregate holds at a loss (historic capitulation).",
      "The classic band labels — belief above 0.5, optimism 0.25–0.5, hope/fear around 0–0.25, capitulation below 0 — map cleanly onto past cycles. NUPL is algebraically 1 − 1/MVRV, so the two charts always agree; NUPL just reads more intuitively as \"percent of the market that is profit.\"",
    ],
  },
  {
    slug: "puell-multiple",
    title: "Puell Multiple",
    category: "On-Chain",
    scope: "btc",
    description: "Daily issuance value divided by its 365-day moving average.",
    explanation: [
      "The Puell Multiple measures miner revenue stress: the USD value of newly issued coins today versus its one-year average. High values mean mining is extraordinarily profitable (historically at cycle tops); low values mean miners earn far below trend (capitulation zones, where weak miners shut off).",
      "Sub-0.5 readings marked the 2015, 2018 and 2022 bottoms; readings above ~4 flagged tops. Halvings mechanically cut the numerator in half, which is why each halving briefly craters the multiple — the market has historically re-rated price upward over the following year, restoring it.",
    ],
  },
  {
    slug: "stock-to-flow",
    title: "Stock to Flow (S2F)",
    category: "On-Chain",
    scope: "btc",
    description: "Current supply divided by annualized issuance — Bitcoin's scarcity ratio.",
    explanation: [
      "Stock-to-flow divides what exists (supply) by what's produced per year (flow). Each halving doubles the ratio in one step — the staircase in the line. Bitcoin's S2F now exceeds 100, i.e. over a century of current production to replicate the existing supply, putting it beyond gold (~60).",
      "The infamous S2F price model (scarcity → price power law) overshot badly after 2021 and is widely considered broken; we chart the ratio itself, which is just arithmetic fact, alongside price for context — scarcity rises on schedule regardless of what price does with it.",
    ],
  },
  {
    slug: "issuance",
    title: "Supply Issued & Inflation",
    category: "On-Chain",
    scope: "btc",
    description: "Daily issuance in USD and the annualized supply inflation rate.",
    explanation: [
      "Two views of new supply: the dollar value of coins issued each day (what miners can sell), and the annualized inflation rate of the supply. Bitcoin's inflation is now ~0.8%/yr — below gold's and most fiat targets — and halves again every four years.",
      "The issuance line in USD is what actually pressures price: it's the daily sell-side flow the market must absorb at worst. Post-2024-halving it runs around $20–30M/day — down from over $50M equivalent at the 2021 cycle's rate.",
    ],
  },
  {
    slug: "supply-eth-btc",
    title: "Ethereum Supply Dynamics vs Bitcoin",
    category: "On-Chain",
    scope: "btc",
    description: "Circulating supply of ETH and BTC over time.",
    explanation: [
      "BTC's supply follows a fixed asymptote toward 21M — the smooth flattening curve. ETH's is policy-driven: fast early inflation, slowed by successive issuance cuts, then post-Merge (Sep 2022) burn mechanics that made it roughly flat and at times deflationary.",
      "The contrast is the point: one asset's monetary policy is an algorithm frozen in 2009; the other's is an evolving social agreement. Both charts are plain supply counts — no USD anywhere.",
    ],
  },
  {
    slug: "address-activity",
    title: "Address Activity",
    category: "On-Chain",
    scope: "btc",
    description: "Daily count of unique active addresses on Bitcoin and Ethereum.",
    explanation: [
      "Active addresses are the closest thing to a daily-users metric that a public ledger offers — every address that sent or received that day. It's a network-usage pulse independent of price.",
      "Divergences are the signal: usage holding firm through a price crash (2019, 2023) has marked durable bottoms, while price rallying on flat activity is the on-chain version of low-volume rallies. Caveats: one entity can control thousands of addresses, and exchange batching distorts levels — trends matter, absolutes don't.",
    ],
  },
  {
    slug: "transfer-count-statistics",
    title: "Transfer Count Statistics",
    category: "On-Chain",
    scope: "btc",
    description: "Daily on-chain transactions and value-transfer counts for Bitcoin.",
    explanation: [
      "Two counts: total transactions (every on-chain operation) and transfers (those that actually moved value between distinct parties). The gap between them reflects batching, consolidation, and protocol overhead like inscriptions.",
      "Throughput on Bitcoin's base layer is capacity-bound (~300–700k tx/day), so this chart saturates rather than trends — spikes above the band usually mean fee events (2017, 2023 inscriptions), while collapses mark demand droughts.",
    ],
  },
  {
    slug: "transaction-fees",
    title: "Transaction Fees",
    category: "On-Chain",
    scope: "btc",
    description: "Total daily fees paid on Bitcoin and Ethereum, in USD.",
    explanation: [
      "Fees are the purest demand signal a chain has: what users actually pay for block space. Log scale, because fee days range from thousands of dollars to the $70M+ frenzy days of 2017 and 2021.",
      "The two chains tell different stories: Bitcoin fees spike episodically (bull manias, inscription waves) on an otherwise low base; Ethereum's fee floor is structurally higher from DeFi/NFT activity but has fallen an order of magnitude since L2s absorbed volume. Fee droughts historically coincide with bear-market apathy phases.",
    ],
  },
  {
    slug: "hash-rate",
    title: "Hash Rate",
    category: "Mining",
    scope: "btc",
    description: "The Bitcoin network's total mining computation rate.",
    explanation: [
      "Hash rate is the physical security budget of Bitcoin — the aggregate computation racing to produce blocks, now above 1,000 EH/s (a billion terahashes per second). Log scale: it has grown ~15 orders of magnitude since 2009.",
      "Hash rate follows price with a lag (mining investment chases profitability) but falls far more reluctantly — hardware, once bought, keeps running until it's unprofitable at the margin. Sustained hash-rate declines are rare and mark genuine miner capitulation events.",
    ],
  },
  {
    slug: "hash-ribbons",
    title: "Hash Ribbons",
    category: "Mining",
    scope: "btc",
    description: "30d vs 60d moving averages of hash rate; crossovers mark miner capitulation and recovery.",
    explanation: [
      "When the 30-day average of hash rate drops below the 60-day, miners are switching off at scale — capitulation. When it crosses back above, the weakest miners are gone and the survivors are healthy — recovery. The recovery cross is the famous buy signal.",
      "The logic is Darwinian: miner capitulation clusters near price bottoms because miners are the market's most informed forced sellers; when even they stop capitulating, sell pressure exhausts. The signal fired well in 2019, 2020, and post-China-ban 2021; like all rare signals, it has few data points.",
    ],
  },
  {
    slug: "hash-over-price",
    title: "Hash Rate / Price",
    category: "Mining",
    scope: "btc",
    description: "Hash rate divided by price — mining effort per dollar of Bitcoin.",
    explanation: [
      "This ratio asks how much security the network provides per dollar of price. Rising ratio means hash rate is outgrowing price (mining margins compressing); falling means price is outrunning the miners.",
      "Extremes are contrarian markers: ratio peaks (maximum mining effort per dollar) have coincided with price bottoms — hash rate held up while price collapsed — and troughs with manias where price sprinted ahead of infrastructure.",
    ],
  },
  {
    slug: "miner-revenue",
    title: "Miner Revenue",
    category: "Mining",
    scope: "btc",
    description: "Total daily miner income: block subsidies plus transaction fees, in USD.",
    explanation: [
      "Everything miners earn per day. The subsidy portion halves every four years, so the long-term survival question for mining economics is whether fees grow into the gap — so far, fee share remains small outside congestion events.",
      "Miner revenue is also the market's most reliable structural sell pressure (miners pay electricity in fiat), which is why revenue extremes echo through price: the Puell Multiple and the thermocap ratios on this site are both built from this series.",
    ],
  },
  {
    slug: "mcap-thermocap",
    title: "MarketCap / ThermoCap (MCTC)",
    category: "Mining",
    scope: "btc",
    description: "Market cap divided by cumulative all-time miner revenue.",
    explanation: [
      "Thermocap is every dollar ever paid to miners — the cumulative security spend, a proxy for total resources sunk into producing Bitcoin. MCTC asks: how many times over does the market value the network versus what it cost to secure it?",
      "Tops have historically stretched MCTC into the 30s+ (2013 far higher); bear bottoms compressed it toward single digits. Because thermocap only ever grows, the ratio has a natural downtrend across epochs — compare against recent cycles, not 2011.",
    ],
  },
  {
    slug: "rcap-thermocap",
    title: "RealizedCap / ThermoCap (RCTC)",
    category: "Mining",
    scope: "btc",
    description: "Realized cap divided by cumulative miner revenue.",
    explanation: [
      "The steadier sibling of MCTC: realized cap (the market's cost basis) over thermocap (the security spend). Because both numerator and denominator move slowly, RCTC filters out price noise and shows the structural relationship between capital stored in Bitcoin and capital spent securing it.",
      "Rising RCTC means holders' aggregate cost basis is compounding faster than mining expenditure — long-term adoption outpacing security cost. Its cycle swings are gentle; sharp moves are rare and worth attention.",
    ],
  },
  {
    slug: "block",
    title: "Block Statistics",
    category: "Mining",
    scope: "btc",
    description: "Daily block count and average block size.",
    explanation: [
      "Block count per day hovers around 144 (one per ten minutes) with drift from difficulty lag — sustained deviations reveal hash rate shocks between difficulty adjustments. Average block size shows how full blocks run.",
      "Block size tells the demand story in slow motion: the climb to the 1MB wall (2016-17), SegWit's effective-size relief, and the 2023+ inscription era pinning blocks near capacity. Full blocks plus rising fees = real block-space demand.",
    ],
  },
  {
    slug: "exchange-supply",
    title: "Supply Held By Exchanges",
    category: "Exchanges",
    scope: "btc",
    description: "Coins held on exchange addresses that Coin Metrics tracks, for BTC and ETH.",
    explanation: [
      "Coins on exchanges are sellable inventory; coins withdrawn to self-custody are, statistically, being shelved. The multi-year decline in exchange balances since 2020 is one of the strongest structural bull arguments on-chain analysts cite.",
      "Caveats matter here: this counts only exchanges Coin Metrics identifies (coverage grows over time, inflating early-history comparisons), and custody arrangements (ETFs!) blur the self-custody signal. Directional trends over months are meaningful; day wiggles are not.",
    ],
  },
  {
    slug: "exchange-flow",
    title: "Supply Flow To Exchanges",
    category: "Exchanges",
    scope: "btc",
    description: "Daily USD value flowing into and out of tracked exchanges, with the net.",
    explanation: [
      "Inflows are potential sell pressure arriving; outflows are coins leaving to custody. The net line below zero means more value left exchanges than arrived — the accumulation signature.",
      "Big single-day inflow spikes have preceded several violent sell-offs (they're visible before the June 2022 and FTX-era cascades), which is why exchange-flow alerts are a staple of on-chain trading desks. As with exchange supply, tracked-exchange coverage shapes the absolute numbers.",
    ],
  },
  {
    slug: "futures-open-interest",
    title: "Futures Open Interest",
    category: "Derivatives",
    scope: "btc",
    description: "Total value of outstanding BTC and ETH futures contracts on Binance.",
    explanation: [
      "Open interest is the total capital locked in unsettled futures — the amount of leverage in the system. Rising OI with rising price means new longs are driving the move; rising OI into falling price means shorts are pressing; collapsing OI is liquidation, the deleveraging event.",
      "OI extremes are fragility gauges: record OI means a crowded, liquidation-prone market where a small move cascades. Data note: Binance only exposes ~30 days retroactively, so this chart's history accumulates daily from July 2026 — it deepens the longer the site runs.",
    ],
  },
  {
    slug: "options-open-interest",
    title: "Options Open Interest",
    category: "Derivatives",
    scope: "btc",
    description: "Notional value of outstanding BTC and ETH options on Deribit.",
    explanation: [
      "Deribit clears the large majority of crypto options; this is the notional value of all its outstanding contracts. Options OI clusters around monthly and quarterly expiries — the sawtooth as big expiries roll off is normal, not a signal.",
      "Options flows increasingly drive spot around expiry (max-pain gravitation, dealer hedging), which is why the absolute level matters: BTC options at ~$22B notional means the tail wags the dog more than in past cycles. Snapshot-based series — history accumulates daily from July 2026.",
    ],
  },
  {
    slug: "long-short-ratios",
    title: "Long/Short Ratios",
    category: "Derivatives",
    scope: "btc",
    description: "Who's positioned long vs short on Binance futures — the biggest traders and the whole crowd.",
    explanation: [
      "Three views of positioning: top traders by account count, top traders by position size, and the entire exchange. Above 1.0, more longs than shorts. The gap between the top-position and global lines is the smart-money-vs-crowd divergence.",
      "The classic contrarian read: retail (global) crowding heavily long into a falling market marks capitulation fuel — their liquidations become the cascade. Top-position traders leaning opposite the crowd have historically been the better-informed side. Accumulating since July 2026 (Binance exposes 30 days).",
    ],
  },
  {
    slug: "long-short-percent",
    title: "Long/Short Percentages",
    category: "Derivatives",
    scope: "btc",
    description: "The share of top-trader accounts positioned long vs short.",
    explanation: [
      "The same top-trader data as the ratios chart, expressed as percentages that always sum to 100 — easier to read at a glance: 64% long means nearly two-thirds of Binance's biggest accounts are positioned for upside.",
      "Extreme one-sidedness (75%+ either way) is the fragile state — when that many traders share a position, the exit is crowded. Persistent moderate long bias is the historical norm (crypto natives skew long); deviations from that norm carry the signal.",
    ],
  },
  {
    slug: "wikipedia-page-views",
    title: "Wikipedia Page Views",
    category: "Social",
    scope: "btc",
    description: "Daily Wikipedia page views for Bitcoin, Ethereum, Cryptocurrency, and Blockchain.",
    explanation: [
      "Wikipedia lookups are the purest measure of fresh retail curiosity: people who need the encyclopedia article are, definitionally, newcomers. Log scale, since mania days run 100× the baseline.",
      "The peaks are cycle markers: Bitcoin's all-time attention spike was December 8, 2017 (345k views in one day); the 2021 cycle peaked lower on Bitcoin but higher on Ethereum — retail's second wave arrived alt-first. Today's readings near baseline say this drawdown is happening without public attention, historically an accumulation-phase trait.",
    ],
  },
  {
    slug: "fear-greed-index",
    title: "Fear & Greed Index",
    category: "Sentiment",
    scope: "global",
    description: "The full price history, painted by each day's crypto Fear & Greed reading.",
    explanation: [
      "The Fear & Greed Index (published daily by alternative.me since 2018) blends volatility, momentum, social media activity, dominance, and survey data into a 0–100 sentiment score: 0 is extreme fear, 100 is extreme greed. Here it's painted onto the price line — red stretches are fearful markets, green stretches greedy ones.",
      "The contrarian reading is the useful one: extreme fear has historically clustered near local and cycle bottoms (when buying felt impossible), and extreme greed near tops. It agrees with the risk metric surprisingly often despite measuring completely different inputs — sentiment versus valuation.",
      "Grey price history before February 2018 predates the index. Sentiment is fast and noisy — treat single-day readings as weather, multi-week extremes as climate.",
    ],
  },
  {
    slug: "risk-dashboard",
    title: "Risk Dashboard",
    category: "Risk",
    scope: "global",
    description: "A grouped crypto risk summary (price and on-chain metrics) plus current risk, momentum and cycle position for every tracked asset.",
    explanation: [
      "The top of the page rolls the site's 0–1 crypto risk readings into groups. Price metrics averages Bitcoin's risk metric and the total crypto market cap's position against its long-run trendline. On-chain metrics averages the five inputs of the on-chain risk composite: MVRV, MVRV-Z, the Puell Multiple, market cap ÷ thermocap and fees as a share of miner revenue. Each group is the plain mean of its inputs, and the summary is the plain mean of the groups that have data; nothing is re-normalised. The table shows each input now, a month ago, a year ago and four years ago. A social group (search interest, app-store rank, YouTube and X activity) is listed but empty: none of those inputs has free history, so the summary currently averages two groups rather than three.",
      "Below it, every tracked asset gets the same treatment BTC does: price over its 350-day average, scaled by that asset's own lowest and highest history, with constants set by asset class. The table sorts by market cap and adds 24h/30d/1y returns, the Mayer Multiple, and whether price sits above its 20-week SMA (the bull-market line).",
      "This is the screen for relative positioning: which majors are stretched, which are washed out, and whether risk is broadly synchronized (macro-driven markets) or dispersed (rotation markets). Assets marked * have under two years of history — their low and high come from a single partial cycle, so read those risk values loosely.",
    ],
  },
  {
    slug: "equity-risk-dashboard",
    title: "Equity Risk Dashboard",
    category: "Risk",
    scope: "global",
    description: "Current risk, momentum and drawdown position across every tracked stock and index.",
    explanation: [
      "Every tracked stock and index gets the same treatment Bitcoin does: price over its 350-day average, scaled by that asset's own lowest and highest history (the equity form, with an age weight of 0.1 and an output power of 1.25). The table adds 24h/30d/1y returns, the 30-day return relative to each asset's benchmark, the Mayer Multiple (price over the 200-day SMA), and whether price sits above its 20-week SMA — computed over 100 trading days, since these markets trade about 252 days a year.",
      "The grouping is by sector — big tech, semiconductors, AI infrastructure and power, indices — because that is how equity risk clusters: a semiconductor sell-off reprices every name in that row at once. Risk dispersed across sectors is a rotation market; risk uniformly high or low across the board is a macro market, the same read the crypto dashboard offers.",
      "Calibration caveat: the low and high are taken per asset, so 0.9 means \"close to the most extended that stock has ever been against its own 350-day average\", and a company in a secular re-rating can stay there for years. Only the S&P 500 form was checked against ITC's published values. Names marked * have under two years of history — their extremes come from a fragment — and companies that changed shape through a spin-off or SPAC listing (Vertiv, GE Vernova, Constellation Energy) start their series at the relevant listing date.",
    ],
  },
  {
    slug: "dominance",
    title: "Dominance",
    category: "Market Cap",
    scope: "global",
    description:
      "BTC and ETH market cap as a share of the total crypto market cap, with toggles for BTC dominance ex-stablecoins, USDT dominance and stablecoin dominance.",
    explanation: [
      "Dominance is an asset's market cap divided by the whole market's. BTC dominance is the market's risk dial: money rotates from BTC into alts as cycles heat up (dominance falls) and flees back to BTC, or out of crypto entirely, in fear (dominance rises). The classic pattern is dominance peaking near bear-market bottoms and troughing in alt-season manias.",
      "Stablecoins complicate the reading. When holders sell coins for dollars without leaving crypto, the stablecoin share of the market grows and every other dominance falls, including Bitcoin's, even though nobody rotated into alts. BTC dominance ex-stablecoins removes them from the denominator and asks only how Bitcoin is doing against other volatile assets; it is the cleaner rotation gauge. USDT dominance and total stablecoin dominance show the other side of the same trade: they rise when the market de-risks into dollars and fall when those dollars are put back to work, which makes them move inversely to crypto prices.",
      "The denominator is the 150 largest coins by circulating market cap (Coin Metrics' free-float estimates, re-ranked daily, with stablecoins and wrapped or staked copies such as WBTC and stETH left out so nothing is counted twice) plus the whole stablecoin market (DefiLlama's aggregate). That lands within a few tenths of a point of whole-market data sets today; coins below the top 150 add well under 1% of the total. Circulating estimates start in mid-2019, so the 2018–19 values are backcast from each coin's price and its first estimated supply, and the years before August 2018 use the registry coins scaled up to the wider universe. A coin whose data stops for a few days is carried at its last market cap for up to two weeks, so a feed outage doesn't step the series.",
    ],
  },
  {
    slug: "btc-usdt-dominance",
    title: "BTC Price ÷ USDT Dominance",
    category: "Market Cap",
    scope: "global",
    description: "Bitcoin's price divided by Tether's share of the crypto market: a single line for risk appetite.",
    explanation: [
      "The line is Bitcoin's dollar price divided by USDT dominance (Tether's market cap as a percentage of the total crypto market cap), on a log scale, with USDT dominance itself on the left axis. The two inputs usually move in opposite directions. In a sell-off BTC falls while holders park the proceeds in Tether, so USDT dominance rises, and the ratio falls faster than price alone. In a recovery both effects reverse. The ratio is therefore a sharper picture of risk-on versus risk-off than either input.",
      "The useful reads are levels and structure: whether the ratio holds the area of its prior lows or breaks below it, and how today's level compares with the same point in earlier bear markets. Because both inputs feed it, a break can come from price falling or from Tether's share rising while price is flat, so check which one did the work before drawing conclusions.",
      "Tether's supply has grown structurally for a decade, which pushes USDT dominance up over time and drags the ratio down. That makes comparisons across cycles approximate: a level that marked a low in 2018 does not have to mark one now. The series starts in 2015, once USDT's share is large enough for the ratio to mean something; it uses the same total market cap as the dominance chart (top 150 coins plus all stablecoins) as the denominator.",
    ],
  },
  {
    slug: "flippening-index",
    title: "Flippening Index",
    category: "Market Cap",
    scope: "global",
    description: "Ethereum's market cap divided by Bitcoin's: the flippening is this ratio crossing 1.0.",
    explanation: [
      "The flippening is the scenario in which Ethereum's market cap overtakes Bitcoin's. The index is simply ETH market cap ÷ BTC market cap, drawn on a log scale with the flip marked at 1.0, and the tiles give today's reading, the record and the ETH gain that would close the gap with Bitcoin's market cap held where it is (1 ÷ index − 1).",
      "It has come close once. In June 2017, at the height of the ICO boom, the index reached 0.82, and it was still 0.65 in February 2018. The 2021 cycle peaked lower, at about 0.55 in December 2021, and every high since has been lower again: about 0.37 in January 2024 and about 0.26 in August 2025. A falling series of highs says the market has been pricing ETH less as a challenger to Bitcoin and more as the largest altcoin.",
      "This is a market-cap ratio, not the ETH/BTC price ratio traders quote (roughly 0.02 to 0.15 over the same years, about a sixth of the index because ETH has about six times as many coins). The two move together, but the market-cap version also carries the difference in supply growth: ETH's supply grew quickly before 2022 and has been roughly flat since, while Bitcoin's issuance keeps falling at each halving.",
    ],
  },
  {
    slug: "market-cap-logarithmic-regression",
    title: "Total Crypto Market Cap & Trendline",
    category: "Market Cap",
    scope: "global",
    description: "Aggregate crypto market cap against a log-log regression trendline counted from Bitcoin's genesis block.",
    explanation: [
      "The total market cap of the tracked assets (log scale) with a long-run trendline. The trendline is an ordinary least-squares fit of the log of market cap against the log of days since Bitcoin's genesis block on 3 January 2009, using every day with equal weight. Counting time from genesis rather than from the first row of data is what bends the line: each year adds a smaller share to the elapsed time, so the trend's growth rate falls over time, which is the diminishing-returns shape the market has followed. The outer lines are the 15th and 85th percentiles of the distance from the trend, drawn parallel to it on the log scale.",
      "The tracked aggregate starts in 2014. To let the fit see the 2011 and 2013 cycles, Bitcoin's own market cap stands in for the total from January 2011 to the end of 2013, when Bitcoin was over 90% of the whole market; that stretch is drawn as a thinner line. Total market cap is a better cycle gauge than Bitcoin's price alone because it absorbs rotation, though early history undercounts the then-fragmented long tail of coins.",
    ],
  },
  {
    slug: "market-cap-vs-fair-value",
    title: "Total Crypto Valuation vs. Trendline",
    category: "Market Cap",
    scope: "global",
    description: "Total market cap divided by its long-run trendline, and the same extension as a 0–1 risk.",
    explanation: [
      "This is the trendline chart flattened into a single oscillator: the total market cap divided by the regression trendline from the companion chart. 1.0 means the market sits exactly on trend, 2.0 at double it, 0.5 at half. Cycle tops have pushed the ratio far above 1 (about 10× in January 2018 and 4× in November 2021) and bear-market lows well below it.",
      "The lower panel turns the extension into a 0–1 risk: the log of the ratio placed between the lowest and the highest values it has taken since 2011, so 0 is the furthest below trend the market has been and 1 the furthest above. Because the range uses the whole history, a new record low or high rescales every past date. Late 2026 set a new record low, with the market at about a third of the trendline, so the risk reads near 0.",
    ],
  },
  {
    slug: "altcoin-market-capitalizations",
    title: "Altcoin Market Capitalizations",
    category: "Market Cap",
    scope: "global",
    description:
      "What the market is worth once Bitcoin is removed (and then Ethereum and stablecoins too), plus altcoin and ETH market cap as ratios to BTC.",
    explanation: [
      "Two views of the market without its anchor: total minus BTC (everything that isn't Bitcoin), and total minus BTC, ETH, and stablecoins (the speculative long tail). Log scale. The second line is the purest alt-season gauge: stablecoins don't speculate and ETH half-behaves like a major, so what's left is the risk appetite frontier. Its cycles are more violent than BTC's in both directions — the same chart shape, amplified.",
      "The lower panel divides by Bitcoin's market cap instead. Altcoins ÷ BTC is the combined market cap of every non-stablecoin altcoin in the top 150, ETH included, per dollar of Bitcoin: it falls through Bitcoin-led phases and turns up when capital rotates down the risk curve, so past alt seasons started near the low end of its range rather than the middle. The USDC toggle adds USDC to the altcoin side, as altcoin indices that keep some stablecoins in their total do; the gap between the two lines is how much of the level depends on that choice. ETH ÷ BTC market cap is the two majors' relative size. It has moved between recurring range highs and lows for most of its history, and long stays near the lows (2019, 2025) came while Bitcoin led the market.",
      "Levels depend on the universe. Ours is the 150 largest coins by circulating market cap, with stablecoins and wrapped or staked copies of other coins left out, so the altcoin side misses only the smallest tail; the ratio still differs from indices that treat stablecoins differently (TOTAL2 or TOTAL3 minus USDT, for example), so compare today's value with its own history before borrowing thresholds quoted for other data sets.",
    ],
  },
  {
    slug: "stablecoin-market-cap",
    title: "Total Stablecoin Market Cap",
    category: "Market Cap",
    scope: "global",
    description: "Market cap of every stablecoin combined, with USDT and USDC broken out and 30- and 90-day changes.",
    explanation: [
      "The area is the combined market cap of every stablecoin DefiLlama tracks, across all chains and all pegs, valued in dollars; USDT and USDC, the two largest, are drawn as lines. Before mid-2020 DefiLlama misses most early Tether issuance, so for those years the series uses the sum of the tracked USDT, USDC and DAI market caps whenever it is larger. The panel below gives the total's change over the trailing 30 and 90 days.",
      "Stablecoins are the dollars already inside crypto. The total grows when new money arrives (issuers mint against fresh deposits) and shrinks only when holders redeem and take the money out, so it measures capital entering or leaving the asset class rather than rotation within it. Every sustained advance has come with a rising total, and the long contractions (late 2018, most of 2022 and 2023) lined up with bear markets. The swing lows matter: a total that holds above its previous lows while prices fall says the money is waiting on the sidelines, and one that breaks below them says the money is leaving.",
      "Supply is not buying pressure. Newly minted coins can sit in an exchange's treasury for weeks, and growth on one chain can be a migration from another. The total also includes yield-bearing and synthetic dollars whose supply follows interest-rate spreads as much as risk appetite. Read it alongside the Stablecoin Supply Ratio, which sets this pool against Bitcoin's market cap.",
    ],
  },
  {
    slug: "ssr",
    title: "Stablecoin Supply Ratio (SSR)",
    category: "Market Cap",
    scope: "global",
    description: "Bitcoin market cap divided by the aggregate stablecoin market cap.",
    explanation: [
      "SSR compares Bitcoin's market cap to the combined market cap of every stablecoin (DefiLlama's aggregate, falling back to the tracked USDT, USDC and DAI where DefiLlama's early history is thinner). Stablecoins are the market's dry powder — capital parked on-exchange, one click from buying.",
      "Low SSR means stablecoin buying power is large relative to Bitcoin — historically a supportive setup — while high SSR means little sideline capital remains relative to BTC's size. The metric trends structurally downward as stablecoins grow, so compare against the recent regime rather than 2018 levels.",
    ],
  },
  {
    slug: "altcoin-season-index",
    title: "Altcoin Season Index",
    category: "Returns",
    scope: "global",
    description: "The share of the top 50 coins outperforming Bitcoin over the trailing 90 days.",
    explanation: [
      "For each day, the index asks: of the 50 largest coins by circulating market cap that day, what fraction beat Bitcoin's return over the previous 90 days? Bitcoin counts toward the 50 but is not compared with itself; stablecoins, wrapped or staked copies of other coins and gold tokens are left out before ranking, and a coin with no price 90 days earlier sits the day out, so the denominator is usually 46–49. Above 75 is conventionally \"altcoin season\"; below 25 is \"Bitcoin season.\"",
      "Alt seasons are the euphoric late phase of bull markets — capital rotating down the risk curve — and they historically cluster just before cycle tops, which makes this as much a warning gauge as a celebration. Membership is decided on each day, so a coin that pumped its way into the top 50 is counted while it is there; a list fixed at today's top 50 would bias the history toward coins that survived.",
    ],
  },
  {
    slug: "inflation-yoy",
    title: "Inflation YoY",
    category: "Macro",
    scope: "global",
    description: "US CPI, core CPI, PCE and core PCE, year-over-year, with recessions shaded.",
    explanation: [
      "Headline CPI includes everything; core strips food and energy to show the underlying trend. Both are year-over-year changes in the official index — the number that sets the policy weather for every risk asset.",
      "PCE is the Commerce Department's measure of the same thing, and core PCE is the series the Fed's 2% target is actually written against. PCE weights come from what households spend rather than a survey basket, so shelter counts for less and healthcare paid by employers and government counts for more. PCE usually runs a few tenths below CPI; when the two diverge sharply, it is usually shelter or medical prices pulling them apart.",
      "The 2021–2023 spike to 9% and its aftermath created the QT regime that defined crypto's last bear market. Inflation returning toward 2% is what allows easing, which is why this unglamorous chart sits upstream of most charts on this site. Grey bands are NBER recessions: inflation tends to peak late in an expansion and fall hardest during and just after a recession.",
    ],
  },
  {
    slug: "oil",
    title: "Crude Oil & BTC Priced in Oil",
    category: "Macro",
    scope: "global",
    description: "WTI crude oil since 1986, and Bitcoin measured in barrels of oil.",
    explanation: [
      "The top panel is the West Texas Intermediate spot price in dollars per barrel (FRED series DCOILWTICO), with NBER recessions shaded. Oil is the most direct input into headline inflation: an energy spike lifts CPI within a month or two, pushes inflation expectations and long yields up, and squeezes consumers, which is why several post-war recessions began just after an oil shock (1990, 2008).",
      "The bottom panel divides Bitcoin's price by the oil price, so it reads as how many barrels one BTC buys. Pricing an asset in a commodity rather than in dollars removes the currency from the comparison: if BTC rises in dollars but falls in barrels, the rally was mostly dollar weakness or inflation, not real gains. A falling line also means energy is outperforming Bitcoin, which tends to happen when inflation, not liquidity, is driving markets.",
      "The note under the chart gives the year-to-date change of both and of the ratio. WTI printed −$37 on 20 April 2020, when storage at the delivery point ran out; that day has no ratio and shows as a gap. FRED's spot series updates several days behind the futures market.",
    ],
  },
  {
    slug: "money-supply",
    title: "M1 / M2 Money Supply",
    category: "Macro",
    scope: "global",
    description: "US money supply since 1959, log scale.",
    explanation: [
      "M1 is money you can spend now (currency + checking); M2 adds savings and money-market funds. The log scale shows six decades of monetary expansion — including the unprecedented 2020 vertical, when M2 grew ~25% in a year.",
      "Bitcoin's entire pitch is legible against this backdrop: a fixed-supply asset priced in an expanding unit. The 2022–2023 stretch was the first meaningful M2 *contraction* since the 1940s — precisely the crypto bear — before growth resumed.",
    ],
  },
  {
    slug: "btc-vs-m1",
    title: "BTC vs. Money Supply",
    category: "Macro",
    scope: "btc",
    description: "Bitcoin's price divided by US M1 and M2 — Bitcoin measured against the stock of dollars.",
    explanation: [
      "Both lines divide Bitcoin's dollar price by a measure of US money supply in trillions of dollars, so they rise only when Bitcoin outgrows the money stock. Dividing out monetary expansion answers a narrower question than the price chart does: how much of Bitcoin's rise was more dollars chasing a fixed supply, and how much was Bitcoin gaining ground on them.",
      "Read the M2 line for the long history. M1 has a break in May 2020 (marked): the Fed reclassified savings deposits as transaction accounts, and M1 jumped from about $4.8 trillion to $16 trillion in one month with no change in actual money. BTC ÷ M1 drops by about 70% that month for purely definitional reasons, so only compare M1 readings on the same side of 2020.",
      "On a log scale the ratio has kept Bitcoin's cycle shape: bull markets add far more than the money supply grows and bear markets give a large share back. Money supply moves a few percent a year, so over any single cycle this chart looks much like the price chart; the gap shows over a decade: M2 grew about 1.8× from 2016 to 2026, and that much is taken out of the price.",
    ],
  },
  {
    slug: "fed-liquidity",
    title: "Fed Balance Sheet & ON RRP",
    category: "Macro",
    scope: "global",
    description: "Fed total assets alongside the overnight reverse repo facility.",
    explanation: [
      "Two plumbing gauges: the Fed's total assets (the QE/QT dial) and the overnight reverse repo facility, where money-market funds park excess cash. RRP drained from $2.5T to near zero through 2023–24 — a drain that quietly offset QT and cushioned markets.",
      "Net-liquidity thinking (balance sheet minus RRP and the Treasury's account) is why 2023 equities rallied through QT. With RRP empty, QT bites directly — and its end, visible in the balance sheet flattening, is the regime change the QT chart tracks against BTC.",
    ],
  },
  {
    slug: "global-net-liquidity",
    title: "Global Net Liquidity",
    category: "Macro",
    scope: "global",
    description:
      "Fed balance sheet minus the Treasury General Account and reverse repo, plus the ECB, BoJ, People's Bank of China and Bank of England balance sheets in dollars, against Bitcoin.",
    explanation: [
      "US net liquidity is the Fed's total assets (WALCL) minus the Treasury General Account (WTREGEN, the government's cash at the Fed) minus the overnight reverse repo facility (RRPONTSYD). Money sitting in the TGA or parked at the RRP is on the Fed's balance sheet but is not available to markets, so subtracting both gives a better read of the reserves actually circulating than the balance sheet alone. The global line adds the total assets of the Eurosystem (ECBASSETSW), the Bank of Japan (JPNASSETS), the People's Bank of China and the Bank of England, each converted to dollars at the daily exchange rate. The Chinese and British balance sheets come from the Bank for International Settlements' central-bank total assets dataset, which publishes them monthly in local currency.",
      "Every input is taken as of the Fed's weekly Wednesday reporting date. The BoJ, PBoC and BoE report monthly; each month's figure counts from the end of that month and carries forward until the next print, so the latest PBoC and BoE values are usually one to two months old. Converting to dollars means currency moves change the global total even when no central bank does anything: a 10% drop in the yen shrinks the BoJ's contribution by about 10%, which is why a rising dollar reads as falling liquidity. The third panel shows each central bank's assets in dollars so you can see which one moved the total.",
      "Bitcoin is drawn on the left log axis (toggle the S&P 500 in the legend). Liquidity's rise from 2020 to a peak near $31 trillion in late 2021 and the drawdown through 2022 line up with the last crypto cycle; the second panel shows the year-over-year change, which is where turning points appear first. The relationship is loose week to week and has held better at the scale of a cycle. Grey bands are NBER recessions.",
    ],
  },
  {
    slug: "yield-curves",
    title: "Treasury Yield Spreads",
    category: "Macro",
    scope: "global",
    description: "The 10y−2y and 10y−3m Treasury spreads — the recession signal.",
    explanation: [
      "When short rates exceed long rates (spread below zero), the curve is inverted: markets expect rate cuts ahead, historically because a recession forces them. Inversion has preceded every US recession for half a century.",
      "The nuance the chart shows: recessions (grey bands) historically start not at inversion but at the re-steepening — when the spread races back above zero as the Fed cuts into weakness. For crypto, the steepening phase has coincided with the liquidity turns that end bear markets.",
    ],
  },
  {
    slug: "ten-year-yield",
    title: "10-Year Treasury Yield",
    category: "Macro",
    scope: "global",
    description: "The 10-year and 2-year Treasury yields since 1962, with the Nasdaq-100 (and optionally Bitcoin) overlaid.",
    explanation: [
      "The 10-year Treasury yield (DGS10) is the rate the rest of the financial system prices off: mortgages, corporate bonds, and the discount rate applied to every stock's future earnings. The 2-year (DGS2) mostly tracks where the market expects the Fed to set short rates over the next two years, so the gap between the two lines is the yield curve shown on the spread chart.",
      "The Nasdaq-100 is overlaid on a log scale (left axis) because long-duration growth stocks are the assets most sensitive to the 10-year: their value sits in earnings far in the future, which a higher discount rate shrinks the most. The 2022 bear market in tech was largely the 10-year moving from 1.5% to over 4%. Bitcoin is in the legend as an optional overlay.",
      "The pattern to look for is the yield turning down near equity lows: falling long yields ease financial conditions and have marked the end of several sell-offs. Yields falling quickly at the same time as stocks, during a recession (grey bands), is the opposite case: a flight to safety. Which one it is depends on whether the 2-year is falling too because the market expects cuts.",
    ],
  },
  {
    slug: "fed-funds-rate",
    title: "Fed Funds Rate",
    category: "Macro",
    scope: "global",
    description:
      "The federal funds effective rate since 1954, with each hike and cut marked, the FOMC's median projection, and optional S&P 500 / BTC overlays.",
    explanation: [
      "The price of money itself. Every hiking and easing cycle since 1954 in one line — including the 2022 sprint from zero to 5%+, the fastest since Volcker, which repriced every asset on earth. The effective rate is a monthly average; the thinner line is the Fed's target at each month-end (the upper bound of the range since December 2008), and arrows mark each month the target moved: red down-arrows for hikes, green up-arrows for cuts, labelled from 1994 on (when the FOMC began announcing its decisions) where a move reverses the previous direction.",
      "The dashed line with dots is the median of the FOMC's own projections for the rate at the end of each coming year, from the latest Summary of Economic Projections, and the horizontal line is the median longer-run rate. Projections are revised every quarter and have often been wrong in both directions; they show what the committee intends now, not a forecast to trade on.",
      "Bitcoin has lived through one full hiking cycle, and the timing was clear: crypto's 2021 top arrived as hikes were priced in, the bottom as they peaked. The S&P 500 and BTC can be switched on in the legend (log scale, left axis) to compare each cycle's first cut or first hike with what risk assets did next. Grey bands are NBER recessions; the easing cycles that began in January 2001 and September 2007 came shortly before one and did not prevent it.",
    ],
  },
  {
    slug: "employment",
    title: "Unemployment & Payrolls",
    category: "Macro",
    scope: "global",
    description: "The unemployment rate and nonfarm payrolls, plus job openings per unemployed person, with recessions shaded.",
    explanation: [
      "The Fed's second mandate. Unemployment is a stair-stepper: it falls slowly for years and spikes fast in recessions — the spikes align with every recession since 1948 (grey bands).",
      "For markets the rule of thumb inverts intuition: deteriorating employment historically forces easing (good for liquidity-sensitive assets, eventually), while red-hot labor markets sustain tight policy. The Sahm rule — a 0.5pt rise in the 3-month average unemployment rate off its low of the prior year — is the classic recession trigger visible here.",
      "The second panel divides JOLTS job openings by the number of unemployed people, the labour-tightness gauge the Fed has leaned on since 2021. Above 1, there are more open jobs than people looking for one, and employers have to compete on wages; the ratio peaked at 2.0 in 2022. A fall back toward 1 cools wage growth without job losses, which is the soft landing; a fall below 1 with unemployment rising is how a slowdown looks in this data. JOLTS starts in December 2000.",
    ],
  },
  {
    slug: "gdp-and-debt",
    title: "GDP & Debt-to-GDP",
    category: "Macro",
    scope: "global",
    description: "Nominal US GDP and federal debt as a share of GDP.",
    explanation: [
      "Output and the leverage carried against it. Debt-to-GDP crossing 100% and staying there post-2020 is the fiscal backdrop for the \"debasement trade\" — the argument that deficits eventually force accommodative policy regardless of inflation.",
      "This is the slowest-moving chart on the site and the one underpinning the longest-horizon Bitcoin thesis: fixed-supply assets as insurance against fiscal dominance. Quarterly data; decades matter here, not months.",
    ],
  },
  {
    slug: "personal-income",
    title: "Personal Income & Saving Rate",
    category: "Macro",
    scope: "global",
    description: "Real personal income (ex transfers) and the personal saving rate.",
    explanation: [
      "Real income ex-transfers is the organic earning power of households — one of the four official recession-dating indicators. The saving rate shows what's left after spending: its 2020 spike to 30%+ (stimulus with nowhere to go) was the retail wave that flooded into markets, crypto included.",
      "A saving rate scraping historic lows alongside flat real income is the squeezed-consumer signature — historically late-cycle, and part of why discretionary risk appetite (the fuel of alt seasons) has been thin this cycle.",
    ],
  },
  {
    slug: "consumer-sentiment",
    title: "Consumer Sentiment (MCSI)",
    category: "Macro",
    scope: "global",
    description: "The University of Michigan consumer sentiment index since 1952.",
    explanation: [
      "Seven decades of how Americans feel about the economy. The 2022 print was the lowest in the survey's history — below both oil crises and 2008 — driven by inflation's unique power to sour sentiment.",
      "Sentiment is contrarian at extremes: historic lows have been better buying moments than selling ones, for equities and (in its short history) crypto alike. The interesting divergence is sentiment versus spending — people who feel terrible but keep spending have repeatedly postponed predicted recessions.",
    ],
  },
  {
    slug: "housing",
    title: "Housing Starts & New Home Sales",
    category: "Macro",
    scope: "global",
    description: "New residential construction and new single-family home sales.",
    explanation: [
      "Housing is the economy's most interest-rate-sensitive sector and its most reliable early-cycle indicator — starts roll over a year or more before recessions and trough before recoveries.",
      "The post-2022 freeze is textbook: 7% mortgages froze both construction and sales. Housing turning up while the Fed still holds tight would be the classic early-recovery divergence to watch for.",
    ],
  },
  {
    slug: "home-prices-and-mortgages",
    title: "House Prices & Mortgage Rates",
    category: "Macro",
    scope: "global",
    description: "Case-Shiller national home price index against the 30-year mortgage rate.",
    explanation: [
      "The affordability vice: prices (Case-Shiller, left) against the cost of financing them (30-year fixed, right). The 2022 anomaly — rates doubling while prices barely dipped — came from rate lock-in: nobody sells a 3% mortgage to buy a 7% one, so supply vanished alongside demand.",
      "For the macro picture, shelter is the stickiest large component of CPI, so this chart feeds the inflation chart with a ~12-month lag. Falling rates with resilient prices re-ignites the wealth effect; falling prices would be the deflationary tail risk.",
    ],
  },
  {
    slug: "bank-loans",
    title: "Bank Loans",
    category: "Macro",
    scope: "global",
    description: "Consumer, business, and real-estate loans at US commercial banks.",
    explanation: [
      "Credit creation is the economy's private money supply — most money is born as bank loans. Expanding credit is expansionary regardless of what the Fed does; contracting credit (rare — 2009, briefly 2023) is the true crunch signal.",
      "Composition matters: business lending leads investment cycles, consumer credit tracks household stress (watch it accelerate late-cycle as savings run out), and real-estate lending is the slow giant that broke in 2008.",
    ],
  },
  {
    slug: "nfci",
    title: "Financial Conditions (NFCI)",
    category: "Macro",
    scope: "global",
    description: "The Chicago Fed's National Financial Conditions Index — one number for how tight money is.",
    explanation: [
      "The NFCI compresses 105 indicators of risk, credit, and leverage into one weekly number: positive = tighter than average, negative = looser. It's the closest thing to a single dial for \"is the financial system easy or stressed?\"",
      "Spikes mark every crisis — 2008 dominating, March 2020 second. For crypto, the regime reading matters most: risk assets rally when conditions loosen (NFCI falling), and the index loosening during 2023's Fed tightening explained that year's \"impossible\" rally.",
    ],
  },
  {
    slug: "high-yield-spread",
    title: "High-Yield Credit Spread",
    category: "Macro",
    scope: "global",
    description: "The ICE BofA US high-yield option-adjusted spread: the extra yield junk bonds pay over Treasuries.",
    explanation: [
      "The high-yield spread is how much more a below-investment-grade company pays to borrow than the US government does for the same maturity, in percentage points (FRED series BAMLH0A0HYM2). It is the bond market's real-time price of default risk: it widens when lenders expect defaults or simply want out of risk, and tightens when credit is easy and investors reach for yield.",
      "Credit tends to move before equities at turning points. Spreads widening while stocks still rise is a classic late-cycle warning; a peak in spreads has often lined up with the equity low in a sell-off. Toggle the S&P 500 or Bitcoin in the legend to compare. Spreads below about 3% are historically tight, meaning lenders are charging little for risk; the 2001, 2008 and 2020 recessions pushed them to roughly 10–20%.",
      "FRED only distributes about the last three years of this index (from December 2023) under ICE's licence, so the chart cannot show the 2008 or 2020 spikes. For a long-history read of credit conditions, use the NFCI chart, whose credit sub-index goes back to 1971.",
    ],
  },
  {
    slug: "recession-risk",
    title: "Macro Recession Risk",
    category: "Macro",
    scope: "global",
    description:
      "A coincident 0–1 recession gauge from 1947: employment, national income and product, production and business, and the yield curve, weighted 1/1/1/0.2.",
    explanation: [
      "This gauge asks whether the US economy is in a recession now, not whether one is coming. It combines four categories of FRED data. Employment: job openings, quits, initial and continued jobless claims, and the 3-month average unemployment rate against its 24-month average. National income and product: real GDP, real GDI, real GNP, real GNI, real private investment, real imports and federal tax receipts, each as a year-over-year change. Production and business: industrial production, real manufacturing and trade sales, and business inventories, year over year. Interest rates: how far the 10y − 3m and 10y − 2y spreads are inverted (1 percentage point of inversion scores 1).",
      "Every input except the yield curve is turned into a 0–1 score by the same rule. A reading at or below its 90th percentile across non-recession months scores 0, so ordinary expansion noise stays at zero, and a reading as bad as the median peak the input reached inside past NBER recessions scores 1. Each category is the average of the inputs that exist that month (job openings and quits start in 2000, business inventories in 1992), and the headline is a weighted average with employment, income and production at 1 and interest rates at 0.2. The curve gets a low weight because it inverts a year or more before recessions start and is usually positive again by the time they arrive. Quarterly national-accounts data and monthly releases carry forward for up to four months until the next print.",
      "The result sits near 0 through expansions and peaked between about 0.5 and 1 in every recession since 1948 except the shallow 1990–91 one, which reached 0.36. In 2023 it rose to about 0.13, as real investment, imports and tax receipts fell year over year and the curve was deeply inverted, without a recession following. The calibration uses NBER's recession dates, which are only known in hindsight, so treat history as a fit rather than a forecast record. For signals that tend to move before a recession, see the leading recession signals chart. Grey bands are NBER recessions.",
    ],
  },
  {
    slug: "recession-risk-leading",
    title: "Leading Recession Signals",
    category: "Macro",
    scope: "global",
    description:
      "A transparent 0–1 gauge of four early-warning signals: yield-curve inversion, the Sahm rule, jobless claims and financial conditions.",
    explanation: [
      "Each month gets four scores between 0 and 1, and the composite is their plain average. Yield curve: the share of the last 12 months in which the 10-year minus 3-month spread averaged below zero (12 inverted months = 1). Sahm rule: the 3-month average unemployment rate minus its lowest 3-month average of the prior 12 months, divided by 0.5, so the textbook trigger scores 1. Jobless claims: the month's average initial claims against their lowest monthly average of the past year, where a 20% rise scores 1. Financial conditions: the month's average Chicago Fed NFCI divided by 0.5, with anything looser than average (below zero) scoring 0. Scores are capped at 0 and 1, and a month appears only once all four inputs have reported, so the series starts in 1982 and ends a month or two behind.",
      "This is a leading gauge, unlike the coincident macro recession risk: half its weight is on the yield curve and financial conditions, which deteriorate before output and jobs do. The thresholds are round numbers chosen in advance, not fitted to past recessions, and the weights are equal. On revised data, and counting from the first recession month in FRED's USREC series, it crossed 0.5 about ten months before the 1990 recession, one month before 2001, two months before 2008, and only once the 2020 recession had begun, since a pandemic gives no warning. It also crossed 0.5 in August–September 2023 and from May 2024 to January 2025, when the inverted curve and the Sahm trigger lined up and no recession followed. Treat a high reading as conditions that have preceded recessions, not a forecast.",
      "Expect it to be early, late or wrong around shocks and when a single input is distorted (the curve was inverted for two years with no recession). It uses revised data, so past readings look cleaner than they did in real time, especially the Sahm component. The second panel shows each component so you can see which one is driving the reading. Grey bands are NBER recessions.",
    ],
  },
  {
    slug: "liquidity-risk",
    title: "Liquidity Risk",
    category: "Macro",
    scope: "global",
    description:
      "A monthly 0–1 score of US liquidity conditions from the policy rate, Treasury yields, the dollar, the Fed's net liquidity and funding stress.",
    explanation: [
      "Five gauges of how tight money is, each scaled 0–1 between its loosest and tightest month since 2004. Policy rate: the effective fed funds rate. Yields: the 10-year Treasury yield. Dollar strength: the dollar index level. Central-bank liquidity: the year-over-year change in US net liquidity (Fed assets minus the Treasury General Account and reverse repo), inverted so that a shrinking balance of reserves scores high. Funding stress: the TED spread (3-month LIBOR over 3-month bills) until July 2021, when LIBOR was being retired, then SOFR minus the interest the Fed pays on reserves. The score is the average of the five, rescaled so its own history runs from 0 to 1.",
      "Low readings are loose regimes and high readings tight ones; the reference lines split the range into very loose, loose, tight and very tight quarters. The history shows the policy cycle clearly: about 0.85–0.9 in 2006–07 with rates at 5.25%, under 0.1 by late 2008 once the Fed had cut to zero and started buying bonds, near 0.1–0.2 through the zero-rate years, about 0.55–0.6 in 2018–19 as rates rose and the balance sheet shrank, near 0 again by late 2020, and at its tightest in October 2023. It read about 0.89 in October 2026, with the 10-year yield's monthly average at its highest of the whole period and the dollar strong.",
      "Every scale uses the whole 2004–2026 range, so a new extreme rescales past readings. Funding stress mostly shows the 2007–08 crisis and the March 2020 dash for cash, while the policy rate and yields drive most of the rest. Bitcoin is on the left log axis for comparison: crypto's big rallies have come from loose regimes, and 2022's bear market from the fastest move into a tight one. Grey bands are NBER recessions.",
    ],
  },
  {
    slug: "business-cycles",
    title: "Business Cycle Indicator",
    category: "Macro",
    scope: "global",
    description:
      "(S&P 500 ÷ unemployment²) × fed funds rate × CPI inflation, divided by M2: one monthly line for where the US cycle stands.",
    explanation: [
      "Each month multiplies four readings of the cycle and divides by the money supply: the S&P 500's month-end close, divided by the square of the unemployment rate, times the effective fed funds rate, times CPI inflation over the past year (in percent), divided by M2 in billions of dollars. Late in an expansion stocks are high, unemployment is low, and the Fed has raised rates to fight inflation, so all four push the line up together. In a recession stocks fall, unemployment jumps (and is squared), and the Fed cuts, so the line collapses. Dividing by M2 takes out the decades of money growth that would otherwise make every new cycle look larger than the last.",
      "The macro inputs are the latest figures published by the end of each month, so the current month uses the previous month's unemployment, fed funds and money supply. October 2025's CPI was never published because of the government shutdown, so there is no year-over-year inflation figure for October 2026 and September's carries forward. Peaks came in near 0.43 in early 1980, 0.46 in mid-2000 and 0.43 in early 2023; the 2006 peak was much lower (about 0.18) because inflation and rates were moderate. The lower panel shows the same product without the M2 division.",
      "It is a description of the cycle's stage, not a timing tool: the line can stay high for years in a long expansion, and its sharpest falls come once a recession is already under way. Grey bands are NBER recessions.",
    ],
  },
  {
    slug: "qt-ending-bear-markets",
    title: "Bear Markets & Quantitative Tightening",
    category: "Macro",
    scope: "btc",
    description:
      "Bitcoin against the Fed's balance sheet, with Quantitative Tightening episodes marked.",
    explanation: [
      "Quantitative Tightening (QT) is the Federal Reserve shrinking its balance sheet — draining the liquidity that QE injected. The blue line is the Fed's total assets (FRED series WALCL); the markers flag when each QT episode started and ended. Bitcoin, the most liquidity-sensitive large asset in existence, has lived and died by this line.",
      "The pattern this chart is named for: both of Bitcoin's deepest modern bears happened *during* QT — the 2018 bear during QT1 (ended August 2019) and the 2022 bear during QT2 — and the endings of QT have historically marked the transition back to easier conditions that bull markets grew out of.",
      "The current setup is why this chart matters now: the balance sheet stopped shrinking around late 2025 and has begun ticking up — QT2 is effectively over — while BTC sits deep in a drawdown. If the 2019 rhyme holds, this is the part of the cycle where liquidity stops being a headwind. A rhyme, not a law.",
    ],
  },
  {
    slug: "btc-gold-ratio",
    title: "BTC / Gold Ratio",
    category: "Metals",
    scope: "global",
    description: "Bitcoin priced in ounces of gold, log scale, with a 20-week SMA and the 10-ounce level.",
    explanation: [
      "The line is Bitcoin's dollar price divided by gold's, on the days both trade: how many troy ounces of gold one bitcoin buys. Dividing out the dollar strips away everything the two assets share (dollar weakness, liquidity, inflation scares) and leaves the question the two camps actually argue about: is Bitcoin gaining or losing ground against the older store of value? The 20-week SMA (100 gold trading days) is the ratio's own trend line.",
      "Read it like any price chart. The ratio rose from fractions of an ounce to a few dozen across Bitcoin's history, but each crypto bear market took it down hard, because gold tends to hold up when Bitcoin is falling. A ratio below its 20-week SMA and making lower highs says Bitcoin is losing relative strength even if its dollar price is holding. The 10-ounce line marks the zone that capped the ratio in 2019 (about 9.3 oz) and held it in 2022–23 (about 9 oz); the note below the chart converts it to a Bitcoin price at today's gold price.",
      "The conversion cuts both ways: a ratio target is a dollar target only for a given gold price. If gold rallies, the same 10 ounces is a higher Bitcoin price; if gold falls, a lower one. That is why a ratio low can arrive at a very different dollar level from the one expected.",
    ],
  },
  {
    slug: "btc-silver-ratio",
    title: "BTC / Silver Ratio",
    category: "Metals",
    scope: "global",
    description: "Bitcoin priced in ounces of silver, log scale, with a 20-week SMA.",
    explanation: [
      "The line is Bitcoin's dollar price divided by silver's: how many troy ounces of silver one bitcoin buys, on the days both trade, with the ratio's 20-week SMA. Silver is more volatile than gold and more tied to the industrial cycle, so this ratio swings with both crypto risk appetite and the metals trade.",
      "When silver runs ahead of Bitcoin in a broad commodity rally, the ratio falls even if Bitcoin's dollar price is rising; when silver capitulates first, the ratio can bottom and turn up before Bitcoin's dollar chart does. A higher low in the ratio while Bitcoin's dollar price makes a lower low is the sort of divergence that has marked relative turning points.",
    ],
  },
  {
    slug: "gold-silver-ratio",
    title: "Gold / Silver Ratio",
    category: "Metals",
    scope: "global",
    description: "Ounces of silver needed to buy one ounce of gold, with a 20-week SMA and the median since 2000.",
    explanation: [
      "The gold/silver ratio is the price of an ounce of gold divided by the price of an ounce of silver. It is the oldest relative-value gauge in the metals market: a high ratio means silver is cheap against gold, a low ratio that silver has outrun it. The dashed line is the median of the whole series since 2000, so the distance from it shows how unusual today's reading is.",
      "Silver is a smaller market with heavy industrial demand, so it moves more than gold in both directions. In metals bull markets silver tends to lag early and then catch up violently, which pushes the ratio down (2010–11, when it fell toward 32); in deflationary scares and liquidity crunches silver falls harder and the ratio spikes (2008, and above 100 in March 2020).",
      "The ratio has no fixed fair value. The historical median is a reference, not an anchor, and the ratio can sit far from it for years.",
    ],
  },
  {
    slug: "metals-lead-lag",
    title: "Metals Lows vs BTC and SPX",
    category: "Metals",
    scope: "global",
    description:
      "When gold, silver, Bitcoin and the S&P 500 made their lows in 2008 and each mid-term year since, and how many days apart.",
    explanation: [
      "The table finds each asset's lowest daily close inside a fixed window — 1 January of the listed year through 30 June of the next — and counts the calendar days between gold's low and every other asset's. The windows are the 2008 financial crisis and the US mid-term years 2014, 2018, 2022 and 2026, which have repeatedly included a Federal Reserve tightening phase. A positive gap means the asset bottomed after gold.",
      "The idea being tested is that commodities, and gold in particular, finish their declines before risk assets: in 2018 gold bottomed in mid-August while Bitcoin and the S&P 500 kept falling into December; in 2008 gold turned in the autumn and stocks did not bottom until March 2009. The table also shows where the pattern is weak — 2014 is mixed, and in 2022 gold's low came only a few weeks before Bitcoin's on a close-to-close basis because gold made a double bottom in late September and early November.",
      "The current window is marked open: until it closes, each low is only the lowest so far and can be undercut. The bottom chart rebases all four to 100 at the start of the current window and marks each asset's low on gold's line, to show at a glance which has already turned and which has not.",
    ],
  },
  {
    slug: "silver-vs-btc",
    title: "Silver vs Bitcoin Bull Markets",
    category: "Metals",
    scope: "global",
    description:
      "Silver's and Bitcoin's latest bull markets side by side: on the same dates, aligned at their lows, and aligned at their peaks with silver's 2011 cycle for reference.",
    explanation: [
      "Silver's latest bull market and Bitcoin's covered a similar distance — each multiplied six- to eightfold from its 2022 low to its peak — and both have since given back more than half. The first chart puts the two on the same dates with separate log axes, so their shapes can be compared directly. The second aligns each bull market at its own low and plots the multiple of that low against days since it, with silver's 2008–2011 run included: this shows which move was faster and how far each has retraced.",
      "The third chart aligns each at its peak and plots price as a multiple of the peak, for the two silver peaks (2011 and the latest) and the two latest Bitcoin peaks. Silver's 2011 top was followed by a relief rally to a lower high and then a multi-year decline; laying that path over Bitcoin's post-peak path is one way to frame scenarios for what follows a blow-off top. The peaks and lows are found mechanically (highest close in the period, lowest close in the four years before it), and the note under the charts states them.",
      "Analogues like this describe a resemblance, not a mechanism: silver and Bitcoin have different buyers, supply and drivers, and the alignment that looks closest depends on which anchor dates are chosen.",
    ],
  },
  {
    slug: "btc-vs-dxy",
    title: "BTC vs. DXY",
    category: "Macro",
    scope: "btc",
    description: "Bitcoin against the US Dollar Index — historically strongly negatively correlated.",
    explanation: [
      "The DXY measures the dollar's strength against a basket of major currencies (euro, yen, pound, and others). Bitcoin, priced in dollars and behaving like a liquidity-sensitive risk asset, has historically moved inversely to it: dollar strength coincides with BTC weakness and vice versa.",
      "The big alignments are striking: the 2021 crypto top formed as DXY bottomed, the 2022 bear market tracked DXY's violent rally to 114, and BTC's recoveries have coincided with dollar retreats. The mechanism is macro: a rising dollar usually means tightening global liquidity — the tide that floats or sinks all risk assets.",
      "BTC is on the log scale (right axis), DXY linear (left). The correlation is a regime, not a law — it weakens in quiet macro periods and tightens when the Fed dominates the narrative.",
    ],
  },
  {
    slug: "benfords-law",
    title: "Benford's Law",
    category: "Other",
    scope: "asset",
    description: "Do {name}'s price digits follow the distribution of naturally occurring numbers?",
    explanation: [
      "Benford's Law says that in many naturally occurring datasets, smaller leading digits dominate: numbers starting with 1 appear ~30% of the time, with 9 under 5%. The bars compare {name}'s daily closing prices against that theoretical curve.",
      "Data spanning many orders of magnitude should follow Benford closely — and Bitcoin, whose price went from $0.07 to over $100,000, does, which is a neat statistical fingerprint of organic, multiplicative growth. Strong deviations in other assets can hint at manipulated or range-pinned prices.",
    ],
    explanationByClass: forEquities([
      "Benford's Law says that in many naturally occurring datasets, smaller leading digits dominate: numbers starting with 1 appear ~30% of the time, with 9 under 5%. The bars compare {name}'s daily closing prices against that theoretical curve.",
      "Data spanning many orders of magnitude follows Benford closely: a stock whose split-adjusted price has climbed from cents to hundreds of dollars over decades fits well, a fingerprint of organic, multiplicative growth. A stock or index that has spent most of its history inside one order of magnitude will deviate simply because it never visited the other leading digits — for {symbol}, a poor fit is usually a range effect, not evidence of anything untoward.",
    ]),
  },
  {
    slug: "price-milestone-crossings",
    title: "Price Milestone Crossings",
    category: "Other",
    scope: "asset",
    description: "Every crossing of a round-number price level, plotted as events over time.",
    explanation: [
      "Each dot marks a day when price crossed a round-number milestone ($1k, $10k, $20k, …) in either direction. Clusters of dots at one level show price churning around that milestone; a level with a single dot was crossed once and never revisited.",
      "Round numbers act as psychological support and resistance, and this chart makes the battlegrounds visible — the $10k and $20k levels were each crossed dozens of times before finally being left behind, while levels conquered in strong trends barely register a second dot.",
    ],
    explanationByClass: forEquities([
      "Each dot marks a day when price crossed a round-number milestone — the 1, 2 and 5 levels of each power of ten between {symbol}'s lowest and highest close ($10, $20, $50, $100, …) — in either direction. Clusters of dots at one level show price churning around that milestone; a level with a single dot was crossed once and never revisited.",
      "Round numbers act as psychological support and resistance for stocks too — $100 and $1,000 are where splits get discussed and options strikes cluster — and the dots show which levels were fought over and which were passed in a single trend. Split-adjusted prices blur this for older history: a level that reads $100 today was a different number on the tape at the time.",
    ]),
  },
  {
    slug: "days-since-percentage-decline",
    title: "Days Since % Decline",
    category: "Other",
    scope: "asset",
    description: "Days since {symbol} last closed 10%, 20%, 25%, 30%, 40%, 50% or 60% below its running peak.",
    explanation: [
      "Each counter tracks one drawdown size. It follows the highest daily close since its last reset, rises by one every calendar day, and drops to zero on the first close that sits the chosen percentage below that high. The high then resets to that day's close, so the counter only fires again after another full leg down of the same size from a new high, or from that low. Only daily closes count, so an intraday wick through the threshold that recovers by the close does not reset anything. Price is drawn behind the counters on a log scale; the 10%, 20% and 30% counters show first and the legend switches on the 25%, 40%, 50% and 60% ones.",
      "The smaller thresholds measure how long a trend has gone without a meaningful correction: a 10% counter in the hundreds of days is a market that has climbed without a pullback, which is when complacency builds. The larger ones measure time since the last real bear-market leg; when several of them reset on the same day, a crash or capitulation has just happened, and how long they then run tells you how long the market has gone without another.",
    ],
    explanationByClass: forEquities([
      "Each counter tracks one drawdown size. It follows the highest daily close since its last reset, rises by one every calendar day, and drops to zero on the first close that sits the chosen percentage below that high. The high then resets to that day's close, so the counter only fires again after another full leg down of the same size from a new high, or from that low. Only daily closes count. Price is drawn behind the counters on a log scale; the 10%, 20% and 30% counters show first and the legend switches on the 25%, 40%, 50% and 60% ones.",
      "For a stock or index the 10% counter is the correction clock and the 20% counter the bear-market clock, the conventional thresholds for each. On a broad index the 40% and higher counters have fired only in the great bear markets (the early 1930s, 1973–74, 2000–02 and 2008–09), so they mostly measure the time since the last crash; a volatile single stock resets them far more often.",
    ]),
  },
  {
    slug: "days-since-percentage-gain",
    title: "Days Since % Gain",
    category: "Other",
    scope: "asset",
    description: "Days since {symbol} last closed 10%, 20%, 25%, 30%, 40%, 50% or 60% above its running low.",
    explanation: [
      "The mirror image of Days Since % Decline. Each counter follows the lowest daily close since its last reset and drops to zero on the first close that sits the chosen percentage above it; the low then resets to that day's close, so another full leg up of the same size is needed before it fires again. Only daily closes count, and the 10%, 20% and 30% counters show first.",
      "Large rallies off a low cluster in two regimes: bull-market advances and violent bear-market bounces. A very tall counter at the larger thresholds means the market has gone a long time without a sustained move up, which has historically been common in late bears and early accumulation phases, when volatility is compressed.",
    ],
    explanationByClass: forEquities([
      "The mirror image of Days Since % Decline. Each counter follows the lowest daily close since its last reset and drops to zero on the first close that sits the chosen percentage above it; the low then resets to that day's close, so another full leg up of the same size is needed before it fires again. Only daily closes count, and the 10%, 20% and 30% counters show first.",
      "On a broad index a 20% rally off a low is the conventional sign that a new bull market has begun, and 40% or more from a low has happened only coming out of deep bear markets. A very tall counter on {symbol} means it has gone a long time without a sustained advance from a low, which for a stock usually means a steady, grinding trend rather than a depressed one.",
    ]),
  },
];

export const CATEGORIES = [...new Set(CHARTS.map((c) => c.category))];

export function chartBySlug(slug: string): ChartDef | undefined {
  return CHARTS.find((c) => c.slug === slug);
}
