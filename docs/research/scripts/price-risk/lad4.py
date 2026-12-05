import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np
from ladders import *
L=np.array(BTC24); r=L[:,0]; P=L[:,1]; m=(r>=0.1)&(r<=1.0)
G=np.array([(.499,56000),(.506,57000),(.513,58000),(.519,59000),(.525,60000),(.532,61000),(.538,62000),(.544,63000),(.550,64000),(.557,65000),(.563,66000),(.569,67000),(.574,68000),(.580,69000),(.586,70000)])
rr=np.concatenate([r[m],G[:,0]]); PP=np.concatenate([P[m],G[:,1]])
best=[]
for P1 in [164844,165000,164500]:
  for q in np.arange(0.48,0.56,0.0025):
    for d in range(16000,17600,25):
        pred=(np.maximum(PP-d,0)/(P1-d))**q; best.append((abs(pred-rr).max(),np.sqrt(((pred-rr)**2).mean()),q,d,P1))
best.sort()
for b in best[:5]: print('maxerr %.4f rms %.4f q=%.4f d=%d P1=%d  r(18000)=%.4f r(17000)=%.4f'%(b+( (max(18000-b[3],0)/(b[4]-b[3]))**b[2],(max(17000-b[3],0)/(b[4]-b[3]))**b[2])))
