# Re-score: "Bitcoin: The Bull's Dilemma" (HNuV6mayKmk)

Counts: 56 rows total | 7 NO-EQUIV (#20, 21, 44, 45, 46, 55, 56) | 10 unchanged MATCH, not recomputed (#11, 12, 13, 14, 17, 18, 19, 22, 29, 35) | 39 re-scored.
Among the 39 re-scored: MATCH before 24, after 35. After: MATCH 35 (4 of them "as-of", see below), DATA 4, MATH 0, CONVENTION 0, NO-FREE-DATA 0, REGRESSED 0.

As-of rule used throughout: Ben quotes live intraday prints and Burrito stores daily closes. A row is MATCH (as-of) only when Ben's print lies inside the stored day's low-high range (or within 0.1% of its edge) and the inputs match at the same moment. The close-basis gap is given in the note. Rows: #1, 15, 16, 53.

Data used: data/raw/{btc,gold,silver}, data/metrics/{mcap-aggregates,onchain-btc,onchain-risk-btc,btc/event-studies,ndx/ytd-roi}.json, data through 2026-12-01. Event studies via `scripts/lib/eventStudy.ts` (`summarizeStudy`, `valueAt`); on-chain risk group via `src/lib/riskDashboardSpec.ts` `dashboardInputs()` + `groupScores()`. Scripts: `ev1.mts`, `dash.mts`, `h.py` in this folder.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | BTC / USDT.D (weekly bar) | BTC/USDT.D | 11-18 intraday | C 7,895 | 7,600 (11-17), 7,200 (11-18) | 7,752 (11-18 close), 8,202 (11-17) | DATA | MATCH (as-of) | dominance/mcap | Ben's BTC is about 63,970 intraday; 63,968 / Burrito USDT.D 8.113 = 7,885 (-0.1%). Close basis -1.8%. Denominator fixed (#2) |
| 2 | USDT dominance | USDT | 11-18 | 8.102% | 8.759 | 8.113 | DATA | MATCH | dominance/mcap | Top-150 total $2,159B vs TV TOTAL $2.16T; +0.01 pp |
| 3 | BTC/USDT.D history lows (2018, 2020, 2022) | BTC/USDT.D | history | visual: Nov 2018 low; Mar 2022 near today's level | 2018-12-15 1,386; 2020-03-12 1,245; 2022-11-21 1,629; Mar 2022 about 9-12k | 2018-12-15 1,392; 2020-03-12 1,590; 2022-11-09 1,776; Feb-Mar 2022 7,748-8,385 vs 7,752 now | MATCH (shape) | MATCH (shape) | dominance/mcap | Mar 2022 now sits at today's level, closer to Ben's read than before |
| 4 | Aggregate stablecoin mcap | All stables | 11-18 | $293.88B, 1W -0.91% | $287.16B, 7d -0.96% | $287.16B, 7d -0.96% | DATA | DATA | dominance/mcap | Unchanged: DefiLlama universe vs TV STABLE.C, -2.3% |
| 5 | Stablecoin Feb and Jul support | All stables | 2026 | ~$305B | Feb 299.8 (02-01), Aug 295.9 (08-11) | Feb 299.8 (02-01), Aug 295.9 (08-11) | DATA | DATA | dominance/mcap | Same universe gap as #4 (-1.7% to -3%). Q4 break below both still holds (281.5 on 12-01) |
| 6 | BTC ROI after first hike, day 5 | BTC | Mar 2022 / Sep 2026 | 1.00 / 1.14 | 0.997 / 1.137 | 0.999 / 1.137 | MATCH | MATCH | event-study | `roi-after-first-rate-hike` @5 = -0.09% / +13.70% |
| 7 | First hike day 259 | BTC | 2022-11-30 | 0.42 | 0.417 | 0.418 | MATCH | MATCH | event-study | @259 = -58.21% |
| 8 | ROI since Sep 2026 hike, latest | BTC | 11-18 intraday | 0.841 | 0.852 / 0.828 | 0.853 (11-17) / 0.827 (11-18) | MATCH | MATCH | roi | Base 09-16 close 76,082 (was 76,206). 0.841 x 76,082 = 63,985, Ben's BTC at recording. Both closes within 0.02 |
| 9 | NDX YTD ROI latest | NDX | 11-17 | 1.069 | 1.0694 | 1.069 (ytd-roi 6.9%) | MATCH | MATCH | ytd | Prior-year-close base |
| 10 | NDX YTD 2018 at Dec 7 | NDX | 2018-12-07 | 1.03 | 1.0339 | 1.034 (3.4%) | MATCH | MATCH | ytd | |
| 15 | Gold spot | XAU | 11-18 intraday | 3,777.775 (-2.73%) | GC=F close 3,741.9 | 3,726.4 close; open 3,782.3, range 3,721.7-3,782.3 | DATA | MATCH (as-of) | gold/silver | GLD-derived spot. Ben's print inside the range and 0.12% from the open. Close basis -1.36%. Prior close 3,849.7 vs 3,883.9 (-0.88%) |
| 16 | Gold for ratio-10 calc | XAU | 11-18 | 3,783 / 3,785 | 3,741.9 | 3,726.4 close; 3,782.3 high | DATA | MATCH (as-of) | gold/silver | Ben's print is 0.07% above the day high. Close basis -1.55%. See Regressions |
| 23 | Gold Q1 / summer / Q4 lows | XAU | 2026 | pattern | Jan 2 4,329.6; Jul 16 3,992.1; Nov 18 3,741.9 | Jan 2 4,334.7; Jul 16 3,980.5; Nov 18 3,726.4 (11-20 3,526.4) | MATCH (shape) | MATCH (shape) | gold/silver | Closes |
| 24 | Silver Q1 / summer / Q4 lows | XAG | 2026 | pattern | Mar 26 67.67; Jul 16 55.90; Nov 18 45.00 | Mar 26 67.15; Jul 16 55.76; Nov 18 45.12 (11-24 40.84) | MATCH (shape) | MATCH (shape) | gold/silver | |
| 25 | Gold 2022 bottom, "week of Sep 26" | XAU | 2022 | late Sep 2022 | GC=F: low Nov 3 (1,618.3) | Lowest close 2022-09-26 (1,624.5); intraday low still 11-03 1,618.1 vs 09-26 1,622.3 (0.26%) | DATA | MATCH | gold/silver | Spot-derived series puts the close low in the week of 09-26. Intraday-low study would still pick Nov 3 (provisional-dd) |
| 26 | Gold 2018 bottom mid-Aug | XAU | 2018 | mid-Aug | 2018-08-16 | 2018-08-16 close 1,173.9 (low 08-15 1,173.5) | MATCH | MATCH | gold/silver | |
| 27 | BTC bottoms 2022, 2018 | BTC | | ~1.5 months after Sep 2022; mid-Dec 2018 | 2022-11-21; 2018-12-15 | Lowest close 2022-11-09 (15,758); 2018-12-15 (3,185) | MATCH | MATCH | btc-price | 2022 low moved 12 days earlier (CM day-end price); 09-21 to 11-09 is still about 1.6 months |
| 28 | Gold 2008 bottom Oct; stocks Mar 2009 | XAU, SPX | | Oct 2008; Mar 2009 | gold intraday low 2008-10-24 L 681 | Gold intraday low 2008-10-22 L 670.5; close low 11-12 711.3. SPX part unchanged | MATCH | MATCH | gold/silver | provisional-dd. Month still October |
| 30 | Sept-midterm-hike ROI latest | BTC | 11-18 | 0.840 | 0.852 / 0.828 | 0.853 / 0.827 | MATCH | MATCH | roi | As #8 |
| 31 | Sept-midterm-hike day 124 | BTC | | Sep 2018 0.53; Sep 2022 1.24 | 0.531; 1.241 | 0.531; 1.239 | MATCH | MATCH | event-study | @124 = -46.85% / +23.90% |
| 32 | IPO study day -14 (norm day -30) | BTC | SpaceX 06-12, Anthropic 11-19 | -7.30% / -8.53% | -7.38 / -8.36 | -7.53 / -8.55 | MATCH | MATCH | event-study | 0.23 / 0.02 pp |
| 33 | IPO study day -4 | BTC | | -20.44% / -21.43% | -20.46 / -21.29 | -20.41 / -21.36 | MATCH | MATCH | event-study | |
| 34 | Post-IPO low SpaceX | BTC | | ~-26% at day 18 | -26.08% d18 | -26.19% d18 | MATCH | MATCH | event-study | |
| 36 | Shutdown average low | BTC | | about -20% near day 16 | -20.77 at d16 | -20.02 at d16 | MATCH | MATCH | event-study | Average of 7 finished windows, norm -30 |
| 37 | Current path at day -28 | BTC | 11-14 | -10.18% | -10.23 | -10.47 (base 11-12 71,280) | MATCH | MATCH | event-study | Error 0.05 to 0.29 pp |
| 38 | Shutdown average at day -28 | BTC | | -3.32% | -3.85 | -2.71 | DATA | MATCH | event-study | 0.61 pp, inside the 1 pp tolerance |
| 39 | 2013 shutdown day -11 | BTC | 2013-09-20 | -5.84% | -3.38 | -5.83 | DATA | MATCH | event-study | One-day shift gone (CM closes) |
| 40 | MVRV-Z latest | BTC | 11-17 | 0.370 | 0.715 | 0.367 (0.305 on 11-18) | MATH | MATCH | mvrv-z | sigma of market cap |
| 41 | MVRV-Z below zero at past bottoms, not this cycle | BTC | history | yes / not yet | 2026 min 0.34; peaks 13.5 / 12.3 / 7.9 | 2026 min 0.18 (06-30); negative at 2011-10 (-0.69), 2015-01 (-0.60), 2018-12 (-0.49), 2020-03 (-0.20), 2022-11 (-0.36); peaks 10.66 / 10.09 / 7.15 | MATCH (sign) | MATCH | mvrv-z | Peaks now match ITC's axis (about 10.5) |
| 42 | Realized price | BTC | 11-17 | ~54K | 53,559 | 53,559 | MATCH | MATCH | btc-price | -0.8% |
| 43 | Price vs realized, 2018-11-23 | BTC | 2018-11-23 | 4.29K / 4.8K | 4,289.9 / 4,810.3 | 4,289.9 / 4,810.3 | MATCH | MATCH | btc-price | |
| 47 | On-chain risk, 7 inputs | BTC | 11-17/18 | 0.188 | 0.3047 / 0.2956 | 0.2056 (11-17) / 0.1952 (11-18) | MATH | MATCH | onchain-risk | `risk` via dashboardInputs. +0.018 on 11-17, +0.007 on 11-18, inside 0.02. Burrito has 5 inputs |
| 48 | On-chain risk history tooltips | BTC | 2025-05-03 / 2019-05-01 / 2026-09-14 / 2012-05-10 | 0.483 / 0.251 / 0.284 / 0.172 | 0.565 / 0.318 / 0.393 / null | 0.506 / 0.239 / 0.292 / 0.122 | MATH | DATA | onchain-risk | Deltas +0.023, -0.012, +0.008, -0.050. 2025-05 is 0.003 outside tolerance, 2012-05 is 0.03 outside. Missing terminal price and mCTC inputs, 2012 CM data thin |
| 49 | On-chain risk at Mar 2020 low | BTC | 2020-03-12 | below 0.1 incl. wick | 0.174 | 0.119 on 03-12; min 0.0886 on 03-16 | MATH | MATCH | onchain-risk | Daily close already dips below 0.1 |
| 50 | 60k support / 80k Q3 high | BTC | 2026 | ~60k lows; ~80k high | Feb ~60k; Jul 57,800; high 87,396 | Feb 60,057 (02-06 low); Jul 57,840 (07-01 low); Q3 high 87,317 (09-23) | MATCH (approx) | MATCH (approx) | btc-price | Ben's 80k understates the high |
| 51 | (TOTAL3 - USDT) / BTC | Alts/BTC | 11-18 | 0.37 | 0.342; altBtc 0.432 | 0.397 (11-17 0.391); altBtc 0.480 | DATA + CONVENTION | DATA | dominance/mcap | (total - btc - eth - usdt) / btc. +0.027, flipped sign vs before (-0.03). Tolerance 0.02 |
| 52 | BTC / gold | BTC/XAU | 11-18 | 17 | 16.85 | 16.88 | MATCH | MATCH | gold/silver | -0.7% (rounded read) |
| 53 | Ratio 10 target price | BTC/XAU | | 10 x 3,785 = 37,850 | 37,419 | 37,264 (close) / 37,823 (high) | DATA | MATCH (as-of) | gold/silver | Same as #16 |
| 54 | BTC / silver | BTC/XAG | 11-18 | swept prior low (visual) | 1,401.6 | 1,394.1 | MATCH (shape) | MATCH (shape) | gold/silver | |

## Remaining gaps
- #4, #5: stablecoin aggregate is DefiLlama, 2-3% under TradingView STABLE.C. Free data could close part of it (CoinGecko stablecoins category) but TV's exact constituent list is not published.
- #48: terminal price and mCTC (coin-days-destroyed, miner balances) are not in free feeds. #47 matches without them; mid-range tooltips still drift 0.01 to 0.05. 2012-05 has little CM history to calibrate against.
- #51: TV TOTAL3 uses its own coin list. Top-150 universe is +0.027 above Ben. Not closable without TV's list.

## Regressions
- #15, #16, #53 (gold): close-basis error grew from -0.9% / -1.1% / -1.1% to -1.36% / -1.55% / -1.55% (more than half the 1% tolerance). Cause: as-of, not source. GLD-derived spot closes at 16:00 ET while Ben's print is pre-open on 11-18, and gold fell 3.2% that day. Ben's print matches the day's open within 0.12% and the prior close within 0.88%. The spot-vs-futures source gap itself is closed.
- #38: error 0.53 to 0.61 pp, inside tolerance, grew by less than half of it. No action.
- #3: the 2020 and 2022 BTC/USDT.D lows moved (1,245 to 1,590; 1,629 to 1,776) with the new universe. Shape-only row, no tolerance.
