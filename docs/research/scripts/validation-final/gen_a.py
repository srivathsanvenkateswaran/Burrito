import collections
OUT='docs/research/validation/final/'
def render(vid,title,total,noequiv,unchanged,unchanged_note,rows,gaps,regs,intro=''):
    n=len(rows)
    assert total==noequiv+unchanged+n,(vid,total,noequiv,unchanged,n)
    mb=sum(1 for r in rows if r[7]=='MATCH'); ma=sum(1 for r in rows if r[8]=='MATCH')
    cnt=collections.Counter(r[8] for r in rows)
    s=f'# {title}\n\n'
    s+=f'Counts: total {total}; NO-EQUIV {noequiv}; unchanged MATCH (not recomputed) {unchanged}; re-scored {n}. Among re-scored: MATCH before {mb}, after {ma}. Verdict after: '+', '.join(f'{k} {v}' for k,v in sorted(cnt.items(),key=lambda x:-x[1]))+'.\n\n'
    if unchanged_note: s+=unchanged_note+'\n\n'
    if intro: s+=intro+'\n\n'
    s+='| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |\n|---|---|---|---|---|---|---|---|---|---|---|\n'
    for r in rows: s+='| '+' | '.join(str(x) for x in r)+' |\n'
    s+='\n## Remaining gaps\n'+''.join(f'- {g}\n' for g in gaps)
    s+='\n## Regressions\n'+''.join(f'- {g}\n' for g in regs)
    open(OUT+vid+'.md','w').write(s)
    return f'{vid}: total {total}; NO-EQUIV {noequiv}; unchanged MATCH {unchanged}; re-scored {n}; MATCH before {mb} -> after {ma}; '+', '.join(f'{k} {v}' for k,v in sorted(cnt.items(),key=lambda x:-x[1]))

res=[]
# ---------------- 1hKTd6hW33g
rows=[
(6,'Weekly candle H/L/C, chg','DXY','week of 2026-09-28','H 102.207 L 100.980 C 101.923 +0.889 (+0.88%)','H 102.21 L 100.98 C 101.93 +0.96 (+0.95%)','H 102.21 L 100.98 C 101.93 +0.96 (+0.95%); prior Fri close 100.97 vs TV 101.034','DATA','DATA','other','Unchanged: DXY raw not touched by the fixes; 2026-09-25 close differs 0.06% (vendor settle). Free data cannot fix a one-day vendor settle'),
(8,'Presidential-term path, Trump 1 day 667','DXY','2018-11-18','95.8 (-4.2%)','95.76 (-4.24%)','95.76 (-4.24%, day 665 carried)','MATCH','MATCH','event-study','`presidential-term-roi` in data/metrics/dxy/event-studies.json; tol ±0.2'),
(9,'Trump 1 day 692','DXY','2018-12-13','96.4 (-3.6%)','96.35 (-3.65%)','96.35 (-3.65%)','MATCH','MATCH','event-study','same'),
(10,'Trump 1 day 828','DXY','2019-04-28','97.3 (-2.7%)','97.29 (-2.71%)','97.29 (-2.71%, day 826)','MATCH','MATCH','event-study','same'),
(11,'Trump 1 day 947','DXY','2019-08-25','96.9 (-3.1%)','96.92 (-3.08%)','96.92 (-3.08%, day 945)','MATCH','MATCH','event-study','same'),
(12,'Trump 2 current end label','DXY','~2026-11-27','~95 (axis read)','94.93 (d669) .. 95.77 (d680)','94.93 (d669, -5.07%) .. 95.77 (d680, -4.23%)','MATCH','MATCH','event-study','Base 2025-01-17 close 109.35; tol ±1 (axis read)'),
(13,'"Catching up to Trump 1 gives 105-107"','DXY','-','105-107','105.4-106.4','105.0-105.8 (109.35 x Trump-1 path, days 678-700)','MATCH','MATCH','event-study','Arithmetic on the current Trump-1 path; lower end now 105.0, claim still holds'),
(14,'Global net liquidity "trending down"','Global','2026-11-25','no value on screen; 25.004 $T per Kx7sy1Evczk #39','16.214 $T','24.82 $T (US 5.83 + ECB 6.453 + BoJ 3.931 + PBoC 7.578 + BoE 1.029)','DATA','MATCH','composite/macro','PBoC and BoE now in `netLiquidity`; -0.74% vs 25.004 (tol ±2%, repo test). Recompute: nl.ts'),
(15,'"Net liquidity topped late 2021"','Global','-','late 2021','peak 23.467 $T 2021-09-15','peak 30.74 $T 2021-09-15 (30.59 on 2022-01-05)','MATCH','MATCH','composite/macro','Qualitative; peak date unchanged'),
]
res.append(render('1hKTd6hW33g','DXY to Head Higher (1hKTd6hW33g), re-scored',17,1,7,'Unchanged MATCH not recomputed: rows 1, 2, 3, 4, 5, 7, 16 (DXY OHLC, Fed funds; series untouched). NO-EQUIV: row 17.',rows,
 ['Row 6: one-day vendor settle difference (100.97 vs 101.034, 0.06%) on DXY; free data cannot close it. No action needed.'],
 ['None.']))
