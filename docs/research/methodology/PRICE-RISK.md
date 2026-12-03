# ITC price risk and regression models: evidence, hypotheses, tests

> **Update, later on 2026-12-02: the BTC formula is recovered and the same family fits SPX. Section 0 below is the final model and supersedes the hypotheses, "most likely model" and implementation sections further down, which are kept as the record of what was tried.**

## 0. Final model

### 0.1 Formula (BTC, alts, equities/indices, fx)

```
x_i    = close_i / SMA_350(close)_i            # 350 rows; partial window at the start (min_periods = 1)
lo     = min x_j                               # over history, j >= 30
u_i    = (x_i - lo) * T_i^k                    # T = day count (see table)
hi     = max u_j
risk_i = clip(u_i / hi, 0, 1) ^ q
```

| Class | k | q | T | Evidence it was fitted to |
|---|---|---|---|---|
| BTC | 0.83 | 0.52 | calendar days since 2010-07-17, plus 1 | ladder, digitised chart 2010–2024, dashboard values, band histogram |
| Other crypto | 0 | 0.52 | – | dashboard 2026-11-30 (7 coins); Ben says alts carry no diminishing-returns adjustment |
| Equities, indices | 0.1 | 1.25 | row index from the first data row | SPX digitised chart 1930–2023 and quotes |
| FX (DXY) | 0 | 0.52 | – | one dashboard value |

350 rows is 50 weeks of daily crypto closes, Ben's "50-week" length. SPX also prefers 350 rows over 250 (chart MAE 0.021 vs 0.035).

Risk → price at a given date is closed-form, which is what ITC's ladder shows: `P(r) = SMA_350 * (lo + r^(1/q) * hi / T^k)`.

No-look-ahead variant: take `lo` and `hi` over rows up to i only (recompute `hi` whenever a new `lo` arrives). For BTC the two agree from 2018 on, because `lo` was set on 2015-01-15 and `hi` on 2017-12-16.

Reference implementation: `analysis/ref_risk.py`.

### 0.2 How the BTC formula was pinned

- The 2024-07-23 ladder is a pure power law: `risk = ((P - 17,050)/(164,844 - 17,050))^0.52` reproduces rows 0.1–1.0 and the $1,000-grid USD table to ±0.001. So risk is a power of something linear in price, which rules out log ratios. The bottom rows (0–0.075) are a linear interpolation on that $1,000 grid between risk(17,000) = 0 and risk(18,000) ≈ 0.073.
- `17,050 / SMA_350` on that date is 0.3505. The all-time minimum of `close/SMA_350` is 0.3504 (2015-01-15). The zero level is the historical minimum of the ratio, and the MA is 350 days (364 or 374 put the zero at $16.4k or $15.9k).
- Tops in April 2013 and December 2017 both read 1.0 on the chart. `(x - lo)` at those tops is 11.5 and 5.2 at day counts 1,558 and 3,269 since genesis, which needs a time weight close to T^1 from genesis, or T^0.83 from the first price row. k = 0.83 puts risk 1 at $164,971 on 2024-07-23 (ladder $164,844).
- Out-of-sample checks, not used in the fit: chart tooltips 2015-02-11 0.118 (model 0.121), 2022-10-23 0.227 (0.242), 2020-03-17 0.218 (0.241); time-in-band histogram [2.3, 12.5, 14.7, 22.5, 21, 17.3, 6, 2.5, 1.3, 0.2]% against model [1.0, 12.3, 14.7, 22.6, 20.9, 17.8, 6.5, 2.5, 1.2, 0.3]%.

### 0.3 Fit

BTC (`analysis/btc_k.py`, `final3.py`):

| Evidence | Fit |
|---|---|
| Digitised chart 2010–2024, monthly low/high (597 columns) | MAE 0.016 (digitisation noise ≈0.02); no-look-ahead variant 0.047, all of the gap before 2018 |
| Ladder rows 0.1–1.0 | mean abs error 0.0006 |
| 19 quoted/dashboard points | RMSE 0.032 |
| 2022-11-30 / 2025-11-30 / 2026-10-30 / 2026-11-30 | 0.242 / 0.420 / 0.484 / 0.388 vs ITC 0.234 / 0.412 / 0.473 / 0.381 |

