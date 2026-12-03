# Bitcoin and the Realized Price (mPDwkBYWJo8), re-scored

Counts: total 18; NO-EQUIV 3; unchanged MATCH (not recomputed) 1; re-scored 14. Among re-scored: MATCH before 11, after 13. Verdict after: MATCH 13, DATA 1.

Unchanged MATCH not recomputed: row 14 (Fed funds cuts). NO-EQUIV: rows 13, 17, 18 (terminal/balanced price, gold with no number, rhetorical).

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Live price | BTC | 2026-11-25 | "around $58,000"; TV weekly C 58,264.99, week open implied 61,144.9 | 11-25 L 57,300.38 C 60,458.01; week open 61,271.09 | 11-25 L 57,186.60 H 60,447.74 C 60,267.63; week open 61,166.65 (+0.04% vs TV) | MATCH | MATCH | btc-price | Live tick sits inside our UTC day range; tol ±1% on week open. BTC closes now Coin Metrics PriceUSD |
| 2 | Current realized price | BTC | 2026-11-23..25 | 53.16K ("call it 53.2k") | 53,152 / 53,099 / 53,048 | 53,152 / 53,099 / 53,048 (11-23/24/25) | MATCH | MATCH | other | `onchain-btc.json` realizedPrice; tol ±0.5%: -0.01% .. -0.21% |
| 3 | Tooltip 23 Nov '26 | BTC | 2026-11-23 | price 61.26K; RP 53.21K | price 61,270.93; RP 53,152 | price 61,253.22 (-0.01%); RP 53,152 (-0.11%; ITC = our 11-22 value 53,205.8) | MATCH | MATCH | btc-price | Terminal price NO-EQUIV (not scored) |
| 4 | Tooltip 21 Nov '26 | BTC | 2026-11-21 | price 60.19K; RP 53.27K | price 60,215.77; RP 53,209 | price 60,122.61 (-0.11%); RP 53,209 (-0.11%) | MATCH | MATCH | btc-price | Price error grew 0.04% -> 0.11% (tol ±1%): CM close vs aggregate, harmless |
| 5 | Tooltip 19 Nov '18 | BTC | 2018-11-19 | price 4.74K; RP 4.87K | RP 4,877.2 (+0.1%); price 4,910.03 (+3.6%) | RP 4,877.2 (+0.15%); price 4,792.2 (+1.10%) | DATA | DATA | btc-price | Price improved 3.6% -> 1.1% but still outside ±1% by 0.1pp (CM reference rate vs ITC daily snapshot). RP in tol |
| 6 | "Dropped below RP on Nov 19; RP ~4,800" | BTC | 2018-11-19 | cross on 11-19 | MVRV first <1 on 11-19; own close 4,910 still above RP (crosses 11-20) | MVRV 0.9826 on 11-19; close 4,792.2 < RP 4,877.2 on 11-19 (same day in price and MVRV) | MATCH | MATCH | btc-price | Price/RP inconsistency (source mismatch) is gone since BTC closes are CM |
| 7 | Tooltip 25 July '11 | BTC | 2011-07-25 | price 14.05; RP 7 | price 14.16; RP 7.012 | price 14.033 (-0.12%); RP 7.012 (+0.17%) | MATCH | MATCH | btc-price | Both within tol |
| 8 | Tooltip 30 Jan '15 | BTC | 2015-01-30 | price 227.7; RP 306.25 | RP 305.99 (-0.1%); price 235.99 (+3.6%) | price 228.90 (+0.53%); RP 305.99 (-0.08%) | DATA | MATCH | btc-price | One-day-late blockchain.info rows replaced by CM closes; price in ±1% |
| 9 | Tooltip 12 Dec '23 | BTC | 2023-12-12 | price 41.45K; RP 21.48K | 41,492.39; 21,503.5 | 41,467.27 (+0.04%); 21,503.46 (+0.11%) | MATCH | MATCH | btc-price | Terminal NO-EQUIV |
| 10 | Tooltip 05 Jan '24 | BTC | 2024-01-05 | price 44.11K; RP 22.21K | 44,145.11; 22,254.0 | 44,146.32 (+0.08%); 22,253.97 (+0.20%) | MATCH | MATCH | btc-price |  |
| 11 | Price/realized price (MVRV) | BTC | 2022-11-25 | 0.817 | 0.816 | 0.816 | MATCH | MATCH | other | `mvrv` ±0.01 |
| 12 | "Prior lows occurred below realized price" | BTC | cycle lows | MVRV <1 at every low | 0.387 / 0.564 / 0.691 / 0.878 / 0.754 | 0.387 (2011-10-19) / 0.564 (2015-01-14) / 0.691 (2018-12-15) / 0.878 (2020-03-12) / 0.754 (2022-11-09) | MATCH | MATCH | other | Unchanged; lows by lowest close in each window |
| 15 | Silver price / week range | Silver | 2026-11-25 | "currently 38"; TV CFD 38.751; week H 44.249 L 38.204 | Yahoo SI=F 11-25 40.052 (flat O=H=L=C); week low 40.052 | SLV-derived spot 11-25 L 38.23, C 41.13; week H 44.245, L 38.226 (+0.01% / +0.06% vs TV) | DATA | MATCH | gold/silver | Thin-contract SI=F replaced by spot from SLV; week H/L inside ±1%; live 38.75 lies in the day range 38.23-41.23 (live tick vs close, as row 1) |
| 16 | Silver bull "around 16 to 120" | Silver | 2022 -> 2026 | 16 -> 120 | 2022 low 17.32 (+8%); 2026 high 121.30 (+1%) | 2022 low 17.57 intraday / 17.78 close (+9.8% / +11%); 2026 high 121.26 intraday / 116.59 close on 2026-01-28 (+1.0%) | MATCH | MATCH | gold/silver | Verbal "around"; tol ±10% on the low. Low gap grew 1.8pp because spot is now the true ~17.6 low; Ben's 16 is loose |

## Remaining gaps
- Row 5: BTC price on 2018-11-19 is +1.10% vs ITC (tol ±1%): CM reference rate vs ITC snapshot; no free source obviously closes the last 0.1pp.

## Regressions
- Row 4: price error 0.04% -> 0.11%; row 16 silver low 8% -> 9.8% above Ben's verbal 16. Both inside tolerance and source-driven (CM closes, true spot). No bugs.
