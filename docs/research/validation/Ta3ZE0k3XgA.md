# Bitcoin: Dubious Speculation (Ta3ZE0k3XgA, 2026-11-27)

Burrito source: `burrito-itc` (`data/raw/btc/daily.json` through 2026-12-01, `data/metrics/btc/*`, `data/raw/onchain/btc.json`); indices from `burrito-metals`.
Evidence frames live in `research-local/video/frames/` (`Ta3ZE0k3XgA_<sec>.png`; `_ev`, `_c`, `_hdrs` are crops).
Scripts: `scratchpad/validation/scripts/` (`v3_btc.py`, `v3_ev.py`, `evalt.py`, `bearwk.py`, `ytdavg.py`, `wk.py`).
"Close" = Burrito daily close (Binance BTCUSDT from 2017-08-17, blockchain.info daily average before). "Intraday" = daily high/low.

| # | Video time | Metric | Asset | As-of | Ben's value | Burrito value | Abs/rel diff | Verdict | Diagnosis | Frame |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 00:59 | Spot price | BTC | 2026-11-27 | "around $59,000"; TV live 59,474 | close 59,923.10 | +0.8% vs TV live | MATCH (±1.5%) | Live intraday vs daily close | `_945.png` |
| 2 | 02:45 | YTD ROI 2026, latest | BTC | 2026-11-27 | 0.668 | 0.675 at 11-27 close; 0.668 at the live 59,344 | 0.000 at the same price | MATCH (±0.01) | Base is Jan 1 2026 close (88,839) in both | `_165_c.png` |
| 3 | 02:20 | YTD ROI on Feb 14, years 2017–2026 | BTC | Feb 14 each year | 2017 1.02, 2018 0.702, 2019 0.946, 2020 1.43, 2021 1.66, 2022 0.892, 2023 1.34, 2024 1.17, 2025 1.03, 2026 0.787 | 1.038, 0.706, 0.946, 1.437, 1.656, 0.891, 1.336, 1.172, 1.031, 0.786 | ≤1.8% (2017), others ≤0.6% | MATCH (±2%) | Same Jan 1 close base | `_140.png` |
| 4 | 02:20 | YTD ROI on Feb 14, years 2011–2016 | BTC | Feb 14 each year | 2011 3.57, 2012 0.847, 2013 2.05, 2014 0.886, 2015 0.817, 2016 0.936 | 3.60, 1.129, 1.789, 0.833, 0.738, 0.905 | 2012 +33%, 2013 −13%, 2015 −10%, 2014 −6%, 2016 −3% | DATA | Pre-2017 Burrito BTC is blockchain.info `market-price` (daily average, OHLC collapsed). Feb 2012 shows 5.69 on 02-14 while the exchange price was ~4.4; a fixed date-lag doesn't fit (tested lags −6…+7 days, none fixes all years) | `_140.png` |
| 5 | 02:45–03:02 | YTD ROI midterm average (2014, 2018, 2022) ±1σ at Nov 27 | BTC | 11-27 | avg ≈0.37, band ≈0.29–0.44 (read off log chart) | mean 0.378, pop-σ band 0.289–0.468 (`ytdAverage`) | ≈0.01 / ≈0.03 upper | MATCH (±0.03, chart read) | ITC uses arithmetic mean (confirmed exactly on ETH, see MNuNpDbFXjI #22) | `_180_c.png` |
| 6 | 03:02 | Path after Thanksgiving: 2 of the last 3 cycles kept falling | BTC | 2014/2018/2022 | 2014 down, 2018 down, 2022 up (FTX) | `roi-around-thanksgiving` d+90: 2014 −34.6%, 2018 −9.2% (min −26.5% d23), 2022 +45.7% | – | MATCH | | transcript |
| 7 | 03:02 | 2021–22 bear drawdown | BTC | 2022-11-21 | 77% | close 76.6% (67,525.83→15,781.29); intraday 77.6% (69,000→15,476) | ≤0.6 pt | MATCH (±1 pt) | | `_200.png` |
| 8 | 03:36 | 2011 bear drawdown | BTC | 2011-11 | 94% | 93.2% (close = intraday; 33.8→2.3) | −0.8 pt | DATA | blockchain.info daily averages: no wicks before 2017 | `_200.png` |
| 9 | 03:36 | 2013–15 bear drawdown | BTC | 2015-01 | 87% | 84.9% (1,136.9 on 2013-12-05 → 172 on 2015-01-15; high = close) | −2.1 pt | DATA | Same source: exchange intraday peak ~1,163 (2013-11-30) and low ~152 (2015-01-14) are averaged away | `_200.png` |
| 10 | 03:36 | 2017–18 bear drawdown | BTC | 2018-12-15 | 84% | close 83.2%; intraday 84.1% (19,798.68→3,156.26) | close −0.8, intraday +0.1 | CONVENTION | Burrito's drawdown chart (`ta.json`) uses closes; Ben's TradingView measure is high→low. Matches on intraday | `_200.png` |
| 11 | 03:36 | Current drawdown from ATH | BTC | 2026-11-21 low | 56% | close-based: −51.9% on 11-27, cycle trough −53.0% (2026-06-30); intraday 56.3% (126,199.63→55,130 on 11-21) | close −3 to −4 pt; intraday +0.3 | CONVENTION | Intraday low of 11-21 (55,130) never closed below 58,624; the close-based curve's lowest point is still June | `_230.png` |
| 12 | 03:36, 05:37 | Jun 2019 high → Mar 2020 low | BTC | 2020-03-12/13 | 71% | close 63.3% (13,093.8→4,800); intraday 72.9% (13,970→3,782.13) | close −7.7; intraday +1.9 | CONVENTION | High→low again; residual 1.9 pt is the Binance 2020-03-13 wick (3,782) being deeper than most exchanges | `_230.png` |
| 13 | 04:06 | Step differences between cycle drawdowns | BTC | – | 7, 3, 7, then 21 | intraday 8.3, 0.8, 6.5, 21.3; close 8.3, 1.7, 6.6, 23.6 | – | DATA | Inherits #8–#11 | transcript |
| 14 | 04:36 | "Low is in at around 55,000" | BTC | 2026-11-21 | ~55,000 | intraday low 55,130 (11-21); TV sidebar 55,122.45 | +0.01% | MATCH (±1%) | | `_945.png` |
| 15 | 05:06 | Expected drawdown 67–74% | BTC | – | 67–74% (forecast) | – | – | NO-EQUIV | Opinion range | – |
| 16 | 06:07 | ROI after first hike: average of Dec 2015 + Mar 2022, max drop | BTC | day 94 | ITC tooltip "94 • Average ROI 0.68"; verbal "about 32%" | avg min at day 94 = 0.670 (−33.0%) | −0.010 (−1.5%) | MATCH (±0.02) | Same minimum day. Residual sits in the Dec 2015 window (blockchain.info averages): base variants tested: close/close 0.670, open/open 0.700 at d94, prev-close 0.732 (none gives 0.680 exactly) | `_425_ev.png` |
| 17 | 06:38 | ROI since the Sep 16 2026 hike | BTC | 2026-11-27 | header 0.779; verbal "down about 22%" | d72 0.786 at close; 0.780 at TV live 59,474 ÷ 76,206.01; path max 1.137 (d5), min 0.774 (d65) | ≤0.007 | MATCH (±0.01) | ITC chart's d5 peak ≈1.135 and d65 trough ≈0.772 line up | `_365_ev.png` |
| 18 | 07:09 | Sept-midterm-hike average (Sep 2018, Sep 2022): bottom day | BTC | – | "bottomed around day 80 or 81" | avg min day 80 (0.712), d81 0.712 | 0 days | MATCH (±1 d) | | `_445_ev.png` |
| 19 | 07:09 | Days since the Sep 2026 hike | BTC | 2026-11-27 | day 72 | 72 (2026-09-16 → 11-27) | 0 | MATCH | | `_445_ev.png` |
| 20 | 07:09 | Sept-midterm average at day 73 | BTC | – | ITC tooltip 0.72 | 0.721 | +0.001 | MATCH (±0.01) | | `_445_ev.png` |
| 21 | 07:09 | ROI since Sep 2026 hike (Sept-midterm chart header) | BTC | 2026-11-27 live | 0.775 | 0.786 at close (59,923); 0.775 ⇒ 59,060 live | – | MATCH | Live price at that moment | `_445_ev.png` |
| 22 | 06:38 | Date of the 2026 hike | Fed | – | "sometime in like late September" (unsure); ITC description lists Sep 16 2026 | 2026-09-16 | 0 | MATCH | | `_365.png` |
| 23 | 07:40 | Dec 9 hike likely; Dec 2018 SEP projecting two 2019 hikes | Fed | – | qualitative | `fed-target-upper` 4.00 (realised only); `fed-dots` is long-run median | – | NO-EQUIV | No futures-implied path | – |
| 24 | 08:11 | Nasdaq sell-off | NDX / IXIC | 2026-11-20 trough | "sold off 20%" | NDX close −19.84% (31,224.47→25,028.98), intraday −20.57%; IXIC close −18.05%, intraday −18.79% | NDX ≤0.6 pt | MATCH (±1 pt, NDX) | IXIC is 2 pt shallower, so "Nasdaq" here means NDX/QQQ | transcript |
| 25 | 09:12 | RSI/MACD bullish divergence, inverse H&S | BTC | – | dismissed, no numbers | – | – | NO-EQUIV | | – |
| 26 | 10:13 | Gold: lower lows, bounce 1–2 weeks then gave it up; TV weekly candle Feb 9 '26 | Gold | 2026-11 / 2026-02-09 | TV C 5,042.200 +74.930 (+1.51%) | weekly C 5,046.3 +1.34%; Oct 26 wk low 3,879.3, Nov 2 wk +4.5%, Nov 9 and Nov 16 lower | close +0.1% | MATCH | GC=F futures vs TVC spot | `_641.png`, `_hdrs.png` |
| 27 | 10:43, 15:51 | Silver: top ~120; ~55 mid-Oct; lower low "low 50s to high 40s"; one-week bounce then two big red weeks | Silver | 2026 | ~120, ~55, high 40s | top: intraday 121.3 (01-29), close 115.08; Oct 14 close 55.55; Oct 26 wk low 48.885; Nov 2 wk up (C 51.80); Nov 9 (C 49.03) and Nov 16 (C 41.04) down | – | MATCH | | `_650.png` |
| 28 | 10:43 | Silver current weekly candle | Silver | wk of 2026-11-23 | H44.5865 L38.2040 C43.5450 +5.64% | H44.30 L40.052 C43.167 +5.20% | low +4.8%, close −0.9% | DATA | Burrito SI=F futures vs TradingView spot; the spot wick to 38.20 isn't in the futures series | `_hdrs.png` |
| 29 | 11:43 | Bear length Nov 2013 → Jan 2015 | BTC | 2015-01-15 | ~59 weeks | 58 weekly bars (2013-12-05 peak → 2015-01-15 low) | −1 wk | MATCH (±1 wk) | Peak date: exchange high 2013-11-30 vs blockchain.info average peak 2013-12-05 | transcript |
| 30 | 12:14 | Bear length 2018 | BTC | 2018-12-15 | ~52 weeks ("about a year") | 52 | 0 | MATCH | | transcript |
| 31 | 12:14 | Bear length 2022 | BTC | 2022-11-21 | ~54 weeks | 54 (2021-11-08/10 → 2022-11-21) | 0 | MATCH | | transcript |
| 32 | 11:43 | Current bear length | BTC | 2026-11-27 | ~59 weeks | 59 weekly bars / 59.6 weeks (2025-10-06 → 11-27) | 0 | MATCH | | transcript |
| 33 | 13:46 | ISM manufacturing vs BTC | ISM | – | ISM up in 2014 and 2026, down in 2015 | – | – | NO-EQUIV | No ISM series | – |
| 34 | 16:22 | Realized price | BTC | 2026-11-25 | ITC tooltip: BTC 60.36K, Realized 53.09K | realised 53,047.8 (CapMrktCurUSD ÷ CapMVRVCur ÷ SplyCur); CM price 60,268; close 60,458 | −0.08% | MATCH (±1%) | | `_1000_c.png` |
| 35 | 16:22 | Balanced price / terminal price | BTC | 2026-11-27 | Balanced 37.1K, Terminal 335.68K | – | – | NO-EQUIV | Needs coin-days-destroyed | `_995.png` |
| 36 | 15:38–17:23 | TV weekly candles (cross-check) | BTC | wks Mar 15 '21, Mar 23 '26, Jun 29 '26, Jul 20 '26 | Mar 15 '21 H60,583.20 L53,236.99 C57,378.63 −2.74%; Mar 23 '26 H71,981.87 L64,955.93 C65,957.72 −2.79%; Jun 29 '26 H63,938.90 L57,736.97 C63,591.62 +6.90%; Jul 20 '26 H66,890.94 L63,694.58 C65,338.49 +1.02% | H60,633.43 L53,271.34 C57,351.56 −2.74%; H72,026.09 L65,000 C66,010.93 −2.72%; H63,999 L57,800.19 C63,650 +6.84%; H66,956.15 L63,100 C65,399.99 +1.05% | closes ≤0.1%, wicks ≤0.9% | MATCH (±1%) | Binance vs TradingView BTCUSD index | `_1040.png`, `_1010.png`, `_hdrs.png`, `_945.png` |
| 37 | 11:43 | TV weekly candle Aug 31 2015 | BTC | wk 2015-08-31 | H248.48 L225.31 C240.97 +4.77% | H235.74 L227.24 C235.74 +2.66% | close −2.2% | DATA | Pre-2017 blockchain.info daily averages | `_hdrs.png` |

## Math issues

No formula difference in this video. Event-study ROI (`eventStudy.ts`, close ÷ hike-day close), YTD ROI (Jan 1 close base, arithmetic mean, population σ) and bear-market week counts all reproduce ITC's numbers. #16's 0.670 vs 0.68 has the same minimum day (94), and the residual is in the pre-2017 Dec 2015 window (see Data issues).

## Data issues

- **Drawdowns are close-based (CONVENTION, #10–#12).** Ben's TradingView measurements run intraday high → intraday low. Burrito `ta.json` `drawdown` = close ÷ running max close. On intraday data Burrito reproduces 84 (84.1), 77 (77.6), 56 (56.3) and 71 (72.9). Proposed: add a wick-based drawdown series (running max of `high`, current `low`), or show both in `price-drawdown-ath`. The close-based curve currently puts this cycle's trough in June 2026 (−53.0%) rather than on Nov 21 (−56.3% intraday).
- **Pre-2017 BTC is blockchain.info `market-price` (#4, #8, #9, #37, residual in #16).** These are daily averages with high = low = close. They shave 1–2 pt off the 2011 and 2013 cycle drawdowns, put the 2015-08-31 weekly close 2.2% below Bitstamp, and give YTD-on-Feb-14 values that differ by up to 33% (2012). Proposed: backfill 2011-09 → 2017-08 with Bitstamp OHLC (Bitstamp API `ohlc/btcusd`, or the CryptoDataDownload CSV) and keep blockchain.info only for 2010-08 → 2011-09.
- **Silver futures vs spot (#28).** SI=F missed the spot wick to 38.20 this week (futures low 40.05).
