# Re-score: QcJlPjcOZjw (Bitcoin Q4 Dump Came Just the Same, 2026-11-12)

Counts: 25 rows | 1 NO-EQUIV | 1 unchanged MATCH (#25 hike date, not recomputed) | 23 re-scored.
MATCH among re-scored: before 14, after 22.
Verdict after: MATCH 22, DATA 1, CONVENTION 0, MATH 0, NO-FREE-DATA 0, REGRESSED 0 (none outside tolerance; two borderline, see Regressions).

Tolerances as in the source table: prices and MAs ±1%, path points ±0.02, IPO paths ±1pp, ROI header ±0.01 (assumed, same as Ta3ZE0k3XgA). Data: `data/raw/btc/daily.json` (Coin Metrics close, rescaled OHLC), `data/metrics/btc/{daily,ta,event-studies}.json`, `data/metrics/onchain-btc.json`. Scripts: `final/lib4.py` and inline python3 -I.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Spot price (TV live) | BTC | 11-12 | 71,948.97 | close 71,460 | close 71,280.42 (day 70,917–74,013) | DATA | MATCH | btc-price | -0.93%, inside ±1% but live vs close; error grew 0.2pp |
| 2 | 52-week low | BTC | 11-12 | 57,736.97 | 57,800.19 | 57,741.65 (2026-07-01) | DATA | MATCH | btc-price | +0.008% |
| 3 | Daily open | BTC | 11-12 | 74,128.37 | 74,015.20 | 73,811.64 | DATA | MATCH | btc-price | -0.43%; open rescaled by the 7-day median ratio |
| 4 | 200-day SMA | BTC | 11-12 | ~73,100 | 73,137 | 73,076.4 (`ta.sma200d`) | MATCH | MATCH | btc-price | -0.03% |
| 5 | 20W SMA (daily chart, red) | BTC | 11-12 | ~73,500 | 73,637 (140D) | 74,147.3 (`sma20w`, weekly closes + live bar); 140D 73,578.9 | MATCH | MATCH | weekly-ma | +0.88% vs read, inside ±1% but error grew 0.7pp. Ben's daily-chart line tracks the 140-day SMA (+0.11%), not the weekly-close MA |
| 6 | Weekly open | BTC | wk 11-09 | 74,717.75 | 74,851 | 74,710.17 | DATA | MATCH | btc-price | -0.01% |
| 7 | 50W SMA (weekly chart) | BTC | 11-12 | ~74,800–75,000 | 75,579 (350D) / 75,165 | 75,101.7 (`sma50w`, 50 weekly closes + live bar) | CONVENTION | MATCH | weekly-ma | +0.14% to +0.40%; weekly-close MA fix closed it |
| 8 | ROI since Sep 2026 hike | BTC | 11-12 live | 0.947 | 0.938 | 0.9369 at close (base 76,082.38); 0.9457 at Ben's live 71,949 | DATA | DATA | other | -0.0101 at close, just outside ±0.01; -0.0013 at live price. Live vs close |
| 9 | Dec 2015 path minimum | BTC | path | ~0.79 @ ~d30 | 0.784 @ d31 | 0.8099 @ d30 (path min 0.8067 @ d46) | MATCH | MATCH | event-study | +0.017 to +0.020, at the edge of ±0.02; day now d30 (was d31). Error grew 0.006 to 0.017 |
| 10 | Mar 2022 path: max / d94 / min / d365 | BTC | path | ~1.15 @ d13 / ~0.46 / ~0.38 @ d237–250 / ~0.61 | 1.154 / 0.461 / 0.384 / 0.608 | 1.1548 @ d13 / 0.4626 / 0.3834 @ d238 / 0.6093 | MATCH | MATCH | event-study | all ≤0.005 |
| 11 | Avg(Dec 2015, Mar 2022) path min | BTC | path | ~0.69 near d94 (ITC tooltip 0.68) | 0.670 @ d94 | 0.6818 @ d94 | DATA | MATCH | event-study | +0.002 vs tooltip 0.68; the one-day pre-2017 label shift is gone (CM from 2010) |
| 12 | ROI since Sep hike (Sep-midterm chart) | BTC | 11-12 live | 0.944 | 0.938 | 0.9369 at close; 0.9457 at live 71,949 | DATA | MATCH | event-study | -0.0071 at close, inside ±0.01 |
| 13 | Sep 2018 path min | BTC | path | ~0.50 @ ~d80 | 0.497 @ d80 | 0.4928 @ d80 (0.4949 @ d79) | MATCH | MATCH | event-study | -0.007 |
| 14 | Sep 2022 path min | BTC | path | ~0.86 @ d55–61 | 0.855 @ d61 | 0.8526 @ d61 (path min 0.8515 @ d49) | MATCH | MATCH | event-study | -0.007 |
| 15 | Sep 2018 path max | BTC | path | ~2.0 @ ~d273 | 2.025 @ d273 | 1.9902 @ d273 | MATCH | MATCH | event-study | -0.010 (±0.05); closer than before |
| 16 | IPO path SpaceX (d-29 / d-10 / d-7 / d0 / min @ d18) | BTC | 2026-06-12, norm d-30 | +2.2 / -15.5 / -23 / -19.8 / -26 | +2.24 / -15.83 / -23.02 / -19.84 / -26.08 | +2.38 / -16.08 / -23.19 / -19.95 / -26.19 | MATCH | MATCH | event-study | max gap 0.58pp (d-10); `roi-around-ipo` renormalised to d-30 |
| 17 | IPO path Anthropic (d-15 / d-8 last) | BTC | through 11-11 | ~-3 / ~-10.8 | -3.05 / -10.86 | -2.91 / -10.97 | MATCH | MATCH | event-study | <0.2pp |
| 18 | Realized price | BTC | 11-12 | ~54k | 53,833 | 53,833.1 | MATCH | MATCH | onchain-risk | unchanged (CM RP); -0.31% |
| 19 | RP and price, 2020-07-01 | BTC | 2020-07-01 | RP 5.81K, price 9.23K | RP 5,826; 9,232 | RP 5,826.1; price 9,241.3 | MATCH | MATCH | btc-price | +0.27% / +0.12% |
| 20 | Cycle lows below realized price (2014/15, 2018, 2020, 2022) | BTC | lows | yes x4 | yes x4 | 2015-01-14 172.0 < 312; 2018-12-15 3,131.6 < 4,613; 2020-03-13 3,784 < 5,615; 2022-11-21 15,449 < 20,291 | MATCH | MATCH | btc-price | all four still below |
| 21 | Not below realized price yet this cycle | BTC | 2025-10-06→11-12 | not yet | low/RP 1.087 | low/RP 1.0877 on 2026-02-06 | MATCH | MATCH | btc-price | same closest approach |
| 23 | Silver spot | Silver | 11-12 | 50.398 (wk L 50.12) | C 49.972, L 49.68 | O 50.413, L 49.714, C 50.014 (spot derived from SLV) | DATA | MATCH | gold/silver | close -0.76%, wk-to-date low -0.8%; both inside ±1% |
| 24 | BTC in mid-Nov 2018 | BTC | 2018-11-12 | ~6K | wk O 6,451 / C 5,662 | 11-12 close 6,320.7; wk O 6,318 / C 5,555 | MATCH | MATCH | btc-price | |

Not re-scored: #22 NO-EQUIV (terminal/balanced price); #25 unchanged MATCH (date).

## Remaining gaps
- #8: live-intraday price vs daily close, 0.0001 outside ±0.01 at close; at Ben's live price it matches. Not closable with daily data (needs intraday).
- #5: Ben's daily-chart "20W" is the 140-day SMA; Burrito's `sma20w` is the weekly-close MA (matches a weekly chart). Convention only, within tolerance.
- #9: Dec 2015 trough sits 0.017–0.020 above Ben's read; CM close on 2016-01-15 (367.8) over the 2015-12-16 close (454.1) gives 0.81 where ITC's series gives ~0.79. Source difference, free daily data won't separate the two.

## Regressions
None outside tolerance. Error grew by more than half the tolerance on:
- #5 20W SMA: +0.19% to +0.88% vs read. Cause: weekly-close MA (intended fix); Ben's daily-chart line is 140D.
- #9 Dec 2015 min: 0.006 to 0.017 (0.020 at d30). Cause: CM source vs the series ITC plots, not a formula bug.
