# Calibration set: every numeric risk value Ben quotes in the 20 audited videos

Source: `scratchpad/txt/*.txt` (videos 2026-11-11 → 2026-12-01), grepped for every
segment containing "risk" and read in context. Timestamps are transcript segment starts.

## A. Price risk (the metric Burrito's `risk` is meant to reproduce)

| Asset | Video date | Video / ts | Value | Price at the time | Exact words |
|---|---|---|---|---|---|
| Gold | 2026-11-29 (Sun) | 81PqhlATQSo 12:44 | **~0.4** | ~$3,600 (Ben, 00:30). Last data close before the video: 2026-11-27 $3,639.6 (Yahoo GC=F in `data/raw/gold`) | "if you look at the sort of like the risk metrics that we have for gold, you can see it's currently around like 0.4, right? So currently around 0.4. It could go lower ... it's possible according to the risk metrics to drop uh even down to 3,000" |

That is the **only** numeric price-risk value in the 20 videos. No BTC, ETH, SPX or
equity price-risk number is quoted.

Soft constraint from the same sentence: on the gold risk-levels chart, $3,000 is a
reachable lower band ("possible according to the risk metrics"), i.e. $3,000 maps to
some risk level below 0.4 but not an absurd one. Ratio 3000/3640 = 0.82, so the
model's price-per-risk-step near 0.2–0.4 should be on the order of −18% for the whole
drop. Unquantified; use only as a plausibility check.

Context Ben gives for gold on the same day (useful for sanity, not calibration):
gold ~38% off its high (data: ATH close 2026-01-29 $5,318.4; 3,640/5,318 = −31.6% on
closes, −38% would be from an intraday high near $5,800); monthly RSI hit ~95 in 2026;
price below the monthly 20M SMA / 21M EMA.

## B. Other risk metrics he quotes (different metrics: do NOT fit price risk to these)

| Metric | Asset | Video date | Video / ts | Value | Notes |
|---|---|---|---|---|---|
| On-chain risk | BTC | 2026-11-13 | 7XTLBzDzOHA 17:24 | ~0.21 | "all of the on-chain indicators ... normalized between zero and one"; prior midterm-year bottoms < 0.1 |
| On-chain risk | BTC | 2026-11-14 | hj5ySVDYASI 11:49 | < 0.2 | "dropped below 0.2. Historical lows have occurred below 0.1" |
| On-chain risk | BTC | 2026-11-18 | HNuV6mayKmk 33:00 | 0.188 | with two inputs toggled off ("I normally turn off these two") |
| On-chain risk | BTC | 2026-11-20 | 6EpZVnKKrOE 10:46 | 0.175 | "all these prior lows ... occurred when the on-chain risk was below 0.1" |
| On-chain risk | BTC | 2026-11-21 | ZNy4XdW59dc 10:46 | 0.149 | "Historically, the low ends up coming in below 0.1" |
| On-chain risk | BTC | 2026-11-24 | L62dFZxfjEk 23:57 | 0.165 | |
| On-chain risk | BTC | 2026-11-30 | Kx7sy1Evczk 12:18 | 0.15 | "it hasn't gone there [below 0.1] yet" |
| Social risk | BTC/crypto | 2026-11-13 | 7XTLBzDzOHA 21:59–22:29 | 0.07 now; ~0.45 in 2022 | "It hasn't ever been this low"; closest was end of 2018 bear |
| Whale activity score | BTC | 2026-11-30 | Kx7sy1Evczk 11:17 | 0.8–0.9 spikes in 2014 (and 2018/2022 lows); no spike in 2026 | |

## C. What he says about how risk is built (methodology hints, verbatim)

- Price risk is one of several separate risks: "you can have a price risk, an on-chain
  risk, and a social risk" (Kx7sy1Evczk 12:18).
- The dashboard's crypto tab lists "the total market cap risk, the transaction fee risk,
  **the risk**, the corridor risk" (Kx7sy1Evczk 01:33). "The risk" (price risk) is listed
  separately from "corridor risk", which suggests price risk is *not* the
  log-regression corridor.
- The asymmetric quantile regression fan is presented as a separate "metric model
  [published] earlier in the year", grouped with "risk levels, logarithmic regression
  stuff" (Kx7sy1Evczk 03:06). He uses the fan for a "golden pocket" call, not as the
  source of the 0–1 risk number. Burrito currently equates the two; nothing in the
  transcripts confirms that.
- Normalisation philosophy: "All I want to know is based on where it is **normalized to
  history**, what does that suggest the risk is right now?" (Kx7sy1Evczk 19:57). For
  the on-chain risk he says the inputs are "normalized between zero and one" and
  averaged (7XTLBzDzOHA 16:54).
- He shows risk "for different assets" from one dashboard (Kx7sy1Evczk 01:33), and has
  a gold risk with a matching risk-levels (price-per-risk) chart (81PqhlATQSo 12:44), so
  a risk → price inversion must exist for whatever formula he uses.
- No mention in these 20 videos of "fit since X", "monthly", "time-adjusted" or a
  specific moving-average length for price risk.

## D. Reference events used as sanity targets (not Ben quotes)

Tops should read high (≈0.8–1), bottoms low (≈0–0.2). The harness locates the actual
extreme close within ±45 days of each date.

- Gold: 1974-12 top, 1976-08 bottom, 1980-01-21 top, 2001-02/04 bottom (data gap
  1999-01 → 2000-08), 2011-08/09 top, 2015-12-17 bottom, 2026-01-29 top
- SPX: 1929-09 top, 1932-06 bottom, 1973-01 top, 1974-10 bottom, 1987-08 top,
  2000-03 top, 2002-10 bottom, 2007-10 top, 2009-03 bottom, 2020-02 top, 2020-03
  bottom, 2022-01 top, 2022-10 bottom
- AAPL: 2000-03 top, 2003-04 bottom, 2012-09 top, 2013-04 bottom, 2008-12 bottom
- NVDA: 2002-01 top, 2002-10 bottom, 2007-10 top, 2008-11 bottom, 2021-11 top, 2022-10 bottom
- CAT: 2008-05 top, 2009-03 bottom, 2012-03 top, 2016-01 bottom
- BTC: 2011-06 top, 2011-11 bottom, 2013-11/12 top, 2015-01 bottom, 2017-12 top,
  2018-12 bottom, 2021-11 top, 2022-11 bottom, 2025-10 top
- ETH: 2018-01 top, 2018-12 bottom, 2021-11 top, 2022-06 bottom
