import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_fit3 import *
import itertools
Dn={n:L-np.log(sma(C,n)) for n in [20,50,100,150,200,250,300,350,500,750,1000,1250,1500,1750,2000]}
i26=D.index('2026-11-23'); i24=D.index('2024-10-22')
sel=[(a,b,lo,hi) for a,b,lo,hi in cols if yr[a]>=2001]
def score2(r,cs=sel):
    e=0
    for a,b,lo,hi in cs:
        seg=r[a:b]; e+=abs(seg.min()-lo)+abs(seg.max()-hi)
    return e/(2*len(cs))
def tablecheck(f):
    # f(P, idx) -> risk for hypothetical price at date idx ; returns risk at table points
    t26=[(3055.51,0),(3258.15,.145),(3654.62,.404),(3916.75,.561),(4452.66,.85),(4756.92,.925),(5081.97,1.0)]
    t24=[(1450,0),(2350,.52),(2719.65,.688),(3100,.85),(3500,1.0)]
    o26=[f(p/1.0009,i26) for p,_ in t26]; o24=[f(p*(2759.8/2749.0) if False else p,i24) for p,_ in t24]
    return o26,o24
res=[]
for l in [750,1000,1250,1500,1750,2000]:
    for s in [20,50,100,200,250]:
        dl=Dn[l]; ds=Dn[s]
        for kind in ['lin','min0']:
            x2=ds if kind=='lin' else np.minimum(ds,0)
            for b in [0.8,0.9,1.0,1.1346,1.25,1.4]:
                for c in [0,0.3,0.6,0.9,1.1227,1.4,1.8]:
                    for a in [0.25,0.3,0.311,0.35,0.4,0.45,0.5]:
                        r=np.clip(a+b*dl+c*x2,0,1)
                        res.append((score2(r),l,s,kind,a,b,c))
res.sort()
for x in res[:12]: print(x)
print('specific G:',[ (round(score2(np.clip(0.311+1.1346*Dn[1250]+1.1227*np.minimum(Dn[s],0),0,1)),4),s) for s in [200,250]])
for sc,l,s,kind,a,b,c in res[:3]+[(0,1250,250,'min0',0.311,1.1346,1.1227)]:
    def f(P,ix):
        dl=np.log(P)-np.log(sma(C,l)[ix]); ds=np.log(P)-np.log(sma(C,s)[ix])
        x2=ds if kind=='lin' else min(ds,0)
        return float(np.clip(a+b*dl+c*x2,0,1))
    o26,o24=tablecheck(f); print((l,s,kind,a,b,c),'2026 tbl pred',np.round(o26,3),'want 0 .145 .404 .561 .85 .925 1 | 2024',np.round(o24,3),'want 0 .52 .688 .85 1')
