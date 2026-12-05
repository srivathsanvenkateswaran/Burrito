"""Weekly-close MAs (TradingView weekly chart) vs Burrito daily-window MAs. python3 -I w5_wma.py"""
import json, datetime as dt
R = 'data'
btc = json.load(open(f'{R}/raw/btc/daily.json'))['rows']
m = {r['date']: r for r in json.load(open(f'{R}/metrics/btc/daily.json'))['rows']}
def D(s): return dt.date.fromisoformat(s)
def weekly_closes_through(day, live=None):
    """weekly closes (Mon-Sun) with the current week's close = close of `day` (or live)"""
    out = {}
    for r in btc:
        if r['date'] > day: break
        d = D(r['date']); mon = d - dt.timedelta(days=d.weekday()); out[mon] = r['close']
    ks = sorted(out); vals = [out[k] for k in ks]
    if live: vals[-1] = live
    return vals
def ema(vals, n):
    k = 2 / (n + 1); e = sum(vals[:n]) / n
    for v in vals[n:]: e = v * k + e * (1 - k)
    return e
for day, live in [('2026-11-12', 71849), ('2026-11-12', None), ('2026-11-13', 68500), ('2026-11-14', 65800), ('2026-11-16', 65000), ('2026-11-17', None)]:
    w = weekly_closes_through(day, live)
    b = m[day]
    print(day, 'live', live, '| weekly: 20W %.0f 21WEMA %.0f 50W %.0f 200W %.0f' % (sum(w[-20:]) / 20, ema(w, 21), sum(w[-50:]) / 50, sum(w[-200:]) / 200),
          '| burrito: 20W %s 21WEMA %s 50W %s 200W %s' % (b['sma20w'], b['ema21w'], b['sma50w'], b['sma200w']))
# 52-week low (TV "52w" range) as of 2026-11-12
seg = [r for r in btc if '2025-11-13' <= r['date'] <= '2026-11-12']
print('52w low', min((r['low'], r['date']) for r in seg), '52w high', max((r['high'], r['date']) for r in seg))
