import json, datetime as dt, statistics as st
R=''
def rows(p): return json.load(open(R+p))['rows']
btc=rows('data/raw/btc/daily.json'); B={r['date']:r for r in btc}
dates=[r['date'] for r in btc]
met={r['date']:r for r in rows('data/metrics/btc/daily.json')}
ta={r['date']:r for r in rows('data/metrics/btc/ta.json')}
def d2(s): return dt.date.fromisoformat(s)
def add(s,n): return (d2(s)+dt.timedelta(days=n)).isoformat()
def C(s): return B[s]['close']
def roi(base,d,n): return C(add(base,n))/C(base)
def path(base,lo,hi,normday=None):
    nb = C(add(base,normday)) if normday is not None else C(base)
    return {n:C(add(base,n))/nb for n in range(lo,hi+1)}
def sma(s,n):
    i=dates.index(s); return sum(B[x]['close'] for x in dates[i-n+1:i+1])/n
def weekly(upto=None):
    # Mon-Sun weekly closes (crypto: Sunday close); return list of (weekstart, close)
    out=[];cur=None
    for r in btc:
        d=d2(r['date']); ws=(d-dt.timedelta(days=d.weekday())).isoformat()
        out.append((ws,r))
    wk={}
    for ws,r in out: wk.setdefault(ws,[]).append(r)
    return wk
WK=weekly()
