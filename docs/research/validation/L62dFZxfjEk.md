# Bitcoin: The Weight of History (L62dFZxfjEk, 2026-11-24)

Recorded 24 Nov 2026, ~17:18–17:45 UTC+1. ITC dashboard and on-chain values carry the 2026-11-23 daily bar (whale score header reads "Latest: 0.105 (2026-11-23)"); the event-study headers use the live price (~$59.4–59.5k).

**Caption gap 13:54–15:44, recovered from frames:** (a) ~14:00–14:30 TradingView BTC daily 2017–2026 with arrows on the 2018 Feb/summer lows and the 2026 Feb/summer lows (the 2018-vs-2026 analog); (b) ~14:45–15:05 ITC "Bitcoin Terminal Price" page with only the realized-price line on, zoomed Sep '24–Nov '26, tooltip 19 Nov '26 BTC 61.95K / realized 53.48K; (c) ~15:15–15:40 "BTC ROI After First Rate Hike" with header "ROI since the Sep 2026 hike: 0.781" and cursor at day 75 "Average (Dec 2015, Mar 2022) ROI: 0.87". These are rows 12–14 below.

Burrito sources and conventions as in `validation/6EpZVnKKrOE.md`.

Frames: `research-local/video/frames/L62dFZxfjEk/` (written `F/` below).

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 01:31 | Spot price | BTC | 2026-11-24 intraday | TV BTCUSD 59,49x–59,77x | 11-24 close 59,832 | <0.6% | MATCH (±1%) | `F/sheet_01.png` |
| 2 | 01:31 | "Bitcoin has set a lower low" | BTC | 2026-11-21 | yes (wick to ~55k) | wick 55,130 < 57,800 (07-01); no close below 58,624.71 (06-30) | — | CONVENTION | Close-based Burrito tables still show 2026-06-30 as the 2026 low. See ZNy4XdW59dc row 2. `F/f_1458.png` |
| 3 | 06:43–07:14 | Gold 2026: Q1 low, summer low, bounce, then capitulation; price | Gold | 2026-11-24 | TV GOLD 3,566–3,570 | lows: 2026-02-02 4,652.6 (wick 4,423) / 03-23 wick 4,100; 07-16 3,992.1; 10-30 3,898.9; 11-20 3,515.4. 11-24 close 3,561.9 | −0.2% | MATCH (±1%) | `F/sheet_04.png`, `F/sheet_09.png` |
| 4 | 07:14–07:45 | Silver 2026: early-Feb low, July low, early-Nov bounce, capitulation; price | Silver | 2026-11-24 | TV SILVER 41.05–41.08 | lows: 02-06 wick 68.71 (close low 02-17 73.45); 07-16 55.90; 10-30 49.10; 11-25 40.05. 11-24 close 40.76 | −0.8% | MATCH (±1%) | 11-24 bar is a thin one (82 contracts); see D4. `F/sheet_04.png` |
| 5 | 08:15 | Total stablecoin market cap new low | Stablecoins | 2026-11-24 | TV STABLE.C $291.06B; Mar-2026 support ~$302–304B broken | DefiLlama aggregate $284.11B; Feb low $299.8B, summer low $295.9B | −2.4% | DATA | Different coin universe. `F/f_512s.png` |
| 6 | 08:15 | Nasdaq below its July low | NDX | 2026-11-20 | below | July low close 27,192.31 (07-29); 11-20 close 25,028.98 | — | MATCH | |
| 7 | 08:46 | Realized price now | BTC | 2026-11-23/24 | "around $53,000" | 53,152.28 (11-23), 53,099.11 (11-24) | <0.3% | MATCH (±1%) | |
| 8 | 08:46–12:19 | Realized-price tooltips | BTC | 2026-11-20 / 2026-11-19 / 2019-05-05 / 2025-10-09 | 58.77K & 53.34K / 61.95K & 53.48K / 5.75K & 4.37K / 121.7K & 54.92K (price & realized) | CM price & realized: 58,851 & 53,262 / 61,881 & 53,403 / 5,728 & 4,374 / 121,603 & 54,961 | all ≤0.4% | MATCH (±1%) | Burrito's realized price is the same Coin Metrics series. `F/s1.png`, `F/s3.png` |
| 9 | 09:16 | 2022: below realized from summer 2022 into 2023 | BTC | 2022 | below summer 2022, stayed below into 2023 | below 2022-06-13 (short reclaims 07-18, 07-27, 09-10, 11-04), durably below 11-06 → back above 2023-01-13 | — | MATCH | |
| 10 | 09:16 | 2018: below realized ~Nov 20, back above April 2019 | BTC | 2018–19 | ~2018-11-20; April 2019 | below 2018-11-19 (CM price) / 11-20 (exchange close); back above 2019-04-02 | ≤1 d | MATCH | |
| 11 | 09:46 | 2014–15 realized-price episodes | BTC | 2014–15 | briefly below in Oct; again late Oct/early Nov; durably Dec→Jan; durably back above Oct 2015 | below 10-04→10-08; 10-29→11-05 (two dips); 12-17 onward with brief reclaims; durably above 2015-10-23 (short reclaims in Jul 2015) | — | MATCH | |
| 12 | [gap ~14:00] | 2018 vs 2026 analog: Feb low, summer low, Nov breakdown | BTC | 2018, 2026 | lows in Feb and summer, breakdown in Nov | 2018: 02-05 6,939.99, 06-28 5,853.98, Nov breakdown; 2026: 02-05 62,909.86, 06-30 58,624.71, Nov drop | — | MATCH | `F/sheet_06.png`–`F/sheet_07.png` |
| 13 | [gap ~14:50] | Realized price, zoomed | BTC | 2026-11-19 | 61.95K / 53.48K | 61,881 / 53,403 | ≤0.15% | MATCH (±1%) | `F/s3.png` (lower-right) |
| 14 | [gap ~15:30] | ROI after first rate hike: average (Dec 2015, Mar 2022) at day 75 | BTC | day 75 | 0.87 | 0.851 | −0.019 | DATA | With CM prices: 0.868. The Dec 2015 window sits on blockchain.info averages (D1). `F/s4.png` |
| 15 | [gap], 15:44 | ROI since the Sep 2026 hike (header) | BTC | live 11-24 | 0.781 | 11-24 close 0.785 (59,832 ÷ 76,206) | +0.004 | MATCH (±0.02) | Live price vs close. `F/s4.png` |
| 16 | 16:14 | ROI after September midterm hike: average (Sep 2018, Sep 2022) at day 115 | BTC | day 115 | 0.85 | 0.851 | +0.001 | MATCH (±0.02) | `F/s4.png` |
| 17 | 16:14 | Current path vs 2018 and 2022 | BTC | day 69 (11-24) | worse than 2022, better than 2018, near the average | current 0.785; Sep 2022 0.891; Sep 2018 0.611; average 0.751 | — | MATCH | |
| 18 | 17:48 | Gold bottom 2022 / BTC bottom 2022 | Gold, BTC | 2022 | gold Sep 2022, BTC Nov 2022 | metals-lead-lag: gold 2022-11-03 $1,631 (09-26 $1,633.4); BTC 2022-11-21 | gold ~38 d | DATA | GC=F futures vs spot; see 6EpZVnKKrOE D4 |
| 19 | 17:48 | Gold bottom 2018 / BTC bottom 2018 | Gold, BTC | 2018 | gold Aug 2018, BTC Dec 2018 | gold 2018-08-16; BTC 2018-12-15 (+121 d) | 0 | MATCH | |
| 20 | 18:19 | 2008–09: gold low vs S&P low | Gold, SPX | 2008–09 | gold Oct 2008, S&P Mar 2009 | metals-lead-lag 2008 window: gold 2008-11-13 $705 (2008-10-23 $713.3, 1.2% higher); SPX 2009-03-09 $677 (+116 d) | gold ~21 d | DATA | Same futures-vs-spot issue; SPX matches. `F/sheet_09.png` |
| 21 | 23:57 | On-chain risk composite | BTC | 2026-11-23 | 0.165 | 0.2954 (11-23); 0.2637 (11-24) | +0.130 | MATH | See M1. `F/f_1466.png` |
| 22 | 23:57 | On-chain inputs: Puell / MVRV / MVRV-Z | BTC | 2026-11-23 | 0.480 / 0.254 / 0.156 | 0.392 / 0.180 / 0.193 | −0.09 / −0.07 / +0.04 | MATH | Different scaling (Burrito: expanding percentile; Ben: unknown 0–1 band). MVRV-Z also differs in the z formula (6EpZVnKKrOE M2). `F/z_1462.png` |
| 23 | 23:57 | On-chain inputs: Transaction Fees / MCTC | BTC | 2026-11-23 | 0.000 / 0.049 | 0.377 / 0.334 | +0.38 / +0.29 | MATH | Main source of the composite gap; see M1. `F/z_1462.png` |
| 24 | 23:57 | On-chain inputs: Terminal Price / mCTC (MinerCap ÷ ThermoCap) | BTC | 2026-11-23 | 0.214 / 0.000 | — | — | NO-EQUIV | Not in Burrito's composite |
| 25 | (cursor) | On-chain risk history | BTC | 2019-09-27 | 0.322 (BTC 8.18K) | 0.3684 | +0.046 | MATH | Same as row 21. `F/f_1466.png` |
| 26 | 24:27 | On-chain risk "normally bottoms a bit lower" | BTC | — | lows below current | 2015 0.025, 2018 0.022, 2022 0.071–0.092 | — | MATCH | |
| 27 | (dashboard) | Price risk ("Bitcoin Risk") | BTC | 2026-11-23 | 0.387 | `metrics/btc/daily.json` risk 0.01 (11-19 → 12-01) | −0.377 | MATH | Burrito's price risk is a quantile-regression percentile (fair value 117k vs price ~60k → floor). Model under separate review; recorded for the formula test set. `F/z_1462.png` |
| 28 | (dashboard) | Summary risk / Price-metrics risk / Total Market Cap Risk / Running ROI | BTC | 2026-11-23 | 0.146 / 0.204 / 0.349 / 0.414 | — | — | NO-EQUIV | No blended dashboard score in Burrito |
| 29 | (dashboard) | Fear & Greed risk | BTC | 2026-11-23 | 0.441 | alternative.me index 11 (11-23) | — | DATA | ITC's Fear & Greed is its own index (and a 0–1 risk), not alternative.me's 0–100 |
| 30 | 24:27–25:27 | Whale activity score | BTC | 2026-11-23 | Latest 0.105; past lows 0.7–0.9; 2026 Feb 0.4–0.5, summer ~0.22 | — | — | NO-EQUIV | `F/hdr.png`, `F/sheet_12.png` |
| 31 | 25:27–25:57 | Social risk (colour-coded) and inputs | BTC | 2026-11-23 | Social 0.058; Google Trends 0.138; YouTube views 0.333; Wikipedia views 0.079 (weightless) | Burrito has raw Wikipedia views only | — | NO-EQUIV | `F/z_1462.png` |
| 32 | 25:57 | YouTube views of crypto channels | Social | 2026-11 | low | — | — | NO-EQUIV | `F/sheet_12.png` |
| 33 | (chart header) | Balanced / terminal price | BTC | 2026-11-23 | Balanced 37.24K; Terminal 335.37K | — | — | NO-EQUIV | `F/s1.png` |
| 34 | 08:46 | "We got pretty close when we went to 55" | BTC | 2026-11-21 | ~55k | 11-21 low 55,130 | <1% | MATCH | |

