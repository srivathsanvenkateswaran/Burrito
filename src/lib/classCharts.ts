/**
 * Chart membership and chart prose for the two classes added after the
 * original three: `commodity` (gold and silver futures) and `fx` (the US
 * Dollar Index). Kept out of `charts.ts` so the registry entries stay as
 * they were and a new chart doesn't have to list every class.
 *
 * Both classes are opt-in: only the slugs listed here render for them.
 * Charts built on share counts, crypto cycles or a stock's listing date
 * (volume, halvings, Benford, milestones, DCA weekday, ...) say nothing
 * useful about a futures contract or an exchange rate, and the export is
 * close to Cloudflare's file limit, so each extra route has to earn its
 * place. A currency index has no growth trend at all, so DXY also skips the
 * log-regression risk family and the cycle charts.
 */
import type { AssetClass } from "./chartText";

export const COMMODITY_CHARTS: ReadonlySet<string> = new Set([
  "price",
  "monthly-trend",
  "vs-benchmark",
  "risk",
  "asymmetric-quantile-regression-fan",
  "risk-colorcoded",
  "risk-levels",
  "roi-after-cycle-bottom",
  "rsi",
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
  "rsi",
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
      "Gold's daily series runs from June 1968. Until the end of 1998 it is the Frankfurt Stock Exchange gold fixing, published in Deutsche Marks per kilogram by the Bundesbank and converted here to dollars per troy ounce at that day's Frankfurt dollar rate. No free daily gold price covers January 1999 to August 2000, so the line jumps across that gap. From 30 August 2000 it is the COMEX front-month future, which steps by the roll spread (usually a fraction of a percent) each time the contract changes. Both sources sit within 0.3% of the World Bank's monthly average price, so they are joined without scaling.",
      "The log regression line is a best-fit curve of log price against log time since mid-1968, with a one-standard-deviation band around it. Half a century of gold is two secular bull markets (1968–1980 and 2001–2011, with the run that followed) separated by a twenty-year bear, so the fit bends: it describes the average pace of that history rather than a law gold has to follow.",
      "The Bull Market Support Band (20-week SMA, 21-week EMA) and the 50W and 200W SMAs use trading-day windows (100, 105, 250 and 1,000 sessions). Gold's bull markets have tended to hold the band on pullbacks and its bear markets to be capped by it; a weekly close back above a rising band is the first sign a correction is over. The monthly trend chart shows the same idea on monthly candles.",
    ],
  },
  risk: {
    gold: [
      "The risk metric compresses \"how stretched is price right now?\" into a number between 0 and 1. It reads price's position inside the quantile regression fan fitted on gold's daily history since 1968: on the fan's median curve risk is 0.5, on the 95th-percentile curve 0.95.",
      "Over that history the extremes line up with the turns: about 0.99 at the January 1980 top, 0.01 at the February 2001 low, about 0.89 at the August 2011 top and about 0.28 at the December 2015 low. The 1970s run dominates the upper tail, so a reading near 0.9 says gold is as stretched against its long trend as it was late in its biggest bull markets, not that a top is in.",
      "Caveats: this is our own model, fitted independently per asset, and it moves when the fan is refitted. Gold answers to real interest rates and the dollar more than to any time trend, so a high reading can persist for as long as those forces do. The 1999–2000 gap in the daily data shortens the history the fan sees but does not distort it, because the fit is on calendar time.",
    ],
  },
  "asymmetric-quantile-regression-fan": {
    gold: [
      "Each curve is a separate quadratic quantile regression of log price against log time since June 1968: the 0.50 curve is the median trend, the 0.01 and 0.99 curves bound the cheapest and most stretched extremes. Quantile regression ignores outliers rather than being dragged by them, and fitting each quantile separately lets the fan be wider above than below.",
      "Price on the upper curves marks the blow-offs — 1974, January 1980 and 2011 — and on the lower curves the end of the long bear in 2001. Because the 1970s rally was so steep and the twenty years after it so flat, the median curve flattens over time; it is a description of gold's own half-century, not a forecast. The risk metric is price's interpolated position between these curves.",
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
      "Each point is the return from buying exactly one year earlier (252 trading days). Gold's one-year return since 1969 has ranged from about −41% (March 1982) to about +277% (January 1980); since 2000 the range has been far narrower, roughly −29% to +92%.",
      "Long runs above zero mark the bull phases (the 1970s, 2002–2011 and the late 2010s on); the deepest negative stretches follow the tops, in 1981–82 and 2013. A one-year return turning negative after a long positive stretch has been an early sign that an advance was over.",
    ],
  },
  "ytd-roi": {
    gold: [
      "Each line tracks one calendar year's cumulative return from that year's first close, on a shared January-to-December axis, so any set of years can be overlaid and compared day by day. The daily series starts in June 1968 and has no data for 1999 or for 2000 before 30 August, so 1968 and 2000 are partial years and 1999 is missing.",
      "The presidential presets group years by the US political cycle. Mid-term years are the ones most often compared for gold because several included a Federal Reserve tightening phase: 2018 and 2022 both saw gold fall into a low in the second half while the dollar rose. Comparing the current year against those, and against the full set back to the 1970s, shows whether gold is following the usual mid-term shape or breaking from it.",
    ],
  },
  "price-drawdown-ath": {
    gold: [
      "The line shows how far gold sits below the highest close reached up to that point since 1968; zero is a new all-time high. The January 1980 top was not regained until December 2007, and the drawdown from it reached about 70% at the February 2001 low: the longest and deepest stretch underwater in the history.",
      "Corrections inside bull markets have been deep too — close to half in 1974–76, about 30% in 2008, and the decline from the January 2026 high — so depth alone does not separate a correction from a new bear. Time underwater is the other half of the story: the 2011 high took nine years to recover.",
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
      "{name} is charted from COMEX futures: the continuous front-month contract, in US dollars per troy ounce, daily since August 2000 (no free daily silver price reaches further back). Futures track the spot price closely but not exactly — the series steps by the contango or backwardation between contracts each time the front month rolls, usually a fraction of a percent — so treat single-day moves around roll dates with some suspicion. A logarithmic scale is the right default: a move from $300 to $600 is the same doubling as $2,000 to $4,000.",
      "The log regression line is a best-fit curve of log price against log time since the series starts, with a one-standard-deviation band around it. Metals don't compound the way an equity index does: they track the purchasing power of the dollar plus long swings in real interest rates and investor fear, so the fit describes this quarter-century rather than a law. The 2001–2011 bull, the 2011–2015 bear and the move that followed all sit around it.",
      "The Bull Market Support Band (20-week SMA, 21-week EMA) and the 50W and 200W SMAs use trading-day windows (100, 105, 250 and 1,000 sessions). Metals bull markets have tended to hold the band on pullbacks and bear markets to be capped by it; a weekly close back above a rising band is the first sign a correction is over. For the multi-decade picture, including the 1970s, use the monthly trend chart instead.",
    ],
    fx: [
      "The US Dollar Index measures the dollar against a fixed, trade-weighted basket of six currencies (euro about 58%, then yen, pound, Canadian dollar, Swedish krona and Swiss franc), set to 100 in March 1973. The series here runs daily from January 1971. Unlike a stock or a coin, it has no tendency to grow: it was about 120 in 1971 and is near 100 again half a century later, with long swings in between (164 in 1985, 71 in 2008).",
      "Because there is no growth trend, no log regression or fair value is drawn for DXY; the overlay toggle has nothing to show. What matters is level and direction against the moving averages. The Bull Market Support Band (20-week SMA and 21-week EMA, 100 and 105 trading days) and the 50W and 200W SMAs mark the dollar's medium- and long-term trend, and a dollar trending above them has usually meant tighter global financial conditions.",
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
      "The risk metric compresses \"how stretched is price right now?\" into a number between 0 and 1. It reads price's position inside the quantile regression fan: on the fan's median curve risk is 0.5, on the 95th-percentile curve 0.95. It is a measure of how expensive {name} is relative to its own trend since 2000, not relative to anything else.",
      "Low readings (green, below 0.2) mark the cheapest fifth of {name}'s trend history, such as the 2015 lows; high readings (red, above 0.8) the most stretched, such as the 2011 peak. The fan is fitted on roughly a quarter-century of futures data, which covers one full bull, one full bear and the run that followed. That is enough to rank today against those episodes but far less than the history behind a crypto or equity fit, so a reading in the middle of the range means little.",
      "Caveats: this is our own model, fitted independently per asset; it moves when the fan is refitted, and the first 252 trading days carry no reading. Metals answer to real interest rates and the dollar more than to any time trend, so a high reading can persist for as long as those forces do.",
    ],
  },
  "asymmetric-quantile-regression-fan": {
    commodity: [
      "Each curve is a separate quadratic quantile regression of log price against log time since the start of {name}'s futures history in 2000: the 0.50 curve is the median trend, the 0.01 and 0.99 curves bound the cheapest and most stretched extremes. Quantile regression ignores outliers rather than being dragged by them, and fitting each quantile separately lets the fan be wider above than below.",
      "Price on the lower curves has marked the deepest points of metals bear markets (late 2015 for both gold and silver); riding the upper curves, the blow-off phases (2011, and silver's spikes). The fit covers one secular bull and one bear, so it describes {name}'s own recent history rather than a long-run law, and the curves will shift as more cycles are added. The risk metric is price's interpolated position between these curves.",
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
      "Each point is the return from buying exactly one year earlier (252 trading days). Since 2000 {name}'s one-year return has ranged from about −44% to +271%, far wider than gold's over the same years (about −29% to +92%): the smaller, more industrial metal swings harder in both directions.",
      "Long runs above zero mark the metals bull phases (2002–2011, and again from the late 2010s); the deepest negative readings cluster in 2013, after the 2011 peak. A one-year return turning negative after a long positive stretch has been an early sign that a metals advance was over.",
    ],
    fx: [
      "Each point is the dollar index's change over the previous year (252 trading days). A currency basket moves far less than any asset on this site: a 10% one-year rise is a strong dollar year, and gains of 20% or more have come only in a handful of episodes (the early 1980s, 2008–09, 2014–15 and 2022).",
      "Read it as a measure of how fast global dollar conditions are tightening or easing. Sharp rises in the one-year change have tended to coincide with stress in risk assets and commodities, and a roll-over from a high reading has often marked the dollar's top for the cycle.",
    ],
  },
  "ytd-roi": {
    commodity: [
      "Each line tracks one calendar year's cumulative return from that year's first close, on a shared January-to-December axis, so any set of years can be overlaid and compared day by day. The series begins in 2000, so 2000 is a partial year.",
      "The presidential presets group years by the US political cycle. Mid-term years are the ones most often compared for metals because they have repeatedly included a Federal Reserve tightening phase: 2018 and 2022 both saw gold fall into a low in the second half while the dollar rose. Comparing the current year against those, and against the full set, shows whether {name} is following the usual mid-term shape or breaking from it.",
      "The shape matters more than the end value: a year that bled through the summer and turned in Q4 looks different from one that front-loaded its gains, even when both finish at the same number.",
    ],
    fx: [
      "Each line tracks one calendar year's cumulative change in the dollar index from that year's first close, on a shared January-to-December axis. Because the index moves slowly, a year that ends ±5% is a decisive dollar year; most years end within a few percent of where they began.",
      "Use the presidential presets to compare the current year against past mid-term or election years. The dollar's path through a tightening year (2018, 2022) has tended to be a steady climb into the autumn, and what the current year does against those shapes is a quick read on whether financial conditions are still tightening.",
    ],
  },
  "price-drawdown-ath": {
    commodity: [
      "The line shows how far {name} sits below the highest close reached up to that point; zero is a new all-time high. Because the daily history starts in 2000, \"all-time\" here means since 2000: the January 1980 spike to about $50 is not in the series, so the 2011 high near $49 reads as a record.",
      "Metals bear markets are long. {name}'s drawdown from its 2011 high reached about 70% by late 2015, against about 45% for gold. Corrections inside bull markets have been deep too — {name} fell by more than half in 2008 before going on to its 2011 high — which is why depth alone does not separate a correction from a new bear.",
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
};