Two of Ben's spoken numbers disagree with his own chart and are treated as misremembered: March 2020 "0.12–0.135" (chart tooltip 0.218) and "0.2–0.3 band" on 2026-06-14 (model 0.34 at the close in the data).

SPX (`analysis/final1.py`): chart MAE 0.021 over 1930–2023 (1,295 columns), quotes RMSE 0.047, 2026-11-30 0.616 vs ITC 0.622. Largest miss: March 2003 low 0.34 vs 0.22.

Other assets, 2026-11-30 (`analysis/ref_risk.py`): DXY 0.751 vs 0.783; ETH 0.354 vs 0.472; SOL 0.266 vs 0.327; DOGE 0.118 vs 0.057; seven-coin MAE ≈0.07. Burrito's ETH, DOGE and several other histories start years after ITC's, which moves `lo` and `hi`.

### 0.4 Gold and other commodities: still an approximation

The family above does not fit gold (chart MAE ≥ 0.07, ladder MAE ≥ 0.12). Gold's 2026 ladder is log-linear with a knot, not a power law. The best available model is

```
x    = ln(P/SMA_1000) + 1.3 * min(0, ln(P/SMA_150))
risk = clip((x - lo)/(hi - lo), 0, 1)        # gold: lo = -0.425, hi = 0.575
```

Chart MAE 0.054 (1991–2026), ladder MAE 0.024, 2026-11-23 0.410 vs 0.404, 2024-10-22 0.771 vs 0.688. For gold, `lo` and `hi` sit at the 0.75th and 93rd percentiles of x; other commodities use those percentiles of their own history. Confidence: low.

### 0.5 Confidence

| Class | Confidence |
|---|---|
| BTC | High on form and on N = 350, lo = historical minimum, q ≈ 0.52. Medium on the k / origin pair (k = 1 from genesis fits almost as well) |
| Equities, indices | Medium-high for SPX. Untested for single stocks |
| Other crypto, FX | Medium on form (inherited), low on constants |
| Commodities | Low |

### 0.6 Not done

- YouTube began answering "Sign in to confirm you're not a bot" during this pass, so no further videos or captions were fetched (kZidjdt3T_0 included). Later BTC ladders in the 2024–2026 "Bitcoin Risk Metric" videos would pin k.
- The 7–11% fan gap against ITC (CoinGecko start date) was not tested.
- Digitised ITC histories: `analysis/btc_itc_risk_digitised.csv` (add 0.172 years to the time columns), `analysis/spx_itc_risk_digitised.csv` (add 0.03), `analysis/gold_itc_risk_digitised.csv`.

---


Status on 2026-12-02. The exact ITC formula is unpublished ("the risk metric is not published, it's one of the few things I keep to myself", gzURqQtFfw4 00:30) and I did not recover it. What the public evidence does settle is the *class* of model, and it is not the one Burrito uses. Evidence and inference are kept apart below.

Scratch code: `scratchpad/methodology/analysis/` (Python, run with `/usr/bin/python3 -I`; numpy lives in the user site, each script adds it to `sys.path`). Frames: `scratchpad/video/frames/price-risk/`. Transcripts: `scratchpad/methodology/yt-price/*.txt`. Pine sources: `scratchpad/methodology/tv/*.json`.

## 1. What is established

