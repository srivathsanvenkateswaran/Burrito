# How I Navigate the Markets (2026-11-30, Kx7sy1Evczk)
Summary: A walkthrough of the ITC website's less-publicised tools that Ben says shaped his mostly-correct 2026 calls (BTC lows in February and summer, a Q4 capitulation, stock corrections in Q1 and Q4). His bearish Q4 stance rests on whale activity never spiking the way it did at the 2014/2018/2022 lows, on-chain risk not resetting below 0.1, social apathy, global net liquidity down about $5T since 2021, and a liquidity-risk score elevated since 2021; the 2018-2020 period is his closest analogue.

| # | Timestamp | Chart / analysis (generic name) | Asset(s) | What exactly is shown (axes, series, lines, parameters, time windows) | Burrito match | Notes / gap |
|---|---|---|---|---|---|---|
| 1 | 01:33-02:03, 13:19, 26:06 | Multi-indicator risk dashboard (crypto tab) | BTC, total crypto market | Table of 0-1 risk values per indicator: total market cap risk, transaction fee risk, price risk, "corridor" risk, social risk (channel subscribers), etc.; the "indicator risk dashboard" shows BTC capitulating on apathy as in 2018 (not 2022) | PARTIAL risk-dashboard | Burrito's dashboard is one price-risk value per asset. Missing per-indicator risk scores (market-cap risk, fee risk, social risk, on-chain risk) |
| 2 | 02:03, 17:23 | Economic / macro calendar | US macro | Upcoming releases with consensus, forecast and actual | NO | Not a chart; needs an econ-calendar feed |
| 3 | 02:34 | Total crypto market cap with log trendline | Total crypto market cap | Total market cap, log scale, fitted trendline and bands | YES market-cap-logarithmic-regression | Burrito's total is the sum of ~30 tracked assets, not the full market |
| 4 | 03:06 | Risk levels / logarithmic regression | BTC | Price risk and log-regression bands | YES risk | Also price (log regression bands) and risk-levels |
| 5 | 03:06 | Quantile regression fan with "golden pocket" | BTC | Asymmetric quantile regression fan; earlier in 2026 he called a Q4 dislocation into the "golden pocket" band, which is where price is now | YES asymmetric-quantile-regression-fan | Check whether Burrito's fan labels a "golden pocket" band (Fibonacci 0.618-0.65 equivalent); likely not |
| 6 | 03:06-03:37 | Running ROI with bear-market-low level, compared to the 2019 era | BTC | Rolling ROI; bear-market lows tend to occur at one specific ROI level; current cycle better compared to 2019 because the top formed on apathy, not euphoria | PARTIAL running-roi | Only 1-year window; no horizontal line at the historical bear-low level, no per-cycle overlay to pick 2019 as comparison |
| 7 | 03:37 | ROI after cycle bottom | BTC | Multiple from each cycle low, overlaid by day | YES roi-after-cycle-bottom | |
| 8 | 03:37-04:37 | ROI after cycle peak with average of prior peaks | BTC | Paths from each cycle peak overlaid by day, plus the average of the last several peak-to-peak moves, current cycle compared to that average ("this is what Bitcoin normally does") | PARTIAL roi-after-cycle-peak | No averaged series. cycles-deviation computes current vs prior-cycle average but from bottoms, not peaks |
| 9 | 03:37 | ROI after halving | BTC | Multiple from each halving, overlaid by day | YES roi-after-halving | |
| 10 | 04:37 | Asset performance after the first rate hike of a hiking cycle | BTC | BTC ROI from the first hike of each hiking cycle, day-aligned, with average; current cycle "tracking the average" | NO | FFR is in `data/raw/fred/ffr.json`, so hike dates can be derived (or use DFEDTARU target changes) |
| 11 | 04:37-05:08 | Asset performance after a September rate hike in a midterm year | BTC | BTC path after a September hike in a midterm year, average of past instances vs current; current is tracking the average | NO | Same event machinery as #10, filtered by month and midterm year |
| 12 | 05:08 | Asset performance into government shutdowns | BTC | Average BTC path going into past US government shutdowns vs the current path (possible December 2026 shutdown) | NO | Needs a shutdown date list (1976-present, hand-maintained) |
| 13 | 05:08-06:09 | YTD ROI of midterm years with average and ±1σ band | BTC (also any crypto, stock, index) | Calendar-year ROI for 2014, 2018, 2022 overlaid, their average line and a ±1 standard deviation band, current year on top | PARTIAL ytd-roi | Midterm and bear presets exist; missing the average line and ±1σ band |
| 14 | 06:09-06:39 (verbal) | Same overlays on stocks, commodities, forex, metals, funds | Many | Every per-asset tool applied to other asset classes | PARTIAL (all per-asset charts) | Burrito has equities and indices but no commodities, metals, forex, ETFs/funds |
| 15 | 06:39-07:11 | Asset performance after first rate hike, ETH | ETH | ETH path after first hike of the cycle; 2015 was a bull market, but vs the last hike in a bear market (2022) the current path tracks it closely | NO | Same as #10 with ETH |
| 16 | 07:11-07:42 | HODL waves / long-term vs short-term holder supply | BTC | Supply by coin age bands; LTH and STH behaviour to judge whether a rally is euphoric | NO | Needs UTXO age-band data (Glassnode, or Coin Metrics community `SplyAct*`/`SplyActPct1yr` for a coarse version) |
| 17 | 07:42 | RSI | BTC | Standard RSI | YES rsi | |
| 18 | 07:42-08:12 | Advance-decline index, top 100 cryptos | Top 100 crypto | Cumulative advances minus declines over the top 100 coins; long decline explains altcoin bleed | PARTIAL advance-decline-index | Burrito computes over ~30 tracked coins, not top 100 |
| 19 | 08:12-08:42 | Share of top-100 coins above 100-day and 200-day MA | Top 100 crypto | Count/percentage of top-100 coins above their 100D and 200D MA; above-200D peaks lined up with market highs | PARTIAL above-below-ma | Only the 20-week SMA, over ~30 coins; no 100D or 200D variants |
| 20 | 08:42-09:43 | Best day to DCA | BTC | Weekday comparison of buying relative to trend | YES best-day-to-dca | Shown while demoing the "how do I read this chart" AI helper (feature, not a chart) |
| 21 | 09:43-10:14 | DCA simulator (lump sum vs DCA vs dynamic DCA) | BTC | Backtest of a fixed amount invested over a chosen period under lump-sum, plain DCA and risk-weighted dynamic DCA | NO | Pure compute on existing BTC prices and risk series |
| 22 | 10:14-11:47 | Whale activity score | BTC | 0-1 score, currently 0.3; spiked to 0.9 at the 2018 and 2022 lows and 0.8-0.9 in 2014, has not spiked this bear market | NO | Needs large-holder / large-transaction data (e.g. Coin Metrics `AdrBalNtv1KCnt`-style balance cohorts, or Glassnode/IntoTheBlock) |
| 23 | 11:47 | Spot BTC ETF flows page | BTC | Daily net flows, red for weeks, several hundred million out per day | NO | Same gap as kSEUoL-VPI4 #7-8 |
| 24 | 12:18 | On-chain risk composite | BTC | Normalised 0-1 on-chain risk, currently 0.15; historically resets below 0.1 at bottoms, has not yet in 2026 | NO | Components exist (mvrv, mvrv-z-score, nupl, puell-multiple, mcap-thermocap, transaction-fees); needs a normalisation-and-average composite |
| 25 | 12:18-13:19 | Social risk / social interest | Crypto | Social-interest risk (channel subscribers, views); explained no 2025 alt season; "getting pretty bleak" | PARTIAL wikipedia-page-views | Burrito has Wikipedia views only; no normalised social risk, no YouTube/subscriber data |
| 26 | 13:49-15:21 | Global net liquidity vs BTC | BTC, global CB balance sheets | Global net liquidity (central-bank balance sheets in USD minus TGA/RRP), down ~$5T since 2021; 2018-2020 fall coincided with 1.5 years of BTC underperformance until the crisis/policy response | PARTIAL fed-liquidity | Burrito has Fed assets and ON RRP only (also qt-ending-bear-markets); missing ECB, BoJ, PBoC, BoE balance sheets, TGA, FX conversion |
| 27 | 15:21-16:53 | Liquidity risk score | Macro composite | Composite of funding-stress proxies, credit risk, DXY and global net liquidity; elevated since early 2021, tight since 2022 | NO | Related: nfci, btc-vs-dxy. Needs credit spreads (FRED BAMLH0A0HYM2), SOFR-IORB or similar funding stress, DXY (`data/raw/dxy`), global net liquidity (#26) |
| 28 | 15:52 | BTC / S&P 500 ratio | BTC, SPX | BTC/SPX at the same level as early 2021 / late 2020 | YES vs-benchmark | BTC's benchmark is SPX |
| 29 | 17:23-17:54 | Recession risk dashboard | US macro | Composite recession-risk reading, currently low | NO | Needs a composite from existing FRED series (unrate, t10y2y, sentiment, payems) |
| 30 | 17:54-18:56 | Business cycle indicator with recessions | US macro | Composite business-cycle line since the 1970s with recession periods; bounce-then-drop before 1974, 1981, 2007 recessions | NO | Needs a composite plus NBER recession shading (FRED USREC) |
| 31 | 18:56-19:27 | ISM manufacturing PMI vs BTC | BTC, ISM PMI | ISM rising in 2014 while BTC fell; 2015 BTC rose while ISM fell | NO | ISM PMI is not on FRED any more; proxy with FRED regional surveys or a paid feed |
| 32 | 19:27-19:57 (verbal) | On-chain inputs: MVRV Z-score, Puell multiple, supply in profit/loss, transactions | BTC | Named as inputs to the on-chain risk | PARTIAL mvrv-z-score | mvrv-z-score, puell-multiple, transfer-count-statistics exist; supply in profit/loss is missing (nupl is the closest) |
| 33 | 20:27-21:28 | Modern portfolio theory / efficient frontier | BTC, ETH, LTC, other assets | Efficient frontier, max-Sharpe and max-Sortino weightings; adding LTC yields 0% LTC on the frontier | NO | Pure compute on existing daily prices. portfolios-weighted-by-market-cap is the nearest, different method |
| 34 | 21:28-21:59 | Asset path under presidential terms | SPX (also BTC) | S&P 500 in Trump's second term overlaid on his first term; low and bounce at the same point in both | PARTIAL ytd-roi | ytd-roi has presidential-year presets, but only one calendar year at a time; missing a 4-year term-aligned overlay |
| 35 | 22:30 | Stock heatmap by sector | US stocks | Market-cap treemap of stocks, filterable by sector (e.g. energy) | PARTIAL heatmap | Burrito's heatmap is crypto only; equity-risk-dashboard has sectors but no treemap |
| 36 | 22:30-23:31 | Event study / metric analyzer: forward returns after MA crosses | BTC, ETH | Every instance of BTC crossing below the 20W MA and below the 200W MA, with returns 1 day, 1 week, 1 month, 3 months, 1 year later; same for ETH; also "top coins above/below a level" | NO | Pure compute on existing prices and MAs (price chart already draws 20W/200W) |
| 37 | 23:31-24:32 | BTC / M1 money supply | BTC, M1 | BTC price divided by M1 (monthly) | NO | M1 already in `data/raw/fred/m1.json` |
| 38 | 24:32-25:03 | Equal-weight S&P / S&P 500 | RSP vs SPX | Equal-weight S&P divided by cap-weighted S&P; falling since ChatGPT launch (Nov 2022), turning up recently | NO | Yahoo `RSP` or `^SPXEW` |
| 39 | 25:03 | S&P 500 / gold | SPX, gold | SPX priced in gold | NO | Gold: Yahoo `GC=F` or LBMA via FRED is discontinued; use Yahoo/Stooq `XAUUSD` |
| 40 | 25:03-25:35 | Job openings / unemployment level | US labor | JOLTS job openings divided by number of unemployed (Powell's labor-tightness ratio) | NO | FRED `JTSJOL` / `UNEMPLOY` |
| 41 | 25:35 | Strategy backtest vs benchmark | Any | Whether a custom strategy beats a chosen benchmark | NO | Same engine as #21 |
| 42 | 26:06 | SpaceX unlock events | SPCX | Lock-up expiry / unlock calendar | NO | Hand-maintained event list |
| 43 | 04:07-04:37 (verbal) | Midterm-year Q4 seasonality | BTC | Q4 of midterm years is usually weak | YES quarterly-returns | |

## Gaps worth building
- Per-indicator risk dashboard (#1, #24, #25): normalise existing on-chain metrics (`data/metrics/onchain-btc.json`), total market cap, fees, Wikipedia views to 0-1 and average.
- Rate-hike / government-shutdown event studies (#10, #11, #12, #15): hike dates from `data/raw/fred/ffr.json` (or FRED `DFEDTARU`); shutdown dates hand-maintained; reuse DaysAxisChart with an average line.
- Average series and ±1σ band (#8, #13): compute on existing event-roi and ytd series.
- Running ROI bear-low level and per-cycle overlay (#6): existing BTC data.
- HODL waves (#16): Glassnode (paid) or Coin Metrics community active-supply-by-age fields.
- Top-100 breadth, 100D/200D variants (#18, #19): more coins in `data/raw`, plus 100D/200D thresholds in compute-cross.
- DCA simulator, strategy backtest, efficient frontier (#21, #33, #41): pure compute on existing prices.
- Whale activity score (#22): large-holder balance cohorts (Coin Metrics `AdrBal*Cnt` if available on community tier).
- Spot BTC ETF flows (#23): Farside / SoSoValue.
- Global net liquidity (#26): FRED `WALCL`, `WTREGEN`, `RRPONTSYD`, `ECBASSETSW`, `JPNASSETS`, plus FX (`DEXUSEU`, `DEXJPUS`); PBoC from another source.
- Liquidity risk score (#27): FRED `BAMLH0A0HYM2`, `NFCI` (have), DXY (have), net liquidity (#26).
- Recession risk and business-cycle composite with recession shading (#29, #30): existing FRED series plus `USREC`.
- ISM PMI vs BTC (#31): ISM not on FRED; paid feed or regional Fed surveys.
- Forward-return event analyzer (#36): existing prices.
- BTC/M1 (#37): already in `data/raw/fred/m1.json`.
- RSP/SPX (#38): Yahoo `RSP`.
- SPX/gold (#39): gold series (Yahoo `GC=F`).
- JOLTS openings / unemployed (#40): FRED `JTSJOL`, `UNEMPLOY`.
- Term-aligned presidential overlay (#34): existing SPX/BTC data, align on inauguration dates.
- Equity sector heatmap (#35): existing equity assets have sectors and SEC share counts.
- Commodities, metals, forex, ETFs as assets (#14).
