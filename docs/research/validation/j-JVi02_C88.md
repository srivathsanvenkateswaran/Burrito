# Bitcoin Falls Below the 50W Moving Average (j-JVi02_C88, 2026-11-11)

Recorded 2026-11-11 around 15:48–16:05 UTC+1, with BTC live at about 73,5xx–73,6xx.

Frames are under `research-local/video/frames/`. Burrito sources:
- weekly candles and SMAs via `src/lib/candles.ts` (`resample`, `smaOf`; Monday–Sunday UTC weeks)
- streaks and reclaims via `src/lib/weeklyStats.ts`
- daily SMAs in `data/metrics/btc/daily.json` (`sma20w` = 140-day SMA, `ema21w` = 147-day EMA, `sma50w` = 350-day SMA)
- event studies in `data/metrics/btc/event-studies.json`
- dominance and stablecoins in `data/metrics/mcap-aggregates.json`
- `data/raw/{spx,spcx,mstr}`

Scripts: `validation/scripts/v4_misc.mts`, `v4_events.mts`, `v4_probe.mts`, `v4_reclaim.mts`.

Tolerances: price ±1%, ROI ratio ±0.005, path points ±0.5pp, week counts exact, dominance ±0.5pp.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:31 (`jJV_35.png`) | Consecutive red weekly candles | BTC | week of 2026-11-09 | "sixth red week in a row … already had five" | `streaks`: red weeks 10-05, 10-12, 10-19, 10-26, 11-02 (5 complete); 11-09 in progress, red (O 74,851.44 → live 73.6k) | 0 | MATCH | The run reached 9 weeks by 11-30 (−31.0%) |
| 2 | 00:31 (`jJV_35.png`) | Last weekly close vs 50W SMA | BTC | week of 2026-11-02 | closed below the 50W (pink ≈75.5k on chart) | close 74,851.44 vs 50W SMA of weekly closes 75,535 (350-day SMA on 11-08: 75,759); prior week 78,354 > 75,775 | — | MATCH | Weekly and daily-350 SMAs agree on the cross |
| 3 | 00:31 (`jJV_35.png` panel) | Live price and 52-week low | BTC | 2026-11-11 | 73,646.38; 52-week low 57,736.97 | 11-11 range 73,209–74,811; 52-week low 57,800.19 (2026-07-01) | 52-week low +0.1% | MATCH | exchange difference (Binance vs TV index) |
| 4 | 01:02–01:32 | Follow-through after the 2026 50W reclaim | BTC | reclaim week 2026-09-14 | "only about 9 or 10%" | `reclaims(…,50,3)`: reclaim close 81,178, 50W 78,821. Best weekly close over the 50W: +9.8% vs the reclaim-week SMA, `peakEarlyPct` +11.27% vs that week's SMA. Max high 87,395.67 = +10.9% over the reclaim SMA, +7.7% over the reclaim close | ≈0–1pp | MATCH | Measured from the 50W level |
| 5 | 01:02 (`jJV_75.png`, arrow at the week of Apr 22 '19) | Follow-through after the 2019 reclaim | BTC | reclaim week 2019-04-29 | "30 to 40 percent very quickly" | best weekly close within 4 weeks of the reclaim close: +51.1% (max high +57.1%); `peakEarlyPct` (8 weeks) +91.5% | +11pp or more | CONVENTION | Ben's loose verbal figure, with no window or anchor stated. Every Burrito anchor gives more than 40% |
| 6 | 01:02 (`jJV_75.png`) | Follow-through after the 2023 reclaim | BTC | reclaim week 2023-03-13 | 30–40% | `peakEarlyPct` +35.9% (best weekly close over the 50W within 8 weeks); vs the reclaim close only +8.3–10.8% | in range | MATCH | Measured over the SMA |
| 7 | 17:50 | Two weekly closes below $83k | BTC | weeks of 10-12 and 10-19 | two closes < 83k | 82,116 (10-12), 80,154.09 (10-19); 10-05 was 83,773 | — | MATCH | |
| 8 | 03:37 (`jJV_260.png`) | ROI since the Sep 2026 first hike | BTC | 2026-11-11 live | header 0.966 | base 2026-09-16 close 76,206.01: live 73,646 → 0.9664; 11-10 close 0.9684; 11-11 close 0.9713 | 0.000–0.002 | MATCH | |
| 9 | 04:07 (`jJV_260_zoom.png`) | Dec 2015 first hike: "fell about 20% below" | BTC | 2016-01 | trough ≈ 0.79 at day ≈ 30 | −21.60% (0.784) at **d31** | value 0.5pp; day +1 | MATCH (value) / DATA (day) | blockchain.info rows dated one day late: shifting them gives −20.14% at d30 |
| 10 | 04:07 (`jJV_260_zoom.png`) | Mar 2022 path | BTC | 2022 | peak ≈ 1.15 at d≈13; ≈ 0.73 at d≈54; ≈ 0.71 at d≈56 | +15.37% at d13; −26.85% at d54; −29.21% at d56 | ≤1pp | MATCH | |
| 11 | 04:07 (`jJV_260_zoom.png`) | Sep 2026 path | BTC | 2026 | peak ≈ 1.13 at d≈5 | +13.67% at d5 | ≈0 | MATCH | |
| 12 | 06:09 (`jJV_400.png`) | ROI since the Sep 2026 midterm hike | BTC | 2026-11-11 live | header 0.967 | 0.9664 live / 0.9684 on the 11-10 close | ≤0.002 | MATCH | |
| 13 | 06:40 (`jJV_400.png`) | Sep 2018: "held about a month and a half and then sold off" | BTC | 2018 | flat to ~d45, trough ≈ 0.50 at d≈79 | d45 −0.50%, d47 −0.19%, d55 −29.49%; trough −50.32% at d80 | ≈1 day | MATCH | |
| 14 | 06:09 | Sep 2022 vs Sep 2026 "virtually the same" | BTC | — | qualitative | 2022: d30 +3.8%, d45 +15.4%, d60 −11.8%; 2026: +7.1%, +1.8%, −14.2% | — | MATCH (qualitative) | |
| 15 | 04:38–05:08 | SEP: Dec 2018 projected 2 hikes for 2019; "expected two hikes in 2027" | Fed funds | 2026-11-11 | 2 hikes in 2027 | `fred/fed-dots.json` (FEDTARMD, current vintage only): end-2026 4.1, end-2027 4.1, i.e. no hikes in 2027 by the Fed median | — | NO-EQUIV | Ben is quoting market pricing (CME FedWatch, shown on screen at about 16:18). Burrito has no futures data and no 2018 SEP vintage |
| 16 | 05:38 | Next FOMC | — | 2026-11-11 | December 9 | `FOMC_DECISIONS` 2026-12-09 | 0 | MATCH | |
| 17 | 16:18 (sheet frames, CME FedWatch) | Probability of a 50bp hike | Fed funds futures | 2026-11-11 | ≈14% | — | — | NO-EQUIV | |
| 18 | 07:42 (`jJV_490.png`) | SpaceX post-IPO run, "still went up 50%" | SPCX | 2026-06-12 → 06-16 | +50% | IPO-day open 150.00 → max high 225.64 (06-16) = +50.4% (vs day-1 close 160.95: +40.2%) | 0.4pp | MATCH | |
| 19 | (`jJV_490.png` panel) | SPCX live and 52-week low | SPCX | 2026-11-11 | 140.81; 52-week low 104.83 | 11-11 close 139.75; min low 104.83 (2026-08-03) | −0.8% / 0 | MATCH | |
| 20 | 08:12 (`jJV_520.png`) | SPX fell into the SpaceX IPO | SPX | 2026-06 | down into the week of Jun 8, wick ≈ 7,252 (drawn level) | close 7,609.78 (06-02) → 7,266.99 (06-10) = −4.5%; intraday low 7,237.85 (06-09) | −0.2% on the low | MATCH | |
| 21 | 08:43 (`jJV_560.png`, `jJV_560_zoom.png`) | BTC 30 days before the SpaceX IPO, normalised at day −30 | BTC | 2026-05-13 → 06-12 | chart: d−29 ≈ +2.3, d−10 ≈ −15.8, d−9 ≈ −19.2, d−8 ≈ −19.5, d−7 ≈ −23.1, d−6 ≈ −23.2, d0 ≈ −19.8 | +2.24, −15.83, −19.13, −19.45, −23.02, −23.24, −19.84 | ≤0.1pp | MATCH | |
| 22 | 08:43 (`jJV_560_zoom.png`) | BTC before the assumed Nov 19 Anthropic IPO, normalised at day −30 | BTC | through 2026-11-10 | d−10 ≈ −9.2, d−9 ≈ −11.1 (last point) | −9.23, −11.12 | ≈0 | MATCH | Burrito's `IPOS` has Anthropic on 2026-11-19, the same as ITC's selector |
| 23 | 10:45 (sheet 05) | MSTR live | MSTR | 2026-11-11 | ≈ 121.4 (TV panel) | 11-10 C 121.07; 11-11 C 122.35 | ≈0.5% | MATCH | |
| 24 | 11:46 (`jJV_720.png`) | YTD ROI latest | BTC | 2026-11-11 | 0.830 (2026) | base 2026-01-01 close 88,839.04: 11-10 close 0.8307; live 73,646 → 0.829 | ≤0.001 | MATCH | For crypto, ITC also uses the Jan 1 close |
| 25 | 11:46 (`jJV_720.png`) | Midterm average ±1σ; 2026 "significantly above" | BTC | Nov 10 | avg ≈ 0.45–0.46 in mid-Nov (chart read), 2026 well above the band | mean(2014, 2018, 2022) on 11-10 = 0.450, sd 0.071, band 0.379–0.521; 2026 = 0.831 | ≈0 | MATCH | `ytd-roi` now has an average and SD band in the integrated branch. ITC's SD selector showed "2014, 2018" |
| 26 | 12:17 | Summer lows: 2018 $5,700 vs 2026 $57,000 | BTC | 2018-06, 2026-07 | 5,700 / 57,000 | 5,750 (2018-06-24 low) / 57,800.19 (2026-07-01 low; TV 57,736.97) | +0.9% / +1.4% | MATCH | |
| 27 | 14:48 | Mar 2022 red-week streak: "about seven or about nine weeks" | BTC | 2022-03-28 → 05-23 | 7–9 | 9 weeks (−37.07%) | 0 | MATCH | |
| 28 | 15:18–15:48 (`jJV_940.png`, `jJV_940_zoom.png`) | 20W SMA support "72–73k" | BTC | 2026-11-10 | 72–73k; TV red 20W line ≈ 73.6k | 140-day SMA 73,461.5; 20W SMA of weekly closes 73,626 (week of 11-02) / 73,915 (week of 11-09, incl. in-progress) | ≤0.5% | MATCH | |
| 29 | (`jJV_940_zoom.png`) | 21W EMA (green) | BTC | 2026-11-10 | ≈ 76.4k (chart read) | `ema21w` 76,544.8 | +0.2% | MATCH | The white line ≈ 73.0–73.2k is likely the 200D SMA (Burrito 73,191) |
| 30 | 15:48 | Lower supports 69k, 63–64k | BTC | — | levels | — | — | NO-EQUIV | No horizontal S/R levels |
| 31 | 16:49 (`jJV_1020.png`) | BTC dominance excluding stablecoins | BTC | 2026-11-08 | 67.93%; total ex-stables 2.213T; BTC mcap 1.503T (latest 68.13%) | 70.21%; total ex-stables 2,147.3B; BTC mcap 1,507.6B | +2.28pp; denominator −3.0%; BTC +0.3% | DATA | Coin universe: Burrito's total is about 30 tracked coins plus the DefiLlama stablecoin total. ITC counts the whole market |
| 32 | 16:49 | "Higher than it has been since the summer of last year … maybe briefly in May" | BTC | 2026-11-10 | qualitative | last day at or above the 11-10 level (70.52%) before Nov 2026: 2025-07-01 (70.64%); May 2026 peak 69.54% | — | MATCH | |
| 33 | 16:49 (`jJV_1010.png`) | TradingView BTC.D (includes stablecoins) | BTC | 2026-11-11 | 60.86% | `btcDom` 62.04% | +1.18pp | DATA | coin universe |
| 34 | 17:19 (`jJV_1040.png`) | Total stablecoin market cap | Stables | 2026-11-11 | TV STABLE.C 296.56B | DefiLlama total 289.96B | −2.2% | DATA | Different stablecoin universe |
| 35 | 17:19 | Stablecoin cap: low in Feb, low in Jul–Aug, new lows in Q4 | Stables | 2026 | qualitative; TV peak ≈ 321B | Feb low 299.79B (02-01), Aug low 295.87B (08-11), Nov 289.96B (11-11); peak 313.0B (05-17) | peak −2.5% | MATCH (shape) | |
| 36 | 06:40 | "Bitcoin broke the May high" | BTC | 2026-09 | qualitative | May 2026 high 82,850 (05-06), close high 82,210 (05-10); Sep high 87,395.67 (09-21) | — | MATCH | |

## Math issues
None found. The weekly streaks, 50W reclaim, event-study (first hike, September midterm hike, IPO) and YTD (with mean ±1σ) computations reproduce ITC and TradingView values within tolerance.

One convention to note: `daily.json` labels its daily 140/147/350-day series `sma20w`/`ema21w`/`sma50w`, while TradingView and ITC use weekly closes. On 11-10 they differ by ≤0.6% (73,461 vs 73,626–73,915 for the 20W; 75,683 vs 75,035–75,535 for the 50W). That can flip a close-vs-SMA call in a week like 11-02 or 11-09. The weekly charts already use `smaOf` on weekly closes, so this only matters where the daily overlay is used for weekly-close statements.

## Data issues
1. **Dominance and total-market universe (rows 31, 33).** BTC market cap matches ITC (+0.3%), but Burrito's total ex-stables is 3% smaller, which lifts dominance by 1.2–2.3pp. Fix: a whole-market total (CoinGecko `/global` market-cap history, or Coin Metrics' total) as the denominator, keeping the tracked coins for the breakdowns.
2. **Stablecoin total (row 34).** DefiLlama is 2.2% below TradingView's STABLE.C. ITC's own stablecoin cap wasn't shown, so neither source can be called right; keep DefiLlama but label the source.
3. **Pre-2017-08 BTC dates (row 9).** See q0KSyXCVBr8 Data issue 1. The Dec-2015 first-hike trough lands on day 31 instead of ITC's day 30.