Counts (34 rows): MATCH 17, DATA 5, MATH 5 (rows 21, 22, 23, 25, 27), CONVENTION 1, NO-EQUIV 6.

## Math issues

**M1. On-chain risk composite (rows 21–25).** This video is the one that pins the formula down. The dashboard table (`F/z_1462.png`) lists Ben's seven weighted inputs on 2026-11-23: Puell 0.480, MVRV 0.254, MVRV-Z 0.156, Transaction Fees 0.000, Terminal Price 0.214, MCTC 0.049, mCTC 0.000. Their equal-weight mean is 0.1647, which is the 0.165 headline. RHODL and Supply P/L are on the page at weight 0 (`F/f_1466.png`, sliders).
- Burrito's five inputs on 11-23: Puell 0.392, MVRV 0.180, MVRV-Z 0.193, fees 0.377, MCTC 0.334. Mean 0.295.
- Reproduction: replacing Burrito's fees and MCTC with Ben's values and adding his Terminal Price and mCTC gives (0.392 + 0.180 + 0.193 + 0 + 0.214 + 0.049 + 0) / 7 = 0.147, 0.018 from Ben. The oscillators are close; the trending inputs are not.
- Burrito scores fees as 7-d mean ÷ 730-d mean and MCTC as ÷ 365-d mean, then takes an expanding percentile. That puts both at ~0.33–0.38 today, while Ben's are at their floor. Alternatives tested (full-history percentile of raw MCTC 0.57; log min-max 0.43; percentile of 7-d fees in BTC 0.11) do not reproduce ~0.
- Proposed fix: add Terminal Price (needs CDD) and mCTC (miner revenue cap ÷ thermocap; inputs exist in `onchain-btc.json`). Then rescore fees and MCTC against a falling-peaks band. Use this table as the acceptance test: each input within ±0.05 and the composite within ±0.02.

