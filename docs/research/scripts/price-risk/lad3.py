import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np
from ladders import *
L=np.array(BTC24); r=L[:,0]; P=L[:,1]; m=(r>=0.1)&(r<1.0)
# also include the fiat grid points
G=np.array([(.499,56000),(.506,57000),(.513,58000),(.519,59000),(.525,60000),(.532,61000),(.538,62000),(.544,63000),(.550,64000),(.557,65000),(.563,66000),(.569,67000),(.574,68000),(.580,69000),(.586,70000)])
out=[]
for q in np.arange(0.40,0.72,0.02):
    best=None
    for d in range(9000,17000,100):
        # r = ((P-d)/S)^q -> r^(1/q) = (P-d)/S : linear regression through origin
        y=r[m]**(1/q); S=((P[m]-d)**2).sum()/((P[m]-d)*y).sum()
        pred=((P[m]-d)/S)**q; e=abs(pred-r[m]).max()
        if best is None or e<best[0]: best=(e,d,S)
    out.append((best[0],q,best[1],best[2]))
for o in sorted(out)[:6]: print('q=%.2f maxerr %.4f d=%d S=%.0f  r(18000)=%.4f (want ~0.0729) P1=%.0f'%(o[1],o[0],o[2],o[3],(max(18000-o[2],0)/o[3])**o[1],o[2]+o[3]))
