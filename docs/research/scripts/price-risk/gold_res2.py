import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_fit3 import *
import warnings; warnings.simplefilter('ignore')
d1250=L-np.log(sma(C,1250)); d250=L-np.log(sma(C,250)); d750=L-np.log(sma(C,750))
G=np.clip(0.311+1.1346*d1250+1.1227*np.minimum(d250,0),0,1)
M=np.clip(0.45+1.0*d750+1.1227*np.minimum(d250,0),0,1)
print('year obs(lo hi mid) | G(1250) lo hi mid res | M(750) lo hi mid res | d750-d1250')
for h in range(1981,2027):
    o=[(lo,hi) for t0,t1,lo,hi in gf.OBS if h<=t0<h+1]; m=(yr>=h)&(yr<h+1)
    om=np.mean([(a+b)/2 for a,b in o])
    print('%d %.2f %.2f %.2f | %.2f %.2f %.2f %+.2f | %.2f %.2f %.2f %+.2f | %+.2f'%(h,min(a for a,b in o),max(b for a,b in o),om,G[m].min(),G[m].max(),G[m].mean(),om-G[m].mean(),M[m].min(),M[m].max(),M[m].mean(),om-M[m].mean(),(d750-d1250)[m].mean()))
