# Ben Cowen's composite and secondary metrics vs Burrito

Compiled 2026-12-02. Burrito definitions read from `burrito-itc` (branch `feat/itc-parity`, HEAD `706ae93b`). Nothing in any Burrito worktree was edited.

**Evidence** means something Ben said on camera (video id + timestamp + quote) or text/numbers visible on the ITC site in a 1080p frame of his video. **Inference** is my reading or a fit to those numbers, and is labelled as such. Price risk and the log-regression bands are covered in `PRICE-RISK.md` and are only touched here where a composite uses them.

Sources used:
- Frames from `scratchpad/video/{Kx7sy1Evczk,HNuV6mayKmk,L62dFZxfjEk}.1080.mp4`, stored in `scratchpad/video/frames/composite-{Kx7,HNu,L62}/`. The ITC site shows chart descriptions, weight sliders and per-input risk tables on screen, and these turned out to be the best evidence.
- Captions of 20 older explainer videos in `methodology/yt-composite/` (list in `channel.txt`), with quotes extracted to `methodology/analysis-composite/transcript-evidence.md`.
- The public ITC homepage, which only has one-line chart blurbs. The paid app was not accessed.
- Scratch code and outputs in `methodology/analysis-composite/`: `onchain_calib.py`, `channel_calib.py`, `piecewise.py`, `composite_check.py`, `wiki_calib.py`, `bizcycle.py`, `misc_checks.py`.

---

## 0. How ITC builds its risk gauges (applies to on-chain, social and the summary)

**Evidence.** The Indicator Dashboard shows a Summary gauge, three group gauges (Price, On-Chain, Social), and a table of every input's 0–1 risk, with some inputs listed under "Weightless Indicators" (HNuV6mayKmk 32:38, frame `composite-HNu/full1958.png`). Each historical-risk page has a weight slider per input, a "Re-normalize Average" toggle (default False) and a moving-average option. The on-chain page description reads (HNuV6mayKmk 32:56, `full1976.png`):

> "A weight of 0 removes the metric from the total on-chain risk calculation and a weight of 0.5 makes it contribute 50% less. By default this chart shows the true average of the underlying on-chain risk values. If you want to map that average back onto a 0-to-1 historical scale, you can toggle the "Re-normalize Average" option."

The social page has the same wording (L62dFZxfjEk 25:42, `composite-L62/full1542.png`).

**Exact arithmetic check (evidence, from the 2026-11-17/18 dashboard frame).** These are values read off the screen:

| Group | Inputs with weight (risk) | Mean | Gauge shows |
|---|---|---|---|
| Price | Total Market Cap Risk 0.374, Bitcoin Risk 0.409, Total Crypto Market Cap & Trendline 0.008, (Legacy) Log Regression 0.000, Cowen Corridor 0.117, Fear & Greed 0.504. Weightless: Running ROI 0.419 | 1.412/6 = **0.2353** | **0.235** |
| On-chain | Puell 0.480, MVRV 0.294, MVRV-Z 0.184, Transaction Fees 0.000, Terminal Price 0.242, MCTC 0.095, MinerCap/Thermocap 0.017. Weightless: RHODL 0.257 (Supply P/L off) | 1.312/7 = **0.1874** | **0.188** |
| Social | Google Trends 0.140, Coinbase App Rank 0.087, YT Subscribers 0.000, YT Views 0.326, X Analysts 0.000, X Exchanges 0.000, X Layer-1s 0.000. Weightless: Wikipedia 0.231 | 0.553/7 = **0.079** | **0.078** |
| Summary | mean(0.235, 0.188, 0.078) | **0.167** | **0.167** |

The 2026-11-29 dashboard (Kx7sy1Evczk 01:54–02:20, `composite-Kx7/f114.png`, `strip1.png`) gives the same result. On-chain is (0.432+0.240+0.146+0+0.205+0.031+0)/7 = 0.1506, shown as 0.151. Price is (0.342+0.381+0+0+0.028+0.382)/6 = 0.189, shown as 0.189. Social is 0.459/7 = 0.066, shown as 0.063 (small gap, probably rounding of displayed inputs or a refresh between table and gauge). Summary is 0.134.

**Conclusion (high confidence):** every group score is the plain weighted mean of its inputs' 0–1 risks, with default weights of 1 for listed inputs and 0 for "weightless" ones. The overall crypto risk is the plain mean of Price, On-Chain and Social. There is no re-normalisation by default. The per-input normalisation is the open question, addressed per metric below.

---

## 1. On-chain risk

