import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, datetime as dt
from load import *
D,C=load('btc'); C=np.array(C); L=np.log(C)
dd=np.array([dt.date.fromisoformat(d).toordinal() for d in D])
def fv(asof,origin,form,target_date=None):
    i=idx(D,asof); o=dt.date.fromisoformat(origin).toordinal()
    t=(dd[:i+1]-o).astype(float); m=t>0
    X=np.log(t[m]) if form=='loglog' else np.sqrt(t[m])
    A=np.column_stack([X,np.ones(m.sum())]); beta=np.linalg.lstsq(A,L[:i+1][m],rcond=None)[0]
    tt=(dt.date.fromisoformat(target_date or asof).toordinal()-o)
    x=np.log(tt) if form=='loglog' else np.sqrt(tt)
    pred=A@beta; r2=1-((L[:i+1][m]-pred)**2).sum()/((L[:i+1][m]-L[:i+1][m].mean())**2).sum()
    return float(np.exp(beta[0]*x+beta[1])),beta,r2
print('targets: 2021-09-10 ~27.9k | 2022-01-25 ~33k | 2022-02-15 33.5-34k | FV at 2017-12-31 (fit as of 2022-01) ~4k')
for origin in ['2009-01-03','2009-10-05','2010-07-17','2010-08-17']:
    for form in ['loglog','sqrt']:
        a=fv('2021-09-10',origin,form)[0]; b=fv('2022-01-25',origin,form); c=fv('2022-02-15',origin,form)[0]; d=fv('2022-01-25',origin,form,'2017-12-31')[0]
        now=fv('2026-12-01',origin,form)
        print(origin,form,'%.0f %.0f %.0f | 2017: %.0f | R2 %.4f | beta %s | FV 2026-12-01: %.0f'%(a,b[0],c,d,b[2],np.round(b[1],4),now[0]))
