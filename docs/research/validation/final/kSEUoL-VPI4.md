# Re-score: "Bitcoin and Thematic ETFs" (kSEUoL-VPI4)

Counts: 22 rows total | 5 NO-EQUIV (#2, 13, 14, 15, 22) | 5 unchanged MATCH, not recomputed (#4, 5, 6, 7, 8: NDX/SPX equity ratio) | 12 re-scored.
Among the 12 re-scored: MATCH before 10, after 12. After: MATCH 12 (1 as-of: #11), DATA 0, MATH 0, CONVENTION 0, REGRESSED 0.

As-of rule: Ben's live print counts as MATCH (as-of) only when it lies inside the stored day's low-high range; the close-basis gap is in the note.

Data used: `benchmarkRatio` from `src/lib/returnSpecs.ts` (now forward-fills SPX onto BTC's dates) applied to data/metrics/{btc,spx}/daily.json (script `bench.mts`), data/raw/{btc,spx,spcx}, btc `roi-around-ipo` via `ev1.mts c`.

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | BTC price now | BTC | 2026-12-01 | ~60k | 59,696 | 59,597 (12-01 close; range 59,168-61,397) | MATCH | MATCH | btc-price | -0.7% |
| 3 | BTC at spot-ETF launch | BTC | 2024-01-11 | ~48k (verbal) | close 46,339, high 48,969 | close 46,381, high 49,014 | MATCH (verbal) | MATCH (verbal) | btc-price | Close is -3.4% from Ben's rounded 48k, inside the day range |
| 9 | BTC/SPX 2024 change | BTC/SPX | 2024-12-31 | ~+79% | +80.40 (inner join) / +79.47 (as-of) | +79.40 (base 2023-12-31) | CONVENTION | MATCH | other | Weekend join fixed in `benchmarkRatio` (vs-benchmark ratio) |
| 10 | BTC/SPX 2025 bar | BTC/SPX | 2025-12-31 | C 12.79, -19.46% | 12.8038, -19.52% | 12.7846, -19.48% | MATCH | MATCH | other | 0.005 / 0.02 pp |
| 11 | BTC/SPX 2026 YTD | BTC/SPX | 2026-12-01 intraday | 8.23, -35.65% | 8.0625 (-37.03%) | 8.049 (-37.04%); 11-30 8.113 (-36.55%); 11-29 8.177 (-36.0%) | DATA | MATCH (as-of) | other | Ben's 8.23 x SPX 7,344.73 = BTC 60,445, inside 12-01's range (ratio 8.06-8.36 at that SPX). Close basis -2.2% / 1.4 pp. Same formula as the yearly bars that match |
| 12 | BTC/SPX red years 2014, 2018, 2022; 2025-26 first back-to-back | BTC/SPX | | as stated | 2014 -62.09; 2018 -71.21 / -72.53; 2022 -55.39; 2025 -19.52; 2026 -37.03 | 2014 -60.54; 2018 -71.75; 2022 -55.75; 2025 -19.48; 2026 -37.04 | MATCH | MATCH | other | No earlier consecutive pair |
| 16 | BTC ROI around IPO, day -18 (norm day -30) | BTC | SpaceX 05-25, Anthropic 11-01 | -2.53% / -5.71% | -2.52 / -5.64 | -2.59 / -5.74 | MATCH | MATCH | event-study | 0.06 / 0.03 pp |
| 17 | BTC ROI around IPO, day 0 | BTC | 06-12 / 11-19 | about -20% / -25.5% | -19.84 / -25.35 | -19.95 / -25.35 | MATCH | MATCH | event-study | |
| 18 | Anthropic path latest (day 11) | BTC | 2026-11-30 | about -28.2% | -28.20 | -28.12 | MATCH | MATCH | event-study | |
| 19 | BTC/SPCX latest bar | BTC/SPCX | 2026-11-30 | prior bar 431.75 (live C 438.24) | 432.23 | 432.02 (59,584.42 / 137.92) | MATCH | MATCH | btc-price | 0.06%. 12-01 close 433.43 |
| 20 | "Back at the August level" | BTC/SPCX | 2026-08 | visual | 08-12 434.35; 11-30 432.23 | 08-12 433.52; 11-30 432.02 | MATCH (qualitative) | MATCH (qualitative) | btc-price | |
| 21 | ETF buyer since Jan 2024 vs SPX | BTC vs SPX | 2024-01-11 to 2026-12-01 | "wash" | BTC +28.8%; SPX +54.9% | BTC +28.5% (46,381 to 59,597); SPX +54.9% | MATCH (qualitative) | MATCH (qualitative) | btc-price | |

## Remaining gaps
- None in scope. Spot-ETF flows, treasury holdings, QQQ (NO-EQUIV rows) need paid or absent feeds; ETF flows would need a Farside-style scrape, not a free API.

## Regressions
None. #19 changed from 432.23 to 432.02 (Ben prior bar 431.75): closer.
