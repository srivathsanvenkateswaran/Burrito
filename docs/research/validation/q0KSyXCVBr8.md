# A Bitcoin Thanksgiving (q0KSyXCVBr8, 2026-11-26)

ITC chart "BTC: ROI Around Thanksgiving": Days Before 60 or 90, Days After 90, Normalize On Day 0 / −60 / −90, Start Year 2011, plus the midterm average of 2014, 2018 and 2022. The headers read "2026 through Nov 26, 2026"; for NDX, "through Nov 25".

Frames are under `research-local/video/frames/`. Burrito values come from `burrito-itc/data/metrics/{btc,ndx}/event-studies.json` (study `roi-around-thanksgiving`, pre 90 / post 90, midterm filter, BTC events from 2011), re-normalised with `summarizeStudy`/`renormalize` from `scripts/lib/eventStudy.ts`. Scripts: `validation/scripts/v4_events.mts`, `v4_probe.mts`, `v4_tg_repro.py` (alternative data series) and `v4_tg_itclike.py`.

Tolerance: ±0.5pp on path values, ±1 day on day-of-low.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Diff | Verdict | Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 01:33 (`q0K_150_s.png`) | 2026 path, normalised at day 0 | BTC | 2026-11-26 | header 0.00%; d−60 ≈ +40%, trough ≈ −3% at d−6 (chart) | d−60 +39.45%, d−6 −2.68% | <1pp | MATCH | |
| 2 | 02:35 (`q0K_230_tt.png`) | Tooltip d−57 (Sep 30 2026), norm 0 | BTC | 2026-09-30 | 2026 = 38.23%; midterm avg = 23.69% | 2026 = 38.04%; avg = 23.75% | −0.19 / +0.06pp | MATCH | 2026 gap is Binance vs CoinGecko |
| 3 | 03:06 (`q0K_200_s.png`) | Midterm-average low, norm 0 | BTC | — | "bottomed 48 days or so after"; tooltip Day 48 avg = −17.12% (the trough) | d48 = −13.54%; trough −19.17% at **d49** | 3.6pp at d48; 1 day | DATA | The pre-2017-08-17 BTC rows (blockchain.info) are dated one day late; see Data issue 1. Reproduction: shifting those rows back a day gives a trough of −18.21% at d48. Coin Metrics PriceUSD gives −17.29% at d48 (0.17pp from ITC) |
| 4 | 03:37 | Secondary average low "around 22 days after" | BTC | — | ≈ d22 (2018 drop), chart ≈ −13% | local min −13.63% at d22 | 0 days | MATCH | |
| 5 | (`q0K_w_300_s.png`) | Tooltip Day 60 avg, norm 0 | BTC | — | −1.70% | −3.97% (shifted early rows −2.35%, Coin Metrics −1.84%) | 2.3pp | DATA | Same 2014 date shift |
| 6 | 07:14 (`q0K_430_s.png`) | 2026 value, norm −60 ("max drawdown we have right now is about 28.4%") | BTC | 2026-11-26 | −28.40% | d−1 (11-25 close) −28.43%; d0 (11-26 close, after recording) −28.29% | 0.03pp | MATCH | Ben's "max drawdown" is the current value. Burrito's window low is −30.21% at d−6 (11-20); ITC's line also dips to about −31 there |
| 7 | 07:14 (`q0K_450_s.png`) | Tooltip Day 23, norm −60, 2018 ("bottom about −52.6%") | BTC | 2018-12-15 | −52.60% | −52.12% (trough −52.12% at d23) | 0.48pp | DATA (borderline) | Binance BTC/USDT vs a USD index: Coin Metrics gives −52.48%. Base 2018-09-23 is 6,708 vs CM 6,703; 12-15 is 3,211.72 vs CM 3,185 |
| 8 | (`q0K_450_s.png`) | Tooltip Day 23, norm −60, 2014 | BTC | 2014-12-20 | −12.05% | −20.43% | 8.4pp | DATA | The base day 2014-09-28 reads 400.39, which is the 09-27 price (CM 09-28 = 376). Shifting the early rows gives −11.65%; CM gives −12.23% |
| 9 | (`q0K_450_s.png`) | Tooltip Day 23, norm −60, 2022 | BTC | 2022-12-17 | −10.65% | −10.80% | 0.15pp | MATCH | |
| 10 | 07:14 | 2014–15 bottom, norm −60 | BTC | 2015-01 | "about −53%" | −57.05% at d49 | 4pp, 1 day | DATA | Shifted early rows: −54.16% at d48. CM: −53.19% at d48 |
| 11 | 05:39 (`q0K_380_s.png`) | 2026 value, norm −90 | BTC | 2026-11-26 | header −22.31% | d−1 −22.34%; d0 −22.19% | 0.03pp | MATCH | |
| 12 | (`q0K_380_s.png`) | Tooltip Day −9, norm −90, 2026 | BTC | 2026-11-17 | −16.63% | −16.57% | 0.06pp | MATCH | |
| 13 | (`q0K_380_s.png`) | Tooltip Day −9, norm −90, 2018 | BTC | 2018-11-13 | −6.34% | −3.35% | 3.0pp | DATA | Binance BTC/USDT premium while USDT traded below par in Oct–Nov 2018: Burrito 11-13 = 6,457.66 vs CM 6,268 (+3.0%). CM reproduces −6.42%. See Data issue 2 |
| 14 | 05:39 (`q0K_350_s.png`) | 2014 trough, norm −90 | BTC | 2015-01-14 | ≈ −66% at d48 (chart) | −66.05% at d49 | value 0; day +1 | DATA (day only) | date shift |
| 15 | 05:39 | "2026 has not drawn down as much as 2015" (norm −90) | BTC | — | qualitative | 2026 trough −24.27% vs 2014 −66.05% | — | MATCH | |
| 16 | 06:42 | "Almost hit the average max drawdown", norm −60 | BTC | — | qualitative | avg trough −34.46% at d49 (CM −32.85% at d48) vs 2026 −28.4% | — | MATCH (qualitative) | |
| 17 | 10:18 (`q0K_665_s.png`) | 2026 value, norm −60 | NDX | 2026-11-25 | header −14.90% | −14.90% (d−1, 11-25 close) | 0 | MATCH | exact |
| 18 | 10:18 (`q0K_665_s.png`) | Troughs, norm −60 | NDX | — | 2026 ≈ −18.2 at d−6; 2018 ≈ −21.7 at d32 (chart) | 2026 −18.23% at d−6; 2018 −21.67% at d32 | ≈0 | MATCH | |
| 19 | 10:50 | 2018 path: "rallied into early December, sold off into mid-December FOMC" | NDX | 2018 | qualitative | d10 (Dec 2) −7.73% local high; trough d32 (Dec 24); FOMC 2018-12-19 | — | MATCH | |
| 20 | 08:45 | 2026 February low, July low, Q4 low | BTC | 2026 | qualitative | Feb low 60,000 (02-06), summer low 57,800.19 (07-01), Q4 low so far 55,130 (week of 11-16) | — | MATCH | |
| 21 | 04:08 | Other people's floor models (70–80k) | BTC | — | 70–80k | — | — | NO-EQUIV | |
| 22 | 01:33 | Event set and window | BTC | — | Start Year 2011; days before 60/90; normalise 0/−60/−90 | `MIN_EVENT_DATE.btc = 2011-01-01`; pre 90; normDays [0, −30, −60, −90] | — | MATCH | Same event set (2014/2018/2022 + 2026) |

