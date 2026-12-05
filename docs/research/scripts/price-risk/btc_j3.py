import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_j import *
t=np.arange(len(C))+1.0
def J(n,k,off,c=-0.033,d=16300.0,S=139580.0):
    M=sma(C,n); tau=((t+off)/(t[i24]+off))**k
    return np.clip(c+np.sqrt(np.maximum(C/M*tau-d/M[i24],0)/(S/M[i24])),0,1)
res=[]
for n in range(300,461,10):
    for k in [0.6,0.7,0.8,0.9,1.0,1.1,1.2,1.35,1.5]:
        for off in [0,200,400,592,800,1200]:
            r=J(n,k,off); res.append((chart(r)+evaluate(r),chart(r),evaluate(r),n,k,off))
res.sort()
print('obj chart cal n k off')
for x in res[:12]: print(tuple(round(float(v),3) for v in x))
b=res[0]; r=J(*b[3:]); rm,rows=evaluate(r,True); print(' | '.join('%s: %.2f→%.2f'%(a_,b_,c_) for a_,b_,c_ in rows))
BEN=np.array([2.34,12.5,14.73,22.5,21,17.3,6,2.5,1.3,0.2]); print(bands(r),BEN)
print('per-year chart resid:')
import collections
by=collections.defaultdict(list)
for a,b_,lo,hi in cols:
    seg=r[a:b_]; by[int(yrf[a])].append(((np.nanmin(seg)+np.nanmax(seg))/2-(lo+hi)/2))
print(' '.join('%d:%+.2f'%(y,np.mean(v)) for y,v in sorted(by.items())))
