import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np
from ladders import *
L=np.array(BTC24); r=L[:,0]; P=L[:,1]; m=(r>=0.1)&(r<1.0)
best=None
for d in range(15000,18800,50):
    for q in [0.4,0.45,0.5,0.55,0.6]:
        X=np.column_stack([(P[m]-d)**q,np.ones(m.sum())]); b=np.linalg.lstsq(X,r[m],rcond=None)[0]; e=abs(X@b-r[m]).max()
        if best is None or e<best[0]: best=(e,d,q,b)
print(best)
e,d,q,b=best
print('pred at rows:',[(float(rr),round(float(b[0]*(pp-d)**q+b[1]),4)) for rr,pp in L if pp>d][:8], 'r(1.0)',b[0]*(164844-d)**q+b[1])
# implied: (r - c)^2/k^2 = P - d  -> second differences