1. **Burrito's fan percentile is not ITC's risk.** ITC lists the quantile fan as a separate chart ("Asymmetric Quantile Regression Fan ... recreates Figure 1 from *Bitcoin Tail Risk and Asymmetric Quantile Dynamics* ... 1%, 10%, 25%, 50%, 75%, 95%, 99% rearranged asymmetric quadratic quantile estimates", Data Source CoinGecko; frame `kx_196_desc.png`). The risk charts sit in a different group ("Historical Risk Levels: Risk model created by Benjamin Cowen", "Price Color Coded By Risk", "Time In Risk Bands", "Current Risk Levels"; frame `kx_186_c.png`). Numerically the fan reads 0.01 for BTC where ITC shows 0.38, 0.96 for SPX against 0.62, 0.94 for gold against 0.40 (section 5).
2. **"Bitcoin Risk" on the dashboard is the 2019 "classical" metric**, still live. 5cBxdOxRj94 (2023-04-28) 00:30: the price-risk composite's constituents "include the Bitcoin risk metric, this is that legacy risk metric that I created back in 2019", plus total-market-cap risk, log-regression risk, market-cap regression risk, the Cowen Corridor, Fear & Greed and optional running 1-year ROI. The 2026-11-30 dashboard lists exactly those rows (frame `kx_111_mid.png`), and the asset table's BTC "Fiat Risk" (0.380) equals the "Bitcoin Risk" row (0.381).
3. **Inputs: price only.** "based on price, time, and volatility" (_lR7SPZbGSE 14:51); "based on historical prices, time and volatility and it takes into account lengthening cycles" (gzURqQtFfw4 00:30); "developed based on the Bitcoin price alone accounting for diminishing returns from one cycle to another" (hx_neha7BVQ 03:34, June 2026).
4. **Altcoin risks are plain history-normalised, without the diminishing-returns adjustment.** ixCIHbaaygA (2020-05-02) 06:10 and 11:49: "it's been normalized accordingly ... these risk metrics for altcoins have not been optimized to account for diminishing returns and lengthening cycles". 6CiFVI24CXM 18:29: "at least for bitcoin and the total crypto market cap they do account for diminishing returns".
5. **SPX risk was "optimized" on about 100 years of data** (UXLA1e2GYZw 2020-04-13, 00:00–01:00: "optimized to past recessions even a great depression ... goes back all the way to the 1920s").
6. **The metric is an oscillator, not a trend percentile.** The gold history chart (frame `g_787_chart.png`) crosses the full 0–1 range about a dozen times between 1980 and 2026, pins at exactly 1.0 at several unrelated tops (1983, 1987, 2006, 2008, 2011, 2025–Jan 2026) and at exactly 0 at several lows (1982, 1997–99, 2013), and sits near 0.5 when price is flat for years (1994–95). BTC's time-in-band histogram is peaked, not uniform (section 2.3). A percentile rank cannot do either.
7. **Risk maps to price through an exact, analytic, date-specific ladder** (ITC asset page "Key Risks" / "Fiat Risks" tables). The whole 0→1 range covers a narrow price span: gold $3,055→$5,082 (×1.66) on 2026-11-23, BTC $17,000→$164,844 (×9.7) on 2024-07-23.
8. **No visible hindsight re-normalisation between 2020 and 2026 for the quoted values.** SPX March-2020 low is 0.29 in both the April 2020 and May 2023 videos; BTC March-2020 low is 0.12–0.135 in 2020, 2021 and June 2026 videos; 2021 top 0.91–0.94 throughout.

## 2. Calibration data (use all of it in the harness)

### 2.1 Dashboard, 2026-11-30 (Kx7sy1Evczk 01:50–02:40; frames `kx_130_left.png`, `kx_111_mid.png`, `kx_160_g2.png`)

| Asset | Price shown | Fiat Risk |
|---|---|---|
| BTC | 58,125.27 | 0.380 |
| ETH | 1,625.22 | 0.472 |
| XRP | 0.9251 | 0.272 |
| BNB | 546.24 | 0.295 |
| SOL | 70.35 | 0.327 |
| TRX | 0.2957 | 0.541 |
| DOGE | 0.05774 | 0.057 |
| LINK | 9.001 | 0.343 |
| S&P 500 | 7,355.16 | 0.622 |
| DXY | 104.014 | 0.783 |
| Gold | (row cut off) | 0.399 |

Crypto panel, columns Current / 1M ago / 1Y ago / 4Y ago: Total Market Cap Risk 0.342 / 0.459 / 0.462 / 0.173; **Bitcoin Risk 0.381 / 0.473 / 0.412 / 0.234**; Total Crypto Market Cap (trendline) 0.000 / 0.066 / 0.217 / 0.223; (Legacy) Logarithmic Regression 0.000 / 0.000 / 0.142 / 0.000; Running ROI 0.399 / 0.429 / 0.493 / 0.147; Cowen Corridor 0.028 / 0.333 / 0.084 / 0.189; Fear & Greed 0.382 / 0.526 / 0.208 / 0.001. Gauge: Summary 0.134, Price 0.189, On-Chain 0.151, Social 0.063. Validation agents add BTC risk 0.434 ("13 Nov") and 0.414 ("14 Nov").

