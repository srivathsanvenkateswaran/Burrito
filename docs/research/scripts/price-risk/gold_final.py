import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_fit3 import *
import warnings; warnings.simplefilter('ignore')
i26=D.index('2026-11-23'); i24=D.index('2024-10-22')
sel=[(a,b,lo,hi) for a,b,lo,hi in cols if yr[a]>=1991 and not (1998.9<yr[a]<2001.5)]
T26=[(3055.51,0),(3258.15,.145),(3654.62,.404),(3916.75,.561),(4452.66,.85),(4756.92,.925),(5081.97,1.0)]
T24=[(1450,0),(2350,.52),(2719.65,.688),(3100,.85),(3500,1.0)]
SM={n:sma(C,n) for n in [150,200,250,300,500,600,750,900,1000,1250]}
Dn={n:L-np.log(SM[n]) for n in SM}
res=[]
for l in [500,600,750,900,1000,1250]:
  for s in [150,200,250,300]:
    for b in np.arange(0.8,1.31,0.05):
      for c in np.arange(0.6,1.41,0.1):
        for a in np.arange(0.3,0.56,0.025):
          r=np.clip(a+b*Dn[l]+c*np.minimum(Dn[s],0),0,1)
          e=0
          for x,y,lo,hi in sel:
              seg=r[x:y]; e+=abs(seg.min()-lo)+abs(seg.max()-hi)
          e/=2*len(sel)
          te=[]
          for T,ix,adj in [(T26,i26,1/1.0009),(T24,i24,1.0)]:
              for p,want in T:
                  lp=np.log(p*adj); v=a+b*(lp-np.log(SM[l][ix]))+c*min(lp-np.log(SM[s][ix]),0); te.append(abs(np.clip(v,0,1)-want))
          res.append((e+np.mean(te),e,np.mean(te),l,s,round(a,3),round(b,2),round(c,1),np.round(te,2)))
res.sort(key=lambda x:x[0])
for x in res[:6]: print([float(round(v,3)) if not hasattr(v,"__len__") else list(map(float,v)) for v in x])
res.sort(key=lambda x:x[1]); print('best chart only:',res[0])
