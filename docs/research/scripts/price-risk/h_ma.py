import sys,math; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from load import *
import numpy as np
def sma(c,n):
    c=np.asarray(c,float); cs=np.cumsum(np.insert(c,0,0)); out=np.full(len(c),np.nan)
    out[n-1:]=(cs[n:]-cs[:-n])/n
    # min_periods=1 style for early
    for i in range(min(n-1,len(c))): out[i]=cs[i+1]/(i+1)
    return out
def risk_ma(c,n,k,expanding=True,offset=0):
    c=np.asarray(c,float); t=np.arange(len(c))+1+offset
    x=(np.log(c)-np.log(sma(c,n)))*t**k
    if expanding:
        mn=np.minimum.accumulate(x); mx=np.maximum.accumulate(x)
    else:
        mn=np.full(len(c),x.min()); mx=np.full(len(c),x.max())
    with np.errstate(all='ignore'):
        r=(x-mn)/(mx-mn)
    return r,x,mn,mx
if __name__=='__main__':
    D,C=load('gold')
    i=idx(D,'2026-11-23'); j=idx(D,'2024-10-22')
    print('gold px',C[i],C[j])
    for start in ['1968-06-18','1975-01-02','1978-01-03']:
        s=idx(D,start)
        for n in [50,100,200,250,350,374,400,500,700,1000]:
            for k in [0,0.2,0.395,0.5,0.7,1.0]:
                r,x,mn,mx=risk_ma(C[s:],n,k)
                ii=i-s; t=ii+1
                slope=t**k/(mx[ii]-mn[ii])
                ma=sma(C[s:],n)[ii]
                p0=ma*math.exp(mn[ii]/t**k); p1=ma*math.exp(mx[ii]/t**k)
                print(start,n,k,'risk now %.3f (0.404) 2024-10 %.3f (0.688) slope %.2f (2.26) P0 %.0f (3056) P1 %.0f'%(r[ii],r[j-s],slope,p0,p1))