DXY having a risk at all (0.783) rules out any model that needs a secular trend.

### 2.2 Risk ladders (exact)

**Gold, "values last updated 2026-11-23"** (81PqhlATQSo ~13:00; frames `g_781_t1.png`, `g_781_t2.png`, `g_799_t.png`). Risk → price: 0.000 3,055.51 · 0.225 3,375.36 · 0.250 3,412.96 · 0.275 3,451.05 · 0.300 3,489.40 · 0.325 3,528.23 · 0.350 3,567.56 · 0.375 3,607.14 · 0.400 3,647.46 · **0.404 3,654.62 (current)** · 0.425 3,688.03 · 0.450 3,729.10 · 0.475 3,770.66 · 0.500 3,812.46 · 0.525 3,855.01 · 0.550 3,898.05 · 0.625 4,029.65 · 0.650 4,074.67 · 0.675 4,119.94 · 0.700 4,165.71 · 0.725 4,212.21 · 0.750 4,259.21 · 0.775 4,306.71 · 0.800 4,354.45 · 0.825 4,403.18 · 0.850 4,452.66 · 0.875 4,551.60 · 0.900 4,653.52 · 0.925 4,756.92 · 0.950 4,862.80 · 0.975 4,971.14 · 1.000 5,081.97. Price → risk: 3,258.15 0.145 · 3,308.81 0.180 · 3,359.48 0.214 · 3,410.14 0.248 · 3,460.80 0.281 · 3,511.46 0.314 · 3,562.12 0.347 · 3,612.78 0.378 · 3,663.44 0.410 · 3,714.11 0.441 · 3,764.77 0.472 · 3,815.43 0.502 · 3,866.09 0.531 · 3,916.75 0.561.

Measured shape: risk is linear in ln(price) with slope 2.2573 per ln-unit from 0 to 0.85 (step 0.011075 ± 0.00001 per 0.025), then linear with slope 1.1346 from 0.85 to 1.0 (step 0.022033). The slope ratio is 1.989, not exactly 2. Single knot at $4,452.66.

**Gold, 2024-10-22** (CDpCRQjNiVU 13:48; frames `g24_a_t.png`, `g24_b_t.png`; older UI, 2-decimal risk, $50 grid): 1,450 → 0.000 · 2,350 0.52 · 2,400 0.55 · 2,450 0.57 · 2,500 0.59 · 2,550 0.61 · 2,600 0.64 · 2,650 0.66 · 2,700 0.68 · **2,719.65 0.688 (current)** · 2,750 0.70 · 2,800 0.72 · 2,850 0.74 · 2,900 0.77 · 2,950 0.79 · 3,000 0.81 · 3,050 0.83 · 3,100 0.85 · 3,500 → 1.000. Slope ≈ 1.19 per ln-unit over 2,350–3,500; average slope 1.08 below 2,350, so the 2024 ladder is convex where the 2026 one is concave.

**BTC, 2024-07-23** (8xFz3V_lgX0 ~35:00, "what is theoretically possible if you go all the way down to zero risk is 17K"; frames `b24_45_t.png`, `b24_105_t.png`). Risk → price: 0 17,000 · .025 17,343 · .05 17,686 · .075 18,065 · .1 18,835 · .125 19,783 · .15 20,919 · .175 22,259 · .2 23,780 · .225 25,490 · .25 27,381 · .275 29,455 · .3 31,708 · .325 34,140 · .35 36,752 · .375 39,541 · .4 42,505 · .425 45,643 · .45 48,954 · .475 52,441 · .5 56,098 · .525 59,927 · .55 63,927 · **.572 67,632 (current)** · .575 68,098 · .6 72,439 · .625 76,947 · .65 81,625 · .675 86,470 · .7 91,482 · .725 96,661 · .75 102,006 · .775 107,517 · .8 113,194 · .825 119,035 · .85 125,041 · .875 131,211 · .9 137,545 · .925 144,041 · .95 150,701 · .975 157,524 · 1.0 164,844. Price → risk: 56k .499 · 57k .506 · 58k .513 · 59k .519 · 60k .525 · 61k .532 · 62k .538 · 63k .544 · 64k .550 · 65k .557 · 66k .563 · 67k .569 · 68k .574 · 69k .580 · 70k .586.

