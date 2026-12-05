import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_cal import *
import warnings; warnings.simplefilter('ignore')
t=np.arange(len(C))+1.0
BEN=np.array([2.34,12.5,14.73,22.5,21,17.3,6,2.5,1.3,0.2])
SM={n:np.log(sma(C,n)) for n in [100,150,200,250,300,350,500,700,1000,1400]}
def two(l,s,c,k,mode,warm=0):
    x=(L-SM[l]+c*np.minimum(L-SM[s],0))*t**k
    if mode=='exp': mn=np.minimum.accumulate(x); mx=np.maximum.accumulate(x)
    else: mn=np.full(len(x),x[warm:].min()); mx=np.full(len(x),x[warm:].max())
    return np.clip((x-mn)/(mx-mn),0,1),x,mn,mx
res=[]
for l in [500,700,1000,1400]:
  for s in [100,150,200,250,350]:
    for c in [0,0.5,0.8,1.0,1.2,1.5,2.0]:
      for k in [0,0.2,0.4,0.6,0.8,1.0]:
        for mode in ['full','exp']:
          r=two(l,s,c,k,mode)[0]; e=evaluate(r); d=np.abs(bands(r)-BEN).sum()/100
          res.append((e,d,l,s,c,k,mode))
res.sort()
for x in res[:10]: print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x))
b=res[0]; r,x,mn,mx=two(*b[2:]); rm,rows=evaluate(r,True); print(' | '.join('%s: %.2f→%.2f'%(a_,b_,c_) for a_,b_,c_ in rows)); print(bands(r),BEN)
r,x,mn,mx=two(1000,200,1.2,0,'full'); rm,rows=evaluate(r,True); print('generic 1000/200/1.2 full: RMSE %.3f'%rm); print(' | '.join('%s: %.2f→%.2f'%(a_,b_,c_) for a_,b_,c_ in rows)); print(bands(r))
