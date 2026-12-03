# Bitcoin: The Weight of History (L62dFZxfjEk): re-score

Counts: 34 rows. NO-EQUIV 6 (#24, 28, 30, 31, 32, 33). Unchanged MATCH not recomputed 1 (#6 NDX). Re-scored 27.
Among re-scored: MATCH before 16, after 22. After: MATCH 22, DATA 2, CONVENTION 1, NO-FREE-DATA 2, MATH 0, REGRESSED 0.
Tolerances: price ±1%, ROI ±0.02, on-chain composite and price risk ±0.03, dashboard inputs ±0.025. Burrito on-chain composite is the five-input `risk` field in `onchain-risk-btc.json` (not the old `riskPct`).

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Spot | BTC | 2026-11-24 | 59,49x–59,77x | 59,832 | 59,790.66 | MATCH | MATCH | btc-price | Close is CM PriceUSD now |
| 2 | "Lower low" | BTC | 2026-11-21 | yes (wick ~55k) | wick 55,130; no lower close than 58,624.71 | low 55,036.11 < 57,741.65 (07-01) < 60,057 (02-06); lowest 2026 close still 58,525.08 (06-30), 11-20 close 58,851 | CONVENTION | CONVENTION | btc-price | Ben reads wicks; close-based tables still say no lower low. `ddIntraday` −56.4% on 11-21 does carry the wick |
| 3 | Gold price | Gold | 2026-11-24 | TV 3,566–3,570 | 3,561.9 | 3,554.72 | MATCH | MATCH | gold/silver | −0.3%; lows 2026-03-26 4,364 / 07-16 3,980.5 / 10-30 3,884.9 / 11-20 3,526.4 fit the described shape |
| 4 | Silver price | Silver | 2026-11-24 | TV 41.05–41.08 | 40.76 | 40.84 | MATCH | MATCH | gold/silver | −0.55% (was −0.8%) |
| 5 | Stablecoin total new low | Stablecoins | 2026-11-24 | STABLE.C 291.06B | 284.11B | 284.11B (low 283.39B on 11-22) | DATA | DATA | dominance/mcap | −2.4%, DefiLlama universe differs; not touched by the fixes |
| 7 | Realized price | BTC | 11-23/24 | ~53,000 | 53,152 / 53,099 | 53,152.28 / 53,099.11 | MATCH | MATCH | other | Realized price = CM cap / MVRV / supply |
| 8 | Realized-price tooltips | BTC | 2026-11-20, 11-19, 2019-05-05, 2025-10-09 | 58.77K & 53.34K / 61.95K & 53.48K / 5.75K & 4.37K / 121.7K & 54.92K | 58,851 & 53,262 / 61,881 & 53,403 / 5,728 & 4,374 / 121,603 & 54,961 | same | MATCH | MATCH | btc-price | Price ≤0.15%, RP ≤0.15% |
| 9 | 2022 below realized | BTC | 2022 | below summer 2022 into 2023 | below 06-13 … 2023-01-13 | below 06-13; durably 11-06 → above 2023-01-13 | MATCH | MATCH | btc-price | |
| 10 | 2018 below realized | BTC | 2018–19 | ~2018-11-20; April 2019 | 11-19 (CM) / 11-20 (exchange) | below 2018-11-19; above 2019-04-02 | MATCH | MATCH | btc-price | One date now, price series is CM |
| 11 | 2014–15 episodes | BTC | 2014–15 | Oct; late Oct/Nov; Dec→Jan; back above Oct 2015 | as listed | below 10-04→10-08; 10-29→11-05; 12-17 onward; above 2015-10-23 | MATCH | MATCH | btc-price | Identical crossings |
| 12 | 2018 vs 2026 analog lows | BTC | 2018, 2026 | lows in Feb and summer; Nov breakdown | 2018: 02-05 / 06-28; 2026: 02-05 / 06-30 | 2018 summer low 06-28 (5,858.6); 2026: 02-05 63,494.7 (02-06 low 60,057), 06-30 58,525.1; 11-20 breakdown | MATCH | MATCH | btc-price | |
| 13 | Realized price zoomed | BTC | 2026-11-19 | 61.95K / 53.48K | 61,881 / 53,403 | same | MATCH | MATCH | btc-price | |
| 14 | ROI after first hike, avg (Dec 2015, Mar 2022) at day 75 | BTC | day 75 | 0.87 | 0.851 | 0.868 (0.964, 0.772) | DATA | MATCH | event-study | CM history from 2010 fixed the Dec 2015 leg. `event-studies.json`, mean of 1+pct |
| 15 | ROI since Sep 2026 hike | BTC | 11-24 | 0.781 (live) | 0.785 | 0.786 (day 69, 59,790.66 / 76,082.38) | MATCH | MATCH | event-study | +0.005 |
| 16 | Midterm hike avg (2018, 2022) at day 115 | BTC | day 115 | 0.85 | 0.851 | 0.853 (0.571, 1.135) | MATCH | MATCH | event-study | |
| 17 | Current vs 2018 / 2022 | BTC | day 69 | between them, near average | 0.785 / 0.891 / 0.611 / avg 0.751 | 0.786 / 0.889 / 0.602 / avg 0.745 | MATCH | MATCH | event-study | |
| 18 | Gold 2022 bottom vs BTC 2022 bottom | Gold, BTC | 2022 | gold Sep, BTC Nov | gold 11-03 (+38 d late) | gold low close 2022-09-26 (1,624.5); BTC low close 2022-11-09 | DATA | MATCH | gold/silver | Spot-derived gold now lows in Sep |
| 19 | Gold 2018 vs BTC 2018 | Gold, BTC | 2018 | gold Aug, BTC Dec | 08-16 / 12-15 | 08-16 / 12-15 (3,185) | MATCH | MATCH | gold/silver | |
| 20 | Gold 2008 low vs S&P | Gold, SPX | 2008–09 | gold Oct 2008, S&P Mar 2009 | gold 2008-11-13 $705; SPX 2009-03-09 | gold low close 2008-11-12 (711.3; 10-24 close 733.6); intraday low 10-22 (670.5); SPX 2009-03-09 | DATA | DATA | gold/silver | GLD-derived closes put the low in Nov; the wick is in Oct |
| 21 | On-chain risk composite | BTC | 2026-11-23 | 0.165 | 0.2954 | 0.1894 | MATH | MATCH | onchain-risk | +0.024. Five-input mean equals Ben's mean of the same five inputs (0.188) within 0.002; missing Terminal Price and mCTC inputs |
| 22 | Puell / MVRV / MVRV-Z | BTC | 2026-11-23 | 0.480 / 0.254 / 0.156 | 0.392 / 0.180 / 0.193 | 0.4834 / 0.2575 / 0.1595 | MATH | MATCH | mvrv-z | ≤0.004; MVRV-Z now σ(mcap) |
| 23 | Fees / MCTC | BTC | 2026-11-23 | 0.000 / 0.049 | 0.377 / 0.334 | 0.000 / 0.0468 | MATH | MATCH | onchain-risk | |
| 25 | On-chain risk history | BTC | 2019-09-27 | 0.322 | 0.3684 | 0.2765 | MATH | NO-FREE-DATA | onchain-risk | −0.046, outside ±0.03. Error flipped sign: in 2019 the missing Terminal Price (needs coin-days destroyed) and mCTC inputs carry weight |
| 26 | On-chain risk lows | BTC | – | lows below current | 2015 0.025, 2018 0.022, 2022 0.071–0.092 | min 2011 0.012, 2015 0.015, 2018 0.017, 2022 0.086 | MATCH | MATCH | onchain-risk | |
| 27 | Price risk | BTC | 2026-11-23 | 0.387 | 0.01 | 0.398 | MATH | MATCH | price-risk | +0.011 |
| 29 | Fear & Greed risk | BTC | 2026-11-23 | 0.441 | alternative.me 11 | alternative.me 11 (11-29: 11) | DATA | NO-FREE-DATA | other | ITC's index is its own 0–1 blend; only alternative.me is free |
| 34 | "Close to 55" | BTC | 2026-11-21 | ~55k | 55,130 | 55,036.11 | MATCH | MATCH | btc-price | |

## Remaining gaps
- #2 CONVENTION: close-based lowest-close tables ignore the 11-21 wick; could be closed by an intraday-low column (data already in `raw/btc`).
- #5 DATA: aggregate coin universe differs from TradingView STABLE.C; a CoinGecko stablecoin-category series might get closer, not certain.
- #20 DATA: GLD-derived closes put the 2008 low in November; the Oct low shows in intraday lows only. LBMA fixings (free) could settle the close-based date.
- #25 NO-FREE-DATA: 2019 composite needs Terminal Price (CDD) and mCTC; mCTC inputs exist, Terminal Price does not.
- #29 NO-FREE-DATA: ITC's Fear & Greed risk is proprietary.

## Regressions
None. #21's error fell from +0.130 to +0.024 (near the ±0.03 edge but inside). #25 kept the same magnitude (+0.046 to −0.046) with a flipped sign.
