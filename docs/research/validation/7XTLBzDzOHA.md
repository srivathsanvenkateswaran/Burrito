# Bitcoin Drops Below $70k (7XTLBzDzOHA, 2026-11-13)

Burrito tree: `burrito-itc` (data as of 2026-12-02). Scripts: `scratchpad/validation/scripts/w5_*.py`.
`F/` = `research-local/video/frames/`.
Recorded 2026-11-13 ~16:44 UTC+1. ITC "Latest" values on this date are the **11-12** daily values (MVRV-Z 0.565 = Coin Metrics 11-12 exactly; the dashboard slider labels the same data "13 Nov 2026"). Burrito is therefore compared at 11-12 for on-chain rows.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:01–01:34, 08:17 | 200W SMA ("testing the 200-week") | BTC | 11-13 live | ~67,600 (read off white line) | 67,882 (1,400-day SMA); 67,999 from 200 weekly closes | +0.4% | MATCH (±1%) | `F/7XTLBzDzOHA_498.png` |
| 2 | 08:17 | Weekly candle O/H/L/C (TV, −8.87%) | BTC | week of 11-09, live | 74,719.90 / 75,505.62 / 67,652.19 / 68,089.82 | 74,851 / 75,599 / 67,568 (through 11-13) / 68,314 (11-13 close) | ≤0.2% | DATA | Exchange + live. `F/7XTLBzDzOHA_498.png` |
| 3 | 07:09 | Depth below 200W SMA at the 2020 fake-out low | BTC | 2020-03-13 | ~30% below | low 3,782 vs 200W 5,481 = −31.0% | 1pp | MATCH (±3pp) | w5_hist.py |
| 4 | 07:09 | Depth below 200W SMA at the 2015 fake-out low | BTC | Aug 2015 | ~30% below | min close 210.96 (08-25) vs 200W 231 = −8.7% | −21pp | DATA | Ben's figure is Bitstamp's 2015-08-18 flash-crash wick (TV weekly low 162.00, see HcruM-mYz5E frame 660: 162/230 = −29.6%). Burrito's pre-2017 BTC is close-only. See D2 |
| 5 | 07:39 | "30% drop from here puts you in the 40s" | BTC | 11-13 | 40s | 68,314 × 0.7 = 47,820 | – | MATCH | arithmetic |
| 6 | 08:13 | Silver bull run $17 → $120/oz | Silver | 2022→2026 | 17 → 120 | 17.32 (2022-09-01 low) → 121.30 (2026-01-29 high) | <2% | MATCH (±3%) | |
| 7 | 08:13 | BTC bull run 15k → 126k | BTC | 2022→2025 | 15k → 126k | 15,476 (2022-11-21 low) → 126,199.63 (2025-10-06 high) | <1% | MATCH | |
| 8 | 08:24 | Silver "in the 40s" (TV overlay 49.0762) | Silver | 11-13 | 49.0762 | 49.031 close | −0.1% | MATCH (±1%) | `F/7XTLBzDzOHA_498.png` |
| 9 | 09:41 | ROI since Sep 2026 hike (Sep-midterm chart) | BTC | 11-13 | 0.896 | 0.896 (day 58) | 0 | MATCH (±0.01) | `F/7XTL_hikes.png` |
| 10 | 09:41 | Average (Sep 2018, Sep 2022) at day 63 | BTC | path | 0.77 (tooltip) | 0.779 | +0.009 | MATCH (±0.02) | `F/7XTL_hikes.png` |
| 11 | 09:41 | Average path peak / day 365 | BTC | path | ~1.8 at ~d273 / ~1.35 | 1.825 at d273 / 1.343 | <0.03 | MATCH (±0.05) | `F/7XTL_hikes.png` |
| 12 | 10:15 | March 2022: red weekly candles in a row, then 1 green, then 2 red | BTC | 2022 | "8 or 9" red, 1 green, 2 red | 9 red (03-28…05-23), 1 green (05-30), 2 red (06-06, 06-13) | 0 | MATCH | Mon–Sun weeks; w5_hist.py |
| 13 | 04:36 | First weekly close below $83k (fake-out signal) | BTC | Oct 2026 | below 83k on weekly closes | week of 10-12 closed 82,116 (prior 83,773) | – | MATCH | |
| 14 | 12:53 | YTD ROI 2026 (tooltip Nov 13) | BTC | 11-13 | 0.768 | 0.769 (base = 2026-01-01 close 88,839) | +0.001 | MATCH (±0.01) | `F/7XTLBzDzOHA_775.png` |
| 15 | 12:53 | Midterm average (2014, 2018, 2022) | BTC | Nov 13 | 0.454 | 0.466 | +0.012 | DATA | The 2014 leg comes from the date-shifted blockchain.info series (0.574 vs CM 0.561). On Coin Metrics prices the average is 0.457. See D1 |
| 16 | 12:53 | ±1σ band (3 years) | BTC | Nov 13 | 0.367–0.542 | 0.371–0.562 (population σ) | +0.02 upper | DATA | Same cause; CM prices give 0.367–0.546. Both use population σ |
| 17 | 13:18, 20:57 | 2018 final low in mid-December at the FOMC | BTC | 2018 | mid-Dec | 2018-12-15 lowest close 3,211.72 (FOMC 2018-12-19) | – | MATCH | |
| 18 | 15:28 | Terminal price / balanced price | BTC | 11-13 | 334.33K / 37.98K | – | – | NO-EQUIV | Needs CDD/transferred price. `F/7XTLBzDzOHA_918.png` |
| 19 | 17:03 | **MVRV Z-score, latest** | BTC | 11-12 | **0.565** | **1.099** (11-12), 0.903 (11-13) | +0.53 | **MATH** | Burrito divides by σ(MC−RC). ITC (on-page text) divides by σ(MC). Reproduced exactly: (MC−RC)/σ(MC, expanding from 2010-07-18) = **0.565** on 11-12. See M1. `F/7XTLBzDzOHA_1025.png` |
| 20 | 17:03 | MVRV-Z tooltip 24 May 2026: MC / RC / Z | BTC | 2026-05-24 | 1.543T / 1.086T / 0.757 | 1.542T / 1.085T / 1.422 (σ(MC) variant: 0.755) | caps <0.1%; Z +0.67 | MATH (Z); MATCH (caps) | Coin Metrics caps equal ITC's CryptoQuant caps; only the denominator differs. `F/7XTLBzDzOHA_1025.png` |
| 21 | 17:25 | **On-chain risk composite, latest** | BTC | 11-12 | **0.217** | **0.331** (11-12), 0.297 (11-13) | +0.11 | **MATH** | Different normalisation and inputs. See M2. `F/7XTLBzDzOHA_1050.png`, `F/7XTL_1342_c.png` |
| 22 | 17:25 | On-chain risk tooltip, 26 Sep 2025 | BTC | 2025-09-26 | 0.462 (price 109.71K) | 0.463 (price 109,669) | +0.001 | MATCH (±0.02) | Matches at this date only; the curves cross here (ITC 2024 peaks ~0.6 vs Burrito 0.80). `F/7XTLBzDzOHA_1050.png` |
| 23 | 17:24 | On-chain risk bottomed below 0.1 near the end of past midterm years | BTC | 2014/18/22 lows | <0.1 | 2015-01-14 0.025; 2018-12-15 0.022; 2022-11-21 0.092 | – | MATCH | |
| 24 | 22:23 | Dashboard on-chain sub-risks: Puell / MVRV / MVRV-Z / Tx fees / Terminal / MCTC | BTC | "13 Nov" (11-12 data) | 0.470 / 0.338 / 0.215 / 0.000 / 0.272 / 0.142 | Puell 0.258 / MVRV 0.280 / MVRV-Z 0.326 / fees 0.391 / – / MCTC÷365d 0.401 (expanding percentiles) | up to ±0.39 | MATH | Per-input normalisation differs (M2). `F/7XTL_1342_c.png` |
| 25 | 22:23 | Bitcoin (price) risk | BTC | "13 Nov" | 0.434 | 0.064 (11-12), 0.038 (11-13) | −0.37 | MATH | Price-risk model under separate review. Recorded for that test set. `F/7XTL_1342_left.png` |
| 26 | 22:23 | Fear & Greed (as risk) | Crypto | 13 Nov | 0.532 | alternative.me 28 (11-12) / 20 (11-13) | – | NO-EQUIV | ITC's F&G is a different index. `F/7XTL_1342_left.png` |
| 27 | 22:29 | Social risk | Crypto | 13 Nov | 0.071 ("0.07, all-time low"; ~0.45 in 2022) | – | – | NO-EQUIV | ITC inputs: Google Trends, Coinbase app rank, YouTube subs/views, X followers (Wikipedia weight 0). Burrito has Wikipedia views only. `F/7XTLBzDzOHA_1344.png` |
| 28 | 22:23 | Summary 0.184, Price metrics 0.264, Total Market Cap Risk 0.403, Cowen Corridor 0.189, Running ROI risk 0.419 | Crypto | 13 Nov | as listed | – | – | NO-EQUIV | No Burrito composite/dashboard equivalents. `F/7XTL_1342_left.png` |
| 29 | 18:51 | ROI from last cycle peak (current) | BTC | 11-13 | 0.550 | 0.548 (day 403, 11-13 close) | −0.002 | MATCH (±0.01) | `F/7XTLBzDzOHA_1140.png` |
| 30 | 18:56 | Days since cycle peak | BTC | 11-13 | day 403 | 403 (2025-10-06 → 2026-11-13) | 0 | MATCH (±1 d) | |
| 31 | 18:56 | 2013–15 bear length / ROI at its low | BTC | Peak 2 → Bottom 3 | day 406, 0.16 (2015-01-14) | day 411, 0.152 (2015-01-15) | +5 d | DATA | ITC's peak is 2013-12-04 (= 2015-01-14 − 406 d). Burrito anchors 2013-11-30 (`scripts/lib/assets.ts`), and its pre-2017 closes run one day late (its 1,136.9 high sits on 12-05 and its 172 low on 01-15). Coin Metrics-aligned dates give 2013-12-04 → 2015-01-14 = 406 d. See D1. `F/7XTLBzDzOHA_1140.png` |
| 32 | 17:54 | 2013 top "bled about 14 months" | BTC | 2013–15 | ~14 months | 411 d ≈ 13.5 months | – | MATCH | |

