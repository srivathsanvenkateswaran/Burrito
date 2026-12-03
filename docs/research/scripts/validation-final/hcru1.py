import json, datetime as dt
R='data'
J=lambda p: json.load(open(f'{R}/{p}'))
btc=J('raw/btc/daily.json')['rows']; B={r['date']:r for r in btc}
oc={r['date']:r for r in J('metrics/onchain-btc.json')['rows']}
D=dt.date.fromisoformat
def wk(rows):
    out={}
    for r in rows:
        d=D(r['date']); mon=(d-dt.timedelta(days=d.weekday())).isoformat()
        c=out.setdefault(mon,dict(open=r['open'],high=r['high'],low=r['low'],close=r['close'],end=r['date']))
        c['high']=max(c['high'],r['high']); c['low']=min(c['low'],r['low']); c['close']=r['close']; c['end']=r['date']
    return out
W=wk(btc)
def pr(k):
    c=W[k]; print(k,c['end'],{x:round(c[x],2) for x in('open','high','low','close')},'o->c %.2f%% o->l %.2f%% h->l %.2f%%'%((c['close']/c['open']-1)*100,(c['low']/c['open']-1)*100,(c['low']/c['high']-1)*100))
for k in ['2026-11-02','2026-11-09']: pr(k)
c=W['2026-11-09']; print('11-15 close',B['2026-11-15']['close'],'rp',oc['2026-11-15']['realizedPrice'],'65000*.83',65000*.83)
print('day low 11-15',B['2026-11-15']['low'],'52w low', min(r['low'] for r in btc if '2025-11-16'<=r['date']<='2026-11-15'), [ (r['date']) for r in btc if '2025-11-16'<=r['date']<='2026-11-15' and r['low']==min(x['low'] for x in btc if '2025-11-16'<=x['date']<='2026-11-15')])
print('2015 week'); pr('2015-08-17')
for k in ['2015-08-17']: pass
print('2020'); 
for k in ['2020-03-02','2020-03-09']: pr(k)
print('2022')
for k in ['2022-05-02','2022-05-09','2022-06-06','2022-06-13']: pr(k)
# 2022 two-week
def span(a,b):
    rs=[r for r in btc if a<=r['date']<=b]; return max(r['high'] for r in rs),min(r['low'] for r in rs)
h,l=span('2022-05-02','2022-05-15'); print('2022-05 2wk h/l',h,l,(l/h-1)*100)
pc=B['2022-05-01']['close']; print('prior close',pc,'->low',l,(l/pc-1)*100)
h,l=span('2022-06-06','2022-06-19'); print('2022-06 h/l',h,l,(l/h-1)*100)
print('2022-05-12',B['2022-05-12'])
# local high
rs=[r for r in btc if '2026-11-02'<=r['date']<='2026-11-15']
print('11-09..15 high', max(r['high'] for r in btc if '2026-11-09'<=r['date']<='2026-11-15'))
for d in ['2026-11-09','2026-11-10','2026-11-11','2026-11-12','2026-11-13','2026-11-14','2026-11-15']: print(d,B[d]['open'],B[d]['high'],B[d]['low'],B[d]['close'])
print('11-02..: max high',max(r['high'] for r in btc if '2026-11-02'<=r['date']<='2026-11-08'),'11-02 open',B['2026-11-02']['open'])
print('2018-12')
rs=[r for r in btc if '2018-12-01'<=r['date']<='2018-12-31']
print(min(rs,key=lambda r:r['close']), min(rs,key=lambda r:r['low'])['date'], min(r['low'] for r in rs))
