# Stock Market: The Breakdown Continues (G71pimAYMm4, 2026-11-17)

Burrito tree: `burrito-itc` (data as of 2026-12-02). Scripts: `scratchpad/validation/scripts/w5_*.py`.
`F/` = `research-local/video/frames/`.
Recorded 2026-11-17 ~18:55–19:00 UTC+1 (US session open). TV values are intraday; Burrito's 11-17 row is the final close.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:00 | "S&P down about another 1% today" (TV −76.04, −1.03%) | SPX | 11-17 | −1.03% | 7,416.59 → 7,340.53 = −1.03% | 0 | MATCH | TV price 7,340.55; day low 7,288.34 = Burrito low. `F/G71pimAYMm4_130.png` |
| 2 | 01:32 | "Already dropped about 7%" from the high | SPX | 11-17 | ~7% (TV: 7,340.55 vs 7,850.75 = −6.5%) | close vs ATH close −6.12% (`price-drawdown-ath`); low vs ATH high −7.09% | −0.9pp | CONVENTION | Burrito's drawdown uses closes; Ben quotes intraday high→now/low |
| 3 | 02:05 | SPX all-time high (TV measure anchor) | SPX | 2026-10-06 | 7,850.75 | max high 7,844.52; max close 7,818.93 | −0.08% | DATA | Feed difference. `F/G71pimAYMm4_130.png` |
| 4 | 01:32 | −10% level "about 7,000" | SPX | 11-17 | ~7,000 | 7,037 (from ATH close) / 7,060 (from ATH high) | +0.5–0.9% | MATCH (±1%) | |
| 5 | 01:32 | −20% level "close to around 6,200" (TV measure to 6,120.91 = −22.03%) | SPX | 11-17 | ~6,200 | 6,255 / 6,276 | +0.9–1.2% | MATCH (±1.5%) | `F/G71pimAYMm4_130.png` |
| 6 | 02:05 | Nasdaq "over 15% off" its high (TV NDQ measure −15.18%) | NDX | 11-17 | −15.18% | close vs ATH close −13.52%; low 26,580.86 vs ATH high 31,361.37 = −15.24% | −1.7pp (close) / +0.06pp (intraday) | CONVENTION | Same close-vs-intraday split as row 2. `F/G71pimAYMm4_150.png` |
| 7 | 02:05 | "New local low today, Nov 17" | NDX | 11-17 | new low | day low 26,580.86 (= TV) < 11-05 low 26,606.43; on closes 27,001.78 > 26,629.81 (no new low) | – | CONVENTION | Intraday low is new; closing low is not |
| 8 | 03:28 | NDX YTD ROI latest | NDX | 11-17 live | 1.062 | 1.071 (11-17 close, base = 2026-01-02 close 25,206); prior-year-close base gives 1.069 | +0.009 | MATH + DATA | Base convention (M4) plus live intraday price. `F/G71p_ytd_strip.png` |
| 9 | 07:08 | NDX 2018 YTD at the low (tooltip Dec 24) | NDX | 2018-12-24 | 0.922 | 0.906 | −0.016 | MATH | Burrito base = 2018-01-02 close 6,511.34. ITC base = 2017-12-29 close 6,396.42: 5,899.35 / 6,396.42 = **0.922**. See M4. `F/G71p_ytd_strip.png` |
| 10 | 07:08 | Tooltip Oct 6: 2018 / 2026 | NDX | Oct 6 | 1.16 / 1.24 | 1.136 (2018-10-05) / 1.239 | −0.024 / −0.001 | MATH (2018) / MATCH (2026) | Re-based on the prior-year close: 1.156 / 1.237. `F/G71p_ytd_strip.png` |
| 11 | 07:08 | Tooltip Oct 24: 2018 / 2026 | NDX | Oct 24 | 1.06 / 1.15 | 1.043 / 1.149 (10-23) | −0.017 / −0.001 | MATH (2018) / MATCH (2026) | Re-based: 1.062 / 1.147 |
| 12 | 07:10 | 2018 bottomed "right around December 25", 4–5 weeks after Nov 17 | NDX | 2018 | ~Dec 25 | lowest close 2018-12-24 (5,899.35), 37 days after 11-17 | ±1 d | MATCH (±1 d) | |
| 13 | 02:37–03:37 | Midterm-year correction at both the start and the end of the year (2014, 2018, 2022, 2026) | NDX | – | qualitative | 2026 Q1 low 2026-03-30; Q4 low in progress | – | MATCH | |
| 14 | 05:39 | March 1997 hike after the 1995–96 cuts | Fed funds target | 1997-03-25 | Mar 1997 | DFEDTAR 5.25 → 5.50 on 1997-03-25 | 0 | MATCH | `F/G71pimAYMm4_350.png` |
| 15 | 06:10 | "Then raised rates like seven more times" before the top | Fed funds target | 1999–2000 | ~7 | 6 hikes (1999-06-30 → 2000-05-16, 4.75 → 6.50) | −1 | MATCH (±1; spoken approximation) | |
| 16 | 04:08 | 10-year yield rising (overlay with the Nasdaq) | DGS10 | 11-10→11-17 | rising, no number | 4.98 → 5.15 (11-13) → 5.10 | – | MATCH (direction) | Burrito `ten-year-yield` |
| 17 | 08:11 | Coinbase: Feb low, summer low, now breaking below both | COIN | 11-17 | lower low | closes: Feb 141.09, Jun 142.52, 11-17 115.02 (low 114.11 = new 52-week low) | – | MATCH | |
| 18 | 08:42 | MSTR: Feb low, lower low "in July", not yet a lower low now | MSTR | 11-17 | 52w low 81.81; price 97.83 / 97.73 | 52w low 81.81 (2026-06-26); 11-17 close 96.50 (low 96.35) | 0 / −1.4% | MATCH (low) / DATA (live price) | Burrito dates the lower low **June 26**, not July. `F/G71p_hdrs.png` |
| 19 | 08:32 | BTC (TV) price / day low / 52-week low | BTC | 11-17 | 63,722.85 / 63,297.35 / 57,736.97 | close 64,947 / low 63,336 / 57,800.19 | – / +0.06% / +0.11% | DATA | Live vs close; exchange. `F/G71p_hdrs.png` |
| 20 | 09:13 | Gold and silver at new local lows this week | XAU, XAG | 11-16 | new lows | silver 11-16 low 46.465 (< summer low 55.9); gold 11-16 low 3,835.2 (< summer 3,992) | – | MATCH | |
| 21 | 09:33 | Silver weekly low / live (TV) | XAG | 11-17 | L 46.551; 47.458 | 11-16 low 46.465; 11-17 close 47.288 | −0.2% / −0.4% | DATA | Futures vs CFD spot. `F/G71p_hdrs.png` |
| 22 | 09:44 | Stocks bottomed after metals in 2018 and 2022 | SPX vs gold/silver | 2018, 2022 | stocks last | 2018: gold 08-16, silver 11-13, SPX 12-24 ✓. 2022: silver 09-01, SPX 10-12, gold (close) **11-03** after SPX | – | MATCH (2018, silver 2022) / DATA (gold 2022) | Burrito gold is futures: 2022-11-03 low 1,618.3 vs 09-28 1,622.2 (0.2% apart). If spot gold's low fell in late September (not verified here; Burrito has no spot series), it came before SPX |
| 23 | 06:40–07:10 | NDX 2026 YTD path vs 2018 | NDX | 2026 | "looks really similar" | 2026-10-06 peak 1.239; 2018-10-05 1.136 | – | MATCH (qualitative) | |

