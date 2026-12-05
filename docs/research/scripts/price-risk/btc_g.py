import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_cal import *
import itertools, warnings; warnings.simplefilter('ignore')
t=np.arange(len(C))+1.0
Dn={n:L-np.log(sma(C,n)) for n in [50,100,140,200,250,300,350,400,500,700,1000,1400]}
i24=idx(D,'2024-07-23')
def model(l,s,k,off,b,c,a,kind):
    w=((t+off)/(t[-1]+off))**k
    x2=np.minimum(Dn[s],0) if kind=='min0' else Dn[s]
    return np.clip(a+(b*Dn[l]+c*x2)*w,0,1)
def p0(l,s,k,off,b,c,a,kind,i=i24):
    # solve risk=0 by bisection on hypothetical price
    w=((t[i]+off)/(t[-1]+off))**k; ml=np.log(sma(C,l)[i]); ms=np.log(sma(C,s)[i])
    lo,hi=np.log(1000),np.log(C[i])
    for _ in range(40):
        m=(lo+hi)/2; x2=min(m-ms,0) if kind=='min0' else m-ms
        v=a+(b*(m-ml)+c*x2)*w
        if v>0: hi=m
        else: lo=m
    return np.exp(hi)
res=[]
for l in [350,500,700,1000,1400]:
  for s in [50,100,140,200,250,350]:
    if s>=l: continue
    for kind in ['min0','lin']:
      for k in [0,0.3,0.6,1.0,1.5]:
        for off in [0,592]:
          for b in [0.15,0.25,0.35,0.5,0.7]:
            for c in [0,0.15,0.3,0.5,0.8,1.2]:
              for a in [0.25,0.3,0.35,0.4,0.45,0.5]:
                r=model(l,s,k,off,b,c,a,kind); res.append((evaluate(r),l,s,k,off,b,c,a,kind))
res.sort()
for x in res[:10]:
    print(x, 'P0@2024-07: %.0f'%p0(*x[1:]))
b=res[0]; r=model(*b[1:]); rm,rows=evaluate(r,True); print(' | '.join('%s: %.2f→%.2f'%(a_,b_,c_) for a_,b_,c_ in rows)); print(bands(r))