## Math issues

### M1. MVRV Z-score uses the wrong denominator (rows 19, 20)
- **Ours** (`scripts/compute-onchain.ts` ~L64–72): `mvrvZ = (MC − RC) / σ_expanding(MC − RC)`, where `sumDiff`/`sumDiffSq` accumulate the difference.
- **ITC** (on-page description, frame 1025): "(Market Cap − Realized Cap) / (Standard Deviation (Market cap))".
- **Test** (`w5_mvrvz.py`): population σ of CapMrktCurUSD, expanding from the first Coin Metrics row (2010-07-18):
  - 2026-11-12: 0.565 (ITC "Latest: 0.565"; Burrito 1.099)
  - 2026-05-24: 0.755 (ITC tooltip 0.757; Burrito 1.422)
  - Starting the window in 2011 or 2012 gives 0.561 / 0.553, so the all-history window is the right one.
- **Fix**: accumulate `sum`/`sumSq` of `mcap`, not of `diff`. The value then feeds the on-chain-risk input `mvrvZ`, which needs recomputing as well.

### M2. On-chain risk composite: normalisation and input set differ (rows 21, 24)
- **Ours** (`scripts/lib/onchainRisk.ts`): each input is an expanding-window percentile rank, and the composite averages MVRV, MVRV-Z, Puell, MCTC÷365d-mean and fees÷730d-mean.
- **ITC** (frame 1050 sliders): Puell, MVRV, MVRV-Z, Transaction Fees, Terminal Price, MCTC and mCTC at weight 1; RHODL and Supply P/L at weight 0. Each input has its own 0–1 "risk".
- **Comparison**: ITC's sub-scores on 11-12 (0.470 / 0.338 / 0.215 / 0.000 / 0.272 / 0.142) average to 0.217 once mCTC is about 0.08. Burrito gives 0.331. The two series agree on 2025-09-26 (0.462 vs 0.463) but disagree in shape:
  - 2024 peaks: ITC ~0.6, Burrito 0.80
  - Current trough: ITC 0.217, Burrito 0.331
