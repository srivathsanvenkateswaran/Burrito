# Bitcoin Q4 Dump Came Just the Same (QcJlPjcOZjw, 2026-11-12)

Burrito tree: `burrito-itc` (data as of 2026-12-02). Scripts: `scratchpad/validation/scripts/w5_*.py`.
`F/` = `research-local/video/frames/`.
Recording time from the TradingView clock: 2026-11-12 ~15:22–15:31 UTC+1, so ITC/TV "latest" values use the live price, and Burrito's 11-12 row is the full-day close.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 01:05 | Spot price (TV) | BTC | 11-12 15:22 CET | 71,948.97 | close 71,460 (day range 71,113–74,217) | −0.7% | DATA | Intraday vs. daily close. `F/QcJlPjcOZjw_66.png` |
| 2 | 01:05 | 52-week low (TV) | BTC | 11-12 | 57,736.97 | 57,800.19 (2026-07-01 low) | +0.11% | DATA | TV BTCUSD index vs. Binance. `F/QcJlPjcOZjw_66.png` |
| 3 | 01:48 | Daily candle open (TV) | BTC | 11-12 | 74,128.37 | 74,015.20 | −0.15% | DATA | Exchange difference. `F/QcJlPjcOZjw_110.png` |
| 4 | 01:32–01:48 | 200-day SMA ("wick below the 200-day") | BTC | 11-12 | ~73,100 (read off the white line) | 73,137 | <0.1% | MATCH (±1%) | `F/QcJl_110_zoom.png` |
| 5 | 01:48 | 20W SMA (red line, daily chart) | BTC | 11-12 | ~73,500 (read) | 73,637 (140D) | +0.2% | MATCH (±1%) | `F/QcJl_110_zoom.png` |
| 6 | 10:43 | Weekly candle open (TV, implied by C 71,849.55 −2,868.20) | BTC | week of 11-09 | 74,717.75 | 74,851 | +0.18% | DATA | Exchange. `F/QcJlPjcOZjw_640.png` |
| 7 | 10:43 | 50W SMA (pink, weekly chart) | BTC | 11-12 | ~74,800–75,000 (read) | 75,579 (350 daily closes); 75,165 from 50 weekly closes | +0.8% / +0.3% | CONVENTION | Burrito's "50W" is a 350-day SMA (`scripts/lib/metrics.ts` `W()`); TV uses 50 weekly closes including the live week. `F/QcJlPjcOZjw_640.png` |
| 8 | 04:26 | ROI since the Sep 2026 first hike ("0.947 (1 Year)") | BTC | 11-12 live | 0.947 | 0.938 at day 57 (11-12 close); 0.971 at day 56 | −0.009 | DATA | Same base (Burrito base 76,207 ⇒ ITC price 72,168, inside the 11-12 range). ITC uses the live price. `F/QcJlPjcOZjw_268.png` |
| 9 | 04:26 | Dec 2015 path minimum | BTC | path | ~0.79 at ~day 30 | 0.784 at day 31 | −0.006 | MATCH (±0.02) | `F/QcJl_268_zoom.png` |
| 10 | 05:51 | Mar 2022 path: max / day 94 / min / day 365 | BTC | path | ~1.15 @ d13 / ~0.46 / ~0.38 @ ~d237–250 / ~0.61 | 1.154 @ d13 / 0.461 / 0.384 @ d250 / 0.608 | ≤0.01 | MATCH (±0.02) | `F/QcJl_355_c.png` |
| 11 | 04:26 | Average (Dec 2015, Mar 2022) path minimum | BTC | path | ~0.69 near d94 (read) | 0.670 at d94 | −0.02 | DATA | Dec 2015 leg uses the pre-2017 blockchain.info series, which Burrito labels one day late. With that fixed Burrito gives 0.680, and ITC's tooltip in hj5ySVDYASI reads 0.68. See D1. `F/QcJl_268_zoom.png` |
| 12 | 07:22 | ROI since Sep 2026 hike (Sep-midterm chart) | BTC | 11-12 live | 0.944 | 0.938 | −0.006 | DATA | Live price vs close (same base). `F/QcJlPjcOZjw_445.png` |
| 13 | 07:22 | Sep 2018 path min | BTC | path | ~0.50 at ~d80 | 0.497 at d80 | <0.01 | MATCH (±0.02) | `F/QcJlPjcOZjw_445.png` |
| 14 | 07:22 | Sep 2022 path min | BTC | path | ~0.86 at ~d55–61 | 0.855 at d61 | <0.01 | MATCH (±0.02) | `F/QcJlPjcOZjw_445.png` |
| 15 | 07:22 | Sep 2018 path max | BTC | path | ~2.0 at ~d273 | 2.025 at d273 | <0.03 | MATCH (±0.05) | `F/QcJlPjcOZjw_445.png` |
| 16 | 09:49 | BTC ROI around SpaceX IPO (norm. day −30 = 0%): d−29 / d−10 / d−7 / d0 / min | BTC | SpaceX 2026-06-12 | +2.2% / ~−15.5% / ~−23% / ~−19.8% / ~−26% @ d+18 | +2.24% / −15.83% / −23.02% / −19.84% / −26.08% @ d+18 | ≤0.4pp | MATCH (±1pp) | Burrito `roi-around-ipo` re-normalised to day −30. `F/QcJlPjcOZjw_590.png` |
| 17 | 09:49 | BTC ROI into the Anthropic IPO (assumed 11-19): d−15 / last point d−8 | BTC | through 11-11 | ~−3% / ~−10.8% | −3.05% / −10.86% | <0.1pp | MATCH (±1pp) | ITC's last point is the 11-11 close (one day behind the video). `F/QcJlPjcOZjw_590.png` |
| 18 | 09:44 (verbal) | Realized price | BTC | 11-12 | ~$54k | 53,833 | −0.3% | MATCH (±1%) | `metrics/onchain-btc.json` realizedPrice |
| 19 | 10:36 | Realized price + price tooltip, 01 Jul 2020 | BTC | 2020-07-01 | RP 5.81K, price 9.23K | RP 5,826; close 9,232 | +0.3% / 0% | MATCH (±1%) | `F/QcJl_terminal_strip.png` |
| 20 | 10:14 (verbal) | Cycle lows went below realized price in 2014, 2018, 2020, 2022 | BTC | lows | yes ×4 | 2015-01-14 222 < 312; 2018-12-15 3,212 < 4,613; 2020-03-12 4,800 < 5,652; 2022-11-21 15,781 < 20,291 | – | MATCH | w5_hist.py |
| 21 | 15:23 (and 7XTL) | "Not below realized price yet this cycle" | BTC | 2025-10-06→11-12 | not yet | closest: low/RP = 1.087 on 2026-02-06 | – | MATCH | |
| 22 | 10:36 | Terminal price / balanced price | BTC | 11-12 | 334.23K / 38.03K | – | – | NO-EQUIV | Needs coin-days-destroyed (transferred price). `F/QcJl_terminal_strip.png` |
| 23 | 08:42 | Silver spot (TV) | Silver | 11-12 15:29 CET | 50.398 (weekly L 50.12, −2.89%) | 11-12 O 50.485 L 49.68 C 49.972 | inside range | DATA | Intraday vs close. `F/QcJlPjcOZjw_515.png` |
| 24 | 08:42 (verbal) | BTC price in mid-Nov 2018 when stocks started dropping | BTC | 2018-11-12 | ~$6K | week open 6,451, close 5,662 | – | MATCH | |
| 25 | 03:34–04:36 | Day count since first hike / Sep hike date | BTC | 2026-09-16 | Sep 16, 2026 | 2026-09-16 (`eventDates.ts`) | 0 d | MATCH | ITC description lists the same hike dates |

## Math issues
None new in this video. The ROI-after-hike and IPO studies reproduce ITC exactly once live price and the pre-2017 date shift (D1) are accounted for. Row 7 is a convention (weekly MAs built from daily windows), worth noting because Ben reads MAs off weekly TV charts:
- Evidence: 50W 75,579 (350-day SMA) vs 75,165 from 50 Mon–Sun weekly closes. The 21W EMA differs most: 76,442 (147-day EMA) vs 76,164 (weekly).
- Proposed option: compute weekly MAs from weekly closes (`candles.ts` already resamples Mon–Sun weeks) when Burrito wants to show TV-comparable values.

## Data issues
- **D1 Pre-2017-08 BTC closes are labelled one day late** (blockchain.info segment of `data/raw/btc/daily.json`). Against Coin Metrics PriceUSD, median abs error over 2014-01→2017-08 is 0.24% with Burrito shifted by +1 day and 1.39% unshifted; over 2017-08→2026 it is 0.13% unshifted. This distorts the Dec 2015 leg of the first-hike average (row 11). Full evidence is in hj5ySVDYASI.md.
- **D3 Live vs close**: ITC's "ROI since the Sep 2026 hike" readouts use the live price (rows 8, 12).
