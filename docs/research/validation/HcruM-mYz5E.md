# Bitcoin: Dubious Speculation (HcruM-mYz5E, 2026-11-16)

Burrito tree: `burrito-itc` (data as of 2026-12-02). Scripts: `scratchpad/validation/scripts/w5_*.py`.
`F/` = `research-local/video/frames/`.
Recorded 2026-11-16 ~00:59–01:01 UTC+1, i.e. right after the Sunday 11-15 weekly close; BTC live ~65,300. "This week" means the Mon 11-09 → Sun 11-15 week.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis / evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 01:01 | Price | BTC | 11-15/16 | ~65,000 (TV 65,317) | 11-15 close 65,351 | +0.05% | MATCH (±1%) | `F/Hcru_measures.jpg` (panel 1) |
| 2 | 01:33 | Weekly drop "over 12% this week" | BTC | week of 11-09 | >12% | open 74,851 → close 65,351 = −12.69% | – | MATCH (±0.5pp) | Mon–Sun UTC weeks (`candles.ts`) |
| 3 | 02:34 | "From the weekly open almost 17%" | BTC | week of 11-09 | ~−17% | open 74,851 → low 62,006 = −17.2% | 0.2pp | MATCH (±0.5pp) | |
| 4 | 02:34 | "Another 17% puts you near realized price, ~$54k" | BTC | 11-15 | ~$54k | 65,000 × 0.83 = 53,950; RP 53,680 (11-15) | −0.5% | MATCH (±1%) | |
| 5 | 01:01 | Day low / 52-week low (TV) | BTC | 11-15 | 62,026.75 / 57,736.97 | 62,006 / 57,800.19 | −0.03% / +0.11% | DATA | Exchange. `F/HcruM-mYz5E_660.png` |
| 6 | 08:41–10:14 | Day-of-month pivots: highs on the 21st (Jul, Sep, Oct) with a slightly lower high at the start of the next month; lows mid-month (Aug, Sep, Oct, Nov) | BTC | Jul–Nov 2026 | 21st highs, mid-month lows | ±7-day swing highs 07-21, 09-21 (87,396), 10-02 (87,220, slightly lower), 10-21; swing lows 08-14, 09-15, 10-15, 11-15 | ±1 d | MATCH (±1 d) | Burrito has no pivot marker chart; computed ad hoc |
| 7 | 10:46 | 2015 fake-out: single-week drop "about 40%" (TV week of Mon 17 Aug 2015: L 162.00, C 228.53, −12.07%) | BTC | 2015-08-17 week | ~−40% (wick) | H 256.7 / L 222.1 / C 231.0: high→low −13.5%, open→close −9.8% | −26pp | DATA | Bitstamp flash-crash wick to 162 is absent from Burrito's close-only blockchain.info history (D2). `F/HcruM-mYz5E_660.png` |
| 8 | 11:17 | 2020: single-week drop "about 50%" (TV measure −52.32%) | BTC | week of 2020-03-09 | −52.32% | high 8,179.3 → low 3,782.1 = −53.8% | −1.5pp | MATCH (±2pp) | Binance vs TV index. `F/Hcru_measures.jpg` (panel 2) |
| 9 | 11:17 | 2022 two-week drop "about 34%", "36.5% from the wick high" (TV −36.47%, 39,958.72 → 25,385.38) | BTC | weeks of 2022-05-02 + 05-09 | −34% / −36.47% | prior close 38,468 → low 26,700 = −30.6%; high 40,023.8 → low 26,700 = −33.3% | −3.2pp | DATA | TV BTCUSD 2022-05-12 low 25,385 vs Binance 26,700 (−5%). `F/HcruM-mYz5E_695.png` |
| 10 | 11:17 | 2022 second two-week drop "about 45%" (TV −44.89%) | BTC | weeks of 2022-06-06 + 06-13 | −44.89% | high 31,765.6 → low 17,622 = −44.5% | +0.4pp | MATCH (±1pp) | `F/Hcru_measures.jpg` (panel 3) |
| 11 | 11:47 | "From the local high there, about 18%" | BTC | week of 11-09 | ~−18% | 75,599 → 62,006 = −18.0% | 0 | MATCH (±0.5pp) | |
| 12 | 11:47 | "From the week before, 23%" (TV measure −21.07%, ~78,288 → ~61,790) | BTC | weeks of 11-02 + 11-09 | −23% (spoken) / −21.07% (drawn) | 11-02 open 78,354 → 62,006 = −20.9%; 11-02 high 81,196 → 62,006 = −23.6% | ±0.6pp | MATCH (±1pp) | Spoken 23% matches high→low; drawn −21.07% matches open→low. `F/Hcru_measures.jpg` (panels 4–6) |
| 13 | 12:51–13:52 | Dec 2018 analogue: final low mid-December near the FOMC | BTC | 2018 | mid-Dec | lowest close 3,211.72 and low 3,156.26 on 2018-12-15 (FOMC 12-19) | – | MATCH | |
| 14 | 13:52 | Next FOMC Dec 9; funding deadline Dec 11 / possible shutdown Dec 12 | Events | Dec 2026 | 12-09; 12-11/12 | FOMC 2026-12-09 (`eventDates.ts`); shutdown "Dec 2026 (deadline)" 2026-12-12, funded through 12-11 | 0 d | MATCH | |
| 15 | 15:15 | BTC ROI into the Anthropic IPO (assumed 11-19, norm. day −30): d−7 / d−6 / d−5 / last point d−4 | BTC | through 11-15 | ~−13.9% / ~−17.7% / ~−22.7% / ~−21.4% | −13.94% / −17.72% / −22.74% / −21.29% | ≤0.1pp | MATCH (±1pp) | `F/Hcru_supply_ipo.png` |
| 16 | 15:15 | SpaceX IPO path (same chart) | BTC | SpaceX 2026-06-12 | as in QcJlPjcOZjw row 16 | identical | – | MATCH | |
| 17 | 05:06–06:08 | First-hike and September-midterm-hike overlays (qualitative: "tracking the average") | BTC | day 61 | qualitative | Sep 2026 day 61 = 0.851; Sep-midterm average day 61 = 0.726; first-hike average day 61 = 0.800 (0.802 D1-corrected) | – | MATCH | Numbers checked in hj5ySVDYASI/7XTLBzDzOHA |
| 18 | 15:05 | % of supply in profit / in loss | BTC | 11-15 | 48.82% / 51.16% | – | – | NO-EQUIV | Needs UTXO cost-basis distribution. `F/Hcru_905_c.png` |

## Math issues
None found in this video. Every weekly-candle figure Ben derives from TradingView's index reproduces from Burrito's Mon–Sun UTC weeks within 1–2pp, except where TradingView's exchange wicks differ (rows 7, 9).

## Data issues
- **D2 Close-only / single-exchange history**:
  - Row 7: 2015, Bitstamp flash crash.
  - Row 9: May 2022, TV index low 25,385 vs Binance 26,700.

  Burrito understates wick-based drop sizes. Ben sizes capitulations by high→low wicks, so a Burrito "weekly drop" view should offer both high→low and open→close. The data needs a multi-exchange or index OHLC source before 2017 and for the Luna week.
- **D4 Exchange differences** (row 5): ≤0.1%.