- **Reproduction attempt** (`w5_ocrisk.py`): full-history min-max (linear and log) of MVRV, MVRV-Z(σ MC), Puell and MCTC gives 0.117 (linear) and 0.347 (log) on 11-12. Neither matches. ITC appears to use per-metric risk scales with diminishing tops (the 2017 → 2021 → 2024 peaks decline). Not reproduced.
- **Next step**: read the ITC per-metric risk charts (Puell risk, MVRV risk and the others) at two or three dates to infer each scale. Fix M1 first, because MVRV-Z is an input.

### M3. Price risk (row 25), recorded for the separate price-risk review
ITC Bitcoin Risk 0.434 ("13 Nov") vs Burrito `risk` 0.064 (11-12) / 0.038 (11-13).

## Data issues
- **D1 Pre-2017 BTC dates shifted +1 day** (rows 15, 16, 31): `data/raw/btc/daily.json` before 2017-08 comes from blockchain.info. Each value sits one day later than the Coin Metrics/CoinGecko close it equals. Examples: Burrito 2013-12-05 1,136.9 vs CM 2013-12-04 1,135; Burrito 2015-01-15 172 vs CM 2015-01-14 176. Median error 0.24% when shifted vs 1.39% unshifted. Fix: shift that segment −1 day, or replace it with Coin Metrics `PriceUSD`, which is already in `data/raw/onchain/btc.json`. Also move the 2013 peak anchor to 2013-12-04.
- **D2 Close-only pre-2017 history** (row 4): no intraday wicks, so Bitstamp's 2015 flash-crash lows (and every "% below 200W at the wick" reading) are invisible.
- **D3 Live vs close** (row 2).
