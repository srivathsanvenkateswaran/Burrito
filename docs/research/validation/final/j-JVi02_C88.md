# Re-score: j-JVi02_C88 (Bitcoin Falls Below the 50W Moving Average, 2026-11-11)

Counts: 36 rows | 3 NO-EQUIV (#15, 17, 30) | 5 unchanged MATCH (#16 FOMC date, #18, 19 SPCX, #20 SPX, #23 MSTR) | 28 re-scored.
MATCH among re-scored: before 24 (counting #9 as MATCH on value), after 24.
Verdict after: MATCH 24, CONVENTION 1, DATA 1, REGRESSED 2, MATH 0, NO-FREE-DATA 0.

Tolerances from the source file: price ±1%, ROI ratio ±0.005, path points ±0.5pp, week counts exact, dominance ±0.5pp. Data: `data/raw/btc/daily.json`, `data/metrics/btc/{daily,ytd-roi,event-studies}.json`, `data/metrics/mcap-aggregates.json`. Reclaims and streaks come from `src/lib/weeklyStats.ts` run through `final/jjv_reclaim.mts`.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Consecutive red weekly candles | BTC | wk 11-09 | sixth red week, five already | 5 complete + 11-09 red | same: red from 10-05 (O>C each week); streak now 9 wks to 11-30 | MATCH | MATCH | weekly-ma | `streaks()` unchanged in logic |
| 2 | Last weekly close vs 50W SMA | BTC | wk 11-02 | closed below ≈75.5k | 74,851 vs 75,535 | 74,967.3 vs 75,488.2 (50 weekly closes); prior week 78,135 vs 75,726 | MATCH | MATCH | weekly-ma | cross reproduced; 50W -0.06% vs 75.5k |
| 3 | Live price / 52-week low | BTC | 11-11 | 73,646.38 / 57,736.97 | 11-11 range 73,209–74,811 / 57,800.19 | range 73,008–74,606 (live inside) / 57,741.65 | MATCH | MATCH | btc-price | low +0.008% |
| 4 | Follow-through after 2026 50W reclaim | BTC | wk 2026-09-14 | ~9–10% | best weekly close over the 50W +9.8% | `peakEarlyPct` 11.31, best close over the SMA +9.8%, `maxGainPct` 7.65 | MATCH | MATCH | weekly-ma | measured from the 50W level, as before |
| 5 | Follow-through after 2019 reclaim | BTC | wk 2019-04-29 | 30–40% very quickly | +51.1% in 4 wks | +52.7% best close in 4 wks (+58.6% high); `peakEarlyPct` 90.27 | CONVENTION | CONVENTION | weekly-ma | Ben's loose verbal figure; every anchor exceeds 40% |
| 6 | Follow-through after 2023 reclaim | BTC | wk 2023-03-13 | 30–40% | `peakEarlyPct` +35.9 | `peakEarlyPct` 35.84 | MATCH | MATCH | weekly-ma | |
| 7 | Two weekly closes below 83k | BTC | wk 10-12, 10-19 | two closes < 83k | 82,116 / 80,154 (10-05: 83,773) | 81,935.2 / 80,038.9 (10-05: 83,636.6) | MATCH | MATCH | btc-price | |
| 8 | ROI since Sep 2026 hike | BTC | 11-11 live | 0.966 | 0.9664 live | 0.9680 live (73,646; base 76,082.38); 11-10 close 0.9682, 11-11 close 0.9701 | MATCH | MATCH | event-study | +0.002 live (±0.005); close +0.004 |
| 9 | Dec 2015 hike trough | BTC | 2016-01 | ≈0.79 @ d≈30 ("about 20% below") | 0.784 @ d31 | 0.8099 @ d30 (path min 0.8067 @ d46) | MATCH (value) / DATA (day) | REGRESSED | event-study | day now correct (d30), value +2.0pp vs the 0.79 read (±0.5pp; was 0.5pp). CM 2016-01-15 close 367.8 over base 454.1; source difference |
| 10 | Mar 2022 path | BTC | 2022 | peak ≈1.15 @ d13; ≈0.73 @ d54; ≈0.71 @ d56 | +15.37% / -26.85% / -29.21% | +15.48% @ d13 / -25.90% @ d54 / -29.94% @ d56 | MATCH | REGRESSED | event-study | d54 +1.1pp and d56 -0.9pp vs the reads (±0.5pp). CM 2022-05-09 close 30,458 vs Binance 30,076; 05-11 28,797 vs 29,104. Source difference on high-volatility days |
| 11 | Sep 2026 path peak | BTC | 2026 | ≈1.13 @ d≈5 | +13.67% @ d5 | +13.70% @ d5 (path max 1.1372 @ d18) | MATCH | MATCH | event-study | value unchanged; +0.7pp over the 1.13 read, chart-read precision |
| 12 | ROI since Sep midterm hike | BTC | 11-11 live | 0.967 | 0.9664 / 0.9684 | 0.9680 live / 0.9682 (11-10 close) | MATCH | MATCH | event-study | +0.001 |
| 13 | Sep 2018: held ~45 days, trough ≈0.50 @ d≈79 | BTC | 2018 | flat to ~d45, ≈0.50 @ d79 | d45 -0.50%, trough -50.32% @ d80 | d45 -1.7%, d55 -33.2%, trough -50.7% @ d80 (-50.5% @ d79) | MATCH | MATCH | event-study | trough ≤0.5pp; "flat" at d45 drifted from -0.5% to -1.7% |
| 14 | Sep 2022 vs Sep 2026 "virtually the same" | BTC | – | qualitative | 2022 +3.8/+15.4/-11.8; 2026 +7.1/+1.8/-14.2 | 2022 +3.6/+15.0/-12.2; 2026 +7.2/+1.7/-14.3 (d30/45/60) | MATCH | MATCH | event-study | |
| 21 | BTC 30 days before SpaceX IPO (d-30 base) | BTC | 05-13→06-12 | d-29 +2.3, d-10 -15.8, d-9 -19.2, d-8 -19.5, d-7 -23.1, d-6 -23.2, d0 -19.8 | +2.24, -15.83, -19.13, -19.45, -23.02, -23.24, -19.84 | +2.38, -16.08, -19.00, -19.74, -23.19, -23.36, -19.95 | MATCH | MATCH | event-study | max 0.28pp (d-10) |
| 22 | BTC before Anthropic IPO (d-30 base) | BTC | through 11-10 | d-10 -9.2, d-9 -11.1 | -9.23, -11.12 | -9.33, -11.14 | MATCH | MATCH | event-study | |
| 24 | YTD ROI latest | BTC | 11-11 | 0.830 | 0.8307 (11-10); 0.829 live | 0.8310 (11-10 close); 0.8304 live (base 88,684.22) | MATCH | MATCH | ytd | +0.001 |
| 25 | Midterm average ±1σ | BTC | 11-10 | avg ≈0.45–0.46, band around it; 2026 well above | 0.450, sd 0.071, 0.379–0.521; 2026 0.831 | mean 0.442, pop. sd 0.052, band 0.390–0.495; 2026 0.831 | MATCH | MATCH | cycle-avg | -0.008 to -0.018 vs a chart read (±0.03 assumed). Error grew from ~0; (2014, 2018) alone would be 0.479 |
| 26 | Summer lows 2018 / 2026 | BTC | 2018-06, 2026-07 | 5,700 / 57,000 | 5,750 / 57,800 | 5,758.9 (06-24) / 57,741.65 (07-01; TV 57,737) | MATCH | MATCH | btc-price | +1.0% / +1.3% vs rounded verbal; +0.008% vs TV low |
| 27 | Mar 2022 red-week streak | BTC | 2022-03-28→05-23 | 7–9 wks | 9 wks (-37.07%) | 9 wks (-37.29%) | MATCH | MATCH | weekly-ma | |
| 28 | 20W SMA | BTC | 11-10 | 72–73k; TV red ≈73.6k | 140D 73,461.5; weekly 73,626 | 74,266.3 (`sma20w`, weekly closes + live bar) | MATCH | MATCH | weekly-ma | +0.9% vs 73.6k, inside ±1% but error grew 0.7pp. The weekly-close MA is correct for a weekly chart; TV's daily-chart line is the 140D |
| 29 | 21W EMA | BTC | 11-10 | ≈76.4k | 76,544.8 | 76,269.8 (`ema21w`) | MATCH | MATCH | weekly-ma | -0.17% |
| 31 | BTC dominance ex-stablecoins | BTC | 2026-11-08 | 67.93%; total ex-stables 2.213T; BTC cap 1.503T; latest 68.13% | 70.21%; 2,147B; 1,507.6B | 67.99% (+0.06pp); 2,217B (+0.2%); 1,507.6B (+0.3%); 11-10 68.33, 11-11 68.48 | DATA | MATCH | dominance/mcap | top-150 universe closed the 3% denominator gap; "latest" +0.2 to +0.35pp |
| 32 | "Higher since summer of last year, maybe briefly in May" | BTC | 2026-11-10 | qualitative | last ≥ level: 2025-07-01 | level 68.33 last held 2026-04-23→05-25 (68.87 peak 05-04), before that 2025-05-18→07-14 | MATCH | MATCH | dominance/mcap | May run lasted a month, not briefly; direction holds |
| 33 | TV BTC.D (incl. stablecoins) | BTC | 2026-11-11 | 60.86% | 62.04% | 60.40% | DATA | MATCH | dominance/mcap | -0.46pp (±0.5), at the edge |
| 34 | Total stablecoin market cap | Stables | 2026-11-11 | TV STABLE.C 296.56B | DefiLlama 289.96B | 289.96B | DATA | DATA | dominance/mcap | -2.2%, unchanged; different stablecoin universe |
| 35 | Stablecoin cap shape | Stables | 2026 | low Feb, low Jul–Aug, new lows Q4; TV peak ≈321B | Feb 299.79, Aug 295.87, Nov 289.96, peak 313.0 | Feb 299.79, Aug 295.87, Nov 289.96, peak 313.79 (05-17) | MATCH | MATCH | dominance/mcap | peak -2.3% |
| 36 | "Broke the May high" | BTC | 2026-09 | qualitative | May 82,850; Sep 87,396 | May 82,835 (05-06); Sep 87,409 (09-21) | MATCH | MATCH | btc-price | |

Not re-scored: NO-EQUIV #15, #17, #30; unchanged MATCH #16, #18, #19, #20, #23.

## Remaining gaps
- #34: DefiLlama stablecoin total is 2.2% under TV STABLE.C; TV's stable list is not published. Not closable with free data.
- #5: Ben's 30–40% claim has no stated window or anchor.
- #9, #10: Burrito's CM closes differ from TV BTCUSD closes by up to 1.6% on crash days (2016-01-15, 2022-05-09, 2022-05-11, 2021-03-14), which moves path points by ~1pp. A TV-like (Bitstamp) daily close would close it; CM is the better choice for the 2010+ level.

## Regressions
- #9 Dec 2015 trough: value error 0.5pp to ~2pp (day fixed, d31 to d30). Cause: source (CM close vs ITC's series).
- #10 Mar 2022 path: d54 and d56 each ~1pp off (before ≤0.2pp). Cause: CM daily reference close on volatile days.
- Grown by over half tolerance but within: #28 20W SMA (+0.2% to +0.9% of ±1%, weekly-close convention), #25 midterm mean (0 to -0.018 of ±0.03), #13 d45 flatness (-0.5% to -1.7%).
