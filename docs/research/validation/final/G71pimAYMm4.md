# G71pimAYMm4 re-score (Stock Market: The Breakdown Continues, 2026-11-17)

Counts: 23 rows, NO-EQUIV 0, unchanged MATCH not recomputed 9 (1 SPX day change, 4 and 5 SPX -10%/-20% levels, 12 NDX 2018 low date, 13, 14 and 15 fed funds, 16 10-year yield, 17 COIN), re-scored 14.
MATCH before 2 -> MATCH after 9 among re-scored. Verdict after: MATCH 9, DATA 5, MATH 0, CONVENTION 0, REGRESSED 0.
Data: data/metrics/{spx,ndx}/ta.json (`drawdown` closes, `ddIntraday` high -> low), ytd-roi.json, raw OHLC, gold/silver spot-derived raw files.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | Drop from the high | SPX | 11-17 | ~7% (TV -6.5% live) | close -6.12%; high->low -7.09% | `ddIntraday` -7.1%, `drawdown` -6.1% | CONVENTION | MATCH | drawdown | the high->low line is shipped in `price-drawdown-ath` (legend toggle, hidden by default) |
| 3 | SPX all-time high | SPX | 2026-10-06 | 7,850.75 | max high 7,844.52 | 7,844.52 (close 7,818.93) | DATA | DATA | other | -0.08%, TV feed vs Yahoo; unchanged |
| 6 | NDX off its high | NDX | 11-17 | -15.18% | close -13.52%; high->low -15.24% | `ddIntraday` -15.2%, `drawdown` -13.5% | CONVENTION | MATCH | drawdown | same toggle as #2 |
| 7 | New local low today | NDX | 11-17 | new low | intraday new, close not | intraday low 26,580.86 < 11-05 low 26,606.43; closes 27,001.78 vs 11-05 close lower | CONVENTION | MATCH | drawdown | holds on the intraday series; `ddIntraday` reads -15.2 on both days at one decimal, so the chart shows a tie, the raw lows differ |
| 8 | NDX YTD ROI latest | NDX | 11-17 | 1.062 | 1.071 | 1.069 (base 2025-12-31 close 25,249.85) | MATH + DATA | DATA | ytd | base fixed; the remaining +0.007 is Ben's live intraday price vs the close |
| 9 | NDX 2018 YTD at the low | NDX | 2018-12-24 | 0.922 | 0.906 | 0.922 (base 2017-12-29 6,396.42) | MATH | MATCH | ytd | exact |
| 10 | Tooltip Oct 6: 2018 / 2026 | NDX | Oct 6 | 1.16 / 1.24 | 1.136 / 1.239 | 1.157 (10-05) / 1.237 (10-06) | MATH (2018) | MATCH | ytd | within 0.003 |
| 11 | Tooltip Oct 24: 2018 / 2026 | NDX | Oct 24 | 1.06 / 1.15 | 1.043 / 1.149 | 1.061 / 1.147 (10-23, 10-24 is a Saturday) | MATH (2018) | MATCH | ytd | within 0.003 |
| 18 | MSTR 52w low / live | MSTR | 11-17 | low 81.81; price 97.83 | low 81.81 (06-26); close 96.50 | low 81.81 (2026-06-26); close 96.50 | DATA (live) | DATA | other | live price only (-1.4%); low exact; unchanged |
| 19 | BTC price / day low / 52w low | BTC | 11-17 | 63,722.85 / 63,297.35 / 57,736.97 | close 64,947; low 63,336; 52w 57,800.19 | close 64,908.18; low 63,228.04; 52w low 57,741.65 (2026-07-01) | DATA | DATA | btc-price | after wick rescale: day low -0.11%, 52w low +0.008% (was +0.11%); live price vs close -1.8% |
| 20 | Gold and silver new lows this week | XAU/XAG | 11-16 | new lows | silver 46.465; gold 3,835.2 | silver 11-16 low 46.57 (< summer low 54.90); gold 3,843.9 (< summer 3,961.7) | MATCH | MATCH | gold/silver | |
| 21 | Silver weekly low / live | XAG | 11-17 | L 46.551; 47.458 | 46.465; 47.288 | 46.569 (+0.04%); 11-17 close 47.268 (-0.4%) | DATA | DATA | gold/silver | weekly low now within 0.04%; live quote vs close remains |
| 22 | Stocks bottomed after metals 2018 / 2022 | SPX, gold, silver | 2018, 2022 | stocks last | gold 2022 11-03 after SPX | 2018: gold 08-16, silver 11-13, SPX 12-24. 2022: silver 09-01, gold 09-26, SPX 10-12 | DATA (gold 2022) | MATCH | gold/silver | spot gold's low is now 09-26 |
| 23 | NDX 2026 YTD path vs 2018 | NDX | 2026 | "really similar" | 1.239 vs 1.136 | 1.237 (10-06) vs 1.157 (10-05) | MATCH | MATCH | ytd | gap narrowed from 0.10 to 0.08 |

## Remaining gaps
- #8, #18, #19, #21: Ben quotes the live TradingView price; daily closes cannot match it. Free intraday data would be needed.
- #3: TV vs Yahoo high on the SPX ATH day, 0.08%; nothing to fix.

## Regressions
None. The 52-week BTC low in #19 is now within 0.01% of Ben's.
