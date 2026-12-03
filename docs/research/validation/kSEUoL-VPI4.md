# Bitcoin and Thematic ETFs — kSEUoL-VPI4 (2026-12-01)

Frames: `research-local/video/frames/kSE/` (`hs1-3.png` = TradingView header strips every 3 s, `bs1-2.png` = bottom strips, `ipo1-4.png` = IPO event-study grids, `hb.png`, `hdr.png`, `f919.png`).
Scripts: `scratchpad/validation/scripts/ratio_years.py` (calendar-year change of any ratio, inner-join vs as-of join), `ipo.ts` (re-normalises Burrito's `roi-around-ipo` windows with `renormalize`/`valueAt` from `scripts/lib/eventStudy.ts`).

Recording time: transcript says Nov 30 was "the day we just finished", so live TradingView values are from 2026-12-01 intraday (BTC ≈ 60.4k, SPX/SPCX at their Nov 30 closes).

| # | Video time | Metric | Asset | As-of date | Ben's value | Burrito value | Abs/rel diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 02:03 (verbal) | BTC price now | BTC | 2026-12-01 | ~60k | 59,696.32 (12-01 close) | <1% | MATCH | |
| 2 | 02:03 (chart) | QQQ launch price → peak | QQQ | 1999-03-10 → 2000-03 | ~48 → ~120 (×2.5) | no QQQ; NDX proxy 2,038.51 → 4,704.73 close 2000-03-27 (×2.31) | — | NO-EQUIV | Burrito has NDX not QQQ; QQQ split-adjusted launch ~$51 and intraday peak $120 give a bigger multiple than NDX closes |
| 3 | 02:03 (verbal) | BTC at spot-ETF launch | BTC | 2024-01-11 | ~48k | close 46,339 (01-11), high 48,969 | ~3% vs close | MATCH (verbal, rounded) | |
| 4 | 03:37 (verbal) | Nasdaq/SPX up ~500% over ~13 years since 1987 | NDX/SPX | 1987→2000-03 | ~+500% | low close 0.5536 (1990-10-16) → high 3.2881 (2000-03-10) = +494%; from 1986 year-end 0.5839 = +463% | ~1-7 pp | MATCH (±10 pp, verbal) | Ratio from `raw/ndx` and `raw/spx` |
| 5 | 03:37-04:07 | NDX/SPX calendar-year change 1999 | NDX/SPX | 1999-12-31 | +68.96% (TradingView header "(+68.96%)", `hdr.png`) | +68.96% | 0.00 | MATCH (±0.1 pp) | Ben's chart is NDX/SPX (exact match identifies the symbol) |
| 6 | 04:07 (verbal) | NDX/SPX 2000 | NDX/SPX | 2000-12-29 | −30% | −29.72% | 0.3 pp | MATCH | |
| 7 | 04:07 (verbal) | NDX/SPX 2001 | NDX/SPX | 2001-12-31 | −22.5% | −22.55% | 0.05 pp | MATCH | |
| 8 | 04:07 (verbal) | NDX/SPX 2002 | NDX/SPX | 2002-12-31 | −18.5% ("19 or 18½") | −18.55% | 0.05 pp | MATCH | |
| 9 | 04:38 (verbal) | BTC/SPX 2024 (ETF year) | BTC/SPX | 2024-12-31 | ~+79% | +79.47% (as-of join, 2023-12-31 base) / +80.40% (inner join, 2023-12-29 base) | 0.5-1.4 pp | CONVENTION | Burrito's `vs-benchmark` builds the ratio on common dates only (inner join), so the 2023 year-end bar is Friday 12-29, not Sunday 12-31. TradingView (BTC trades daily) carries SPX forward. As-of join matches Ben |
| 10 | 04:50, 15:25 | BTC/SPX 2025 | BTC/SPX | 2025-12-31 | C 12.79, −3.09 (−19.46%) (TradingView header, `hdr.png`) | 12.8038, −19.52% | 0.014 / 0.06 pp | MATCH (±0.1%) | Small BTC close difference (TradingView index vs Binance UTC close) |
| 11 | 04:50, 15:25 | BTC/SPX 2026 YTD | BTC/SPX | 2026-12-01 intraday | 8.23, −4.56 (−35.65%) (`hb.png` row 3); verbal −35.5% | 8.0625 (12-01 close) = −37.03%; 8.116 (11-30) = −36.6%; 8.224 (11-29 as-of) = −35.77% | 1-1.4 pp vs 12-01 close | DATA | Intraday vs close: 8.23 × 7,344.73 implies BTC ≈ 60,445 live vs our 12-01 UTC close 59,696. Same formula |
| 12 | 17:28 (verbal) | BTC/SPX red years 2014, 2018, 2022; first time two in a row | BTC/SPX | — | red: 2014, 2018, 2022; 2025-26 first back-to-back | red years: 2014 −62.09, 2018 −72.53 (inner) / −71.21 (as-of), 2022 −55.39, 2025 −19.52, 2026 −37.03; no earlier consecutive pair | — | MATCH | |
| 13 | 07:14-08:15 | BTC treasury holdings (governments, companies, ETFs) | BTC | — | trend only | none | — | NO-EQUIV | No treasury-holdings data |
| 14 | 08:45-10:18 | Spot BTC ETF daily net flows (Nov 2 −398M, Nov 3 −115M, Nov 4 +74M, −430M, −411M, −201M, −95M, −298M … Nov 27 −327M) | BTC ETFs | 2026-11-02..27 | as listed | none | — | NO-EQUIV | No ETF-flow source |
| 15 | 10:18-11:20 | Cumulative ETF flows around IPOs, Day −20 | BTC ETFs | SpaceX 2026-05-23, Anthropic 2026-10-30 | SpaceX −$1.44B, Anthropic −$0.52B (Day −50 = $0) (`ipo2.png`) | none | — | NO-EQUIV | |
| 16 | 12:23-12:53 | BTC ROI around IPO, Day −30 = 0%, Day −18 | BTC | SpaceX 2026-05-25, Anthropic 2026-11-01 | SpaceX −2.53%, Anthropic −5.71% (`ipo2.png` last panel) | SpaceX −2.52%, Anthropic −5.64% | 0.01 / 0.07 pp | MATCH (±0.2 pp) | `roi-around-ipo` re-normalised to day −30; IPO dates 2026-06-12 / 2026-11-19 identical |
| 17 | 12:23-12:53 | BTC ROI around IPO, Day 0 | BTC | 06-12 / 11-19 | SpaceX ≈ −20%, Anthropic ≈ −25.5% (read off chart) | −19.84% / −25.35% | <0.5 pp | MATCH | `ipo3-4.png` |
| 18 | 12:23-12:53 | Anthropic path latest (Day 11) | BTC | 2026-11-30 | ≈ −28.2% (chart) | −28.20% | ~0 | MATCH | |
| 19 | 14:55-15:25 | BTC/SPCX daily ratio, latest bar | BTC/SPCX | 2026-12-01 intraday | C 438.24 +6.49 (+1.50%) → prior bar 431.75 (`hb.png` row 2) | 2026-11-30: 59,612.76 / 137.92 = 432.23 | 0.48 (0.11%) on the prior bar | MATCH (±0.5%) | Live bar implies BTC ≈ 60,440 against SPCX 137.92 |
| 20 | 14:55-15:25 | "Back at the August level" | BTC/SPCX | 2026-08 | visual | 2026-08-12: 434.35; 11-30: 432.23 | — | MATCH (qualitative) | Burrito has no arbitrary-pair ratio chart; computed from raw files |
| 21 | 15:55 (verbal) | ETF buyer since Jan 2024 roughly a wash vs SPX | BTC vs SPX | 2024-01-11 → 2026-12-01 | "wash" | BTC 46,339 → 59,696 = +28.8%; SPX 4,780.24 → 7,404.2 = +54.9% (price) | — | MATCH (qualitative) | BTC lagged SPX by ~26 pp over that window, consistent with "didn't outperform" |
| 22 | 12:53, 14:24 (verbal) | Q4 weak; Aug-Sep weak in pre-halving years | BTC | — | qualitative | `quarterly-returns`, `monthly-returns` exist | — | NO-EQUIV (no number stated) | |

SPX 2024-01-11 close used in #21: from `raw/spx/daily.json`.

## Math issues
None found. Ratio arithmetic, calendar-year change and the IPO event-window normalisation all reproduce Ben's figures to 0.1 pp.

## Convention issues (worth fixing)
- **BTC/SPX ratio join (row 9).** `src/lib/chartSpec.ts` case `"vs-benchmark"` keeps only dates both assets share (`benchMap.get(r.date)`), dropping every weekend BTC close. Year-end (and any period) changes then use the last *Friday* instead of the last BTC close. 2024: +80.40% (inner) vs +79.47% (as-of, = TradingView/Ben). 2023 is the largest gap (+103.9 vs +105.75); 2017 1,140.85 vs 1,098.79. Fix: build the ratio on the numerator's dates with the denominator carried forward (`ratio()` in `src/lib/macro.ts` already does this via `asOf`).

## Data issues
- Live intraday vs UTC daily close for every "now" figure (rows 11, 19). Nothing to fix.
- Missing sources: spot-ETF flows/holdings, treasury holdings, QQQ.
