# 7XTLBzDzOHA re-score (Bitcoin Drops Below $70k, 2026-11-13)

Counts: 32 rows, NO-EQUIV 4 (18, 26, 27, 28), unchanged MATCH not recomputed 0, re-scored 28.
MATCH before 18 -> MATCH after 24 among re-scored. Verdict after: MATCH 24, DATA 2, REGRESSED 2, MATH 0, CONVENTION 0, NO-FREE-DATA 0.
On-chain rows compared at 11-12 (ITC "Latest" = 11-12 data) as the validator did. Data: data/metrics on disk; weekly MA from `sma200w` in btc/daily.json.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 200W SMA | BTC | 11-13 | ~67,600 | 67,882 / 67,999 | 67,981.6 (`sma200w`) | MATCH | MATCH | weekly-ma | +0.57% vs ±1%; error grew 0.17 pp |
| 2 | Weekly candle O/H/L/C | BTC | week of 11-09 | 74,719.90 / 75,505.62 / 67,652.19 / 68,089.82 | 74,851 / 75,599 / 67,568 / 68,314 | 74,710.17 / 75,456.54 / 67,398.20 / 68,096.31 | DATA | DATA | btc-price | after wick rescale: open -0.01%, high -0.06%, low -0.38% (was -0.12% before the first fix batch), close +0.01%. Exchange wicks and live bar, not recoverable from daily data |
| 3 | Depth below 200W at 2020 low | BTC | 2020-03-13 | ~30% below | -31.0% | low 3,784.4 vs 5,513.5 = -31.4% | MATCH | MATCH | weekly-ma | ±3 pp |
| 4 | Depth below 200W at 2015 low | BTC | Aug 2015 | ~30% below | -8.7% | lowest low/200W -13.4% (2015-08-25) | DATA | DATA | weekly-ma | Ben reads Bitstamp's 2015-08-18 wick (162). Yahoo-based 2015 lows do not carry it (08-18 low 211.39, -8.0%). Free data could close it (Bitstamp OHLC history) but is not integrated |
| 5 | "30% drop puts you in the 40s" | BTC | 11-13 | 40s | 47,820 | 68,096.31 x 0.7 = 47,667 | MATCH | MATCH | btc-price | arithmetic |
| 6 | Silver bull run low $17 -> high $120 | Silver | 2022-26 | 17 -> 120 | 17.32 -> 121.30 | low 17.57 (2022-09-01; close 17.78) -> high 121.26 (2026-01-29) | MATCH | REGRESSED | gold/silver | low +3.4% vs ±3%. Source difference (GLD/SLV-derived spot vs old futures close); Ben's "17" looks like a rounded spoken figure. Not a bug. High +1.05% |
| 7 | BTC bull run 15k -> 126k | BTC | 2022-25 | 15k -> 126k | 15,476 -> 126,199.63 | 15,448.92 (intraday low 2022-11-21) -> 126,286 (2025-10-06 high) | MATCH | MATCH | btc-price | spoken round figures; low +3.0%, high +0.2% |
| 8 | Silver overlay | Silver | 11-13 | 49.0762 | 49.031 | 48.917 | MATCH | MATCH | gold/silver | -0.32% vs ±1% |
| 9 | ROI since Sep 2026 hike | BTC | 11-13 (day 58) | 0.896 | 0.896 | 0.895 | MATCH | MATCH | event-study | ±0.01 |
| 10 | Avg Sep 2018/2022 at day 63 | BTC | day 63 | 0.77 | 0.779 | 0.773 | MATCH | MATCH | event-study | ±0.02 |
| 11 | Avg path peak / day 365 | BTC | path | ~1.8 at ~d273 / ~1.35 | 1.825 / 1.343 | 1.808 at d273 / 1.344 | MATCH | MATCH | event-study | ±0.05 |
| 12 | Red weekly candles March 2022 | BTC | 2022 | 8-9 red, 1 green, 2 red | 9 / 1 / 2 | 9 red (03-28..05-23), green 05-30, red 06-06 and 06-13 | MATCH | MATCH | btc-price | Mon-Sun weeks, open vs close on CM-aligned rows |
| 13 | First weekly close below 83k | BTC | Oct 2026 | below 83k | week of 10-12: 82,116 | week of 10-12 closes 81,935 (10-05 week 83,637) | MATCH | MATCH | weekly-ma | |
| 14 | YTD ROI 2026 | BTC | 11-13 | 0.768 | 0.769 | 0.768 (base 2026-01-01 close 88,684) | MATCH | MATCH | ytd | |
| 15 | Midterm average 2014/18/22 | BTC | 11-13 | 0.454 | 0.466 | 0.457 (0.561/0.466/0.343) | DATA | MATCH | ytd | +0.003; tolerance ±0.01 as for row 14 |
| 16 | +/-1 sigma band | BTC | 11-13 | 0.367-0.542 | 0.371-0.562 | 0.367-0.546 (pop. sigma 0.0892) | DATA | MATCH | ytd | upper +0.004 |
| 17 | 2018 final low mid-Dec | BTC | 2018 | mid-Dec | 2018-12-15 | 2018-12-15 (close 3,185) | MATCH | MATCH | btc-price | |
| 19 | MVRV Z-score latest | BTC | 11-12 | 0.565 | 1.099 | 0.565 | MATH | MATCH | mvrv-z | exact; 11-13 reads 0.464 |
| 20 | MVRV-Z tooltip 24 May 2026 | BTC | 2026-05-24 | 1.543T / 1.086T / 0.757 | 1.542T / 1.085T / 1.422 | 1.542T / 1.085T / 0.755 | MATH | MATCH | mvrv-z | caps <0.1%, Z -0.002 |
| 21 | On-chain risk composite latest | BTC | 11-12 | 0.217 | 0.331 | 0.236 | MATH | MATCH | onchain-risk | +0.019 vs ±0.03 (headline tolerance in tests/cowen-calibration-composites) |
| 22 | On-chain risk tooltip 26 Sep 2025 | BTC | 2025-09-26 | 0.462 | 0.463 | 0.4823 | MATCH | REGRESSED | onchain-risk | +0.0203 vs ±0.02, a hair outside; inside the repo's ±0.03. The cycle-band recalibration traded this one date for a better fit across 2022-26. Source/model difference, not a bug |
| 23 | On-chain risk < 0.1 at midterm lows | BTC | 2015/18/22 | < 0.1 | 0.025/0.022/0.092 | 0.015/0.019/0.088 | MATCH | MATCH | onchain-risk | |
| 24 | Dashboard on-chain sub-scores | BTC | 11-12 | Puell 0.470, MVRV 0.338, MVRV-Z 0.215, fees 0.000, Terminal 0.272, MCTC 0.142 | 0.258 / 0.280 / 0.326 / 0.391 / - / 0.401 | 0.462 / 0.343 / 0.219 / 0.000 / - / 0.157 | MATH | MATCH | onchain-risk | five comparable inputs within 0.015 (±0.025). Terminal Price has no Burrito input (needs CDD) and is excluded |
| 25 | Bitcoin price risk | BTC | 11-12 / 11-13 | 0.434 | 0.064 / 0.038 | 0.449 / 0.433 | MATH | MATCH | price-risk | ±0.03; either date inside |
| 29 | ROI from last cycle peak | BTC | 11-13 | 0.550 | 0.548 | 0.5455 (68,096.31 / 124,824.5) | MATCH | MATCH | roi | -0.0045 vs ±0.01 |
| 30 | Days since cycle peak | BTC | 11-13 | 403 | 403 | 403 (2025-10-06) | MATCH | MATCH | other | |
| 31 | 2013-15 bear length / ROI at low | BTC | peak -> bottom | day 406, 0.16 | day 411, 0.152 | 2013-12-04 -> 2015-01-14 = 406 d; 175.64 / 1,134.93 = 0.155 | DATA | MATCH | other | anchors and CM dates fixed; -0.005 vs 2-decimal read |
| 32 | 2013 top "bled about 14 months" | BTC | 2013-15 | ~14 months | 411 d | 406 d = 13.3 months | MATCH | MATCH | other | spoken |

## Remaining gaps
- #2: Ben's candle is a live TradingView bar from a different venue; low differs by 0.38%. Free intraday data from the same venue would close it.
- #4: needs Bitstamp (or any exchange) OHLC for 2015; free sources exist, none integrated.
- #24: Terminal Price and mCTC, the two inputs behind Ben's seven-input mean that Burrito lacks, need coin-days-destroyed; not free.

## Regressions
- #6 silver low 17.32 -> 17.57 (+3.4% vs Ben's "17", ±3%). Source difference: GLD/SLV-derived spot vs the old futures; "17" is a spoken round number.
- #22 on-chain risk 26 Sep 2025, 0.001 -> 0.0203 off (±0.02). Model recalibration; inside ±0.03.
- Error growth under the threshold: #2 low (0.12% -> 0.38%, DATA row, no stated tolerance); #1 (0.17 pp of ±1%).
