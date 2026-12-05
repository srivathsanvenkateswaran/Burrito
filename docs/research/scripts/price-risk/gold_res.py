import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_fit3 import *
from gold_fit4 import rstd
ret=np.diff(L,prepend=L[0])
m1=np.clip(0.435+1.0*(L-np.log(sma(C,750)))+0.9*(L-np.log(sma(C,50))),0,1)
print('period obs_lo obs_hi obs_mid | model lo hi | resid(mid) | P range | d250 d1250 | vol250(ann)')
v=rstd(ret,250)*np.sqrt(252)
d250=L-np.log(sma(C,250)); d1250=L-np.log(sma(C,1250))
for h in np.arange(1980,2027,1.0):
    o=[(lo,hi) for t0,t1,lo,hi in gf.OBS if h<=t0<h+1]
    m=(yr>=h)&(yr<h+1)
    om=np.mean([(a+b)/2 for a,b in o]); mm=np.nanmean(m1[m])
    print('%d  %.2f %.2f %.2f | %.2f %.2f %.2f | %+.2f | %4.0f-%4.0f | %+.2f %+.2f | %.2f'%(h,min(a for a,b in o),max(b for a,b in o),om,np.nanmin(m1[m]),np.nanmax(m1[m]),mm,om-mm,C[m].min(),C[m].max(),np.nanmean(d250[m]),np.nanmean(d1250[m]),np.nanmean(v[m])))
