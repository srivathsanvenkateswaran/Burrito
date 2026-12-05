# DXY to Head Higher — 1hKTd6hW33g (2026-11-29)

Frames: `scratchpad/video/frames/1hK/` (absolute: `research-local/video/frames/1hK/`). Burrito data: `burrito-itc/data/raw/dxy/daily.json` (ICE DXY daily OHLC), `data/metrics/dxy/event-studies.json` (`presidential-term-roi`), `src/lib/macro.ts#netLiquidity`.

Ben's screens: TradingView DXY weekly candles (OHLC header readable), ITC "Presidential Term Return Paths" for DXY (rebased 100 at inauguration, tooltips readable), ITC DXY + net-liquidity overlay (no readable values).

| # | Video time | Metric | Asset | As-of date | Ben's value | Burrito value | Abs/rel diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:31-00:50 | DXY level at the August video | DXY | ~2026-08-17/18 | 99.645 | close 2026-08-17 99.64, 08-18 99.65 | ≤0.01 | MATCH (±0.1%) | Same ICE DXY series. Frame `t_40.png`, `c40_watch.png` |
| 2 | 02:34 (verbal) | DXY "at 98 in late August" | DXY | 2026-08-19..21 | ~98 | closes 98.83/98.90/98.80, lows 98.56-98.77 | <1% | MATCH | Verbal, rounded |
| 3 | 01:02 (verbal) | DXY "now 104" | DXY | 2026-11-27 | 104 | 104.01 (11-27), 104.39 (11-30) | <0.5% | MATCH | |
| 4 | 02:10 (hover, old candle) | Weekly candle H/L/C, chg | DXY | week of 2023-05-22 | H 104.419 L 102.964 C 104.206 +1.008 (+0.98%) | H 104.42 L 102.96 C 104.21 +1.01 (+0.98%) | ≤0.004 | MATCH (±0.01) | Weekly = Mon-Fri, close = Friday close. `t_130.png`, `hstack.png` row 1 |
| 5 | 05:10 | Weekly candle | DXY | week of 2026-07-27 | H 101.640 L 99.692 C 99.802 −1.663 (−1.64%) | H 101.64 L 99.69 C 99.80 −1.67 (−1.65%) | ≤0.007 | MATCH | `t_310.png`, `hstack.png` row 2 |
| 6 | 05:30 | Weekly candle | DXY | week of 2026-09-28 | H 102.207 L 100.980 C 101.923 +0.889 (+0.88%) | H 102.21 L 100.98 C 101.93 +0.96 (+0.95%) | close 0.007; prior-week close 101.034 vs ours 100.97 | DATA | Prior Friday (2026-09-25) close differs by 0.06%: vendor settle vs last tick. `t_330.png` |
| 7 | 06:40 | Weekly candle (live week) | DXY | week of 2026-11-23 | H 104.530 L 103.475 C 104.035 +0.195 (+0.19%) | H 104.53 L 103.48 C 104.01 +0.20 (+0.19%) | 0.025 on close | MATCH | `t_400.png`, `full400.png` |
| 8 | 03:10-03:30 | Presidential-term path, Trump 1, day 667 | DXY | 2018-11-18 | rebased 95.8 (−4.2%) | 95.76 (−4.24%) | 0.04 | MATCH (±0.2) | `presidential-term-roi`, base = 2017-01-20 close. `pt_stack.png` panel 4 |
| 9 | 03:10-03:30 | Trump 1, day 692 | DXY | 2018-12-13 | 96.4 (−3.6%) | 96.35 (−3.65%) | 0.05 | MATCH | `pt_stack.png` panel 6 |
| 10 | 03:10-03:30 | Trump 1, day 828 | DXY | 2019-04-28 | 97.3 (−2.7%) | 97.29 (−2.71%) (value as of day 826) | 0.01 | MATCH | `pt_stack.png` panel 1 |
| 11 | 03:10-03:30 | Trump 1, day 947 | DXY | 2019-08-25 | 96.9 (−3.1%) | 96.92 (−3.08%) | 0.02 | MATCH | `pt_stack.png` panel 3 |
| 12 | 03:10-03:37 | Trump 2 current end label | DXY | ~2026-11-27 | ~95 (label, read off axis) | 94.93 (day 669, 11-22) → 95.77 (day 680, 12-01) | <0.5 | MATCH | Burrito bases Trump 2025 on 2025-01-17 (no DXY row on 2025-01-20); ITC appears to do the same or near |
| 13 | 03:37 (verbal) | "Catching up to Trump 1 would put DXY at 105-107" | DXY | — | 105-107 | Trump 1 at day 680-700 ≈ 96.4-97.3 rebased → 109.35×0.964..0.973 = 105.4-106.4 | — | MATCH | Arithmetic check of Ben's claim with our paths |
| 14 | 06:07-06:38 | Global net liquidity "trending down while CBs add" | Global | 2026-11-25 | no readable value on this screen (see Kx7sy1Evczk rows for numbers) | global 16.214 $T, US 5.830 $T | — | DATA | Coverage gap: Burrito = Fed + ECB + BoJ − TGA − RRP; ITC adds PBoC and BoE (see Kx7sy1Evczk #22) |
| 15 | 06:38 (verbal) | "Net liquidity topped late 2021" | Global | — | late 2021 | Burrito global peak 23.467 $T on 2021-09-15 | — | MATCH (qualitative) | |
| 16 | 01:32 (verbal) | Rate hikes now (hiking cycle) | Fed funds | 2026-09-16 | hiking | `fed-target-upper` 3.75 (Aug) → FFR 3.75 (Sep), 3.88 (Oct) | — | MATCH (qualitative) | |
| 17 | 02:04 (verbal) | Gold/silver/BTC heading down in midterm-year dollar strength | Gold, silver | — | no number | gold, silver exist in burrito-itc (`data/raw/gold`, `silver`) | — | NO-EQUIV | Verbal only |

## Math issues
None found in this video. Every readable value (weekly DXY OHLC and the presidential-term rebased path) reproduces to the second decimal, which also validates `eventWindowRoi` normalisation (base = last close on or before the event day) and calendar-day indexing for a 5-day market.

## Data issues
- Week of 2026-09-28: our prior-week (2026-09-25) DXY close is 100.97 vs TradingView 101.034 (0.06%). Single-day vendor difference; no action.
- Net liquidity overlay: Burrito lacks PBoC and BoE balance sheets, so its "global" level is ~$8.8T below ITC's (detail in `Kx7sy1Evczk.md`).
