# Bitcoin: The Lower Low (ZNy4XdW59dc): re-score

Counts: 35 rows. NO-EQUIV 5 (#6, 8, 13, 14, 15). Unchanged MATCH not recomputed 1 (#16 fed funds). Re-scored 29.
Among re-scored: MATCH before 18, after 25. After: MATCH 25, DATA 2, CONVENTION 2, MATH 0, REGRESSED 0.
Tolerances: price ±1%, ROI/event values ±0.02, on-chain composite ±0.03, YTD ±0.01 (ratio), drawdown ±1 pt. Event studies read from `data/metrics/btc/event-studies.json` (mean of 1+pct, day-indexed, carry-forward).

| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Spot | BTC | 2026-11-21 ~04:00 UTC | "around 55,000" (TV 55,7xx) | low 55,130; closes 58,951 / 60,216 | low 55,036.11; closes 58,851.02 (11-20) / 60,122.61 (11-21) | DATA | DATA | btc-price | Live quote vs daily bar; low within 1.2% of 55.7k |
| 2 | Lower low vs Feb/July lows | BTC | 2026-11-21 | yes | wick yes, close no | wick: 55,036.11 < 57,741.65 < 60,057.33; lowest close 58,525.08 (06-30), none lower | CONVENTION | CONVENTION | btc-price | Same close-vs-wick split |
| 3 | First trade below realized, 2014 | BTC | 2014 | Oct 2014 | 10-04 (CM) / 10-05 | 2014-10-04 (328.83 vs RP 346.70) | MATCH | MATCH | btc-price | |
| 4 | Below realized, 2018 | BTC | 2018-11-19 | tooltip 4.74K / RP 4.87K | RP 4,877; price below 11-19 on CM, 11-20 on exchange | 11-19 below (4,792.20 vs RP 4,877.22) | MATCH | MATCH | btc-price | Price 1.1% above tooltip (TV exchange vs CM); crossing date now agrees |
| 5 | Realized spot check | BTC | 2016-09-22 | 596.2 / 372.05 | 595.56 / 371.79 | 595.56 / 371.79 | MATCH | MATCH | btc-price | −0.1% |
| 7 | Price ÷ realized | BTC | 11-20 | ≈1 | MVRV 1.105 | 1.105 (58,851 / 53,262) | MATCH | MATCH | btc-price | |
| 9 | Nasdaq Q4 2018 drawdown | NDX | 2018-08-29 → 12-24 | ~23% | −22.99% | `drawdown` −23.0 (close), `ddIntraday` −23.4 | MATCH | MATCH | drawdown | |
| 10 | Nasdaq drawdown now | NDX | 2026-11-20 | −20.31% (TV) | −19.8% close; −20.19% intraday | `ta.json` −19.8 close / −20.6 `ddIntraday` | MATCH | MATCH | drawdown | |
| 11 | NDX YTD ROI latest | NDX | 2026-11-20 | 0.991 | 0.993 | 0.991 | MATH | MATCH | ytd | Base = last close on/before Jan 1 |
| 12 | NDX YTD ROI 2018-12-13 | NDX | 2018-12-13 | 1.06 | 1.039 | 1.058 | MATH | MATCH | ytd | |
| 17 | Silver and BTC bull ranges | Silver, BTC | 2022 → 2025/26 | ~15–17 → ~120–126 | silver 17.6 → 115; BTC 15,781 → 124,659 | silver 17.78 (2022-09-01) → close 116.59 (01-28), high 121.26; BTC 15,758 (2022-11-09) → close 124,824.5 (2025-10-06), high 126,286 | CONVENTION | CONVENTION | gold/silver | Silver close peak is 3% under Ben's 120; intraday lands in range |
| 18 | Silver price | Silver | 2026-11-20 | TV 41.22 | 41.035 | 40.98 | MATCH | MATCH | gold/silver | −0.6% (was −0.5%) |
| 19 | Gold bottoms before BTC (2018, 2022) | Gold, BTC | – | yes in both | 2022 gold 11-03 | 2018: gold 08-16, BTC 12-15; 2022: gold 09-26, BTC 11-09 | DATA | MATCH | gold/silver | |
| 20 | On-chain composite | BTC | 2026-11-20 | 0.149 | 0.2595 | 0.1769 | MATH | MATCH | onchain-risk | +0.028, inside ±0.03 but near the edge |
| 21 | On-chain history point | BTC | 2026-06-22 | 0.186 | 0.2442 | 0.1902 | MATH | MATCH | onchain-risk | +0.004 |
| 22 | On-chain lows | BTC | – | below 0.1 | 0.025 / 0.022 / 0.071–0.092 | 2015 0.015, 2018 0.017, 2022 0.086 | MATCH | MATCH | onchain-risk | |
| 23 | 2018: lost 6k, low 3–4k | BTC | 2018 | weeks later | 11-13 → 12-15 (32 d) | last close ≥6k 2018-11-13 (6,267.9); low close 12-15 3,185.07 (31 d after 11-14) | MATCH | MATCH | btc-price | |
| 24 | Midterm hike day-50 tooltips | BTC | 2018-11-15 / 2022-11-10 / 2026-11-05 | 0.86 / 0.95 / 1.00 | 0.890 / 0.953 / 0.9985 | 0.857 / 0.948 / 0.996 | DATA | MATCH | event-study | All ≤0.004 |
| 25 | Day of 2022 low after hike | BTC | 2022 | day 49 | day 61 | day 49 (0.8515; day 61 0.8526) | DATA | MATCH | event-study | CM closes put 11-09 below 11-21 |
| 26 | Day of 2018 low | BTC | 2018 | ~day 80 | day 80, −50.3% | day 80 (0.4928, −50.7%) | MATCH | MATCH | event-study | |
| 27 | Today's day count | BTC | 2026-11-21 | day 66 | 66 | 66 | MATCH | MATCH | event-study | |
| 28 | ROI since hike header | BTC | live 11-21 | 0.736 | 11-20 0.774; low 0.723 | day 65 (11-20) 0.7735; 11-21 close 0.790, low 0.7235 | DATA | DATA | event-study | Ben's live ~56.0k sits between the day's low and close |
| 29 | Shape: flat ~1.5 months, then drops | BTC | – | day ~45 flat then down | 1.00 through day 48, 0.889 at 49, 0.712 at 80 | avg 0.985 at day 48, 0.857 at 49, 0.709 at 80 | MATCH | MATCH | event-study | |
| 30 | Shutdown study, current vs avg of 7 | BTC | 2026-11-20 | 7 prior shutdowns | same 7 | 7 prior (Oct 2013, Jan/Feb/Dec 2018, Oct 2025, Jan/Feb 2026 DHS) + Dec 2026 deadline in progress | MATCH | MATCH | event-study | Setup only |
| 31 | First-hike study | BTC | – | Mar 2022 vs Sep 2026 | same | Dec 2015, Mar 2022, Sep 2026 (day 76, −21.67%) | MATCH | MATCH | event-study | Setup only |
| 32 | Q3 rally high | BTC | 2026-09-21 | mid/high 80s | 86,620 | 86,505.30 close, 87,408.96 high | MATCH | MATCH | btc-price | |
| 33 | Feb and July lows | BTC | 2026 | Feb, July | 02-05 62,910 / 06-30 58,625 | 02-05 63,494.69 (02-06 low 60,057) / 06-30 58,525.08 (07-01 low 57,741.65) | MATCH | MATCH | btc-price | |
| 34 | Anthropic vs SpaceX IPO study | BTC | – | 2026-06-12 / 2026-11-19 | same | both present, tagged `mega`, in progress | MATCH | MATCH | event-study | Setup only |
| 35 | Aug 2015 new low | BTC | 2015-08 | new low | 08-25 210.96 | lowest close 08-24 211.96; low 08-25 200.01 | MATCH | MATCH | btc-price | |

## Remaining gaps
- #1 DATA, #28 DATA: Ben quotes a live price; daily closes cannot equal it. Not closable without intraday snapshots.
- #2 CONVENTION: close-based tables vs wick language; an intraday-low column would close it.
- #17 CONVENTION: silver peak by close is 116.6 vs 120; closable by showing the intraday high.

## Regressions
None. Largest error growth: #18 silver 0.1 pt (still inside ±1%).
