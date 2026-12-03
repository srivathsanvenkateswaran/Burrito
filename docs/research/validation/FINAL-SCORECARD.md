# Final validation scorecard: Burrito vs Ben Cowen (ITC), branch `feat/itc-parity`

Recomputed on 2026-12-02 after merging fix-math, fix-composites, fix-risk and fix-data, plus this pass's BTC wick fix (below). Data through 2026-12-01; full compute pipeline re-run. Per-video re-scored tables (with notes and recompute methods) are in `validation/final/<videoId>.md`; this file aggregates them.

## 1. Overall counts

| | Rows |
|---|---|
| Rows in the 20 validation tables | 643 (645 lines; 6EpZVnKKrOE #19 is split into three) |
| NO-EQUIV (no Burrito counterpart; not scored) | 71 |
| MATCH on series the fixes did not touch (equities, DXY, macro dates; not recomputed) | 102 |
| Re-scored on this branch | 472 |

| Scope | MATCH before | MATCH after |
|---|---|---|
| Re-scored rows (472) | 295 (62.5%) | 400 (84.7%) |
| All scoreable rows (574 = 472 + 102) | 397 (69.2%) | 502 (87.5%) |

Verdict transitions among the 472 re-scored rows:

| Before → after | Rows |
|---|---|
| MATH → MATCH | 36 |
| DATA → MATCH | 64 |
| CONVENTION → MATCH | 12 |
| MATCH → MATCH | 288 |
| MATCH → REGRESSED | 7 |
| DATA → REGRESSED (error grew) | 1 |
| MATH → DATA / NO-FREE-DATA / MATH | 4 / 2 / 4 |
| DATA → DATA / NO-FREE-DATA / CONVENTION | 40 / 3 / 1 |
| CONVENTION → CONVENTION / DATA | 7 / 3 |

Verdicts after: MATCH 400, DATA 47, REGRESSED 8, CONVENTION 8, NO-FREE-DATA 5, MATH 4. Formula gaps (MATH) fell from 46 to 4.

Remaining 72 non-MATCH rows by cause:

| Cause | Rows | Closable with free data? |
|---|---|---|
| Ben's live intraday quote vs a daily close (formula agrees at his price) | 15 | No (needs intraday feed; not a gap in the math) |
| Missing exchange wicks: pre-2014 BTC is close-only, the 2015-08-18 Bitstamp flash crash (162), the USD-quoted Luna low (25,385), gold's 1970s fixings, GLD's US-session range | 14 | Mostly yes: Bitstamp daily OHLC (free API) for BTC 2011-09 → 2017; not for 1970s gold |
| BTC/ETH close source on fast days: Coin Metrics' 00:00 UTC reference rate vs the exchange / CoinMarketCap close ITC shows (2016-01-15, 2021-03-14, 2022-05-09/11, near-threshold weekly SMA crosses, ETH 2015-12-16) | 12 | Partly; see section 4 (no single free series fits all of Ben's numbers) |
| Ben's rounded/verbal figure, or a labelling convention (Dec 2018 shutdown tag, IPO first-trade day, close vs wick wording) | 7 | Dec 2018 retag to `partial` is a free one-line fix; the rest are not gaps |
| Stablecoin universe (DefiLlama all-peg total 2.2–2.4% under TradingView STABLE.C) | 5 | Unknown: TV's constituent list is not published |
| Missing on-chain inputs (Terminal Price, mCTC need coin-days-destroyed) | 3 | No |
| Gold/silver spot source (GLD/SLV-derived vs TV spot) | 3 | No free tick spot; residuals 1.6–3.4% on chart reads |
| Model calibration (price risk per asset, gold risk 1.0 ladder, one on-chain risk date) | 3 | Yes in principle (refit constants), at the cost of other fits |
| Coin universe / dominance timing (BTC.D at Ben's live minute, (TOTAL3−USDT)/BTC, 2021 dominance) | 3 | No (TradingView's TOTAL constituents) |
| Other non-free data (NQ futures intraday, ITC's own Fear & Greed blend, SPY total return) | 3 | SPY total return yes (Yahoo adjusted close); others no |
| Vendor difference on non-BTC series (DXY one-day settle, SPX ATH print) | 2 | No |
| Quantile fan level (9–10% under ITC at every quantile) | 2 | Unknown: formula unresolved |

## 2. Per-family tables (Ben, before, after, verdict)

Rows re-scored on this branch, grouped by metric family. "Cause" is filled for rows that are not MATCH.

### price-risk (10 rows; MATCH 0 → 8)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 7XTLBzDzOHA #25 | Bitcoin price risk (BTC) | 11-12 / 11-13 | 0.434 | 0.064 / 0.038 | 0.449 / 0.433 | MATH | MATCH |  |
| 81PqhlATQSo #30 | Price risk (Gold) | 2026-11-23 | 0.404 at 3,654.62 | 0.939 | 0.413 (`daily.json`); 0.424 at ITC's 3,654.62 | MATH | MATCH |  |
| 81PqhlATQSo #31 | Price at risk 0.000 (Gold) | 2026-11-23 | 3,055.51 | no 0.0 row (0.1 → 867) | 3,039.22 | MATH | MATCH |  |
| 81PqhlATQSo #32 | Price at risk 0.25 / 0.5 (Gold) | 2026-11-23 | 3,412.96 / 3,812.46 | 0.5 → 1,780.57 | 3,388.19 / 3,777.24 | MATH | MATCH |  |
| 81PqhlATQSo #33 | Price at risk 1.000 (Gold) | 2026-11-23 | 5,081.97 | 0.9 → 3,091 | 5,325.56 | MATH | MATH | model calibration (price-risk per asset, gold risk 1.0, on-… |
| 81PqhlATQSo #34 | "Could drop to ~3,000" (Gold) | – | ≈ risk 0 (3,055) | 3,000 ↔ risk 0.89 | 3,000 ↔ risk 0.00 (risk 0 at 3,039) | MATH | MATCH |  |
| Kx7sy1Evczk #5 | "Fiat Risk" per asset (BTC ETH XRP BNB SOL TRX DOGE LINK SP… | 2026-11-30 | 0.380 0.472 0.272 0.295 0.327 0.541 0.057 0.343 0.622 0.783 | 0.010 0.010 0.302 0.012 0.021 0.178 0.010 0.166 0.963 null | At Ben's quote: 0.382 0.349 0.233 0.180 0.260 0.325 0.115 0.332 0.616 0.745 (st… | MATH | MATH | model calibration (price-risk per asset, gold risk 1.0, on-… |
| Kx7sy1Evczk #6 | Bitcoin Risk now / 1M / 1Y / 4Y ago (BTC) | 11-30, 10-30, 2025-11-3… | 0.381 / 0.473 / 0.412 / 0.234 | 0.010 / 0.114 / 0.526 / 0.043 | 0.382 (at 58,117.17) / 0.476 / 0.414 / 0.235 (stored `risk`: 0.391 on the 59,58… | MATH | MATCH |  |
| L62dFZxfjEk #27 | Price risk (BTC) | 2026-11-23 | 0.387 | 0.01 | 0.398 | MATH | MATCH |  |
| hj5ySVDYASI #15 | Price risk (BTC) | 11-13 | 0.414 | 0.038 | 0.433 (11-14: 0.409) | MATH | MATCH |  |

### mvrv-z (8 rows; MATCH 2 → 8)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 6EpZVnKKrOE #20 | MVRV Z-score (BTC) | 11-19 | 0.274 | 0.534 | 0.274 | MATH | MATCH |  |
| 6EpZVnKKrOE #21 | MVRV-Z below 0 at lows (BTC) | 2018-12-15 / 2022-11-21 | < 0 | < 0 | -0.492 / -0.316 | MATCH | MATCH |  |
| 7XTLBzDzOHA #19 | MVRV Z-score latest (BTC) | 11-12 | 0.565 | 1.099 | 0.565 | MATH | MATCH |  |
| 7XTLBzDzOHA #20 | MVRV-Z tooltip 24 May 2026 (BTC) | 2026-05-24 | 1.543T / 1.086T / 0.757 | 1.542T / 1.085T / 1.422 | 1.542T / 1.085T / 0.755 | MATH | MATCH |  |
| HNuV6mayKmk #40 | MVRV-Z latest (BTC) | 11-17 | 0.370 | 0.715 | 0.367 (0.305 on 11-18) | MATH | MATCH |  |
| HNuV6mayKmk #41 | MVRV-Z below zero at past bottoms, not this cycle (BTC) | history | yes / not yet | 2026 min 0.34; peaks 13.5 / 12.3 / 7.9 | 2026 min 0.18 (06-30); negative at 2011-10 (-0.69), 2015-01 (-0.60), 2018-12 (-… | MATCH | MATCH |  |
| L62dFZxfjEk #22 | Puell / MVRV / MVRV-Z (BTC) | 2026-11-23 | 0.480 / 0.254 / 0.156 | 0.392 / 0.180 / 0.193 | 0.4834 / 0.2575 / 0.1595 | MATH | MATCH |  |
| hj5ySVDYASI #14 | Puell / MVRV / MVRV-Z / fees (BTC) | 11-13 | 0.446 / 0.309 / 0.194 / 0.000 | 0.195 / 0.236 / 0.280 / 0.392 | 0.442 / 0.3141 / 0.199 / 0.000 | MATH | MATCH |  |

### onchain-risk (25 rows; MATCH 8 → 21)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 6EpZVnKKrOE #17 | On-chain risk composite (BTC) | 11-19 | 0.175 | 0.2861 | 0.1916 | MATH | MATCH |  |
| 6EpZVnKKrOE #18 | On-chain risk at capitulation lows (BTC) | 2015/18/22 | all < 0.1 | 0.025/0.022/0.092 | 0.015/0.019/0.088 | MATCH | MATCH |  |
| 6EpZVnKKrOE #19a | On-chain risk history (BTC) | 2022-11-11 | 0.0769 | 0.0889 | 0.099 | MATH | MATCH |  |
| 6EpZVnKKrOE #19b | On-chain risk history (BTC) | 2022-12-04 | 0.0830 | 0.1311 | 0.108 | MATH | MATCH |  |
| 6EpZVnKKrOE #19c | On-chain risk history (BTC) | 2024-06-23 | 0.447 | 0.5296 | 0.541 | MATH | NO-FREE-DATA | missing on-chain inputs (Terminal Price, mCTC need CDD) |
| 7XTLBzDzOHA #21 | On-chain risk composite latest (BTC) | 11-12 | 0.217 | 0.331 | 0.236 | MATH | MATCH |  |
| 7XTLBzDzOHA #22 | On-chain risk tooltip 26 Sep 2025 (BTC) | 2025-09-26 | 0.462 | 0.463 | 0.4823 | MATCH | REGRESSED | model calibration (price-risk per asset, gold risk 1.0, on-… |
| 7XTLBzDzOHA #23 | On-chain risk < 0.1 at midterm lows (BTC) | 2015/18/22 | < 0.1 | 0.025/0.022/0.092 | 0.015/0.019/0.088 | MATCH | MATCH |  |
| 7XTLBzDzOHA #24 | Dashboard on-chain sub-scores (BTC) | 11-12 | Puell 0.470, MVRV 0.338, MVRV-Z 0.215, fees 0.000, Terminal 0.272, MC… | 0.258 / 0.280 / 0.326 / 0.391 / - / 0.401 | 0.462 / 0.343 / 0.219 / 0.000 / - / 0.157 | MATH | MATCH |  |
| HNuV6mayKmk #47 | On-chain risk, 7 inputs (BTC) | 11-17/18 | 0.188 | 0.3047 / 0.2956 | 0.2056 (11-17) / 0.1952 (11-18) | MATH | MATCH |  |
| HNuV6mayKmk #48 | On-chain risk history tooltips (BTC) | 2025-05-03 / 2019-05-01… | 0.483 / 0.251 / 0.284 / 0.172 | 0.565 / 0.318 / 0.393 / null | 0.506 / 0.239 / 0.292 / 0.122 | MATH | DATA | missing on-chain inputs (Terminal Price, mCTC need CDD) |
| HNuV6mayKmk #49 | On-chain risk at Mar 2020 low (BTC) | 2020-03-12 | below 0.1 incl. wick | 0.174 | 0.119 on 03-12; min 0.0886 on 03-16 | MATH | MATCH |  |
| Kx7sy1Evczk #31 | On-chain risk composite now / 1M / 1Y / 4Y (BTC) | 11-30, 10-30, 2025-11-3… | 0.151 / 0.277 / 0.345 / 0.077 | 0.249 / 0.388 / 0.336 / 0.125 | 0.165 / 0.288 / 0.342 / 0.098 (11-29 basis 0.170 / 0.297 / 0.340 / 0.091) | MATH | MATCH |  |
| Kx7sy1Evczk #32 | On-chain components MVRV, MVRV-Z, Puell, MC/Thermo, fees (n… | as row 31 | MVRV .240/.412/.483/.093; MVRV-Z .146/.267/.343/.063; Puell .432/.592… | MVRV .171/.346/.412/.079; MVRV-Z .184/.379/.483/.076; Puell .194/.422… | 11-29 dates (ITC data lag): MVRV .245/.403/.484/.090; MVRV-Z .151/.261/.341/.05… | MATH | MATCH |  |
| Kx7sy1Evczk #33 | On-chain risk "resets below 0.1; not in 2026" (BTC) | - | qualitative | lows 0.025 / 0.020 / 0.071; 2026 low 0.171 | lows 0.015 (2015-01-14) / 0.017 (2018-12-16) / 0.086 (2022-11-27); 2026 low 0.1… | MATCH | MATCH |  |
| L62dFZxfjEk #21 | On-chain risk composite (BTC) | 2026-11-23 | 0.165 | 0.2954 | 0.1894 | MATH | MATCH |  |
| L62dFZxfjEk #23 | Fees / MCTC (BTC) | 2026-11-23 | 0.000 / 0.049 | 0.377 / 0.334 | 0.000 / 0.0468 | MATH | MATCH |  |
| L62dFZxfjEk #25 | On-chain risk history (BTC) | 2019-09-27 | 0.322 | 0.3684 | 0.2765 | MATH | NO-FREE-DATA | missing on-chain inputs (Terminal Price, mCTC need CDD) |
| L62dFZxfjEk #26 | On-chain risk lows (BTC) | – | lows below current | 2015 0.025, 2018 0.022, 2022 0.071–0.092 | min 2011 0.012, 2015 0.015, 2018 0.017, 2022 0.086 | MATCH | MATCH |  |
| QcJlPjcOZjw #18 | Realized price (BTC) | 11-12 | ~54k | 53,833 | 53,833.1 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #34 | Realized price (BTC) | 11-25 | RP 53.09K, BTC 60.36K | RP 53,047.8; close 60,458 | RP 53,047.8; CM price 60,267.6 | MATCH | MATCH |  |
| ZNy4XdW59dc #20 | On-chain composite (BTC) | 2026-11-20 | 0.149 | 0.2595 | 0.1769 | MATH | MATCH |  |
| ZNy4XdW59dc #21 | On-chain history point (BTC) | 2026-06-22 | 0.186 | 0.2442 | 0.1902 | MATH | MATCH |  |
| ZNy4XdW59dc #22 | On-chain lows (BTC) | – | below 0.1 | 0.025 / 0.022 / 0.071–0.092 | 2015 0.015, 2018 0.017, 2022 0.086 | MATCH | MATCH |  |
| hj5ySVDYASI #13 | On-chain risk (BTC) | 11-13 | 0.195 | 0.297 | 0.2158 | MATH | MATCH |  |

### composite/macro (5 rows; MATCH 1 → 5)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 1hKTd6hW33g #14 | Global net liquidity "trending down" (Global) | 2026-11-25 | no value on screen; 25.004 $T per Kx7sy1Evczk #39 | 16.214 $T | 24.82 $T (US 5.83 + ECB 6.453 + BoJ 3.931 + PBoC 7.578 + BoE 1.029) | DATA | MATCH |  |
| 1hKTd6hW33g #15 | "Net liquidity topped late 2021" (Global) | - | late 2021 | peak 23.467 $T 2021-09-15 | peak 30.74 $T 2021-09-15 (30.59 on 2022-01-05) | MATCH | MATCH |  |
| Kx7sy1Evczk #39 | Global net liquidity latest (Global) | 2026-11-25 | $25.004T | $16.214T (-35%) | $24.82T (-0.74%) | DATA | MATCH |  |
| Kx7sy1Evczk #40 | Global net liquidity (Global) | 2025-08-20 | $25.518T | $18.064T | $25.541T (+0.09%) | DATA | MATCH |  |
| Kx7sy1Evczk #41 | Fall since 2021 peak "about $5T" (Global) | - | ~$5T (chart peak ~$30T early 2022) | peak 23.467T -> 16.214T = -7.25T | peak 30.74T (2021-09-15; 30.59T on 2022-01-05) -> 24.82T = -5.92T (-5.77T from … | DATA | MATCH |  |

### ytd (34 rows; MATCH 20 → 30)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 6EpZVnKKrOE #16 | YTD ROI avg midterm 2014/18/22 (BTC) | 11-26 | avg 0.370, 0.282-0.459 (sigma 0.0885) | 0.383, 0.288-0.479 | avg 0.370, sigma 0.0886, band 0.281-0.458 (per year 0.488/0.275/0.346) | DATA | MATCH |  |
| 7XTLBzDzOHA #14 | YTD ROI 2026 (BTC) | 11-13 | 0.768 | 0.769 | 0.768 (base 2026-01-01 close 88,684) | MATCH | MATCH |  |
| 7XTLBzDzOHA #15 | Midterm average 2014/18/22 (BTC) | 11-13 | 0.454 | 0.466 | 0.457 (0.561/0.466/0.343) | DATA | MATCH |  |
| 7XTLBzDzOHA #16 | +/-1 sigma band (BTC) | 11-13 | 0.367-0.542 | 0.371-0.562 | 0.367-0.546 (pop. sigma 0.0892) | DATA | MATCH |  |
| 81PqhlATQSo #13 | YTD ROI 2026 latest (Gold) | 2026-11-27 | 0.847 | 0.841 | 0.847 (3,652.59 / 4,313.13, base 2025-12-31) | MATCH | MATCH |  |
| 81PqhlATQSo #14 | YTD ROI 2026 peak (Gold) | 2026-01-29 | ≈1.23 (chart read) | 1.228 | 1.252 (01-29; 01-28 1.248) | MATCH | REGRESSED | gold/silver spot source (GLD/SLV-derived) |
| 81PqhlATQSo #15 | YTD ROI 2026-03-30 (Gold) | 2026-03-30 | tooltip 1.03 | 1.045 | 1.047 (4,516.4 / 4,313.1) | DATA | DATA | gold/silver spot source (GLD/SLV-derived) |
| 81PqhlATQSo #16 | YTD ROI 2018-03-29 (Gold) | 2018-03-29 | "1.0x" | 1.007 | 1.018 | MATCH | MATCH |  |
| G71pimAYMm4 #8 | NDX YTD ROI latest (NDX) | 11-17 | 1.062 | 1.071 | 1.069 (base 2025-12-31 close 25,249.85) | MATH | DATA | live intraday quote vs daily close |
| G71pimAYMm4 #9 | NDX 2018 YTD at the low (NDX) | 2018-12-24 | 0.922 | 0.906 | 0.922 (base 2017-12-29 6,396.42) | MATH | MATCH |  |
| G71pimAYMm4 #10 | Tooltip Oct 6: 2018 / 2026 (NDX) | Oct 6 | 1.16 / 1.24 | 1.136 / 1.239 | 1.157 (10-05) / 1.237 (10-06) | MATH | MATCH |  |
| G71pimAYMm4 #11 | Tooltip Oct 24: 2018 / 2026 (NDX) | Oct 24 | 1.06 / 1.15 | 1.043 / 1.149 | 1.061 / 1.147 (10-23, 10-24 is a Saturday) | MATH | MATCH |  |
| G71pimAYMm4 #23 | NDX 2026 YTD path vs 2018 (NDX) | 2026 | "really similar" | 1.239 vs 1.136 | 1.237 (10-06) vs 1.157 (10-05) | MATCH | MATCH |  |
| HNuV6mayKmk #9 | NDX YTD ROI latest (NDX) | 11-17 | 1.069 | 1.0694 | 1.069 (ytd-roi 6.9%) | MATCH | MATCH |  |
| HNuV6mayKmk #10 | NDX YTD 2018 at Dec 7 (NDX) | 2018-12-07 | 1.03 | 1.0339 | 1.034 (3.4%) | MATCH | MATCH |  |
| Kx7sy1Evczk #24 | YTD ROI hover 2026-05-24 (BTC) | 2026-05-24 | 0.868 | 0.867 | 0.868 (-13.2%) | MATCH | MATCH |  |
| Kx7sy1Evczk #25 | Midterm-year avg (2014, 2018, 2022) +/-1 sigma on May 24 (B… | 2026-05-24 | 0.628 (0.572-0.684) | 0.633 (0.573-0.693) | 0.629 (0.563..0.701 -> 0.572-0.686); paths 0.701 / 0.563 / 0.623 | MATCH | MATCH |  |
| Kx7sy1Evczk #26 | YTD 2026 latest (BTC) | 2026-11-30 intraday | 0.655 | 0.671 (close) | 58,117.17 / 88,684.22 = 0.6553 at Ben's price (close 0.672) | DATA | MATCH |  |
| MNuNpDbFXjI #23 | YTD ROI 2026 (ETH) | 11-27 | 0.553 | 0.553 | 0.553 | MATCH | MATCH |  |
| MNuNpDbFXjI #24 | Midterm avg (2018, 2022) (ETH) | 11-27 | 0.230 | 0.233 | 0.2325 | MATCH | MATCH |  |
| MNuNpDbFXjI #25 | +/-1 sigma band (ETH) | 11-27 | 0.143 / 0.316 | 0.148 / 0.317 | 0.148 / 0.317 | DATA | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Ta3ZE0k3XgA #2 | YTD ROI 2026 latest (BTC) | 11-27 | 0.668 (live 59,344) | 0.675 | 0.6743 at close; 0.6692 at 59,344 (base 88,684.22) | MATCH | MATCH |  |
| Ta3ZE0k3XgA #3 | YTD ROI Feb 14, 2017–2026 (BTC) | Feb 14 | 1.02, .702, .946, 1.43, 1.66, .892, 1.34, 1.17, 1.03, .787 | 1.038, .706, .946, 1.437, 1.656, .891, 1.336, 1.172, 1.031, .786 | 1.015, .703, .935, 1.445, 1.662, .897, 1.338, 1.177, 1.031, .787 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #4 | YTD ROI Feb 14, 2011–2016 (BTC) | Feb 14 | 3.57, .847, 2.05, .886, .817, .936 | 3.60, 1.129, 1.789, .833, .738, .905 | 3.567, .847, 2.046, .889, .818, .934 | DATA | MATCH |  |
| ZNy4XdW59dc #11 | NDX YTD ROI latest (NDX) | 2026-11-20 | 0.991 | 0.993 | 0.991 | MATH | MATCH |  |
| ZNy4XdW59dc #12 | NDX YTD ROI 2018-12-13 (NDX) | 2018-12-13 | 1.06 | 1.039 | 1.058 | MATH | MATCH |  |
| hj5ySVDYASI #10 | BTC vs S&P YTD (BTC/SPX) | 11-14 | −31.98% | −32.04% | −31.94% (live 65,800; base 2025-12-31 closes) | MATCH | MATCH |  |
| hj5ySVDYASI #11 | BTC vs gold YTD (BTC/XAU) | 11-14 | −16.46% | −16.14% | −16.46% (live); −18.98% on close | MATCH | MATCH |  |
| ixMSi_KX89s #24 | NDX YTD 2026 latest (NDX) | 11-18 | 1.074 | 1.0739 | 1.0740 (`ytd-roi`; 27,116.26 / 25,249.85) | MATCH | MATCH |  |
| ixMSi_KX89s #25 | NDX YTD 2018 points (NDX) | 2018-11-20 / 11-27 / 12… | 1.02 / 1.05 / 0.990 | 1.0204 / 1.0476 / 0.9896 | 1.0204 / 1.0476 / 0.9896 (`ytd-roi` shows 1.02 / 1.048 / 0.99) | MATCH | MATCH |  |
| j-JVi02_C88 #24 | YTD ROI latest (BTC) | 11-11 | 0.830 | 0.8307 (11-10); 0.829 live | 0.8310 (11-10 close); 0.8304 live (base 88,684.22) | MATCH | MATCH |  |
| o33qsiVAT1U #10 | YTD ROI latest (SPX) | 2026-11-25 live | 1.024 | 1.0215 (Jan 2 base) | 1.0235 (live 7,006.46 / 2025-12-31 close 6,845.50) | CONVENTION | MATCH |  |
| o33qsiVAT1U #11 | YTD 2026 vs 2018 "following closely" (SPX) | 2026-11-25 | qualitative | 2026 -4.8 / +9.7 / +4.7; 2018 -2.0 / +3.2 / -2.3 | 2026 -4.6 (03-31) / +9.9 (11-10) / +4.9 (11-25); 2018 -1.2 (03-29) / +4.0 (11-0… | MATCH | MATCH |  |
| o33qsiVAT1U #12 | YTD 2026 vs 2018 "carbon copy" (NDX) | 2026-11-25 | qualitative | 2026 -8.9 / +10.1 / -0.7; 2018 -9.4 trough | 2026 -9.1 (03-30) / +9.9 (11-10) / -0.9 (11-20); 2018 trough -7.8 (12-24), +2.0… | MATCH | MATCH |  |

### cycle-avg (6 rows; MATCH 5 → 6)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 81PqhlATQSo #17 | Midterm YTD average 1970–2022 (Gold) | 11-27 / 12-31 | ≈1.12 / ≈1.15 | 1.105 / 1.146 | 1.115 / 1.155 (n=14, forward-filled, arithmetic) | MATCH | MATCH |  |
| Kx7sy1Evczk #15 | Average of peaks 2-4 +/-1 sigma, day 420 (BTC) | - | 0.22 (0.19-0.24) | 0.219 (0.193-0.247) geometric | 0.215 (0.191-0.239): paths 0.208 / 0.189 / 0.247 | MATCH | MATCH |  |
| Kx7sy1Evczk #16 | Same, day 427 (BTC) | - | 0.22 (0.19-0.25) | 0.221 (0.188-0.259) | 0.214 (0.185-0.243) (-0.006 / -0.005 / -0.007) | MATCH | MATCH |  |
| Kx7sy1Evczk #17 | Same, day 1061 (BTC) | - | 0.8 (0.67-0.93) | 0.783 (0.626-0.980) | 0.794 (0.665-0.923) | MATH | MATCH |  |
| Ta3ZE0k3XgA #5 | YTD midterm average and ±1σ (BTC) | 11-27 | avg ~0.37, band 0.29–0.44 | 0.378, 0.289–0.468 | 0.372, 0.284–0.460 (arithmetic mean, pop. σ) | MATCH | MATCH |  |
| j-JVi02_C88 #25 | Midterm average ±1σ (BTC) | 11-10 | avg ≈0.45–0.46, band around it; 2026 well above | 0.450, sd 0.071, 0.379–0.521; 2026 0.831 | mean 0.442, pop. sd 0.052, band 0.390–0.495; 2026 0.831 | MATCH | MATCH |  |

### weekly-ma (22 rows; MATCH 14 → 15)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 7XTLBzDzOHA #1 | 200W SMA (BTC) | 11-13 | ~67,600 | 67,882 / 67,999 | 67,981.6 (`sma200w`) | MATCH | MATCH |  |
| 7XTLBzDzOHA #3 | Depth below 200W at 2020 low (BTC) | 2020-03-13 | ~30% below | -31.0% | low 3,784.4 vs 5,513.5 = -31.4% | MATCH | MATCH |  |
| 7XTLBzDzOHA #4 | Depth below 200W at 2015 low (BTC) | Aug 2015 | ~30% below | -8.7% | lowest low/200W -13.4% (2015-08-25) | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| 7XTLBzDzOHA #13 | First weekly close below 83k (BTC) | Oct 2026 | below 83k | week of 10-12: 82,116 | week of 10-12 closes 81,935 (10-05 week 83,637) | MATCH | MATCH |  |
| Kx7sy1Evczk #48 | BTC weekly close crossing below 20W SMA: event count (BTC) | 2011-2026 | 32 | 32 | 31 (Sunday weekly closes vs `sma20w`, now weekly-based) | MATCH | REGRESSED | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Kx7sy1Evczk #49 | 20W SMA event dates (BTC) | - | includes 2016-09-25 only (not 08-28/10-09) and 2025-09-28 | ours has 2016-08-28, 09-25, 10-09; lacks 2025-09-28 | 2016-09-25 only (agrees); still lacks 2025-09-28 (+0.46% above SMA) | DATA | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Kx7sy1Evczk #50 | 20W SMA and price (BTC) | 2016-10-23 | price 651.96, SMA 631.20 | weekly 653.25 / 629.80; `sma20w` (140 daily) 623.25 | close 651.96 / SMA 631.203 (`sma20w` field now weekly) | DATA | MATCH |  |
| Kx7sy1Evczk #57 | 200W SMA, price (BTC) | 2023-06-25 | price 30,467.44, SMA 26,631.66 | weekly 30,462.66 / 26,604.83; `sma200w` 26,568.8 | close 30,467.44 / SMA 26,631.70 | MATCH | MATCH |  |
| Kx7sy1Evczk #58 | 200W SMA, price (BTC) | 2026-03-15 | price 72,094.00, SMA 58,861.36 | price +1.0%; SMA +0.02% | close 72,712.15 (+0.86%); SMA 58,868.70 (+0.01%) | DATA | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Kx7sy1Evczk #59 | 200W cross-below event count (BTC) | - | 10 | 11 (extra 2023-10-08) | 11: 2015-08-23, 2015-09-13, 2020-03-15, 2022-06-19, 2022-08-21, 2023-06-11, 202… | DATA | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| QcJlPjcOZjw #5 | 20W SMA (daily chart, red) (BTC) | 11-12 | ~73,500 | 73,637 (140D) | 74,147.3 (`sma20w`, weekly closes + live bar); 140D 73,578.9 | MATCH | MATCH |  |
| QcJlPjcOZjw #7 | 50W SMA (weekly chart) (BTC) | 11-12 | ~74,800–75,000 | 75,579 (350D) / 75,165 | 75,101.7 (`sma50w`, 50 weekly closes + live bar) | CONVENTION | MATCH |  |
| hj5ySVDYASI #1 | Price below 200W SMA (BTC) | 11-14 | below | 64,150 vs 67,913 | 63,820.73 vs `sma200w` 67,960.2 (−6.1%) | MATCH | MATCH |  |
| hj5ySVDYASI #2 | Lows ~30% below 200W (BTC) | 2020 / 2015 | ~30% | 2020 −31.0% / 2015 −8.7% | 2020-03-13 low −31.4%; 2015-08-25 low −13.4% (close −8.2%) | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| j-JVi02_C88 #1 | Consecutive red weekly candles (BTC) | wk 11-09 | sixth red week, five already | 5 complete + 11-09 red | same: red from 10-05 (O>C each week); streak now 9 wks to 11-30 | MATCH | MATCH |  |
| j-JVi02_C88 #2 | Last weekly close vs 50W SMA (BTC) | wk 11-02 | closed below ≈75.5k | 74,851 vs 75,535 | 74,967.3 vs 75,488.2 (50 weekly closes); prior week 78,135 vs 75,726 | MATCH | MATCH |  |
| j-JVi02_C88 #4 | Follow-through after 2026 50W reclaim (BTC) | wk 2026-09-14 | ~9–10% | best weekly close over the 50W +9.8% | `peakEarlyPct` 11.31, best close over the SMA +9.8%, `maxGainPct` 7.65 | MATCH | MATCH |  |
| j-JVi02_C88 #5 | Follow-through after 2019 reclaim (BTC) | wk 2019-04-29 | 30–40% very quickly | +51.1% in 4 wks | +52.7% best close in 4 wks (+58.6% high); `peakEarlyPct` 90.27 | CONVENTION | CONVENTION | Ben rounded/verbal figure or labelling convention |
| j-JVi02_C88 #6 | Follow-through after 2023 reclaim (BTC) | wk 2023-03-13 | 30–40% | `peakEarlyPct` +35.9 | `peakEarlyPct` 35.84 | MATCH | MATCH |  |
| j-JVi02_C88 #27 | Mar 2022 red-week streak (BTC) | 2022-03-28→05-23 | 7–9 wks | 9 wks (-37.07%) | 9 wks (-37.29%) | MATCH | MATCH |  |
| j-JVi02_C88 #28 | 20W SMA (BTC) | 11-10 | 72–73k; TV red ≈73.6k | 140D 73,461.5; weekly 73,626 | 74,266.3 (`sma20w`, weekly closes + live bar) | MATCH | MATCH |  |
| j-JVi02_C88 #29 | 21W EMA (BTC) | 11-10 | ≈76.4k | 76,544.8 | 76,269.8 (`ema21w`) | MATCH | MATCH |  |

### event-study (120 rows; MATCH 87 → 111)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 1hKTd6hW33g #8 | Presidential-term path, Trump 1 day 667 (DXY) | 2018-11-18 | 95.8 (-4.2%) | 95.76 (-4.24%) | 95.76 (-4.24%, day 665 carried) | MATCH | MATCH |  |
| 1hKTd6hW33g #9 | Trump 1 day 692 (DXY) | 2018-12-13 | 96.4 (-3.6%) | 96.35 (-3.65%) | 96.35 (-3.65%) | MATCH | MATCH |  |
| 1hKTd6hW33g #10 | Trump 1 day 828 (DXY) | 2019-04-28 | 97.3 (-2.7%) | 97.29 (-2.71%) | 97.29 (-2.71%, day 826) | MATCH | MATCH |  |
| 1hKTd6hW33g #11 | Trump 1 day 947 (DXY) | 2019-08-25 | 96.9 (-3.1%) | 96.92 (-3.08%) | 96.92 (-3.08%, day 945) | MATCH | MATCH |  |
| 1hKTd6hW33g #12 | Trump 2 current end label (DXY) | ~2026-11-27 | ~95 (axis read) | 94.93 (d669) .. 95.77 (d680) | 94.93 (d669, -5.07%) .. 95.77 (d680, -4.23%) | MATCH | MATCH |  |
| 1hKTd6hW33g #13 | "Catching up to Trump 1 gives 105-107" (DXY) | - | 105-107 | 105.4-106.4 | 105.0-105.8 (109.35 x Trump-1 path, days 678-700) | MATCH | MATCH |  |
| 6EpZVnKKrOE #26 | ROI after first hike, avg Dec 2015 + Mar 2022 (BTC) | day 64/65 | 0.82 | 0.816 / 0.808 | d64 0.832, d65 0.818 | MATCH | MATCH |  |
| 6EpZVnKKrOE #27 | Current path, first hike (BTC) | live 11-20 | 0.79 (header 0.789) | 0.813 / 0.774 | 0.8133 (11-19) / 0.7735 (11-20); base 2026-09-16 close 76,082.38 | DATA | DATA | live intraday quote vs daily close |
| 6EpZVnKKrOE #28 | Average low after first hike (BTC) | day 94 | 0.68 (-32%) | 0.670 | 0.682 (day 94) | DATA | MATCH |  |
| 6EpZVnKKrOE #29 | Sep midterm hike: current vs avg (BTC) | day 49 | 1.06 / 0.86 | 1.056 / 0.889 | 1.058 / 0.857 | DATA | MATCH |  |
| 6EpZVnKKrOE #30 | "Almost the average" at today's day (BTC) | day 65 | current ~ avg | avg 0.760, cur 0.774 | avg 0.754, cur 0.774 (diff 0.0197) | MATCH | MATCH |  |
| 6EpZVnKKrOE #31 | Shutdown study setup (BTC) | through 11-19 | 2026-12-12, day -30 = 0, 7 events | same | Dec 2026 (deadline) 2026-12-12, 7 prior events | MATCH | MATCH |  |
| 6EpZVnKKrOE #32 | Feb 2026 DHS at day 16 (BTC) | 2026-03-02 | -27.96% | -28.01% | -27.86% (event 2026-02-14, norm -30) | MATCH | MATCH |  |
| 6EpZVnKKrOE #33 | Current shutdown path, day -23 (BTC) | 11-19 | ~-13% | -13.26% | -13.19% | MATCH | MATCH |  |
| 6EpZVnKKrOE #34 | Dec 2018 shutdown tag (-) | - | "Partial" | tagged `full` | still `full` in SHUTDOWNS (scripts/lib/eventDates.ts) | CONVENTION | CONVENTION | Ben rounded/verbal figure or labelling convention |
| 6EpZVnKKrOE #35 | BTC around IPOs, day -5 (BTC) | 2026-06-07 / 11-14 | SpaceX -20.21%, Anthropic -22.73% | -20.15 / -22.74 | -20.35 / -23.01 (norm -30) | MATCH | MATCH |  |
| 7XTLBzDzOHA #9 | ROI since Sep 2026 hike (BTC) | 11-13 (day 58) | 0.896 | 0.896 | 0.895 | MATCH | MATCH |  |
| 7XTLBzDzOHA #10 | Avg Sep 2018/2022 at day 63 (BTC) | day 63 | 0.77 | 0.779 | 0.773 | MATCH | MATCH |  |
| 7XTLBzDzOHA #11 | Avg path peak / day 365 (BTC) | path | ~1.8 at ~d273 / ~1.35 | 1.825 / 1.343 | 1.808 at d273 / 1.344 | MATCH | MATCH |  |
| HNuV6mayKmk #6 | BTC ROI after first hike, day 5 (BTC) | Mar 2022 / Sep 2026 | 1.00 / 1.14 | 0.997 / 1.137 | 0.999 / 1.137 | MATCH | MATCH |  |
| HNuV6mayKmk #7 | First hike day 259 (BTC) | 2022-11-30 | 0.42 | 0.417 | 0.418 | MATCH | MATCH |  |
| HNuV6mayKmk #31 | Sept-midterm-hike day 124 (BTC) |  | Sep 2018 0.53; Sep 2022 1.24 | 0.531; 1.241 | 0.531; 1.239 | MATCH | MATCH |  |
| HNuV6mayKmk #32 | IPO study day -14 (norm day -30) (BTC) | SpaceX 06-12, Anthropic… | -7.30% / -8.53% | -7.38 / -8.36 | -7.53 / -8.55 | MATCH | MATCH |  |
| HNuV6mayKmk #33 | IPO study day -4 (BTC) |  | -20.44% / -21.43% | -20.46 / -21.29 | -20.41 / -21.36 | MATCH | MATCH |  |
| HNuV6mayKmk #34 | Post-IPO low SpaceX (BTC) |  | ~-26% at day 18 | -26.08% d18 | -26.19% d18 | MATCH | MATCH |  |
| HNuV6mayKmk #36 | Shutdown average low (BTC) |  | about -20% near day 16 | -20.77 at d16 | -20.02 at d16 | MATCH | MATCH |  |
| HNuV6mayKmk #37 | Current path at day -28 (BTC) | 11-14 | -10.18% | -10.23 | -10.47 (base 11-12 71,280) | MATCH | MATCH |  |
| HNuV6mayKmk #38 | Shutdown average at day -28 (BTC) |  | -3.32% | -3.85 | -2.71 | DATA | MATCH |  |
| HNuV6mayKmk #39 | 2013 shutdown day -11 (BTC) | 2013-09-20 | -5.84% | -3.38 | -5.83 | DATA | MATCH |  |
| HcruM-mYz5E #15 | ROI into Anthropic IPO (norm day -30): d-7 / d-6 / d-5 / d-… | through 11-15 | -13.9 / -17.7 / -22.7 / -21.4 % | -13.94 / -17.72 / -22.74 / -21.29 | -14.01 / -17.86 / -23.01 / -21.36 | MATCH | MATCH |  |
| HcruM-mYz5E #16 | ROI around SpaceX IPO (d-29 / d-10 / d-7 / d0 / min) (BTC) | SpaceX 2026-06-12 | +2.2 / -15.5 / -23 / -19.8 / -26 % @ d+18 (QcJlPjcOZjw #16) | +2.24 / -15.83 / -23.02 / -19.84 / -26.08 | +2.38 / -16.08 / -23.19 / -19.95 / -26.19 @ d+18 | MATCH | MATCH |  |
| HcruM-mYz5E #17 | First-hike and Sept-midterm-hike overlays "tracking the ave… | day 61 | qualitative | Sep 2026 0.851; Sep-midterm avg 0.726; first-hike avg 0.800 | Sep 2026 0.854; Sep-midterm avg 0.713 (0.573, 0.853); first-hike avg 0.803 (0.8… | MATCH | MATCH |  |
| Kx7sy1Evczk #18 | ROI since Sep 2026 hike (header) (BTC) | 2026-11-30 intraday | 0.763 | 0.763 at same price (close 0.782) | 58,117.17 / 76,082.38 (2026-09-16) = 0.7639; close 0.7832 | MATCH | MATCH |  |
| Kx7sy1Evczk #19 | ROI after first hike, day 119 (BTC) | Dec 2015 / Mar 2022 | 0.93 / 0.49 / avg 0.71 | 0.917 / 0.492 / 0.705 | 0.935 / 0.490 / 0.7125 | DATA | MATCH |  |
| Kx7sy1Evczk #20 | Sep-midterm-hike study current path (BTC) | 2026-11-30 | 0.763 | 0.782 (close) | 0.7639 at Ben's price (close 0.7832) | MATCH | MATCH |  |
| Kx7sy1Evczk #22 | Shutdown study (day -30 = 0): current path at day -13 (BTC) | 2026-11-29 | ~-16% | -16.02% | -16.28% | MATCH | MATCH |  |
| Kx7sy1Evczk #23 | Average of 7 prior shutdowns at day -25 / 0 / +15 (BTC) | - | ~-4 / -14.5 / -20 % | -3.56 / -14.33 / -19.40 | -4.24 / -14.14 / -19.40 | MATCH | MATCH |  |
| Kx7sy1Evczk #27 | ROI since Sep 2026 hike (header) (ETH) | 2026-11-30 intraday | 0.672 | 0.672 at same price (close 0.689) | 1,624.72 / 2,418.26 = 0.6719; close 0.6887 | MATCH | MATCH |  |
| Kx7sy1Evczk #28 | ROI after first hike day 99, Dec 2015 (ETH) | 2016-03-24 | 11.44x | 11.0x (window flat 40 days, whole-dollar prices) | 12.88x (2016-03-24 11.1678 / 2015-12-16 0.8671) | MATH | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Kx7sy1Evczk #29 | Same, Mar 2022 (ETH) | 2022-06-23 | 0.41 | 0.413 | 0.413 | MATCH | MATCH |  |
| Kx7sy1Evczk #30 | Same, average (ETH) | - | 5.92 | 5.71 | 6.646 (mean of 12.88 and 0.413) | MATH | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Kx7sy1Evczk #51 | Forward returns after 20W cross-below (1D/1W/1M/3M/6M/1Y) (… | 2018-02-04 | -16.98 / -1.86 / 38.93 / 17.53 / -15.13 / -58.65 % | -15.21 / -1.48 / 40.69 / 18.68 / -14.36 / -57.69 | -16.98 / -1.86 / 38.93 / 17.53 / -15.13 / -58.65 | DATA | MATCH |  |
| Kx7sy1Evczk #52 | Same (BTC) | 2022-11-13 | 1.89 / -0.45 / 8.91 / 33.57 / 64.46 / 123.91 | 1.77 / -0.30 / 8.85 / 33.34 / 63.97 / 123.29 | 1.89 / -0.45 / 8.91 / 33.57 / 64.46 / 123.91 | MATCH | MATCH |  |
| Kx7sy1Evczk #53 | Same (BTC) | 2024-08-04 | -6.80 / 0.91 / -0.47 / 16.25 / 67.82 / 97.53 | -7.12 / 0.95 / -0.33 / 16.66 / 68.09 / 97.82 | -6.80 / 0.91 / -0.47 / 16.25 / 67.82 / 97.58 | MATCH | MATCH |  |
| Kx7sy1Evczk #54 | Same (BTC) | 2025-11-02 | -3.16 / -4.99 / -16.49 / -28.47 / -28.41 / -30.20 | -3.58 / -5.26 / -17.43 / -28.77 / -28.82 / -30.51 | -3.53 / -5.17 / -17.09 / -28.69 / -28.70 / -30.54 | MATCH | MATCH |  |
| Kx7sy1Evczk #55 | Same (BTC) | 2014-08-17 | -5.79 / 2.14 / -8.32 / -22.15 / -51.00 / -48.17 | -4.91 / -5.46 / -11.54 / -25.58 / -55.24 / -51.11 | -5.79 / 2.14 / -8.32 / -22.15 / -51.00 / -48.17 | DATA | MATCH |  |
| Kx7sy1Evczk #56 | Same (BTC) | 2026-11-15 | 0.35 / -6.66 | -0.72 / -6.24 | -0.38 / -6.27 | DATA | MATCH |  |
| L62dFZxfjEk #14 | ROI after first hike, avg (Dec 2015, Mar 2022) at day 75 (B… | day 75 | 0.87 | 0.851 | 0.868 (0.964, 0.772) | DATA | MATCH |  |
| L62dFZxfjEk #15 | ROI since Sep 2026 hike (BTC) | 11-24 | 0.781 (live) | 0.785 | 0.786 (day 69, 59,790.66 / 76,082.38) | MATCH | MATCH |  |
| L62dFZxfjEk #16 | Midterm hike avg (2018, 2022) at day 115 (BTC) | day 115 | 0.85 | 0.851 | 0.853 (0.571, 1.135) | MATCH | MATCH |  |
| L62dFZxfjEk #17 | Current vs 2018 / 2022 (BTC) | day 69 | between them, near average | 0.785 / 0.891 / 0.611 / avg 0.751 | 0.786 / 0.889 / 0.602 / avg 0.745 | MATCH | MATCH |  |
| MNuNpDbFXjI #10 | ROI since Sep 2026 hike (ETH) | day 72 | 0.688 | 0.6875 | 0.6875 | MATCH | MATCH |  |
| MNuNpDbFXjI #11 | Dec 2015 first-hike path (ETH) | 2015-12-16 -> 2016-12 | ~1.0 first month, ~20x near d175-180, ~8.5-9x at d365 | integer steps (d72 6.0x, d180 18x, d365 8.0x) | d12 0.972 (min), d30 1.489, d72 6.776, d100 12.29, d180 20.38, d365 9.01 | MATH | MATCH |  |
| MNuNpDbFXjI #12 | Avg Dec 2015 + Mar 2022 (ETH) | day 72 | straight up | +231% | +270% (3.70x) | MATCH | MATCH |  |
| MNuNpDbFXjI #13 | Sep-midterm avg at day 113 (ETH) | day 113 | 0.85 | 0.852 | 0.8517 | MATCH | MATCH |  |
| MNuNpDbFXjI #14 | 2026 between 2018 and 2022 (ETH) | day 72 | qualitative | 0.434 / 1.040 / avg 0.737 / 0.688 | 0.434 / 1.040 / 0.737 / 0.6875 | MATCH | MATCH |  |
| QcJlPjcOZjw #9 | Dec 2015 path minimum (BTC) | path | ~0.79 @ ~d30 | 0.784 @ d31 | 0.8099 @ d30 (path min 0.8067 @ d46) | MATCH | MATCH |  |
| QcJlPjcOZjw #10 | Mar 2022 path: max / d94 / min / d365 (BTC) | path | ~1.15 @ d13 / ~0.46 / ~0.38 @ d237–250 / ~0.61 | 1.154 / 0.461 / 0.384 / 0.608 | 1.1548 @ d13 / 0.4626 / 0.3834 @ d238 / 0.6093 | MATCH | MATCH |  |
| QcJlPjcOZjw #11 | Avg(Dec 2015, Mar 2022) path min (BTC) | path | ~0.69 near d94 (ITC tooltip 0.68) | 0.670 @ d94 | 0.6818 @ d94 | DATA | MATCH |  |
| QcJlPjcOZjw #12 | ROI since Sep hike (Sep-midterm chart) (BTC) | 11-12 live | 0.944 | 0.938 | 0.9369 at close; 0.9457 at live 71,949 | DATA | MATCH |  |
| QcJlPjcOZjw #13 | Sep 2018 path min (BTC) | path | ~0.50 @ ~d80 | 0.497 @ d80 | 0.4928 @ d80 (0.4949 @ d79) | MATCH | MATCH |  |
| QcJlPjcOZjw #14 | Sep 2022 path min (BTC) | path | ~0.86 @ d55–61 | 0.855 @ d61 | 0.8526 @ d61 (path min 0.8515 @ d49) | MATCH | MATCH |  |
| QcJlPjcOZjw #15 | Sep 2018 path max (BTC) | path | ~2.0 @ ~d273 | 2.025 @ d273 | 1.9902 @ d273 | MATCH | MATCH |  |
| QcJlPjcOZjw #16 | IPO path SpaceX (d-29 / d-10 / d-7 / d0 / min @ d18) (BTC) | 2026-06-12, norm d-30 | +2.2 / -15.5 / -23 / -19.8 / -26 | +2.24 / -15.83 / -23.02 / -19.84 / -26.08 | +2.38 / -16.08 / -23.19 / -19.95 / -26.19 | MATCH | MATCH |  |
| QcJlPjcOZjw #17 | IPO path Anthropic (d-15 / d-8 last) (BTC) | through 11-11 | ~-3 / ~-10.8 | -3.05 / -10.86 | -2.91 / -10.97 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #6 | Post-Thanksgiving path (2014/2018/2022) (BTC) | d+90 | 2014 down, 2018 down, 2022 up | -34.6%, -9.2%, +45.7% | -35.5%, -8.6%, +45.7% | MATCH | MATCH |  |
| Ta3ZE0k3XgA #16 | Avg(Dec 2015, Mar 2022) at d94 (BTC) | d94 | 0.68 (tooltip), ~32% | 0.670 | 0.6818 (-31.8%) | MATCH | MATCH |  |
| Ta3ZE0k3XgA #17 | ROI since Sep 16 hike (BTC) | 11-27 | 0.779 (d72) | 0.786 at close | 0.786 at close (base 76,082.38); path max 1.137, min 0.7735 @ d65 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #18 | Sep-midterm avg bottom day (BTC) | – | day 80 or 81 | d80 (0.712) | d80 and d81 tie at 0.709 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #20 | Sep-midterm avg at d73 (BTC) | d73 | 0.72 | 0.721 | 0.7203 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #21 | ROI since Sep hike (Sept chart header) (BTC) | 11-27 live | 0.775 | 0.786 at close | 0.786 at close | MATCH | MATCH |  |
| ZNy4XdW59dc #24 | Midterm hike day-50 tooltips (BTC) | 2018-11-15 / 2022-11-10… | 0.86 / 0.95 / 1.00 | 0.890 / 0.953 / 0.9985 | 0.857 / 0.948 / 0.996 | DATA | MATCH |  |
| ZNy4XdW59dc #25 | Day of 2022 low after hike (BTC) | 2022 | day 49 | day 61 | day 49 (0.8515; day 61 0.8526) | DATA | MATCH |  |
| ZNy4XdW59dc #26 | Day of 2018 low (BTC) | 2018 | ~day 80 | day 80, −50.3% | day 80 (0.4928, −50.7%) | MATCH | MATCH |  |
| ZNy4XdW59dc #27 | Today's day count (BTC) | 2026-11-21 | day 66 | 66 | 66 | MATCH | MATCH |  |
| ZNy4XdW59dc #28 | ROI since hike header (BTC) | live 11-21 | 0.736 | 11-20 0.774; low 0.723 | day 65 (11-20) 0.7735; 11-21 close 0.790, low 0.7235 | DATA | DATA | live intraday quote vs daily close |
| ZNy4XdW59dc #29 | Shape: flat ~1.5 months, then drops (BTC) | – | day ~45 flat then down | 1.00 through day 48, 0.889 at 49, 0.712 at 80 | avg 0.985 at day 48, 0.857 at 49, 0.709 at 80 | MATCH | MATCH |  |
| ZNy4XdW59dc #30 | Shutdown study, current vs avg of 7 (BTC) | 2026-11-20 | 7 prior shutdowns | same 7 | 7 prior (Oct 2013, Jan/Feb/Dec 2018, Oct 2025, Jan/Feb 2026 DHS) + Dec 2026 dea… | MATCH | MATCH |  |
| ZNy4XdW59dc #31 | First-hike study (BTC) | – | Mar 2022 vs Sep 2026 | same | Dec 2015, Mar 2022, Sep 2026 (day 76, −21.67%) | MATCH | MATCH |  |
| ZNy4XdW59dc #34 | Anthropic vs SpaceX IPO study (BTC) | – | 2026-06-12 / 2026-11-19 | same | both present, tagged `mega`, in progress | MATCH | MATCH |  |
| hj5ySVDYASI #3 | ROI since hike header (BTC) | 11-14 live | 0.865 | 0.842 | 0.8388 (close 63,820.73 / 76,082.38); 0.8649 at Ben's live 65,800 | DATA | DATA | live intraday quote vs daily close |
| hj5ySVDYASI #4 | Sep 2026 path tooltip day 59 (BTC) | day 59 | 0.86 | 0.842 | 0.8388 | DATA | DATA | live intraday quote vs daily close |
| hj5ySVDYASI #5 | Avg (Dec 2015, Mar 2022) day 59 (BTC) | day 59 | 0.79 | 0.778 | 0.795 (0.858, 0.731) | DATA | MATCH |  |
| hj5ySVDYASI #6 | Avg day 65 (BTC) | day 65 | 0.82 | 0.808 | 0.818 | DATA | MATCH |  |
| hj5ySVDYASI #7 | Avg path low (BTC) | path | day 94, 0.68 | day 94, 0.670 | day 94, 0.682 (Dec 2015 leg 0.901) | DATA | MATCH |  |
| hj5ySVDYASI #8 | Day count (BTC) | 11-14 | day 59 | 59 | 59 | MATCH | MATCH |  |
| ixMSi_KX89s #16 | BTC low ~18 days after SpaceX IPO (BTC) |  | day 18 (about 20) | day 18, -26.08% | day 18, -26.19% (min of path) | MATCH | MATCH |  |
| ixMSi_KX89s #17 | IPO path d-30 base; Anthropic line ends ~-24% (BTC) |  | Anthropic ~-24% | d-1 -24.05% | d-1 -24.13% | MATCH | MATCH |  |
| ixMSi_KX89s #28 | Dec 2018 shutdown path min (BTC) | 2018-12-15 (d-7) | -26.15% | -26.51% | -25.99% (norm d-30) | DATA | MATCH |  |
| ixMSi_KX89s #29 | Average of 7 shutdowns (shape) (BTC) |  | sold off, leveled, sold off, rose | -11% d-10, -14% d0, -20.8% d16, -9.6% d30 | -11.5% d-10, -14.1% d0, -20.0% d16 (min), -9.9% d30 | MATCH | MATCH |  |
| j-JVi02_C88 #8 | ROI since Sep 2026 hike (BTC) | 11-11 live | 0.966 | 0.9664 live | 0.9680 live (73,646; base 76,082.38); 11-10 close 0.9682, 11-11 close 0.9701 | MATCH | MATCH |  |
| j-JVi02_C88 #9 | Dec 2015 hike trough (BTC) | 2016-01 | ≈0.79 @ d≈30 ("about 20% below") | 0.784 @ d31 | 0.8099 @ d30 (path min 0.8067 @ d46) | DATA | REGRESSED | BTC/ETH close source on fast days (CM reference rate vs exc… |
| j-JVi02_C88 #10 | Mar 2022 path (BTC) | 2022 | peak ≈1.15 @ d13; ≈0.73 @ d54; ≈0.71 @ d56 | +15.37% / -26.85% / -29.21% | +15.48% @ d13 / -25.90% @ d54 / -29.94% @ d56 | MATCH | REGRESSED | BTC/ETH close source on fast days (CM reference rate vs exc… |
| j-JVi02_C88 #11 | Sep 2026 path peak (BTC) | 2026 | ≈1.13 @ d≈5 | +13.67% @ d5 | +13.70% @ d5 (path max 1.1372 @ d18) | MATCH | MATCH |  |
| j-JVi02_C88 #12 | ROI since Sep midterm hike (BTC) | 11-11 live | 0.967 | 0.9664 / 0.9684 | 0.9680 live / 0.9682 (11-10 close) | MATCH | MATCH |  |
| j-JVi02_C88 #13 | Sep 2018: held ~45 days, trough ≈0.50 @ d≈79 (BTC) | 2018 | flat to ~d45, ≈0.50 @ d79 | d45 -0.50%, trough -50.32% @ d80 | d45 -1.7%, d55 -33.2%, trough -50.7% @ d80 (-50.5% @ d79) | MATCH | MATCH |  |
| j-JVi02_C88 #14 | Sep 2022 vs Sep 2026 "virtually the same" (BTC) | – | qualitative | 2022 +3.8/+15.4/-11.8; 2026 +7.1/+1.8/-14.2 | 2022 +3.6/+15.0/-12.2; 2026 +7.2/+1.7/-14.3 (d30/45/60) | MATCH | MATCH |  |
| j-JVi02_C88 #21 | BTC 30 days before SpaceX IPO (d-30 base) (BTC) | 05-13→06-12 | d-29 +2.3, d-10 -15.8, d-9 -19.2, d-8 -19.5, d-7 -23.1, d-6 -23.2, d0… | +2.24, -15.83, -19.13, -19.45, -23.02, -23.24, -19.84 | +2.38, -16.08, -19.00, -19.74, -23.19, -23.36, -19.95 | MATCH | MATCH |  |
| j-JVi02_C88 #22 | BTC before Anthropic IPO (d-30 base) (BTC) | through 11-10 | d-10 -9.2, d-9 -11.1 | -9.23, -11.12 | -9.33, -11.14 | MATCH | MATCH |  |
| kSEUoL-VPI4 #16 | BTC ROI around IPO, day -18 (norm day -30) (BTC) | SpaceX 05-25, Anthropic… | -2.53% / -5.71% | -2.52 / -5.64 | -2.59 / -5.74 | MATCH | MATCH |  |
| kSEUoL-VPI4 #17 | BTC ROI around IPO, day 0 (BTC) | 06-12 / 11-19 | about -20% / -25.5% | -19.84 / -25.35 | -19.95 / -25.35 | MATCH | MATCH |  |
| kSEUoL-VPI4 #18 | Anthropic path latest (day 11) (BTC) | 2026-11-30 | about -28.2% | -28.20 | -28.12 | MATCH | MATCH |  |
| o33qsiVAT1U #14 | Presidential-term ROI Trump 2 at day 674 (SPX) | 2026-11-25 | about 117 vs Trump 1 about the same | live 116.8; Trump 1 115.9 | live 7,006.46 / 5,996.66 = 116.8; close 119.78; Trump 1 d674 115.90; trough 83.… | MATCH | MATCH |  |
| o33qsiVAT1U #15 | Presidential-term ROI, NDX (NDX) | 2026-11-25 | "basically the same" | T1 d674 128.9; T2 close 121.5 | T1 d674 128.92; T2 close 121.48 | MATCH | MATCH |  |
| q0KSyXCVBr8 #1 | 2026 path, norm day 0 (BTC) | 2026-11-26 | d-60 about +40%, trough about -3% at d-6 | +39.45 / -2.68 | +39.69 / -2.59 | MATCH | MATCH |  |
| q0KSyXCVBr8 #2 | Tooltip d-57, norm 0 (BTC) | 2026-09-30 | 2026 38.23%; avg 23.69% | 38.04; 23.75 | 38.34; 23.70 | MATCH | MATCH |  |
| q0KSyXCVBr8 #3 | Midterm average low, norm 0 (BTC) |  | low at day 48; avg d48 -17.12% | d48 -13.54; trough -19.17 at d49 | trough -17.30 at d48 | DATA | MATCH |  |
| q0KSyXCVBr8 #4 | Secondary low about day 22 (BTC) |  | d22, about -13% | -13.63 at d22 | -13.14 at d22 (local min) | MATCH | MATCH |  |
| q0KSyXCVBr8 #5 | Tooltip Day 60 avg, norm 0 (BTC) |  | -1.70% | -3.97 | -1.82 | DATA | MATCH |  |
| q0KSyXCVBr8 #6 | 2026 value, norm -60 (BTC) | 2026-11-26 | -28.40% | -28.43 (d-1) | -28.41 (d0) | MATCH | MATCH |  |
| q0KSyXCVBr8 #7 | Tooltip d23, norm -60, 2018 (BTC) | 2018-12-15 | -52.60% | -52.12 | -52.48 | DATA | MATCH |  |
| q0KSyXCVBr8 #8 | Tooltip d23, norm -60, 2014 (BTC) | 2014-12-20 | -12.05% | -20.43 | -12.11 | DATA | MATCH |  |
| q0KSyXCVBr8 #9 | Tooltip d23, norm -60, 2022 (BTC) | 2022-12-17 | -10.65% | -10.80 | -10.74 | MATCH | MATCH |  |
| q0KSyXCVBr8 #10 | 2014-15 bottom, norm -60 (BTC) | 2015-01 | about -53% | -57.05 at d49 | -53.23 at d48 | DATA | MATCH |  |
| q0KSyXCVBr8 #11 | 2026 value, norm -90 (BTC) | 2026-11-26 | -22.31% | -22.34 (d-1) | -22.26 (d0) | MATCH | MATCH |  |
| q0KSyXCVBr8 #12 | Tooltip d-9, norm -90, 2026 (BTC) | 2026-11-17 | -16.63% | -16.57 | -16.48 | MATCH | MATCH |  |
| q0KSyXCVBr8 #13 | Tooltip d-9, norm -90, 2018 (BTC) | 2018-11-13 | -6.34% | -3.35 | -6.42 | DATA | MATCH |  |
| q0KSyXCVBr8 #14 | 2014 trough, norm -90 (BTC) | 2015-01-14 | about -66% at d48 | -66.05 at d49 | -65.49 at d48 | DATA | MATCH |  |
| q0KSyXCVBr8 #15 | "2026 has not drawn down as much as 2015" (BTC) |  | qualitative | -24.27 vs -66.05 | -24.28 (d-6) vs -65.49 | MATCH | MATCH |  |
| q0KSyXCVBr8 #16 | "Almost hit the average max drawdown", norm -60 (BTC) |  | qualitative | avg trough -34.46 at d49 | avg trough -32.87 at d48; 2026 -28.4 now, -30.27 low | MATCH | MATCH |  |

### dominance/mcap (21 rows; MATCH 6 → 12)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 6EpZVnKKrOE #14 | Total stablecoin mcap (Stablecoins) | 11-20/11-24 | STABLE.C ~$291B (11-24) | 284.3B (11-20) | 284.1B (11-24); Feb low 299.8B, summer low 295.9B, 11-20 284.3B | DATA | DATA | stablecoin universe (DefiLlama vs TV STABLE.C) |
| HNuV6mayKmk #1 | BTC / USDT.D (weekly bar) (BTC/USDT.D) | 11-18 intraday | C 7,895 | 7,600 (11-17), 7,200 (11-18) | 7,752 (11-18 close), 8,202 (11-17) | DATA | MATCH |  |
| HNuV6mayKmk #2 | USDT dominance (USDT) | 11-18 | 8.102% | 8.759 | 8.113 | DATA | MATCH |  |
| HNuV6mayKmk #3 | BTC/USDT.D history lows (2018, 2020, 2022) (BTC/USDT.D) | history | visual: Nov 2018 low; Mar 2022 near today's level | 2018-12-15 1,386; 2020-03-12 1,245; 2022-11-21 1,629; Mar 2022 about … | 2018-12-15 1,392; 2020-03-12 1,590; 2022-11-09 1,776; Feb-Mar 2022 7,748-8,385 … | MATCH | MATCH |  |
| HNuV6mayKmk #4 | Aggregate stablecoin mcap (All stables) | 11-18 | $293.88B, 1W -0.91% | $287.16B, 7d -0.96% | $287.16B, 7d -0.96% | DATA | DATA | stablecoin universe (DefiLlama vs TV STABLE.C) |
| HNuV6mayKmk #5 | Stablecoin Feb and Jul support (All stables) | 2026 | ~$305B | Feb 299.8 (02-01), Aug 295.9 (08-11) | Feb 299.8 (02-01), Aug 295.9 (08-11) | DATA | DATA | stablecoin universe (DefiLlama vs TV STABLE.C) |
| HNuV6mayKmk #51 | (TOTAL3 - USDT) / BTC (Alts/BTC) | 11-18 | 0.37 | 0.342; altBtc 0.432 | 0.397 (11-17 0.391); altBtc 0.480 | CONVENTION | DATA | coin universe / dominance timing |
| Kx7sy1Evczk #2 | Market cap -> implied supply (BTC ETH BNB SOL TRX DOGE) | 2026-11-30 | supply 20.13M / 122.4M / 131.5M / 592.9M / 95.0B / 157B | 20.09M / 122.1M / 131.5M / 592.6M / 95.07B / 157B | 20.12M / 122.19M / 131.37M / 591.59M / 94.97B / 156.90B (-0.06 / -0.17 / -0.10 … | MATCH | MATCH |  |
| Kx7sy1Evczk #3 | Market cap (XRP) | 2026-11-30 | $58.825B at $0.9247 -> 63.6B XRP | $94.67B (99.9B XRP, +61%) | $59.863B at close 0.943 -> 63.48B XRP (-0.21%) | DATA | MATCH |  |
| Kx7sy1Evczk #4 | Market cap (LINK) | 2026-11-30 | $6.91B at $8.998 -> 768M | $8.91B (1.00B, +29%) | $7.078B at close 9.211 -> 768.4M (+0.06%) | DATA | MATCH |  |
| L62dFZxfjEk #5 | Stablecoin total new low (Stablecoins) | 2026-11-24 | STABLE.C 291.06B | 284.11B | 284.11B (low 283.39B on 11-22) | DATA | DATA | stablecoin universe (DefiLlama vs TV STABLE.C) |
| MNuNpDbFXjI #7 | ETH mcap / BTC mcap (ETH, BTC) | 11-27 | 0.17; box top ~0.57 | 0.1686; max 0.5597 | `ethBtc` 0.1686 (11-27); 0.5746 on 2018-01-14; all-time max 0.6518 on 2018-02-01 | MATCH | MATCH |  |
| MNuNpDbFXjI #8 | BTC dominance ex stables (BTC) | 11-27 | 67.51% | 69.82 | 67.70 (`btcDomExStables`) | DATA | MATCH |  |
| MNuNpDbFXjI #9 | BTC dom ex stables, 2021-06-30 (BTC) | 2021-06-30 | 48.82% | 48.51 | 49.36 | MATCH | REGRESSED | coin universe / dominance timing |
| ixMSi_KX89s #36 | TOTAL / ETH.D / BTC.D / USDT.D (crypto) | 11-19 ~13:37 UTC | TOTAL 2.16T, ETH.D 10.22, BTC.D 59.36, USDT.D 8.11 | 11-18: 2.099T, 10.33, 60.28, 8.759 | 11-18: 2.159T, 10.04, 58.59, 8.113 (11-19: 2.131T, 10.05, 58.40, 8.221) | DATA | DATA | live intraday quote vs daily close |
| ixMSi_KX89s #37 | (TOTAL2-USDT)/BTC, (TOTAL3-USDT)/BTC (crypto) | 11-19 | 0.55, 0.38 | 0.513, 0.342 | 11-18: 0.568, 0.397 (11-19: 0.572, 0.399) | DATA | DATA | coin universe / dominance timing |
| j-JVi02_C88 #31 | BTC dominance ex-stablecoins (BTC) | 2026-11-08 | 67.93%; total ex-stables 2.213T; BTC cap 1.503T; latest 68.13% | 70.21%; 2,147B; 1,507.6B | 67.99% (+0.06pp); 2,217B (+0.2%); 1,507.6B (+0.3%); 11-10 68.33, 11-11 68.48 | DATA | MATCH |  |
| j-JVi02_C88 #32 | "Higher since summer of last year, maybe briefly in May" (B… | 2026-11-10 | qualitative | last ≥ level: 2025-07-01 | level 68.33 last held 2026-04-23→05-25 (68.87 peak 05-04), before that 2025-05-… | MATCH | MATCH |  |
| j-JVi02_C88 #33 | TV BTC.D (incl. stablecoins) (BTC) | 2026-11-11 | 60.86% | 62.04% | 60.40% | DATA | MATCH |  |
| j-JVi02_C88 #34 | Total stablecoin market cap (Stables) | 2026-11-11 | TV STABLE.C 296.56B | DefiLlama 289.96B | 289.96B | DATA | DATA | stablecoin universe (DefiLlama vs TV STABLE.C) |
| j-JVi02_C88 #35 | Stablecoin cap shape (Stables) | 2026 | low Feb, low Jul–Aug, new lows Q4; TV peak ≈321B | Feb 299.79, Aug 295.87, Nov 289.96, peak 313.0 | Feb 299.79, Aug 295.87, Nov 289.96, peak 313.79 (05-17) | MATCH | MATCH |  |

### drawdown (45 rows; MATCH 26 → 36)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 81PqhlATQSo #20 | 1970s correction depth (Gold) | 1974-12 → 1976-08 | −48.72% ("about 49%") | −47.9% | −47.9% (197.872 → 103.149) | DATA | NO-FREE-DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| 81PqhlATQSo #21 | 2008 correction depth (Gold) | 2008-03 → 2008-10 | −33.93% | intraday 32.9 / close 29.7 | `ddIntraday` −34.1% (1,017.9 on 03-17 → 670.5 on 10-22); close-based −29.2% | CONVENTION | MATCH |  |
| 81PqhlATQSo #22 | Current correction depth (Gold) | 2026-11-25 | −38.29% | intraday 38.7 / `ta` close-based −33.9 | `ta.json` `ddIntraday` −38.2% (5,548.9 on 01-29 → 3,429.3 on 11-25); close-base… | CONVENTION | MATCH |  |
| G71pimAYMm4 #2 | Drop from the high (SPX) | 11-17 | ~7% (TV -6.5% live) | close -6.12%; high->low -7.09% | `ddIntraday` -7.1%, `drawdown` -6.1% | CONVENTION | MATCH |  |
| G71pimAYMm4 #6 | NDX off its high (NDX) | 11-17 | -15.18% | close -13.52%; high->low -15.24% | `ddIntraday` -15.2%, `drawdown` -13.5% | CONVENTION | MATCH |  |
| G71pimAYMm4 #7 | New local low today (NDX) | 11-17 | new low | intraday new, close not | intraday low 26,580.86 < 11-05 low 26,606.43; closes 27,001.78 vs 11-05 close l… | CONVENTION | MATCH |  |
| HcruM-mYz5E #2 | Weekly drop "over 12%" (BTC) | week of 11-09 | >12% | open 74,851 -> close 65,351 = -12.69% | open 74,710.17 -> close 65,189.11 = -12.74% | MATCH | MATCH |  |
| HcruM-mYz5E #3 | Open to week low "almost 17%" (BTC) | week of 11-09 | ~-17% | 74,851 -> 62,006 = -17.2% | 74,710.17 -> 61,850.17 = -17.21% | MATCH | MATCH |  |
| HcruM-mYz5E #5 | Day low / 52-week low (TV) (BTC) | 11-15 | 62,026.75 / 57,736.97 | 62,006 / 57,800.19 | 61,850.17 / 57,741.65 | DATA | MATCH |  |
| HcruM-mYz5E #7 | 2015 fake-out single-week drop "about 40%" (TV L 162.00 C 2… | week of 2015-08-17 | ~-40% (wick) | H 256.7 L 222.1 C 231.0; h->l -13.5%, o->c -9.8% | H 260.93 L 211.39 C 228.67 (C +0.06% vs TV); h->l -18.99%, o->c -11.68% | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| HcruM-mYz5E #8 | 2020 single-week drop "about 50%" (TV -52.32%) (BTC) | week of 2020-03-09 | -52.32% | 8,179 -> 3,782 = -53.8% | 8,192.93 -> 3,784.43 = -53.81% | MATCH | MATCH |  |
| HcruM-mYz5E #9 | 2022 two-week drop "34%" / "36.5% from wick high" (TV -36.4… | weeks of 2022-05-02/09 | -34% / -36.47% | prior close -> low -30.6%; high -> low -33.3% (low 26,700) | prior close 38,459 -> low 26,677.30 = -30.63%; high 40,014.28 -> low = -33.33% … | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| HcruM-mYz5E #10 | 2022 second two-week drop "45%" (TV -44.89%) (BTC) | weeks of 2022-06-06/13 | -44.89% | -44.5% | 31,725.72 -> 17,592.19 = -44.55% (+0.34pp) | MATCH | MATCH |  |
| HcruM-mYz5E #11 | "From the local high about 18%" (BTC) | week of 11-09 | ~-18% | 75,599 -> 62,006 = -18.0% | 75,456.54 -> 61,850.17 = -18.03% | MATCH | MATCH |  |
| HcruM-mYz5E #12 | "From the week before 23%" (drawn -21.07%) (BTC) | weeks of 11-02/09 | -23% spoken / -21.07% drawn | high->low -23.6%; open->low -20.9% | 11-02 high 81,053.05 -> 61,850.17 = -23.69%; 11-02 open 78,171.21 -> low = -20.… | MATCH | MATCH |  |
| MNuNpDbFXjI #16 | ETH drawdown now (ETH) | 2026-06-06 | ~69%; TV -69.22% | intraday 69.6; close 67.6 | `ddIntraday` -69.6 (4,956.78 -> 1,505.68); `drawdown` -67.6 | CONVENTION | MATCH |  |
| MNuNpDbFXjI #17 | 2021-22 drawdown (ETH) | 2022-06-18 | ~82%; TV -82.54% | intraday 81.9; close 79.3 | `ddIntraday` -81.9; `drawdown` -79.3 | CONVENTION | MATCH |  |
| MNuNpDbFXjI #18 | 2018 drawdown (ETH) | 2018-12-15 | 94-95%; TV -94.92% | intraday 94.3 | 94.3 (1,440 -> 81.79) | MATCH | MATCH |  |
| MNuNpDbFXjI #26 | Mid-2019 high -> Mar 2020 low (ETH) | 2020-03-13 | ~75% | intraday 76.6; close 68.2 | intraday 76.6 (366.8 -> 86); close 68.2 | CONVENTION | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| MNuNpDbFXjI #27 | Current drawdown (ETH) | 11-27 | ~66 | 65.6 / 66.5 | `drawdown` -65.6; `ddIntraday` -67.0 | MATCH | MATCH |  |
| MNuNpDbFXjI #28 | 75% below the high ~ Nov 2022 low (ETH) | - | "near" | 1,239 vs 1,073.53 | 1,239 (0.25 x 4,956.78) vs 1,073.53; from close ATH 1,208 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #7 | 2021–22 bear drawdown (BTC) | 2022-11 | 77% | close 76.6; intraday 77.6 | close 76.7; `ddIntraday` 77.6 (69,016 → 15,449, trough 2022-11-21) | MATCH | MATCH |  |
| Ta3ZE0k3XgA #8 | 2011 bear drawdown (BTC) | 2011-11 | 94% | 93.2 | 92.7 (29.0 → 2.1, close = intraday) | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| Ta3ZE0k3XgA #9 | 2013–15 bear drawdown (BTC) | 2015-01 | 87% | 84.9 | 84.8 intraday (1,134.9 → 172.0); close 84.5 | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| Ta3ZE0k3XgA #10 | 2017–18 bear drawdown (BTC) | 2018-12-15 | 84% | close 83.2; intraday 84.1 | `ddIntraday` 84.4 (20,123 → 3,132); close 83.8 | CONVENTION | MATCH |  |
| Ta3ZE0k3XgA #11 | Current drawdown from ATH (BTC) | 2026-11-21 | 56% | close -3 to -4pt; intraday 56.3 | `ddIntraday` -56.4 on 11-21 (126,286 → 55,036); close -53.1 (06-30) | CONVENTION | MATCH |  |
| Ta3ZE0k3XgA #12 | Jun 2019 high → Mar 2020 low (BTC) | 2020-03-13 | 71% | close 63.3; intraday 72.9 | intraday 72.7 (13,858 → 3,784); close 61.4 | CONVENTION | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| Ta3ZE0k3XgA #13 | Step differences between cycle drawdowns (BTC) | – | 7, 3, 7, 21 | 8.3, 0.8, 6.5, 21.3 | 7.9, 0.4, 6.8, 21.2 | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| Ta3ZE0k3XgA #29 | Bear length 2013→2015 (BTC) | 2015-01-14 | ~59 wks | 58 | 58.0 (2013-12-04 → 2015-01-14) | MATCH | MATCH |  |
| Ta3ZE0k3XgA #30 | Bear length 2018 (BTC) | 2018-12-15 | ~52 wks | 52 | 52.0 (2017-12-16 → 2018-12-15) | MATCH | MATCH |  |
| Ta3ZE0k3XgA #31 | Bear length 2022 (BTC) | 2022-11 | ~54 wks | 54 (→ 2022-11-21) | 53.7 high→low (2021-11-10 → 2022-11-21); close-to-close 52.3 (→ 2022-11-09) | MATCH | MATCH |  |
| Ta3ZE0k3XgA #32 | Current bear length (BTC) | 2026-11-27 | ~59 wks | 59 | 59.6 (2025-10-06 → 11-27) | MATCH | MATCH |  |
| ZNy4XdW59dc #9 | Nasdaq Q4 2018 drawdown (NDX) | 2018-08-29 → 12-24 | ~23% | −22.99% | `drawdown` −23.0 (close), `ddIntraday` −23.4 | MATCH | MATCH |  |
| ZNy4XdW59dc #10 | Nasdaq drawdown now (NDX) | 2026-11-20 | −20.31% (TV) | −19.8% close; −20.19% intraday | `ta.json` −19.8 close / −20.6 `ddIntraday` | MATCH | MATCH |  |
| hj5ySVDYASI #25 | Nasdaq Q4 drawdown (NDX) | to 11-13 | ~15% | −14.71% close | −14.7% close; −15.2% `ddIntraday` (11-05) | MATCH | MATCH |  |
| hj5ySVDYASI #26 | S&P drawdown (SPX) | to 11-13 | ~6–6.5% | −5.95% close | −5.9% close; −6.3% `ddIntraday` | MATCH | MATCH |  |
| o33qsiVAT1U #1 | Q4-2018 peak to trough (SPX) | 2018-09-21 to 12-26 | -20.14% | -20.21% | -20.21% (ta.json `ddIntraday` on 12-26: -20.2) | MATCH | MATCH |  |
| o33qsiVAT1U #2 | Q1-2018 drop (SPX) | 2018-01-26 to 02-09 | -11.79% | -11.84% | -11.84% | MATCH | MATCH |  |
| o33qsiVAT1U #3 | Q4-2014 drop (SPX) | 2014-09-19 to 10-15 | -10.53% | -9.84% | -9.84% | MATCH | MATCH |  |
| o33qsiVAT1U #4 | Q1-2014 drop (SPX) | 2014-01 to 02-05 | -6.86% | -6.10% | -6.10% | MATCH | MATCH |  |
| o33qsiVAT1U #5 | Current Q4-2026 drawdown (SPX) | 2026-10-06 to 11-20 | about 12% | -12.26% | -12.26% (ta.json `ddIntraday` 11-20: -12.3) | MATCH | MATCH |  |
| o33qsiVAT1U #6 | Level after a 20% drop (SPX) | 2026-11-25 | "around $6,000" | 6,276 | 6,276 (0.8 x 7,844.52) | CONVENTION | CONVENTION | Ben rounded/verbal figure or labelling convention |
| o33qsiVAT1U #7 | 2022 H2 drop (SPX) | 2022-08-16 to 10-13 | about 20% | -19.28% | -19.28% | MATCH | MATCH |  |
| o33qsiVAT1U #8 | 2018 Q4 drop (NDX) | 2018-10-01 to 12-24 | 23 to 24% | -23.45% | -23.45% (ta.json `ddIntraday` 12-24: -23.4) | MATCH | MATCH |  |
| o33qsiVAT1U #27 | 2018 bottom date (SPX, NDX) | 2018 | about Dec 25 | 2018-12-24 | Lowest 2018 close 2018-12-24 (SPX 2,351.10; NDX 5,899.35) | MATCH | MATCH |  |

### gold/silver (43 rows; MATCH 29 → 39)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 6EpZVnKKrOE #9 | Gold 2022 low (Gold) | 2022 | late Sep 2022 | 2022-11-03 $1,631 | 2022-09-26 $1,624.5 (spot from GLD) | DATA | MATCH |  |
| 6EpZVnKKrOE #10 | Gold 2018 low (Gold) | 2018 | Aug 2018 | 2018-08-16 $1,176 | 2018-08-16 $1,173.9 | MATCH | MATCH |  |
| 6EpZVnKKrOE #12 | Gold 2026 Q1 / summer / Q4 lows (Gold) | 11-20 | lower Q4 low; TV ~3,559 | 11-20 3,515.4 | closes: Q1 low 03-26 4,364; summer 07-16 3,980.5; 11-20 3,526.4 | MATCH | MATCH |  |
| 6EpZVnKKrOE #41 | Silver lower low (Silver) | 11-20 | below summer low; TV 41.88 | 41.035 | 40.984 (summer low close 55.76, 07-16) | MATCH | MATCH |  |
| 7XTLBzDzOHA #6 | Silver bull run low $17 -> high $120 (Silver) | 2022-26 | 17 -> 120 | 17.32 -> 121.30 | low 17.57 (2022-09-01; close 17.78) -> high 121.26 (2026-01-29) | MATCH | REGRESSED | gold/silver spot source (GLD/SLV-derived) |
| 7XTLBzDzOHA #8 | Silver overlay (Silver) | 11-13 | 49.0762 | 49.031 | 48.917 | MATCH | MATCH |  |
| 81PqhlATQSo #1 | Spot price (Gold) | 2026-11-27 | TV 3,653.55 | 3,639.6 | 3,652.59 | MATCH | MATCH |  |
| 81PqhlATQSo #12 | Gold bottom when dollar topped (Gold, DXY) | 2022 | qualitative | gold low close 2022-11-03 | gold low close 2022-09-26 (1,624.5); DXY peak 09-27 | MATCH | MATCH |  |
| 81PqhlATQSo #18 | Monthly BMSB, price below band (Gold) | Nov 2026 | below | 3,639.6 < 3,903.3 < 4,070.3 | 3,652.6 < EMA21 3,893.7 < SMA20 4,062.0 | MATCH | MATCH |  |
| 81PqhlATQSo #19 | Monthly candle Nov 2026 (Gold) | Nov 2026 | L 3,426.72, C 3,653.55, Oct close 3,875.19 | L 3,425.2, C 3,639.6, Oct 3,898.9 | L 3,429.26, C 3,652.59, Oct 3,884.93 | MATCH | MATCH |  |
| 81PqhlATQSo #23 | Monthly RSI 1970s high (Gold) | 1973-06 | "like 95" | 94.5 | 94.5 | MATCH | MATCH |  |
| 81PqhlATQSo #24 | 1980 high on lower RSI (Gold) | 1980-01 | lower than 1973 | 90.7 | 90.7 (< 94.5) | MATCH | MATCH |  |
| 81PqhlATQSo #25 | 1976 RSI low (Gold) | 1976-08 | "31" | 32.0 | 32.0 | MATCH | MATCH |  |
| 81PqhlATQSo #26 | 2008 RSI high (Gold) | 2008-02 | 85.93 | 85.9 | 85.9 | MATCH | MATCH |  |
| 81PqhlATQSo #27 | 2011 RSI high (Gold) | 2011-08 | "like 79" | 79.9 | 79.4 | MATCH | MATCH |  |
| 81PqhlATQSo #28 | 2026 RSI high (Gold) | 2026-02 | "95" | 95.2 | 95.4 | MATCH | MATCH |  |
| G71pimAYMm4 #20 | Gold and silver new lows this week (XAU/XAG) | 11-16 | new lows | silver 46.465; gold 3,835.2 | silver 11-16 low 46.57 (< summer low 54.90); gold 3,843.9 (< summer 3,961.7) | MATCH | MATCH |  |
| G71pimAYMm4 #21 | Silver weekly low / live (XAG) | 11-17 | L 46.551; 47.458 | 46.465; 47.288 | 46.569 (+0.04%); 11-17 close 47.268 (-0.4%) | DATA | DATA | live intraday quote vs daily close |
| G71pimAYMm4 #22 | Stocks bottomed after metals 2018 / 2022 (SPX, gold, silver) | 2018, 2022 | stocks last | gold 2022 11-03 after SPX | 2018: gold 08-16, silver 11-13, SPX 12-24. 2022: silver 09-01, gold 09-26, SPX … | DATA | MATCH |  |
| HNuV6mayKmk #15 | Gold spot (XAU) | 11-18 intraday | 3,777.775 (-2.73%) | GC=F close 3,741.9 | 3,726.4 close; open 3,782.3, range 3,721.7-3,782.3 | DATA | MATCH |  |
| HNuV6mayKmk #16 | Gold for ratio-10 calc (XAU) | 11-18 | 3,783 / 3,785 | 3,741.9 | 3,726.4 close; 3,782.3 high | DATA | MATCH |  |
| HNuV6mayKmk #23 | Gold Q1 / summer / Q4 lows (XAU) | 2026 | pattern | Jan 2 4,329.6; Jul 16 3,992.1; Nov 18 3,741.9 | Jan 2 4,334.7; Jul 16 3,980.5; Nov 18 3,726.4 (11-20 3,526.4) | MATCH | MATCH |  |
| HNuV6mayKmk #24 | Silver Q1 / summer / Q4 lows (XAG) | 2026 | pattern | Mar 26 67.67; Jul 16 55.90; Nov 18 45.00 | Mar 26 67.15; Jul 16 55.76; Nov 18 45.12 (11-24 40.84) | MATCH | MATCH |  |
| HNuV6mayKmk #25 | Gold 2022 bottom, "week of Sep 26" (XAU) | 2022 | late Sep 2022 | GC=F: low Nov 3 (1,618.3) | Lowest close 2022-09-26 (1,624.5); intraday low still 11-03 1,618.1 vs 09-26 1,… | DATA | MATCH |  |
| HNuV6mayKmk #26 | Gold 2018 bottom mid-Aug (XAU) | 2018 | mid-Aug | 2018-08-16 | 2018-08-16 close 1,173.9 (low 08-15 1,173.5) | MATCH | MATCH |  |
| HNuV6mayKmk #28 | Gold 2008 bottom Oct; stocks Mar 2009 (XAU, SPX) |  | Oct 2008; Mar 2009 | gold intraday low 2008-10-24 L 681 | Gold intraday low 2008-10-22 L 670.5; close low 11-12 711.3. SPX part unchanged | MATCH | MATCH |  |
| HNuV6mayKmk #52 | BTC / gold (BTC/XAU) | 11-18 | 17 | 16.85 | 16.88 | MATCH | MATCH |  |
| HNuV6mayKmk #53 | Ratio 10 target price (BTC/XAU) |  | 10 x 3,785 = 37,850 | 37,419 | 37,264 (close) / 37,823 (high) | DATA | MATCH |  |
| HNuV6mayKmk #54 | BTC / silver (BTC/XAG) | 11-18 | swept prior low (visual) | 1,401.6 | 1,394.1 | MATCH | MATCH |  |
| L62dFZxfjEk #3 | Gold price (Gold) | 2026-11-24 | TV 3,566–3,570 | 3,561.9 | 3,554.72 | MATCH | MATCH |  |
| L62dFZxfjEk #4 | Silver price (Silver) | 2026-11-24 | TV 41.05–41.08 | 40.76 | 40.84 | MATCH | MATCH |  |
| L62dFZxfjEk #18 | Gold 2022 bottom vs BTC 2022 bottom (Gold, BTC) | 2022 | gold Sep, BTC Nov | gold 11-03 (+38 d late) | gold low close 2022-09-26 (1,624.5); BTC low close 2022-11-09 | DATA | MATCH |  |
| L62dFZxfjEk #19 | Gold 2018 vs BTC 2018 (Gold, BTC) | 2018 | gold Aug, BTC Dec | 08-16 / 12-15 | 08-16 / 12-15 (3,185) | MATCH | MATCH |  |
| L62dFZxfjEk #20 | Gold 2008 low vs S&P (Gold, SPX) | 2008–09 | gold Oct 2008, S&P Mar 2009 | gold 2008-11-13 $705; SPX 2009-03-09 | gold low close 2008-11-12 (711.3; 10-24 close 733.6); intraday low 10-22 (670.5… | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| QcJlPjcOZjw #23 | Silver spot (Silver) | 11-12 | 50.398 (wk L 50.12) | C 49.972, L 49.68 | O 50.413, L 49.714, C 50.014 (spot derived from SLV) | DATA | MATCH |  |
| Ta3ZE0k3XgA #26 | Gold TV weekly candle Feb 9 '26 (Gold) | wk 2026-02-09 | C 5,042.200, +74.930 (+1.51%) | C 5,046.3 (+1.34%) | C 5,037.23, +78.34 (+1.58%) | MATCH | MATCH |  |
| Ta3ZE0k3XgA #27 | Silver top ~120, ~55 mid-Oct, low 50s–high 40s, 1-wk bounce… | 2026 | ~120 / ~55 / high 40s | 121.3 / 55.55 / 48.885 | 121.26 (01-29) / 55.64 (10-14) / 48.885 wk low (10-26); Nov 2 wk +5.1%, Nov 9 -… | MATCH | MATCH |  |
| Ta3ZE0k3XgA #28 | Silver current weekly candle (Silver) | wk 11-23 | H 44.5865 L 38.2040 C 43.5450 +5.64% | H 44.30 L 40.052 C 43.167 | H 44.245 L 38.226 C 43.682 +6.58% | DATA | MATCH |  |
| ZNy4XdW59dc #17 | Silver and BTC bull ranges (Silver, BTC) | 2022 → 2025/26 | ~15–17 → ~120–126 | silver 17.6 → 115; BTC 15,781 → 124,659 | silver 17.78 (2022-09-01) → close 116.59 (01-28), high 121.26; BTC 15,758 (2022… | CONVENTION | CONVENTION | Ben rounded/verbal figure or labelling convention |
| ZNy4XdW59dc #18 | Silver price (Silver) | 2026-11-20 | TV 41.22 | 41.035 | 40.98 | MATCH | MATCH |  |
| ZNy4XdW59dc #19 | Gold bottoms before BTC (2018, 2022) (Gold, BTC) | – | yes in both | 2022 gold 11-03 | 2018: gold 08-16, BTC 12-15; 2022: gold 09-26, BTC 11-09 | DATA | MATCH |  |
| mPDwkBYWJo8 #15 | Silver price / week range (Silver) | 2026-11-25 | "currently 38"; TV CFD 38.751; week H 44.249 L 38.204 | Yahoo SI=F 11-25 40.052 (flat O=H=L=C); week low 40.052 | SLV-derived spot 11-25 L 38.23, C 41.13; week H 44.245, L 38.226 (+0.01% / +0.0… | DATA | MATCH |  |
| mPDwkBYWJo8 #16 | Silver bull "around 16 to 120" (Silver) | 2022 -> 2026 | 16 -> 120 | 2022 low 17.32 (+8%); 2026 high 121.30 (+1%) | 2022 low 17.57 intraday / 17.78 close (+9.8% / +11%); 2026 high 121.26 intraday… | MATCH | MATCH |  |

### btc-price (99 rows; MATCH 79 → 87)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 6EpZVnKKrOE #1 | Spot price (BTC) | 11-20 intraday | ~60,000 (TV 60,045-60,098) | 11-20 close 58,951.51 | 11-20 close 58,851.02; day range 57,679.95-62,532.84 | DATA | DATA | live intraday quote vs daily close |
| 6EpZVnKKrOE #2 | Weeks from 2025 peak to now (BTC) | 11-20 | ~58 wk | 58.6 wk | 410 d = 58.6 wk (peak 2025-10-06 close 124,824.5) | MATCH | MATCH |  |
| 6EpZVnKKrOE #3 | Peak to trough weeks, 2021 (BTC) | 2022-11-21 | 54 wk | 53.1 wk | 54.0 wk (peak 2021-11-08, 378 d; -76.6%) | MATH | MATCH |  |
| 6EpZVnKKrOE #4 | Peak to trough weeks, 2017 (BTC) | 2018-12-15 | 52 wk | 51.9 wk | 52.0 wk (2017-12-16 -> 2018-12-15, 364 d) | MATCH | MATCH |  |
| 6EpZVnKKrOE #5 | 2019 mini-bear length (BTC) | 2019-06-26 -> 2020-03-12 | ~37 wk | 37.1 wk | 37.1 wk (12,863 -> 4,959 closes) | MATCH | MATCH |  |
| 6EpZVnKKrOE #6 | Peak to trough weeks, 2013 (BTC) | to Jan 2015 | 59 wk | 58.0 wk | 58.0 wk (2013-12-04 -> 2015-01-14, 406 d) | MATCH | MATCH |  |
| 6EpZVnKKrOE #7 | 2013 peak to Aug 2015 sweep (BTC) | 2015-08-24 | 90 wk | 90.3 wk | 89.7 wk (from 12-04 close); 90.3 from 11-30 | MATCH | MATCH |  |
| 6EpZVnKKrOE #11 | BTC lows in those years (BTC) | 2018, 2022 | Dec 2018, Nov 2022 | 12-15, 11-21 | 2018-12-15 3,185; 2022 close low 11-09 (15,758), cycle bottom 11-21 (15,778) | MATCH | MATCH |  |
| 6EpZVnKKrOE #22 | First close below realized price 2018 (BTC) | 2018-11-19 | Nov 19 2018 | 11-19 / 11-20 (overlay) | 2018-11-19 on both (close 4,792 < RP 4,877) | MATCH | MATCH |  |
| 6EpZVnKKrOE #23 | 2022 realized-price crossings (BTC) | 2022 | below Jun, above, below from Nov | same | below 06-13; above 07-18; below from 11-06 to 2023-01-13 (brief flips 07-25/27,… | MATCH | MATCH |  |
| 6EpZVnKKrOE #38 | 2018-19 support ~6k, low 3-4k (BTC) | 2018 | 6k; 3-4k | low 3,211.72 | low close 3,185 (12-15); closes 5,859-6,267 in Jun-Aug 2018 | MATCH | MATCH |  |
| 7XTLBzDzOHA #2 | Weekly candle O/H/L/C (BTC) | week of 11-09 | 74,719.90 / 75,505.62 / 67,652.19 / 68,089.82 | 74,851 / 75,599 / 67,568 / 68,314 | 74,710.17 / 75,456.54 / 67,398.20 / 68,096.31 | DATA | DATA | live intraday quote vs daily close |
| 7XTLBzDzOHA #5 | "30% drop puts you in the 40s" (BTC) | 11-13 | 40s | 47,820 | 68,096.31 x 0.7 = 47,667 | MATCH | MATCH |  |
| 7XTLBzDzOHA #7 | BTC bull run 15k -> 126k (BTC) | 2022-25 | 15k -> 126k | 15,476 -> 126,199.63 | 15,448.92 (intraday low 2022-11-21) -> 126,286 (2025-10-06 high) | MATCH | MATCH |  |
| 7XTLBzDzOHA #12 | Red weekly candles March 2022 (BTC) | 2022 | 8-9 red, 1 green, 2 red | 9 / 1 / 2 | 9 red (03-28..05-23), green 05-30, red 06-06 and 06-13 | MATCH | MATCH |  |
| 7XTLBzDzOHA #17 | 2018 final low mid-Dec (BTC) | 2018 | mid-Dec | 2018-12-15 | 2018-12-15 (close 3,185) | MATCH | MATCH |  |
| G71pimAYMm4 #19 | BTC price / day low / 52w low (BTC) | 11-17 | 63,722.85 / 63,297.35 / 57,736.97 | close 64,947; low 63,336; 52w 57,800.19 | close 64,908.18; low 63,228.04; 52w low 57,741.65 (2026-07-01) | DATA | DATA | live intraday quote vs daily close |
| HNuV6mayKmk #27 | BTC bottoms 2022, 2018 (BTC) |  | ~1.5 months after Sep 2022; mid-Dec 2018 | 2022-11-21; 2018-12-15 | Lowest close 2022-11-09 (15,758); 2018-12-15 (3,185) | MATCH | MATCH |  |
| HNuV6mayKmk #42 | Realized price (BTC) | 11-17 | ~54K | 53,559 | 53,559 | MATCH | MATCH |  |
| HNuV6mayKmk #43 | Price vs realized, 2018-11-23 (BTC) | 2018-11-23 | 4.29K / 4.8K | 4,289.9 / 4,810.3 | 4,289.9 / 4,810.3 | MATCH | MATCH |  |
| HNuV6mayKmk #50 | 60k support / 80k Q3 high (BTC) | 2026 | ~60k lows; ~80k high | Feb ~60k; Jul 57,800; high 87,396 | Feb 60,057 (02-06 low); Jul 57,840 (07-01 low); Q3 high 87,317 (09-23) | MATCH | MATCH |  |
| HcruM-mYz5E #1 | Price (BTC) | 2026-11-15/16 | ~65,000 (TV 65,317) | 11-15 close 65,351 | 11-15 close 65,189.11 (-0.20% vs TV) | MATCH | MATCH |  |
| HcruM-mYz5E #13 | Dec 2018 analogue final low mid-Dec near FOMC (BTC) | 2018-12 | mid-Dec | lowest close 3,211.72 and low 3,156.26 on 12-15 | lowest close 3,185.07, low 3,131.57, both on 2018-12-15 | MATCH | MATCH |  |
| Kx7sy1Evczk #1 | Price, 24h % (BTC) | 2026-11-30 intraday | $58,117.17, -3.83% | 11-30 close 59,612.76 (range 57,873-60,652) | 11-30 close 59,584.42 (range 57,776-60,551); Ben -2.46% from close | DATA | CONVENTION | live intraday quote vs daily close |
| Kx7sy1Evczk #43 | BTC/SPX (TradingView) (BTC/SPX) | 2026-11-30 intraday | 7.91 | 8.117 (close) | 7.913 at Ben's BTC 58,117.17 / SPX close 7,344.73 (close ratio 8.113) | DATA | MATCH |  |
| Kx7sy1Evczk #44 | BTC/SPX "same as early 2021 / late 2020" (BTC/SPX) | - | qualitative | 2020-12-31 7.70; now 8.1 | 2020-12-31 7.73; now 8.11 (Jan-Feb 2021 range 8.05-14.3) | MATCH | MATCH |  |
| L62dFZxfjEk #1 | Spot (BTC) | 2026-11-24 | 59,49x–59,77x | 59,832 | 59,790.66 | MATCH | MATCH |  |
| L62dFZxfjEk #2 | "Lower low" (BTC) | 2026-11-21 | yes (wick ~55k) | wick 55,130; no lower close than 58,624.71 | low 55,036.11 < 57,741.65 (07-01) < 60,057 (02-06); lowest 2026 close still 58,… | CONVENTION | CONVENTION | Ben rounded/verbal figure or labelling convention |
| L62dFZxfjEk #8 | Realized-price tooltips (BTC) | 2026-11-20, 11-19, 2019… | 58.77K & 53.34K / 61.95K & 53.48K / 5.75K & 4.37K / 121.7K & 54.92K | 58,851 & 53,262 / 61,881 & 53,403 / 5,728 & 4,374 / 121,603 & 54,961 | same | MATCH | MATCH |  |
| L62dFZxfjEk #9 | 2022 below realized (BTC) | 2022 | below summer 2022 into 2023 | below 06-13 … 2023-01-13 | below 06-13; durably 11-06 → above 2023-01-13 | MATCH | MATCH |  |
| L62dFZxfjEk #10 | 2018 below realized (BTC) | 2018–19 | ~2018-11-20; April 2019 | 11-19 (CM) / 11-20 (exchange) | below 2018-11-19; above 2019-04-02 | MATCH | MATCH |  |
| L62dFZxfjEk #11 | 2014–15 episodes (BTC) | 2014–15 | Oct; late Oct/Nov; Dec→Jan; back above Oct 2015 | as listed | below 10-04→10-08; 10-29→11-05; 12-17 onward; above 2015-10-23 | MATCH | MATCH |  |
| L62dFZxfjEk #12 | 2018 vs 2026 analog lows (BTC) | 2018, 2026 | lows in Feb and summer; Nov breakdown | 2018: 02-05 / 06-28; 2026: 02-05 / 06-30 | 2018 summer low 06-28 (5,858.6); 2026: 02-05 63,494.7 (02-06 low 60,057), 06-30… | MATCH | MATCH |  |
| L62dFZxfjEk #13 | Realized price zoomed (BTC) | 2026-11-19 | 61.95K / 53.48K | 61,881 / 53,403 | same | MATCH | MATCH |  |
| L62dFZxfjEk #34 | "Close to 55" (BTC) | 2026-11-21 | ~55k | 55,130 | 55,036.11 | MATCH | MATCH |  |
| MNuNpDbFXjI #1 | ETH/BTC ratio (ETH/BTC) | 11-27 | 0.02783 / 0.02780 | 0.02774 | 0.027799 (11-27), 0.027766 (11-28) | MATCH | MATCH |  |
| MNuNpDbFXjI #2 | ETH/BTC high Aug 2025 (ETH/BTC) | wk Aug 18 '25 | same week | 0.04212 on 08-24 | 0.04211 on 2025-08-24 | MATCH | MATCH |  |
| MNuNpDbFXjI #3 | ETH/BTC high Aug 2026 (ETH/BTC) | wk Aug 17 '26 | same week | 0.03249 (08-19); 09-12 +0.6% | 0.03252 (08-19); 09-12 0.03270 (+0.5%) | MATCH | MATCH |  |
| MNuNpDbFXjI #4 | 2018 ETH/BTC low (ETH/BTC) | 2018-12 | ~0.0278 | 0.02594 | 0.02591 (2018-12-06) | MATCH | MATCH |  |
| MNuNpDbFXjI #5 | ETH/BTC lower in 2019 rally (ETH/BTC) | 2019 | lower | 0.01642 | 0.01637 (2019-09-06) | MATCH | MATCH |  |
| MNuNpDbFXjI #6 | Nov 2025 ETH/BTC low (ETH/BTC) | wk Nov 17 '25 | same week | 0.03227 (11-23) | 0.03226 (2025-11-23) | MATCH | MATCH |  |
| MNuNpDbFXjI #20 | BTC Jan 2021 ~30k, now ~2x (BTC) | 2021-01-01 | ~30k; 2x | 29,331.69; 2.04 | 29,380.69; 2.035 (now 59,804) | MATCH | MATCH |  |
| MNuNpDbFXjI #22 | TV BTC weekly Nov 22 '21 (BTC) | wk 2021-11-22 | H59,442.02 L53,317.32 C57,322.77 (-2.29%) | H59,444 L53,256.64 C57,274.88 (-2.30%) | H59,492.69 L53,300.26 C57,248.57; open 58,665.71, open-to-close -2.42% | MATCH | MATCH |  |
| QcJlPjcOZjw #1 | Spot price (TV live) (BTC) | 11-12 | 71,948.97 | close 71,460 | close 71,280.42 (day 70,917–74,013) | DATA | MATCH |  |
| QcJlPjcOZjw #2 | 52-week low (BTC) | 11-12 | 57,736.97 | 57,800.19 | 57,741.65 (2026-07-01) | DATA | MATCH |  |
| QcJlPjcOZjw #3 | Daily open (BTC) | 11-12 | 74,128.37 | 74,015.20 | 73,811.64 | DATA | MATCH |  |
| QcJlPjcOZjw #4 | 200-day SMA (BTC) | 11-12 | ~73,100 | 73,137 | 73,076.4 (`ta.sma200d`) | MATCH | MATCH |  |
| QcJlPjcOZjw #6 | Weekly open (BTC) | wk 11-09 | 74,717.75 | 74,851 | 74,710.17 | DATA | MATCH |  |
| QcJlPjcOZjw #19 | RP and price, 2020-07-01 (BTC) | 2020-07-01 | RP 5.81K, price 9.23K | RP 5,826; 9,232 | RP 5,826.1; price 9,241.3 | MATCH | MATCH |  |
| QcJlPjcOZjw #20 | Cycle lows below realized price (2014/15, 2018, 2020, 2022)… | lows | yes x4 | yes x4 | 2015-01-14 172.0 < 312; 2018-12-15 3,131.6 < 4,613; 2020-03-13 3,784 < 5,615; 2… | MATCH | MATCH |  |
| QcJlPjcOZjw #21 | Not below realized price yet this cycle (BTC) | 2025-10-06→11-12 | not yet | low/RP 1.087 | low/RP 1.0877 on 2026-02-06 | MATCH | MATCH |  |
| QcJlPjcOZjw #24 | BTC in mid-Nov 2018 (BTC) | 2018-11-12 | ~6K | wk O 6,451 / C 5,662 | 11-12 close 6,320.7; wk O 6,318 / C 5,555 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #1 | Spot (BTC) | 11-27 | ~59,000; TV live 59,474 | close 59,923 | close 59,804.12 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #14 | Low ~55,000 (BTC) | 2026-11-21 | ~55,000 | 55,130 | 55,036.11 | MATCH | MATCH |  |
| Ta3ZE0k3XgA #36 | TV weekly candles (4 BTC weeks) (BTC) | 2021-03-15, 2026-03-23,… | see source table | closes ≤0.1%, wicks ≤0.9% | closes ≤0.12%; wicks ≤0.25% except 2026-07-20 L -1.04%; 2021-03-15 weekly chang… | MATCH | REGRESSED | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Ta3ZE0k3XgA #37 | TV weekly candle 2015-08-31 (BTC) | wk 2015-08-31 | H 248.48 L 225.31 C 240.97 +4.77% | H 235.74 L 227.24 C 235.74 +2.66% | H 243.71 L 226.13 C 240.81 +5.15% | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| ZNy4XdW59dc #1 | Spot (BTC) | 2026-11-21 ~04:00 UTC | "around 55,000" (TV 55,7xx) | low 55,130; closes 58,951 / 60,216 | low 55,036.11; closes 58,851.02 (11-20) / 60,122.61 (11-21) | DATA | DATA | live intraday quote vs daily close |
| ZNy4XdW59dc #2 | Lower low vs Feb/July lows (BTC) | 2026-11-21 | yes | wick yes, close no | wick: 55,036.11 < 57,741.65 < 60,057.33; lowest close 58,525.08 (06-30), none l… | CONVENTION | CONVENTION | Ben rounded/verbal figure or labelling convention |
| ZNy4XdW59dc #3 | First trade below realized, 2014 (BTC) | 2014 | Oct 2014 | 10-04 (CM) / 10-05 | 2014-10-04 (328.83 vs RP 346.70) | MATCH | MATCH |  |
| ZNy4XdW59dc #4 | Below realized, 2018 (BTC) | 2018-11-19 | tooltip 4.74K / RP 4.87K | RP 4,877; price below 11-19 on CM, 11-20 on exchange | 11-19 below (4,792.20 vs RP 4,877.22) | MATCH | MATCH |  |
| ZNy4XdW59dc #5 | Realized spot check (BTC) | 2016-09-22 | 596.2 / 372.05 | 595.56 / 371.79 | 595.56 / 371.79 | MATCH | MATCH |  |
| ZNy4XdW59dc #7 | Price ÷ realized (BTC) | 11-20 | ≈1 | MVRV 1.105 | 1.105 (58,851 / 53,262) | MATCH | MATCH |  |
| ZNy4XdW59dc #23 | 2018: lost 6k, low 3–4k (BTC) | 2018 | weeks later | 11-13 → 12-15 (32 d) | last close ≥6k 2018-11-13 (6,267.9); low close 12-15 3,185.07 (31 d after 11-14) | MATCH | MATCH |  |
| ZNy4XdW59dc #32 | Q3 rally high (BTC) | 2026-09-21 | mid/high 80s | 86,620 | 86,505.30 close, 87,408.96 high | MATCH | MATCH |  |
| ZNy4XdW59dc #33 | Feb and July lows (BTC) | 2026 | Feb, July | 02-05 62,910 / 06-30 58,625 | 02-05 63,494.69 (02-06 low 60,057) / 06-30 58,525.08 (07-01 low 57,741.65) | MATCH | MATCH |  |
| ZNy4XdW59dc #35 | Aug 2015 new low (BTC) | 2015-08 | new low | 08-25 210.96 | lowest close 08-24 211.96; low 08-25 200.01 | MATCH | MATCH |  |
| hj5ySVDYASI #9 | Mar 2022 weekly candles (BTC) | 2022 | 8–9 red then stabilise, final drop | 9R, 1G, 2R | weeks 03-28 → 05-23 red ×9, 05-30 green, 06-06 and 06-13 red | MATCH | MATCH |  |
| hj5ySVDYASI #18 | 2014 weekly candles (BTC) | Dec 2014–Jan 2015 | 5 red, 1 green, drop | 5R, 1G, −25.9% | weeks 12-01 … 12-29 red ×5 (−0.4 … −17.2%); 01-05 green +1.2%; 01-12 −20.9% | MATCH | MATCH |  |
| hj5ySVDYASI #19 | Jan 2015 bounce (BTC) | Jan 2015 | 255 → 303 (+18.8%) | 263.17 → 297.99 (+13.2%) | low 258.36 (01-04) → high 300.17 (01-07) = +16.2% | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| hj5ySVDYASI #20 | Weekly candle 2014-12-22 (BTC) | 2014-12-22 | L 310.00, C 316.94, −1.20% | L 316.1, C 316.1 | O 321.22, L 311.18, C 317.01 (−1.31%) | DATA | MATCH |  |
| hj5ySVDYASI #21 | Weekly candle 2015-01-12 (BTC) | 2015-01-12 | L 166.45, C 211.03, −21.04% | L 172, C 199.8 (−27.6%) | O 267.54, L 172.00, C 211.13 (−21.08%) | DATA | DATA | missing exchange wicks (pre-2014 daily points, 2015 Bitstam… |
| hj5ySVDYASI #22 | 2018 weekly candles (BTC) | Nov–Dec 2018 | 1 bounce week | −27.8 / +1.8 / −14.8 / −9.0 | 11-19 −28.6%, 11-26 +3.3%, 12-03 −13.6%, 12-10 follows | MATCH | MATCH |  |
| hj5ySVDYASI #23 | "Only a 12% drop" (BTC) | week of 11-09 | −12% | −12.1% live | −11.93% (open 74,710.17 → live 65,800); −14.5% on 11-14 close | MATCH | MATCH |  |
| hj5ySVDYASI #24 | 200-day SMA no support (BTC) | 11-14 | cut through | 200D 73,031 vs 64,150 | 200D 72,968 vs 63,820.73 | MATCH | MATCH |  |
| ixMSi_KX89s #13 | BTC bar on SpaceX IPO day (BTC) | 2026-06-11 | H 63,842.20 L 61,464.91 C 63,562.25 +3.39% | H 63,933 L 61,511 C 63,626 +3.44% | H 63,840.28 L 61,421.77 C 63,475.32 +3.32% | MATCH | MATCH |  |
| ixMSi_KX89s #14 | BTC day high 11-19 (BTC) | 11-19 | H 63,995.06 (partial day) | full-day H 64,081 | full-day H 63,971.66 | MATCH | MATCH |  |
| ixMSi_KX89s #15 | 21st-of-month local highs (BTC) | Jul/Sep/Oct 21 | local highs | 07-21, 09-21, 10-21 are ±10d max highs | 07-21 66,884, 09-21 87,409 and 10-21 84,732 are each the ±10d max high; 08-21 i… | MATCH | MATCH |  |
| ixMSi_KX89s #27 | 2018 BTC rally from Nov 18, top ~Nov 29, bottom mid-Dec (BT… | 2018 | Nov 18 / Nov 29 / mid-Dec | green, H 4,450 on 11-29, low 12-15 | 11-18 green (+0.99%); bounce high 11-29 H 4,383.8 (11-24 wick 4,393.1 is 0.2% h… | MATCH | MATCH |  |
| ixMSi_KX89s #33 | BTC daily RSI Nov 2018 trough (BTC) | 2018-11-17..20 | 17, green day, then 9; TV trough ≈10 | 19.5 / 21.9 / 12.7 / 10.5 (11-17..11-20) | 17.2 / 21.4 (green) / 12.1 / 9.3 (`rsi14`) | DATA | MATCH |  |
| ixMSi_KX89s #34 | BTC daily RSI now (BTC) | 11-19 intraday | ~24 | 24.3 | 24.7 (Wilder, 11-19 at 63,687); 11-18 close 21.4 | MATCH | MATCH |  |
| j-JVi02_C88 #3 | Live price / 52-week low (BTC) | 11-11 | 73,646.38 / 57,736.97 | 11-11 range 73,209–74,811 / 57,800.19 | range 73,008–74,606 (live inside) / 57,741.65 | MATCH | MATCH |  |
| j-JVi02_C88 #7 | Two weekly closes below 83k (BTC) | wk 10-12, 10-19 | two closes < 83k | 82,116 / 80,154 (10-05: 83,773) | 81,935.2 / 80,038.9 (10-05: 83,636.6) | MATCH | MATCH |  |
| j-JVi02_C88 #26 | Summer lows 2018 / 2026 (BTC) | 2018-06, 2026-07 | 5,700 / 57,000 | 5,750 / 57,800 | 5,758.9 (06-24) / 57,741.65 (07-01; TV 57,737) | MATCH | MATCH |  |
| j-JVi02_C88 #36 | "Broke the May high" (BTC) | 2026-09 | qualitative | May 82,850; Sep 87,396 | May 82,835 (05-06); Sep 87,409 (09-21) | MATCH | MATCH |  |
| kSEUoL-VPI4 #1 | BTC price now (BTC) | 2026-12-01 | ~60k | 59,696 | 59,597 (12-01 close; range 59,168-61,397) | MATCH | MATCH |  |
| kSEUoL-VPI4 #3 | BTC at spot-ETF launch (BTC) | 2024-01-11 | ~48k (verbal) | close 46,339, high 48,969 | close 46,381, high 49,014 | MATCH | MATCH |  |
| kSEUoL-VPI4 #19 | BTC/SPCX latest bar (BTC/SPCX) | 2026-11-30 | prior bar 431.75 (live C 438.24) | 432.23 | 432.02 (59,584.42 / 137.92) | MATCH | MATCH |  |
| kSEUoL-VPI4 #20 | "Back at the August level" (BTC/SPCX) | 2026-08 | visual | 08-12 434.35; 11-30 432.23 | 08-12 433.52; 11-30 432.02 | MATCH | MATCH |  |
| kSEUoL-VPI4 #21 | ETF buyer since Jan 2024 vs SPX (BTC vs SPX) | 2024-01-11 to 2026-12-01 | "wash" | BTC +28.8%; SPX +54.9% | BTC +28.5% (46,381 to 59,597); SPX +54.9% | MATCH | MATCH |  |
| mPDwkBYWJo8 #1 | Live price (BTC) | 2026-11-25 | "around $58,000"; TV weekly C 58,264.99, week open implied 61,144.9 | 11-25 L 57,300.38 C 60,458.01; week open 61,271.09 | 11-25 L 57,186.60 H 60,447.74 C 60,267.63; week open 61,166.65 (+0.04% vs TV) | MATCH | MATCH |  |
| mPDwkBYWJo8 #3 | Tooltip 23 Nov '26 (BTC) | 2026-11-23 | price 61.26K; RP 53.21K | price 61,270.93; RP 53,152 | price 61,253.22 (-0.01%); RP 53,152 (-0.11%; ITC = our 11-22 value 53,205.8) | MATCH | MATCH |  |
| mPDwkBYWJo8 #4 | Tooltip 21 Nov '26 (BTC) | 2026-11-21 | price 60.19K; RP 53.27K | price 60,215.77; RP 53,209 | price 60,122.61 (-0.11%); RP 53,209 (-0.11%) | MATCH | MATCH |  |
| mPDwkBYWJo8 #5 | Tooltip 19 Nov '18 (BTC) | 2018-11-19 | price 4.74K; RP 4.87K | RP 4,877.2 (+0.1%); price 4,910.03 (+3.6%) | RP 4,877.2 (+0.15%); price 4,792.2 (+1.10%) | DATA | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| mPDwkBYWJo8 #6 | "Dropped below RP on Nov 19; RP ~4,800" (BTC) | 2018-11-19 | cross on 11-19 | MVRV first <1 on 11-19; own close 4,910 still above RP (crosses 11-20) | MVRV 0.9826 on 11-19; close 4,792.2 < RP 4,877.2 on 11-19 (same day in price an… | MATCH | MATCH |  |
| mPDwkBYWJo8 #7 | Tooltip 25 July '11 (BTC) | 2011-07-25 | price 14.05; RP 7 | price 14.16; RP 7.012 | price 14.033 (-0.12%); RP 7.012 (+0.17%) | MATCH | MATCH |  |
| mPDwkBYWJo8 #8 | Tooltip 30 Jan '15 (BTC) | 2015-01-30 | price 227.7; RP 306.25 | RP 305.99 (-0.1%); price 235.99 (+3.6%) | price 228.90 (+0.53%); RP 305.99 (-0.08%) | DATA | MATCH |  |
| mPDwkBYWJo8 #9 | Tooltip 12 Dec '23 (BTC) | 2023-12-12 | price 41.45K; RP 21.48K | 41,492.39; 21,503.5 | 41,467.27 (+0.04%); 21,503.46 (+0.11%) | MATCH | MATCH |  |
| mPDwkBYWJo8 #10 | Tooltip 05 Jan '24 (BTC) | 2024-01-05 | price 44.11K; RP 22.21K | 44,145.11; 22,254.0 | 44,146.32 (+0.08%); 22,253.97 (+0.20%) | MATCH | MATCH |  |
| q0KSyXCVBr8 #20 | 2026 Feb, July, Q4 lows (BTC) | 2026 | qualitative | 60,000; 57,800; 55,130 | 60,057 (02-06); 57,840 (07-01); 55,045 (11-21) | MATCH | MATCH |  |

### roi (9 rows; MATCH 6 → 7)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 6EpZVnKKrOE #15 | ROI from last cycle peak (BTC) | 11-20 live | 0.483 | 0.497 / 0.473 | 11-19 0.4957, 11-20 0.4715 (peak close 124,824.5) | DATA | DATA | live intraday quote vs daily close |
| 7XTLBzDzOHA #29 | ROI from last cycle peak (BTC) | 11-13 | 0.550 | 0.548 | 0.5455 (68,096.31 / 124,824.5) | MATCH | MATCH |  |
| HNuV6mayKmk #8 | ROI since Sep 2026 hike, latest (BTC) | 11-18 intraday | 0.841 | 0.852 / 0.828 | 0.853 (11-17) / 0.827 (11-18) | MATCH | MATCH |  |
| HNuV6mayKmk #30 | Sept-midterm-hike ROI latest (BTC) | 11-18 | 0.840 | 0.852 / 0.828 | 0.853 / 0.827 | MATCH | MATCH |  |
| Kx7sy1Evczk #10 | Running ROI 365D latest (BTC) | 2026-11-30 | 0.643 | 0.643 at same price (our close 0.660) | 58,117.17 / 90,607.7 = 0.6414 (-0.0016); close ratio 0.6576 | MATCH | MATCH |  |
| Kx7sy1Evczk #11 | Running ROI hover 2014-11-15 (BTC) | 2014-11-15 | price 376.2, ROI 0.913 | price 399.11, ROI 0.962 | price 377.99 (+0.48%), ROI 0.9256 (+0.0126); base 2013-11-15 = 408.40 vs ITC-im… | DATA | DATA | BTC/ETH close source on fast days (CM reference rate vs exc… |
| Kx7sy1Evczk #12 | Running ROI hover 2020-06-26 (BTC) | 2020-06-26 | price 9.17K, ROI 0.820 | 9,162.21; 0.809 | 9,159.44 (-0.12%); 9,159.44 / 11,109.8 (2019-06-27) = 0.8244 (+0.0044) | DATA | MATCH |  |
| Kx7sy1Evczk #13 | ROI from last cycle peak (header) (BTC) | 2026-11-30 intraday | 0.466 | 0.466 at same price (our close 0.478) | 58,117.17 / 124,824.5 (2025-10-06 close) = 0.4656; close 0.4773 | MATCH | MATCH |  |
| Kx7sy1Evczk #14 | Peak 5 -> Peak 6 ROI at day 420 (BTC) | 2026-11-30 | 0.47 | 0.478 | 0.477 | MATCH | MATCH |  |

### other (25 rows; MATCH 12 → 15)

| Video #row | Metric | As-of | Ben | Burrito before | Burrito after | Before | After | Cause if not MATCH |
|---|---|---|---|---|---|---|---|---|
| 1hKTd6hW33g #6 | Weekly candle H/L/C, chg (DXY) | week of 2026-09-28 | H 102.207 L 100.980 C 101.923 +0.889 (+0.88%) | H 102.21 L 100.98 C 101.93 +0.96 (+0.95%) | H 102.21 L 100.98 C 101.93 +0.96 (+0.95%); prior Fri close 100.97 vs TV 101.034 | DATA | DATA | vendor difference on a non-BTC series (DXY settle, SPX ATH … |
| 6EpZVnKKrOE #24 | Realized price (BTC) | 11-19 | ~53.48K | 53,403.37 | 53,403.37 | MATCH | MATCH |  |
| 7XTLBzDzOHA #30 | Days since cycle peak (BTC) | 11-13 | 403 | 403 | 403 (2025-10-06) | MATCH | MATCH |  |
| 7XTLBzDzOHA #31 | 2013-15 bear length / ROI at low (BTC) | peak -> bottom | day 406, 0.16 | day 411, 0.152 | 2013-12-04 -> 2015-01-14 = 406 d; 175.64 / 1,134.93 = 0.155 | DATA | MATCH |  |
| 7XTLBzDzOHA #32 | 2013 top "bled about 14 months" (BTC) | 2013-15 | ~14 months | 411 d | 406 d = 13.3 months | MATCH | MATCH |  |
| G71pimAYMm4 #3 | SPX all-time high (SPX) | 2026-10-06 | 7,850.75 | max high 7,844.52 | 7,844.52 (close 7,818.93) | DATA | DATA | vendor difference on a non-BTC series (DXY settle, SPX ATH … |
| G71pimAYMm4 #18 | MSTR 52w low / live (MSTR) | 11-17 | low 81.81; price 97.83 | low 81.81 (06-26); close 96.50 | low 81.81 (2026-06-26); close 96.50 | DATA | DATA | live intraday quote vs daily close |
| HcruM-mYz5E #4 | "Another 17% near RP ~$54k" (BTC) | 11-15 | ~$54k | 65,000 x 0.83 = 53,950; RP 53,680 | 65,000 x 0.83 = 53,950; RP 53,679.66 | MATCH | MATCH |  |
| HcruM-mYz5E #6 | Day-of-month pivots (21st highs, mid-month lows) (BTC) | Jul-Nov 2026 | 21st highs, mid-month lows | ±7d swing highs 07-21, 09-21, 10-02, 10-21; lows 08-14, 09-15, 10-15,… | Highs: 07-21 (66,884), 09-21 (87,409, now the unique September high), 10-02 (87… | MATCH | MATCH |  |
| Kx7sy1Evczk #7 | Quantile fan latest Q1 / Q50 / Q99 (BTC) | 2026-11-30 | $74.18K / $130.35K / $216.34K | 2026-12-01: 66.24K / 117.96K / 201.79K (-10.7 / -9.5 / -6.7%) | 11-28 and 12-01 rows interpolated to 11-30: 66.38K / 117.58K / 194.38K (-10.5 /… | MATH | MATH | quantile fan level (unresolved formula) |
| Kx7sy1Evczk #8 | Quantile fan tooltip 1/10/25/50/75/95/99th (BTC) | 2026-01-10 | 55.11 / 65.74 / 77.69 / 99.5 / 120.17 / 150.5 / 183.61 $K | refit with ITC taus: 49.92 / 60.46 / 69.31 / 91.06 / 117.46 / 129.67 … | Shared taus only, interpolated 01-08..01-11: Q1 49.99, Q50 90.87, Q95 129.52, Q… | MATH | MATH | quantile fan level (unresolved formula) |
| Kx7sy1Evczk #61 | "Did it beat the benchmark" 3-year (BTC vs SPY) | 2023-11-27 -> 2026-11-27 | SPY beat BTC by 3.4% | SPX price +60.37%, BTC +60.90% | SPX price +60.37%, BTC +60.64% (BTC ahead 0.27pp) | DATA | DATA | needs other non-free data (NQ futures, ITC F&G blend, SPY t… |
| L62dFZxfjEk #7 | Realized price (BTC) | 11-23/24 | ~53,000 | 53,152 / 53,099 | 53,152.28 / 53,099.11 | MATCH | MATCH |  |
| L62dFZxfjEk #29 | Fear & Greed risk (BTC) | 2026-11-23 | 0.441 | alternative.me 11 | alternative.me 11 (11-29: 11) | DATA | NO-FREE-DATA | needs other non-free data (NQ futures, ITC F&G blend, SPY t… |
| QcJlPjcOZjw #8 | ROI since Sep 2026 hike (BTC) | 11-12 live | 0.947 | 0.938 | 0.9369 at close (base 76,082.38); 0.9457 at Ben's live 71,949 | DATA | DATA | live intraday quote vs daily close |
| hj5ySVDYASI #17 | Realized price as target (BTC) | 11-14 | level | 53,730 | 53,730.2 | MATCH | MATCH |  |
| ixMSi_KX89s #6 | SpaceX IPO day "June 11" (SPCX) | 2026-06 | Thursday June 11 (speech); chart uses June 12 | first bar 06-12 | event table still 2026-06-12 (SpaceX), 2026-11-19 (Anthropic) | CONVENTION | CONVENTION | Ben rounded/verbal figure or labelling convention |
| ixMSi_KX89s #10 | Nasdaq futures on IPO day (NQ1!) | 11-19 pre-mkt | 27,743, +2.05% | NDX cash open +1.69%, high +2.33% | NDX cash open +1.689%, high +2.335% (prior close 27,116.26) | DATA | NO-FREE-DATA | needs other non-free data (NQ futures, ITC F&G blend, SPY t… |
| kSEUoL-VPI4 #9 | BTC/SPX 2024 change (BTC/SPX) | 2024-12-31 | ~+79% | +80.40 (inner join) / +79.47 (as-of) | +79.40 (base 2023-12-31) | CONVENTION | MATCH |  |
| kSEUoL-VPI4 #10 | BTC/SPX 2025 bar (BTC/SPX) | 2025-12-31 | C 12.79, -19.46% | 12.8038, -19.52% | 12.7846, -19.48% | MATCH | MATCH |  |
| kSEUoL-VPI4 #11 | BTC/SPX 2026 YTD (BTC/SPX) | 2026-12-01 intraday | 8.23, -35.65% | 8.0625 (-37.03%) | 8.049 (-37.04%); 11-30 8.113 (-36.55%); 11-29 8.177 (-36.0%) | DATA | MATCH |  |
| kSEUoL-VPI4 #12 | BTC/SPX red years 2014, 2018, 2022; 2025-26 first back-to-b… |  | as stated | 2014 -62.09; 2018 -71.21 / -72.53; 2022 -55.39; 2025 -19.52; 2026 -37… | 2014 -60.54; 2018 -71.75; 2022 -55.75; 2025 -19.48; 2026 -37.04 | MATCH | MATCH |  |
| mPDwkBYWJo8 #2 | Current realized price (BTC) | 2026-11-23..25 | 53.16K ("call it 53.2k") | 53,152 / 53,099 / 53,048 | 53,152 / 53,099 / 53,048 (11-23/24/25) | MATCH | MATCH |  |
| mPDwkBYWJo8 #11 | Price/realized price (MVRV) (BTC) | 2022-11-25 | 0.817 | 0.816 | 0.816 | MATCH | MATCH |  |
| mPDwkBYWJo8 #12 | "Prior lows occurred below realized price" (BTC) | cycle lows | MVRV <1 at every low | 0.387 / 0.564 / 0.691 / 0.878 / 0.754 | 0.387 (2011-10-19) / 0.564 (2015-01-14) / 0.691 (2018-12-15) / 0.878 (2020-03-1… | MATCH | MATCH |  |

## 3. Remaining known gaps

| Gap | Ben | Burrito now | Cause | Free fix? |
|---|---|---|---|---|
| TRX price risk (Kx7sy1Evczk #5) | 0.541 | 0.322 (−0.219, outside ±0.20; test is `todo`) | Altcoin risk inherits BTC's moving-average form with one fitted bend; TRX's `lo`/`hi` come from a shorter history than ITC's. ETH (−0.12) and BNB (−0.12) also miss ±0.05; 5 of 10 assets are within ±0.05 | Not with data: needs more ITC TRX/alt readings to fit per-asset constants |
| Single-stock price risk | none shown in the 20 videos | equities use the class parameters fitted on SPX | Uncalibrated: no ITC single-stock risk value to fit against | No (needs ITC readings, not data) |
| Terminal Price / mCTC (6EpZVnKKrOE #19c, HNuV6mayKmk #48, L62dFZxfjEk #25) | inputs 0.214 / 0.000 in the 7-input on-chain mean | absent; the 5-input composite matches the headline (0.189 vs 0.165, ±0.03) but history points miss by up to 0.094 | Terminal Price needs coin-days-destroyed; miner cap needs miner balances; both are paywalled with history | No |
| Social risk (7XTLBzDzOHA #27, L62dFZxfjEk #31) | 0.058–0.089 | no series (Wikipedia views only, plus a current Coinbase app-rank snapshot) | Google Trends, YouTube and X follower history have no free source | No |
| Cowen corridor risk (Kx7sy1Evczk #34) | 0.028 (11-30) | not computed | Ben keeps the band math for premium ("I will reserve the math behind it for the premium") | No (formula not public) |
| Balanced price (6EpZVnKKrOE #25, HNuV6mayKmk #44, ZNy4XdW59dc #6/#8) | ~37.1K–38.1K | not computed | Needs transferred price (coin-days-destroyed) | No |
| FedWatch probabilities (ZNy4XdW59dc #14, HNuV6mayKmk #21, j-JVi02_C88 #17) | 11% no-hike; 1 hike + 2 more; 14% 50bp | not computed | Needs per-meeting fed funds futures prices; Yahoo carries only the continuous `ZQ=F` | No |
| Quantile fan level, 7–11% (Kx7sy1Evczk #7, #8) | Q1/Q50/Q99 74.18K / 130.35K / 216.34K (11-30) | 66.38K / 117.58K / 194.38K (−10.5 / −9.8 / −10.2%); Q95 −14% on 01-10 | Unresolved: ITC's time origin or early-2010 prices. The Q99 gap grew from −6.7% to −10.2% with the CM closes; the model is unchanged | Unknown |
| ETH first-hike day 99 (Kx7sy1Evczk #28, #30) | 11.44×; average 5.92 | 12.88×; average 6.65 | Rounding is fixed, but CM's 2015-12-16 ETH close is 0.867 against the ~0.976 ITC implies (a one-day dip in CM). Before the fix the whole-dollar rounding happened to sit closer (11.0×) | Possibly: a second 2015 ETH daily source (exchange trade history); not tried |
| Pre-2017 BTC wicks (Ta3ZE0k3XgA #8, #9, #12, #13, #37; 7XTLBzDzOHA #4; hj5ySVDYASI #2, #19, #21; HcruM-mYz5E #7) | 2011 94%, 2013–15 87%, 2015 low −30% under the 200W | 92.7%, 84.8%, −13.4% | Close-only before 2014-09; Yahoo (aggregate) wicks after, without Bitstamp's 2015-08-18 flash crash to 162 | Yes: Bitstamp daily OHLC from 2011-09 |
| 2022 USD-quoted low (HcruM-mYz5E #9) | −36.47% from the wick high | −33.33% | Binance BTC/USDT low 26,677 vs TV's USD index 25,385 during the Luna depeg | Yes: Bitstamp/Coinbase BTC/USD candles |
| CM vs exchange/CMC close on fast days (j-JVi02_C88 #9, #10; Ta3ZE0k3XgA #36; Kx7sy1Evczk #11, #48, #58, #59; mPDwkBYWJo8 #5) | e.g. Dec 2015 trough ≈0.79; 20W cross count 32 | 0.810; 31 | ITC's studies match CM, its headers match CMC, and its TradingView charts match exchanges; up to 1.6% apart on crash days | No single free series fits all (CMC swap tested and rejected) |
| Stablecoin total (6EpZVnKKrOE #14, HNuV6mayKmk #4/#5, L62dFZxfjEk #5, j-JVi02_C88 #34) | STABLE.C 291–297B | DefiLlama 284–290B (−2.2 to −2.4%) | Different stablecoin universe | Unknown (USD-peg-only DefiLlama total not tried) |
| Gold risk 1.0 ladder (81PqhlATQSo #33) | $5,081.97 | $5,325.56 (+4.8%) | ITC compresses the top of the ladder; Burrito's gold bounds are linear. Separately, spot moved the whole ladder ~0.5% down (risk 0 at $3,039 vs $3,055.51) because the bounds were fitted on futures | Yes: refit `GOLD_RISK_BOUNDS` on spot (shifting both by +0.01 gives risk 0.403 vs Ben 0.404 and risk 0 at −0.10%, but risk 1.0 at +5.9%), so left as is |
| BTC dominance / alt ratios (ixMSi_KX89s #36, #37; HNuV6mayKmk #51; MNuNpDbFXjI #9) | BTC.D 59.36; (TOTAL3−USDT)/BTC 0.37–0.38 | 58.59; 0.397 | Ben reads live at 13:37 UTC (BTC +1.3% over the close); TradingView's TOTAL constituents differ from the top-150 | No |
| Dec 2018 shutdown tag (6EpZVnKKrOE #34) | "Partial" | tagged `full` in `scripts/lib/eventDates.ts` | Labelling | Yes, one line (not changed here: it moves the "government-wide" filter) |
| SPY "beat the benchmark" (Kx7sy1Evczk #61) | SPY beat BTC by 3.4% over 3y | price-only SPX: BTC ahead 0.27 pp | Needs total return (dividends ≈ +4% over 3y) | Yes: Yahoo SPY adjusted close |

## 4. Regressions against Ben (pre-fix → now)

Eight re-scored rows now sit further from Ben's value than before the fixes. None traces to a formula bug; each is a source change that improved other rows.

| Row | Ben | Before | After | Cause |
|---|---|---|---|---|
| 7XTLBzDzOHA #6 silver 2022 low | "17" (spoken) | 17.32 | 17.57 (+3.4% vs ±3%) | SLV-derived spot replaced futures |
| 81PqhlATQSo #14 gold 2026 YTD peak | ≈1.23 (chart read) | 1.228 | 1.252 | GLD-derived 01-29 close 5,398.7 on a 7%-range day; the base now matches ITC (4,313.13 vs ≈4,313.5) |
| 7XTLBzDzOHA #22 on-chain risk 2025-09-26 | 0.462 | 0.463 | 0.4823 (±0.02) | Composite recalibration traded this date for a better fit across 2022–26 |
| MNuNpDbFXjI #9 BTC dominance ex-stables 2021-06-30 | 48.82% | 48.51 | 49.36 (±0.5) | Top-150 circulating universe; the 2026-11-27 point improved from +2.31 to +0.19 pt |
| Kx7sy1Evczk #48 20W cross-below count | 32 | 32 | 31 | CM closes removed two spurious 2016 crosses that had hidden a missing 2025-09-28 cross (close +0.46% over the SMA) |
| Ta3ZE0k3XgA #36 TV weekly candles | 2021-03-15 −2.74% | −2.74% | −4.10% | Wicks now ≤0.25% (except 2026-07-20 L −1.04%, as before); the weekly change uses CM's 2021-03-14 close 59,905 vs ~58,968 on exchanges |
| j-JVi02_C88 #9 Dec 2015 hike trough | ≈0.79 at d≈30 | 0.784 at d31 | 0.810 at d30 | Day now right; CM 2016-01-15 close |
| j-JVi02_C88 #10 Mar 2022 path | ≈0.73 d54, ≈0.71 d56 | −26.85 / −29.21% | −25.90 / −29.94% (±0.5 pp) | CM 2022-05-09/11 closes vs Binance |

Rows still inside tolerance whose error grew by more than half of it are noted in the per-video files (Anthropic IPO day −5, BTC weekly Nov 2021 change, 20W readings on 11-12, 2019 YTD on Feb 14, 2011 drawdown); all are BTC close-source effects of the same kind.


## 5. Test reconciliation and the code fix

The nine math-batch failures after the data merge, judged against Ben's value rather than the old pinned Burrito value. "Before" is the pinned (Binance/blockchain.info/futures) value, "after" is this branch.

| Check | Ben | Before | After | Closer to Ben? | Resolution |
|---|---|---|---|---|---|
| BTC 2026 YTD base (1 Jan close) | 88,728 implied by live 0.655 at 58,117.17; tooltips 0.868 (05-24), 0.768 (11-13) | 88,839 (+0.13%); 0.8675, 0.7690 | 88,684 (−0.05%); 0.8677, 0.7679 | Yes | Test now asserts Ben's two tooltips ±0.001 (display ±0.0005 + 0.05% base gap) |
| Peak average (2013/2017/2021), day 420 / 1061 | 0.22 (0.19–0.24) / 0.80 (0.67–0.93) | 0.2167 / 0.7987 | 0.2147 / 0.7937 (lo 0.6646, hi 0.9228) | No, by 0.002 / 0.005 | Cause is one close: 2017-12-17 is 19,250.47 on Coin Metrics, 19,140.80 on CoinMarketCap (Yahoo BTC-USD), 18,860.02 on Binance. Tolerance = 0.005 display + the measured CM→CMC shift per statistic (0.006–0.008) |
| BTC 50W / 20W, week of 11-02 | ≈75.5k / ≈73.6k (chart read) | 75,535 / 73,626 | 75,488 / 73,559 | Same (both inside read precision) | The old test pinned Burrito's own number; now Ben's read ±0.15% (0.1k read + the 0.06% CM-vs-Binance shift) |
| Gold 200W vs ITC risk-0 $3,055.51 | 3,055.51 (ladder stamped 2026-11-23) | 3,063.21 on 11-23 (+0.25%) | 3,048.65 on 11-23 (−0.22%) | Yes, slightly | Test compared 11-20 (−0.50% now); moved to ITC's stamp date, tolerance unchanged ±0.25% |
| Days since a 50% decline, 2024-01-05 | 422 | 410 | 422 | Yes (exact) | Assert 422 |
| BTC 1y running ROI, 2026-11-30 | 0.643 at 58,117.17 (base ≈ 90,384) | base 90,360 → 0.6432 | base 90,607.70 → 0.6414 | No, by 0.0016 | ITC's base matches CoinMarketCap's 90,394.31 to 0.01%; CM is 0.24% higher. Assert 0.643 ±0.0025 (display + measured base gap); the old 0.661 was Burrito's own close-based value |
| Gold 2008 correction (intraday) | −33.93% | −32.9% (futures; ta.json −31.1 on the pinned 10-24) | −34.1% (GLD-derived; low now 10-22) | Yes | Test takes the deepest 2008 reading ±1, as the data batch's raw check does |
| BTC intraday cycle drawdowns | 2017–18 84%, 2021–22 77% | 84.06 / 77.57 (unscaled Binance) | 84.44 / 77.62 | 2017–18 worse by 0.4 but inside Ben's whole-percent; old test pinned 84.1 / 69,000 | Re-anchored to 84 ±0.5 and 77 ±0.8 (the tolerances already used for ta.json) |

**Wick fix (code change).** The data batch rescaled every Binance/Yahoo candle by that day's reference ÷ candle close. On fast days the 00:00 UTC fixing and one venue's close differ by 1–12% (2017-12-23: Binance 13,300, CM 14,911), so real wicks moved: the 2017 high became 20,209, the week of 2021-03-15 read +1.0% / −0.6% against TradingView. `composeReferenceSeries` now scales open/high/low by the 7-day centred median of that ratio (USDT premium/discount is slow, so it is still removed). Against Ben's TradingView weekly H/L (Ta3ZE0k3XgA #36, j-JVi02_C88 #3, 7XTLBzDzOHA #2), mean |error| was 0.34% with the daily ratio, 0.16% unscaled, 0.18% with the 7-day median; the 52-week low is now 57,741.65 vs TV 57,736.97. Two 2015 Yahoo-era rows (hj5ySVDYASI #19, #21) move from MATCH back to their original DATA; both need the Bitstamp wick either way.

**Tested and rejected: CoinMarketCap closes.** ITC's live headers (2026 YTD base, 1y base) and the 2017-12-17 peak agree with Yahoo BTC-USD (CMC) to ≤0.01%. Swapping all BTC closes from 2014-09 to Yahoo broke Ben-anchored checks that pass on CM: Thanksgiving 2018 day 23 (−51.76 vs −52.60), the Sept-2022 hike low on day 49, the Nov 2018 TradingView closes (5,648 vs 5,577 on 11-15), the BTC price-risk ladder at risk 0 / 0.5 / 1 (17,655 vs ITC 17,050; 58,441 vs 56,098; 172,328 vs 164,844) and BTC/SPX 2024 vs TradingView (79.27% vs 79.47%). ITC appears to use CM-like data for its studies and a live aggregate for headers. CM stays; the per-test tolerances above carry the measured gap.

`npm test`: 481 pass, 0 fail, 1 todo (TRX).
