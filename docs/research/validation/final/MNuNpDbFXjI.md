# MNuNpDbFXjI re-score (Ethereum: Dubious Speculation, 2026-11-28)

Counts: 33 rows, NO-EQUIV 1 (15), unchanged MATCH not recomputed 7 (19, 21, 29, 30, 31, 32, 33: ETH-only price rows; ETH closes and drawdown numbers are identical to the pre-fix ones), re-scored 25.
MATCH before 19 -> MATCH after 22 among re-scored. Verdict after: MATCH 22, DATA 2, REGRESSED 1, MATH 0, CONVENTION 0.
ETH raw closes did not move; BTC closes, mcaps, dominance, YTD and event windows did. Data: metrics/eth/*, metrics/mcap-aggregates.json, raw/eth, raw/btc.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ETH/BTC ratio | ETH/BTC | 11-27 | 0.02783 / 0.02780 | 0.02774 | 0.027799 (11-27), 0.027766 (11-28) | MATCH | MATCH | btc-price | -0.1%; ETH Binance close over CM BTC close |
| 2 | ETH/BTC high Aug 2025 | ETH/BTC | wk Aug 18 '25 | same week | 0.04212 on 08-24 | 0.04211 on 2025-08-24 | MATCH | MATCH | btc-price | same Mon-Sun week |
| 3 | ETH/BTC high Aug 2026 | ETH/BTC | wk Aug 17 '26 | same week | 0.03249 (08-19); 09-12 +0.6% | 0.03252 (08-19); 09-12 0.03270 (+0.5%) | MATCH | MATCH | btc-price | |
| 4 | 2018 ETH/BTC low | ETH/BTC | 2018-12 | ~0.0278 | 0.02594 | 0.02591 (2018-12-06) | MATCH | MATCH | btc-price | -6.8% vs today, "nearly" |
| 5 | ETH/BTC lower in 2019 rally | ETH/BTC | 2019 | lower | 0.01642 | 0.01637 (2019-09-06) | MATCH | MATCH | btc-price | |
| 6 | Nov 2025 ETH/BTC low | ETH/BTC | wk Nov 17 '25 | same week | 0.03227 (11-23) | 0.03226 (2025-11-23) | MATCH | MATCH | btc-price | |
| 7 | ETH mcap / BTC mcap | ETH, BTC | 11-27 | 0.17; box top ~0.57 | 0.1686; max 0.5597 | `ethBtc` 0.1686 (11-27); 0.5746 on 2018-01-14; all-time max 0.6518 on 2018-02-01 | MATCH | MATCH | dominance/mcap | ±0.02. The 0.57 is the cursor on a drawn box (frame `_130.png`), not the series max; the 2018 spike pokes above the box |
| 8 | BTC dominance ex stables | BTC | 11-27 | 67.51% | 69.82 | 67.70 (`btcDomExStables`) | DATA | MATCH | dominance/mcap | +0.19 pt, ±0.5 pt assumed. Top-150 universe closed the gap |
| 9 | BTC dom ex stables, 2021-06-30 | BTC | 2021-06-30 | 48.82% | 48.51 | 49.36 | MATCH | REGRESSED | dominance/mcap | +0.54 pt vs ±0.5. Top-150 universe on circulating mcaps applied to 2021 history; a universe/source difference, not a bug. Error grew 0.23 pt |
| 10 | ROI since Sep 2026 hike | ETH | day 72 | 0.688 | 0.6875 | 0.6875 | MATCH | MATCH | event-study | |
| 11 | Dec 2015 first-hike path | ETH | 2015-12-16 -> 2016-12 | ~1.0 first month, ~20x near d175-180, ~8.5-9x at d365 | integer steps (d72 6.0x, d180 18x, d365 8.0x) | d12 0.972 (min), d30 1.489, d72 6.776, d100 12.29, d180 20.38, d365 9.01 | MATH | MATCH | event-study | PriceUSD rounding removed (guarded by tests/cowen-calibration-data) |
| 12 | Avg Dec 2015 + Mar 2022 | ETH | day 72 | straight up | +231% | +270% (3.70x) | MATCH | MATCH | event-study | shape holds, driven by 2015 |
| 13 | Sep-midterm avg at day 113 | ETH | day 113 | 0.85 | 0.852 | 0.8517 | MATCH | MATCH | event-study | |
| 14 | 2026 between 2018 and 2022 | ETH | day 72 | qualitative | 0.434 / 1.040 / avg 0.737 / 0.688 | 0.434 / 1.040 / 0.737 / 0.6875 | MATCH | MATCH | event-study | |
| 16 | ETH drawdown now | ETH | 2026-06-06 | ~69%; TV -69.22% | intraday 69.6; close 67.6 | `ddIntraday` -69.6 (4,956.78 -> 1,505.68); `drawdown` -67.6 | CONVENTION | MATCH | drawdown | +0.4 pt vs ±1 pt. High->low line is shipped in `price-drawdown-ath` |
| 17 | 2021-22 drawdown | ETH | 2022-06-18 | ~82%; TV -82.54% | intraday 81.9; close 79.3 | `ddIntraday` -81.9; `drawdown` -79.3 | CONVENTION | MATCH | drawdown | -0.64 pt |
| 18 | 2018 drawdown | ETH | 2018-12-15 | 94-95%; TV -94.92% | intraday 94.3 | 94.3 (1,440 -> 81.79) | MATCH | MATCH | drawdown | -0.6 pt |
| 20 | BTC Jan 2021 ~30k, now ~2x | BTC | 2021-01-01 | ~30k; 2x | 29,331.69; 2.04 | 29,380.69; 2.035 (now 59,804) | MATCH | MATCH | btc-price | |
| 22 | TV BTC weekly Nov 22 '21 | BTC | wk 2021-11-22 | H59,442.02 L53,317.32 C57,322.77 (-2.29%) | H59,444 L53,256.64 C57,274.88 (-2.30%) | H59,492.69 L53,300.26 C57,248.57; open 58,665.71, open-to-close -2.42% | MATCH | MATCH | btc-price | H +0.09%, L -0.03%, C -0.13%; the percent change differs by 0.13 pp (CM-aligned weekly open vs TV's) |
| 23 | YTD ROI 2026 | ETH | 11-27 | 0.553 | 0.553 | 0.553 | MATCH | MATCH | ytd | |
| 24 | Midterm avg (2018, 2022) | ETH | 11-27 | 0.230 | 0.233 | 0.2325 | MATCH | MATCH | ytd | |
| 25 | +/-1 sigma band | ETH | 11-27 | 0.143 / 0.316 | 0.148 / 0.317 | 0.148 / 0.317 | DATA | DATA | ytd | unchanged: the 2018 base is the Binance 2018-01-01 close 754.99 vs ~772 on aggregators. +0.005 is inside ±0.01 but the cause is known, so left as DATA |
| 26 | Mid-2019 high -> Mar 2020 low | ETH | 2020-03-13 | ~75% | intraday 76.6; close 68.2 | intraday 76.6 (366.8 -> 86); close 68.2 | CONVENTION | DATA | drawdown | +1.6 pt vs ±1 pt; Ben says "about 75". Convention is available now; the residual is exchange wick differences |
| 27 | Current drawdown | ETH | 11-27 | ~66 | 65.6 / 66.5 | `drawdown` -65.6; `ddIntraday` -67.0 | MATCH | MATCH | drawdown | ±1 pt |
| 28 | 75% below the high ~ Nov 2022 low | ETH | - | "near" | 1,239 vs 1,073.53 | 1,239 (0.25 x 4,956.78) vs 1,073.53; from close ATH 1,208 | MATCH | MATCH | drawdown | qualitative |

## Remaining gaps
- #25: ETH 2018 base from Binance vs aggregators (0.005 on the band); a USD-aggregator ETH series would close it.
- #26: 1.6 pt between Burrito's intraday high/low and Ben's rounded figure; needs the TV venue's wicks.
- #9: universe difference vs ITC in 2021; ITC's list is not public, so it can only be tuned empirically.

## Regressions
- #9 BTC dominance ex stables 2021-06-30: -0.31 pt -> +0.54 pt (±0.5). Source/universe difference from the top-150 circulating-mcap build; the 2026 point improved from +2.31 to +0.19 pt on the same change.
- #22 percent-change figure grew 0.01 -> 0.13 pp (prices within 0.13%); source difference (CM-aligned weekly open), under half the tolerance.
