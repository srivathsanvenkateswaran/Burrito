# Bitcoin: The Capitulation Spiral (hj5ySVDYASI, 2026-11-14)

Burrito tree: `burrito-itc` (data as of 2026-12-02). Scripts: `scratchpad/validation/scripts/w5_*.py`.
`F/` = `research-local/video/frames/`.
Recorded Saturday 2026-11-14 ~18:54–19:01 UTC+1, with BTC live ~65,800. Equity and gold values are Friday 11-13 closes.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:33 | Price below the 200W SMA | BTC | 11-14 | ~65.8k, below the 200W | close 64,150 vs 200W 67,913 (−5.5%) | – | MATCH | `F/hj5ySVDYASI_42.png` |
| 2 | 01:04 | 2015 and 2020 bottomed ~30% below the 200W | BTC | lows | ~30% | 2020: −31.0% (wick); 2015: −8.7% (close-only) | – / −21pp | MATCH (2020) / DATA (2015) | See 7XTLBzDzOHA rows 3–4 and D2 |
| 3 | 02:24, 12:41 | ROI since the Sep 2026 first hike ("0.865 (1 Year)") | BTC | 11-14 live | 0.865 | 0.842 (day 59, close 64,150) | −0.023 | DATA | Live price 65,800 / base 76,207 = 0.863. `F/hj5y_hike_strip.png` |
| 4 | 12:41 | Sep 2026 path at day 59 (tooltip "0.86 (2026-11-14)") | BTC | day 59 | 0.86 | 0.842 | −0.02 | DATA | Same as row 3 |
| 5 | 12:41 | Average (Dec 2015, Mar 2022) at day 59 | BTC | path | 0.79 | 0.778 | −0.012 | DATA | Fixed by D1: 0.794. `F/hj5y_hike_strip.png` |
| 6 | 12:41 | Average at day 65 | BTC | path | 0.82 | 0.808 | −0.012 | DATA | Fixed by D1: 0.816 |
| 7 | 12:51 | Average-path final low: day and value | BTC | path | day 94, 0.68 | day 94, 0.670 | 0 d / −0.010 | MATCH (day) / DATA (value) | Fixed by D1: 0.680 exactly. Dec 2015 leg at d94: Burrito 0.879, D1-fixed 0.898, CM 0.901 (ITC chart ~0.90). `F/hj5y_hike_strip.png` |
| 8 | 12:51 | "Today is day 59; low on day 94; ~35 days away" | BTC | 11-14 | day 59 | day 59 (2026-09-16 → 11-14) | 0 | MATCH (±1 d) | |
| 9 | 04:08 | Mar 2022: 8–9 red weekly candles, then stabilise, then final drop | BTC | 2022 | 8–9 red | 9 red, 1 green, 2 red | – | MATCH | w5_hist.py |
| 10 | 11:18 | BTC vs S&P 500, YTD | BTC/SPX | 11-14 (SPX 11-13) | −31.98% (TV yearly candle) | −32.04% with live BTC 65,800; −33.74% on the 11-14 close | 0.06pp | MATCH (±0.5pp) | Base = 2025-12-31 closes (TV yearly open). `F/hj5y_ratio_headers.png` |
| 11 | 11:18 | BTC vs gold, YTD | BTC/XAU | 11-14 | −16.46% (−16.42%) | −16.14% (live BTC); −18.24% (11-14 close) | 0.3pp | MATCH (±0.5pp) | Burrito XAU vs TV GOLD spot. `F/hj5y_ratio_headers.png` |
| 12 | 11:18 | BTC vs energy, YTD | BTC/XLE | 11-14 | −48.25% (ratio 1,013) | no XLE; BTC/WTI −54.4% | – | NO-EQUIV | Burrito has WTI only (`oil` chart). `F/hj5y_ratio_headers.png` |
| 13 | 11:49 | On-chain risk "below 0.2" (dashboard 14 Nov = 11-13 data) | BTC | 11-13 | 0.195 | 0.297 (11-13); 0.284 (11-14) | +0.10 | MATH | See 7XTLBzDzOHA M2. `F/hj5y_954_c.png` |
| 14 | 15:54 | Dashboard sub-risks: Puell / MVRV / MVRV-Z / Tx fees | BTC | 14 Nov | 0.446 / 0.309 / 0.194 / 0.000 | 0.195 / 0.236 / 0.280 / 0.392 (expanding percentiles, 11-13) | – | MATH | M2 (and M1 for MVRV-Z). `F/hj5y_954_c.png` |
| 15 | 15:54 | Bitcoin (price) risk | BTC | 14 Nov | 0.414 | 0.038 (11-13), 0.01 (11-14) | −0.38 | MATH | Price-risk model under review. `F/hj5y_954_c.png` |
| 16 | 15:54 | Summary 0.176, Price metrics 0.245, Social 0.089, Total Market Cap Risk 0.378 | Crypto | 14 Nov | as listed | – | – | NO-EQUIV | `F/hj5y_954_c.png` |
| 17 | 11:49 | Realized price as target | BTC | 11-14 | (level, no number) | 53,730 | – | MATCH | Price 64,150 is above RP |
| 18 | 13:22 | 2014: 5 red weeks, 1 green, then final capitulation | BTC | Dec 2014–Jan 2015 | 5R, 1G, drop | weeks 12-01…12-29 red ×5; 01-05 green; 01-12 −25.9% | – | MATCH | w5_hist.py |
| 19 | 13:22 | 2014 bounce "$255 → $303, almost 20%" | BTC | Jan 2015 | +18.8% | 263.17 (01-05) → 297.99 (01-08) = +13.2% | −5.6pp | DATA | Close-only blockchain.info history (no Bitstamp wicks). D2 |
| 20 | 13:24 | TV weekly candle, week of 22 Dec 2014 | BTC | 2014-12-22 | L 310.00, C 316.94 (−1.20%) | L 316.1 (close-only), C 316.1, open→close −1.2% | close −0.3% | MATCH (close) / DATA (low) | `F/hj5ySVDYASI_836.png` |
| 21 | 13:30 | TV weekly candle, week of 12 Jan 2015 | BTC | 2015-01-12 | L 166.45, C 211.03 (−21.04%) | L 172, C 199.8 (−27.6%) | −5.3% close | DATA | Burrito's Sunday (01-18) value is the 01-17 close (D1). Its 01-19 row is 211.98 ≈ TV's 211.03. `F/hj5y_wk_headers.png` |
| 22 | 13:52 | 2018: capitulation, one-week bounce, final drop | BTC | Nov–Dec 2018 | 1 bounce week | 11-19 −27.8%, 11-26 +1.8% (green), 12-03 −14.8%, 12-10 −9.0% | – | MATCH | |
| 23 | 14:23 | "Only a 12% drop" (this week) | BTC | week of 11-09, live | −12% | 74,851 → live 65,800 = −12.1%; on the 11-14 close −14.3%; final week −12.69% | – | MATCH (live) | |
| 24 | 15:53 | 200-day SMA gave no support | BTC | 11-14 | cut through | 200D 73,031 vs 64,150 | – | MATCH | |
| 25 | 17:28 | Nasdaq drawdown so far in Q4 | NDX | through 11-13 | ~15% | min close −14.71% (11-05); intraday low vs ATH high −15.16% | 0.3pp | MATCH (±1pp) | Burrito `price-drawdown-ath` is close-based |
| 26 | 17:28 | S&P drawdown so far | SPX | through 11-13 | ~6–6.5% | min close −5.95% (11-05); intraday −6.30% | – | MATCH (±0.5pp) | |
| 27 | 17:45 | SPX weekly close (+2.51%) | SPX | 11-13 | 7,561.67 | 7,561.67 | 0 | MATCH | `F/hj5ySVDYASI_1068.png` |
| 28 | 17:45 | SPX 52-week low (TV) | SPX | 11-13 | 6,316.91 | 6,316.91 (2026-03-30 low) | 0 | MATCH | `F/hj5ySVDYASI_1068.png` |
| 29 | 14:44 | Whale Activity Score (4 groups, 25 inputs) | BTC | 11-14 | spikes at 2014/2018/2022 lows; none in 2026 | – | – | NO-EQUIV | Burrito has exchange flows/balances only |
| 30 | 15:53 | Social interest "no one cares" (social risk 0.089) | Crypto | 14 Nov | 0.089 | – | – | NO-EQUIV | Wikipedia views only |

