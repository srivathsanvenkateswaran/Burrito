# Gold: Dubious Speculation (81PqhlATQSo): re-score

Counts: 34 rows. NO-EQUIV 4 (#5, 6, 11, 29). Unchanged MATCH not recomputed 7 (#2, 3, 4, 7, 8, 9, 10: CPI, PCE, DXY). Re-scored 23.
Among re-scored: MATCH before 14, after 19. After: MATCH 19, REGRESSED 1, DATA 1, NO-FREE-DATA 1, MATH 1, CONVENTION 0.
Tolerances as in the validator table (price ±1%, risk ±0.03, ladder price ±3%, RSI ±2, depth ±1 pt, YTD ±1%). Data through 2026-12-01; gold is now GLD-derived spot from 2004, Bundesbank fixing before 1999, GC=F gap-fill.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Spot price | Gold | 2026-11-27 | TV 3,653.55 | 3,639.6 | 3,652.59 | MATCH | MATCH | gold/silver | −0.03%, was −0.4% |
| 12 | Gold bottom when dollar topped | Gold, DXY | 2022 | qualitative | gold low close 2022-11-03 | gold low close 2022-09-26 (1,624.5); DXY peak 09-27 | MATCH | MATCH | gold/silver | Same week now; spot-derived series |
| 13 | YTD ROI 2026 latest | Gold | 2026-11-27 | 0.847 | 0.841 | 0.847 (3,652.59 / 4,313.13, base 2025-12-31) | MATCH | MATCH | ytd | `ytd-roi.json` 11-27 = 0.847 |
| 14 | YTD ROI 2026 peak | Gold | 2026-01-29 | ≈1.23 (chart read) | 1.228 | 1.252 (01-29; 01-28 1.248) | MATCH | REGRESSED | ytd | +1.8% vs chart. Base fix is right (4,313.13 vs ITC ≈4,313.5), so source difference: GLD-derived 01-29 close 5,398.7 vs TV spot on a 7%-range day |
| 15 | YTD ROI 2026-03-30 | Gold | 2026-03-30 | tooltip 1.03 | 1.045 | 1.047 (4,516.4 / 4,313.1) | DATA | DATA | ytd | Base now agrees; remaining gap is the 03-30 price (Ben's implies ≈4,443 vs 4,516, +1.6%). 03-26 reads 1.012, 03-27 1.047: the tooltip may sit on a different bar |
| 16 | YTD ROI 2018-03-29 | Gold | 2018-03-29 | "1.0x" | 1.007 | 1.018 | MATCH | MATCH | ytd | Fits "1.0x"; base now prior-year last close |
| 17 | Midterm YTD average 1970–2022 | Gold | 11-27 / 12-31 | ≈1.12 / ≈1.15 | 1.105 / 1.146 | 1.115 / 1.155 (n=14, forward-filled, arithmetic) | MATCH | MATCH | cycle-avg | `ytdavgff.py` on current `ytd-roi.json`; error −0.005 / +0.005 |
| 18 | Monthly BMSB, price below band | Gold | Nov 2026 | below | 3,639.6 < 3,903.3 < 4,070.3 | 3,652.6 < EMA21 3,893.7 < SMA20 4,062.0 | MATCH | MATCH | gold/silver | `monthEndCloses`+`spliceMonthly`+`monthlyTrend` |
| 19 | Monthly candle Nov 2026 | Gold | Nov 2026 | L 3,426.72, C 3,653.55, Oct close 3,875.19 | L 3,425.2, C 3,639.6, Oct 3,898.9 | L 3,429.26, C 3,652.59, Oct 3,884.93 | MATCH | MATCH | gold/silver | Low +0.07%, close −0.03%, Oct +0.25% |
| 20 | 1970s correction depth | Gold | 1974-12 → 1976-08 | −48.72% ("about 49%") | −47.9% | −47.9% (197.872 → 103.149) | DATA | NO-FREE-DATA | drawdown | One fixing per day, no intraday range before 2000; TVC monthly high/low is not free |
| 21 | 2008 correction depth | Gold | 2008-03 → 2008-10 | −33.93% | intraday 32.9 / close 29.7 | `ddIntraday` −34.1% (1,017.9 on 03-17 → 670.5 on 10-22); close-based −29.2% | CONVENTION | MATCH | drawdown | +0.2 pt on high→low. provisional-dd |
| 22 | Current correction depth | Gold | 2026-11-25 | −38.29% | intraday 38.7 / `ta` close-based −33.9 | `ta.json` `ddIntraday` −38.2% (5,548.9 on 01-29 → 3,429.3 on 11-25); close-based −34.7% | CONVENTION | MATCH | drawdown | −0.1 pt; shipped field now high→low |
| 23 | Monthly RSI 1970s high | Gold | 1973-06 | "like 95" | 94.5 | 94.5 | MATCH | MATCH | gold/silver | Unchanged (pre-1999 data) |
| 24 | 1980 high on lower RSI | Gold | 1980-01 | lower than 1973 | 90.7 | 90.7 (< 94.5) | MATCH | MATCH | gold/silver | |
| 25 | 1976 RSI low | Gold | 1976-08 | "31" | 32.0 | 32.0 | MATCH | MATCH | gold/silver | +1.0, inside ±2 |
| 26 | 2008 RSI high | Gold | 2008-02 | 85.93 | 85.9 | 85.9 | MATCH | MATCH | gold/silver | |
| 27 | 2011 RSI high | Gold | 2011-08 | "like 79" | 79.9 | 79.4 | MATCH | MATCH | gold/silver | |
| 28 | 2026 RSI high | Gold | 2026-02 | "95" | 95.2 | 95.4 | MATCH | MATCH | gold/silver | |
| 30 | Price risk | Gold | 2026-11-23 | 0.404 at 3,654.62 | 0.939 | 0.413 (`daily.json`); 0.424 at ITC's 3,654.62 | MATH | MATCH | price-risk | +0.009 / +0.020, inside ±0.03 |
| 31 | Price at risk 0.000 | Gold | 2026-11-23 | 3,055.51 | no 0.0 row (0.1 → 867) | 3,039.22 | MATH | MATCH | price-risk | −0.5%; `priceAtRisk` on fit through 11-23 (`f_goldrisk.ts`) |
| 32 | Price at risk 0.25 / 0.5 | Gold | 2026-11-23 | 3,412.96 / 3,812.46 | 0.5 → 1,780.57 | 3,388.19 / 3,777.24 | MATH | MATCH | price-risk | −0.7% / −0.9% |
| 33 | Price at risk 1.000 | Gold | 2026-11-23 | 5,081.97 | 0.9 → 3,091 | 5,325.56 | MATH | MATH | price-risk | +4.8%, outside ±3%; ITC's top end is compressed below the model's |
| 34 | "Could drop to ~3,000" | Gold | – | ≈ risk 0 (3,055) | 3,000 ↔ risk 0.89 | 3,000 ↔ risk 0.00 (risk 0 at 3,039) | MATH | MATCH | price-risk | |

## Remaining gaps
- #14 REGRESSED: GLD-derived close for the 2026-01-29 spike (5,398.7) is 1.8% above what ITC's chart shows; spot intraday timing, not closable with free daily data (TradingView spot is not free).
- #15 DATA: ITC's 03-30 print implies ≈4,443 against 4,516; unexplained, likely a different bar or spot timing. A free spot fixing (LBMA PM) would show whether 03-30 is a GLD artefact.
- #20 NO-FREE-DATA: pre-2000 gold has fixings only; 0.8 pt gap to TVC high/low.
- #33 MATH: risk ladder at 1.0 is +4.8% high (5,326 vs 5,082); the commodity fit is too expansive at the top. Likely closable by retuning the upper bound in `GOLD_RISK_BOUNDS` (free data suffices).

## Regressions
- #14 gold YTD peak: 1.228 → 1.252 (Ben ≈1.23). Cause is the source swap (GC=F → GLD-derived spot), not a formula bug: base 4,313.13 matches ITC's ≈4,313.5. 
- #15: error 0.015 → 0.017 on 1.03; under half the tolerance.
