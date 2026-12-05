# Recompute event paths with alternative base (close of D vs close of D-1) for a given asset
import json,sys,datetime as dt
R=''
a=sys.argv[1]; dates=sys.argv[2].split(','); days=[int(x) for x in sys.argv[3].split(',')]
rows=json.load(open(f'{R}data/raw/{a}/daily.json'))['rows']
if a=='eth':
    oc=json.load(open(R+'data/raw/onchain/eth.json'))['rows']
    first=rows[0]['date']
    rows=[{'date':r['date'],'close':r['CapMrktCurUSD']/r['SplyCur']} for r in oc if r['date']<first and r.get('SplyCur') and r.get('CapMrktCurUSD')]+rows
c={r['date']:r['close'] for r in rows}
def P(d):
    dd=dt.date.fromisoformat(d)
    while dd.isoformat() not in c: dd-=dt.timedelta(days=1)
    return c[dd.isoformat()]
for basemode in ('close','prevclose'):
    paths=[]
    for d in dates:
        D=dt.date.fromisoformat(d)
        base=P(d) if basemode=='close' else P((D-dt.timedelta(days=1)).isoformat())
        paths.append({k:P((D+dt.timedelta(days=k)).isoformat())/base for k in range(0,366) if (D+dt.timedelta(days=k)).isoformat()<='2026-12-01'})
    common=set.intersection(*[set(p) for p in paths])
    avg={k:sum(p[k] for p in paths)/len(paths) for k in common}
    mn=min(avg,key=avg.get)
    print(basemode,'avg min day',mn,round(avg[mn],4),{k:round(avg[k],3) for k in days if k in avg},[{k:round(p[k],3) for k in days if k in p} for p in paths])
