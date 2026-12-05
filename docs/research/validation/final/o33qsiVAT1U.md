# Re-score: "The Stock Market's Q4 Reckoning" (o33qsiVAT1U)

Counts: 29 rows total | 2 NO-EQUIV (#13, 29) | 13 unchanged MATCH, not recomputed (#9, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28) | 14 re-scored.
Among the 14 re-scored: MATCH before 12, after 13. After: MATCH 13, CONVENTION 1 (#6, Ben's round number), DATA 0, MATH 0, REGRESSED 0.

Data used: data/raw/{spx,ndx}/daily.json (burrito-itc now carries OHLC from 1927, same values as the metals copy for every date used), data/metrics/{spx,ndx}/{ta,ytd-roi,event-studies}.json. Peak-to-trough boxes recomputed as intraday high on the start date to intraday low on the end date. Script: `h.py` helper plus inline python; event studies via `ev1.mts d`.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Q4-2018 peak to trough | SPX | 2018-09-21 to 12-26 | -20.14% | -20.21% | -20.21% (ta.json `ddIntraday` on 12-26: -20.2) | MATCH | MATCH | drawdown | Close-to-close -19.78% |
| 2 | Q1-2018 drop | SPX | 2018-01-26 to 02-09 | -11.79% | -11.84% | -11.84% | MATCH | MATCH | drawdown | |
| 3 | Q4-2014 drop | SPX | 2014-09-19 to 10-15 | -10.53% | -9.84% | -9.84% | MATCH | MATCH | drawdown | 0.69 pp, hand-placed box, tolerance 1 pp |
| 4 | Q1-2014 drop | SPX | 2014-01 to 02-05 | -6.86% | -6.10% | -6.10% | MATCH | MATCH | drawdown | 0.76 pp, hand-placed box |
| 5 | Current Q4-2026 drawdown | SPX | 2026-10-06 to 11-20 | about 12% | -12.26% | -12.26% (ta.json `ddIntraday` 11-20: -12.3) | MATCH | MATCH | drawdown | Close basis -11.62% |
| 6 | Level after a 20% drop | SPX | 2026-11-25 | "around $6,000" | 6,276 | 6,276 (0.8 x 7,844.52) | CONVENTION | CONVENTION | drawdown | Ben's round number; 6,000 is a 23.5% drop. Not a Burrito issue |
| 7 | 2022 H2 drop | SPX | 2022-08-16 to 10-13 | about 20% | -19.28% | -19.28% | MATCH | MATCH | drawdown | |
| 8 | 2018 Q4 drop | NDX | 2018-10-01 to 12-24 | 23 to 24% | -23.45% | -23.45% (ta.json `ddIntraday` 12-24: -23.4) | MATCH | MATCH | drawdown | |
| 10 | YTD ROI latest | SPX | 2026-11-25 live | 1.024 | 1.0215 (Jan 2 base) | 1.0235 (live 7,006.46 / 2025-12-31 close 6,845.50) | CONVENTION | MATCH | ytd | 0.0005 off. Series on disk: 11-25 close +4.9%. 2018 trough 2,351.10 / 2,673.61 = 0.879 vs ITC about 0.88 (before 0.872) |
| 11 | YTD 2026 vs 2018 "following closely" | SPX | 2026-11-25 | qualitative | 2026 -4.8 / +9.7 / +4.7; 2018 -2.0 / +3.2 / -2.3 | 2026 -4.6 (03-31) / +9.9 (11-10) / +4.9 (11-25); 2018 -1.2 (03-29) / +4.0 (11-09) / -1.5 (11-23), trough -12.1 (12-24) | MATCH (qualitative) | MATCH (qualitative) | ytd | Q1 dip and Q4 dip both present |
| 12 | YTD 2026 vs 2018 "carbon copy" | NDX | 2026-11-25 | qualitative | 2026 -8.9 / +10.1 / -0.7; 2018 -9.4 trough | 2026 -9.1 (03-30) / +9.9 (11-10) / -0.9 (11-20); 2018 trough -7.8 (12-24), +2.0 (11-20) | MATCH (qualitative) | MATCH (qualitative) | ytd | 2018 trough is shallower (prior-year-close base) |
| 14 | Presidential-term ROI Trump 2 at day 674 | SPX | 2026-11-25 | about 117 vs Trump 1 about the same | live 116.8; Trump 1 115.9 | live 7,006.46 / 5,996.66 = 116.8; close 119.78; Trump 1 d674 115.90; trough 83.09 at d78; peak 130.39 at d624; Trump 1 end 169.59; d1158 98.51 | MATCH | MATCH | event-study | `presidential-term-roi` unchanged. Base 2025-01-17 (holiday inauguration) still unverified against ITC |
| 15 | Presidential-term ROI, NDX | NDX | 2026-11-25 | "basically the same" | T1 d674 128.9; T2 close 121.5 | T1 d674 128.92; T2 close 121.48 | MATCH (qualitative) | MATCH (qualitative) | event-study | 7-10 pt gap as before |
| 27 | 2018 bottom date | SPX, NDX | 2018 | about Dec 25 | 2018-12-24 | Lowest 2018 close 2018-12-24 (SPX 2,351.10; NDX 5,899.35) | MATCH | MATCH | drawdown | |

## Remaining gaps
- #6: Ben's rounding, no gap in Burrito.
- #14: base day for a holiday inauguration (01-17 vs 01-21) cannot be told apart from the frame; 0.9% effect. Needs an ITC tooltip, not data.
- Live-vs-close as-of on unrecomputed rows (#9 etc.) is unchanged and inside the day range.

## Regressions
None. Every re-scored row is at or closer to Ben than before (#10 moved from -0.0025 to -0.0005).
