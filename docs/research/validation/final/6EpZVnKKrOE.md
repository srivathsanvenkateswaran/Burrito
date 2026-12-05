# 6EpZVnKKrOE re-score (Bitcoin Drops Below $60k, 2026-11-20)

Counts: 41 rows (row 19 split into 3 sub-rows below, 43 lines), NO-EQUIV 4 (8, 25, 36, 37), unchanged MATCH not recomputed 3 (13 NFLX, 39 SPX, 40 NDX), re-scored 36 lines (34 rows, row 19 as three).
MATCH before 21 -> MATCH after 30 among re-scored. Verdict after: MATCH 30, DATA 4, NO-FREE-DATA 1, CONVENTION 1, MATH 0, REGRESSED 0.
Method: data/metrics on disk (btc/daily.json, ta.json, event-studies.json, ytd-roi.json, onchain-btc.json, onchain-risk-btc.json, raw/*), `cycleDrawdownStats` through `chartSpec`; event paths renormalised like `renormalize()` in scripts/lib/eventStudy.ts. Scratch: final/s/.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Spot price | BTC | 11-20 intraday | ~60,000 (TV 60,045-60,098) | 11-20 close 58,951.51 | 11-20 close 58,851.02; day range 57,679.95-62,532.84 | DATA | DATA | btc-price | live quote vs UTC close; the range contains Ben's quote. Free daily data cannot close it |
| 2 | Weeks from 2025 peak to now | BTC | 11-20 | ~58 wk | 58.6 wk | 410 d = 58.6 wk (peak 2025-10-06 close 124,824.5) | MATCH | MATCH | btc-price | ±1 wk. Close-based trough still 2026-06-30; intraday trough 2026-11-21 (58.7 wk; high 126,286 on 2025-10-06, -56.4%) |
| 3 | Peak to trough weeks, 2021 | BTC | 2022-11-21 | 54 wk | 53.1 wk | 54.0 wk (peak 2021-11-08, 378 d; -76.6%) | MATH | MATCH | btc-price | peak snap now searches 7 d either side (`cycleDrawdownStats`) |
| 4 | Peak to trough weeks, 2017 | BTC | 2018-12-15 | 52 wk | 51.9 wk | 52.0 wk (2017-12-16 -> 2018-12-15, 364 d) | MATCH | MATCH | btc-price | ±1 wk |
| 5 | 2019 mini-bear length | BTC | 2019-06-26 -> 2020-03-12 | ~37 wk | 37.1 wk | 37.1 wk (12,863 -> 4,959 closes) | MATCH | MATCH | btc-price | ad hoc from closes |
| 6 | Peak to trough weeks, 2013 | BTC | to Jan 2015 | 59 wk | 58.0 wk | 58.0 wk (2013-12-04 -> 2015-01-14, 406 d) | MATCH | MATCH | btc-price | ±1 wk, at the edge. Dates now match ITC's day 406 (see 7XTLBzDzOHA #31); Ben's 59 is probably a bar count |
| 7 | 2013 peak to Aug 2015 sweep | BTC | 2015-08-24 | 90 wk | 90.3 wk | 89.7 wk (from 12-04 close); 90.3 from 11-30 | MATCH | MATCH | btc-price | ±1 wk; lowest close in Aug 2015 is 08-24 (211.96) |
| 9 | Gold 2022 low | Gold | 2022 | late Sep 2022 | 2022-11-03 $1,631 | 2022-09-26 $1,624.5 (spot from GLD) | DATA | MATCH | gold/silver | spot series fixed the futures roll flip. metals-lead-lag now shows gold 2022-09-26 |
| 10 | Gold 2018 low | Gold | 2018 | Aug 2018 | 2018-08-16 $1,176 | 2018-08-16 $1,173.9 | MATCH | MATCH | gold/silver | |
| 11 | BTC lows in those years | BTC | 2018, 2022 | Dec 2018, Nov 2022 | 12-15, 11-21 | 2018-12-15 3,185; 2022 close low 11-09 (15,758), cycle bottom 11-21 (15,778) | MATCH | MATCH | btc-price | both in Nov 2022 |
| 12 | Gold 2026 Q1 / summer / Q4 lows | Gold | 11-20 | lower Q4 low; TV ~3,559 | 11-20 3,515.4 | closes: Q1 low 03-26 4,364; summer 07-16 3,980.5; 11-20 3,526.4 | MATCH | MATCH | gold/silver | 11-20 price -0.9% vs TV (intraday vs close) |
| 14 | Total stablecoin mcap | Stablecoins | 11-20/11-24 | STABLE.C ~$291B (11-24) | 284.3B (11-20) | 284.1B (11-24); Feb low 299.8B, summer low 295.9B, 11-20 284.3B | DATA | DATA | dominance/mcap | DefiLlama all-peg total vs TV STABLE.C universe; file unchanged. Free data could close it only by restricting DefiLlama to USD pegs (not tried) |
| 15 | ROI from last cycle peak | BTC | 11-20 live | 0.483 | 0.497 / 0.473 | 11-19 0.4957, 11-20 0.4715 (peak close 124,824.5) | DATA | DATA | roi | Ben's header is live; 60,098 / 124,824.5 = 0.4815, so the formula agrees. Live price only |
| 16 | YTD ROI avg midterm 2014/18/22 | BTC | 11-26 | avg 0.370, 0.282-0.459 (sigma 0.0885) | 0.383, 0.288-0.479 | avg 0.370, sigma 0.0886, band 0.281-0.458 (per year 0.488/0.275/0.346) | DATA | MATCH | ytd | CM closes from 2010 fixed the 2014 and 2018 legs |
| 17 | On-chain risk composite | BTC | 11-19 | 0.175 | 0.2861 | 0.1916 | MATH | MATCH | onchain-risk | +0.017 vs ±0.03 (the headline tolerance in tests/cowen-calibration-composites). Five inputs vs Ben's seven |
| 18 | On-chain risk at capitulation lows | BTC | 2015/18/22 | all < 0.1 | 0.025/0.022/0.092 | 0.015/0.019/0.088 | MATCH | MATCH | onchain-risk | |
| 19a | On-chain risk history | BTC | 2022-11-11 | 0.0769 | 0.0889 | 0.099 | MATH | MATCH | onchain-risk | +0.022 vs ±0.03 |
| 19b | On-chain risk history | BTC | 2022-12-04 | 0.0830 | 0.1311 | 0.108 | MATH | MATCH | onchain-risk | +0.025 vs ±0.03 |
| 19c | On-chain risk history | BTC | 2024-06-23 | 0.447 | 0.5296 | 0.541 | MATH | NO-FREE-DATA | onchain-risk | +0.094. Ben's mean includes Terminal Price and mCTC (need coin-days-destroyed), which Burrito lacks; error grew 0.011 |
| 20 | MVRV Z-score | BTC | 11-19 | 0.274 | 0.534 | 0.274 | MATH | MATCH | mvrv-z | sigma of market cap, expanding |
| 21 | MVRV-Z below 0 at lows | BTC | 2018-12-15 / 2022-11-21 | < 0 | < 0 | -0.492 / -0.316 | MATCH | MATCH | mvrv-z | |
| 22 | First close below realized price 2018 | BTC | 2018-11-19 | Nov 19 2018 | 11-19 / 11-20 (overlay) | 2018-11-19 on both (close 4,792 < RP 4,877) | MATCH | MATCH | btc-price | the overlay day-late flip is gone with CM closes |
| 23 | 2022 realized-price crossings | BTC | 2022 | below Jun, above, below from Nov | same | below 06-13; above 07-18; below from 11-06 to 2023-01-13 (brief flips 07-25/27, 08-19, 09-10/13) | MATCH | MATCH | btc-price | |
| 24 | Realized price | BTC | 11-19 | ~53.48K | 53,403.37 | 53,403.37 | MATCH | MATCH | other | -0.15%, ±1% |
| 26 | ROI after first hike, avg Dec 2015 + Mar 2022 | BTC | day 64/65 | 0.82 | 0.816 / 0.808 | d64 0.832, d65 0.818 | MATCH | MATCH | event-study | ±0.02 |
| 27 | Current path, first hike | BTC | live 11-20 | 0.79 (header 0.789) | 0.813 / 0.774 | 0.8133 (11-19) / 0.7735 (11-20); base 2026-09-16 close 76,082.38 | DATA | DATA | event-study | base now equals Ben's 76,082; 0.789 x 76,082 = 60,029 live. Live price only |
| 28 | Average low after first hike | BTC | day 94 | 0.68 (-32%) | 0.670 | 0.682 (day 94) | DATA | MATCH | event-study | CM closes fixed the Dec 2015 window |
| 29 | Sep midterm hike: current vs avg | BTC | day 49 | 1.06 / 0.86 | 1.056 / 0.889 | 1.058 / 0.857 | DATA | MATCH | event-study | |
| 30 | "Almost the average" at today's day | BTC | day 65 | current ~ avg | avg 0.760, cur 0.774 | avg 0.754, cur 0.774 (diff 0.0197) | MATCH | MATCH | event-study | ±0.02; at the edge, error grew 0.006 |
| 31 | Shutdown study setup | BTC | through 11-19 | 2026-12-12, day -30 = 0, 7 events | same | Dec 2026 (deadline) 2026-12-12, 7 prior events | MATCH | MATCH | event-study | |
| 32 | Feb 2026 DHS at day 16 | BTC | 2026-03-02 | -27.96% | -28.01% | -27.86% (event 2026-02-14, norm -30) | MATCH | MATCH | event-study | 0.10 pt |
| 33 | Current shutdown path, day -23 | BTC | 11-19 | ~-13% | -13.26% | -13.19% | MATCH | MATCH | event-study | |
| 34 | Dec 2018 shutdown tag | - | - | "Partial" | tagged `full` | still `full` in SHUTDOWNS (scripts/lib/eventDates.ts) | CONVENTION | CONVENTION | event-study | not changed; a one-line retag to `partial` closes it |
| 35 | BTC around IPOs, day -5 | BTC | 2026-06-07 / 11-14 | SpaceX -20.21%, Anthropic -22.73% | -20.15 / -22.74 | -20.35 / -23.01 (norm -30) | MATCH | MATCH | event-study | ±0.5 pt assumed. IPO dates now 06-12 and 11-19. Errors 0.14 and 0.28 pt, see Regressions |
| 38 | 2018-19 support ~6k, low 3-4k | BTC | 2018 | 6k; 3-4k | low 3,211.72 | low close 3,185 (12-15); closes 5,859-6,267 in Jun-Aug 2018 | MATCH | MATCH | btc-price | |
| 41 | Silver lower low | Silver | 11-20 | below summer low; TV 41.88 | 41.035 | 40.984 (summer low close 55.76, 07-16) | MATCH | MATCH | gold/silver | structure matches; price -2.1% vs TV (intraday vs close), error +0.1 pp |

## Remaining gaps
- #1, #15, #27: Ben's headers use the live quote; daily closes cannot match. Free intraday data would close it, outside the daily pipeline.
- #14: TradingView STABLE.C universe vs DefiLlama all-peg total (-2.4%); needs a USD-peg-only DefiLlama total to test.
- #19c: Ben's composite includes Terminal Price and mCTC; both need coin-days-destroyed, which free Coin Metrics does not publish.
- #34: Dec 2018 is still tagged `full`; a data-file edit, no new data needed.

## Regressions
None outside tolerance. Error growth worth noting: #35 Anthropic day -5, 0.01 -> 0.28 pt (BTC closes moved from Binance to CM; source difference, not a bug); #35 SpaceX 0.06 -> 0.14 pt; #32 0.05 -> 0.10 pt; #30 0.014 -> 0.020 (at the tolerance edge).
