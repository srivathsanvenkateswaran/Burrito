# Bitcoin: Dubious Speculation (HcruM-mYz5E), re-scored

Counts: total 18; NO-EQUIV 1; unchanged MATCH (not recomputed) 1; re-scored 16. Among re-scored: MATCH before 13, after 14. Verdict after: MATCH 14, DATA 2.

Unchanged MATCH not recomputed: row 14 (FOMC / shutdown dates). NO-EQUIV: row 18 (supply in profit/loss).

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Price | BTC | 2026-11-15/16 | ~65,000 (TV 65,317) | 11-15 close 65,351 | 11-15 close 65,189.11 (-0.20% vs TV) | MATCH | MATCH | btc-price | tol ±1% |
| 2 | Weekly drop "over 12%" | BTC | week of 11-09 | >12% | open 74,851 -> close 65,351 = -12.69% | open 74,710.17 -> close 65,189.11 = -12.74% | MATCH | MATCH | drawdown | Mon-Sun UTC weeks |
| 3 | Open to week low "almost 17%" | BTC | week of 11-09 | ~-17% | 74,851 -> 62,006 = -17.2% | 74,710.17 -> 61,850.17 = -17.21% | MATCH | MATCH | drawdown | Intraday low from median-rescaled candles; tol ±0.5pp |
| 4 | "Another 17% near RP ~$54k" | BTC | 11-15 | ~$54k | 65,000 x 0.83 = 53,950; RP 53,680 | 65,000 x 0.83 = 53,950; RP 53,679.66 | MATCH | MATCH | other | Ben ~54k vs RP -0.6% (tol ±1%) |
| 5 | Day low / 52-week low (TV) | BTC | 11-15 | 62,026.75 / 57,736.97 | 62,006 / 57,800.19 | 61,850.17 / 57,741.65 | DATA | MATCH | drawdown | -0.29% / +0.01% vs TV, within ±1% (same tol as price rows); 52w low now 57,741.65 (2026-07-01) |
| 6 | Day-of-month pivots (21st highs, mid-month lows) | BTC | Jul-Nov 2026 | 21st highs, mid-month lows | ±7d swing highs 07-21, 09-21, 10-02, 10-21; lows 08-14, 09-15, 10-15, 11-15 | Highs: 07-21 (66,884), 09-21 (87,409, now the unique September high), 10-02 (87,219, slightly lower), 10-21 (84,732). Lows: 08-14, 09-15, 10-15, 11-15 | MATCH | MATCH | other | ±7-day swing points on intraday highs/lows; 09-21 near-tie gone |
| 7 | 2015 fake-out single-week drop "about 40%" (TV L 162.00 C 228.53 -12.07%) | BTC | week of 2015-08-17 | ~-40% (wick) | H 256.7 L 222.1 C 231.0; h->l -13.5%, o->c -9.8% | H 260.93 L 211.39 C 228.67 (C +0.06% vs TV); h->l -18.99%, o->c -11.68% | DATA | DATA | drawdown | Close matches TV; the 162 Bitstamp flash-crash wick is still absent. Free Bitstamp daily OHLC would close it |
| 8 | 2020 single-week drop "about 50%" (TV -52.32%) | BTC | week of 2020-03-09 | -52.32% | 8,179 -> 3,782 = -53.8% | 8,192.93 -> 3,784.43 = -53.81% | MATCH | MATCH | drawdown | -1.5pp, tol ±2pp |
| 9 | 2022 two-week drop "34%" / "36.5% from wick high" (TV -36.47%, 39,958.72 -> 25,385.38) | BTC | weeks of 2022-05-02/09 | -34% / -36.47% | prior close -> low -30.6%; high -> low -33.3% (low 26,700) | prior close 38,459 -> low 26,677.30 = -30.63%; high 40,014.28 -> low = -33.33% (+3.1pp vs TV) | DATA | DATA | drawdown | TV low 25,385 is USD-quoted index; Binance USDT pair low 26,677 on the Luna depeg. A USD-quoted free source (Bitstamp/Coinbase OHLC) could close it |
| 10 | 2022 second two-week drop "45%" (TV -44.89%) | BTC | weeks of 2022-06-06/13 | -44.89% | -44.5% | 31,725.72 -> 17,592.19 = -44.55% (+0.34pp) | MATCH | MATCH | drawdown | tol ±1pp |
| 11 | "From the local high about 18%" | BTC | week of 11-09 | ~-18% | 75,599 -> 62,006 = -18.0% | 75,456.54 -> 61,850.17 = -18.03% | MATCH | MATCH | drawdown |  |
| 12 | "From the week before 23%" (drawn -21.07%) | BTC | weeks of 11-02/09 | -23% spoken / -21.07% drawn | high->low -23.6%; open->low -20.9% | 11-02 high 81,053.05 -> 61,850.17 = -23.69%; 11-02 open 78,171.21 -> low = -20.88% | MATCH | MATCH | drawdown | tol ±1pp |
| 13 | Dec 2018 analogue final low mid-Dec near FOMC | BTC | 2018-12 | mid-Dec | lowest close 3,211.72 and low 3,156.26 on 12-15 | lowest close 3,185.07, low 3,131.57, both on 2018-12-15 | MATCH | MATCH | btc-price | Date unchanged |
| 15 | ROI into Anthropic IPO (norm day -30): d-7 / d-6 / d-5 / d-4 | BTC | through 11-15 | -13.9 / -17.7 / -22.7 / -21.4 % | -13.94 / -17.72 / -22.74 / -21.29 | -14.01 / -17.86 / -23.01 / -21.36 | MATCH | MATCH | event-study | `roi-around-ipo` Anthropic window (event 2026-11-19), renormalised from day 0 to -30; ≤0.3pp, tol ±1pp |
| 16 | ROI around SpaceX IPO (d-29 / d-10 / d-7 / d0 / min) | BTC | SpaceX 2026-06-12 | +2.2 / -15.5 / -23 / -19.8 / -26 % @ d+18 (QcJlPjcOZjw #16) | +2.24 / -15.83 / -23.02 / -19.84 / -26.08 | +2.38 / -16.08 / -23.19 / -19.95 / -26.19 @ d+18 | MATCH | MATCH | event-study | ≤0.6pp, tol ±1pp (SpaceX window renormalised to -30) |
| 17 | First-hike and Sept-midterm-hike overlays "tracking the average" | BTC | day 61 | qualitative | Sep 2026 0.851; Sep-midterm avg 0.726; first-hike avg 0.800 | Sep 2026 0.854; Sep-midterm avg 0.713 (0.573, 0.853); first-hike avg 0.803 (0.879, 0.727); arithmetic means | MATCH | MATCH | event-study | Qualitative; all from `event-studies.json`, multiples from day 0 |

## Remaining gaps
- Row 7: Bitstamp August 2015 wick (162) absent; free Bitstamp daily OHLC (public API) could close it.
- Row 9: May 2022 low 25,385 (USD index) vs Binance USDT 26,700; free USD-quoted OHLC (Bitstamp/Coinbase) could close it, or a high->low view with both exchange sets.

## Regressions
- None. Row 5 low error 0.03% -> 0.29% (still within ±1%; before-state wicks were rescaled per day, now by a 7-day median); row 8 gap 1.3 -> 1.5pp, tol ±2pp.
