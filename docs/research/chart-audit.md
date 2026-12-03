# Chart-coverage audit: Into The Cryptoverse, 2026-11-11 → 2026-12-01

Sources: 20 per-video findings files in `scratchpad/findings/`, the Burrito chart inventory (`burrito-charts.md`), asset list (`burrito-assets.txt`), and the repo at `~/Documents/Personal/Finance/burrito-itc` (branch `feat/itc-parity`, HEAD `5c21e9d7`). Claims marked **verified** were checked against repo files or live endpoints on 2026-12-02.

Effort scale: **S** = compute on data already in the repo plus an existing component (≤ 1 day). **M** = a new fetch, a new component, or a new compute module. **L** = a fragile or scraped source, or a new subsystem.

## Data-health findings from the repo check (read first)

These change how several "PARTIAL" and "YES" verdicts should be read.

| Issue | Evidence | Charts affected |
|---|---|---|
| Non-BTC crypto OHLC stops 2026-09-14 (Binance 451) | `data/raw/{eth,sol,xrp,doge,link}/daily.json` last row 2026-09-14; `data/metrics/eth/*` likewise | Every ETH/SOL per-asset chart in MNuNpDbFXjI (price, drawdown, ytd-roi, vs-benchmark), alts-vs-btc, altcoin-season-index. ETH's current price is available: `data/raw/onchain/eth.json` `PriceUSD` runs to 2026-11-30 (Coin Metrics, free), so it could fill the gap |
| BTC daily is close-only since 2026-07-02 | `data/raw/btc/daily.json`: last row with distinct O/H/L/C is 2026-07-01; every row after has O=H=L=C and `volumeUsd: 0` | `volume` shows zero BTC volume since July. That affects the "capitulation volume" rows in 7XTLBzDzOHA and HcruM-mYz5E. Weekly candles would only have close-derived bodies. Fix: Coin Metrics `volume_reported_spot_usd_1d` is on the free tier (**verified** in catalog) |
| Market-cap aggregate drops 13 coins after 2026-09-14 | `data/raw/mcap/{bnb,sol,trx,avax,dot,atom,fil,hbar,near,render,sui,vet,xtz}.json` end 2026-09-14, `ton` ends 2026-06-30. `compute-assets.ts` skips missing coins, so `mcap-aggregates.json` total falls from 2,569.7B to 2,277.8B and `btcDom` jumps from 61.18 to 66.71 between 09-14 and 09-15 | `dominance`, `altcoin-market-capitalizations`, `market-cap-logarithmic-regression`, `market-cap-vs-fair-value`, and the "BTC dominance highest since summer 2025" read (j-JVi02_C88 #16). Ben's dominance claims can't be checked in Burrito until this is fixed. A forward-fill or a "coins present on both dates" denominator would remove the step |
| Breadth is degenerate | `data/metrics/breadth.json` 2026-11-30: `adv 1, dec 0, above20wPct null` | `advance-decline-*`, `above-below-ma`. Kx7sy1Evczk #18/#19 PARTIAL verdicts are really "broken right now" |
| `ffr.json` is monthly `FEDFUNDS` | 868 monthly rows, last 2026-10-01 = 3.88 | Monthly averages can't give exact hike dates. FRED `DFEDTARU` (**verified**, keyless CSV) gives them: first hikes 2015-12-16, 2022-03-17, 2026-09-17. September midterm hikes 2018-09-27, 2022-09-22, 2026-09-17. The 2026 hike is both the first hike of the cycle and the September midterm hike |
| Equity history starts 2016-09-14 | `data/raw/{tsla,aapl}/daily.json` first row 2016-09-14 | Tesla (2010) and Apple (1980) IPO comparisons in ixMSi_KX89s and j-JVi02_C88 |
| `ytd-roi` "midterm" preset uses `(y-2014) % 4 === 0` | `src/components/YtdRoiChart.tsx:64` | For BTC it also matches 2010 (JS `-4 % 4 === -0`, which `=== 0` treats as equal), a partial year from 2010-08-18. Check whether 2010 should be excluded before adding an average line |

---

## 1. Video list

| Date | Title | Video id | Thesis |
|---|---|---|---|
| 2026-11-11 | Bitcoin Falls Below the 50W Moving Average | j-JVi02_C88 | Six red weeks and a close under the 50W SMA confirm the September breakout was a fake-out. 2026 reads like a 2018/2019 mix, so he expects weakness into the 9 Dec FOMC. |
| 2026-11-12 | Bitcoin Q4 Dump Came Just the Same | QcJlPjcOZjw | Sweeping the May high was a fake-out. The usual midterm Q4 dump is arriving on the same lag after a September hike as in 2018 and 2022, with realized price (~$54k) the target. |
| 2026-11-13 | Bitcoin Drops Below $70k | 7XTLBzDzOHA | BTC is testing the 200W SMA in Q4 of a midterm year. Fake-outs in 2015 and 2020 ran ~30% below it before bottoming, and he wants on-chain indicators to reset. |
| 2026-11-14 | Bitcoin: The Capitulation Spiral | hj5ySVDYASI | BTC is under the 200W SMA in a capitulation spiral like those after the 2015 and 2020 fake-outs. Rate-hike, IPO, on-chain and whale analogues all say the Q4 low isn't in yet. |
| 2026-11-16 | Bitcoin: Dubious Speculation | HcruM-mYz5E | The bear is near its end in time but not in price. Two paths: a fast capitulation candle, or a relief rally and then a low near the December FOMC. |
| 2026-11-17 | Stock Market: The Breakdown Continues | G71pimAYMm4 | SPX/NDX are in the late-midterm correction and tracking 2018, which bottomed 25 Dec. Rising long-end yields and metals still falling support more downside. |
| 2026-11-18 | Bitcoin: The Bull's Dilemma | HNuV6mayKmk | Bulls want a new bull without the usual reset. Stablecoin cap, COIN/MSTR, equities and metals are all breaking summer lows. BTC/gold ≈ 10 (~$38k) is a possible target. |
| 2026-11-19 | The Anthropic IPO | ixMSi_KX89s | Mega-IPOs surge, then drop ~50%. BTC is tracking its path into the SpaceX IPO, which points to a local low around the 9 Dec FOMC. |
| 2026-11-20 | Bitcoin Drops Below $60k | 6EpZVnKKrOE | Losing $60k is normal Q4-midterm behaviour. Every analogue (bear length, gold-first, rate hikes, shutdowns, on-chain) allows the low 50s or even 30–40k. |
| 2026-11-21 | Bitcoin: The Lower Low | ZNy4XdW59dc | The ~$55k lower low came on almost the same date as 2018's capitulation. Levels to watch are realized price and then balanced price (~$37.3k), with the low expected by mid-January. |
| 2026-11-24 | Bitcoin: The Weight of History | L62dFZxfjEk | A Q4-midterm lower low is the historical norm. Precedents (realized price, hike studies, metals first, whales, social) keep the window of weakness open 4–8 more weeks. |
| 2026-11-25 | Bitcoin and the Realized Price | mPDwkBYWJo8 | Every bear market, including 2019–20's apathetic top, went below realized price (~$53.2k). He expects this one to as well, with metals needing to bottom first. |
| 2026-11-26 | The Stock Market's Q4 Reckoning | o33qsiVAT1U | The SPX/NDX sell-off is the midterm Q4 correction and tracks 2018. A 20% drop puts SPX near 6,000, possibly bleeding into the next FOMC. |
| 2026-11-26 | A Bitcoin Thanksgiving | q0KSyXCVBr8 | In midterm years BTC usually drifts lower after Thanksgiving and finds its low later in Q4 or early the next year. He doesn't expect a durable bounce until 2027. |
| 2026-11-27 | Bitcoin: Dubious Speculation | Ta3ZE0k3XgA | Drawdown depth, bear length and the post-hike path are all within norms. He expects a final low around peak Fed hawkishness (9 Dec FOMC), with the window open to mid-January. |
| 2026-11-28 | Ethereum: Dubious Speculation | MNuNpDbFXjI | Tight policy bleeds ETH/BTC. ETH tracks the average post-hike and midterm paths, with 4–6 more weeks of weakness before 2027 turns bullish. |
| 2026-11-29 | DXY to Head Higher | 1hKTd6hW33g | DXY (104) heads for 105–107 resistance as inflation forces hikes. Risk assets recover once DXY tops, near the end of the hiking cycle. |
| 2026-11-29 | Gold: Dubious Speculation | 81PqhlATQSo | Gold (~3,600, −38%) is held back by sticky inflation, hikes and a 2018-style dollar. He still leans to new highs before 2030; failing to reclaim the monthly BMSB is the bear case. |
| 2026-11-30 | How I Navigate the Markets | Kx7sy1Evczk | A tour of ITC's lesser-known tools. The bear case rests on no whale spike, on-chain risk above 0.1, social apathy and global net liquidity down ~$5T since 2021. |
| 2026-12-01 | Bitcoin and Thematic ETFs | kSEUoL-VPI4 | Thematic ETFs launch near the end of outperformance, as QQQ did in 1999. BTC/SPX since the spot-ETF launch is following that script, and ETF outflows into IPOs are a headwind. |

---

## 2. Charts Burrito already covers (YES matches, deduped)

| Generic chart | Slug | # videos | Video ids |
|---|---|---|---|
| Price chart (crypto, equities, indices) incl. 50W/200W/BMSB overlays | `price` | 12 | 1hKTd6hW33g, 6EpZVnKKrOE, 7XTLBzDzOHA, G71pimAYMm4, HNuV6mayKmk, HcruM-mYz5E, L62dFZxfjEk, MNuNpDbFXjI, Ta3ZE0k3XgA, ZNy4XdW59dc, hj5ySVDYASI, ixMSi_KX89s |
| Calendar-year ROI overlay (2026 vs 2018, 2015/2019, midterm preset) | `ytd-roi` | 10 | 7XTLBzDzOHA, G71pimAYMm4, HNuV6mayKmk, HcruM-mYz5E, L62dFZxfjEk, Ta3ZE0k3XgA, ZNy4XdW59dc, hj5ySVDYASI, ixMSi_KX89s, o33qsiVAT1U |
| Drawdown from ATH (BTC, ETH, SPX, NDX) | `price-drawdown-ath` | 6 | 6EpZVnKKrOE, G71pimAYMm4, MNuNpDbFXjI, Ta3ZE0k3XgA, ZNy4XdW59dc, hj5ySVDYASI |
| MVRV Z-score | `mvrv-z-score` | 4 | 6EpZVnKKrOE, 7XTLBzDzOHA, HNuV6mayKmk, hj5ySVDYASI |
| RSI 14d (incl. "divergence" dismissals) | `rsi` | 4 | 6EpZVnKKrOE, Kx7sy1Evczk, Ta3ZE0k3XgA, ixMSi_KX89s |
| Quarterly returns (midterm Q4) | `quarterly-returns` | 3 | 7XTLBzDzOHA, Kx7sy1Evczk, kSEUoL-VPI4 |
| ROI after cycle peak | `roi-after-cycle-peak` | 3 | 6EpZVnKKrOE, 7XTLBzDzOHA, HNuV6mayKmk |
| Price ÷ realized price | `mvrv` | 2 | ZNy4XdW59dc, mPDwkBYWJo8 |
| Ratio vs benchmark (BTC/SPX, ETH/BTC) | `vs-benchmark` | 2 | Kx7sy1Evczk, MNuNpDbFXjI |
| MACD | `moving-average-convergence-divergence` | 2 | 6EpZVnKKrOE, Ta3ZE0k3XgA |
| BTC vs DXY | `btc-vs-dxy` | 1 | 1hKTd6hW33g |
| Volume | `volume` | 1 | 7XTLBzDzOHA (BTC volume is 0 since 2026-07-02, see data health) |
| Price vs 200D SMA | `golden-death-crosses` (also `mayer`) | 1 | hj5ySVDYASI |
| Risk metric / log-regression bands | `risk` (+ `risk-levels`) | 1 | Kx7sy1Evczk |
| Quantile regression fan | `asymmetric-quantile-regression-fan` | 1 | Kx7sy1Evczk |
| ROI after cycle bottom | `roi-after-cycle-bottom` | 1 | Kx7sy1Evczk |
| ROI after halving | `roi-after-halving` | 1 | Kx7sy1Evczk |
| Best day to DCA | `best-day-to-dca` | 1 | Kx7sy1Evczk |
| Total crypto mcap + trendline | `market-cap-logarithmic-regression` | 1 | Kx7sy1Evczk (distorted after 2026-09-14) |
| CPI / core CPI YoY | `inflation-yoy` | 1 | 81PqhlATQSo |
| Fed funds rate | `fed-funds-rate` | 1 | 81PqhlATQSo |
| No alt rotation after apathetic top | `altcoin-season-index` | 1 | j-JVi02_C88 (stale since 2026-09-14) |

---

## 3. Gap matrix (deduped)

Sorted by # videos (desc), then effort (asc). Rows whose blocker is paid data point to §4. Video ids are listed in date order, with one representative timestamp.

| Gap | Status | # | Video ids (rep. timestamp) | What exactly Ben shows | Data needed & free source | Effort | Suggested implementation |
|---|---|---|---|---|---|---|---|
| Gold & silver as assets (price, YTD, risk, BMSB, drawdown, lower-low structure) | NO | 14 | 7XTLBzDzOHA, QcJlPjcOZjw, hj5ySVDYASI, G71pimAYMm4, HNuV6mayKmk, 6EpZVnKKrOE, ZNy4XdW59dc, L62dFZxfjEk, mPDwkBYWJo8, o33qsiVAT1U, Ta3ZE0k3XgA, 1hKTd6hW33g, 81PqhlATQSo, Kx7sy1Evczk (81PqhlATQSo 05:08) | Gold/silver daily and weekly with Q1/summer/Q4 lows. Gold monthly 20M SMA/21M EMA. Gold YTD vs midterm average back to the 1960s. Gold risk 0.4, risk-levels → ~3,000. Monthly RSI ~95. Silver range with a 50W sweep | Yahoo `GC=F`, `SI=F` daily from 2000-08/09 (**verified**). The existing Yahoo path in `scripts/lib/equityData.ts` works, but use `period1/period2` as `fetch-external.ts` does for DXY, because `range=max` returns monthly bars. Pre-2000 monthly gold: World Bank Pink Sheet. FRED `GOLDAMGBD228NLBM` is gone (**verified**: HTML, not CSV) | M | Add `gold`, `silver` to `scripts/lib/assets.ts` as a new `AssetClass` `"commodity"` (or reuse `INDEX` with `benchmark: "spx"`), `price: {kind:"yahoo", symbol:"GC=F"}`, suite `full`. That unlocks `price`, `ytd-roi`, `risk`, `risk-levels`, `price-drawdown-ath`, `rsi` with no new chart code |
| Fed rate-hike event studies: ROI after the first hike of a cycle, and after a September midterm-year hike, with average (BTC, ETH, SPX) | NO | 13 | j-JVi02_C88, QcJlPjcOZjw, 7XTLBzDzOHA, hj5ySVDYASI, HcruM-mYz5E, G71pimAYMm4, HNuV6mayKmk, 6EpZVnKKrOE, ZNy4XdW59dc, L62dFZxfjEk, Ta3ZE0k3XgA, MNuNpDbFXjI, Kx7sy1Evczk (hj5ySVDYASI 02:05) | Day-indexed ROI from each first hike (Dec 2015, Mar 2022, Sep 2026) and each September midterm hike (Sep 2018, Sep 2022, Sep 2026), average of prior cases, "today is day 59 vs average low day 94" marker. ETH version. G71pimAYMm4 adds SPX after a re-hike following a pause (Mar 1997). First-hike study appears in 13 videos, September study in 12 | FRED `DFEDTARU` (2008+) and `DFEDTAR` (1982–2008), **verified** keyless CSV. Dates listed in the data-health table. **IN REPO**: BTC/SPX closes `data/raw/btc`, `data/raw/spx`. ETH Dec 2015 anchor needs `data/raw/onchain/eth.json` `PriceUSD` (ETH OHLC starts 2017-08-17) | M | Add `"fed-target-upper": "DFEDTARU"` to `SERIES` in `scripts/fetch-fred.ts`. New `eventWindowRoi(rows, dates, {pre, post, normDay})` in `scripts/lib/metrics.ts`, generalising `eventRoiByDate`, which is forward-only and truncates at the next event. Emit `rateHikes: {firstHike, septMidterm}` into `data/metrics/<asset>/event-roi.json`. New slugs `roi-after-first-rate-hike`, `roi-after-september-midterm-hike` rendered with `days-axis` (`DaysAxisChart`) plus average/±1σ series |
| Average line, ±1σ band and "today" marker on overlay charts | PARTIAL `ytd-roi` | 13 | j-JVi02_C88, QcJlPjcOZjw, 7XTLBzDzOHA, hj5ySVDYASI, HcruM-mYz5E, G71pimAYMm4, HNuV6mayKmk, 6EpZVnKKrOE, q0KSyXCVBr8, Ta3ZE0k3XgA, MNuNpDbFXjI, 81PqhlATQSo, Kx7sy1Evczk (j-JVi02_C88 11:15) | Mean of 2014/2018/2022 YTD paths with a ±1σ envelope, 2026 overlaid. Kx7sy1Evczk #8 adds an average of prior cycle-peak paths on `roi-after-cycle-peak` | **IN REPO**: `data/metrics/<asset>/ytd-roi.json` (per-year `{md, pct}`), `event-roi.json` `peaks` | S | In `YtdRoiChart.tsx`, compute the mean and σ by `md` over the selected years excluding the current year. Draw the band as two dashed lines and the today marker as a vertical line. Add the same `average` series option to `days-axis` for `roi-after-cycle-peak` |
| Realized price line on BTC price, with below-RP periods shaded | PARTIAL `mvrv` | 11 | QcJlPjcOZjw, 7XTLBzDzOHA, hj5ySVDYASI, HcruM-mYz5E, HNuV6mayKmk, 6EpZVnKKrOE, ZNy4XdW59dc, L62dFZxfjEk, mPDwkBYWJo8, Ta3ZE0k3XgA, MNuNpDbFXjI (mPDwkBYWJo8 00:33) | BTC log price with the realized price line 2011–2026, walking through every break below it (Aug 2011, 2014, Nov 19 2018, Mar 2020, 2022). RP ≈ $53.16k | **IN REPO**: `data/metrics/onchain-btc.json` `rcap / splyCur`. On 2026-11-30 that is 1,064,327,103,304 / 20,119,435 = $52.9k (**verified**). Coin Metrics `CapRealUSD` itself is forbidden on the free tier (**verified**), so keep deriving it from `CapMVRVCur` | S | Add `"realized"` to `OverlayKey` in `PriceChart.tsx` for btc. New slug `realized-price` (scope btc) via `multi-series`: price, RP, and markers where price crosses RP |
| Event markers on price/YTD charts (FOMC meetings, midterm election day, IPO, shutdown) | NO | 10 | j-JVi02_C88, QcJlPjcOZjw, hj5ySVDYASI, HcruM-mYz5E, HNuV6mayKmk, ixMSi_KX89s, 6EpZVnKKrOE, o33qsiVAT1U, q0KSyXCVBr8, 7XTLBzDzOHA (o33qsiVAT1U 08:09) | 2018 low after the 19 Dec FOMC. Next FOMC 9 Dec 2026. Final capitulation after each midterm election. Anniversary crash dates | Hand-kept lists: FOMC calendar (federalreserve.gov), elections 2014-11-04, 2018-11-06, 2022-11-08, 2026-11-03 | S | New `scripts/lib/eventDates.ts` (FOMC, ELECTIONS, IPOS, SHUTDOWNS). Add a `markers` prop to `PriceChart` (`MultiSeriesChart` already renders `ChartMarker[]`, see `qt-ending-bear-markets`) |
| BTC (and SPX/NDX, ETF flows) ROI into/after a mega-IPO | NO | 9 | j-JVi02_C88, QcJlPjcOZjw, hj5ySVDYASI, HcruM-mYz5E, HNuV6mayKmk, ixMSi_KX89s, 6EpZVnKKrOE, ZNy4XdW59dc, kSEUoL-VPI4 (ixMSi_KX89s 08:51) | BTC normalised to IPO day, −30…+30 d (SpaceX vs Anthropic). BTC low ~18–20 days after SpaceX. Nasdaq up on both IPO days | IPO list: SpaceX first trade 2026-06-12 (`data/raw/spcx` first row; Ben says 11 June, the pricing day), Anthropic 2026-11-19. **IN REPO**: btc, ndx, ixic, spx closes | S (after the event engine) | Slug `roi-around-ipo` (scope global), using `eventWindowRoi` with `pre: 60, post: 90`, series per asset and per IPO |
| On-chain risk composite (0–1, toggleable inputs) | NO | 8 | 7XTLBzDzOHA, hj5ySVDYASI, QcJlPjcOZjw, HNuV6mayKmk, 6EpZVnKKrOE, ZNy4XdW59dc, L62dFZxfjEk, Kx7sy1Evczk (HNuV6mayKmk 32:28) | Average of normalised Puell, MVRV, MVRV-Z, fees, terminal price, MCap/Thermo, MinerCap/Thermo (RHODL and supply-in-profit optional). Lows below 0.1; now 0.149–0.21 across videos | **IN REPO**: `onchain-btc.json` `mvrv, mvrvZ, nupl, puell, mctc, rctc, feesUsd`. Terminal price, RHODL, miner-cap and supply-in-profit are not free with full history (§4) | M | Compute in `scripts/compute-onchain.ts`: per-indicator expanding-window percentile (no look-ahead), averaged, written as `onchainRisk`. Slug `onchain-risk` (btc) rendered as `risk-colored` (`RiskColoredPrice`) plus a `metric` panel with a 0.1 threshold |
| Balanced / terminal price, price ÷ balanced price | NO | 7 | QcJlPjcOZjw, hj5ySVDYASI, HNuV6mayKmk, ZNy4XdW59dc, mPDwkBYWJo8, MNuNpDbFXjI, 6EpZVnKKrOE (ZNy4XdW59dc 11:18) | Balanced ≈ $37.3–37.7k, the 2018–19 low near balanced, price/balanced undershoot shrinking per cycle | Needs CDD history. Not on Coin Metrics free tier. BGeometrics gives only 2022-12 onward (§4) | L | See §4 |
| Cycle-analogue overlay at arbitrary anchors (fake-out episodes, 2019–20 vs now, 2018 vs 2026 with 50W, gold 1970s, 2019 vs 2025) | PARTIAL `price` | 7 | j-JVi02_C88, QcJlPjcOZjw, 7XTLBzDzOHA, 6EpZVnKKrOE, L62dFZxfjEk, mPDwkBYWJo8, 81PqhlATQSo (7XTLBzDzOHA 02:04) | 2015, 2020 and Mar-2022 fake-outs above a prior high or the 50W, aligned. 2018 vs 2026 relative to the 50W. Swept-low analogues | **IN REPO**: `data/raw/btc` and `data/metrics/btc/daily.json` (`sma50w`, `sma200w`) | M | Hard-code named episode anchors in `eventDates.ts` and reuse `eventWindowRoi` for slug `fake-out-analogues` (S). A user-picked anchor UI is M |
| Cycle stats table: peak→trough weeks, max drawdown per cycle and step change, per-line max DD / day-of-low | PARTIAL `roi-after-cycle-peak`, `price-drawdown-ath` | 6 | 7XTLBzDzOHA, 6EpZVnKKrOE, o33qsiVAT1U, q0KSyXCVBr8, Ta3ZE0k3XgA, MNuNpDbFXjI (Ta3ZE0k3XgA 11:13) | Bears of 59/52/54 weeks vs 59 now. Max DD 94→87→84→77 vs 56 now. Current-cycle day counter (day 403 vs 406). Midterm Q4 DD per year | **IN REPO**: peaks and bottoms already detected for `event-roi.json` (`computeAsset.ts:420-423`) | S | New block kind `table` or reuse `CategoryBars`. Slug `cycle-drawdown-stats` (scope asset), plus a stats row under `days-axis` charts |
| Metals bottom before BTC/stocks (lead/lag) | NO | 6 | G71pimAYMm4, HNuV6mayKmk, 6EpZVnKKrOE, ZNy4XdW59dc, L62dFZxfjEk, mPDwkBYWJo8 (HNuV6mayKmk 17:31) | Gold low late Sep 2022 → BTC Nov 2022. Aug 2018 → Dec 2018. Oct 2008 → SPX Mar 2009 | Gold row above. **IN REPO**: btc, spx | S (after gold) | Slug `metals-lead-lag` (global): table of yearly lows by asset with gap in days, plus a rebased overlay of gold/BTC/SPX for each midterm year |
| Midterm / 4-year-cycle filter for quarterly and monthly returns, with cycle-low markers | PARTIAL `quarterly-returns`, `historical-monthly-average-roi`, `ytd-roi` | 6 | QcJlPjcOZjw, 7XTLBzDzOHA, HNuV6mayKmk, 6EpZVnKKrOE, ZNy4XdW59dc, L62dFZxfjEk (7XTLBzDzOHA 12:48) | Average Q4 and November of midterm years. H1/H2 split ("buy July 1"). Years labelled by cycle phase with each cycle's low marked | **IN REPO**: `monthly-returns.json`, `ytd-roi.json` | S | Add a preset/filter row (reuse `PRESET_GROUPS` from `YtdRoiChart`) to `PeriodHeatmap`/`MonthlyHeatmap`, plus an "average of filtered years" row |
| Weekly candles, consecutive red-week streak, 1-week/2-week % change | NO | 5 | j-JVi02_C88, 7XTLBzDzOHA, hj5ySVDYASI, HcruM-mYz5E, Ta3ZE0k3XgA (j-JVi02_C88 14:18) | Weekly candles vs 50W. "No 6 red weeks in a bull." Mar 2022 had 8–9. Capitulation candles of −40% (2015) and −50% (2020) | **IN REPO**: `data/raw/btc/daily.json`. Since 2026-07-02 it is close-only, so weekly O/H/L comes from daily closes | M | Weekly resample in `computeAsset.ts` → `weekly.json`. Candlestick mode in `PriceChart` (lightweight-charts `CandlestickSeries`). Slug `weekly-streaks` (asset) with a streak histogram and a rolling 1w/2w return metric |
| Standalone DXY (price, MAs, levels, YTD, drawdown) | PARTIAL `btc-vs-dxy` | 5 | G71pimAYMm4, HNuV6mayKmk, o33qsiVAT1U, 1hKTd6hW33g, 81PqhlATQSo (1hKTd6hW33g 00:31) | DXY 99.6 → 104, levels 103 / 105–107, 2026 vs 2018 basing | **IN REPO**: `data/raw/dxy/daily.json` 1971-01-04 → 2026-11-30 (**verified**) | S | Add `dxy` to `scripts/lib/assets.ts` as `INDEX` (`price: {kind:"yahoo", symbol:"DX-Y.NYB"}`) so it gets `price`, `ytd-roi`, `price-drawdown-ath`, `risk` |
| BTC around US government shutdowns (avg of 7) | NO | 5 | HNuV6mayKmk, ixMSi_KX89s, 6EpZVnKKrOE, ZNy4XdW59dc, Kx7sy1Evczk (HNuV6mayKmk 26:16) | BTC −30…+N days around each shutdown, average (~−20%) vs 2026 (−10%) | Hand list: 2013-10-01, 2018-01-20, 2018-02-09, 2018-12-22, 2025-10-01, plus the two 2026 dates (not in the findings; confirm). HNuV6mayKmk says "Dec 2013", but the 2013 shutdown began 1 Oct | S (after engine) | Slug `roi-around-government-shutdown` via `eventWindowRoi` |
| Drawdown from a chosen or local peak | PARTIAL `price-drawdown-ath` | 5 | G71pimAYMm4, o33qsiVAT1U, Ta3ZE0k3XgA, MNuNpDbFXjI, 81PqhlATQSo (MNuNpDbFXjI 11:13) | ETH −75% from the mid-2019 high. BTC −71% from Jun 2019. SPX −10%/−20% price levels | **IN REPO**: daily closes | S | Add a "from 52-week high" series and −10/−20% price-level lines to `price-drawdown-ath` |
| Swing-low markers and weeks between lows | NO | 5 | 6EpZVnKKrOE, ZNy4XdW59dc, L62dFZxfjEk, q0KSyXCVBr8, MNuNpDbFXjI (MNuNpDbFXjI 12:44) | Feb/summer/Q4 lows marked. June→Nov 2022 retest was 21–23 weeks, 2026 is 22–25 | **IN REPO**: daily closes | M | Pivot detection (N-bar or % zigzag) in `metrics.ts`, rendered as `PriceChart` markers, plus a "weeks since last major low" stat tile |
| Market-implied Fed path (FedWatch) | NO | 5 | j-JVi02_C88, HNuV6mayKmk, ZNy4XdW59dc, o33qsiVAT1U, 81PqhlATQSo (ZNy4XdW59dc 07:11) | Hike probabilities per meeting (Dec 9, Jan 27, Apr 28) | See §4 (Yahoo ZQ strip substitute) | M | See §4 |
| Aggregate stablecoin market cap with levels | PARTIAL `stablecoin-supply` | 4 | j-JVi02_C88, HNuV6mayKmk, 6EpZVnKKrOE, L62dFZxfjEk (HNuV6mayKmk 08:11) | Total stablecoin cap: Feb and Jul lows ~$305B, breakdown to $293B | **IN REPO**: `data/raw/mcap/{usdt,usdc,dai}.json` (current to 2026-11-30). Their sum is ~$245B, so coverage is incomplete. DefiLlama `stablecoins.llama.fi/stablecoincharts/all` (free) has the full aggregate | S | Emit `stables` from the existing loop in `scripts/compute-assets.ts` (line ~289) into `mcap-aggregates.json`. New slug `stablecoin-market-cap` (global) |
| USDT/stablecoin dominance and BTC dominance ex-stablecoins | PARTIAL `dominance` | 4 | j-JVi02_C88, HNuV6mayKmk, L62dFZxfjEk, MNuNpDbFXjI (j-JVi02_C88 16:18) | BTC.D ex-stables at the highest since summer 2025. USDT.D rising | **IN REPO**: same loop. The dominance step at 2026-09-15 (staleness) must be fixed first or the series is misleading | S | Add `usdtDom`, `stableDom`, `btcDomExStables` to `mcap-aggregates.json` and series toggles to the `dominance` case in `chartSpec.ts` |
| Presidential-term overlay (from inauguration, 4-year axis) | NO (PARTIAL `ytd-roi`) | 4 | HNuV6mayKmk, o33qsiVAT1U, 1hKTd6hW33g, Kx7sy1Evczk (o33qsiVAT1U 03:34) | SPX/NDX/DXY in Trump term 2 vs term 1, days since inauguration | **IN REPO**: spx (1975+), ndx (1996+), ixic (1984+), dxy (1971+). Inauguration dates are a static list | S (after engine) | Slug `presidential-term-roi` (asset scope, equities, indices and DXY), `eventWindowRoi` with `post: 1461` |
| Fed funds with hike/cut markers and an asset overlay | PARTIAL `fed-funds-rate` | 4 | G71pimAYMm4, mPDwkBYWJo8, 1hKTd6hW33g, 81PqhlATQSo (G71pimAYMm4 05:09) | FFR 1994–2000 with the Mar 1997 re-hike against SPX. 2019 vs 2025 rate cuts. DXY overlay | **IN REPO**: `ffr.json`, spx, dxy. Hike dates from `DFEDTARU` | S | In the `fed-funds-rate` case, add `markers` from target changes and an optional left-axis SPX/BTC/DXY series |
| Fed SEP dot-plot median vs realized | NO | 4 | j-JVi02_C88, 7XTLBzDzOHA, ZNy4XdW59dc, Ta3ZE0k3XgA (ZNy4XdW59dc 07:11) | Dec 2018 SEP projected 2 hikes in 2019, 0 delivered | FRED `FEDTARMD` (**verified**) holds the latest vintage only (2026–2029). Past dot plots need ALFRED vintages (`realtime_start`) | M | `fetch-fred.ts` ALFRED vintage pull. Slug `fed-projections-vs-realized` |
| Spot BTC ETF holdings and daily flows (incl. flows into IPOs) | NO | 4 | ixMSi_KX89s, 6EpZVnKKrOE, Kx7sy1Evczk, kSEUoL-VPI4 (kSEUoL-VPI4 08:45) | Aggregate holdings peaked Oct 2025 with lower highs since. Daily flow table (−$306M, −$239M …). Cumulative flows aligned to IPO dates | Farside (HTML scrape) or SoSoValue API (free key). Neither is in the repo | L | `scripts/fetch-etf-flows.ts` → `data/raw/etf-flows.json`. Slugs `etf-flows` (btc) and an `etf` series option in `roi-around-ipo` |
| COIN and MSTR as equities | NO | 4 | j-JVi02_C88, G71pimAYMm4, HNuV6mayKmk, ixMSi_KX89s (HNuV6mayKmk 12:23) | Lower lows vs Feb/summer. MSTR counter-trend-rally template. COIN IPO path | Yahoo `COIN` (2021-04+), `MSTR` (1998+), **verified** | S | Two `EQUITY` entries in `scripts/lib/assets.ts`. Use full history (not the 2016-09-14 window) |
| Silver-vs-BTC bull-market overlay | NO | 4 | 7XTLBzDzOHA, ZNy4XdW59dc, mPDwkBYWJo8, HNuV6mayKmk (ZNy4XdW59dc 09:13) | Silver $17→$120 vs BTC $15k→$126k on one chart. Silver 2011 fractal mapped onto BTC | Silver row above | S (after silver) | Slug `silver-vs-btc` via `multi-series` with dual axis, or `eventWindowRoi` with anchors at each bull's low |
| Arbitrary pair ratio and arbitrary-window rebased overlay | PARTIAL `vs-benchmark` | 4 | QcJlPjcOZjw, MNuNpDbFXjI, Kx7sy1Evczk, kSEUoL-VPI4 (kSEUoL-VPI4 14:55) | BTC/SPCX since listing, NDX/SPX, RSP/SPX, raw ETH/BTC level (not rebased), BTC vs SPX from 2018 | **IN REPO**: btc, spcx, ndx, spx. RSP needs Yahoo `RSP` (2003+, **verified**) | M | Client-side pair picker on `vs-benchmark` (both series already ship as per-asset metrics). Add an unrebased ratio toggle |
| Social risk composite (price painted by social interest) | PARTIAL `wikipedia-page-views` | 4 | 7XTLBzDzOHA, hj5ySVDYASI, L62dFZxfjEk, Kx7sy1Evczk (L62dFZxfjEk 25:27) | 0–1 social risk at an all-time low (0.07). YouTube channel views | **IN REPO**: `data/raw/wiki/*.json` (2015-07 → 2026-11-29). Google Trends has no official API. YouTube Data API has no history (daily snapshots only) | M | Wikipedia-only `social-risk` (expanding percentile of 30d-avg views) rendered with `risk-colored` (S). Adding Trends/YouTube is L |
| BTC/gold, BTC/silver, SPX/gold ratios (+ YTD of ratio) | NO | 3 | hj5ySVDYASI, HNuV6mayKmk, Kx7sy1Evczk (HNuV6mayKmk 40:43) | BTC in ounces of gold: flag pattern, target 10 (~$38k). BTC −16.5% vs gold YTD | Gold/silver row | S (after metals) | Set `benchmark: "gold"` option, or slugs `btc-gold-ratio`, `btc-silver-ratio` via `multi-series` |
| % distance from 200W/50W SMA and follow-through after a 50W reclaim | PARTIAL `short-term-bubble-risk` | 3 | j-JVi02_C88, 7XTLBzDzOHA, hj5ySVDYASI (hj5ySVDYASI 00:33) | 2015/2020 lows ~30% below the 200W. 2019/2023 ran 30–40% above the 50W after reclaiming it vs 9–10% in 2026 | **IN REPO**: `data/metrics/btc/daily.json` `sma50w`, `sma200w` | S | Slug `sma-distance` (asset), `metric` with 50W/200W series and a −30% threshold |
| Whale activity score | NO | 3 | hj5ySVDYASI, L62dFZxfjEk, Kx7sy1Evczk | 0–1 whale score spiking to 0.8–0.9 at the 2014/2018/2022 lows | §4 | L | §4 |
| ROI around Thanksgiving (midterm years), selectable normalisation day | NO | 2 | q0KSyXCVBr8, Ta3ZE0k3XgA (q0KSyXCVBr8 01:02) | BTC/NDX −60…+90 d around Thanksgiving for 2014/2018/2022/2026. Norm at day 0/−60/−90. Average bottom ~day 48. Per-year max DD | **IN REPO**: btc, ndx, spx. Thanksgiving = 4th Thursday of November (generated) | S (after engine) | Slug `roi-around-thanksgiving`. `normDay` is a client toggle over precomputed raw closes |
| 100D and 200D SMA on the price chart | PARTIAL `golden-death-crosses` | 2 | QcJlPjcOZjw, 7XTLBzDzOHA (QcJlPjcOZjw 01:02) | 50/100/200D "bottom calls". 200D on the weekly chart | **IN REPO**: closes | S | Add `sma100d`/`sma200d` overlays to `PriceChart` `OVERLAYS` and a 100D line to `golden-death-crosses` |
| Weekly volume / capitulation volume | PARTIAL `volume` | 2 | 7XTLBzDzOHA, HcruM-mYz5E (7XTLBzDzOHA 02:34) | High-volume capitulation weeks | BTC `volumeUsd` is 0 since 2026-07-02. Coin Metrics `volume_reported_spot_usd_1d` is free (**verified**) | S | Backfill volume from Coin Metrics in `update.ts`. Add a weekly aggregation toggle to `volume` |
| Day-of-month pivot markers (21st highs, mid-month lows) | PARTIAL `average-daily-returns` | 2 | HcruM-mYz5E, ixMSi_KX89s (ixMSi_KX89s 07:18) | 21 Jul/Sep/Oct local highs. Mid-month lows | **IN REPO**: closes | S | Recent-window option on `average-daily-returns` plus day-of-month markers on `PriceChart` |
| Global net liquidity (± DXY overlay) | PARTIAL `fed-liquidity` | 2 | 1hKTd6hW33g, Kx7sy1Evczk (Kx7sy1Evczk 13:49) | CB balance sheets in USD minus TGA/RRP, down ~$5T since 2021 | FRED `WALCL` (in `fed-assets.json`), `RRPONTSYD` (in `on-rrp.json`), plus new `WTREGEN`, `ECBASSETSW`, `JPNASSETS`, `DEXUSEU`, `DEXJPUS` (all **verified** on FRED). PBoC/BoE not on FRED | M | Add the series to `SERIES`. Slug `global-net-liquidity` (global) with an optional BTC/DXY overlay |
| Liquidity risk composite | NO | 2 | ZNy4XdW59dc, Kx7sy1Evczk (ZNy4XdW59dc 06:10) | 0–1 liquidity risk, tight since 2022 | **IN REPO**: `nfci`, `dxy`, `on-rrp`, `fed-assets`. FRED `BAMLH0A0HYM2` only has 2023-12 onward (**verified**), so it can't be a long-history input | M (after net liquidity) | Slug `liquidity-risk`: percentile-average of NFCI, DXY 1y change, and net-liquidity 1y change |
| Energy / crude and BTC vs energy | NO | 2 | G71pimAYMm4, hj5ySVDYASI (hj5ySVDYASI 11:18) | BTC −48% vs energy YTD. Energy pushing yields up | FRED `DCOILWTICO` (1986+, **verified**), Yahoo `CL=F`, `XLE` | S | `wti` index asset (Yahoo `CL=F`) or a FRED series plus slug `btc-vs-oil` |
| Recession shading and a business-cycle composite | NO | 2 | ixMSi_KX89s, Kx7sy1Evczk (Kx7sy1Evczk 17:54) | Composite since the 1970s with recessions shaded. Apple 1982 recession | FRED `USREC` (**verified**) plus in-repo `unrate`, `t10y2y`, `sentiment`, `payems` | S (shading) / M (composite) | Add `usrec` to `SERIES`. Background bands on macro and long equity charts |
| Forward returns after MA-cross events (metric analyzer) | NO | 2 | j-JVi02_C88, Kx7sy1Evczk (Kx7sy1Evczk 22:30) | Every cross below the 20W/200W with +1d/1w/1m/3m/1y returns | **IN REPO**: `daily.json` SMAs | M | Slug `ma-cross-forward-returns` (asset): table of events with forward returns, built on `eventWindowRoi` |
| Calendar-year % change / yearly candles for a ratio | PARTIAL `vs-benchmark` | 2 | hj5ySVDYASI, kSEUoL-VPI4 (kSEUoL-VPI4 04:07) | BTC/SPX +79% (2024), −19.5% (2025), −35.5% (2026 YTD). NDX/SPX 1999 +69% then three red years | **IN REPO**: btc, spx, ndx | S | Yearly-return bars of the ratio under `vs-benchmark` via `CategoryBars` |
| Equity IPO-path overlay with full listing history | PARTIAL `roi-after-inception-comparison` | 2 | j-JVi02_C88, ixMSi_KX89s (ixMSi_KX89s 03:36) | SPCX vs TSLA (2010), COIN, RIVN, AAPL (1980) aligned at listing | Yahoo full history (TSLA 2010-06-29, AAPL 1980-12-12). Repo data starts 2016-09-14 | M | Re-backfill equities with full history. Equity variant of `roi-after-inception-comparison`. Add `rivn` |
| Mcap ratios: altcoin mcap / BTC mcap, ETH mcap / BTC mcap | PARTIAL `altcoin-market-capitalizations` | 2 | HNuV6mayKmk, MNuNpDbFXjI (HNuV6mayKmk 38:37) | Alt/BTC ratio with the 0.25 alt-season floor and a USDC toggle. ETH/BTC mcap range | **IN REPO**: `mcap-aggregates.json` `alt`, `btcDom`, `ethDom` (distorted after 2026-09-14) | S | Add ratio series to `altcoin-market-capitalizations` |
| ISM manufacturing PMI vs BTC | NO | 2 | Kx7sy1Evczk, Ta3ZE0k3XgA | ISM up while BTC fell (2014, 2026) | §4 | M | §4 |
| Supply in profit / loss | NO | 2 | 6EpZVnKKrOE, Kx7sy1Evczk | % supply in profit vs loss crossing (summer 2026, now; 2022) | §4 | L | §4 |
| PCE / core PCE YoY | PARTIAL `inflation-yoy` | 1 | 81PqhlATQSo (01:01) | PCE moving up | FRED `PCEPI` (**verified**), `PCEPILFE` | S | Add to `SERIES` and two series in `inflation-yoy` |
| 10Y Treasury yield level (+ NDX overlay) | NO | 1 | G71pimAYMm4 (04:08) | 10Y turning down at market lows | FRED `DGS10` (**verified**) | S | Add `dgs10`. Slug `ten-year-yield` with optional NDX/SPX overlay |
| CPI YoY overlaid on an asset | PARTIAL `inflation-yoy` | 1 | 81PqhlATQSo (09:13) | 1970s inflation waves on gold | **IN REPO**: `cpi.json` plus gold | S (after gold) | Optional asset overlay on `inflation-yoy` |
| BTC / M1 | NO | 1 | Kx7sy1Evczk (23:31) | BTC price ÷ M1 | **IN REPO**: `data/raw/fred/m1.json` | S | Slug `btc-vs-m1` (btc) |
| JOLTS openings ÷ unemployed | NO | 1 | Kx7sy1Evczk (25:03) | Powell's labour-tightness ratio | FRED `JTSJOL`, `UNEMPLOY` (**verified**) | S | Third series on `employment` |
| BTC ÷ USDT dominance | NO | 1 | HNuV6mayKmk (04:35) | Weekly BTC/USD ÷ USDT.D vs Nov 2018, 2020, Mar 2022 | **IN REPO**: `mcap/usdt.json`, `mcap-aggregates.total` | S | Series on the `dominance` page once `usdtDom` exists |
| Running ROI bear-low level and per-cycle overlay | PARTIAL `running-roi` | 1 | Kx7sy1Evczk (03:06) | Bear lows at one specific 1y-ROI level | **IN REPO**: `daily.json` `roi1y` | S | Threshold line at the historical bear-low median |
| Bear-market checklist | NO | 1 | mPDwkBYWJo8 (08:13) | Below RP, MVRV < 1, risk < x … | **IN REPO** metrics | S | Dashboard tile set (`StatTile`) |
| QQQ-launch analogue / ETF-launch marker | NO | 1 | kSEUoL-VPI4 (02:03) | QQQ from 1999 vs BTC since the Jan 2024 spot-ETF launch | Yahoo `QQQ` (1999+, **verified**) | S | `qqq` index asset plus `roi-around-event` anchor "ETF launch" |
| Monthly-timeframe BMSB and monthly RSI | PARTIAL `price`, `rsi` | 1 | 81PqhlATQSo (05:08, 07:12) | Gold 20M SMA/21M EMA. Monthly RSI 95 with divergences | **IN REPO** closes (gold needed) | M | Timeframe toggle (D/W/M) on `price` and `rsi` |
| Top-100 breadth; % above 100D/200D | PARTIAL `advance-decline-index`, `above-below-ma` | 1 | Kx7sy1Evczk (07:42–08:42) | A/D over top-100 coins. % above 100D/200D | Needs ~70 more coins (Coin Metrics `PriceUSD` is free for many) and the Binance fix | M | Extend `compute-cross.ts` thresholds to 100D/200D |
| Counter-trend rally measurement | PARTIAL `price` | 1 | o33qsiVAT1U (05:06) | Rally legs of 10%/9–10%/5% in Q4 2018 vs 3–4/7/8–9% in 2026 | **IN REPO** closes | M | Zigzag legs table (shares pivot code with swing-low markers) |
| BTC treasury holdings (gov/company/ETF) | NO | 1 | kSEUoL-VPI4 (07:14) | Combined treasury BTC topping since Oct 2025 | CoinGecko `/companies/public_treasury/bitcoin` (current snapshot only), bitcointreasuries.net (no history API) | L | Daily snapshot job to build history going forward |
| AI capex (hyperscalers) | NO | 1 | 81PqhlATQSo (01:31) | Capex roughly doubling | SEC companyfacts `PaymentsToAcquirePropertyPlantAndEquipment`. SEC pipeline exists (`data/raw/sec/shares.json`) | M | Extend `fetch-sec.ts`. Slug `ai-capex` |
| Equity sector treemap | PARTIAL `heatmap` | 1 | Kx7sy1Evczk (22:30) | Stock heatmap by sector | **IN REPO**: equity mcaps via SEC shares | M | Equity mode for `CryptoHeatmap` |
| Nasdaq futures, IPO size table, SPCX unlock calendar | NO | 1 each | ixMSi_KX89s (05:10, 00:31), Kx7sy1Evczk (26:06) | NQ up on IPO days. IPO valuation ranking. Lock-up dates | Yahoo `NQ=F`. Static tables | S | Low value; skip unless the IPO event page wants them |

Dropped as not buildable: hand-drawn trendlines and scenarios (7XTLBzDzOHA #7/#17, QcJlPjcOZjw #2/#13), inverse head-and-shoulders (HcruM-mYz5E #3), "models breaking" (L62dFZxfjEk #2, q0KSyXCVBr8 #6), and the qualitative 2018-vs-2026 regime comparison (G71pimAYMm4 #10). Drawing tools are listed in §5.

---

## 4. Not feasible for free (full history), with the closest substitute

Checked live on 2026-12-02. Coin Metrics community catalog (`catalog-v2/asset-metrics?assets=btc`) lists 31 BTC metrics. Probing the timeseries endpoint returned **forbidden** for `CapRealUSD`, `SplyActPct1yr`, `SplyAct1yr`, `AdrBal1in1MCnt` and `AdrBalUSD1MCnt`, and **"not supported"** for `CDD`. This matches the comment in `scripts/fetch-onchain.ts:8-11`. Free metrics not yet used by Burrito: `volume_reported_spot_usd_1d`, `ROI1yr`, `ROI30d`, `CapMrktEstUSD`, `PriceBTC`, and `ReferenceRateUSD` (only from 2026-11-25). Tokenised gold (`paxg`, `xaut`) has `PriceUSD` on the free tier.

BGeometrics (`bitcoin-data.com/v1/…`) serves `cdd`, `balanced-price`, `terminal-price` and `supply-profit` without a key, but only from **2022-12-02** (1,454–1,461 rows), at **10 requests/hour and 15/day**. Some metrics (`realized-price`, `sth-mvrv`) are delayed 7 days on the free tier. Its balanced price on 2026-12-01 is **$28,806.53**, against Ben's ~$37.3–37.7k, so the methodology differs.

| Item | Videos | Why not free | Closest free substitute |
|---|---|---|---|
| Balanced price, transferred price, terminal price, price ÷ balanced | QcJlPjcOZjw, hj5ySVDYASI, HNuV6mayKmk, ZNy4XdW59dc, mPDwkBYWJo8, MNuNpDbFXjI, 6EpZVnKKrOE | Needs cumulative coin-days destroyed since 2009. Not on the Coin Metrics free tier | BGeometrics 2022-12 onward (accumulate daily from now on). The full-history route is to compute CDD from a Bitcoin node / UTXO dump (L). Realized price (in repo) covers most of Ben's usage |
| Supply in profit / loss | 6EpZVnKKrOE, Kx7sy1Evczk | UTXO cost-basis data (Glassnode/CryptoQuant). `SplyAct*` forbidden | BGeometrics `supply-profit` 2022-12 onward. NUPL (`nupl` slug) as the long-history proxy |
| Whale activity score (whale tx counts, exchange inflow composition, holder cohorts) | hj5ySVDYASI, L62dFZxfjEk, Kx7sy1Evczk | `AdrBal*` balance cohorts are forbidden on Coin Metrics free. Glassnode/CryptoQuant/Whale Alert are paid | Exchange net flow and exchange supply already in repo (`exchange-flow`, `exchange-supply`). Blockchain.com has no cohort data |
| HODL waves / LTH-STH supply, RHODL | Kx7sy1Evczk (and HNuV6mayKmk as a composite input) | `SplyAct1yr` etc. forbidden | None with history. `utxoCount` (in repo, `onchain-bc`) is unrelated |
| Miner-cap / thermocap (miner balances) | HNuV6mayKmk (composite input) | Miner balance attribution is paid | `mcap-thermocap`, `rcap-thermocap` already in repo |
| CME FedWatch probabilities | j-JVi02_C88, HNuV6mayKmk, ZNy4XdW59dc, o33qsiVAT1U, 81PqhlATQSo | CME has no free API and no free history | Yahoo 30-day fed funds futures per contract (`ZQZ26.CBT` etc., **verified** reachable; implied rate = 100 − price). Snapshot the next ~12 contracts daily and derive meeting probabilities with the FedWatch formula (M). FRED `FEDTARMD` for the SEP median |
| ISM manufacturing PMI | Kx7sy1Evczk, Ta3ZE0k3XgA | Removed from FRED (licensing) | Regional Fed surveys on FRED (e.g. Philly Fed `GACDFSA066MSFRBPHI`), or S&P Global PMI headlines (no history) |
| Glassnode-style terminal-price top band | mPDwkBYWJo8 | Same CDD dependency | Pi Cycle (`pi-cycle-bottom-top`) and MVRV 3.5 threshold (`mvrv`) |
| YouTube channel views / subscriber-based social risk | L62dFZxfjEk, Kx7sy1Evczk | YouTube Data API returns current totals only | Wikipedia views (in repo) and start snapshotting YouTube now |
| High-yield credit spread history | Kx7sy1Evczk (liquidity risk input) | FRED `BAMLH0A0HYM2` now only from 2023-12 (**verified**) | NFCI (in repo, 1971+), which already embeds credit conditions |

---

## 5. Non-chart product features Ben shows

| Feature | Where | Burrito has it? |
|---|---|---|
| "How do I read this chart" AI helper | Kx7sy1Evczk 08:42 | No AI. The static per-chart explanations in `src/lib/charts.ts` and the `docs` route are the nearest equivalent |
| Multi-indicator risk dashboard (per-indicator 0–1: market cap, fees, price, corridor, social) | Kx7sy1Evczk 01:33 | Partial. `risk-dashboard` shows one price-risk value per asset |
| Whale-watching dashboard (4 groups, 25 indicators) | hj5ySVDYASI 14:23, L62dFZxfjEk 24:27 | No (paid data, §4) |
| Toggleable composite inputs (turn indicators on/off in on-chain risk) | HNuV6mayKmk 36:34 | No |
| DCA simulator (lump sum vs DCA vs risk-weighted dynamic DCA) | Kx7sy1Evczk 09:43 | No. `best-day-to-dca` is a stat, not a simulator. Pure compute on existing prices and `risk` |
| Strategy backtest vs benchmark | Kx7sy1Evczk 25:35 | No |
| Modern portfolio theory / efficient frontier (max Sharpe, max Sortino) | Kx7sy1Evczk 20:27 | No. `portfolios-weighted-by-market-cap` is the nearest, using a different method |
| Metric analyzer / event study (forward returns after any condition) | Kx7sy1Evczk 22:30 | No (gap row "Forward returns after MA-cross events") |
| Economic calendar (consensus / forecast / actual) | Kx7sy1Evczk 02:03, 17:23 | No |
| Recession-risk dashboard | Kx7sy1Evczk 17:23 | No |
| Stock heatmap by sector | Kx7sy1Evczk 22:30 | Crypto-only `heatmap` |
| Spot ETF flows page | Kx7sy1Evczk 11:47, ixMSi_KX89s 18:30 | No |
| Cross-asset coverage (commodities, metals, forex, funds) | Kx7sy1Evczk 06:09 | Equities and indices only |
| Drawing tools (horizontal levels, trendlines, measure tool) | 1hKTd6hW33g, G71pimAYMm4, 7XTLBzDzOHA, QcJlPjcOZjw, j-JVi02_C88, ZNy4XdW59dc, hj5ySVDYASI, MNuNpDbFXjI, o33qsiVAT1U | No |
| Candles and timeframe switch (D/W/M) | j-JVi02_C88, HcruM-mYz5E, 81PqhlATQSo, kSEUoL-VPI4 | No. `PriceChart` is a daily line |
| Selectable normalisation day and per-line stats on overlays | q0KSyXCVBr8 01:02, 06:42 | No |
| Bear-market checklist | mPDwkBYWJo8 08:13 | No |
| Research memos (e.g. "Bitcoin and the cycle clock", 29 Oct) | HNuV6mayKmk 23:14 | No |
| Alerts, exit strategies, portfolio tracker | Not shown in these 20 videos | Burrito has none. `risk-levels` copy mentions setting alerts (`charts.ts:162`), but there is no alert feature |

---

## 6. Recommended build list (PR-sized batches)

Order is by video count and leverage. Batches 1, 2 and 3 cover the rows Ben used in 10+ of the 20 videos, and everything in them except DFEDTARU uses data already in the repo.

### Batch 0: Data-health fixes (prerequisite, outside the Binance work)
- Forward-fill or present-on-both-dates denominator in the `mcap-aggregates` loop (`scripts/compute-assets.ts` ~L280–306), so `dominance`, totals and alt ratios don't step on 2026-09-15.
- BTC volume from Coin Metrics `volume_reported_spot_usd_1d` for rows after 2026-07-01.
- Interim ETH close from `data/raw/onchain/eth.json` `PriceUSD` until the Binance fix lands.

### Batch 1: Event-study engine and Fed hikes (13 + 9 + 5 + 4 + 2 videos)
- Engine: `eventWindowRoi(rows, dates, {pre, post, normDay})` in `scripts/lib/metrics.ts`, generalising `eventRoiByDate` (add negative days, no truncation at the next event, average and ±1σ series). Dates live in `scripts/lib/eventDates.ts`. Render with the existing `days-axis` kind (`DaysAxisChart`).
- New slugs: `roi-after-first-rate-hike`, `roi-after-september-midterm-hike` (btc, eth, spx, ndx). Data: FRED `DFEDTARU` added to `scripts/fetch-fred.ts` `SERIES` as `fed-target-upper`, plus `DFEDTAR` for 1982–2008 (SPX 1997 case).
- Follow-up PR on the same engine: `roi-around-ipo` (SpaceX 2026-06-12, Anthropic 2026-11-19), `roi-around-government-shutdown` (hand list, confirm the 2026 dates), `roi-around-thanksgiving` (generated dates), `presidential-term-roi` (inaugurations; spx/ndx/ixic/dxy).

### Batch 2: Overlay averages and cycle filters (13 + 6 + 6 videos)
- Extend `ytd-roi`: average of selected years excluding the current year, a ±1σ band and a today marker in `YtdRoiChart.tsx`. Decide whether 2010 belongs in BTC's midterm preset.
- Extend `roi-after-cycle-peak` with an average series.
- Midterm/cycle-phase filter on `quarterly-returns` and `historical-monthly-average-roi`.
- New `cycle-drawdown-stats` table (peak→trough weeks, max DD and step change) from the peaks and bottoms already computed in `computeAsset.ts`.

### Batch 3: On-chain additions (11 + 8 videos)
- `realized-price` slug plus a `realized` overlay on BTC `price`, from `onchain-btc.json` `rcap / splyCur`.
- `onchain-risk` composite in `scripts/compute-onchain.ts` from `mvrv`, `mvrvZ`, `nupl`, `puell`, `mctc`, `rctc`, `feesUsd` (expanding percentiles), rendered as `risk-colored` plus `metric`.
- Optional: start a daily BGeometrics snapshot (`balanced-price`, `supply-profit`, 2 requests/day) to build history going forward.

### Batch 4: Metals and DXY assets (14 + 6 + 5 + 4 + 3 videos)
- Assets: `gold` (Yahoo `GC=F`), `silver` (`SI=F`), `dxy` (`DX-Y.NYB`, data already in `data/raw/dxy`). Use `period1/period2` daily fetches. Add a `commodity` class or reuse `INDEX`.
- New slugs: `metals-lead-lag` (yearly lows of gold/silver vs BTC/SPX, gap in days), `btc-gold-ratio`, `btc-silver-ratio`, `silver-vs-btc` overlay.
- Same PR or next: `coin`, `mstr` equities (Yahoo, full history).

### Batch 5: Stablecoins and dominance (4 + 4 videos)
- Emit `stables`, `usdtDom`, `stableDom`, `btcDomExStables` into `mcap-aggregates.json`.
- New `stablecoin-market-cap` slug. Extend `dominance` and `altcoin-market-capitalizations` (alt/BTC and ETH/BTC mcap ratios).
- For a full stablecoin total, add DefiLlama `stablecoins.llama.fi/stablecoincharts/all`; usdt+usdc+dai gives ~$245B vs Ben's ~$293B.

### Batch 6: Weekly-candle and moving-average stats (5 + 5 + 3 + 2 videos)
- Weekly resample plus candlestick mode on `price`. `weekly-streaks` slug with the consecutive-red-weeks counter and 1w/2w returns.
- `sma-distance` slug (% from 50W/200W).
- 100D/200D overlays on `price`, 100D on `golden-death-crosses`.
- "From 52-week high" series on `price-drawdown-ath`.

### Batch 7: Macro additions (10 + 4 + 2 + single-video items)
- FOMC/election markers: `markers` prop on `PriceChart` fed by `eventDates.ts`.
- `fed-funds-rate` with hike/cut markers and an optional asset overlay.
- New FRED series `PCEPI`, `PCEPILFE`, `DGS10`, `USREC`, `JTSJOL`, `UNEMPLOY`, `WTREGEN`, `ECBASSETSW`, `JPNASSETS`, `DEXUSEU`, `DEXJPUS`, `DCOILWTICO`. Slugs: `global-net-liquidity`, `ten-year-yield`, `btc-vs-m1`. Extend `inflation-yoy` (PCE) and `employment` (JOLTS ratio). Add recession shading.
- Later: `liquidity-risk` and a Yahoo ZQ-strip market-implied path.

### Top 15 items, ranked
1. Fed rate-hike event studies: 13 videos, M (Batch 1)
2. Gold & silver assets: 14 videos, M (Batch 4)
3. YTD ROI average ±1σ + today marker: 13 videos, S (Batch 2)
4. Realized price line: 11 videos, S (Batch 3)
5. Event markers (FOMC/election): 10 videos, S (Batch 7)
6. IPO event study: 9 videos, S after engine (Batch 1)
7. On-chain risk composite: 8 videos, M (Batch 3)
8. Cycle drawdown/duration stats: 6 videos, S (Batch 2)
9. Midterm filter on quarterly/monthly returns: 6 videos, S (Batch 2)
10. Metals lead/lag: 6 videos, S after gold (Batch 4)
11. Standalone DXY asset: 5 videos, S (Batch 4)
12. Government shutdown event study: 5 videos, S after engine (Batch 1)
13. Weekly candles + red-week streaks: 5 videos, M (Batch 6)
14. Stablecoin aggregate + dominance variants: 4 + 4 videos, S (Batch 5, needs Batch 0)
15. Presidential-term overlay: 4 videos, S after engine (Batch 1)
