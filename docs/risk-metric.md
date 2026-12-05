---
title: The Risk Metric
tags: [burrito, methodology, risk]
---

# The Risk Metric

Burrito's risk score is a number from 0 to 1 that says how stretched an asset's price is
against its own history. 0 is the least extended the asset has ever been, 1 the most. This
page gives the formula, the constants, and how much of it is known and how much is
guessed.

The metric is modelled on the risk metric Benjamin Cowen publishes at IntoTheCryptoverse
(ITC). ITC does not publish its formula. The Bitcoin form below was recovered from ITC's
published risk ladder and charts and reproduces them closely; the forms for other asset
classes are approximations fitted to fewer published values.

## The formula

For crypto, equities, indices and the dollar index:

    x_i    = close_i / SMA350_i            350 rows; a shorter window at the start of the series
    lo     = min x_j                       over rows j >= 30
    u_i    = (x_i - lo) * T_i^k
    hi     = max u_j                       over rows j >= 30
    risk_i = clamp(u_i / hi, 0, 1) ^ q

The first 30 rows carry no reading, and neither does a series of 30 rows or fewer. 350 daily
rows is 50 weeks of crypto closes.

| Class | k | q | T |
|---|---|---|---|
| Bitcoin | 0.83 | 0.52 | calendar days since 2010-07-17, plus 1 |
| Other crypto | 0 | 0.52 | not used |
| Equities, indices | 0.1 | 1.25 | row number, starting at 1 |
| Dollar index (DXY) | 0 | 0.52 | not used |

`T^k` is the age weight. For Bitcoin it makes a later cycle's top need a smaller multiple of
the moving average to read 1, which is how "diminishing returns" show up in the metric. `q`
bends the output: below 1 it lifts the middle of the range, above 1 it pulls it down.

Gold and other commodities use a different form, because the one above does not fit gold:

    x_i  = ln(close/SMA1000) + 1.3 * min(0, ln(close/SMA150))
    risk = clamp((x - lo) / (hi - lo), 0, 1)

Gold uses fixed bounds, lo = -0.425 and hi = 0.575. Other commodities take lo and hi from
the 0.75th and 93rd percentiles of their own x, over rows from 1,000 on (from row 30 for a
series shorter than about 1,250 rows). Stablecoins have no risk reading.

## Risk to price

The mapping is closed-form, which is what ITC's "Key Risks" table shows. For the
moving-average form, on the last row:

    price(r) = SMA350 * (lo + r^(1/q) * hi / T^k)

For commodities x is piecewise linear in ln(price), with one knot where price equals the
150-day average, so each side inverts directly. The `risk-levels` chart draws risk 0, 0.1,
... 1.0 on the price axis with today's close and reading, and `riskLevels` in each asset's
`distributions.json` holds the same ladder. The moving averages and the extremes are held at
their latest values, as ITC's ladder does.

## What is established and what is approximated

| Class | Status |
|---|---|
| Bitcoin | Established. The 2024-07-23 ladder is a pure power law, risk = ((P - 17,050) / (164,844 - 17,050))^0.52, so risk is a power of something linear in price. The zero level equals the all-time minimum of price / 350-day average (0.3504, 2015-01-15), and the average length of 350 days is the one that puts zero at ITC's $17,050. The age exponent 0.83 and its origin are fitted: an exponent of 1 counted from genesis fits almost as well. |
| Equities, indices | Approximated, medium-high confidence for the S&P 500: the form is inherited from Bitcoin and its constants were fitted to ITC's S&P 500 chart and a few quoted values. Not tested on single stocks. |
| Other crypto | Approximated. The form is inherited, ITC applies no age adjustment to altcoins, and q was fitted to seven dashboard values. |
| Dollar index | Approximated from one ITC value. |
| Gold, other commodities | Approximated, low confidence. The form reproduces gold's 2026 ladder shape; the bounds for other commodities are an assumption, with nothing from ITC to check them. |

The constants were fitted with hindsight to ITC's published values, and `lo` and `hi` are
full-history extremes. A new extreme changes every reading, past ones included, and a
reading from the past carries information the day itself did not have. `maRiskAsOf` in
`scripts/lib/priceRisk.ts` computes the version where the extremes are known only up to each
day; for Bitcoin it agrees with the full-history series from 2018 on, because the low was
set in January 2015 and the high in December 2017.

