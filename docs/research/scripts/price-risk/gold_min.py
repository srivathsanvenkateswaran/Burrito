import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_k import D,C,cols,cols91,i26,i24,chart,sma,GOLD26,GOLD24
import numpy as np, itertools
LX={n:np.log(C/sma(C,n)) for n in [50,100,150,200,250,350,500,750,1000,1250,1500]}
LM={n:np.log(sma(C,n)) for n in LX}
def lad(f):
    e=[]
    for (L,ix,adj) in [(GOLD26,i26,1/1.0009),(GOLD24,i24,1.0)]:
        for rr,p in L[::2]: e.append(abs(f(np.log(p*adj),ix)-rr))
    return np.mean(e)
res=[]
for s in [100,150,200,250,350]:
  for l in [750,1000,1250,1500]:
    for loA in [-0.45,-0.38,-0.32,-0.26,-0.2]:
      for RA in [0.3,0.38,0.443,0.52,0.6]:
        for loB in [-0.45,-0.35,-0.274,-0.2,-0.1]:
          for RB in [0.6,0.75,0.8814,1.0]:
            A=(LX[s]-loA)/RA; B=(LX[l]-loB)/RB
            for comb in ['min','mean','meanclip']:
                if comb=='min': r=np.clip(np.minimum(A,B),0,1); f=lambda lp,ix: float(np.clip(min((lp-LM[s][ix]-loA)/RA,(lp-LM[l][ix]-loB)/RB),0,1))
                elif comb=='mean': r=np.clip((A+B)/2,0,1); f=lambda lp,ix: float(np.clip(((lp-LM[s][ix]-loA)/RA+(lp-LM[l][ix]-loB)/RB)/2,0,1))
                else: r=(np.clip(A,0,1)+np.clip(B,0,1))/2; f=lambda lp,ix: float((np.clip((lp-LM[s][ix]-loA)/RA,0,1)+np.clip((lp-LM[l][ix]-loB)/RB,0,1))/2)
                c=chart(r,cols91)
                if c<0.06: res.append((c+lad(f),c,lad(f),chart(r,cols),comb,s,l,loA,RA,loB,RB))
res.sort()
print('obj chart86 ladder chartAll comb s l loA RA loB RB')
for x in res[:10]: print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x))
for comb in ['min','mean','meanclip']:
    y=[x for x in res if x[4]==comb]
    if y: print(comb,'best chart:',tuple(round(float(v),3) if not isinstance(v,str) else v for v in sorted(y,key=lambda x:x[1])[0]))