Measured shape: not linear in ln(price). From 0.1 to 0.975 the price step per 0.025 of risk grows by a near-constant $165–190 each step, so price is almost exactly quadratic in risk: P ≈ 14,900 + 136,000·(risk + 0.05)². Risk is roughly linear in P^(1/3) over 0.2–1.0. Below 0.075 there is a separate steep linear piece ($343 per 0.025). The BTC ladder is smooth and curved where gold's is piecewise log-linear, so the BTC and gold formulas are not the same function, or BTC averages several components.

### 2.3 Quoted values

BTC (classical risk): Mar 2020 low 0.12–0.135 on daily closes (6CiFVI24CXM 03:03, hx_neha7BVQ 18:30, 33:00) · 2019 peak ≈0.6 on closes, 0.65 with the wick (5cBxdOxRj94 09:46) · 2020-09-07 "close to the middle of 0.4–0.5, a little to the lower side" (gzURqQtFfw4 05:34) · 2020-11-24 just above 0.6 at $18.3k (_lR7SPZbGSE 05:07) · 2021 top 0.93–0.94 near $60k, dashboard snapshot 0.875 (6CiFVI24CXM 03:34, 18:00) · July 2021 "pretty quickly went below 0.4" · 2022-11-30 0.234 · 2023-12-09 just above 0.6 at ~$44k (g_ryyK58svM 04:08) · 2024-07-23 0.572 at $67,632 · 2025-11-30 0.412 · 2026-06-14 in 0.2–0.3 · 2026-10-30 0.473 · 2026-11-12 0.434 · 2026-11-13 0.414 · 2026-11-30 0.380–0.381 · "we haven't been to zero risk since 2015", "the last time [0.1] was 2018" · four peaks above 0.8, three above 0.9 by 2020 · the 0.1 level stood at about $0.10, $30, $200, $3,000 at successive lows (gzURqQtFfw4 15:49).

BTC time in risk bands through June 2026 (hx_neha7BVQ 17:29, plus bar heights in the "Time In Risk Bands" thumbnail, which reproduce the three spoken numbers): 0–0.1 2.34%, 0.1–0.2 12.5%, 0.2–0.3 14.73%, then about 22.5, 21, 17.3, 6, 2.5, 1.3, 0.2%. Mode 0.3–0.4; about 10% of days above 0.6.

SPX: Mar 2020 low 0.29; 2020-04-13 0.51; 2008–09 low 0.10; dot-com lows 0.305, 0.244, 0.220; Sep–Oct 2022 low ≈0.36; 2021 0.8–0.9; 2023-05-30 0.572 (4hMorJEt6Qo 00:30–11:26); 2026-11-30 0.622.

Gold: 2024-10-22 0.688; 2026-11-23 0.404; 2026-11-30 0.399. Digitised history 1980–2026 (per-pixel-column low/high of the red line, about one month per column, ±0.03): `analysis/gold_itc_risk_digitised.csv`.

## 3. Public reconstructions (none is Ben's code)

| Script | Formula | Provenance claim |
|---|---|---|
| wugamlo, "Risk 50DMA / 50WMA", 2020-10-20 (`tv/` PUB;ec07…/SurDJbyu) | `sma(close,50)` on D ÷ `sma(close,50)` on W, divided by a manual max (default 4.0). Buy < 0.25, sell > 0.40 | "Logic based on input by Benjamin Cowen" |
| jacdr, "Benjamin Cowen's Simplified Risk Metric", 2022-04-02 | `sma(close,50)/sma(close,350)` ÷ 3 | "Originally created by ... Benjamin Cowen. I just put his idea to code" |
| OrionAlgo, "cowen risk index", 2021-10 | `close/sma(close,400) × 1.00042^bar`, bands at fractions of the running max | "definitely not correct, but should give a rough estimate" |
| Oakley Wood, "Risk Metric" (Bitcoin Risk Metric II), 2022-02 | mean of (P − 4y SMA)/4y stdev, ln(P/20W SMA), 50D/50W, each divided by hard-coded functions of time | "inspired by Ben Cowen's work" |
| Community Python version (the `374` / `0.395` one named in the brief) | `(ln P − ln SMA374) × index^0.395`, expanding min–max | Not located online in this pass; tested from the brief's description |
| deepbluealpha.io (2026-11-21) | States the formula, inputs and normalisation are undisclosed | secondary |