**M2. MVRV-Z input (row 22).** Burrito's z uses std(mcap − rcap); Ben's uses std(mcap) (6EpZVnKKrOE M2). Fixing the denominator changes the ranks fed into the composite's MVRV-Z input.

**M3. Price risk (row 27).** ITC "Bitcoin Risk" 0.387 vs Burrito 0.01 on the same day. Recorded for the separate price-risk research; no attempt here to reverse-engineer it.

## Data issues

- **D1. Pre-2017 BTC history (blockchain.info daily averages, one day late)** moves the first-hike average at day 75 from 0.868 (CM) to 0.851 (row 14). See 6EpZVnKKrOE D1.
- **D2. Gold futures (GC=F) vs spot** shifts the 2022 gold low to November and the 2008 low to 2008-11-13 (rows 18, 20). Ben's watchlist uses TVC:GOLD (spot), and his dates (late Sep 2022, Oct 2008) are spot lows.
- **D3. Stablecoin aggregate:** DefiLlama total vs TradingView STABLE.C, −2.4% (row 5).
- **D4. Silver front-month thinness:** Yahoo SI=F bars in Nov 2026 carry 9–331 contracts (row 4), so some closes are stale prints from an expiring contract.
- **D5. Live vs close** for the event-study header (row 15) and spot quotes (row 1).
