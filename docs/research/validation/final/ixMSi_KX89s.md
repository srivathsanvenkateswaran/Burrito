# Re-score: ixMSi_KX89s (The Anthropic IPO, 2026-11-19)

Counts: 38 rows | 4 NO-EQUIV (#1, 20, 31, 32) | 18 unchanged MATCH (#2, 3, 4, 5, 7, 8, 9, 11, 12, 18, 19, 21, 22, 23, 26, 30, 35, 38; equities, dates and untouched series) | 16 re-scored.
MATCH among re-scored: before 10, after 12.
Verdict after: MATCH 12, DATA 2, CONVENTION 1, NO-FREE-DATA 1, MATH 0, REGRESSED 0.

Tolerances from the source file: prices ±1%, % moves ±1pp, day counts ±1, RSI ±2. Dominance ±0.5pp (stated in j-JVi02_C88). Data: `data/raw/btc/daily.json`, `data/metrics/btc/{daily,event-studies}.json`, `data/metrics/ndx/ytd-roi.json`, `data/metrics/mcap-aggregates.json`.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 6 | SpaceX IPO day "June 11" | SPCX | 2026-06 | Thursday June 11 (speech); chart uses June 12 | first bar 06-12 | event table still 2026-06-12 (SpaceX), 2026-11-19 (Anthropic) | CONVENTION | CONVENTION | other | first-trade-day rule; unchanged |
| 10 | Nasdaq futures on IPO day | NQ1! | 11-19 pre-mkt | 27,743, +2.05% | NDX cash open +1.69%, high +2.33% | NDX cash open +1.689%, high +2.335% (prior close 27,116.26) | DATA | NO-FREE-DATA | other | needs intraday NQ futures; cash index only |
| 13 | BTC bar on SpaceX IPO day | BTC | 2026-06-11 | H 63,842.20 L 61,464.91 C 63,562.25 +3.39% | H 63,933 L 61,511 C 63,626 +3.44% | H 63,840.28 L 61,421.77 C 63,475.32 +3.32% | MATCH | MATCH | btc-price | H 0.00%, L -0.07%, C -0.14% |
| 14 | BTC day high 11-19 | BTC | 11-19 | H 63,995.06 (partial day) | full-day H 64,081 | full-day H 63,971.66 | MATCH | MATCH | btc-price | -0.04% |
| 15 | 21st-of-month local highs | BTC | Jul/Sep/Oct 21 | local highs | 07-21, 09-21, 10-21 are ±10d max highs | 07-21 66,884, 09-21 87,409 and 10-21 84,732 are each the ±10d max high; 08-21 is not (peak 08-28 81,486) | MATCH | MATCH | btc-price | clean again with the median-ratio rescale |
| 16 | BTC low ~18 days after SpaceX IPO | BTC | | day 18 (about 20) | day 18, -26.08% | day 18, -26.19% (min of path) | MATCH | MATCH | event-study | |
| 17 | IPO path d-30 base; Anthropic line ends ~-24% | BTC | | Anthropic ~-24% | d-1 -24.05% | d-1 -24.13% | MATCH | MATCH | event-study | |
| 24 | NDX YTD 2026 latest | NDX | 11-18 | 1.074 | 1.0739 | 1.0740 (`ytd-roi`; 27,116.26 / 25,249.85) | MATCH | MATCH | ytd | equity base = prior year's last close; 0 |
| 25 | NDX YTD 2018 points | NDX | 2018-11-20 / 11-27 / 12-31 | 1.02 / 1.05 / 0.990 | 1.0204 / 1.0476 / 0.9896 | 1.0204 / 1.0476 / 0.9896 (`ytd-roi` shows 1.02 / 1.048 / 0.99) | MATCH | MATCH | ytd | ≤0.002; unchanged |
| 27 | 2018 BTC rally from Nov 18, top ~Nov 29, bottom mid-Dec | BTC | 2018 | Nov 18 / Nov 29 / mid-Dec | green, H 4,450 on 11-29, low 12-15 | 11-18 green (+0.99%); bounce high 11-29 H 4,383.8 (11-24 wick 4,393.1 is 0.2% higher); low 12-15 (3,131.6) | MATCH | MATCH | btc-price | |
| 28 | Dec 2018 shutdown path min | BTC | 2018-12-15 (d-7) | -26.15% | -26.51% | -25.99% (norm d-30) | DATA | MATCH | event-study | -0.16pp; Binance USDT discount removed with CM closes |
| 29 | Average of 7 shutdowns (shape) | BTC | | sold off, leveled, sold off, rose | -11% d-10, -14% d0, -20.8% d16, -9.6% d30 | -11.5% d-10, -14.1% d0, -20.0% d16 (min), -9.9% d30 | MATCH | MATCH | event-study | arithmetic mean at d-30 base; same shape |
| 33 | BTC daily RSI Nov 2018 trough | BTC | 2018-11-17..20 | 17, green day, then 9; TV trough ≈10 | 19.5 / 21.9 / 12.7 / 10.5 (11-17..11-20) | 17.2 / 21.4 (green) / 12.1 / 9.3 (`rsi14`) | DATA | MATCH | btc-price | 17 -> green -> 9 now reproduced; USDT-discount closes gone |
| 34 | BTC daily RSI now | BTC | 11-19 intraday | ~24 | 24.3 | 24.7 (Wilder, 11-19 at 63,687); 11-18 close 21.4 | MATCH | MATCH | btc-price | +0.7 |
| 36 | TOTAL / ETH.D / BTC.D / USDT.D | crypto | 11-19 ~13:37 UTC | TOTAL 2.16T, ETH.D 10.22, BTC.D 59.36, USDT.D 8.11 | 11-18: 2.099T, 10.33, 60.28, 8.759 | 11-18: 2.159T, 10.04, 58.59, 8.113 (11-19: 2.131T, 10.05, 58.40, 8.221) | DATA | DATA | dominance/mcap | TOTAL -0.05% and USDT.D +0.003 now match, ETH.D -0.18; BTC.D -0.77pp (11-18) / -0.96pp (11-19) outside ±0.5. Sign flipped from +0.92pp. Timing explains most of it: BTC was 63,687 live vs 62,897 at the 11-18 close (+1.3%); marking only BTC to live gives BTC.D 58.89 (-0.47pp), TOTAL 2.175T (+0.7%), estimate not a data point |
| 37 | (TOTAL2-USDT)/BTC, (TOTAL3-USDT)/BTC | crypto | 11-19 | 0.55, 0.38 | 0.513, 0.342 | 11-18: 0.568, 0.397 (11-19: 0.572, 0.399) | DATA | DATA | dominance/mcap | +0.018 / +0.017 (+0.022 / +0.019 at 11-19 close); no stated tolerance, taken as ±0.02. Same BTC.D gap as #36 |

Not re-scored: NO-EQUIV #1, #20, #31, #32; unchanged MATCH list above.

## Remaining gaps
- #10: NQ futures pre-market move needs intraday futures data. Not available free at that granularity.
- #36, #37: BTC.D is 0.8–1.0pp below TradingView; Most of the gap is intraday timing (see #36 note), the rest is not isolated. Closable only by matching TV's TOTAL composition (free proxy: CoinGecko global history, which has its own universe).
- #6: IPO day-0 convention; Ben says June 11 and plots June 12. Keep the first-trade-day rule.

## Regressions
None.
