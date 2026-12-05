import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_fit3 import *
from gold_fit4 import rstd
import itertools
# column-level targets: mid of lo/hi ; features: mean over column window
tgt=[];win=[]
for a,b,lo,hi in cols:
    tgt.append(((lo+hi)/2,lo,hi)); win.append((a,b))
tgt=np.array(tgt)
def colmean(v): return np.array([np.nanmean(v[a:b]) for a,b in win])
ret=np.diff(L,prepend=L[0])
feats={}
for n in [20,50,100,200,250,350,500,750,1000,1250,1500,2000]:
    feats['d%d'%n]=L-np.log(sma(C,n))
vol={m:rstd(ret,m) for m in [100,250,500,1000,2000]}
mask=(tgt[:,0]>0.06)&(tgt[:,0]<0.94)&(np.array([yr[a] for a,b in win])>1986)
def fit(names,volm=None,p=1.0):
    X=[]
    for nm in names:
        v=feats[nm]
        if volm: v=v/(vol[volm]**p)
        X.append(colmean(v))
    X=np.column_stack(X+[np.ones(len(win))])
    ok=mask&~np.isnan(X).any(1)
    beta,res,rk,sv=np.linalg.lstsq(X[ok],tgt[ok,0],rcond=None)
    pred=X@beta
    rmse=np.sqrt(np.mean((pred[ok]-tgt[ok,0])**2))
    return rmse,beta
out=[]
names=list(feats)
for k in [1,2]:
    for combo in itertools.combinations(names,k):
        for volm in [None,250,1000,2000]:
            for p in ([1.0] if volm is None else [0.5,1.0]):
                rmse,beta=fit(combo,volm,p); out.append((rmse,combo,volm,p,np.round(beta,3)))
out.sort(key=lambda x:x[0])
for o in out[:25]: print(o)
