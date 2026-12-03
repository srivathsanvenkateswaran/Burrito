import json,datetime as dt,sys
b=json.load(open('data/raw/btc/daily.json'))['rows']
c={r['date']:r['close'] for r in b}
m={r['date']:r for r in json.load(open('data/metrics/btc/daily.json'))['rows']}
# weekly closes on Sundays
sun=[r['date'] for r in b if dt.date.fromisoformat(r['date']).weekday()==6]
wc=[c[d] for d in sun]
def sma(n):
    out=[None]*len(wc)
    for i in range(n-1,len(wc)): out[i]=sum(wc[i-n+1:i+1])/n
    return out
for n,checks in [(20,['2016-10-23']),(200,['2023-06-25','2026-03-15'])]:
    s=sma(n); idx={d:i for i,d in enumerate(sun)}
    for d in checks: i=idx[d]; print(n,'wk',d,'close',wc[i],'sma',round(s[i],2),'| daily-bar sma%dw'%n, m[d].get('sma%dw'%n))
    ev=[sun[i] for i in range(1,len(sun)) if s[i] and s[i-1] and wc[i-1]>=s[i-1] and wc[i]<s[i]]
    print(n,'events',len(ev),ev)
    def fwd(d,k):
        t=(dt.date.fromisoformat(d)+dt.timedelta(k)).isoformat()
        return round((c[t]/c[d]-1)*100,2) if t in c else None
    if n==20:
        for d in ev: print('  ',d,fwd(d,1),fwd(d,7),fwd(d,30),fwd(d,91),fwd(d,182),fwd(d,365))
