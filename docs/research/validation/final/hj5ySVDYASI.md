# Bitcoin: The Capitulation Spiral (hj5ySVDYASI): re-score

Counts: 30 rows. NO-EQUIV 4 (#12, 16, 29, 30). Unchanged MATCH not recomputed 2 (#27, 28 SPX weekly close and 52-week low). Re-scored 24.
Among re-scored: MATCH before 12, after 19. After: MATCH 19, DATA 5, MATH 0, REGRESSED 0. (Mixed rows are scored on their weaker half: #2, #7, #20 were DATA before.)
Tolerances: price ±1%, ROI/event values ±0.02, on-chain composite and price risk ±0.03, inputs ±0.025, YTD ratio ±0.5 pp, drawdown ±1 pp. Weekly candles are Monday–Sunday UTC from `raw/btc/daily.json`.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Price below 200W SMA | BTC | 11-14 | below | 64,150 vs 67,913 | 63,820.73 vs `sma200w` 67,960.2 (−6.1%) | MATCH | MATCH | weekly-ma | Weekly-close SMA |
| 2 | Lows ~30% below 200W | BTC | 2020 / 2015 | ~30% | 2020 −31.0% / 2015 −8.7% | 2020-03-13 low −31.4%; 2015-08-25 low −13.4% (close −8.2%) | MATCH / DATA | DATA | weekly-ma | 2020 half matches; 2015 half is the 2015-08-18 Bitstamp flash-crash wick (TV low 162) that CM lows do not carry |
| 3 | ROI since hike header | BTC | 11-14 live | 0.865 | 0.842 | 0.8388 (close 63,820.73 / 76,082.38); 0.8649 at Ben's live 65,800 | DATA | DATA | event-study | Live vs close, exact at the live price |
| 4 | Sep 2026 path tooltip day 59 | BTC | day 59 | 0.86 | 0.842 | 0.8388 | DATA | DATA | event-study | Same as #3 |
| 5 | Avg (Dec 2015, Mar 2022) day 59 | BTC | day 59 | 0.79 | 0.778 | 0.795 (0.858, 0.731) | DATA | MATCH | event-study | CM history from 2010 |
| 6 | Avg day 65 | BTC | day 65 | 0.82 | 0.808 | 0.818 | DATA | MATCH | event-study | |
| 7 | Avg path low | BTC | path | day 94, 0.68 | day 94, 0.670 | day 94, 0.682 (Dec 2015 leg 0.901) | DATA | MATCH | event-study | |
| 8 | Day count | BTC | 11-14 | day 59 | 59 | 59 | MATCH | MATCH | event-study | |
| 9 | Mar 2022 weekly candles | BTC | 2022 | 8–9 red then stabilise, final drop | 9R, 1G, 2R | weeks 03-28 → 05-23 red ×9, 05-30 green, 06-06 and 06-13 red | MATCH | MATCH | btc-price | |
| 10 | BTC vs S&P YTD | BTC/SPX | 11-14 | −31.98% | −32.04% | −31.94% (live 65,800; base 2025-12-31 closes) | MATCH | MATCH | ytd | −0.04 pp; close basis −33.98% |
| 11 | BTC vs gold YTD | BTC/XAU | 11-14 | −16.46% | −16.14% | −16.46% (live); −18.98% on close | MATCH | MATCH | ytd | Spot-derived gold removed the 0.3 pp gap |
| 13 | On-chain risk | BTC | 11-13 | 0.195 | 0.297 | 0.2158 | MATH | MATCH | onchain-risk | +0.021 |
| 14 | Puell / MVRV / MVRV-Z / fees | BTC | 11-13 | 0.446 / 0.309 / 0.194 / 0.000 | 0.195 / 0.236 / 0.280 / 0.392 | 0.442 / 0.3141 / 0.199 / 0.000 | MATH | MATCH | mvrv-z | ≤0.005 |
| 15 | Price risk | BTC | 11-13 | 0.414 | 0.038 | 0.433 (11-14: 0.409) | MATH | MATCH | price-risk | +0.019 |
| 17 | Realized price as target | BTC | 11-14 | level | 53,730 | 53,730.2 | MATCH | MATCH | other | |
| 18 | 2014 weekly candles | BTC | Dec 2014–Jan 2015 | 5 red, 1 green, drop | 5R, 1G, −25.9% | weeks 12-01 … 12-29 red ×5 (−0.4 … −17.2%); 01-05 green +1.2%; 01-12 −20.9% | MATCH | MATCH | btc-price | |
| 19 | Jan 2015 bounce | BTC | Jan 2015 | 255 → 303 (+18.8%) | 263.17 → 297.99 (+13.2%) | low 258.36 (01-04) → high 300.17 (01-07) = +16.2% | DATA | DATA | btc-price | Levels +1.3% / −0.9%, ratio 2.6 pp under Ben; rescaled Yahoo lows/highs |
| 20 | Weekly candle 2014-12-22 | BTC | 2014-12-22 | L 310.00, C 316.94, −1.20% | L 316.1, C 316.1 | O 321.22, L 311.18, C 317.01 (−1.31%) | DATA | MATCH | btc-price | Low +0.4%, close +0.02% |
| 21 | Weekly candle 2015-01-12 | BTC | 2015-01-12 | L 166.45, C 211.03, −21.04% | L 172, C 199.8 (−27.6%) | O 267.54, L 172.00, C 211.13 (−21.08%) | DATA | DATA | btc-price | Close +0.05% but low +3.3% (Bitstamp vs rescaled Yahoo low) |
| 22 | 2018 weekly candles | BTC | Nov–Dec 2018 | 1 bounce week | −27.8 / +1.8 / −14.8 / −9.0 | 11-19 −28.6%, 11-26 +3.3%, 12-03 −13.6%, 12-10 follows | MATCH | MATCH | btc-price | |
| 23 | "Only a 12% drop" | BTC | week of 11-09 | −12% | −12.1% live | −11.93% (open 74,710.17 → live 65,800); −14.5% on 11-14 close | MATCH | MATCH | btc-price | |
| 24 | 200-day SMA no support | BTC | 11-14 | cut through | 200D 73,031 vs 64,150 | 200D 72,968 vs 63,820.73 | MATCH | MATCH | btc-price | |
| 25 | Nasdaq Q4 drawdown | NDX | to 11-13 | ~15% | −14.71% close | −14.7% close; −15.2% `ddIntraday` (11-05) | MATCH | MATCH | drawdown | |
| 26 | S&P drawdown | SPX | to 11-13 | ~6–6.5% | −5.95% close | −5.9% close; −6.3% `ddIntraday` | MATCH | MATCH | drawdown | |

## Remaining gaps
- #2 DATA (2015 half): the Bitstamp 2015-08-18 wick (162.00) is absent from CM lows (200.01). Bitstamp's free public OHLC history could close it.
- #19, #21 DATA: Yahoo-era 2015 lows sit 1.3–3.3% above Bitstamp's; Bitstamp OHLC would close them.
- #3, #4 DATA: Ben's in-progress point is the live price; Burrito stores daily closes. At the live price (65,800) the ROI is 0.8649 vs 0.865. Not closable from daily data.

## Regressions
None.
