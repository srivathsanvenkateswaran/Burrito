"""Burrito values for the 2026-11-12..17 videos (QcJl, 7XTL, hj5y, Hcru, G71p).
Run: python3 -I w5_values.py  (reads burrito-itc data, read-only)"""
import json, datetime as dt, statistics as st
R = 'data'
def J(p): return json.load(open(f'{R}/{p}'))
def D(s): return dt.date.fromisoformat(s)

btc = J('raw/btc/daily.json')['rows']; bm = J('metrics/btc/daily.json')['rows']
bidx = {r['date']: r for r in btc}; midx = {r['date']: r for r in bm}
closes = [r['close'] for r in btc]; dates = [r['date'] for r in btc]
def sma_d(i, n): return sum(closes[i-n+1:i+1]) / n
DAYS = ['2026-11-10','2026-11-11','2026-11-12','2026-11-13','2026-11-14','2026-11-15','2026-11-16','2026-11-17']
print('== BTC daily + MAs')
for d in DAYS:
    i = dates.index(d); r = bidx[d]; m = midx[d]
    print(d, 'O/H/L/C', r['open'], r['high'], r['low'], r['close'], '| 20W', m['sma20w'], '21WEMA', m['ema21w'], '50W', m['sma50w'], '200W', m['sma200w'],
          '| 50D %.0f 100D %.0f 200D %.0f' % (sma_d(i,50), sma_d(i,100), sma_d(i,200)), '| risk', m['risk'], 'mayer', m['mayer'],
          '| %%vs200W %.1f' % ((r['close']/m['sma200w']-1)*100))

# weekly candles (Mon-Sun UTC)
def wk(rows):
    out = {}
    for r in rows:
        d = D(r['date']); mon = (d - dt.timedelta(days=d.weekday())).isoformat()
        c = out.setdefault(mon, {'open': r['open'], 'high': r['high'], 'low': r['low'], 'close': r['close'], 'end': r['date']})
        c['high'] = max(c['high'], r['high']); c['low'] = min(c['low'], r['low']); c['close'] = r['close']; c['end'] = r['date']
    return out
W = wk(btc); wkeys = sorted(W)
print('== BTC weekly candles (Mon open)')
for k in wkeys[-12:]:
    c = W[k]; print(k, c['end'], 'O %.0f H %.0f L %.0f C %.0f  chg %.2f%%' % (c['open'], c['high'], c['low'], c['close'], (c['close']/c['open']-1)*100))

# on-chain
oc = {r['date']: r for r in J('metrics/onchain-btc.json')['rows']}
ocr = {r['date']: r for r in J('metrics/onchain-risk-btc.json')['rows']}
print('== onchain')
for d in DAYS:
    o = oc.get(d, {}); q = ocr.get(d, {})
    print(d, 'mvrvZ', o.get('mvrvZ'), 'mvrv', o.get('mvrv'), 'realizedPrice', o.get('realizedPrice'), 'nupl', o.get('nupl'), '| onchainRisk', q.get('risk'))

# event studies
es = J('metrics/btc/event-studies.json')['studies']
def pts(w): return {p[0]: p[1] for p in w['points']}
for key in ['roi-after-first-rate-hike', 'roi-after-september-midterm-hike']:
    s = es[key]; print('==', key)
    ws = s['windows']
    for w in ws:
        p = pts(w); done = [x for x in p if x >= 0]
        mn = min(((p[x], x) for x in done if x <= 150), default=None)
        print('  ', w['label'], w['date'], 'last day', max(p), 'val', p[max(p)], 'min(0..150)', mn)
    hist = [pts(w) for w in ws if not w['inProgress']]
    avg = {x: st.mean(h[x] for h in hist) for x in range(0, 366) if all(x in h for h in hist)}
    # average ROI path in multiples (normalize at day 0): average of pct
    mn = min((v, x) for x, v in avg.items() if x <= 200)
    print('   avg-of-pct min(0..200):', mn, '; avg day59', avg.get(59), 'day 94', avg.get(94))
    # average of price multiples normalized at day 0
    for w in ws:
        if w['inProgress']:
            p = pts(w); print('   current day for 11-12..17:', [(d, (D(d) - D(w['date'])).days, p.get((D(d) - D(w['date'])).days)) for d in DAYS])

# IPO
s = es['roi-around-ipo']
for w in s['windows'][-2:]:
    p = pts(w); print('== IPO', w['label'], w['date'], {k: p.get(k) for k in [-60, -30, -14, -7, -5, -3, -1, 0]}, 'last', max(p), p[max(p)])

# cycle-peak day count
for pk in ['2013-11-30', '2013-12-04', '2025-10-06']:
    print('peak', pk, {d: (D(d) - D(pk)).days for d in ['2026-11-12', '2026-11-13', '2026-11-14']})
seg = [(r['close'], r['date']) for r in btc if '2013-11-30' <= r['date'] <= '2015-12-31']
lo = min(seg); print('2013-15 lowest close', lo, 'days from 2013-11-30:', (D(lo[1]) - D('2013-11-30')).days, 'from 2013-12-04:', (D(lo[1]) - D('2013-12-04')).days)
seg = [(r['close'], r['date']) for r in btc if '2013-11-01' <= r['date'] <= '2013-12-31']; print('2013 top close', max(seg))
seg = [(r['low'], r['date']) for r in btc if '2014-12-01' <= r['date'] <= '2015-12-31']; print('2015 lowest low', min(seg))

# ratios YTD
def ser(p):
    return {r['date']: r['close'] for r in J(p)['rows']}
spx = ser('raw/spx/daily.json'); ndx = ser('raw/ndx/daily.json'); gold = ser('raw/gold/daily.json'); wti = {r['date']: r['value'] for r in J('raw/fred/wti.json')['rows'] if r['value'] is not None}
bc = {r['date']: r['close'] for r in btc}
def last_on_or_before(s, d):
    ks = [k for k in s if k <= d]; k = max(ks); return k, s[k]
print('== ratios YTD (base = last close of 2025)')
for name, s in [('spx', spx), ('gold', gold), ('wti', wti), ('ndx', ndx)]:
    kb, vb = last_on_or_before(s, '2025-12-31'); bb = bc['2025-12-31']
    for d in ['2026-11-13', '2026-11-14']:
        k, v = last_on_or_before(s, d)
        print(name, d, 'asset date', k, 'BTC/asset YTD %.1f%%' % (((bc[d] / v) / (bb / vb) - 1) * 100), '| asset YTD %.1f%%' % ((v / vb - 1) * 100), '| btc YTD %.1f%%' % ((bc[d] / bb - 1) * 100))

# equities drawdowns
print('== equity drawdowns')
for name, s in [('spx', spx), ('ndx', ndx)]:
    ks = sorted(s)
    for d in ['2026-11-13', '2026-11-14', '2026-11-17']:
        k, v = last_on_or_before(s, d)
        ath = max(s[x] for x in ks if x <= k); athd = max((s[x], x) for x in ks if x <= k)[1]
        q3 = last_on_or_before(s, '2026-09-30')
        print(name, d, k, 'close', v, 'ATH', ath, athd, 'dd %.2f%%' % ((v/ath-1)*100), '| QTD %.2f%%' % ((v/q3[1]-1)*100), '| -10%%=%.0f -20%%=%.0f' % (ath*0.9, ath*0.8))
