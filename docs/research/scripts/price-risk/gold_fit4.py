import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np
from gold_fit3 import *
def rstd(x,m):
    x=np.asarray(x,float); c1=np.cumsum(np.insert(x,0,0)); c2=np.cumsum(np.insert(x*x,0,0)); out=np.full(len(x),np.nan)
    for i in range(len(x)):
        a=max(0,i-m+1); k=i+1-a
        if k<20: continue
        mu=(c1[i+1]-c1[a])/k; out[i]=np.sqrt(max((c2[i+1]-c2[a])/k-mu*mu,1e-12))
    return out
ret=np.diff(L,prepend=L[0])
res=[]
for n in [100,200,250,350,500,750,1000]:
    y=L-np.log(sma(C,n))
    for m in [250,500,1000,1500,2500,5000,100000]:
        for kind in ['dev','ret','rms']:
            if kind=='dev': s=rstd(y,m)
            elif kind=='ret': s=rstd(ret,m)*np.sqrt(n)
            else:
                c2=np.cumsum(np.insert(y*y,0,0)); s=np.array([np.sqrt((c2[i+1]-c2[max(0,i-m+1)])/(i+1-max(0,i-m+1))) for i in range(len(y))])
            z=y/s
            for a in [0.4,0.45,0.5,0.55]:
                for b in [0.1,0.15,0.2,0.25,0.3,0.35,0.4,0.5]:
                    r=np.clip(a+b*z,0,1); r[np.isnan(z)]=np.nan
                    res.append((score(np.where(np.isnan(r),0.5,r)),n,m,kind,a,b))
res.sort()
for x in res[:20]: print(x)