The `50D/50W` idea traces to Ben's own early public framing, but no source shows him confirming any of these.

## 4. Hypotheses

Notation: `SMA_n` = n-row simple MA of daily closes, `t` = row index from the first data row, `clip` = clamp to [0,1].

- **H0 (Burrito today)**: percentile position in an asymmetric quadratic quantile fan of ln P on ln t.
- **H1**: `SMA_50 / SMA_350`, min–max over full history.
- **H2 (time-weighted MA oscillator)**: `x = (ln P − ln SMA_n) · t^k`; `risk = (x − min x)/(max x − min x)`, extremes either expanding (no look-ahead) or full-history. Community values n = 374, k = 0.395.
- **H3 (two-term clipped oscillator)**: `x = ln(P/SMA_L) + c · min(0, ln(P/SMA_S))`; `risk = clip(a + b·x)` with fixed constants, or min–max of x. This is the only family here that reproduces the gold ladder's shape: log-linear with one knot at a ~1-year SMA where the slope roughly halves.
- **H4 ("risk 0 = 200-week SMA")**: raised by the validation pass. On 2026-11-23 the 200W SMA of gold weekly closes is $3,055 against the ladder's $3,055.51, and the knot ($4,452.66) is within 0.25% of the 50W SMA ($4,464).
- **H5**: rolling-window stochastic of ln(P/SMA_n), z-score variants, Box-Cox of P/SMA.

## 5. Tests

**H4 fails as a general rule.** BTC ladder 2024-07-23: risk 0 at $17,000, 200W SMA of weekly closes $37,177. Gold ladder 2024-10-22: risk 0 at $1,450, 200W SMA $1,957. Gold 2016–18 traded at or below its 200W SMA while the chart reads 0.3–0.5. The 2026-11-23 match is either a coincidence or a sign that the gold model was rebuilt between the two UIs; I cannot tell which (`analysis/wk.py`).

**Dashboard, 2026-11-30** (`analysis/dash.py`; last close replaced by the dashboard price; mean absolute error):

| Model | All 11 assets | BTC, SPX, DXY, gold |
|---|---|---|
| H0 Burrito fan (6 assets available) | 0.404 | 0.417 |
| H2 n=374, k=0.395, expanding | 0.154 | 0.181 |
| H2 n=300, k=0.55, full | 0.151 | 0.181 |
| H3 L=1000, S=200, c=1.2, 1–99% quantile normalised | 0.103 | 0.158 |
| **H3 L=1000, S=200, c=1.2, full min–max** | **0.074** | 0.144 |

H3 min–max per asset (model → ITC): BTC 0.33→0.38, ETH 0.44→0.47, XRP 0.24→0.27, BNB 0.31→0.295, SOL 0.41→0.33, TRX 0.49→0.54, DOGE 0.06→0.057, LINK 0.38→0.34, gold 0.29→0.40, DXY 0.65→0.78, SPX 0.91→0.62. Crypto is within 0.08; SPX is badly off because the 1929–33 extremes set the range.

**BTC history, 17 quoted points** (`analysis/btc_cal.py`, `btc_h3.py`, `btc_h4.py`, `btc_two.py`; RMSE):

| Model | RMSE | Note |
|---|---|---|
| H0 Burrito fan | large | 0.01 now vs 0.38; 0.04 in Nov 2022 vs 0.234; 0.75 in Jul 2021 vs <0.4; band histogram flat |
| H1 50D/350D | 0.128 | tops too low (0.70 in 2021) |
| H2 374 / 0.395 | 0.094 | reads 0.10–0.15 too low since 2022; ladder 2024-07-23: 0 at $21.9k, 1 at $185k (ITC $17.0k, $164.8k) |
| H2 best, n≈300, k≈0.5 | 0.065 | same bias, smaller |
| H3 best, L=500, S=200, c=1.5, k=0.2 | 0.047 | fits the points but its band histogram peaks at 0.5–0.6 (ITC 0.3–0.4) |

