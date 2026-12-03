# DXY to Head Higher (1hKTd6hW33g), re-scored

Counts: total 17; NO-EQUIV 1; unchanged MATCH (not recomputed) 7; re-scored 9. Among re-scored: MATCH before 7, after 8. Verdict after: MATCH 8, DATA 1.

Unchanged MATCH not recomputed: rows 1, 2, 3, 4, 5, 7, 16 (DXY OHLC, Fed funds; series untouched). NO-EQUIV: row 17.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 6 | Weekly candle H/L/C, chg | DXY | week of 2026-09-28 | H 102.207 L 100.980 C 101.923 +0.889 (+0.88%) | H 102.21 L 100.98 C 101.93 +0.96 (+0.95%) | H 102.21 L 100.98 C 101.93 +0.96 (+0.95%); prior Fri close 100.97 vs TV 101.034 | DATA | DATA | other | Unchanged: DXY raw not touched by the fixes; 2026-09-25 close differs 0.06% (vendor settle). Free data cannot fix a one-day vendor settle |
| 8 | Presidential-term path, Trump 1 day 667 | DXY | 2018-11-18 | 95.8 (-4.2%) | 95.76 (-4.24%) | 95.76 (-4.24%, day 665 carried) | MATCH | MATCH | event-study | `presidential-term-roi` in data/metrics/dxy/event-studies.json; tol ±0.2 |
| 9 | Trump 1 day 692 | DXY | 2018-12-13 | 96.4 (-3.6%) | 96.35 (-3.65%) | 96.35 (-3.65%) | MATCH | MATCH | event-study | same |
| 10 | Trump 1 day 828 | DXY | 2019-04-28 | 97.3 (-2.7%) | 97.29 (-2.71%) | 97.29 (-2.71%, day 826) | MATCH | MATCH | event-study | same |
| 11 | Trump 1 day 947 | DXY | 2019-08-25 | 96.9 (-3.1%) | 96.92 (-3.08%) | 96.92 (-3.08%, day 945) | MATCH | MATCH | event-study | same |
| 12 | Trump 2 current end label | DXY | ~2026-11-27 | ~95 (axis read) | 94.93 (d669) .. 95.77 (d680) | 94.93 (d669, -5.07%) .. 95.77 (d680, -4.23%) | MATCH | MATCH | event-study | Base 2025-01-17 close 109.35; tol ±1 (axis read) |
| 13 | "Catching up to Trump 1 gives 105-107" | DXY | - | 105-107 | 105.4-106.4 | 105.0-105.8 (109.35 x Trump-1 path, days 678-700) | MATCH | MATCH | event-study | Arithmetic on the current Trump-1 path; lower end now 105.0, claim still holds |
| 14 | Global net liquidity "trending down" | Global | 2026-11-25 | no value on screen; 25.004 $T per Kx7sy1Evczk #39 | 16.214 $T | 24.82 $T (US 5.83 + ECB 6.453 + BoJ 3.931 + PBoC 7.578 + BoE 1.029) | DATA | MATCH | composite/macro | PBoC and BoE now in `netLiquidity`; -0.74% vs 25.004 (tol ±2%, repo test). Recompute: nl.ts |
| 15 | "Net liquidity topped late 2021" | Global | - | late 2021 | peak 23.467 $T 2021-09-15 | peak 30.74 $T 2021-09-15 (30.59 on 2022-01-05) | MATCH | MATCH | composite/macro | Qualitative; peak date unchanged |

## Remaining gaps
- Row 6: one-day vendor settle difference (100.97 vs 101.034, 0.06%) on DXY; free data cannot close it. No action needed.

## Regressions
- None.
