# Bitcoin: The Lower Low (ZNy4XdW59dc, 2026-11-21)

Recorded the night of 20→21 Nov 2026 (TradingView clock ~05:07–05:23 UTC+1 on 21 Nov, i.e. ~04:10 UTC). ITC on-chain "Latest" values are the 2026-11-20 daily bar; event-study headers use the live price (~$55.7–56k).

Burrito sources and conventions as in `validation/6EpZVnKKrOE.md` (Binance closes from 2017-08-17, blockchain.info averages before; Coin Metrics `PriceUSD` behind all on-chain metrics).

Frames: `research-local/video/frames/ZNy4XdW59dc/` (written `F/` below).

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:32, 01:33, 20:28 | Spot price | BTC | 2026-11-21 ~04:00 UTC | "around $55,000" (TV BTCUSD 55,7xx) | 11-21 low 55,130; 11-20 close 58,951.51; 11-21 close 60,215.77 | live vs close | DATA | Intraday quote; Burrito's daily low agrees within 1%. `F/sheet_01.png` |
| 2 | 08:43 | Lower low vs Feb/July 2026 lows | BTC | 2026-11-21 | "we have in fact taken out the lows" | Intraday: 55,130 < 57,800 (07-01) < 60,000 (02-06): yes. Daily close: 58,951 (11-20) > 58,624.71 (06-30): no, and no later close undercuts June through 12-01 | — | CONVENTION | Close-based views (cycle-drawdown-stats in-progress trough, metals-lead-lag "BTC low" = 2026-06-30) say no lower low. Ben means the wick. Consider showing intraday lows alongside close lows on these tables |
| 3 | 03:34 | First trade below realized price, 2014 | BTC | 2014 | October 2014 | 2014-10-04 (CM price) / 10-05 (Burrito close) | ≤1 d | MATCH | |
| 4 | 03:34–04:07 | First trade below realized price, 2018 | BTC | 2018-11-19 | 19 Nov '18 tooltip: BTC 4.74K, realized 4.87K | realized 4,877.22; CM price 4,792.20 → below on 11-19. Binance close 4,910.03 → below only on 11-20 | RP 0.1%; price −1.1% | MATCH | The realized-price page (CM price) matches. The price-chart overlay (exchange close) flips a day later. `F/rp_stack.png` |
| 5 | 02:03 | Realized price spot check | BTC | 2016-09-22 | BTC 596.2, realized 372.05 | CM 595.56, realized 371.79 | −0.1% | MATCH (±1%) | `F/rp_stack.png` |
| 6 | 02:03, 11:48 | Balanced / terminal price | BTC | 2026-11-20 | Balanced 37.38K ("37.3"), Terminal 335.2K | — | — | NO-EQUIV | Needs coin-days destroyed. `F/rp_stack.png` |
| 7 | 11:18 | Price ÷ realized price | BTC | 2026-11-20/21 | "really, really close" to 1 | MVRV 1.105 at the 11-20 close; 55.7k ÷ 53,262 = 1.046 at Ben's live price | — | MATCH | Burrito's realized-price page plots price ÷ RP from CM price |
| 8 | 11:18–11:48 | Price ÷ balanced price, by cycle | BTC | 2022-11-05 cursor; latest | 2022-11-05: 1.34; latest Price/Metric: terminal 0.175, balanced 1.57 | — | — | NO-EQUIV | `F/ratio_stack.png` |
| 9 | 04:39 | Nasdaq Q4 2018 drawdown | NDX | 2018-08-29 → 2018-12-24 | ~23% | NDX −22.99% (close-to-close); IXIC −23.64% | <1 pt | MATCH (±1 pt) | |
| 10 | 05:09 | Nasdaq drawdown now | NDX | 2026-11-20 | TV measure: −20.31% (31,381 intraday high → 25,008 live) | price-drawdown-ath −19.8% (close 31,224.47 → 25,028.98); intraday-high basis −20.19% | 0.5 pt | MATCH (±1 pt) | Close vs intraday high (CONVENTION, inside tolerance). `F/f_315.png` |
| 11 | 05:40 | NDX YTD ROI, 2026 latest | NDX | 2026-11-20 | 0.991 | ytd-roi −0.7% → 0.993 | +0.002 | MATH (small) | Burrito's base is the year's first close (2026-01-02, 25,206.17). Ben's base is the price "at January 1st", i.e. the last close on or before 1 Jan (2025-12-31, 25,249.85), which gives 0.9913 exactly. See M1. `F/f_345.png` |
| 12 | 05:40 | NDX YTD ROI, 2018 at Dec 13 | NDX | 2018-12-13 | 1.06 (tooltip) | 1.039 (base 2018-01-02 close 6,511.34) | −0.021 | MATH | With the 2017-12-29 close (6,396.42) as base: 1.058, a match. Same issue as row 11. The 2018 vs 2026 overlay is shifted by each year's first-session return. `F/f_375.png` |
| 13 | 06:10–06:41 | Liquidity risk score | Macro | 2026-11-01 (monthly) | Latest 0.895; 01 Nov '25 0.813; "tight since 2022" | — | — | NO-EQUIV | Inputs exist in `raw/fred` (WALCL, ON RRP, TGA, NFCI, yields) but no 0–1 composite. `F/liq2.png` |
| 14 | 07:11 | FedWatch: chance of no hike in December | Fed funds | 2026-11-20 | 11% (Dec 9 2026 meeting row) | — | — | NO-EQUIV | Needs fed-funds futures. `F/sheet_04.png` |
| 15 | 07:11–07:42 | Dec 2018 SEP: two hikes pencilled in for 2019; zero delivered | Fed funds | 2018-12 | 2 projected, 0 delivered | Delivered 2019: no hikes (three cuts) in `fed-target-upper`. Projection: `fed-dots.json` holds only the latest SEP (2026–2029 medians) | — | NO-EQUIV (projection) / MATCH (realized) | Historical SEP vintages are not stored |
| 16 | 07:42 | Rate cuts in 2026 | Fed funds | 2026 | zero | `fed-target-upper` 2026: one change, +25 bp on 2026-09-17; no cuts | 0 | MATCH | |
| 17 | 09:43 | Silver and BTC bull-market ranges | Silver, BTC | 2022 → 2025/26 | both ran from ~15–17 to ~120–126 | silver-vs-btc note: silver $17.6 (2022-09-01) → $115 (2026-01-26 close; intraday high 121.3 on 01-29); BTC $15,781 → $124,659 (close; intraday 126,200) | silver peak −5% on closes | CONVENTION | Ben quotes intraday extremes; Burrito anchors on closes. With intraday highs both land in Ben's range |
| 18 | 10:15 | Silver price | Silver | 2026-11-20 | "currently trading at 41" (TV SILVER 41.22) | 11-20 close 41.035 | −0.5% | MATCH (±1%) | |
| 19 | 10:15 | Gold bottoms before BTC (2018, 2022) | Gold, BTC | — | yes in both years | 2018: gold 08-16, BTC 12-15 (+121 d). 2022: gold 11-03, BTC 11-21 (+18 d) | 2022 gold date | DATA | Same futures-vs-spot issue as 6EpZVnKKrOE row 9 (spot low late Sep 2022) |
| 20 | 10:46 | On-chain risk composite | BTC | 2026-11-20 | 0.149 | 0.2595 | +0.111 | MATH | See 6EpZVnKKrOE M1 (inputs and normalisation differ; Burrito's fees and MCTC run 0.3+ where Ben's are ~0). `F/liq2.png` bottom panel |
| 21 | (cursor) | On-chain risk history point | BTC | 2026-06-22 | 0.186 (BTC 63.95K) | 0.2442 (CM 63,924) | +0.058 | MATH | Same as row 20. `F/liq2.png` |
| 22 | 10:46 | On-chain risk at past lows | BTC | — | "the low ends up coming in below 0.1" | 2015 0.025, 2018 0.022, 2022 0.071–0.092 | — | MATCH | |
| 23 | 11:48–12:18 | 2018–19: lost $6k, bottomed $3–4k within weeks | BTC | 2018 | weeks after losing 6k, low 3–4k | last close above 6k: 2018-11-13 (6,457.66); 2018-11-14 close 5,922.41; low close 3,211.72 on 2018-12-15 (32 d later) | — | MATCH | |
| 24 | 16:24–16:55 | ROI after September midterm hike, day 50 tooltip | BTC | 2018-11-15 / 2022-11-10 / 2026-11-05 | 0.86 / 0.95 / 1.00 | 0.890 / 0.953 / 0.9985 | 2018 +0.030 | DATA | With CM prices: 0.857 / 0.948 / 0.996. Binance 2018-11-15 close 5,753 vs CM 5,539. `F/c_1020.png` |
| 25 | 16:55 | Day of the 2022 cycle low after the Sep 2022 hike | BTC | 2022 | day 49 | day 61 (2022-11-21) | +12 d | DATA | On CM `PriceUSD`, 2022-11-09 (15,758) is below 2022-11-21 (15,778), giving day 49. On Binance closes, 11-21 (15,781) is below 11-09 (15,923), giving day 61. The two lows are within 1% of each other, so the series decides |
| 26 | 16:55 | Day of the 2018 cycle low after the Sep 2018 hike | BTC | 2018 | "like day 80" | day 80 (2018-12-15), −50.3% | 0 | MATCH | |
| 27 | 16:55 | Today's day count | BTC | 2026-11-21 | day 66 | `todayDay(2026-09-16, 2026-11-21)` = 66 | 0 | MATCH | |
| 28 | (header) | ROI since the Sep 2026 hike | BTC | live 11-21 | 0.736 | 11-20 close 0.774; 11-21 close 0.790; 11-21 low 0.723 | — | DATA | Live price (0.736 × 76,082 ≈ 56.0k). `F/c_1020.png` |
| 29 | 16:55 | Shape: stalls ~1.5 months then drops into the low | BTC | — | ~45 days flat then down | average path ≈ 1.00 through day 48, 0.889 at day 49, 0.712 at day 80 | — | MATCH | |
| 30 | 16:24 | Shutdown study: current vs average of last 7 | BTC | 2026-11-20 | 7 prior shutdowns, current tracks the average | same 7 events; current −17.5% vs average −7.3% at day −22 (norm −30) | — | MATCH (setup) | Ben gives no number in this video; the event set and normalisation agree (see 6EpZVnKKrOE rows 31–33) |
| 31 | 16:24 | First-hike study: March 2022 vs today | BTC | — | March 2022 vs Sep 2026 | same events (Mar 2022 tagged since-2015; Sep 2026 in progress) | — | MATCH (setup) | |
| 32 | 18:57 | Q3 2026 rally high | BTC | 2026-09-21 | "mid to high 80s" | 86,620 close; 87,395.67 intraday (09-21) | — | MATCH | |
| 33 | 18:57 | February and July lows | BTC | 2026 | Feb low, July low | 2026-02-05 close 62,909.86 (02-06 wick 60,000); 2026-06-30 close 58,624.71 (07-01 wick 57,800.19) | ≤1 d | MATCH | |
| 34 | 15:53 | BTC into the Anthropic vs SpaceX IPO | BTC | — | event pair SpaceX 2026-06-12, Anthropic 2026-11-19 | same dates, `mega` filter | — | MATCH (setup) | Values compared in 6EpZVnKKrOE row 35 |
| 35 | 08:43 | Aug 2015 new low | BTC | 2015-08 | new low in Aug 2015 | 2015-08-25 low 210.96 (blockchain.info, one day late; see D1) | — | MATCH | |