## Math issues

### M4. YTD ROI base for exchange-traded assets: first close of the year instead of the last close before Jan 1 (rows 8–11)
- **Ours** (`scripts/lib/computeAsset.ts` ~L305–316): `yearBase = r.close` of the first row of each calendar year. For equities that is the first trading day (e.g. 2018-01-02). The first session's own move is dropped, and its point shows 0%.
- **ITC**: "price at January 1st". Jan 1 is a market holiday, so the effective base is the last close of the prior year.
- **Reproduction** (NDX, base 2017-12-29 close 6,396.42):

  | Date | ITC | Burrito today | Re-based |
  |---|---|---|---|
  | 2018-12-24 | 0.922 | 0.906 | 0.922 |
  | 2018-10-05/06 | 1.16 | 1.136 | 1.156 |
  | 2018-10-24 | 1.06 | 1.043 | 1.062 |

- **BTC**: this rule gives the same base Burrito already uses (the 2026-01-01 close, 88,839), so the 7XTLBzDzOHA BTC YTD value 0.768 still matches. A Dec-31-close base would give 0.779 and would not match. The rule is therefore "last close on or before YYYY-01-01", not "prior-year close" for every asset.
- **Fix**: when the year changes, set `yearBase` to the last close dated ≤ `${y}-01-01`, i.e. the previous row's close when no Jan 1 row exists. Note that `scripts/lib/metals.ts` `ytdChange` already uses the prior-year value, so the codebase is internally inconsistent today.

## Data issues
- **Close vs intraday drawdown** (rows 2, 6, 7) is a CONVENTION: Ben reads drawdowns off TradingView measures from the intraday high. Burrito's `price-drawdown-ath` is close-based. Offering both (high→low) would reproduce his 7% / 15% figures.
- **Gold futures vs spot** (row 22): the 2022 gold low date flips (Nov 3 futures vs Sep 28 spot), which changes the lead/lag reading for 2022.
- **Live vs close** (rows 8, 18, 19).