# ---------------- mPDwkBYWJo8
rows=[
(1,'Live price','BTC','2026-11-25','"around $58,000"; TV weekly C 58,264.99, week open implied 61,144.9','11-25 L 57,300.38 C 60,458.01; week open 61,271.09','11-25 L 57,186.60 H 60,447.74 C 60,267.63; week open 61,166.65 (+0.04% vs TV)','MATCH','MATCH','btc-price','Live tick sits inside our UTC day range; tol ±1% on week open. BTC closes now Coin Metrics PriceUSD'),
(2,'Current realized price','BTC','2026-11-23..25','53.16K ("call it 53.2k")','53,152 / 53,099 / 53,048','53,152 / 53,099 / 53,048 (11-23/24/25)','MATCH','MATCH','other','`onchain-btc.json` realizedPrice; tol ±0.5%: -0.01% .. -0.21%'),
(3,'Tooltip 23 Nov \'26','BTC','2026-11-23','price 61.26K; RP 53.21K','price 61,270.93; RP 53,152','price 61,253.22 (-0.01%); RP 53,152 (-0.11%; ITC = our 11-22 value 53,205.8)','MATCH','MATCH','btc-price','Terminal price NO-EQUIV (not scored)'),
(4,'Tooltip 21 Nov \'26','BTC','2026-11-21','price 60.19K; RP 53.27K','price 60,215.77; RP 53,209','price 60,122.61 (-0.11%); RP 53,209 (-0.11%)','MATCH','MATCH','btc-price','Price error grew 0.04% -> 0.11% (tol ±1%): CM close vs aggregate, harmless'),
(5,'Tooltip 19 Nov \'18','BTC','2018-11-19','price 4.74K; RP 4.87K','RP 4,877.2 (+0.1%); price 4,910.03 (+3.6%)','RP 4,877.2 (+0.15%); price 4,792.2 (+1.10%)','DATA','DATA','btc-price','Price improved 3.6% -> 1.1% but still outside ±1% by 0.1pp (CM reference rate vs ITC daily snapshot). RP in tol'),
(6,'"Dropped below RP on Nov 19; RP ~4,800"','BTC','2018-11-19','cross on 11-19','MVRV first <1 on 11-19; own close 4,910 still above RP (crosses 11-20)','MVRV 0.9826 on 11-19; close 4,792.2 < RP 4,877.2 on 11-19 (same day in price and MVRV)','MATCH','MATCH','btc-price','Price/RP inconsistency (source mismatch) is gone since BTC closes are CM'),
(7,'Tooltip 25 July \'11','BTC','2011-07-25','price 14.05; RP 7','price 14.16; RP 7.012','price 14.033 (-0.12%); RP 7.012 (+0.17%)','MATCH','MATCH','btc-price','Both within tol'),
(8,'Tooltip 30 Jan \'15','BTC','2015-01-30','price 227.7; RP 306.25','RP 305.99 (-0.1%); price 235.99 (+3.6%)','price 228.90 (+0.53%); RP 305.99 (-0.08%)','DATA','MATCH','btc-price','One-day-late blockchain.info rows replaced by CM closes; price in ±1%'),
(9,'Tooltip 12 Dec \'23','BTC','2023-12-12','price 41.45K; RP 21.48K','41,492.39; 21,503.5','41,467.27 (+0.04%); 21,503.46 (+0.11%)','MATCH','MATCH','btc-price','Terminal NO-EQUIV'),
(10,'Tooltip 05 Jan \'24','BTC','2024-01-05','price 44.11K; RP 22.21K','44,145.11; 22,254.0','44,146.32 (+0.08%); 22,253.97 (+0.20%)','MATCH','MATCH','btc-price',''),
(11,'Price/realized price (MVRV)','BTC','2022-11-25','0.817','0.816','0.816','MATCH','MATCH','other','`mvrv` ±0.01'),
(12,'"Prior lows occurred below realized price"','BTC','cycle lows','MVRV <1 at every low','0.387 / 0.564 / 0.691 / 0.878 / 0.754','0.387 (2011-10-19) / 0.564 (2015-01-14) / 0.691 (2018-12-15) / 0.878 (2020-03-12) / 0.754 (2022-11-09)','MATCH','MATCH','other','Unchanged; lows by lowest close in each window'),
(15,'Silver price / week range','Silver','2026-11-25','"currently 38"; TV CFD 38.751; week H 44.249 L 38.204','Yahoo SI=F 11-25 40.052 (flat O=H=L=C); week low 40.052','SLV-derived spot 11-25 L 38.23, C 41.13; week H 44.245, L 38.226 (+0.01% / +0.06% vs TV)','DATA','MATCH','gold/silver','Thin-contract SI=F replaced by spot from SLV; week H/L inside ±1%; live 38.75 lies in the day range 38.23-41.23 (live tick vs close, as row 1)'),
(16,'Silver bull "around 16 to 120"','Silver','2022 -> 2026','16 -> 120','2022 low 17.32 (+8%); 2026 high 121.30 (+1%)','2022 low 17.57 intraday / 17.78 close (+9.8% / +11%); 2026 high 121.26 intraday / 116.59 close on 2026-01-28 (+1.0%)','MATCH','MATCH','gold/silver','Verbal "around"; tol ±10% on the low. Low gap grew 1.8pp because spot is now the true ~17.6 low; Ben\'s 16 is loose'),
]
res.append(render('mPDwkBYWJo8','Bitcoin and the Realized Price (mPDwkBYWJo8), re-scored',18,3,1,'Unchanged MATCH not recomputed: row 14 (Fed funds cuts). NO-EQUIV: rows 13, 17, 18 (terminal/balanced price, gold with no number, rhetorical).',rows,
 ['Row 5: BTC price on 2018-11-19 is +1.10% vs ITC (tol ±1%): CM reference rate vs ITC snapshot; no free source obviously closes the last 0.1pp.'],
 ['Row 4: price error 0.04% -> 0.11%; row 16 silver low 8% -> 9.8% above Ben\'s verbal 16. Both inside tolerance and source-driven (CM closes, true spot). No bugs.']))
