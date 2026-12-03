import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from fam import *
import spx_k as S
from gold_data import gold_patched
def fam2(C,n,k,q,plo,phi,warm=None,mode='full'):
    C=np.asarray(C,float); M=sma(C,n); x=C/M; T=np.arange(len(C))+1.0; warm=n if warm is None else warm
    if mode=='full':
        lo=np.quantile(x[warm:],plo); u=(x-lo)*(T/T[-1])**k; hi=np.quantile(u[warm:],phi)
        return np.clip(u/hi,0,1)**q
    r=np.full(len(C),np.nan)
    # expanding quantiles (slow but fine): recompute every 20 rows
    lo=hi=None
    for i in range(warm+250,len(C)):
        if lo is None or i%20==0:
            lo=np.quantile(x[warm:i+1],plo); uu=(x[warm:i+1]-lo)*(T[warm:i+1])**k; hi=np.quantile(uu,phi)
        r[i]=np.clip((x[i]-lo)*T[i]**k/hi,0,1)**q
    return r
print('--- SPX quantile rule: chart, quoteRMSE')
out=[]
for n in [250,300,350]:
  for k in [0,0.1,0.2,0.3]:
    for q in [0.8,1.0,1.25,1.5]:
      for plo in [0,0.001,0.005,0.01]:
        for phi in [0.99,0.995,0.998,0.999,1.0]:
            r=fam2(S.C2,n,k,q,plo,phi); out.append((S.chart(r,S.cols),S.qerr(r)[0],n,k,q,plo,phi))
out.sort()
for x in out[:8]: print(tuple(round(float(v),3) for v in x))
print('q=1 only:',[tuple(round(float(v),3) for v in x) for x in out if x[4]==1.0][:3])
bs=out[0]
r=fam2(S.C2,*[int(bs[2])]+list(bs[3:])); print('quotes err',np.round(S.qerr(r)[1],2),'now',round(float(r[idx(S.D,'2026-11-30')]),3))
re=fam2(S.C2,*[int(bs[2])]+list(bs[3:]),mode='exp'); print('expanding: chart %.3f quotes %.3f now %.3f'%(S.chart(np.nan_to_num(re,nan=0.5),[c for c in S.cols if c[0]>5000]),S.qerr(re)[0],re[idx(S.D,'2026-11-30')]))
