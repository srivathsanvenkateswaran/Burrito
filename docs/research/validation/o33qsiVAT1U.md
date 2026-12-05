# The Stock Market's Q4 Reckoning (o33qsiVAT1U, published 2026-11-26)

Recorded 2026-11-25 around 12:04 ET: the TradingView NDX header shows the 11-25 bar (L 24,970.66), which matches burrito-metals `ndx` 11-25 low 24,970.66 exactly, and SPX was live at 7,006.46 (11-25 range 6,970.11–7,199.31).

Frames are under `research-local/video/frames/`. Burrito data comes from `data/raw/{spx,ndx,dxy}` (OHLC from `burrito-metals/data/raw/{spx,ndx}`, which has intraday high/low) and `data/metrics/spx/event-studies.json`. Scripts are in `scratchpad/validation/scripts/` (`v4_misc.mts` and `v4_events.mts`).

Tolerances: index levels ±1%. Hand-drawn TradingView measure boxes ±1pp. ITC ROI values ±0.005. Presidential-term index ±2 points.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 01:01 (frame `o33qsiVAT1U_60.png`) | Q4-2018 peak→trough drop (TV measure box, weekly) | SPX | 2018-09-21 → 2018-12-26 | −592.76 (−20.14%); "dropped about 20%" | intraday H 2,940.91 (09-21) → L 2,346.58 (12-26) = −20.21%; close→close −19.78% | 0.07pp | MATCH (±1pp) | Measure box spans intraday high to low |
| 2 | 01:01 (`_60`) | Q1-2018 drop | SPX | 2018-01-26 → 02-09 | −339.74 (−11.79%) | intraday H 2,872.87 → L 2,532.69 = −11.84%; close −10.16% | 0.05pp | MATCH | intraday |
| 3 | 01:01, 06:37 (`_60`) | Q4-2014 drop | SPX | 2014-09-19 → 10-15 | −214.21 (−10.53%); "2014 was like a 10% drop" | intraday H 2,019.26 → L 1,820.66 = −9.84%; close −7.40% | 0.69pp | MATCH (±1pp) | Ben's box starts at about 2,034, above every 2014 print, so the start was placed by hand |
| 4 | 01:01 (`_60`) | Q1-2014 drop | SPX | 2014-01 → 02-05 | −128.83 (−6.86%) | intraday −6.10%; close −5.76% | 0.76pp | MATCH (±1pp) | hand-placed box |
| 5 | 01:01, 06:07 | Current Q4-2026 drawdown | SPX | 2026-10-06 → 11-20 | "only down about 12", "already dropped 12%" | intraday H 7,844.52 → L 6,882.66 = −12.26%; close 7,818.93 → 6,910.39 = −11.62% | ≤0.4pp | MATCH | |
| 6 | 01:01 | Level after a 20% drop | SPX | 2026-11-25 | "around $6,000" | 0.8 × 7,844.52 = 6,276 (0.8 × close ATH = 6,255) | −4.4% | CONVENTION | Ben's round number. 6,000 is a 23.5% drop from the high. Not a Burrito issue |
| 7 | 06:37 | 2022 H2 drop | SPX | 2022-08-16 → 10-13 | "around 20%" ("maybe slightly…20%") | intraday 4,325.28 → 3,491.58 = −19.28%; close −16.91%; full-year close −25.4% | 0.7pp | MATCH | intraday |
| 8 | 06:37 | 2018 Q4 drop | NDX | 2018-10-01 → 12-24 | "23 to 24%" | intraday 7,700.56 → 5,895.12 = −23.45%; close −22.99% | in range | MATCH | |
| 9 | 06:07 (`o33qsiVAT1U_60.png` watchlist) | Live price | SPX | 2026-11-25 ~12:04 ET | 7,006.46; "S&P is now at 7,000" | metals 11-25 O 7,060.33, L 6,970.11, C 7,182.78; itc tree `spx` C 7,182.78 | live inside day range | MATCH | As-of difference only: Burrito stores the close |
| 10 | 01:32 (`o33_125_s.png`) | YTD ROI, latest value | SPX | 2026-11-25 live | 1.024 (2026) | base = first 2026 close 6,858.47 (Jan 2): 7,006/6,858.47 = 1.0215; base = 2025-12-31 close 6,845.50: 1.0235 | −0.0025 (Burrito's convention) | CONVENTION | `computeAsset.ts` normalises to the year's first close. ITC divides by "the price at January 1st", which on a 5-day market is the 12-31 close carried forward. The gap is 0.2pp in 2026 and 0.8pp in 2018 (2,695.81 vs 2,673.61). ITC's 2018 trough reads about 0.88 (2,351.10/2,673.61 = 0.879); Burrito gives 0.872 |
| 11 | 01:32–02:02 | YTD 2026 vs 2018 "following closely" | SPX | 2026-11-25 | qualitative | 2026: −4.8% (Mar 31), +9.7% (Nov 10), +4.7% (Nov 25); 2018: −2.0%, +3.2%, −2.3% | — | MATCH (qualitative) | Shapes agree: Q1 dip, Q4 dip |
| 12 | 02:32–03:02 (`o33qsiVAT1U_185.png`) | YTD 2026 vs 2018 "carbon copy" | NDX | 2026-11-25 | qualitative | 2026: −8.9% at the 03-30 low, +10.1% (11-10), −0.7% (11-20); 2018: −9.4% at the 12-24 low, +0.2% (11-20) | — | MATCH (qualitative) | ITC NDX values were not legible |
| 13 | 02:02–02:32 (`o33qsiVAT1U_152.png`) | Market-implied path: "two more rate hikes" | Fed funds futures | 2026-11-25 | 2 hikes priced | — | — | NO-EQUIV | No futures/FedWatch data. Burrito has only the SEP median (`fred/fed-dots.json` FEDTARMD: 4.1% end-2026, 4.1% end-2027), which is a different series |
| 14 | 03:34–04:04 (`o33_235_s.png`, `o33_255_s.png`) | Presidential-term ROI, Trump 2 at about day 674 vs Trump 1 at the same day | SPX | 2026-11-25 | Trump 2 line ends ≈117 (chart read; label box at y≈118); Trump 1 at the same x ≈ the same level, "trading at the same level" | Trump 2 (base 2025-01-17 close 5,996.66): live 7,006 → 116.8; 11-25 close → 119.8. Trump 1 day 674 (2018-11-23) → 115.9 | ≈0–3 pts | MATCH (±2–3 pts) | Other anchors also agree: Trump 2 trough ≈83 at d≈78 (Burrito 83.1 at d78), peak ≈130 (130.4 at d624); Trump 1 4-year end ≈168 (169.6), d≈1158 dip ≈99 (98.5). Convention to check: Burrito bases a holiday inauguration (2025-01-20) on the prior Friday's close. Basing on the next close (01-21, 6,049.24) would lower Trump 2 by about 1 pt; this chart can't tell which ITC uses |
| 15 | 04:04 | Presidential-term ROI, NDX "basically the same thing" | NDX | 2026-11-25 | qualitative | Trump 1 day 674 = 128.9; Trump 2 11-25 close = 121.5 (live ≈118.7) | ≈7–10 pts gap | MATCH (qualitative) | ITC NDX frame not read numerically. Burrito shows a larger gap than for SPX |
| 16 | 04:35 (`o33_292_panel.png`, `o33_292_ohlc.png`) | DXY live and 52-week low | DXY | 2026-11-25 | 103.630 (L 103.475); 52-week low 95.551 | 11-25 C 103.67 (L 103.55); 52-week low 95.55 (2026-01-27) | 0.04% / 0.00% | MATCH | Target 105–106 is a forecast (NO-EQUIV) |
| 17 | 05:06 | "Rallied 4 to 5%" earlier this week | SPX | 11-20 → 11-23 | 4–5% | close 6,910.39 → 7,237.17 = +4.73% (intraday L→H +6.0%) | in range | MATCH | close-to-close |
| 18 | 05:06 | "Nasdaq rallied 6 to 7%" | NDX | 11-20 → 11-23 | 6–7% | close 25,028.98 → 26,746.10 = +6.86% | in range | MATCH | |
| 19 | 07:07 (`o33_452_s.png`) | 2018 counter-trend rally #1 | NDX | 2018-10-11 → 10-17 | +405.54 (+5.89%) ("5% rally") | L 6,892.89 → H 7,311.85 = +6.08% | 0.19pp | MATCH | hand-placed box |
| 20 | 07:07 (`o33_452_s.png`) | 2018 rally #2 | NDX | 2018-10-29 → 11-07 | +62x.74 (+9.58%) | L 6,574.75 → H 7,205.96 = +9.60% | 0.02pp | MATCH | |
| 21 | 07:07 (`o33_452_s.png`) | 2018 rally #3 | NDX | 2018-11-20 → 12-03 | +650.25 (+10.09%) | L 6,442.36 → H 7,107.00 = +10.32% | 0.23pp | MATCH | |
| 22 | 07:07 (`o33_452_s.png` header) | Daily bar 2018-11-28 | NDX | 2018-11-28 | L 6,713.29, C 6,913.33, +212.29 (+3.17%) | L 6,713.29, C 6,913.33 | 0 | MATCH | exact |
| 23 | 07:37 (`o33_470_s.png`) | 2026 rally "3 to 4%" | NDX | 2026-10-23 → 10-28 | +1,083.54 (+3.76%) | L 28,825.72 → H 29,848.71 = +3.55% | 0.21pp | MATCH | |
| 24 | 07:37 (`o33_470_s.png`) | 2026 rally "7%" | NDX | 2026-11-05 → 11-11 | +1,928.13 (+7.25%), 26,588 → 28,516 | L 26,606.43 → H 28,593.52 = +7.47% | 0.22pp | MATCH | |
| 25 | 07:37 | "From this low to that high … about 8 to 9%" | NDX | 2026-11-20 → 11-23 | 8–9% | L 24,910.48 → H 27,018.88 = +8.46% | in range | MATCH | |
| 26 | 07:37 (`o33_470_s.png` header) | Daily bar 2026-11-25 | NDX | 2026-11-25 | L 24,970.66 | metals `ndx` 11-25 L 24,970.66 | 0 | MATCH | exact |
| 27 | 08:09 | 2018 bottom date | SPX, NDX | 2018 | "bled down into about December 25th" | lowest 2018 close on 2018-12-24 for both | 0–1 day | MATCH | |
| 28 | 08:09 | Next FOMC | — | 2026-11-25 | "the next FOMC" | `FOMC_DECISIONS` holds 2026-12-09 | — | MATCH | |
| 29 | 05:37 | Bear-market rallies larger than bull-market rallies | SPX/NDX | — | statistic, no number | — | — | NO-EQUIV | No regime-split rally distribution |

## Math issues
None found. Every numeric drawdown, rally and level reproduces within the tolerance from Burrito's raw OHLC. Two convention differences matter for the formulas under review:

- **YTD ROI base on 5-day markets (row 10).** `scripts/lib/computeAsset.ts` sets `yearBase` to the first close of the calendar year (2026-01-02 for SPX). ITC uses the price "at January 1st", which for an index is the 12-31 close carried forward. Test: ITC's latest 1.024 at the live 7,006 is reproduced by 7,006/6,845.50 = 1.0235 (12-31 base) and missed by 7,006/6,858.47 = 1.0215. ITC's 2018 trough of about 0.88 fits 0.879 (12-29 base) better than Burrito's 0.872. Proposed fix: for markets without a Jan-1 row, use the previous year's last close as the base. Crypto is unaffected because it trades on Jan 1.
- **Presidential-term base on a holiday inauguration (row 14).** `eventWindowRoi` normalises to the last close on or before day 0, which is Fri 2025-01-17. If ITC uses the first close on or after the inauguration (01-21), Trump 2 values drop by about 0.9%. This frame can't separate the two, so a tooltip check on ITC is needed.

## Data issues
- **As-of only.** Ben quotes live intraday prices (SPX 7,006, NDX 25,451) while Burrito stores closes. Every check against the actual intraday range matches.
- **burrito-itc `spx` changed during the session.** On the first read it was close-only from 1975 (O=H=L=C, Cboe); later it had 24,848 rows from 1927 with OHLC (another agent's merge). The values above use OHLC from burrito-metals.