### Ben's definition
- **Inputs (evidence).** The default set has seven: Puell Multiple, MVRV, MVRV Z-score, Transaction Fees, Terminal Price, Market Cap/Thermocap (MCTC) and Miner Cap/Thermocap (mCTC). RHODL and Supply in Profit/Loss are available but weightless. Sources: the dashboard tables above; SO0ptRmi91c (2022-11-08) 01:01–01:33, "the nvrvz score the peel multiple the MVR Vis the mvrv score the minor cap to thermocap ratio transaction fees market cap to thermocap ratio and the terminal price ... these two ... are not included in the on-chain risk metric"; HNuV6mayKmk 33:00, "I normally turn off these two".
- **Combination (evidence).** Equal-weight mean of the inputs' 0–1 risks (§0). Re-normalising the mean onto 0–1 is optional and off by default.
- **Per-input normalisation (evidence, then inference).** SO0ptRmi91c 07:12–08:14: "what if we normalize all of them between zero and one ... you make a risk indicator for all of them." 2DUCJDmTOks 01:35: "we normalized their prior moves to between zero and one." SO0ptRmi91c 04:39 on MVRV: "it typically just puts in these higher lows ... there is one way to account for that in the risk metric ... assume ... diminishing losses." The page usage text (HNuV6mayKmk 32:56) says "the terminal price risk metric has so far always reached 0 at market [bottoms]". The composite's historical lows are near zero at every cycle: 2011 ≈ 0.0034, 2015 ≈ 0.0098, 2018 ≈ 0.0012 (SO0ptRmi91c 08:44). Several inputs currently read exactly 0.000 (fees, mCTC, supply P/L), so the values are clipped at 0.
  **Inference:** each input is min–max scaled between a lower and an upper bound that follow the indicator's cycle extremes (higher lows and lower highs over time), and clipped to [0,1]. It is not a percentile rank. See the numeric check.
- **History (evidence, from the chart at HNuV6mayKmk 32:56).** Highs: 2011 ≈ 1.0, 2013 ≈ 0.95, 2017 ≈ 0.97, 2021 ≈ 0.88. Lows: 2015 ≈ 0.0, 2018–19 ≈ 0.02, 2022 ≈ 0.05. 2024–25 peaks ≈ 0.58–0.6.
- **Quoted values:** 0.21 (11-13), <0.2 (11-14), 0.188 (11-18), 0.175 (11-20), 0.149 (11-21), 0.165 (11-24), 0.151 (11-29/30). Bottoms are below 0.1.
- **Confidence:** inputs, weights and averaging are high. The exact per-input bounds are medium-low.

### Burrito today
`scripts/lib/onchainRisk.ts`. It averages five inputs: MVRV, MVRV-Z, Puell, MCTC ÷ 365-day mean, and 7-day fees ÷ 730-day fees. Each input is an expanding-window percentile rank with a 365-day warm-up. NUPL and RCTC are optional toggles.

### Differences
1. Normalisation: Burrito uses percentile ranks. Ben uses bounded min–max with clipping, so his inputs can sit at exactly 0 for months, which a percentile cannot do unless every past reading was higher.
2. Inputs: Burrito lacks Terminal Price and mCTC (both paywalled with history) and has no RHODL or Supply P/L toggles.
3. Fees: Burrito detrends USD fees (7d/730d). Ben's fee risk has been 0.000 for the whole past year (1M and 1Y columns both 0) and was 0.156 in Nov 2022. A USD-level or USD-ratio input can't produce that, but fees as a share of miner revenue, or fees in BTC, on a log scale can (below).
4. MCTC: Burrito ranks MCTC against its own 365-day mean. Ben ranks the level against cycle bounds.

### Numeric check (`analysis-composite/onchain_calib.py`, `channel_calib.py`, `piecewise.py`, `composite_check.py`)
Calibration targets are Ben's per-input risks on 2026-11-29, ~10-29, ~2025-11-29 and ~2022-11-29, read from the dashboard's Current/1M/1Y/4Y columns.

| Input | ITC (now, 1M, 1Y, 4Y) | Burrito percentile (now) | Best simple min–max fit | Cycle-extreme bounds fit (MAE) |
|---|---|---|---|---|
| MVRV | .240 .412 .483 .093 | .171 | log, from 2012: .295 .402 .447 .157 | log, piecewise through cycle lows/highs: .244 .426 .498 .048 (0.020) |
| MVRV-Z | .146 .267 .343 .063 | .184 | 30d SMA, linear: .153 .233 .299 .040 | 30d SMA, flat floor, falling top line: .175 .267 .339 .044 (0.013) |
| Puell | .432 .592 .446 .151 | .194 | best plain min–max MAE 0.13 | 30d SMA, log, rising floor + falling top: .440 .577 .452 .115 (0.017) |
| MCTC | .031 .221 .421 .000 | .325 | linear: .161 .222 .298 .081 | log, piecewise: .127 .281 .448 .003 (0.046) |
| Fees | 0 0 0 .156 | .369 | USD fees: no fit | fees ÷ miner revenue, 30d SMA, log, channel: 0 0 0 .155 (0.000) |

Plain full-history min–max is far off for Puell, because 2010–11 extremes squash later readings. Bounds that follow cycle extremes fit four points per input to within about 0.02 for MVRV, MVRV-Z, Puell and fees. That supports the "diminishing highs / higher lows" reading. About 100 variants per input were tried against 4 points, so treat the specific parameters as overfit. The pattern is the useful result: trending bounds, log scale for Puell/MCTC/fees, and roughly 30-day smoothing.

Composite of Burrito's five available inputs, per variant, against Ben:

| Date | Ben (7 inputs) | Burrito now (percentile) | 5-input channel version |
|---|---|---|---|
| 2026-11-12 | 0.21 | 0.331 | 0.258 |
| 2026-11-17 | 0.188 | 0.305 | 0.255 |
| 2026-11-20 | 0.175 / 0.149 | 0.260 | 0.215 |
| 2026-11-29 | 0.151 | 0.249 | 0.195 |
| 2018-12-15 | ≈0.0012 | 0.022 | 0.023 |
| 2015-01-14 | ≈0.0098 | 0.025 | 0.011 |
| 2022-11-21 | ≈0.077 | 0.092 | 0.055 |