No tested model reproduces the BTC ladder's curvature or the band histogram together with the quoted points.

**Gold chart, 1991–2026** (`analysis/gold_g.py`, `gold_res2.py`, `gold_final.py`; mean absolute error on monthly low/high; digitisation noise ≈0.03):

| Model | Chart MAE | Ladder MAE |
|---|---|---|
| H2 any (n, k), expanding | ≥0.09 | poor (risk now 0.07–0.25) |
| H5 rolling stochastic | ≥0.10 | – |
| H3 `clip(0.45 + 1.0·ln(P/SMA_750) + 0.8..1.1·min(0, ln(P/SMA_250..300)))` | 0.04 | 0.06 (ladder top too high) |
| H3 `clip(0.425 + 1.0·ln(P/SMA_1000) + 1.3·min(0, ln(P/SMA_150)))` | 0.054 | 0.024 |
| H3 forced through the 2026 ladder (L=1250, a=0.311, b=1.1346, c=1.1227, S=250) | 0.094 | 0.00 / 0.02 |

Every H3 variant under-reads 1982–1990 by 0.1–0.3, so a fixed-constant model is missing something slow (an expanding normaliser, a time weight, or different early data). `data/raw/gold/daily.json` has no rows for 1999-01 → 2000-08; I interpolated from the monthly file for these tests, and Burrito should fill that gap before computing any multi-year MA.

**SPX, 10 quoted points** (`analysis/spx_fit.py`): Burrito fan RMSE 0.19; H2 best 0.084 (n=300, k=0.2, expanding); H3 best 0.07. Nothing fits well.

## 6. Most likely model per class

