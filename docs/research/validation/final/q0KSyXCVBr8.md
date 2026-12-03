# Re-score: "A Bitcoin Thanksgiving" (q0KSyXCVBr8)

Counts: 22 rows total | 1 NO-EQUIV (#21) | 4 unchanged MATCH, not recomputed (#17, 18, 19, 22: NDX event study and study config) | 17 re-scored.
Among the 17 re-scored: MATCH before 10, after 17. After: MATCH 17, DATA 0, MATH 0, CONVENTION 0, REGRESSED 0.

Data used: data/metrics/btc/event-studies.json study `roi-around-thanksgiving`, midterm filter, re-normalised with `summarizeStudy` / `valueAt` (`ev1.mts b`, `e`), through 2026-12-01 (the 2026 window's day 0 is 11-26). BTC data/raw/btc/daily.json for #20.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2026 path, norm day 0 | BTC | 2026-11-26 | d-60 about +40%, trough about -3% at d-6 | +39.45 / -2.68 | +39.69 / -2.59 | MATCH | MATCH | event-study | |
| 2 | Tooltip d-57, norm 0 | BTC | 2026-09-30 | 2026 38.23%; avg 23.69% | 38.04; 23.75 | 38.34; 23.70 | MATCH | MATCH | event-study | +0.11 / +0.01 pp |
| 3 | Midterm average low, norm 0 | BTC | | low at day 48; avg d48 -17.12% | d48 -13.54; trough -19.17 at d49 | trough -17.30 at d48 | DATA | MATCH | event-study | 0.18 pp. Pre-2017 date shift gone (CM closes) |
| 4 | Secondary low about day 22 | BTC | | d22, about -13% | -13.63 at d22 | -13.14 at d22 (local min) | MATCH | MATCH | event-study | |
| 5 | Tooltip Day 60 avg, norm 0 | BTC | | -1.70% | -3.97 | -1.82 | DATA | MATCH | event-study | 0.12 pp |
| 6 | 2026 value, norm -60 | BTC | 2026-11-26 | -28.40% | -28.43 (d-1) | -28.41 (d0) | MATCH | MATCH | event-study | Window low is -30.27 at d-6 |
| 7 | Tooltip d23, norm -60, 2018 | BTC | 2018-12-15 | -52.60% | -52.12 | -52.48 | DATA | MATCH | event-study | 0.12 pp, was 0.48 |
| 8 | Tooltip d23, norm -60, 2014 | BTC | 2014-12-20 | -12.05% | -20.43 | -12.11 | DATA | MATCH | event-study | 0.06 pp, was 8.4 |
| 9 | Tooltip d23, norm -60, 2022 | BTC | 2022-12-17 | -10.65% | -10.80 | -10.74 | MATCH | MATCH | event-study | |
| 10 | 2014-15 bottom, norm -60 | BTC | 2015-01 | about -53% | -57.05 at d49 | -53.23 at d48 | DATA | MATCH | event-study | |
| 11 | 2026 value, norm -90 | BTC | 2026-11-26 | -22.31% | -22.34 (d-1) | -22.26 (d0) | MATCH | MATCH | event-study | |
| 12 | Tooltip d-9, norm -90, 2026 | BTC | 2026-11-17 | -16.63% | -16.57 | -16.48 | MATCH | MATCH | event-study | 0.15 pp |
| 13 | Tooltip d-9, norm -90, 2018 | BTC | 2018-11-13 | -6.34% | -3.35 | -6.42 | DATA | MATCH | event-study | 0.08 pp, was 3.0 (Binance USDT premium gone) |
| 14 | 2014 trough, norm -90 | BTC | 2015-01-14 | about -66% at d48 | -66.05 at d49 | -65.49 at d48 | DATA (day only) | MATCH | event-study | Day now matches |
| 15 | "2026 has not drawn down as much as 2015" | BTC | | qualitative | -24.27 vs -66.05 | -24.28 (d-6) vs -65.49 | MATCH | MATCH | event-study | |
| 16 | "Almost hit the average max drawdown", norm -60 | BTC | | qualitative | avg trough -34.46 at d49 | avg trough -32.87 at d48; 2026 -28.4 now, -30.27 low | MATCH (qualitative) | MATCH (qualitative) | event-study | |
| 20 | 2026 Feb, July, Q4 lows | BTC | 2026 | qualitative | 60,000; 57,800; 55,130 | 60,057 (02-06); 57,840 (07-01); 55,045 (11-21) | MATCH | MATCH | btc-price | Lows of the daily bar |

Unchanged (not recomputed): #17 NDX header -14.90%, #18 NDX troughs, #19 NDX 2018 path, #22 event set config. Spot-check for #17/#18 from `ev1.mts b` NDX output: -14.90 at d0, -18.23 at d-6, 2018 -21.67 at d32.

## Remaining gaps
- None. Every BTC Thanksgiving tooltip is within 0.2 pp of ITC.

## Regressions
None. #2 moved 0.19 to 0.11 pp on the 2026 value and 0.06 to 0.01 on the average; #6, #11, #12 moved by under 0.1 pp.