Counts (35 rows): MATCH 19, DATA 5, MATH 4 (rows 11, 12, 20, 21), CONVENTION 2, NO-EQUIV 5 (row 15's realized half is a MATCH).

## Math issues

**M1. YTD ROI base for 5-day markets (rows 11, 12).** `scripts/lib/computeAsset.ts` (YTD block, ~line 305) sets `yearBase` to the first close of the calendar year. ITC's definition is "price at January 1st". For BTC (24/7) that is the 1 Jan close, so Burrito's convention matches for crypto (6EpZVnKKrOE row 16 reproduces Ben's midterm average with a 1 Jan base). For equities and indices, 1 Jan is a holiday and ITC uses the prior year's last close.
- Test on NDX: 2026-11-20 with base 2025-12-31 = 0.9913 (Ben 0.991) vs Burrito 0.993. 2018-12-13 with base 2017-12-29 = 1.058 (Ben 1.06) vs Burrito 1.039.
- Fix: `yearBase` = the last close on or before 1 January of the year (i.e. the previous year's final close for exchange-traded assets, the 1 Jan close for crypto). Only the first year of a series, which has no prior close, keeps the first-close base. The same change applies wherever `ytdChange` (scripts/lib/metals.ts) or the YTD tiles compute a year base.

**M2. On-chain risk composite (rows 20–21).** Same issue as 6EpZVnKKrOE M1. Ben 0.149 vs Burrito 0.260 (11-20), 0.186 vs 0.244 (2026-06-22).

## Data issues

- **D1. Exchange close vs Coin Metrics reference price** drives the September-hike low day (row 25: day 49 on CM, day 61 on Binance) and the 2018 day-50 value (row 24). The FTX-week and Nov-2018 crash days show 2–6% gaps between Binance's 00:00 UTC close and CM's daily price. If event studies are meant to match ITC, compute them from `raw/onchain/btc.json` `PriceUSD`.
- **D2. Live vs close** for event-study headers (row 28) and spot quotes (row 1).
- **D3. Gold futures vs spot** for the 2022 gold low (row 19); see 6EpZVnKKrOE D4.
- **D4. Close-based "lowest close" tables vs wick-based narrative** (row 2). BTC's Nov 2026 drop undercut the June/July wicks but not the June 30 close, so every close-based Burrito view still calls 2026-06-30 the 2026 low.