## Math issues
None. The event-study engine (`eventWindowRoi`, `renormalize`, `averagePath`, `eventStats`) reproduces every ITC number to ≤0.2pp when it is fed the same prices (Coin Metrics as a stand-in for ITC's CoinGecko history). All remaining gaps come from the input series.

The comment on `MIN_EVENT_DATE` in `scripts/compute-events.ts` ("drags the midterm-Thanksgiving average low from day 49 to day 22") treats day 49 as the correct low. ITC says day 48, and Burrito gets 48 once the date shift in Data issue 1 is fixed.

## Data issues
1. **BTC rows before 2017-08-17 (blockchain.info) are dated one day late.** Burrito's row d holds the price that Coin Metrics, ITC and Burrito's own Binance segment label d−1.
   - Test (median |log error| of Burrito close[d] against Coin Metrics PriceUSD):

     | Period | vs CM[d−1] | vs CM[d] | vs CM[d+1] |
     |---|---|---|---|
     | 2013–2014 | 0.31% | 2.27% | 3.49% |
     | 2015 → 2017-08 | 0.25% | 1.34% | 1.97% |
     | Binance era, 2017-08 → 2019 | 1.99% | 0.33% | — |
   - Effects in this video: the Thanksgiving midterm-average low lands on d49 instead of d48 (rows 3, 10, 14). The 2014 values move by up to 8.4pp (row 8) because the base day 2014-09-28 picks up the 09-27 price.
   - Fix: in `scripts/lib/marketData.ts` `fetchBlockchainInfoDaily`, label each point with `toUtcDate(v.x*1000 − 86_400_000)`. Alternatively, source pre-Binance BTC history from Coin Metrics PriceUSD (already in `data/raw/onchain/btc.json`), which reproduces ITC within 0.2pp (rows 3, 5, 8, 10). This also affects every BTC chart before 2017-08 (halving ROI, cycle lows, YTD 2011–2017, risk).
2. **Binance BTC/USDT is not BTC/USD in late 2018 (and Dec 2017).** Monthly median premium against Coin Metrics: Oct 2018 +1.56%, Nov 2018 +1.87% (max +6.25%), Dec 2017 −1.69% (max −10.8%). Effects: rows 7 and 13. Fix: use a USD reference (Coin Metrics PriceUSD, or Coinbase/Bitstamp BTC-USD) for 2017-08 → 2019, or at least for the Tether-discount months.
3. **2026 values vs ITC:** within 0.2pp. The remaining gap is Binance vs CoinGecko plus ITC's live snapshot for "Nov 26".