# ---------------- HcruM-mYz5E
rows=[
(1,'Price','BTC','2026-11-15/16','~65,000 (TV 65,317)','11-15 close 65,351','11-15 close 65,189.11 (-0.20% vs TV)','MATCH','MATCH','btc-price','tol ±1%'),
(2,'Weekly drop "over 12%"','BTC','week of 11-09','>12%','open 74,851 -> close 65,351 = -12.69%','open 74,710.17 -> close 65,189.11 = -12.74%','MATCH','MATCH','drawdown','Mon-Sun UTC weeks'),
(3,'Open to week low "almost 17%"','BTC','week of 11-09','~-17%','74,851 -> 62,006 = -17.2%','74,710.17 -> 61,850.17 = -17.21%','MATCH','MATCH','drawdown','Intraday low from median-rescaled candles; tol ±0.5pp'),
(4,'"Another 17% near RP ~$54k"','BTC','11-15','~$54k','65,000 x 0.83 = 53,950; RP 53,680','65,000 x 0.83 = 53,950; RP 53,679.66','MATCH','MATCH','other','Ben ~54k vs RP -0.6% (tol ±1%)'),
(5,'Day low / 52-week low (TV)','BTC','11-15','62,026.75 / 57,736.97','62,006 / 57,800.19','61,850.17 / 57,741.65','DATA','MATCH','drawdown','-0.29% / +0.01% vs TV, within ±1% (same tol as price rows); 52w low now 57,741.65 (2026-07-01)'),
(6,'Day-of-month pivots (21st highs, mid-month lows)','BTC','Jul-Nov 2026','21st highs, mid-month lows','±7d swing highs 07-21, 09-21, 10-02, 10-21; lows 08-14, 09-15, 10-15, 11-15','Highs: 07-21 (66,884), 09-21 (87,409, now the unique September high), 10-02 (87,219, slightly lower), 10-21 (84,732). Lows: 08-14, 09-15, 10-15, 11-15','MATCH','MATCH','other','±7-day swing points on intraday highs/lows; 09-21 near-tie gone'),
(7,'2015 fake-out single-week drop "about 40%" (TV L 162.00 C 228.53 -12.07%)','BTC','week of 2015-08-17','~-40% (wick)','H 256.7 L 222.1 C 231.0; h->l -13.5%, o->c -9.8%','H 260.93 L 211.39 C 228.67 (C +0.06% vs TV); h->l -18.99%, o->c -11.68%','DATA','DATA','drawdown','Close matches TV; the 162 Bitstamp flash-crash wick is still absent. Free Bitstamp daily OHLC would close it'),
(8,'2020 single-week drop "about 50%" (TV -52.32%)','BTC','week of 2020-03-09','-52.32%','8,179 -> 3,782 = -53.8%','8,192.93 -> 3,784.43 = -53.81%','MATCH','MATCH','drawdown','-1.5pp, tol ±2pp'),
(9,'2022 two-week drop "34%" / "36.5% from wick high" (TV -36.47%, 39,958.72 -> 25,385.38)','BTC','weeks of 2022-05-02/09','-34% / -36.47%','prior close -> low -30.6%; high -> low -33.3% (low 26,700)','prior close 38,459 -> low 26,677.30 = -30.63%; high 40,014.28 -> low = -33.33% (+3.1pp vs TV)','DATA','DATA','drawdown','TV low 25,385 is USD-quoted index; Binance USDT pair low 26,677 on the Luna depeg. A USD-quoted free source (Bitstamp/Coinbase OHLC) could close it'),
(10,'2022 second two-week drop "45%" (TV -44.89%)','BTC','weeks of 2022-06-06/13','-44.89%','-44.5%','31,725.72 -> 17,592.19 = -44.55% (+0.34pp)','MATCH','MATCH','drawdown','tol ±1pp'),
(11,'"From the local high about 18%"','BTC','week of 11-09','~-18%','75,599 -> 62,006 = -18.0%','75,456.54 -> 61,850.17 = -18.03%','MATCH','MATCH','drawdown',''),
(12,'"From the week before 23%" (drawn -21.07%)','BTC','weeks of 11-02/09','-23% spoken / -21.07% drawn','high->low -23.6%; open->low -20.9%','11-02 high 81,053.05 -> 61,850.17 = -23.69%; 11-02 open 78,171.21 -> low = -20.88%','MATCH','MATCH','drawdown','tol ±1pp'),
(13,'Dec 2018 analogue final low mid-Dec near FOMC','BTC','2018-12','mid-Dec','lowest close 3,211.72 and low 3,156.26 on 12-15','lowest close 3,185.07, low 3,131.57, both on 2018-12-15','MATCH','MATCH','btc-price','Date unchanged'),
(15,'ROI into Anthropic IPO (norm day -30): d-7 / d-6 / d-5 / d-4','BTC','through 11-15','-13.9 / -17.7 / -22.7 / -21.4 %','-13.94 / -17.72 / -22.74 / -21.29','-14.01 / -17.86 / -23.01 / -21.36','MATCH','MATCH','event-study','`roi-around-ipo` Anthropic window (event 2026-11-19), renormalised from day 0 to -30; ≤0.3pp, tol ±1pp'),
(16,'ROI around SpaceX IPO (d-29 / d-10 / d-7 / d0 / min)','BTC','SpaceX 2026-06-12','+2.2 / -15.5 / -23 / -19.8 / -26 % @ d+18 (QcJlPjcOZjw #16)','+2.24 / -15.83 / -23.02 / -19.84 / -26.08','+2.38 / -16.08 / -23.19 / -19.95 / -26.19 @ d+18','MATCH','MATCH','event-study','≤0.6pp, tol ±1pp (SpaceX window renormalised to -30)'),
(17,'First-hike and Sept-midterm-hike overlays "tracking the average"','BTC','day 61','qualitative','Sep 2026 0.851; Sep-midterm avg 0.726; first-hike avg 0.800','Sep 2026 0.854; Sep-midterm avg 0.713 (0.573, 0.853); first-hike avg 0.803 (0.879, 0.727); arithmetic means','MATCH','MATCH','event-study','Qualitative; all from `event-studies.json`, multiples from day 0'),
]
res.append(render('HcruM-mYz5E','Bitcoin: Dubious Speculation (HcruM-mYz5E), re-scored',18,1,1,'Unchanged MATCH not recomputed: row 14 (FOMC / shutdown dates). NO-EQUIV: row 18 (supply in profit/loss).',rows,
 ['Row 7: Bitstamp August 2015 wick (162) absent; free Bitstamp daily OHLC (public API) could close it.',
  'Row 9: May 2022 low 25,385 (USD index) vs Binance USDT 26,700; free USD-quoted OHLC (Bitstamp/Coinbase) could close it, or a high->low view with both exchange sets.'],
 ['None. Row 5 low error 0.03% -> 0.29% (still within ±1%; before-state wicks were rescaled per day, now by a 7-day median); row 8 gap 1.3 -> 1.5pp, tol ±2pp.']))
print('\n'.join(res))