## Math issues
- **M1 (MVRV-Z denominator)** and **M2 (on-chain risk normalisation)**: see 7XTLBzDzOHA.md. This video confirms M2 a day later: ITC 0.195 vs Burrito 0.297 on the same 11-13 data.
- **M3 price risk**: ITC 0.414 vs Burrito 0.038, recorded for the price-risk review.

## Data issues
### D1. Pre-2017-08 BTC closes labelled one day late. This explains the ITC first-hike average exactly.
**Evidence.** Burrito vs Coin Metrics `PriceUSD` (`data/raw/onchain/btc.json`), median absolute error:

| Period | Burrito date − 1 | Burrito date + 0 | Burrito date + 1 |
|---|---|---|---|
| 2014-01 → 2017-08 | 2.07% | 1.39% | **0.24%** |
| 2017-08 → 2026 (Binance) | 1.47% | **0.13%** | 1.49% |

**Reproduction.** For the Dec 2015 event only, read Burrito's close at (date + 1) for both base and day N. The first-hike average then becomes:

| Day | ITC | Burrito today | D1-corrected |
|---|---|---|---|
| 59 | 0.79 | 0.778 | 0.794 |
| 65 | 0.82 | 0.808 | 0.816 |
| 94 | 0.68 | 0.670 | 0.680 |

Pure Coin Metrics prices give 0.795 / 0.818 / 0.682. The Mar 2022 leg (Binance) already matched: d94 0.461 vs ITC ~0.46.

**Fix.** Re-date the blockchain.info segment by −1 day, or splice Coin Metrics `PriceUSD` before Binance's 2017-08 listing. Then re-check the `cycleBottoms`/`peaks` anchors (2013-12-04, 2015-01-14).

### D2. Close-only pre-2017 history
This explains row 19 and the 2015 rows: weekly ranges, wick lows and "% below 200W at the low" are understated against TradingView's Bitstamp-based BTCUSD.

### D3. Live vs close
Rows 3, 4 and 23. ITC's in-progress point is the live price.
