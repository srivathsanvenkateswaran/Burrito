# Validation: "The Anthropic IPO" (ixMSi_KX89s, 2026-11-19)

Recorded about 14:28–14:50 UTC+1 on Nov 19, 2026, before the US open. TradingView "last" values for equities are Nov 18 closes. Crypto and futures values are intraday Nov 19. Burrito sources are as in HNuV6mayKmk.md. Frames: `research-local/video/frames/` (`F/`).

Tolerances: prices ±1%, % moves ±1 pp, day counts ±1, RSI ±2.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:31 | Anthropic IPO price, valuation; SpaceX valuation | ANTH, SPCX | | $83/share, ~$1.5T FDV; SpaceX $1.75–1.77T, ~$2.1T after day 1 | — | | NO-EQUIV | No IPO/valuation dataset. F/ixMSi_KX89s_62.png (S-1, 825M shares) |
| 2 | 02:04 | SPCX IPO surge | SPCX | 06-12 → 06-16 | 149.43 → 225.42, +75.99 (+50.85%) | L 149.34 (06-12) → H 225.64 (06-16): +51.1% | +0.25 pp | MATCH | F/ixMSi_KX89s_146.png |
| 3 | 02:04 | SPCX drop from high | SPCX | 06-16 → 08-03 | −120.78 (−53.58%) to 104.64 | 225.64 → L 104.83 (08-03): −53.5% | 0.1 pp | MATCH | Same frame |
| 4 | 02:04 | SPCX bar | SPCX | 2026-07-24 | O 116.01 H 117.00 L 111.40 C 115.07 | identical | 0 | MATCH | Same frame |
| 5 | 02:04 | SPCX last | SPCX | 11-18 | 143.50 | 143.50 | 0 | MATCH | |
| 6 | 05:44 | SpaceX IPO day | SPCX | | "Thursday June 11" (speech) | first bar 2026-06-12 (Friday, 519M shares) | 1 day | CONVENTION | Ben's own ITC IPO chart uses June 12 (see HNuV row 35). The 11th looks like pricing day, the 12th first trade. Burrito's `roi-around-ipo` uses 06-12 for SpaceX but 11-19 for Anthropic (the listing day). Consistent if both are first-trade days |
| 7 | 03:36 | TSLA 2010 IPO surge | TSLA | 2010-06-29 → 07-01 | +0.86 (+73.10%) | first-day L 1.1693 → H 2.028: +73.4% | 0.3 pp | MATCH | burrito-metals TSLA from listing (split-adjusted). F/ixMSi_KX89s_258.png |
| 8 | 03:36 | TSLA drop after surge | TSLA | → 2010-07-07 | −1.0296 (−50.76%) | 2.028 → 0.9987: −50.8% | 0 | MATCH | Same frame. burrito-itc TSLA starts 2016 (PARTIAL), burrito-metals has it |
| 9 | 03:36 | TSLA last | TSLA | 11-18 | 383.72 | 383.72 | 0 | MATCH | |
| 10 | 05:10 | Nasdaq futures on Anthropic IPO day | NQ1! | 11-19 pre-market | 27,743.00, +556.25 (+2.05%) | NDX cash 11-19 open +1.69%, high +2.33% vs 11-18 close 27,116.26 | — | DATA | Futures vs cash index. NDX 11-18 close 27,116.26 equals TV "NDQ" exactly. F/ixMSi_KX89s_372.png |
| 11 | 05:44 | Nasdaq futures on SpaceX day | NQ | 2026-06-11 | ~+3% | NDX 06-11 +3.29% | ~0.3 pp | MATCH | Cash index |
| 12 | 05:44 | Trading days from 06-11 to the lower low | NDX/NQ | → 2026-07-29 | 32 bars | 32 trading days (low 07-29, L 27,176) | 0 | MATCH | F/ixMSi_KX89s_372.png |
| 13 | 06:45 | BTC high on SpaceX IPO day | BTC | 2026-06-11 | H 63,842.20 (L 61,464.91, C 63,562.25, +3.39%) | H 63,933.02 (L 61,510.99, C 63,625.99, +3.44%) | +0.14% | MATCH | Binance BTCUSDT vs TV BTCUSD. F/ix_btc_hb.png |
| 14 | 06:45 | BTC day high Nov 19 (so far) | BTC | 11-19 intraday | 63,995.06 (L 62,315.64) | full-day H 64,080.8, L 61,428.26 | n/a | MATCH | Burrito's bar covers the full UTC day. Ben's is partial |
| 15 | 07:18–08:21 | 21st-of-month local highs since July | BTC | Jul/Sep/Oct 21 | local highs | 07-21, 09-21, 10-21 are each the ±10-day max high (66,956 / 87,396 / 84,898). 08-21 is not (peak 08-28) | | MATCH | Ben skips August too |
| 16 | 08:51–10:54 | BTC low ~18–20 days after the SpaceX IPO | BTC | | 18 days (speech), "about 20" | day 18 (06-30) is the post-IPO min, −26.08% from day −30 | 0 | MATCH | `roi-around-ipo` |
| 17 | 10:23 / ITC chart | IPO path day −30 base | BTC | | SpaceX day −30 = May 13; Anthropic = Oct 20 | same dates; Anthropic day −1 −24.05%, ITC line ends ~−24% | | MATCH | F/zipo2.png |
| 18 | 10:54–11:25 | COIN IPO wick then ~50% drop, low ~1 month later | COIN | 2021-04-14 → 05-19 | ~50% | H 429.54 → L 208.0: −51.6%, 35 days | | MATCH | |
| 19 | 11:55 | COIN last | COIN | 11-18 | 110.51 | 110.51 | 0 | MATCH | F/ixMSi_KX89s_700.png |
| 20 | 12:25 | RIVN IPO drop | RIVN | 2021-11 → 12-21 | −91.56 (−51.02%) | — | | NO-EQUIV | RIVN not tracked. F/ixMSi_KX89s_770.png |
| 21 | 12:55–13:26 | AAPL post-IPO drop | AAPL | 1980-12 → 1981-03 | −0.0644 (−40.01%) | 0.161272 (1980-12) → 0.09654 (1981-03): −40.1% | 0.1 pp | MATCH | burrito-metals AAPL from 1980. F/ixMSi_KX89s_830.png |
| 22 | 13:26 | AAPL 1982 lower low, recession shading | AAPL | 1982 | ~0.0465 cursor; recession band | Jul 1982 L 0.0491 (monthly) | | MATCH (shape) | FRED `usrec.json` exists in data/raw/fred; shading on price not checked |
| 23 | 13:56 | AAPL last | AAPL | 11-18 | 352.45 | 352.45 | 0 | MATCH | |
| 24 | 14:56 | NDX YTD 2026 latest | NDX | 11-18 | 1.074 | 1.0739 | 0 | MATCH | F/zytd.png |
| 25 | 14:56 | NDX YTD 2018 points | NDX | 2018-11-20 / 11-27 / 12-31 | 1.02 / 1.05 / 0.990 | 1.0204 / 1.0476 / 0.9896 | ≤0.003 | MATCH | F/zytd.png |
| 26 | 15:27 | 2018 Nasdaq bottom ~Dec 25 | NDX | 2018 | ~Dec 25 | 2018-12-24 close low (0.922 YTD) | 1 day (holiday) | MATCH | |
| 27 | 16:59 | 2018 BTC rally from Nov 18, top ~Nov 29, bottom mid-Dec | BTC | 2018 | Nov 18 / Nov 29 / mid-Dec | Nov 18 green (+0.6%); bounce high 11-29 H 4,450; low 12-15 | | MATCH | |
| 28 | 17:29–18:30 | Dec 2018 shutdown path, min | BTC | 2018-12-15 (day −7) | −26.15% | −26.51% | 0.36 pp | DATA | Binance BTCUSDT during the 2018 USDT discount vs CoinGecko. F/zsd.png |
| 29 | 18:30 | Average of 7 shutdowns (shape) | BTC | | sold off, leveled, sold off, rose after | mean path −11% at day −10, −14% day 0, min −20.8% day 16, −9.6% day 30 | | MATCH (shape) | See HNuV rows 36–39 for the numbers |
| 30 | 17:29 | Shutdown date Dec 12, 2026 (assumed) | — | | Dec 12 | `Dec 2026 (deadline)` 2026-12-12 | 0 | MATCH | |
| 31 | 18:30–19:00 | Spot BTC ETF daily flows | ETFs | 11-17, 11-18 | −$239M, −$306M (table) | — | | NO-EQUIV | Needs Farside/SoSoValue. F/zsd.png (table) |
| 32 | 19:00 | ETF flows around the SpaceX IPO | ETFs | | qualitative | — | | NO-EQUIV | |
| 33 | 21:06 | BTC daily RSI, Nov 2018 trough | BTC | 2018-11-19/20 | "17, then one green day, then 9"; TV pane trough ≈10 at Nov 20 | rsi14: 11-17 19.5, 11-18 21.9 (green), 11-19 12.7, 11-20 10.5 | ~2–3 at the 17 and 9 points | DATA | Wilder RSI (same as TV). Burrito's 2018 closes are Binance BTCUSDT, 2.3–4.7% above TV BTCUSD that week (11-15 5,753 vs 5,577; 11-17 5,628 vs 5,503; 11-20 4,559 vs 4,354; 11-21 4,661 vs 4,545) because USDT traded below $1. The trough is within ~1.5 of TV. F/ixMSi_KX89s_1262.png, F/zrsi.png |
| 34 | 21:06 | BTC daily RSI now | BTC | 11-19 intraday | ~24 | 24.3 (Wilder, with 11-19 at 63,687 intraday); 11-18 close 21.6 | 0.3 | MATCH | |
| 35 | 22:08 | "New local low going into the IPO" | NDX | 11-17/11-19 | yes | NDX 11-17 L 26,580.86 is the Q4 intraday low before 11-19 | | MATCH | |
| 36 | watchlist | TOTAL / ETH.D / USDT.D / BTC.D | crypto | 11-19 ~14:37 | TOTAL $2.16T, ETH.D 10.22, BTC.D+ETH.D 69.58 (→ BTC.D 59.36), BTC.D+USDT.D 67.47 (→ USDT.D 8.11) | 11-18: total $2.099T, ethDom 10.33, btcDom 60.28, usdtDom 8.759 | total −3%, BTC.D +0.9 pp, USDT.D +0.65 pp | DATA | Coin universe (≈30 tracked coins + DefiLlama stables vs TradingView TOTAL). F/ixMSi_KX89s_700.png |
| 37 | watchlist | (TOTAL2−USDT)/BTC, (TOTAL3−USDT)/BTC | crypto | 11-19 | 0.55, 0.38 | (total−btc−usdt)/btc 0.513; (total−btc−eth−usdt)/btc 0.342 | −0.04 | DATA | Same as #36 |
| 38 | watchlist | SPX, NDQ, META… last | equities | 11-18 | SPX 7,323.63; NDQ 27,116.26 | 7,323.63; 27,116.26 | 0 | MATCH | |

