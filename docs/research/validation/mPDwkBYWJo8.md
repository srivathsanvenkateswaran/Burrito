# Bitcoin and the Realized Price (mPDwkBYWJo8, 2026-11-25)

ITC chart "Bitcoin Terminal Price": BTC price, terminal price, realized price and balanced price, with a Price/Metric mode. The current header reads Terminal 335.49K and Balanced 37.18K; in Price/Metric mode, terminal 0.178 and balanced 1.61. TradingView is used for BTC and silver.

Frames are under `research-local/video/frames/`. Burrito values: `burrito-itc/data/metrics/onchain-btc.json` (`realizedPrice` = rcap / SplyCur, with rcap = Coin Metrics mcap / CapMVRVCur; `mvrv`), `data/raw/btc/daily.json` and `data/raw/silver/daily.json`.

Tolerances: realized price ±0.5%, price ±1%, MVRV ±0.01.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:33, 08:13 (`mPD_455.png`) | Live price | BTC | 2026-11-25 | "around $58,000"; TV weekly C 58,264.99 (−4.71% on the week) | 11-25 L 57,300.38, C 60,458.01; week of 11-23 O 61,271.09 (TV implied 61,144.9) | inside range; week open +0.2% | MATCH | As-of: live vs close |
| 2 | 01:35, 09:14 | Current realized price | BTC | 2026-11-24/25 | "53.16 thousand", "call it 53.2k" | 11-23 53,152; 11-24 53,099; 11-25 53,048 | 0.0–0.2% | MATCH | |
| 3 | (`mPD_300.png`) | Tooltip 23 Nov '26 | BTC | 2026-11-23 | price 61.26K; realized 53.21K; terminal 335.37K | price 61,270.93; realized 53,152 (11-22: 53,205.8) | price 0.0%; RP −0.11% | MATCH (terminal NO-EQUIV) | ITC's RP sits about one day behind Burrito in Nov 2026 (see row 4) |
| 4 | (`mPD_190.png`) | Tooltip 21 Nov '26 | BTC | 2026-11-21 | price 60.19K; realized 53.27K | price 60,215.77; realized 53,209 (11-20: 53,262) | 0.0% / −0.11% | MATCH | |
| 5 | 02:05 (`mPD_160.png`) | Tooltip 19 Nov '18 | BTC | 2018-11-19 | price 4.74K; realized 4.87K | realized 4,877.2; price 4,910.03 (Binance 11-19 close; CM 4,792) | RP +0.1%; price +3.6% | RP MATCH; price DATA | Binance USDT premium in Nov 2018 plus a different daily snapshot (see q0KSyXCVBr8 Data issue 2) |
| 6 | 02:05–02:35 | "Dropped below the realized price November 19th; RP was around 4,800" | BTC | 2018-11-19 | crossing on 11-19, RP ≈ 4,800 | MVRV (Coin Metrics) first < 1 on 2018-11-19 (0.9826); RP 4,877 | 0 days | MATCH | Burrito's own close (4,910) is still above RP on 11-19, so a price/RP line built from `btc/daily.json` crosses on 11-20 instead. MVRV and the price chart use different price sources |
| 7 | 01:35 (`mPD_135.png`) | Tooltip 25 July '11 | BTC | 2011-07-25 | price 14.05; realized 7 | price 14.16; realized 7.012 | +0.8% / +0.2% | MATCH | |
| 8 | 02:05 (`mPD_145.png`) | Tooltip 30 Jan '15 | BTC | 2015-01-30 | price 227.7; realized 306.25 | realized 305.99; price 235.99 (Burrito 01-31 = 226.97) | RP −0.1%; price +3.6% | RP MATCH; price DATA | The blockchain.info rows are dated one day late (q0KSyXCVBr8 Data issue 1) |
| 9 | (`mPD_215.png`) | Tooltip 12 Dec '23 | BTC | 2023-12-12 | price 41.45K; terminal 120.64K; realized 21.48K | price 41,492.39; realized 21,503.5 | +0.1% / +0.1% | MATCH (terminal NO-EQUIV) | |
| 10 | (`mPD_175.png`) | Tooltip 05 Jan '24 | BTC | 2024-01-05 | price 44.11K; realized 22.21K | price 44,145.11; realized 22,254.0 | +0.1% / +0.2% | MATCH | |
| 11 | 06:07 (`mPD_420.png`) | Price/realized price (MVRV), tooltip 25 Nov '22 | BTC | 2022-11-25 | 0.817 | `mvrv` 0.816 | −0.001 | MATCH | |
| 12 | 06:07 | "All these prior lows occurred below the realized price" | BTC | — | MVRV < 1 at every cycle low | lows: 2011-10-19 0.387; 2015-01-14 0.564 (294 days < 1); 2018-12-15 0.691 (134 days); 2020-03-12 0.878 (6 days); 2022-11-09 0.754 (179 days) | — | MATCH | |
| 13 | 03:05, 07:42 (`mPD_125.png`) | Terminal 335.49K; balanced 37.18K; price/terminal 0.178; price/balanced 1.61 | BTC | 2026-11-25 | as shown | — | — | NO-EQUIV | Needs coin-days-destroyed (transferred price) |
| 14 | 04:05 | 2019 and 2025 tops "in the same year we had three rate cuts" | Fed funds | 2019, 2025 | 3 cuts each | `fred/fed-target-upper.json`: 2019-08-01, 09-19, 10-31; 2025-09-18, 10-30, 12-11 | 0 | MATCH | Dates are the effective dates of the upper bound |
| 15 | 09:46 (`mPD_590_full.png`) | Silver price now | Silver | 2026-11-25 | "currently trading at 38"; TV SILVER (CFD) 38.751, week H 44.249 L 38.204 | `silver` (Yahoo SI=F) 11-25 40.052 (O=H=L=C); 11-24 40.76; week low 40.052 | +3.4%; week low +4.8% | DATA | See Data issue 1 below |
| 16 | 09:46 | Silver bull "around 16 to 120" | Silver | 2022 → 2026 | 16 → 120 | 2022 low 17.32 (2022-09-01); 2026 high 121.30 (2026-01-29) | low +8%; high +1% | MATCH (verbal low) | |
| 17 | 09:14 | Gold "convincing low" broke | Gold | 2026-11 | qualitative | gold 11-25 L 3,425.2, C 3,535.8 | — | NO-EQUIV (no number) | |
| 18 | 03:35 | "An altcoin down 80% can go down another 80%" | Alts | — | rhetorical | — | — | NO-EQUIV | |