## Calibration

Bitcoin, against the ITC values the model was fitted to and checked on:

| Check | ITC | Burrito |
|---|---|---|
| 2015-02-11 | 0.118 | 0.121 |
| 2022-10-23 | 0.227 | 0.242 |
| 2022-11-30 | 0.234 | 0.242 |
| 2024-07-23 | 0.572 | 0.562 |
| 2025-11-30 | 0.412 | 0.420 |
| 2026-10-30 | 0.473 | 0.484 |
| 2026-11-30, at 58,125.27 | 0.381 | 0.388 |
| 2024-07-23 ladder, risk 0 / 0.5 / 1.0 | 17,050 / 56,098 / 164,844 | 17,045 / 56,057 / 164,992 |

Fit quality by evidence set, from the research behind the model:

| Evidence | Fit |
|---|---|
| BTC digitised chart 2010-2024 (597 monthly low/high columns) | mean abs error 0.016, about the digitisation noise; 0.047 without look-ahead, all of the gap before 2018 |
| BTC ladder rows 0.1 to 1.0 | mean abs error 0.0006 |
| BTC, 19 quoted or dashboard points | RMSE 0.032 |
| S&P 500 digitised chart 1930-2023 (1,295 columns) | mean abs error 0.021; quoted values RMSE 0.047; largest miss March 2003 (0.34 vs 0.22) |
| Gold digitised chart 1991-2026 | mean abs error 0.054; ladder mean abs error 0.024 |

Other assets on 2026-11-30 (ITC value, then Burrito):

| Asset | ITC | Burrito |
|---|---|---|
| S&P 500 at 7,355.16 | 0.622 | 0.616 |
| DXY at 104.014 | 0.783 | 0.745 |
| ETH | 0.472 | 0.354 |
| SOL | 0.327 | 0.266 |
| XRP | 0.272 | 0.238 |
| BNB | 0.295 | 0.183 |
| LINK | 0.343 | 0.338 |
| TRX | 0.541 | 0.322 |
| DOGE | 0.057 | 0.118 |

The seven coins average 0.087 absolute error, and TRX is off by 0.22. Some of it comes from
history: Burrito's ETH, DOGE and several other series start years after ITC's, which moves
`lo` and `hi`. Gold on 2026-11-23 reads 0.413 against ITC's 0.404, and on 2024-10-22 reads 0.77
against 0.688. The bounds were fitted on COMEX front-month futures (0.410 there); gold is now
spot derived from GLD, which sits ~0.5% lower and moves the ladder down by the same amount
(risk 0 at $3,039 against ITC's $3,055.51). `tests/cowen-calibration-price-risk.test.ts`
asserts these against the data files.

## What else is published

- `fanPosition` in each `daily.json` is where close sits inside the quantile regression fan
  (below). It was the risk score until 2026-12. It is not published for DXY.
- For Bitcoin, `fairLogReg` is the all-data logarithmic regression, a least-squares fit of
  ln(price) on ln(days since 2009-01-03) over every daily close, refit on each run. ITC labels
  it "(Legacy) Fair Value Logarithmic Regression". The fan chart draws it for Bitcoin.

## The quantile regression fan

For quantiles 0.01, 0.05, 0.15, 0.30, 0.50, 0.70, 0.85, 0.95 and 0.99 Burrito fits a separate
quadratic quantile regression

    ln(price) = a + b*z + c*z^2      where z = standardized ln(days since origin)

by minimising pinball loss with gradient descent, and rearranges the curves so they never
cross. The 0.50 curve is `fair`; the 0.30 and 0.70 curves are `bandLow` and `bandHigh`. ITC
lists its own fan as a separate chart from its risk metric, and that is how Burrito treats it
now. Fan fits are cached and refitted on a rota; see [[data-pipeline]].

## Limits

- Readings are not final. A new low or high of the extension, or a refit, moves history.
- It is a valuation dial, not a timer. Price can sit above 0.9 for months, and an equity
  in a long re-rating can stay there for years.
- A short series sets `lo` and `hi` from little history. Assets marked * in the dashboards
  have under two years of data.
- The constants for everything except Bitcoin rest on a handful of published values.