Burrito currently reads about 0.10 above Ben. The channel version halves the gap. The remainder is mostly the two missing inputs (Ben's mCTC is 0.017 to 0.000 and pulls his mean down) and MCTC. Ben's own mean of the same five inputs on 11-29 is 0.170, against our 0.195.

### Recommendation
- Replace `expandingPercentile` with per-input **cycle-channel normalisation**. Pick lower and upper anchor values at the known cycle lows (2011-11, 2015-01, 2018-12, 2022-11) and highs (2011-06, 2013-12, 2017-12, 2021-04/11). Interpolate between anchors in ln(days since genesis), extrapolate the last segment forward, scale to [0,1] and clip. Use ln for Puell, MCTC and fees, and linear for MVRV-Z. Apply a 30-day SMA to MVRV-Z, Puell and fees. This uses hindsight for anchor dates, which Ben's metric evidently does too ("always reached 0 at market bottoms"). Keep the percentile version as an "as-of" toggle and state the look-ahead in the explanation.
- Change the fee input to **fees ÷ miner revenue** (Coin Metrics `FeeTotUSD`/`RevUSD`, free and already fetched as `feesUsd`/`minerRev`) or fees in BTC.
- Add RHODL and Supply P/L as off-by-default toggles only if a free source appears. Coin Metrics `SplyActPct1yr` and `CapRealUSD` are forbidden on the free tier. **Terminal Price and mCTC can't be done for free with full history** (CDD and miner balances are not on the free tier; BGeometrics only has 2022-12 onward). Keep the 5-input composite, and document that it reads about 0.02–0.04 above Ben's 7-input version at current levels.
- Expose weights in [0,1] (not just on/off) and a "Re-normalize Average" toggle, to match ITC's UI.

---

## 2. Social risk

### Ben's definition
- **Inputs (evidence).** GT Bitcoin (Google Trends "Bitcoin"), Coinbase App ranking, YT Subscribers, YT Views, X Analysts, X Exchanges, X Layer-1s, each weight 1. Wikipedia Page Views is shown but has weight 0 by default (slider at bottom in L62dFZxfjEk 25:42, and "Weightless Indicators" in HNuV6mayKmk 32:38). WwzQ6gjktHs (2026-03-31) 02:35–03:05: "Followers to layer ones on Twitter, followers to exchanges on Twitter, and followers to various crypto analysts on Twitter ... YouTube views ... YouTube subscribers ... we also added two more ... the relative ranking of the Coinbase app ... Google Trends for Bitcoin." gAf6tPzkcgg 04:11 lists the same set plus Wikipedia.
- **Transforms (evidence, partial).** YouTube views use a 7-day average ("if you take away the average, it's very noisy", gAf6tPzkcgg 09:50). YouTube subscribers are net new subscribers per day or week, now negative ("on average, a lot of these channels are losing subscribers", gAf6tPzkcgg 08:17–08:49). So the subscriber and follower inputs are **growth flows, not levels**. That explains why they read 0.000 now.
- **Combination (evidence).** True mean of the weighted inputs (§0). The current "new model" replaced a legacy model in Mar 2026; the legacy line is kept on the chart for comparison.
- **History (evidence, L62dFZxfjEk 25:42 chart).** Starts about 2016. Peaks: 2017-12 ≈ 0.87, 2021 ≈ 0.95, 2025-01 ≈ 0.68. Troughs: 2016 ≈ 0.12, 2018–19 ≈ 0.1. Latest new-model value 0.068 (about 2026-11-23). Ben quotes 0.07 (7XTLBzDzOHA 22:29) and calls it an all-time low.
- **Normalisation per input:** not stated. **Inference:** the same bounded 0–1 scaling as the on-chain inputs. The Wikipedia input rose from 0.246 (1M) to 0.566 (now) while page-view levels stayed low, so that input is momentum-like (see check).
- **Confidence:** inputs and averaging are high. Per-input transforms are low.

### Burrito today
No social-risk metric. It has `wikipedia-page-views` (raw views of Bitcoin, Cryptocurrency, Ethereum, Blockchain from 2015-07).

### Numeric check (`wiki_calib.py`)
Target is ITC Wikipedia risk (now, 1M, 1Y, 4Y) = .566 .246 .321 .504. Level-based transforms of the views (min–max, log min–max, percentile) all miss (best MAE 0.19). A momentum transform fits: the 30-day mean ÷ 365-day mean of all four articles' views, expanding-percentile ranked, gives .687 .300 .315 .499 (MAE 0.046). A 30d ÷ 90d ratio with min–max gives .458 .314 .368 .494. This suggests Ben scales interest **growth** rather than interest level.

### Recommendation
- Free inputs: Wikipedia (already fetched, but Ben gives it weight 0) and Google Trends "Bitcoin". Trends has no official API. `pytrends` or the unofficial endpoint gives monthly data from 2004 and weekly data in 5-year windows, so a stitched daily series is fragile (L).
- **Not free or no history:** YouTube views and subscribers (the Data API returns current totals only, so Burrito would have to snapshot daily from now on), X follower counts (paid API), and Coinbase App Store rank history (Sensor Tower/data.ai are paid; free sites show recent days only).
- Ship a clearly labelled "Social interest (partial)": the mean of a Google Trends input and a Wikipedia momentum input (30d/365d), each cycle-channel normalised as in §1. Start daily snapshots of a fixed set of crypto YouTube channels' view and subscriber counts now, so a YouTube input exists in a year. Don't call it "social risk" until at least one of Ben's weighted inputs is in it, because his default excludes Wikipedia.

---

## 3. Short-term bubble risk

### Ben's definition (high confidence)
- **Raw ratio price ÷ 20-week SMA**, shown as a number around 1 and used to colour price. 8mCHMhXUNYY (2023-03-29) 00:30, 02:33: "it shows you the extension from the 20-week SMA to the upside or the downside ... currently the latest value ... is 1.33 which means ... extended ... approximately 30 33 percent." uAaRHFco6tY (2024-01-23) 00:00: "the shortterm bubble risk in this case just simply the extension from the 20we moving average"; 05:38: "another way to view this is ... the natural log of the price over the 20we moving average"; 02:02: tops cluster near 40% extension (ratio ≈ 1.4). Third-party transcript summaries quote "1.75 to 2 very risky, above 2 imminent pop" for earlier cycles.
- Peaks diminish each cycle, and he draws a falling trendline across the peaks (8mCHMhXUNYY 01:00).
- ITC homepage blurb: "This metric detects the risk of a short-term bubble forming."

### Burrito today
`computeAsset.ts:332`: `riskMetric(closes, sma20w, 4y window)`, a percentile rank of ln(close/SMA20W) within a trailing 4-year window, scaled 0–1. The chart copy calls it "percentile-ranked".

### Differences and numeric check
Ben shows the ratio itself. On 2026-11-29 BTC was 60,013 against a 20W SMA of 73,640, a **ratio of 0.815**, while Burrito shows **0.042** (a 4-year percentile). The two can't be compared numerically. When Ben says "1.33" or "40% above", Burrito users see a rank.

### Recommendation
Make the headline series `close / sma20w` (and ln of it as a toggle) with reference lines at 1.0, 1.4 and 2.0, and colour price by the ratio. Keep the percentile as a secondary "relative to the last 4 years" series. No new data is needed: `sma20w` is in `daily.json`.

---

## 4. Macro recession risk

### Ben's definition
- **Structure (evidence).** The "Macro Recession Historical Summary Risk" page (Kx7sy1Evczk 18:00, `composite-Kx7/full1080.png`): "The macro summary is the weighted average of employment, national income and product, production and business, and interest rates recession risks. The interest rates category is set to a lower default weight (0.2) because it tends to spike and signal much earlier than the other categories." It has weight sliders, Re-normalize (False) and an S&P overlay, and history from 1947. Latest value 0.011 (2026-11). The dashboard gauge reads Employment 0.006, National Income & Product 0.018, Production & Business 0.010.
- **Components (evidence, Q5VMq7GT0II 2023-12-01).** Employment: job openings, quits, initial claims, continued claims, unemployment rate (04:40). National income & product: real GDP, real GDI, real gross private domestic investment, imports, federal tax receipts, real GNP, real GNI (14:24–16:26). Production & business: industrial production, real manufacturing and trade sales, total business inventories (17:29). Interest rates: "it's the yield curve" (37:30). Each component is its own 0–1 risk built from "historical rates of change" (02:05), for example YoY change of imports (15:24) and a 3-month average unemployment rate against its 24-month average (06:12).
- **Behaviour (evidence, chart).** A coincident detector: spikes to about 0.9–1.0 inside or right at NBER recessions and sits near 0 otherwise. 2022–2024 shows only small bumps (about 0.05).
- **Weights within a category:** not stated. **Inference:** equal-weight mean, as everywhere else on ITC.
- **Confidence:** structure and weights are high. Component transforms are medium-low.

### Burrito today
`src/lib/macro.ts recessionRisk`: a monthly mean of four 0–1 scores. Curve: share of the last 12 months with 10y–3m below 0. Sahm ÷ 0.5. Claims rise above their 12-month low ÷ 20%. NFCI ÷ 0.5. Data starts in 1982. Latest (Oct 2026) is 0.000. Ben's is 0.011, so both read "low" now.

### Differences
Burrito's composite is **leading**: it crossed 0.5 in Aug–Sep 2023 and from May 2024 to Jan 2025. Ben's is coincident and stayed near 0 in those years. Ben weights the yield curve at 0.2/3.2 ≈ 6%, while Burrito gives the curve 25%. Burrito has no GDP/GDI/production category.

### Recommendation
Restructure into Ben's four categories with weights 1/1/1/0.2. Every component is free on FRED (all IDs below verified by keyless `fredgraph.csv` fetch on 2026-12-02; start years: JOLTS 2000, BUSINV 1992, CMRMTSPL 1967, NIPA 1947, T10Y3M 1982):
- Employment: `JTSJOL`, `JTSQUL`, `ICSA`, `CCSA`, `UNRATE`.
- NIPA: `GDPC1`, `A261RX1Q020SBEA`, `GPDIC1`, `IMPGSC1`, `W006RC1Q027SBEA`, `GNPC96`, `A023RX1Q020SBEA`.
- Production: `INDPRO`, `CMRMTSPL`, `BUSINV`.
- Rates: `T10Y3M`, `T10Y2Y`.

Per component, score the deterioration rate (YoY or 3-month change against a 12–24-month baseline) on a bounded 0–1 scale and clip. Calibrate the scale so known recessions reach about 0.9. Keep the current four-signal gauge as a separate "leading recession signals" chart, because it answers a different question. JOLTS only starts in 2000, so use equal-weight means over the available inputs (ITC's "inputs available on each day" rule, quoted under whale watching) to extend history back to 1947.

---

## 5. Liquidity risk (and credit spread risk)

### Ben's definition
- **Evidence (Kx7sy1Evczk 15:35, `composite-Kx7/f935.png`, page description):** "This chart tracks the historical Liquidity Risk score derived from key U.S. macro liquidity inputs such as policy rates, yields, dollar strength, central bank liquidity, and funding stress proxies. The score is normalized between 0 and 1. Lower values indicate looser liquidity regimes, while higher values indicate tighter liquidity regimes." Monthly. Data source FRED. History from 2003. Latest **0.892 (2026-11-01)**. Bands are labelled Very Loose / Loose / Tight / Very Tight at 0–0.25 / 0.25–0.5 / 0.5–0.75 / 0.75–1.
- Spoken (Kx7sy1Evczk 15:21): "funding stress proxies ... credit risk and the Dixie [DXY]". ZNy4XdW59dc 06:41: "tight since 2022".
- Shape (chart): ≈0.88 in 2006–07, collapsing to ≈0.03 in late 2008, ≈0–0.2 in 2011–13, ≈0.73 in 2018–19, 0 in 2020, ≈1.0 in 2023, ≈0.8 in 2025 and 0.89 now. The collapses line up with emergency rate cuts and QE, so policy rate and balance-sheet growth dominate.
- A separate "Credit Spread Risk" page exists in the sidebar. Its construction wasn't shown.
- **Confidence:** input families high, exact series and weights low.

### Burrito today
No liquidity-risk metric. The pieces exist: `ffr`, `dgs2`, `dgs10`, `dxy`, `fed-assets`, `on-rrp`, `tga`, `nfci`, `hy-spread` (from 2023-12 only).

### Recommendation
New `liquidity-risk` (monthly, from 2003), as an equal-weight mean of bounded 0–1 scores (inference, free FRED data):
- Policy rate: `FEDFUNDS`, level and 12-month change.
- Yields: `DGS2` level or `T10Y2Y`.
- Dollar: DXY 12-month % change (in repo).
- Central-bank liquidity: Fed net liquidity YoY, inverted (in repo).
- Funding stress: `NFCI` (in repo). Before SOFR, use the TED spread (`TEDRATE`, discontinued 2022) spliced to `SOFR − IORB`. For credit, `BAA10Y` (free, full history) replaces the truncated HY OAS.

Check the result against the chart's shape: about 0.9 in 2007, under 0.1 in late 2008 and 2020, about 1.0 in 2023, about 0.89 in Nov 2026.

---

## 6. Global net liquidity

### Ben's definition (evidence, nDp00KRoosU 2026-09-02)
05:38: "we're summing up the balance sheet of the Fed, the Bank of Japan, Bank of China, UK, ECB, and we're subtracting out the reverse repo and the TGA". 07:10: converted to USD, so "if the dollar is going up, then liquidity is going down". 06:39: about 30T in 2022, about 25T now. Kx7sy1Evczk 13:49: down about $5T since 2021. **Confidence high.**

### Burrito today
`macro.ts netLiquidity`: WALCL − TGA − RRP + ECB × EURUSD + BoJ ÷ USDJPY. **It omits PBoC and BoE.**

### Numeric check
Burrito global: peak **23.47T (2021-09-15)**, latest **16.21T (2026-11-25)**, a drop of 7.26T. Ben: about 30T to 25T, a drop of about 5T. Adding PBoC (≈ $6T) and BoE (≈ $1T) puts the level near Ben's. The size of the drop differs because PBoC assets grew.

### Recommendation
Add the BoE balance sheet (weekly "Bank Return", free CSV from the BoE database) and PBoC total assets (monthly, free Excel on pbc.gov.cn; scrape, effort L) with `DEXCHUS` and `DEXUSUK` from FRED. Until PBoC is in, label the chart "Fed + ECB + BoJ" and don't compare its level to Ben's.

---

## 7. ITC Business Cycles (not in Burrito, fully specified)

**Evidence (Kx7sy1Evczk 18:42, `full1122.png`):** "Formula: (SPX / UNRATE^2) * USINTR * USIRYY, with an optional division by M2. Ticker meaning: SPX = S&P 500, UNRATE = unemployment rate (%), USINTR = short policy rate proxy, USIRYY = CPI inflation rate YoY, M2 = money supply (M2SL)." FiztJuyl7p4 01:33 and 19:38 say the same. Latest M2-normalised value **0.270 (2026-11-30)**. **Confidence high.**

**Check (`bizcycle.py`):** SPX close, UNRATE %, FEDFUNDS %, CPI YoY %, M2SL in $bn give 0.26–0.30 for Sep–Nov 2026. The Oct 2025 CPI print is missing (shutdown), which inflates YoY, and using the target upper bound (4.0) instead of effective FFR adds about 3%. Peaks of about 0.44 in 2000 and about 0.32 in 1981 match the chart's scale. Units and formula are confirmed.

**Recommendation:** add `business-cycles` (global, monthly). All inputs are in repo: `spx`, `unrate`, `ffr`, `cpi`, `m2`. Add an M2-normalise toggle (M2 history starts 1959 on FRED; Ben's TradingView version starts 1980) and recession shading from `usrec`. Effort S.

---

## 8. Price-metric group: market-cap risk, total-crypto trendline, corridor, fee risk, Fear & Greed

These are the "Price Metrics" inputs on the dashboard (§0). Values on 2026-11-29 (now / 1M / 1Y / 4Y):

| ITC input | Now | 1M | 1Y | 4Y | Burrito equivalent |
|---|---|---|---|---|---|
| Total Market Cap Risk | .342 | .459 | .462 | .173 | none as 0–1 |
| Bitcoin Risk | .381 | .473 | .412 | .234 | `risk` (PRICE-RISK.md) |
| Total Crypto Market Cap & Trendline | .000 | .066 | .217 | .223 | `market-cap-vs-fair-value` (ratio) |
| (Legacy) Log Regression | .000 | .000 | .142 | .000 | none |
| Running ROI (weightless) | .399 | .429 | .493 | .147 | `running-roi` (raw) |
| Cowen Corridor | .028 | .333 | .084 | .189 | none |
| Fear & Greed Index | .382 | .526 | .208 | .001 | `fear-greed.json` raw in repo |

**Total market cap risk.** FM8o8OVo4-Q 01:01–01:33: "a metric that accounts for diminishing returns ... total cryptocurrency market capitalization ... on a logarithmic scale ... color-coded by the risk metric, which goes from zero to one". This is the same family as BTC price risk, applied to total market cap. Medium confidence; formula not given.

**Total crypto valuation vs trendline (evidence).** ITC's chart card reads "Extension from the total cryptocurrency fair value regression line" (Kx7sy1Evczk 01:36, `f96.png`). Burrito's ratio of total to the quantile-fan median says the same thing. **Burrito's trendline is suspect:** `compute-assets.ts:311` uses `tDays = i + 365`, a time axis starting 2013 rather than at Bitcoin's genesis. The fitted median rises from 3.60T (2025-11-28) to 5.23T (2026-11-28), +45% in a year, which puts today's ratio at 0.381, the lowest on record (below 2022-11's 0.757). Recommendation: fit on ln(days since 2009-01-03) like BTC, and add a 0–1 risk series (position in the fan, clipped) to match ITC's 0–1 input.

**Cowen Corridor (evidence, DsXVBQF10Tg 2021-04-08):** time-dependent, diminishing upper and lower bands "fit to four data points" (01:31), "baked into this indicator as a function of time" (03:02), deliberately not enclosing every wick (04:32). "I will reserve the math behind it for the premium" (01:00). **Not reproducible from public evidence.** Burrito's log-regression bands are the closest analogue; don't use the "Cowen" name.

**Transaction fee risk.** On the dashboard the fee input is the on-chain "Transaction Fees" row. No separate "fee risk" exists in the price group. NSqUSPfGcFo (2023-12-21) 00:00 defines the raw chart as "the USD value of all fees paid ... that day". The 0–1 version is §1 (fit: fee share of miner revenue).

**Fear & Greed.** ITC risk 0.504 (11-17) and 0.382 (11-29). Burrito's alternative.me series reads 12 and 11 on those dates. So ITC's input is **not** alternative.me ÷ 100. It may be a different index (CNN's equity F&G?) or a rescaling. Unresolved, low confidence. Don't add it to a Burrito composite until the source is known.

**Recommendation for the group:** add a "Price metrics" average as the mean of BTC risk, total-mcap risk, total-mcap trendline risk and a legacy log-regression risk. Leave out corridor and F&G until resolved, and say so. This lets Burrito show Ben's three-gauge summary (price, on-chain, social-partial) with the same equal-weight arithmetic.

---

## 9. Whale activity score

### Ben's definition
- **Evidence.** Four groups with weight sliders per input (Kx7sy1Evczk ~10:30–11:00, `f650.png`, `sc_009.png`):
  - Whale Transactions: $100K+ count, $1M+ count, $1M+ share, avg $100K+, avg $1M+; $100K+ volume and $1M+ volume at weight 0.
  - Exchange Activity: avg inflow, avg outflow, top-10 net flow, total net flow, top-10 outflow share.
  - Exchange Inflow Composition: whale ratio, 100–1K holder inflow, 1K+ holder inflow, inflow CDD, 1–5y coin, 5y+ coin; old-vs-young at weight 0.
  - Whale Holder Positioning: 100–1K supply, 1K+ supply, 100–1K address count, 1K+ address count; two address-share inputs at weight 0.

  The description says "It uses 20 inputs across four groups" and "an overall score from 0 to 1 that measures how unusual Bitcoin whale activity is relative to history. Higher readings indicate more unusual activity, rather than a bullish or bearish price signal." 3f7iDFfYAeg 01:01: each group is "the equal weight average of the selected ... input scores available on each day". 05:07: the headline combines them "in a clever way" so that it spikes at both tops and bottoms.
- **Readings (evidence).** 2026-11-29: headline 0.309, groups 0.016 / 0.566 / 0.421 / 0.617 (group mean 0.405). 2026-02-04: headline 0.540, groups 0.387 / 0.350 / 0.469 / 0.587 (mean 0.448). The **headline is not the group mean**. Both points fit a monotone rescale of the mean, h ≈ (mean − 0.348)/0.186 (two-point inference, so treat it as a guess). Past spikes: 0.8–0.9 at the 2014, 2018 and 2022 lows. 2026 peaks: 0.4–0.5 in Feb, ~0.22 in summer.
- **Confidence:** groups and inputs high, final blend low.

### Burrito
None. **Not doable for free.** Address-balance cohorts (`AdrBal*`) and supply-by-age are forbidden on the Coin Metrics free tier. Entity-tagged exchange flows, whale-ratio and inflow-composition data are Glassnode/CryptoQuant paid. Partial free proxy: Coin Metrics `FlowInExUSD` and `FlowOutExUSD` (in repo) for an "exchange activity" sub-score only. Label it as a proxy, not the whale score.

---

## 10. Flippening index

**Ben (high confidence):** ETH market cap ÷ BTC market cap; the flippening is the ratio crossing 1. 2Q5wvf6KSk0 08:12: "ethereum market capitalization divided by the bitcoin market capitalization in order for ethereum to flip bitcoin we need to get above one". ITC homepage: "The Flippening measures Ethereum overtaking Bitcoin." His 0.0744 and 0.15 figures in that video are ETH/BTC price ratios, not this index.

**Burrito:** no slug, but `mcap-aggregates.json` already has `ethBtc` (the market-cap ratio). Check: 2017-06-13 is 0.807 (Ben: 36B/44B ≈ 0.82); 2021-11-24 is 0.465 (Ben: 504/1081 = 0.466); 2026-11-28 is 0.169. ETH market cap after 2026-09-14 depends on the stale-ETH fix noted in CONSOLIDATED.md.

**Recommendation:** add `flippening-index` (global): `ethBtc` with a line at 1.0 and a "required ETH gain = 1/ratio − 1" readout. Effort S.

---

## 11. ROI bands

**Ben (high confidence):** for each buy date, the days until price first reaches N × that day's price. Multiples are 2, 4, 6, 8, 10, 20, 50, 100, on a log days axis (fggQDJ2Obp4 00:31, 02:35). ITC card: "The amount of days it takes to x2, x4, ..., x100 your ROI."

**Burrito:** the same definition with multiples 2, 4, 10, 100 only.

**Check (`misc_checks.py`):** fastest 2x from Nov 2020–Jan 2021 is **23 days** (from 2020-12-15), matching Ben's "about 23 days". Fastest 4x from Sep–Dec 2020 is **109 days** (2020-11-02), matching his 109. For 6x we get 186 days against his caption "389 days", probably a garbled caption.

**Recommendation:** add 6x, 8x, 20x and 50x series. No new data.

---

## 12. Running ROI

**Ben (high confidence):** ITC description (Kx7sy1Evczk 03:38, `full218.png`): "divide the current price at any point by the price X days ago ... The n year ROI looks back n * 365 days." Shown as a **multiple** (1.83 = +83%) on a log axis with a y = 1 line. Selectable windows: 90d, 180d, 1y, 2y, 4y (eM3bwf3Qlhc 03:05). Latest 0.643 at recording time. It is also a weightless 0–1 "Running ROI" risk input on the dashboard (0.399).

**Burrito:** `roi1y` in percent, 1-year only (365 calendar days for crypto, 252 rows for equities).

**Check:** 2026-11-29 close ÷ close 365 days earlier = **0.661** in Burrito data. Ben's 0.643 matches at his intraday price (58.1k). The formula is identical.

**Recommendation:** show the multiple (or offer % and multiple), add 90d/180d/2y/4y windows, and use a log y-axis with a y = 1 reference line. The bear-low marker from CONSOLIDATED.md still applies. No new data.

---

## 13. Days since % decline

**Ben (high confidence on behaviour, confirmed numerically):** a counter of days since price closed X% below its peak, where the peak is reset to the current close whenever the threshold is hit. Thresholds are 10–60%, closes only (8mnnY0LFx_0 2024-01-05: "it only cares about daily closes", 04:05; "every day that goes by it just goes up by one ... until you get that correction and then it ... collapses to zero", 05:38–07:14).

**Burrito:** days since a **single-day** move of at least 5%, 10% or 20% (`daysSinceMoveByDate`). This is a different metric.

**Check (`misc_checks.py`, 2024-01-05):**

| Threshold | Ben | Drawdown-from-reset-peak (ours) | Burrito single-day |
|---|---|---|---|
| 10% | 141 | **141** | 422 |
| 20% | 116 | **116** | 1394 |
| 25% | 422 | **422** | n/a |
| 30% | 422 | **422** | n/a |
| 40% | 422 | **422** | n/a |
| 50% | 422 | 410 | n/a |
| 60% | 572 | **572** | n/a |

**Recommendation:** replace the reset rule with: track `peak = max(peak, close)`; when `close ≤ peak·(1−X)`, reset the counter and set `peak = close`. Use thresholds 10/20/25/30/40/50/60. Apply the same idea to "% gain" using a trough. Keep the single-day version only if it is renamed ("days since an X% daily move").

---

## 14. Altcoin season index

**Ben (medium-high confidence):** the share of the **top 50** coins that beat BTC's **90-day** ROI, with switchable 30/60/90-day windows and an optional 30-day SMA. On 2023-03-24 it read **22.92** (xPAcmkwp3uM 01:03–01:34; 22.92 = 11/48, so the denominator excludes something, probably stablecoins; not stated). It sits under "Return on Investment" in the ITC sidebar.

**Burrito:** the share of about 22–27 tracked alts beating BTC over 90 days, from 2019. 2023-03-24 reads **9.1** (22 coins) against Ben's 22.92. The universe difference changes the level substantially.

**Recommendation:** widen to top 50 by market cap, ranked monthly, excluding stablecoins and wrapped or staked tokens. Use Coin Metrics free `PriceUSD` for the extra coins, since the Binance OHLC gap stops most alts at 2026-09-14. Add 30 and 60-day windows and the 30d SMA. Effort M.

---

## 15. Bitcoin dominance analysis

**Ben:** BTC.D and BTC.D excluding stablecoins (WwzQ6gjktHs 01:02; gAf6tPzkcgg 05:43), read alongside social risk and the top-100 advance/decline line. ITC blurb: "Use BTC Dominance to determine where we are in the market cycle." There is no special formula; the denominator is the full market (TradingView CRYPTOCAP-style). High confidence.

**Burrito:** already has BTC.D, ex-stables, USDT.D and stable dominance. The denominator is about 30 coins plus DefiLlama stables, so BTC.D reads a few points high (documented in the chart copy). **Recommendation:** for level parity, add CoinGecko's free `/global` total market cap as a daily snapshot from now on, or Coin Metrics' free `CapMrktEstUSD` summed over a top-100 universe. History before snapshots has to stay as-is. Low priority, since the shapes already match.

---

## 16. Color-coded MA strength

No public evidence of Ben's definition was found. There is no video in the 2,570-upload channel list, and the ITC frames show only the "Moving Averages" category name. Burrito's 20/50/100/200-day stack is a reasonable stand-in. **Confidence: none. No change recommended.**

---

## 17. Advance/decline

**Ben (high confidence):** "an asset is said to have advanced ... if the closing price is higher than the opening price for that period" (qal5z8kJHe8 01:30). The index is the running sum of advances minus declines over the **top 100** (02:02), with top-25 and top-10 variants and bar periods of daily, weekly or monthly. He also shows the share of the top 100 above the 100D and 200D MA (Kx7sy1Evczk 07:42–08:42).

**Burrito:** close against the prior close (equivalent for 24/7 crypto daily bars), over about 30 coins, from 2019. It is currently degenerate (`breadth.json` shows `adv 1, dec 0` because of the Binance stop).

**Recommendation:** fix the data first (Coin Metrics `PriceUSD` for a top-100 set), then add the 100D/200D above-MA shares and top-25/top-10 variants. Effort M.

---

## Summary of recommendations

| Metric | Confidence in Ben's method | Change | Free? |
|---|---|---|---|
| Dashboard / summary | High (exact arithmetic) | Equal-weight means: Price, On-chain, Social groups, then their mean; weights with "weightless" inputs | Yes |
| On-chain risk | High on inputs and averaging, medium-low on bounds | Cycle-channel min–max instead of percentile; fee share of revenue; weights; re-normalise toggle | Terminal price and mCTC: no |
| Social risk | High on inputs, low on transforms | Partial version (Trends + Wikipedia momentum); start YouTube snapshots | YouTube, X and Coinbase rank: no |
| Short-term bubble risk | High | Show price ÷ 20W SMA (ratio or ln), percentile as secondary | Yes |
| Recession risk | High on structure | Four FRED categories, weights 1/1/1/0.2, coincident; keep current as "leading" | Yes |
| Liquidity risk | Medium on families | New monthly composite of rates, yields, DXY, net liquidity and funding stress | Yes |
| Global net liquidity | High | Add BoE and PBoC | BoE yes, PBoC scrape |
| Business cycles | High (formula on screen) | New chart (SPX/UNRATE²)·FFR·CPI YoY/M2 | Yes |
| Total-mcap trendline and risk | Medium | Fit on ln(days since genesis); add 0–1 risk | Yes |
| Cowen corridor | Low (math withheld) | None | n/a |
| Fear & Greed input | Low (source unknown) | Exclude until resolved | n/a |
| Whale activity | High on inputs, low on blend | Not feasible; exchange-flow proxy only | No |
| Flippening | High | New chart from existing `ethBtc` | Yes |
| ROI bands | High (numbers match) | Add 6, 8, 20, 50x | Yes |
| Running ROI | High (numbers match) | Multiple, windows, log axis | Yes |
| Days since % decline | High (numbers match) | Drawdown-from-reset-peak rule, 10–60% | Yes |
| Altcoin season | Medium-high | Top 50 ex-stables, 30/60/90 windows | Yes (Coin Metrics) |
| Dominance | High | Optional full-market denominator snapshots | Yes |
| MA strength | None | None | n/a |
| Advance/decline | High | Top 100, 100D/200D shares, after data fix | Yes |
