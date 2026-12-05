# Bitcoin Q4 Dump Came Just the Same (2026-11-12, QcJlPjcOZjw)
Summary: With BTC near $72k, Ben argues the sweep of the May high was a fake-out (like 2015, the 2019-20 rally and March 2022) and the usual midterm-year Q4 dump is happening anyway, on the same lag after a September hike as 2018 and 2022. He expects weakness into the December FOMC. A lower low below the realized price (~$54k) would reset on-chain indicators and set up a better 2027; a higher low would likely mean a realized-price test later in the cycle.

| # | Timestamp | Chart / analysis (generic name) | Asset(s) | What exactly is shown (axes, series, lines, parameters, time windows) | Burrito match | Notes / gap |
|---|---|---|---|---|---|---|
| 1 | 01:02-02:02 | Weekly price with bull market support band and 200-day SMA | BTC | BTC bouncing off the 21W EMA, then the 20W SMA, then down to the 200-day SMA with a wick below; each bounce smaller | PARTIAL price | BMSB (20W SMA / 21W EMA) is on the price chart; the 200D SMA is only on golden-death-crosses and mayer, not on the weekly price chart |
| 2 | 02:02-02:33 | Higher-lows trendline breakdown ("déjà vu") | BTC | Higher lows in Jan, Feb, Mar 2026 given up the same way, breaking down from the same spot as now | NO | Hand-drawn trendline; not a data chart |
| 3 | 02:33-03:34 | Fake-out analogues vs breakouts above the 50W SMA | BTC | Weekly price with 50W SMA: 2019 and 2023 breakouts vs the 2015, 2019-20 and March 2022 fake-outs (rally above a prior high and the 50W, rejected, then "red only for two months") | PARTIAL price | 50W SMA exists; no aligned overlay comparing the episodes |
| 4 | 03:34-04:36 | Performance after the first rate hike of a hiking cycle | BTC | BTC from the first hike of each cycle; March 2022 vs today, both rallied, faded, then dropped; possible Q4 low marked | NO | Hike dates from `data/raw/fred/ffr.json` or FRED `DFEDTARU` |
| 5 | 05:38-06:10 | Performance after a September rate hike in a midterm year | BTC | BTC after September midterm-year hikes (2018, 2022): holds ~1.5 months, then drops into the Q4 low | NO | Same event engine as #4, filtered to September of midterm years |
| 6 | 07:11-07:41 | BTC ROI into major IPOs | BTC | BTC's ROI going into the SpaceX IPO and the Anthropic IPO, bleeding in both; speculates about the OpenAI IPO next | NO | Event study on existing BTC prices; IPO dates hand-maintained (SpaceX listing date from `data/raw/spcx`) |
| 7 | 07:41-08:42 | Silver range with 50W SMA sweep | Silver | Silver weekly with range low and range high: repeated round trips, a sweep of the high above the 50W SMA, back to the low, then a final breakdown | NO | No silver data. Yahoo `SI=F` or Stooq `XAGUSD` |
| 8 | 08:42-09:14 | BTC vs S&P 500 at the start of the stock drop | BTC, SPX | In mid-Nov 2018 BTC was already at $6k when stocks started dropping; in 2026 BTC was at $80k when stocks started dropping | PARTIAL vs-benchmark | BTC/SPX ratio exists; crypto-vs-equities rebases only from Jan 2020 and Jan 2023, so no 2018 or arbitrary-window dual overlay |
| 9 | 09:14, 12:16 | Weakness into the December FOMC | BTC | BTC expected weak for a few weeks into the December FOMC | NO | Verbal. FOMC meeting-date markers need a hand-maintained calendar |
| 10 | 09:44-10:14, 12:46 | Price vs realized price | BTC | Realized price ~$54k; cycle lows went below it in 2014, 2018, 2020 and 2022; "balanced price" mentioned as the next level below | PARTIAL mvrv | No realized-price line on price; derivable as price / MVRV. Balanced price (realized price minus transferred price) not available; needs Coin Metrics/Glassnode cap data |
| 11 | 10:44-11:14 | On-chain indicators reset | BTC | Lower low would "fully reset" on-chain indicators, historically the bullish signal | NO | Verbal; composite on-chain risk as in 7XTLBzDzOHA #19 |
| 12 | 00:01, 11:14-11:45 | Midterm-year seasonality: weak H1 and Q4, buy July 1 | BTC | "Ignore Bitcoin for the first half of the year, buy on July 1"; Q4 dump in midterm years | PARTIAL ytd-roi | Midterm preset exists (also quarterly-returns); no average line or H1/H2 split |
| 13 | 11:45-12:16 | Hypothetical 2018 without the final dump | BTC | 2018 path drawn with consolidation, rally, then a later crash to $3-4k when a recession arrives | NO | Hand-drawn scenario; not buildable as data |

## Gaps worth building
- Rate-hike event studies (#4, #5): FRED `DFEDTARU` / `data/raw/fred/ffr.json` for hike dates.
- IPO event study (#6): hand-maintained IPO date list, existing BTC prices.
- Silver (#7): Yahoo `SI=F` or Stooq `XAGUSD`.
- Arbitrary-window BTC vs SPX rebased overlay (#8): existing `data/raw/btc` and `data/raw/spx`.
- Realized price and balanced price (#10): realized price from `data/metrics/onchain-btc.json`; balanced price needs transferred-price data.
- 200D SMA on the weekly price chart (#1): existing data.
- On-chain risk composite (#11): normalise existing on-chain metrics.
- YTD ROI average line (#12): existing ytd series.
- FOMC markers (#9): hand-maintained FOMC calendar.
