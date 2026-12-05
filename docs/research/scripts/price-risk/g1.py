import sys,math; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from load import *; from h_ma import sma
import numpy as np, datetime as dt
D,C=load('gold'); i=idx(D,'2026-11-23'); C=np.array(C)
targets={'kink':4452.66,'zero':3055.51,'one':5081.97,'lin1':4757.3}
cands={}
for n in list(range(5,60))+list(range(60,1500,5)):
    m=sma(C,n); cands['sma%d'%n]=m[i]; cands['maxsma%d'%n]=np.nanmax(m[:i+1])
    cands['min1y_sma%d'%n]=np.nanmin(m[i-250:i+1])
# weekly closes
wk={}; mo={}
for d,c in zip(D[:i+1],C[:i+1]):
    y,w,_=dt.date.fromisoformat(d).isocalendar(); wk[(y,w)]=c; mo[d[:7]]=c
W=np.array(list(wk.values())); M=np.array(list(mo.values()))
cands['wk_ath']=W.max(); cands['mo_ath']=M.max()
for n in range(4,320,1):
    cands['wsma%d'%n]=W[-n:].mean(); cands['maxwsma%d'%n]=max(W[k-n:k].mean() for k in range(len(W)-600,len(W)+1))
for n in range(3,80): cands['msma%d'%n]=M[-n:].mean()
for n in [20,50,100,250,500]: cands['min%d'%n]=C[i-n+1:i+1].min(); cands['max%d'%n]=C[i-n+1:i+1].max()
for tn,tv in targets.items():
    best=sorted(cands.items(), key=lambda kv: abs(math.log(kv[1]/tv)))[:12]
    print(tn,tv,[(k,round(v,1)) for k,v in best])
print(M[-14:])