| Class | Best-supported description | Confidence |
|---|---|---|
| All | Price-only mean-reverting oscillator around moving averages, normalised to 0–1 against the asset's own history and clipped. Not a regression-in-time percentile | High |
| BTC, total market cap | Same, plus an explicit diminishing-returns/time adjustment. Ladder is smooth and convex, so either several normalised components are averaged or the oscillator is not a pure log ratio | Form: medium. Parameters: low |
| Altcoins | History-normalised oscillator with no time adjustment (Ben's own words). H3 min–max lands within 0.08 on eight coins | Medium |
| Gold (2026 UI) | Log-linear in price with a knot near the 1-year SMA where sensitivity halves; a long (3–5 year) SMA sets the level | Shape: high. Constants: low |
| SPX, DXY | Same family, constants "optimized" by hand on long history | Low |

Hindsight: the quoted values did not move between 2020 and 2026, which fits either fixed fitted constants or an expanding window whose extremes were not exceeded. I found no evidence of full-history re-normalisation.

## 7. Log-regression bands and "fair value"

Evidence (ITC chart cards, frame `kx_186_c.png`, all three now labelled "(Legacy)"): "Logarithmic regression lines for BTC and ETH. The green line is fit to non-bubble data and the red line to bubble data." · "Bitcoin fair value logarithmic regression line is fit to all of Bitcoin's data." · "Logarithmic Regression Rainbow lines contain different multiples of the regression parameters."

From the videos: the non-bubble fit is one fitted equation with R² ≈ 0.9923 (jy8CtyjA1WY 01:32, Nov 2019); the non-bubble selection "is somewhat subjective [but] there was a formula for figuring it out" (GtDyt88hoRE 08:15); the red peak line "is only fit to three data points" (dK70_sl7FiU 01:33); fair value weights every data point equally (dK70_sl7FiU 03:04); the band edges are "more or less just arbitrary" (Of8Plrq1lMU 11:16); extension is "the natural log of the price over the fair value" (fyz_7ixB7rc 07:38).

Quoted fair values: all-data FV just below $28,000 and non-bubble FV just under $16,000 on 2021-09-10; FV $33k with band bottom $27k on 2022-01-25; FV $33–34k and non-bubble just below $20k on 2022-02-15; FV ≈ $4,000 at end-2017; gold FV $1,543 on 2022-03-08.

Test (`analysis/logreg.py`), OLS of ln P on a function of days since an origin, all daily closes to the as-of date:

| Origin, form | 2021-09-10 (≈27.9k) | 2022-01-25 (≈33k) | 2022-02-15 (33–34k) | end-2017 (≈4k) |
|---|---|---|---|---|
| **2009-01-03, ln P = a + b·ln(days)** | 25.8k | 32.2k | 33.1k | 3.6k |
| 2009-10-05, same | 20.6k | 25.6k | 26.3k | 3.6k |
| 2010-07-17 (first price), same | 11.8k | 14.6k | 15.0k | 3.2k |
| 2009-01-03, ln P = a + b·√days | 48.6k | 62.1k | 64.1k | 3.1k |

Fair value is `ln P = a + b·ln(days since 2009-01-03)`, plain OLS on all data, refit as data arrives (medium-high confidence; the 3–8% shortfall is consistent with Burrito's series starting a month after ITC's). On Burrito data through 2022-01-25: b = 5.843, a = −39.116. The non-bubble and peak lines cannot be reproduced without Ben's point selection.

The 7–11% gap between ITC's quantile fan and Burrito's is not explained by this. ITC cites CoinGecko, whose BTC history starts 2013-04-28; a later data start or a different day-count origin are the cheap things to try in `validation/scripts/fanfit.ts`. Not tested here.

## 8. Implementation guidance for Burrito

1. Keep the fan as its own chart (it matches an ITC chart of the same name) and stop calling its percentile "risk".
2. Add a price-risk series from the H3 family as an explicitly labelled approximation:
   ```
   dL = ln(close / SMA(close, 1000))        # ≈200 weeks; for 7-day assets use 1400 rows or true weekly closes
   dS = ln(close / SMA(close, 200))         # ≈40 weeks; 280 rows for 7-day assets
   x  = dL + 1.2 * min(0, dS)
   risk = clip((x - lo) / (hi - lo), 0, 1)
   ```
   `lo`, `hi` = min and max of x over the asset's history after a warm-up of 200 rows. This is the variant scored at 0.074 on the dashboard. The test code used 1000/200 rows for crypto as well, so re-score in `risk-lab.ts` before switching crypto to weekly-equivalent lengths.
3. No-look-ahead variant: compute `lo`/`hi` as expanding min/max up to each date and publish that alongside. The two agree once an asset has seen a full cycle; flag assets with under ~4 years of data.
4. For very long histories (SPX, gold, DXY) full-history min–max is dominated by 1929–33 or 1980. Use a trailing window (20–25 years) or expanding 1%/99% quantiles; this is untested against Ben's SPX numbers beyond the table above and needs harness work.
5. BTC: if a closer match on the 2019–2026 quotes matters more than cross-asset consistency, H3 with L=500, S=200, c=1.5 and a `t^0.2` weight scores 0.047, at the cost of a wrong band histogram. H2 (n≈300, k≈0.5) scores 0.065 with a better histogram.
6. Risk-levels chart: invert the chosen formula analytically per date (x is piecewise linear in ln P with one knot at SMA_S), as ITC's ladder does.
7. Fair value: add the all-data OLS `ln P = a + b·ln(days since 2009-01-03)`; show extension as `ln(P/FV)`.
8. Data: fill the gold 1999-01 → 2000-08 hole; ETH and DOGE histories in the repo start in 2017 and 2019, later than ITC's, which shifts any history-normalised number.

## 9. Open items

- A BTC ladder from a second date, and any SPX ladder, would separate "several averaged components" from "one curved oscillator". `video/4hMorJEt6Qo.s1.mp4` (SPX risk page, May 2023) is downloaded and unread. `8xFz3V_lgX0.s1.mp4` also holds the BTC historical-risk chart 2010–2024, which can be digitised the way gold was (`analysis/digit_gold.py`).
- Captions for kZidjdt3T_0 ("Gold risk metric and logarithmic regression") were blocked by HTTP 429 on every attempt.
- Whether ITC changed the gold model between October 2024 and November 2026 is unknown.