## Math issues
None. `realizedPrice` (Coin Metrics mcap / MVRV / supply) is within 0.2% of ITC at every tooltip from 2011 to 2026, and `mvrv` matches to 0.001. In Nov 2026 ITC is about 0.1% lower, which looks like a one-day lag on ITC's side and is inside the tolerance. No formula change is suggested.

## Data issues
1. **Silver (Yahoo `SI=F`) is quoting a thin contract.**
   - Daily volume in mid-Nov 2026 is 4–250 contracts (11-11: 4, 11-12: 15, 11-19: 30).
   - 20 rows in 2026 are flat O=H=L=C bars, including 11-25 (40.052).
   - 11-25 is about +3.4% above TradingView's spot CFD (38.75), and Burrito's week low misses TV's 38.20 entirely. The volume spike on 11-25 (48,110) suggests a late roll.
   - Fix: use spot XAGUSD, or a continuous series that rolls on volume and open interest. Also apply a flat-bar/low-volume guard in `check-freshness.ts`. Gold should get the same check.
2. **Price-source mismatch on the realized-price chart.** MVRV is Coin Metrics price / RP, while Burrito's price series is Binance. The two disagree by several percent in Nov 2018 (Binance premium) and are dated a day apart before 2017-08 (rows 5, 6, 8). Plotting a price/RP ratio from `btc/daily.json` would cross 1.0 one day later than `mvrv` in Nov 2018. Fix: build the price/RP chart from one source.
