# Re-score: Ta3ZE0k3XgA (Bitcoin: Dubious Speculation, 2026-11-27)

Counts: 37 rows | 5 NO-EQUIV (#15, 23, 25, 33, 35) | 3 unchanged MATCH (#19 day count, #22 Fed date, #24 NDX) | 29 re-scored.
MATCH among re-scored: before 20, after 23.
Verdict after: MATCH 23, DATA 5, REGRESSED 1, CONVENTION 0, MATH 0, NO-FREE-DATA 0.

Tolerances from the source rows. Drawdown rows #7–#13 are scored on the rebuilt `ddIntraday` (OHLC rescaled by the 7-day centred median of CM close / candle close). Data: `data/raw/btc/daily.json`, `data/metrics/btc/{ta,ytd-roi,event-studies}.json`, `data/metrics/onchain-btc.json`, `data/raw/{gold,silver}/daily.json`.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Spot | BTC | 11-27 | ~59,000; TV live 59,474 | close 59,923 | close 59,804.12 | MATCH | MATCH | btc-price | +0.56% vs TV live (±1.5%) |
| 2 | YTD ROI 2026 latest | BTC | 11-27 | 0.668 (live 59,344) | 0.675 | 0.6743 at close; 0.6692 at 59,344 (base 88,684.22) | MATCH | MATCH | ytd | +0.006 at close, +0.001 at the same price (±0.01) |
| 3 | YTD ROI Feb 14, 2017–2026 | BTC | Feb 14 | 1.02, .702, .946, 1.43, 1.66, .892, 1.34, 1.17, 1.03, .787 | 1.038, .706, .946, 1.437, 1.656, .891, 1.336, 1.172, 1.031, .786 | 1.015, .703, .935, 1.445, 1.662, .897, 1.338, 1.177, 1.031, .787 | MATCH | MATCH | ytd | max error 1.16% (2019: .935 vs .946) and 1.05% (2020); 2017 improved from 1.8% to 0.5%. Within ±2% |
| 4 | YTD ROI Feb 14, 2011–2016 | BTC | Feb 14 | 3.57, .847, 2.05, .886, .817, .936 | 3.60, 1.129, 1.789, .833, .738, .905 | 3.567, .847, 2.046, .889, .818, .934 | DATA | MATCH | ytd | CM PriceUSD from 2010 closed the pre-2017 gap; max error 0.3% |
| 5 | YTD midterm average and ±1σ | BTC | 11-27 | avg ~0.37, band 0.29–0.44 | 0.378, 0.289–0.468 | 0.372, 0.284–0.460 (arithmetic mean, pop. σ) | MATCH | MATCH | cycle-avg | upper band +0.020 (±0.03), mean +0.002 |
| 6 | Post-Thanksgiving path (2014/2018/2022) | BTC | d+90 | 2014 down, 2018 down, 2022 up | -34.6%, -9.2%, +45.7% | -35.5%, -8.6%, +45.7% | MATCH | MATCH | event-study | same directions |
| 7 | 2021–22 bear drawdown | BTC | 2022-11 | 77% | close 76.6; intraday 77.6 | close 76.7; `ddIntraday` 77.6 (69,016 → 15,449, trough 2022-11-21) | MATCH | MATCH | drawdown | +0.6pt |
| 8 | 2011 bear drawdown | BTC | 2011-11 | 94% | 93.2 | 92.7 (29.0 → 2.1, close = intraday) | DATA | DATA | drawdown | -1.3pt; error grew 0.5pt. CM daily points, no wicks before 2014-09 |
| 9 | 2013–15 bear drawdown | BTC | 2015-01 | 87% | 84.9 | 84.8 intraday (1,134.9 → 172.0); close 84.5 | DATA | DATA | drawdown | -2.2pt; the 2013 peak is a daily point (no wick). Closable with Bitstamp OHLC |
| 10 | 2017–18 bear drawdown | BTC | 2018-12-15 | 84% | close 83.2; intraday 84.1 | `ddIntraday` 84.4 (20,123 → 3,132); close 83.8 | CONVENTION | MATCH | drawdown | +0.4pt on the shipped intraday series |
| 11 | Current drawdown from ATH | BTC | 2026-11-21 | 56% | close -3 to -4pt; intraday 56.3 | `ddIntraday` -56.4 on 11-21 (126,286 → 55,036); close -53.1 (06-30) | CONVENTION | MATCH | drawdown | +0.4pt |
| 12 | Jun 2019 high → Mar 2020 low | BTC | 2020-03-13 | 71% | close 63.3; intraday 72.9 | intraday 72.7 (13,858 → 3,784); close 61.4 | CONVENTION | DATA | drawdown | +1.7pt, outside ±1. Burrito's wicks (13,858 / 3,784) are near Binance's (~13,970 / 3,782); Ben's TV index values are lower |
| 13 | Step differences between cycle drawdowns | BTC | – | 7, 3, 7, 21 | 8.3, 0.8, 6.5, 21.3 | 7.9, 0.4, 6.8, 21.2 | DATA | DATA | drawdown | step 2 is 2.6pt off (inherits #9) |
| 14 | Low ~55,000 | BTC | 2026-11-21 | ~55,000 | 55,130 | 55,036.11 | MATCH | MATCH | btc-price | +0.07% |
| 16 | Avg(Dec 2015, Mar 2022) at d94 | BTC | d94 | 0.68 (tooltip), ~32% | 0.670 | 0.6818 (-31.8%) | MATCH | MATCH | event-study | +0.002; error shrank from 0.010 |
| 17 | ROI since Sep 16 hike | BTC | 11-27 | 0.779 (d72) | 0.786 at close | 0.786 at close (base 76,082.38); path max 1.137, min 0.7735 @ d65 | MATCH | MATCH | event-study | +0.007 (±0.01), unchanged |
| 18 | Sep-midterm avg bottom day | BTC | – | day 80 or 81 | d80 (0.712) | d80 and d81 tie at 0.709 | MATCH | MATCH | event-study | 0 days |
| 20 | Sep-midterm avg at d73 | BTC | d73 | 0.72 | 0.721 | 0.7203 | MATCH | MATCH | event-study | +0.0003 |
| 21 | ROI since Sep hike (Sept chart header) | BTC | 11-27 live | 0.775 | 0.786 at close | 0.786 at close | MATCH | MATCH | event-study | value unchanged. +0.011 at close, a hair over ±0.01; it equals 0.775 at a live price of 59,060 (intraday effect, as accepted before) |
| 26 | Gold TV weekly candle Feb 9 '26 | Gold | wk 2026-02-09 | C 5,042.200, +74.930 (+1.51%) | C 5,046.3 (+1.34%) | C 5,037.23, +78.34 (+1.58%) | MATCH | MATCH | gold/silver | -0.10% close; Oct 26 wk low 3,872.8, Nov 2 wk +4.7%, Nov 9 and 16 down |
| 27 | Silver top ~120, ~55 mid-Oct, low 50s–high 40s, 1-wk bounce | Silver | 2026 | ~120 / ~55 / high 40s | 121.3 / 55.55 / 48.885 | 121.26 (01-29) / 55.64 (10-14) / 48.885 wk low (10-26); Nov 2 wk +5.1%, Nov 9 -5.8%, Nov 16 -16.2% | MATCH | MATCH | gold/silver | spot from SLV |
| 28 | Silver current weekly candle | Silver | wk 11-23 | H 44.5865 L 38.2040 C 43.5450 +5.64% | H 44.30 L 40.052 C 43.167 | H 44.245 L 38.226 C 43.682 +6.58% | DATA | MATCH | gold/silver | L +0.06% (the spot wick is now in the series), H -0.77%, C +0.31%; weekly % change +0.94pp |
| 29 | Bear length 2013→2015 | BTC | 2015-01-14 | ~59 wks | 58 | 58.0 (2013-12-04 → 2015-01-14) | MATCH | MATCH | drawdown | -1 wk (±1) |
| 30 | Bear length 2018 | BTC | 2018-12-15 | ~52 wks | 52 | 52.0 (2017-12-16 → 2018-12-15) | MATCH | MATCH | drawdown | |
| 31 | Bear length 2022 | BTC | 2022-11 | ~54 wks | 54 (→ 2022-11-21) | 53.7 high→low (2021-11-10 → 2022-11-21); close-to-close 52.3 (→ 2022-11-09) | MATCH | MATCH | drawdown | the intraday low is back on 11-21 (15,449 vs 15,550 on 11-09). Burrito's close-based bottom (`detectCycles`) is still 11-09, so a close-based "since the low" count stays 12 days early |
| 32 | Current bear length | BTC | 2026-11-27 | ~59 wks | 59 | 59.6 (2025-10-06 → 11-27) | MATCH | MATCH | drawdown | |
| 34 | Realized price | BTC | 11-25 | RP 53.09K, BTC 60.36K | RP 53,047.8; close 60,458 | RP 53,047.8; CM price 60,267.6 | MATCH | MATCH | onchain-risk | RP -0.08%, price -0.15% |
| 36 | TV weekly candles (4 BTC weeks) | BTC | 2021-03-15, 2026-03-23, 06-29, 07-20 | see source table | closes ≤0.1%, wicks ≤0.9% | closes ≤0.12%; wicks ≤0.25% except 2026-07-20 L -1.04%; 2021-03-15 weekly change -4.10% vs Ben -2.74% | MATCH | REGRESSED | btc-price | wicks now fit (2021-03-15 H +0.25%), one low is 0.04pp over ±1%; the weekly-change gap remains: CM close on 2021-03-14 is 59,905 vs ~58,968 on exchanges |
| 37 | TV weekly candle 2015-08-31 | BTC | wk 2015-08-31 | H 248.48 L 225.31 C 240.97 +4.77% | H 235.74 L 227.24 C 235.74 +2.66% | H 243.71 L 226.13 C 240.81 +5.15% | DATA | DATA | btc-price | close -0.07%, low +0.36%; high -1.92% still outside |

Not re-scored: NO-EQUIV #15, #23, #25, #33, #35; unchanged MATCH #19, #22, #24.

## Remaining gaps
- #8, #9, #13: pre-2017 BTC has no intraday wicks (CM daily point). Free closes with real highs/lows exist (Bitstamp OHLC, CryptoDataDownload) but weren't wired in.
- #12: Jun 2019 peak and Mar 2020 low come from Binance wicks; Ben's TV index gives 71% vs 72.7%. Not closable with free data.
- #37: 2015 weekly high comes from a daily average; Bitstamp daily OHLC would close it.
- #36: CM PriceUSD differs from exchange closes by up to ~1.6% on volatile days, which moves weekly % changes.

## Regressions
- #36 weekly candles: the 2026-07-20 low is 0.04pp outside ±1% and the 2021-03-15 weekly change is 1.4pp off. Cause: CM close on 2021-03-14. Source difference.
- #31 is no longer a regression on the high-to-low measure (53.7 wks); a close-based bottom date is still 2022-11-09.
- Error grew by over half the tolerance, still inside: #3 2019 (0 to -1.16% of ±2%); #8 still DATA (-0.8 to -1.3pt).