Verdict counts (38 rows): MATCH 28 (including shape-only), DATA 5, CONVENTION 1, MATH 0, NO-EQUIV 4.

## Math issues
None in this video. Every Burrito formula this video exercises (YTD ROI, event-study normalisation, trading-day counts, Wilder RSI, % moves) reproduces Ben's numbers once data-source effects are removed.

## Data issues
- **2018 BTC prices from Binance BTCUSDT are 2–5% above USD** during the Nov 2018 USDT discount. This moves RSI (17/9 claim), the Dec 2018 shutdown window (−26.51% vs −26.15%) and anything anchored to the 2018 low. Fix: use a USD venue for 2017-08 to ~2019, or deflate by USDT/USD.
- **IPO day-0 convention**: SpaceX day 0 is the first trading day (06-12). Ben says "June 11" aloud but his chart uses the 12th, so Burrito matches the chart. Record the rule (first trading day) in the event table so Anthropic and OpenAI follow it.
- **Futures vs cash**: Ben quotes NQ1! pre-market moves; Burrito only has NDX/IXIC cash closes.
- **Total crypto mcap universe**: Burrito ≈3% below TradingView TOTAL, so dominance and alt ratios are biased (same as HNuV6mayKmk).
- No ETF-flow, RIVN or IPO-valuation data (NO-EQUIV).
