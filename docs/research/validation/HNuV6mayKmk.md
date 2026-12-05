# Validation: "Bitcoin: The Bull's Dilemma" (HNuV6mayKmk, 2026-11-18)

Ben's screens: TradingView (BTCUSD index, USDT.D, STABLE.C, GOLD spot, DXY, NDQ, COIN, MSTR, NFLX, BTCUSD/GOLD, (TOTAL3-USDT)/BTC) and the ITC site (first-hike / September-midterm-hike / IPO / shutdown event studies, NDX YTD ROI, DXY presidential paths, MVRV-Z, terminal/balanced price, on-chain historical risk). Recording time is about 14:50–15:05 UTC+1 on Nov 18, so TradingView "last" values are intraday Nov 18 and ITC "latest" values are mostly Nov 17 closes.

Burrito sources: `~/Documents/Personal/Finance/burrito-itc` (`data/metrics/*`, `data/raw/*`) and `~/Documents/Personal/Finance/burrito-metals` (long-history equities, gold, DXY). Frames are in `research-local/video/frames/` (abbreviated `F/` below). Scripts are in `docs/research/scripts/validation/` (`px.py`, `mvrvz.py`, `ocrisk.py`).

Tolerances: prices and levels ±1%; ratios and ROI multiples ±0.01–0.02; % paths ±1 pp; 0–1 risk ±0.02; day counts ±1.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 04:35–05:00 | BTC ÷ USDT dominance (weekly bar) | BTC/USDT.D | wk of 11-16, intraday 11-18 | C 7,895, −278 (−3.40%) | `btcUsdtDom` 7,600 (11-17), 7,200 (11-18) | −4% to −9% | DATA | Burrito's USDT.D is higher (8.76 vs TV 8.10) because its `total` is ~30 tracked coins plus DefiLlama stables, smaller than TradingView TOTAL. With TV's USDT.D, 63,068/8.102 = 7,784. F/HNuV6mayKmk_300.png |
| 2 | 06:36–07:08 | USDT dominance | USDT | 11-18 intraday | 8.102% (O 7.993 H 8.220 L 7.948, +1.39%) | `usdtDom` 8.759 (11-18), 8.545 (11-17) | +0.66 pp (+8%) | DATA | Denominator (total crypto mcap) differs: Burrito total $2.10T on 11-18 vs TV TOTAL $2.16T (frame at 19 Nov in ixMSi). F/HNuV6mayKmk_430.png |
| 3 | 05:06–06:06 | BTC/USDT.D history lows (Nov 2018, Mar 2020, 2022) | BTC/USDT.D | history | visual: Nov 2018 reset to lows, Mar 2022 "same level as now" | 2018-12-15 low 1,386; 2020-03-12 1,245; 2022-11-21 1,629; 2022-03 ≈ 9–12k vs 7,200 now | n/a | MATCH (shape) | The same reset structure appears in Burrito's series. Levels are not comparable 1:1 because of #2 |
| 4 | 08:11–09:46 | Aggregate stablecoin mcap | All stables | 11-18 | STABLE.C C $293.88B (O 294.34 H 294.47 L 293.76, −0.27%), 1W −0.91% | DefiLlama aggregate $287.16B (11-18); 7-day −0.96% | −2.3% | DATA | Different stablecoin universe (TradingView STABLE.C vs DefiLlama `stablecoincharts/all`). The weekly change matches. F/HNuV6mayKmk_545.png |
| 5 | 09:11 | Stablecoin Feb and July support | All stables | 2026 | "~$305B" at the Feb and Jul lows | Feb low $299.8B (02-01), Jul–Aug low $295.9B (08-11) | −2% to −3% | DATA | Same universe gap as #4. "Broke below the Feb/Jul lows in Q4" also holds in Burrito: Q4 low $287.2B on 11-18 |
| 6 | 10:19–11:21 | BTC ROI after first hike, day 5 | BTC | 2022-03-21 / 2026-09-21 | Mar 2022 1.00; Sep 2026 1.14 | 0.997; 1.137 | ≤0.003 | MATCH | `event-studies.json` roi-after-first-rate-hike. F/z650.png |
| 7 | 10:49 | First hike, day 259 | BTC | 2022-11-30 | Mar 2022 0.42 | 0.417 | 0.003 | MATCH | F/z692.png |
| 8 | 10:19 | ROI since Sep 2026 hike (latest) | BTC | ~11-18 intraday | 0.841 | 0.852 (11-17 close), 0.828 (11-18 close) | within the day's range | MATCH | 0.841 × 76,206 = 64.1k, which equals BTC at recording time |
| 9 | 11:21–11:53 | NDX YTD ROI latest | NDX | 11-17 | 1.069 | 1.0694 | 0.000 | MATCH | Base = prior-year close in both. F/z722.png |
| 10 | 11:21 | NDX YTD 2018 at Dec 7 | NDX | 2018-12-07 | 1.03 | 1.0339 | 0.004 | MATCH | F/z722.png |
| 11 | 12:23 | Nasdaq "new low yesterday" (weekly bar) | NDX | wk of 11-16 to 11-17 | L 26,580.86, C 27,001.78, −941.95 (−3.37%) | L 26,580.86, C 27,001.78, vs 11-13 close 27,943.74 = −941.96 | 0 | MATCH | Exact. Below the summer low (07-29 L 27,176). F/HNuV6mayKmk_885.png |
| 12 | 12:23–12:54 | COIN weekly bar (Oct 26 wk) | COIN | wk 2026-10-26 | H 163.60 L 136.89 C 143.54 −20.91 (−12.72%) | H 163.6 L 136.89 C 143.54, prev 164.45 → −20.91 | 0 | MATCH | Exact. F/HNuV6mayKmk_775.png |
| 13 | 12:54 | COIN lows | COIN | 2026 | Feb low, summer low, broken; day low 114.11 | Feb 12 L 139.36, Jul 31 L 139.11; 11-17 L 114.11 | 0 | MATCH | |
| 14 | 12:54–13:54 | MSTR weekly bar + summer low | MSTR | wk 11-16 to 11-17 | L 96.35 C 96.50 −15.12 (−13.55%); 81.81 marked | L 96.35 C 96.50, prev wk close 111.62 → −15.12; summer low 81.81 (06-26) | 0 | MATCH | F/HNuV6mayKmk_805.png, _860.png |
| 15 | 14:24–14:57 | Gold spot (intraday) | XAU | 11-18 | C 3,777.775 −106.165 (−2.73%) | GC=F 11-18 C 3,741.9 (L 3,721.8 H 3,859.3), prev 3,864.2 | −0.9% at close | DATA | Spot vs front-month futures, plus intraday vs close. F/HNuV6mayKmk_900.png |
| 16 | 41:43–42:46 | Gold for ratio-10 calc | XAU | 11-18 | 3,783 / 3,785 | 3,741.9 close | −1.1% | DATA | Same as #15 |
| 17 | 15:27 | DXY level | DXY | 11-18 intraday | 103.768 (+1.805, +1.77% MTD); "almost 104" | 103.86 close; Nov MTD +1.98 vs Oct close 101.88 | +0.09% | MATCH | Oct close 101.963 (TV) vs 101.88 (Burrito): source difference of 0.08%. F/HNuV6mayKmk_940.png |
| 18 | 15:58 | DXY "back at 98" | DXY | Aug–Sep 2026 | ~98 | lows 98.77–98.8 (Aug–Sep closes) | <1% | MATCH | |
| 19 | 17:00 | DXY "January when trading 95" | DXY | Jan 2026 | ~95 | Jan low 95.55 intraday (01-27), close low 96.22 | +0.6% | MATCH | Intraday basis |
| 20 | 15:27 | DXY targets 103 / 105–106 | DXY | | levels | n/a | | NO-EQUIV | No target lines in Burrito |
| 21 | 14:57 | Market-implied hikes (FedWatch) | FFR futures | 11-18 | 1 hike Dec + 2 more | none | | NO-EQUIV | No fed funds futures data |
| 22 | 16:29 | DXY presidential path, Trump 2 day 250 | DXY | 2025-09-27 | rebased 89.8, −10.2% | −10.24% (day 249) / −10.46% (day 252) | ≤0.3 pp | MATCH | Burrito base 2025-01-17 (last trading day before the Jan 20 holiday), ITC "inauguration". F/z1010.png |
| 23 | 17:31 | Gold Q1/summer/Q4 lows | XAU | 2026 | pattern: Q1 low, summer low, Q4 low | Jan 2 C 4,329.6; Jul 16 C 3,992.1; Nov 18 C 3,741.9 | | MATCH (shape) | |
| 24 | 17:31 | Silver Q1/summer/Q4 lows | XAG | 2026 | same pattern | Mar 26 67.67; Jul 16 55.90; Nov 18 45.00 | | MATCH (shape) | |
| 25 | 18:02 | Gold 2022 bottom "week of September (26)" | XAU | 2022 | late Sep 2022 | GC=F weekly low wk of 09-26 L 1,622.2; absolute low 2022-11-03 L 1,618.3 / C 1,630.9 | 4 days, 0.2% | DATA | Futures put the low on Nov 3 by $4. Spot XAUUSD bottoms in late September. A "gold bottom date" study on GC=F would pick November |
| 26 | 18:32 | Gold 2018 bottom mid-Aug | XAU | 2018 | mid-Aug | 2018-08-16 (L 1,161.4) | 0 | MATCH | |
| 27 | 18:02–18:32 | BTC bottoms 2022, 2018 | BTC | | ~1.5 months after Sep 2022; mid-Dec 2018 | 2022-11-21; 2018-12-15 | | MATCH | |
| 28 | 20:06 | Gold 2008 bottom Oct; stocks Mar 2009 (5 months) | XAU, SPX | | Oct 2008; Mar 2009 | gold 2008-10-24 intraday L 681 (close low 11-13); SPX 2009-03-09 close (weekly bar −51.71 to 683.38 matches TV exactly) | | MATCH | F/HNuV6mayKmk_1240.png |
| 29 | 21:08 | NFLX lows | NFLX | 11-17 | L 59.41 C 59.68 −2.47 (−3.97%) | L 59.41 C 59.68, prev wk close 62.15 → −2.47 | 0 | MATCH | F/HNuV6mayKmk_1285.png |
| 30 | 22:11 | Sept-midterm-hike ROI latest | BTC | ~11-18 | 0.840 | 0.852 (11-17) / 0.828 (11-18) | | MATCH | F/z1382.png |
| 31 | 22:11 | Sept-midterm-hike day 124 | BTC | 2019-01-28 / 2023-01-23 | Sep 2018 0.53; Sep 2022 1.24 | 0.531; 1.241 | ≤0.001 | MATCH | F/z1382.png |
| 32 | 23:45–25:16 | IPO study, normalized day −30 | BTC | SpaceX 06-12, Anthropic 11-19 | Day −14: SpaceX −7.30%, Anthropic −8.53% | −7.38%, −8.36% | ≤0.17 pp | MATCH | Burrito `roi-around-ipo` renormalised to day −30. F/HNuV6mayKmk_1525.png |
| 33 | 25:46 | IPO study day −4 | BTC | 06-08 / 11-15 | SpaceX −20.44%, Anthropic −21.43% | −20.46%, −21.29% | ≤0.14 pp | MATCH | F/z_ipo.png |
| 34 | 25:16 | Post-IPO BTC low (SpaceX) | BTC | | ~−26% at day 18 | −26.08% at day 18 (06-30) | 0 | MATCH | |
| 35 | 26:16 | IPO day for SpaceX | — | | Ben says "June 11" in speech; his chart uses June 12 | 2026-06-12 | | MATCH | Burrito agrees with ITC's chart (first SPCX bar is 06-12) |
| 36 | 29:20 | Shutdown average: "~20% drop through the shutdown" | BTC | | ~−20% (avg min ≈ −20% near day 16) | mean of 7 windows min −20.77% at day 16 | <1 pp | MATCH | F/z1780.png |
| 37 | 29:51 | Current path: "already dropped 10" | BTC | day −28 (11-14) | −10.18% | −10.23% | 0.05 pp | MATCH | F/z1780.png |
| 38 | 28:50 | Shutdown average at day −28 | BTC | | −3.32% | −3.85% | 0.53 pp | DATA | Per-window source differences (CoinGecko vs blockchain.info/Binance), in particular the one-day shift of the 2013 window (#39) |
| 39 | 27:18 | 2013 (Oct 1) shutdown, day −11 | BTC | 2013-09-20 | −5.84% | −3.38% | 2.5 pp | DATA | **Burrito's pre-2017-08 BTC closes (blockchain.info) lag CoinGecko by one day.** Shifting Burrito's 2013 series by one day gives exactly −5.84%. The Silk Road crash (Oct 2, 2013) appears in Burrito on 10-03 (127.54 → 103.85). F/HNuV6mayKmk_1645.png |
| 40 | 30:51 | MVRV-Z latest | BTC | 11-17 | 0.370 | `mvrvZ` 0.715 (11-17), 0.594 (11-18) | ×1.9 | MATH | See Math issue 1. With ITC's stated formula (σ of market cap), Burrito gives 0.367 on 11-17. F/HNuV6mayKmk_1866.png |
| 41 | 30:51 | MVRV-Z below zero at past bottoms (2011, 2015, 2018–19, 2020, 2022); not this cycle | BTC | history | yes / not yet | both formulas negative in those years; 2026 min 0.34 (current formula), 0.18 (mcap-σ) | | MATCH (sign) | Peak magnitudes differ ~1.3–1.6×: 2013 13.5 vs 10.7, 2017 12.3 vs 10.1, 2021 7.9 vs 7.2 (ITC chart axis tops near 10.5) |
| 42 | 31:22 | Realized price | BTC | 11-17/18 | "~54K" | 53,559 (11-17), 53,476 (11-18) | −0.8% | MATCH | rcap ÷ supply, CoinMetrics |
| 43 | 31:57 (ITC tooltip) | Price vs realized price, 2018-11-23 | BTC | 2018-11-23 | price 4.29K, realized 4.8K | price 4,289.9, realized 4,810.3 | 0 | MATCH | Same CoinMetrics source. F/z1895.png |
| 44 | 31:57, 42:13 | Balanced price | BTC | latest / 2026-10-15 | 37.67K; 38.14K (Oct 15) | — | | NO-EQUIV | Needs CDD / transferred price |
| 45 | 31:57 | Terminal price | BTC | latest | 334.83K | — | | NO-EQUIV | Needs CDD |
| 46 | 32:28–33:00 | On-chain risk (all 9 inputs incl. RHODL, supply P/L) | BTC | 2026-11-18 | 0.196 | n/a (no RHODL/supply-P/L) | | NO-EQUIV | F/HNuV6mayKmk_1985.png |
| 47 | 33:00 | On-chain risk (7 inputs, RHODL and supply P/L off) | BTC | latest (11-17/18) | 0.188 | 0.3047 (11-17), 0.2956 (11-18) | +0.11 | MATH | See Math issue 2 |
| 48 | 33:00 | On-chain risk history (tooltips) | BTC | 2025-05-03 / 2019-05-01 / 2026-09-14 / 2012-05-10 | 0.483 / 0.251 / 0.284 / 0.172 | 0.565 / 0.318 / 0.393 / null (starts 2013) | +0.07 to +0.11 | MATH | Systematic upward bias at mid/low levels. F/zr1.png, zr2.png, zr3.png |
| 49 | 33:30 | On-chain risk at Mar 2020 low | BTC | 2020-03-12 | "goes below 0.1 including the wick" | 0.174 | > +0.07 | MATH | Same issue; Burrito's Fees and MCTC inputs stay high in 2020 |
| 50 | 36:34–37:35 | 60k support / 80k Q3 high | BTC | 2026 | ~60k Feb and summer lows; ~80k Q3 high | Feb low 2026-02 ~60k; summer low 57,800 (07-01 L); Q3 high 87,396 (09-21) | | MATCH (approx) | Ben's "80k" understates the Sep high |
| 51 | 38:37–40:43 | (TOTAL3 − USDT)/BTC ratio | Alts/BTC | 11-18 (weekly) | 0.37; alt-season floor "0.25" | (total − btc − eth − usdt)/btc = 0.342 (11-18); `altBtc` (ex all stables, incl ETH) 0.432 | −0.03 | DATA + CONVENTION | Burrito has no TOTAL3-ex-USDT series. Its alts-vs-BTC excludes all stables and includes ETH, so it does not map to Ben's 0.25 level. Universe gap as #2. F/HNuV6mayKmk_2372.png |
| 52 | 41:13 | BTC/gold ratio | BTC/XAU | 11-18 | 17 | 16.85 (11-18) | −0.9% | MATCH | F/HNuV6mayKmk_2475_z.png |
| 53 | 41:43 | Target ratio 10 → BTC ≈ $37.8k | BTC/XAU | | 10 × 3,785 = 37,850 | 10 × 3,741.9 = 37,419 | −1.1% | DATA | Gold source (#15) |
| 54 | 40:43 | BTC/silver ratio | BTC/XAG | | swept prior low (visual); header read 1,787 is a cursor bar, not current | 1,401.6 (11-18) | | MATCH (shape) | The current-bar value isn't readable |
| 55 | 21:38, 34:01 | Midterm Q4 "window of weakness", Jan 2015 analog | BTC | | qualitative | ytd-roi / roi-after-cycle-peak | | NO-EQUIV (no number) | |
| 56 | 27:48 | 11/11, 10/10, 12/12 anniversary crashes | BTC | | qualitative | price | | NO-EQUIV (no number) | |

Verdict counts (56 rows): MATCH 34 (including shape-only), DATA 10, DATA+CONVENTION 1, MATH 4 rows (2 issues), NO-EQUIV 7.

## Math issues

### 1. MVRV-Z divides by the σ of (mcap − rcap); ITC divides by the σ of market cap
- Evidence: ITC "Latest 0.370" (F/HNuV6mayKmk_1866.png). ITC's description reads "(Market Cap − Realized Cap) / (Standard Deviation (Market cap))". Burrito `scripts/compute-onchain.ts` lines 64–72 accumulate the running mean and σ of `diff = mcap − rcap`.
- Reproduction (`scripts/mvrvz.py`): with an expanding population σ of **market cap** over all CoinMetrics rows, MVRV-Z = 0.367 on 2026-11-17 (ITC 0.370) and 0.305 on 11-18. Burrito's current formula gives 0.715 and 0.594. The historical peaks also line up with ITC's axis: 2013-04 10.66, 2017-12 10.09, 2021-02 7.15 (current formula: 13.5, 12.3, 7.9).
- Fix: in `compute-onchain.ts`, accumulate `sum`/`sumSq` of `mcap` instead of `diff`. Zero crossings are unchanged, so signals stay put, but the magnitudes and the 0.1 / 6 thresholds move. The on-chain composite's MVRV-Z input changes slightly too.

### 2. Burrito's on-chain risk reads +0.07 to +0.11 above ITC at mid and low levels
- Evidence: ITC 0.188 (latest) vs Burrito 0.305/0.296. ITC tooltips: 2025-05-03 0.483 vs 0.565, 2019-05-01 0.251 vs 0.318, 2026-09-14 0.284 vs 0.393. Ben says 2020 dipped below 0.1 with the wick; Burrito shows 0.174 on 2020-03-12.
- Burrito method (`scripts/lib/onchainRisk.ts`): expanding percentile rank of 5 inputs (MVRV, MVRV-Z, Puell, MCTC ÷ 365d mean, fees 7d ÷ 730d), averaged. ITC uses 7 inputs: Puell, MVRV, MVRV-Z, fees, terminal price, MCTC, miner-cap/thermocap (mCTC). ITC's normalisation is unknown; its chart starts in 2010, Burrito's in 2013.
- Tests (`scripts/ocrisk.py`, 9 reference points):
  - Burrito's expanding percentile with the mcap-σ Z: 0.294 now; ITC lows (2018-12 0.024, 2022-11 0.091) match, but mid-range values stay ~0.07–0.11 high.
  - Full-history percentile: no better (0.295 now; 2024-03 0.825 vs ITC 0.64).
  - Full-history min-max of log inputs: worse at the lows (2018-12 0.114 vs ~0.015, 2022-11 0.20 vs 0.08).
  - None reproduces ITC within ±0.02. The residual is concentrated where Fees and MCTC rank high (11-18: puell 0.37, mctc 0.35, fees 0.37 vs mvrv 0.19, Z 0.20). ITC's two inputs Burrito lacks (terminal price, mCTC) are both low now (the terminal-price ratio is near its floor), which pulls ITC's average down.
- Proposed next step for the risk-formula research: (a) drop the fees input, or reduce its weight, and test again; (b) add a terminal-price proxy once CDD is available; (c) min-max each input on its own diminishing-returns trend rather than ranking it. Store ITC tooltip points from these frames as calibration targets: (2012-05-10 0.172), (2019-05-01 0.251), (2025-05-03 0.483), (2026-09-14 0.284), (2026-11-17/18 0.188), (2026-11-18 all-9 0.196).

## Data issues
- **Pre-2017-08-17 BTC closes are shifted one day late** (blockchain.info `market-price` rows labelled day D carry D−1's close, measured against CoinGecko/Bitstamp). Evidence: the 2013 shutdown window at day −11 is −5.84% on ITC and −3.38% in Burrito; shifting Burrito by one day reproduces −5.84% exactly. The Oct 2, 2013 Silk Road crash lands on 10-03 in Burrito. This affects every event study, cycle date and day count before Aug 2017 (2013–2015 bottoms/tops, the 2015 first-hike window, halvings 2012/2016). Fix: shift blockchain.info rows −1 day in `scripts/backfill.ts`, or source pre-2017 from CoinGecko/Bitstamp.
- **Binance BTCUSDT overstates USD prices during USDT discounts** (Nov 2018 USDT traded ~2–3% below $1). Ben's TradingView BTCUSD closes: 2018-11-15 5,576.96, 11-17 5,502.62, 11-20 4,354.46, 11-21 4,544.50. Burrito: 5,753.40, 5,628.29, 4,558.86, 4,661.07, which is +2.3% to +4.7%. This affects the 2018 cycle low, drawdowns, the Dec 2018 shutdown window (−26.15% ITC vs −26.51% Burrito) and RSI (see ixMSi_KX89s.md). Fix: for 2017-08 to ~2019, use a USD pair (Bitstamp/Coinbase), or divide by the USDT/USD price.
- **Total crypto market cap universe**: Burrito's ~30 coins plus DefiLlama stables gives $2.10T vs TradingView TOTAL $2.16T, so USDT.D (8.76 vs 8.10), BTC.D (60.3 vs 59.4), BTC/USDT.D and the alt ratios are all biased.
- **Stablecoin aggregate** (DefiLlama) is about 2–3% below TradingView STABLE.C ($287.2B vs $293.9B).
- **Gold** is GC=F front-month futures, not spot. Closes differ ~1% from spot, and the 2022 low moves from late September (spot) to Nov 3 (futures).
- Small source differences for BTC since 2017 (Binance vs TradingView index): 2026-06-11 H 63,933 vs 63,842 (+0.14%), C 63,626 vs 63,562 (+0.10%). Within tolerance.
