# Ethereum: Dubious Speculation (MNuNpDbFXjI, 2026-11-28)

Burrito source: `burrito-itc` (`data/raw/eth/daily.json` is Binance ETHUSDT 2017-08-17 → 2026-12-01, no longer stale; `data/raw/onchain/eth.json`, `data/raw/mcap/*`, `data/metrics/mcap-aggregates.json`, `data/metrics/eth/*`).
Recorded on 2026-11-27 (TradingView 16:27–16:39 UTC+1; ITC tooltip "Nov 27"), so the as-of is 2026-11-27.
Evidence frames: `research-local/video/frames/MNuNpDbFXjI_<sec>.png`. Scripts: `scratchpad/validation/scripts/` (`ethbtc.py`, `evalt.py`, `v3_ev.py`, `ytdavg.py`, `wk.py`).

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Abs/rel diff | Verdict | Diagnosis | Frame |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:31, 07:05 | ETH/BTC price ratio | ETH/BTC | 2026-11-27 | TV ETHBTC 0.02783 / 0.02780 | close ratio 0.02774 (11-27), 0.02775 (11-28) | −0.3% | MATCH (±1%) | Binance close ratio vs TV pair | `_75.png`, `_425.png` |
| 2 | 01:01 | ETH/BTC local high, Aug 2025 | ETH/BTC | wk Aug 18 '25 | marked at "Mon 18 Aug '25" | high 0.04212 on 2025-08-24 (same week) | 0 wk | MATCH | | `_75.png` |
| 3 | 01:01 | ETH/BTC local high, Aug 2026 | ETH/BTC | wk Aug 17 '26 | marked at "Mon 17 Aug '26" | Aug high 0.03249 on 2026-08-19; on closes 2026-09-12 is 0.6% higher (0.03269) | – | MATCH | Close ratio vs intraday pair; both lie inside the Aug–Sep top | `_75.png` |
| 4 | 01:01 | 2018 ETH/BTC low in late Nov/early Dec "at nearly the same level as now" | ETH/BTC | 2018-12 | ~same as today's 0.0278 | 0.02594 on 2018-12-06 | −6.5% vs today | MATCH | | `_75.png` |
| 5 | 01:31 | ETH/BTC went lower during the 2019 BTC rally | ETH/BTC | 2019 | lower | 0.01642 on 2019-09-06 | – | MATCH | | `_75.png` |
| 6 | 06:37 | Nov 2025 ETH/BTC low, then rally | ETH/BTC | 2025-11 | marked at "Mon 17 Nov '25" | low 0.03227 on 2025-11-23 | same week | MATCH | | `_425.png` |
| 7 | 01:31 | ETH mcap ÷ BTC mcap | ETH, BTC | 2026-11-27 | TV composite 0.17; range-high box ≈0.57 | 0.1686 (11-27); max 0.5597 (2018-01-13); `ethBtc` in mcap-aggregates 0.1694 (12-01) | −0.8%; −0.01 | MATCH (±0.02) | | `_130.png` |
| 8 | 02:32 | BTC dominance excluding stablecoins | BTC | 2026-11-27 | ITC "Latest Value 67.51%" | `btcDomExStables` 69.82 | +2.31 pt | DATA | Coin universe: Burrito's denominator is ~30 tracked assets, ITC's is its full list, so Burrito overstates BTC's share | `_200.png` |
| 9 | 02:32 | BTC dominance ex-stables on 30 Jun 2021 | BTC | 2021-06-30 | ITC tooltip 48.82% | 48.51 | −0.31 pt | MATCH (±0.5 pt) | Universe gap was small in 2021 and has grown since | `_200.png` |
| 10 | 04:03 | ROI since the Sep 2026 hike (first-hike chart) | ETH | 2026-11-27 | header 0.688 | d72 0.6875 (1,662.48 ÷ 2,418.26 hike-day close) | −0.0005 | MATCH (±0.01) | | `_265.png` |
| 11 | 04:03 | Dec 2015 first-hike path | ETH | 2015-12-16 → 2016-12 | line ~1.0 for the first month, rises to ~20× near day 175–180, ends ~8.5–9× at day 365 | stored path: 0% for days 0–30, then integer steps (d50 3.0×, d72 6.0×, d100 11×, d180 18×, d365 8.0×) | d180 −10%, d365 −11% | MATH | Pre-2017 ETH prices are rounded to whole dollars (0.84 → 1). See Math issues M1. With price = CapMrktCurUSD ÷ SplyCur: d12 0.972 (min), d30 1.49, d72 6.78, d180 20.38, d365 9.01, matching ITC's curve | `_265.png` |
| 12 | 04:34 | Average of Dec 2015 + Mar 2022 "goes straight up because of 2015" | ETH | – | qualitative | avg d72 +231% (distorted by #11) | – | MATCH | Shape holds, values inherit #11 | `_265.png` |
| 13 | 05:04 | Sept-midterm-hike average (Sep 2018, Sep 2022) at day 113 | ETH | – | ITC tooltip 0.85 | 0.852 | +0.002 | MATCH (±0.01) | | `_330.png` |
| 14 | 05:04 | 2026 "between 2018 and 2022, near the average" | ETH | day 72 | qualitative | 2018 0.434, 2022 1.040, avg 0.737, 2026 0.688 | – | MATCH | | `_330.png` |
| 15 | 05:04 | Realized price / balanced price as downside levels | BTC | – | verbal | realized price 53,047.8 (11-25), see Ta3ZE0k3XgA #34; balanced price none | – | NO-EQUIV | Balanced price needs CDD | – |
| 16 | 07:08 | ETH drawdown now | ETH | 2026-06-06 low | "about 69%"; TV −3,435.81 (−69.22%) | intraday 69.6% (4,956.78 on 2025-08-24 → 1,505.68 on 2026-06-06); close-based trough −67.6% (06-25) | intraday +0.4; close −1.6 | CONVENTION | `ta.json` drawdown uses closes; Ben measures high→low | `_445.png` |
| 17 | 07:08 | 2021–22 drawdown | ETH | 2022-06-18 | "about 82%"; TV −3,983.66 (−82.54%) | intraday 81.9% (4,868 → 881.56); close 79.3% | intraday −0.6; close −3.2 | CONVENTION | Same as #16 | `_445.png` |
| 18 | 07:08 | 2018 drawdown | ETH | 2018-12-15 | "94–95%"; TV −1,536.64 (−94.92%) | intraday 94.3% (1,440 → 81.79); close 94.0% | ≤0.9 pt | MATCH (±1 pt) | Binance Jan 2018 high 1,440 vs TV ~1,619 | `_445.png` |
| 19 | 09:13 | ETH same price as 2021–2026; TV weekly Feb 1 '21 | ETH | wk 2021-02-01 | H1,763.98 L1,271.03 C1,615.99 +302.29 (+23.01%) | H1,760.49 L1,269.99 C1,611.62 +22.79% | −0.3% | MATCH (±1%) | | `_600.png` |
| 20 | 09:43 | BTC Jan 2021 ≈30k, now about double | BTC | 2021-01-01 | ~30k, 2× | 29,331.69; now/then 2.04 | – | MATCH | | `_585_s.png` |
| 21 | 09:43 | ETH "Jan 2021 basically at the same price it's at now" | ETH | 2021-01 | ≈ today's 1,662 | Jan 1 2021 728.91 (today = 2.28×); Jan 2021 close range 729–1,393; Feb 1 wk close 1,611.62 | – | MATCH | Only holds for late Jan/early Feb 2021, where Ben's cursor sat | `_600.png` |
| 22 | 09:43 | TV BTC weekly Nov 22 '21 (cross-check) | BTC | wk 2021-11-22 | H59,442.02 L53,317.32 C57,322.77 −1,343.41 (−2.29%) | H59,444 L53,256.64 C57,274.88 −2.30% | −0.08% | MATCH | | `_585_top.png` |
| 23 | 11:13 | YTD ROI 2026 at Nov 27 | ETH | 2026-11-27 | 0.553 | 0.553 (1,662.48 ÷ 3,004.19 Jan 1 close) | 0.000 | MATCH | | `_670.png` |
| 24 | 11:13 | Midterm average (2018, 2022) at Nov 27 | ETH | 11-27 | Average 0.230 | 0.233 (arithmetic; geometric would be 0.217) | +0.003 | MATCH (±0.02) | Confirms ITC averages arithmetically | `_670.png` |
| 25 | 11:13 | ±1σ band at Nov 27 | ETH | 11-27 | Lower 0.143, Upper 0.316 | 0.148 / 0.317 (pop σ; with n=2 the band is the two years) | lower +0.005 | DATA | ITC's 2018 value is 0.143 vs Burrito 0.148. The 2018 base differs: Binance ETHUSDT Jan 1 2018 close 754.99 vs ~772 on USD aggregators | `_670.png` |
| 26 | 11:43 | Mid-2019 high → Mar 2020 low | ETH | 2020-03-13 | "about 75%" | intraday 76.6% (366.8 → 86); close 68.2% (339.39 → 107.82) | intraday +1.6; close −6.8 | CONVENTION | High→low again | transcript |
| 27 | 11:43 | Current drawdown | ETH | 2026-11-27 | "down about 66" | 65.6% vs ATH close; 66.5% vs intraday ATH | ≤0.5 | MATCH (±1 pt) | | transcript |
| 28 | 11:43 | 75% below the high ≈ Nov 2022 higher low | ETH | – | "near" the Nov 2022 low | 0.25 × 4,956.78 = 1,239; Nov 2022 low 1,073.53 | +15% | MATCH | Qualitative "near" | transcript |
| 29 | 12:44 | Jun 13 '22 week → Nov 2022 retest, 21 weeks at 1,073 | ETH | wk 2022-11-07 | 1,073; 21 weeks | Nov 7 wk low 1,073.53; Jun 13 → Nov 7 = 21 weeks | +0.05% | MATCH | | `_790.png` |
| 30 | 12:44 | TV measure Jun 13 '22 → Nov 21 '22; Nov 21 weekly candle | ETH | wk 2022-11-21 | "23 bars, 161d"; H1,236.21 L1,073.33 C1,192.65 +51.53 (+4.52%) | 23 weeks / 161 d; H1,235.66 L1,075 C1,193.88 +4.52% | ≤0.2% | MATCH | | `_790.png` |
| 31 | 13:14 | 2026 summer lows | ETH | 2026-06 | 1,505 vs 1,510 | 1,505.68 (06-06, wk Jun 1), 1,512 (06-26, wk Jun 22); TV 52-wk low 1,505.75 | ≤0.1% | MATCH | | `_790.png` |
| 32 | 13:14 | Weeks from summer lows to now | ETH | 2026-11-23 wk | 25 weeks; 22 weeks | Jun 1 → Nov 23 = 25; Jun 22 → Nov 23 = 22 | 0 | MATCH | | transcript |
| 33 | 03:02 | ETH spot | ETH | 2026-11-27 | TV 1,662.10 | close 1,662.48 | +0.02% | MATCH | | `_230.png` |

## Math issues

### M1. ETH pre-2017 prices are rounded to whole dollars, which breaks the Dec 2015 event windows (#11, #12)
- **Evidence.** `data/raw/onchain/eth.json` has `PriceUSD: 1` on every day from 2015-12-10 to 12-20, but CapMrktCurUSD ÷ SplyCur = 63,766,247 ÷ 75,575,707 = 0.8437 on 2015-12-10. `scripts/fetch-onchain.ts` `round()` returns `Math.round(value)` for any metric in `WHOLE_USD_OR_COUNT`, and `PriceUSD` is in that set. `scripts/compute-events.ts` `closes("eth")` splices those integer prices in before 2017-08-17. In `data/metrics/eth/event-studies.json`, the Dec 2015 first-hike window is `[k, 0]` for days −30…30, then 200%, 500%, 700%… in whole-dollar steps (d72 = 500, d76 = 700, d365 = 700).
- **Reproduction.** Recompute with price = CapMrktCurUSD ÷ SplyCur (`evalt.py eth 2015-12-16`): min 0.972 at d12, d30 1.489, d72 6.776, d100 12.29, d180 20.38, d365 9.01. ITC's chart peaks near 20× around day 175–180 and ends near 9×, which matches the corrected path and not the stored one (18×, 8×).
- **Also affected.** The ETH Thanksgiving 2015 window (`last [90, 500]`) and anything else that reads `PriceUSD` for a sub-$10 era (ETH 2015–16, and low-priced alts if they use the same path).
- **Fix.** Remove `PriceUSD` from `WHOLE_USD_OR_COUNT` so it keeps 6 significant digits, then refetch. Alternatively, derive the early price in `compute-events.ts` as `CapMrktCurUSD / SplyCur`.

## Data issues
- **Close-based drawdowns (CONVENTION, #16, #17, #26).** Same as the BTC video: on intraday high→low Burrito gives 69.6 / 81.9 / 76.6, against Ben's 69.2 / 82.5 / 75.
- **Dominance universe (#8).** `btcDomExStables` 69.82 vs ITC 67.51. The gap was 0.3 pt in mid-2021 and is 2.3 pt now, because ITC's universe gains new coins that Burrito's fixed ~30-asset list doesn't track.
- **ETH Jan 1 2018 base (#25).** Binance ETHUSDT closed 2018-01-01 at 754.99, against ~772 on USD aggregators, so Burrito's 2018 YTD path runs ~3% high.
