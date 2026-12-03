import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
"""Reference implementation of the final price-risk spec (mirror this in TypeScript)."""
import numpy as np, json, datetime as dt, os, sys
RAW='data/raw'
N=350; WARM=30
PARAMS={'btc':dict(k=0.83,q=0.52,origin='2010-07-17'),'crypto':dict(k=0.0,q=0.52),'equity':dict(k=0.1,q=1.25),'index':dict(k=0.1,q=1.25),'fx':dict(k=0.0,q=0.52)}
COMM=dict(L=1000,S=150,c=1.3,lo=-0.425,hi=0.575)
def loadraw(a):
    rows=json.load(open(f'{RAW}/{a}/daily.json'))['rows']; return [r['date'] for r in rows],np.array([float(r['close']) for r in rows])
def sma(c,n):
    cs=np.cumsum(np.insert(c,0,0.0)); i=np.arange(1,len(c)+1); lo=np.maximum(i-n,0); return (cs[i]-cs[lo])/(i-lo)
def ma_ext(dates,c,k,q,origin=None,expanding=False):
    x=c/sma(c,N)
    if origin: o=dt.date.fromisoformat(origin).toordinal(); T=np.array([dt.date.fromisoformat(d).toordinal()-o+1 for d in dates],float)
    else: T=np.arange(len(c))+1.0
    w=T**k; r=np.full(len(c),np.nan)
    if len(c)<=WARM: return r,None
    if not expanding:
        lo=x[WARM:].min(); u=(x-lo)*w; hi=u[WARM:].max(); r=np.clip(u/hi,0,1)**q; r[:WARM]=np.nan
        return r,dict(lo=lo,hi=hi,w=w[-1],sma=sma(c,N)[-1],q=q)
    lo=np.inf; hi=0.0
    for i in range(WARM,len(c)):
        if x[i]<lo: lo=x[i]; hi=((x[WARM:i+1]-lo)*w[WARM:i+1]).max()
        else: hi=max(hi,(x[i]-lo)*w[i])
        r[i]=min(max((x[i]-lo)*w[i]/hi,0),1)**q if hi>0 else np.nan
    return r,None
def commodity(c):
    x=np.log(c/sma(c,COMM['L']))+COMM['c']*np.minimum(0,np.log(c/sma(c,COMM['S'])))
    r=np.clip((x-COMM['lo'])/(COMM['hi']-COMM['lo']),0,1); r[:WARM]=np.nan; return r,x
if __name__=='__main__':
    D,C=loadraw('gold'); r,x=commodity(C); print('gold x quantile of lo/hi:',(x[1000:]<COMM['lo']).mean(),(x[1000:]<COMM['hi']).mean(),'gold now',r[-1],D[-1], 'at 2026-11-23',r[D.index('2026-11-23')],'2024-10-22',r[D.index('2024-10-22')])
    for a,cls in [('btc','btc'),('eth','crypto'),('sol','crypto'),('doge','crypto'),('spx','index'),('ndx','index'),('aapl','equity'),('nvda','equity'),('dxy','fx'),('silver','comm')]:
        D,C=loadraw(a)
        if cls=='comm': r,_=commodity(C); re=r
        else: r,_=ma_ext(D,C,**PARAMS[cls]); re,_=ma_ext(D,C,**PARAMS[cls],expanding=True)
        i=max(j for j,d in enumerate(D) if d<='2026-11-30')
        print(a,cls,D[i],'full %.3f expanding %.3f'%(r[i],re[i]))
