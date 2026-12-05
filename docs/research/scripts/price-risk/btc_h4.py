import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_cal import *
import warnings; warnings.simplefilter('ignore')
t=np.arange(len(C))+1.0
BEN=np.array([2.34,12.5,14.73,22.5,21,17.3,6,2.5,1.3,0.2])
def dist_err(r): return np.abs(bands(r)-BEN).sum()/100
def boxcox(ratio,q): return np.log(ratio) if q==0 else (ratio**q-1)/q
def fam(n,k,q,off=0,mode='full',num=None,warm=0):
    ratio=(C if num is None else sma(C,num))/sma(C,n)
    x=boxcox(ratio,q)*(t+off)**k
    xs=x[warm:]
    if mode=='exp': mn=np.minimum.accumulate(xs); mx=np.maximum.accumulate(xs)
    else: mn=np.full(len(xs),xs.min()); mx=np.full(len(xs),xs.max())
    r=np.full(len(x),np.nan); r[warm:]=(xs-mn)/(mx-mn)
    return r
res=[]
for num in [None,7,20,50]:
  for n in [140,200,250,300,350,374,400,500,700]:
    for q in [0,0.25,0.5,0.75,1.0]:
      for k in [0,0.2,0.395,0.5,0.6,0.8,1.0,1.3]:
        for off in [0,592]:
          for mode in ['full','exp']:
            for warm in [0,365]:
              r=fam(n,k,q,off,mode,num,warm); e=evaluate(r); d=dist_err(r)
              if np.isnan(e): continue
              res.append((e+0.15*d,e,d,num,n,q,k,off,mode,warm))
res.sort()
print('obj rmse dist num n q k off mode warm')
for x in res[:12]: print(tuple(round(v,3) if isinstance(v,float) else v for v in x))
b=res[0]; r=fam(b[4],b[6],b[5],b[7],b[8],b[3],b[9]); rm,rows=evaluate(r,True); print(' | '.join('%s: %.2f→%.2f'%(a_,b_,c_) for a_,b_,c_ in rows)); print(bands(r),'ben',BEN)
np.save('btc_best_h4.npy',r)
