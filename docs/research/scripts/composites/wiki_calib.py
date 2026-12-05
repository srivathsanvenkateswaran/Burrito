import json, math
R='data/raw/wiki/'
T=['2026-11-28','2026-10-28','2025-11-28','2022-11-28']; TGT=[.566,.246,.321,.504]
def load(a): return {r['date']:r['views'] for r in json.load(open(R+a+'.json'))['rows']}
arts={a:load(a) for a in ['bitcoin','cryptocurrency','ethereum','blockchain']}
dates=sorted(arts['bitcoin'])
def sma(v,n):
    out=[None]*len(v)
    for i in range(n-1,len(v)):
        w=v[i-n+1:i+1]
        if all(x is not None for x in w): out[i]=sum(w)/n
    return out
def mm(v,log,exp):
    out=[None]*len(v); lo=hi=None
    vals=[math.log(x) if (log and x) else x for x in v]
    if not exp:
        xs=[x for x in vals if x is not None]; lo,hi=min(xs),max(xs)
    for i,x in enumerate(vals):
        if x is None: continue
        if exp: lo=x if lo is None else min(lo,x); hi=x if hi is None else max(hi,x)
        out[i]=(x-lo)/(hi-lo) if hi>lo else None
    return out
def pct(v,win=None):
    out=[None]*len(v); hist=[]
    for i,x in enumerate(v):
        if x is None: continue
        if len(hist)>=365: out[i]=sum(1 for h in hist if h<x)/len(hist)
        hist.append(x)
        if win and len(hist)>win: hist.pop(0)
    return out
res=[]
for combo in [['bitcoin'],['bitcoin','cryptocurrency'],['bitcoin','cryptocurrency','ethereum'],['bitcoin','cryptocurrency','ethereum','blockchain']]:
    raw=[sum(arts[a].get(d,0) for a in combo) for d in dates]
    for sm in [7,30,90]:
        v=sma(raw,sm)
        for nm,o in [('mm',mm(v,False,False)),('mmlog',mm(v,True,False)),('expmmlog',mm(v,True,True)),('pctExp',pct(v)),('pct4y',pct(v,1460))]:
            ix={d:i for i,d in enumerate(dates)}
            got=[o[ix[d]] if d in ix and o[ix[d]] is not None else float('nan') for d in T]
            err=sum(abs(a-b) for a,b in zip(got,TGT))/4
            res.append((err,'+'.join(combo),sm,nm,got))
res=[r for r in res if r[0]==r[0]]
for r in sorted(res)[:8]: print(f"MAE {r[0]:.3f} {r[1]:40s} sma{r[2]:<3d} {r[3]:9s}", ' '.join(f"{g:.3f}" for g in r[4]))
print('ITC', TGT)
print('--- ratio transforms')
res=[]
for combo in [['bitcoin'],['bitcoin','cryptocurrency'],['bitcoin','cryptocurrency','ethereum','blockchain']]:
    raw=[sum(arts[a].get(d,0) for a in combo) for d in dates]
    for f in [7,30]:
        for s in [90,365,730]:
            a=sma(raw,f); b=sma(raw,s)
            v=[(x/y if x and y else None) for x,y in zip(a,b)]
            for nm,o in [('mm',mm(v,False,False)),('mmlog',mm(v,True,False)),('pctExp',pct(v)),('pct4y',pct(v,1460))]:
                ix={d:i for i,d in enumerate(dates)}
                got=[o[ix[d]] if o[ix[d]] is not None else float('nan') for d in T]
                err=sum(abs(p-q) for p,q in zip(got,TGT))/4
                res.append((err,'+'.join(combo),f"{f}/{s}",nm,got))
res=[r for r in res if r[0]==r[0]]
for r in sorted(res)[:6]: print(f"MAE {r[0]:.3f} {r[1]:40s} {r[2]:8s} {r[3]:9s}", ' '.join(f"{g:.3f}" for g in r[4]))
