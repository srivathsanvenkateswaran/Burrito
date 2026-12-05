# Gold: Dubious Speculation (81PqhlATQSo, 2026-11-29)

Burrito source: `burrito-metals` for long history (`data/raw/gold/daily.json` is Bundesbank Frankfurt fixing 1968-06-18 → 1998, then GC=F futures from 2000-08-30, through 2026-12-01; `monthly-history.json` is the World Bank Pink Sheet). Gold metrics in `burrito-itc` and `burrito-metals` are identical for the values below. Macro from `burrito-itc/data/raw/fred`.
Recorded on 2026-11-27 (TradingView "Market closed", last bar Nov 27; ITC risk table "updated 2026-11-23"). The as-of is 2026-11-27 unless a row says otherwise.
Evidence frames: `research-local/video/frames/81PqhlATQSo_<sec>.png`. Scripts: `scratchpad/validation/scripts/` (`goldm.ts` runs the repo's `monthEndCloses`/`monthlyTrend`/`spliceMonthly`; `ytdavg.py`, `ytdavgff.py`, `wk.py`).

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Abs/rel diff | Verdict | Diagnosis | Frame |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:30 | Spot price | Gold | 2026-11-27 | "3,600"; TV TVC:GOLD 3,653.55 | close 3,639.6 | −0.4% | MATCH (±1%) | GC=F futures settle vs spot | `_35.png` |
| 2 | 00:58 | CPI inflation YoY | US CPI | Sep 2026 | ITC "Latest 3.74% (2026-09-01)", YoY NSA | CPIAUCSL (SA) 3.717% | −0.02 pt | MATCH (±0.05 pt) | ITC uses NSA, Burrito uses SA. Oct 2025 CPI was never published, so Oct 2026 YoY is missing in both | `_58.png` |
| 3 | 00:58 | CPI YoY 2026 peak | US CPI | May 2026 | chart peak ≈4.2% | 4.167% | ≈0 | MATCH | | `_58.png` |
| 4 | 01:06 | PCE price index YoY | US PCE | Oct 2026 | "Latest 3.84% (2026-10-01), +0.175%" | PCEPI 3.845%, change from Sep +0.176 pt | +0.005 | MATCH | | `_66.png` |
| 5 | 01:01 | Hikes priced for Dec 9, Jan 27, maybe Apr 28 | Fed | – | market-implied path | `fed-target-upper` 4.00 (realised only) | – | NO-EQUIV | No fed-funds futures | – |
| 6 | 01:31 | AI capex "basically doubling" | – | – | verbal | – | – | NO-EQUIV | | – |
| 7 | 02:33 | DXY level and weekly candle | DXY | wk 2026-11-23 | "already at 104"; TV O103.840 H104.530 L103.475 C104.035 +0.195 (+0.19%) | O103.84 H104.53 L103.48 C104.01 +0.19% | −0.02% | MATCH | | `_270.png` |
| 8 | 02:33 | DXY 52-week low | DXY | 2026-01-27 | TV 95.551 | 95.55 | 0 | MATCH | | `_170.png` |
| 9 | 02:33 | 2018 DXY base, weekly candle | DXY | wk 2018-11-05 | L95.678 C96.905 +0.363 (+0.38%) | L95.68 C96.91 +0.38% | 0 | MATCH | | `_170.png` |
| 10 | 03:04 | 2021 DXY low, weekly candle | DXY | wk 2021-05-17 | L89.650 C90.017 −0.304 (−0.34%) | L89.65 C90.02 −0.33% | 0 | MATCH | | `_240.png` |
| 11 | 02:33 | DXY target 105–106 / trendline 106.452 | DXY | – | 105–106 | – | – | NO-EQUIV | Drawn trendline | `_170.png` |
| 12 | 04:07 | Gold bottomed when the dollar topped (2022) | Gold, DXY | 2022 | qualitative | DXY peak 2022-09-27/28 (114.11 close, 114.78 high); gold futures low close 2022-11-03 (1,630.9), a double bottom with late Sep | ~5 wk | MATCH | | `_270.png` |
| 13 | 04:38 | YTD ROI 2026, latest | Gold | 2026-11-27 | 0.847 | 0.841 (3,639.6 ÷ 4,329.6, first 2026 close on 01-02) | −0.7% | MATCH (±1%) | Spot vs futures | `_285.png` |
| 14 | 04:38 | YTD ROI 2026 peak | Gold | late Jan | ≈1.23 (chart) | 1.228 (01-29) | ≈0 | MATCH | | `_285.png` |
| 15 | 04:38 | YTD ROI on Mar 30, 2026 | Gold | 2026-03-30 | tooltip 1.03 | 1.045 (4,526 ÷ 4,329.6) | +1.5% | DATA | Futures vs XAUUSD spot (ITC base ≈4,313.5 vs futures 4,329.6). The gap on that day is larger than the usual basis and remains unexplained | `_285_tt.png` |
| 16 | 04:38 | YTD ROI on Mar 30, 2018 | Gold | 2018-03-29 | tooltip 1.0x (last digit hidden by the cursor) | 1.007 (03-29; no row on Good Friday 03-30) | – | MATCH | | `_285_tt.png` |
| 17 | 05:00 | Midterm-year average (1970–2022, start year 1969) | Gold | 11-27, 12-31 | ≈1.12 at Nov 27, ≈1.15 at Dec 31 (log-axis read) | 1.105 / 1.146 (14 years, forward-filled like `ytdAverage`) | −0.015 / −0.004 | MATCH (±0.02) | Without forward fill, only 8–10 years share any given month-day, so filling is required | `_300.png` |
| 18 | 05:08 | Monthly BMSB (20M SMA, 21M EMA): price below | Gold | Nov 2026 | below the band | Nov close 3,639.6 < 21M EMA 3,903.3 < 20M SMA 4,070.3 (`monthlyTrend` on month-end closes) | – | MATCH | | `_345.png` |
| 19 | 05:08 | Monthly candle Nov 2026 | Gold | Nov 2026 | TV L3,426.720 C3,653.550 −221.640 (−5.72%), so the Oct close was 3,875.19 | Nov low 3,425.2, close 3,639.6; Oct month-end close 3,898.9 | Oct +0.6% | MATCH (±1%) | Futures vs spot | `_540.png` |
| 20 | 05:38 | 1970s correction depth | Gold | 1974-12 → 1976-08 | "about 49%"; TV −95.246 (−48.72%) | 47.9% (197.872 on 1974-12-30 → 103.149 on 1976-08-31) | −0.8 pt | DATA | Bundesbank daily fixing (one print a day) vs TVC spot monthly high/low | `_360.png` |
| 21 | 05:38 | 2008 correction depth | Gold | 2008-03 → 2008-10 | "33%"; TV −349.697 (−33.93%) | intraday 32.9% (1,014.6 → 681.0); close-based drawdown chart 29.7% (1,003.2 → 704.9) | −1.0 / −4.2 pt | CONVENTION | Close vs high→low, plus front-month futures high (1,014.6) vs spot (~1,031) | `_372_c.png` |
| 22 | 06:09 | Current correction depth | Gold | 2026-11-25 low | "38%"; TV −2,142.547 (−38.29%) | intraday 38.7% (5,586.2 on 01-29 → 3,425.2 on 11-25); close-based trough −33.9% (11-20), −31.6% on 11-27 | +0.4 / −4.4 pt | CONVENTION | `ta.json` drawdown is close-based; Ben measures high→low | `_372_c.png` |
| 23 | 07:42 | Monthly RSI(14), 1970s high | Gold | 1973–74 | "like 95" | 94.5 (1973-06) | −0.5 | MATCH (±2) | Wilder RSI(14) on month-end closes | `_480.png` |
| 24 | 07:42 | 1980 high on a lower monthly RSI | Gold | 1980-01 | lower high | 90.7 (< 94.5) | – | MATCH | | `_510.png` |
| 25 | 08:13 | 1976 monthly RSI low | Gold | 1976-08 | "down to 31" | 32.0 | +1.0 | MATCH (±2) | World-Bank-only series gives 31.1 | `_510.png` |
| 26 | 08:13 | 2008 monthly RSI high | Gold | 2008-02 | "85"; TV label 85.93 at Feb '08 | 85.9 | 0 | MATCH | | `_510.png` |
| 27 | 08:13 | 2011 bull-market high monthly RSI | Gold | 2011-08 | "like 79" | 79.9 | +0.9 | MATCH (±2) | | `_510.png` |
| 28 | 07:12 | 2026 monthly RSI high | Gold | 2026-02 | "already went to 95" | 95.2 | +0.2 | MATCH | | `_480.png` |
| 29 | 09:13 | CPI YoY overlaid on gold, 1970s waves | CPI, Gold | 1970s | qualitative | CPI from 1947 and gold from 1968 both exist; no overlay chart | – | NO-EQUIV | | `_600.png` |
| 30 | 12:44 | Price risk | Gold | 2026-11-23 | ITC 0.404 at $3,654.62 | 0.939 (11-23), 0.938 (11-27) | +0.535 | MATH | See M1 | `_782.png` |
| 31 | 12:44 | Price at risk 0.000 | Gold | 2026-11-23 | $3,055.51 | Burrito risk ladder: 0.1 → $867.40 (no 0.0 row) | – | MATH | See M1 | `_790.png` |
| 32 | 12:44 | Price at risk 0.250 / 0.500 | Gold | 2026-11-23 | $3,412.96 / $3,812.46 | 0.2 → $1,240.62, 0.3 → $1,670.96, 0.5 → $1,780.57 | −53% at 0.5 | MATH | See M1 | `_782.png` |
| 33 | 12:44 | Price at risk 1.000 | Gold | 2026-11-23 | $5,081.97 | 0.9 → $3,091.05 (no 1.0 row) | – | MATH | See M1 | `_782.png` |
| 34 | 13:15 | "Could drop to ~3,000 per the risk metrics" | Gold | – | ≈ risk 0 ($3,055) | $3,000 maps to risk ≈0.89 | – | MATH | See M1 | `_790.png` |

## Math issues

### M1. Gold price risk: ITC's model is a short-cycle oscillator, Burrito's is a long-run log-time fan (#30–#34)
- **Evidence.** ITC's "Historical Price & Risk Metric" (frame `_782.png`) swings between 0 and 1 many times between 1980 and 2026. The latest value is 0.404, with the 1-year ladder at 0 → $3,055.51, 0.25 → $3,412.96, 0.5 → $3,812.46, 1.0 → $5,081.97. Burrito `daily.json` (`computeAsset`, `fanPosition` over a quantile fan around a log-time regression fit on 1968→2026, fair $1,780) gives 0.938. Burrito's `riskLevels` put 0.5 at $1,780.57 and 0.9 at $3,091.05.
- **Structure of ITC's ladder.** Each 0.025 step from 0.000 to 0.550 multiplies price by 1.0111–1.0112 (e.g. 3,412.96/3,375.36 = 1.01114, 3,898.05/3,855.01 = 1.01117), so on that range ln(price) is linear in risk with slope 0.443 per unit. Extending that line to 1.0 gives $4,759, but the table has $5,081.97, so the mapping is non-linear above ~0.55.
- **Risk 0 sits on the 200-week SMA.** With Burrito data, the 200-week SMA of weekly closes on 2026-11-23 is $3,063.2, 0.25% from ITC's $3,055.51. The nearest weekly SMA lengths are 201 → 3,057.6 and 200 → 3,063.2; the nearest daily SMA is 960 rows → 3,061.2. ITC's risk 1.0 is at 1.66× that SMA. Hypothesis for the formula research: ITC's gold risk is a normalised function of ln(price ÷ 200W SMA), linear in log-extension at the bottom and compressed toward the top (possibly a percentile or rank transform of the historical extension), not a position inside a log-time regression fan. Test: compute r(t) = F(ln(P/SMA200W)) over 1980–2026, check that it oscillates 0–1 like ITC's red line, and fit F so that 0 ↔ ratio ≈1.00 and 1 ↔ ratio ≈1.66 today.
- **Side finding: Burrito's "200W" SMA isn't 200 weeks on 5-day assets (CONVENTION).** `W(ppy)` in `scripts/lib/metrics.ts` uses `200 × round(7·ppy/365)` rows: 1,000 rows for gold at ppy = 252. Holidays make 1,000 trading rows ≈ 3.97 years ≈ 207 weeks. On 2026-11-23, gold `sma200w` = 3,012.99 against 3,063.2 from 200 actual weekly closes (−1.6%). The same applies to `sma20w`/`ema21w`/`sma50w` (100/105/250 rows) on every trading-day asset. Fix: resample to weekly closes (last close of each ISO week) and take the SMA/EMA there, or use a calendar-day window (200×7 days). This matters for the risk research if the 200W SMA turns out to be the anchor.

## Data issues
- **Close-based drawdowns (CONVENTION, #21, #22).** On intraday high→low Burrito gives 38.7% (current) and 32.9% (2008), against Ben's 38.29% and 33.93%. The rest of the 2008 gap is the front-month futures high (1,014.6) vs spot (~1,031).
- **Pre-2000 gold is a once-a-day fixing (#20).** The Bundesbank Frankfurt fix has no intraday range, so the 1974–76 drop reads 47.9% vs 48.7% on TVC spot.
- **Futures vs spot (#13, #15, #19).** GC=F vs XAUUSD: 0.4–0.7% on most days, but 1.5% on 2026-03-30 in YTD terms. That one is unexplained; possible causes are a contract-roll day or a spot print timed differently.
- **CPI SA vs NSA (#2).** ITC's headline YoY uses CPI NSA; Burrito uses CPIAUCSL (SA). The gap is 0.02 pt this month.
