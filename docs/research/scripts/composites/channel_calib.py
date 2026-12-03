import json, math
exec(open('onchain_calib.py').read().split("for k,tgt in ITC.items()")[0])
from datetime import date
def t(d): return (date.fromisoformat(d)-date(2009,1,3)).days
# cycle windows: take min within bear windows, max within bull windows
LOWS=[('2011-10-01','2012-01-31'),('2014-12-01','2015-09-30'),('2018-11-01','2019-02-28'),('2022-06-01','2023-01-31')]
HIGHS=[('2013-03-01','2013-12-31'),('2017-11-01','2018-01-15'),('2021-01-01','2021-11-30')]
HIGHS_W11=[('2011-05-01','2011-07-31')]+HIGHS
def extreme(v,win,fn,log):
    c=[(i,v[i]) for i in range(len(v)) if win[0]<=dates[i]<=win[1] and v[i] is not None and (not log or v[i]>0)]
    i,x=fn(c,key=lambda p:p[1]); return t(dates[i]), (math.log(x) if log else x)
def linfit(pts, xf):
    xs=[xf(p[0]) for p in pts]; ys=[p[1] for p in pts]; n=len(xs)
    if n==1: return lambda x: ys[0]
    mx=sum(xs)/n; my=sum(ys)/n
    b=sum((x-mx)*(y-my) for x,y in zip(xs,ys))/sum((x-mx)**2 for x in xs); a=my-b*mx
    return lambda x: a+b*xf(x)
def channel(v,log,highs,lowflat,xf):
    lp=[extreme(v,w,min,log) for w in LOWS]; hp=[extreme(v,w,max,log) for w in highs]
    L=(lambda x: min(p[1] for p in lp)) if lowflat else linfit(lp,xf)
    U=linfit(hp,xf)
    out=[None]*len(v)
    for i,x in enumerate(v):
        if x is None or (log and x<=0): continue
        y=math.log(x) if log else x; tt=t(dates[i]); u=U(tt); l=L(tt)
        out[i]=max(0,min(1,(y-l)/(u-l))) if u>l else None
    return out
res=[]
for k,tgt in ITC.items():
    bases={'mvrv':['mvrv'],'mvrvZ':['mvrvZ'],'puell':['puell'],'mctc':['mctc'],'fees':['feesUsd','feesBtc','feeShare']}[k]
    for b in bases:
        v0=ser(b)
        for sm in [1,7,30]:
            v=v0 if sm==1 else sma(v0,sm)
            for log in [False,True]:
                if log and b=='mvrvZ': continue
                for hs,hn in [(HIGHS,'h3'),(HIGHS_W11,'h4')]:
                    for lf in [True,False]:
                        for xn,xf in [('t',lambda x:x),('logt',lambda x:math.log(x))]:
                            o=channel(v,log,hs,lf,xf)
                            got=[o[idx[d]] if o[idx[d]] is not None else float('nan') for d in T]
                            err=sum(abs(a-c) for a,c in zip(got,tgt))/4
                            res.append((k,err,f"{b} sma{sm} log={log} {hn} lowflat={lf} x={xn}",got))
for k in ITC:
    print('==',k,ITC[k])
    for r in sorted([r for r in res if r[0]==k and r[1]==r[1]],key=lambda r:r[1])[:4]:
        print(f"  {r[2]:50s}",' '.join(f"{g:6.3f}" for g in r[3]),f"MAE {r[1]:.3f}")
