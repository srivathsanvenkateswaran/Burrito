import math
exec(open('channel_calib.py').read().split("res=[]")[0])
def interp(pts, x, xf, extrap):
    pts=sorted(pts); X=[xf(p[0]) for p in pts]; Y=[p[1] for p in pts]; xx=xf(x)
    if xx<=X[0]: return Y[0] if extrap!='slope' or len(X)<2 else Y[0]+(Y[1]-Y[0])/(X[1]-X[0])*(xx-X[0])
    for j in range(1,len(X)):
        if xx<=X[j]: return Y[j-1]+(Y[j]-Y[j-1])*(xx-X[j-1])/(X[j]-X[j-1])
    if extrap=='flat' or len(X)<2: return Y[-1]
    return Y[-1]+(Y[-1]-Y[-2])/(X[-1]-X[-2])*(xx-X[-1])
def pw(v,log,highs,xf,extrap):
    lp=[extreme(v,w,min,log) for w in LOWS]; hp=[extreme(v,w,max,log) for w in highs]
    out=[None]*len(v)
    for i,x in enumerate(v):
        if x is None or (log and x<=0): continue
        y=math.log(x) if log else x; tt=t(dates[i]); u=interp(hp,tt,xf,extrap); l=interp(lp,tt,xf,extrap)
        out[i]=max(0,min(1,(y-l)/(u-l))) if u>l else None
    return out
L=math.log
res=[]
for k,tgt in ITC.items():
    bases={'mvrv':['mvrv'],'mvrvZ':['mvrvZ'],'puell':['puell'],'mctc':['mctc'],'fees':['feeShare','feesBtc']}[k]
    for b in bases:
        v0=ser(b)
        for sm in [1,7,30]:
            v=v0 if sm==1 else sma(v0,sm)
            for log in [False,True]:
                if log and b=='mvrvZ': continue
                for hs,hn in [(HIGHS,'h3'),(HIGHS_W11,'h4')]:
                    for ex in ['flat','slope']:
                        o=pw(v,log,hs,L,ex)
                        got=[o[idx[d]] if o[idx[d]] is not None else float('nan') for d in T]
                        err=sum(abs(a-c) for a,c in zip(got,tgt))/4
                        res.append((k,err,f"{b} sma{sm} log={log} {hn} extrap={ex}",got,o))
best={}
for k in ITC:
    print('==',k,ITC[k])
    rs=sorted([r for r in res if r[0]==k and r[1]==r[1]],key=lambda r:r[1])
    best[k]=rs[0][4]
    for r in rs[:3]: print(f"  {r[2]:44s}",' '.join(f"{g:6.3f}" for g in r[3]),f"MAE {r[1]:.3f}")
comp=[None]*len(dates)
for i in range(len(dates)):
    xs=[best[k][i] for k in best]
    if all(x is not None for x in xs): comp[i]=sum(xs)/len(xs)
for d in ['2011-11-18','2015-01-14','2018-12-15','2020-03-12','2022-06-18','2022-11-08','2022-11-21','2026-11-12','2026-11-17','2026-11-20','2026-11-29']:
    print(d, None if comp[idx[d]] is None else round(comp[idx[d]],3), {k:round(best[k][idx[d]],3) if best[k][idx[d]] is not None else None for k in best})
