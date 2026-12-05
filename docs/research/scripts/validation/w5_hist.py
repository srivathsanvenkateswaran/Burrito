"""Historical weekly stats used in the Nov 12-17 videos. python3 -I w5_hist.py"""
import json, datetime as dt
R = 'data'
def J(p): return json.load(open(f'{R}/{p}'))
def D(s): return dt.date.fromisoformat(s)
btc = J('raw/btc/daily.json')['rows']
def wk(rows):
    out = {}
    for r in rows:
        d = D(r['date']); mon = (d - dt.timedelta(days=d.weekday())).isoformat()
        c = out.get(mon)
        if c is None:
            out[mon] = {'open': r['open'], 'high': r['high'], 'low': r['low'], 'close': r['close'], 'end': r['date']}
        else:
            c['high'] = max(c['high'], r['high']); c['low'] = min(c['low'], r['low']); c['close'] = r['close']; c['end'] = r['date']
    return [dict(date=k, **v) for k, v in sorted(out.items())]
W = wk(btc)
def show(a, b):
    for i, c in enumerate(W):
        if a <= c['date'] <= b:
            p = W[i-1]['close']
            print(' ', c['date'], 'O %.1f H %.1f L %.1f C %.1f  oc %.1f%%  cc %.1f%%  hl %.1f%% %s' % (c['open'], c['high'], c['low'], c['close'], (c['close']/c['open']-1)*100, (c['close']/p-1)*100, (c['low']/c['high']-1)*100, 'R' if c['close'] < c['open'] else 'G'))
for lbl, a, b in [('2014 Q4-2015 Jan', '2014-10-27', '2015-02-02'), ('2015 Aug fakeout', '2015-07-06', '2015-09-07'),
                  ('2018 Nov-Dec', '2018-10-29', '2018-12-31'), ('2020 Feb-Mar', '2020-02-03', '2020-03-30'),
                  ('2022 Mar-Jul', '2022-03-21', '2022-07-04'), ('2022 Nov', '2022-10-31', '2022-12-05')]:
    print('==', lbl); show(a, b)
# 2-week returns, March 2020 & 2022
def twoweek(a, b):
    print('== 2-week windows', a, b)
    for i in range(1, len(W)):
        c0, c1 = W[i-1], W[i]
        if a <= c0['date'] <= b:
            hi = max(c0['high'], c1['high'])
            print('  ', c0['date'], '-', c1['end'], 'open->close %.1f%%' % ((c1['close']/c0['open']-1)*100), ' prevclose->close %.1f%%' % ((c1['close']/W[i-2]['close']-1)*100),
                  ' high->low %.1f%%' % ((min(c0['low'], c1['low'])/hi-1)*100), ' high->close %.1f%%' % ((c1['close']/hi-1)*100))
twoweek('2020-02-24', '2020-03-16'); twoweek('2022-05-02', '2022-06-13')
# % below 200W SMA at the 2015 and 2020 lows
m = {r['date']: r for r in J('metrics/btc/daily.json')['rows']}
raw = {r['date']: r for r in btc}
for d in ['2015-01-14', '2015-01-15', '2020-03-12', '2020-03-13', '2020-03-16', '2018-12-15', '2022-11-21', '2022-06-18']:
    r = raw[d]; s = m[d]['sma200w']
    print(d, 'close %.0f low %.0f 200W %.0f  close %.1f%%  low %.1f%%' % (r['close'], r['low'], s, (r['close']/s-1)*100, (r['low']/s-1)*100))
# ITC-style 200W SMA from weekly closes (Sunday) instead of 1400 daily
closes = [c['close'] for c in W]
for tgt in ['2015-01-12', '2020-03-09', '2026-11-09', '2026-11-16']:
    i = [c['date'] for c in W].index(tgt)
    s = sum(closes[i-200:i]) / 200   # 200 completed weeks before this one
    s2 = sum(closes[i-199:i+1]) / 200
    print('weekly-close 200W at week', tgt, 'prior-200 %.0f incl-current %.0f ; weekly low %.0f close %.0f' % (s, s2, W[i]['low'], W[i]['close']))
# 2018 low date, 2014-15 low
for a, b in [('2018-11-01', '2019-01-31'), ('2014-11-01', '2015-02-28')]:
    seg = [r for r in btc if a <= r['date'] <= b]
    print('lowest close', min((r['close'], r['date']) for r in seg), 'lowest low', min((r['low'], r['date']) for r in seg))
# realized price below at cycle lows
oc = {r['date']: r for r in J('metrics/onchain-btc.json')['rows']}
for d in ['2015-01-14', '2018-12-15', '2020-03-12', '2022-11-21', '2022-06-18']:
    print('RP', d, oc[d]['realizedPrice'], 'close', raw[d]['close'])
