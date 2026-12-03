import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, json
from gold_data import *; from h_ma import sma
import gold_fit1 as gf
D,C=gold_patched(); yr=yearfrac(D); gf.yr=yr
L=np.log(C)
# precompute column masks for speed
cols=[]
for t0,t1,lo,hi in gf.OBS:
    m=np.where((yr>=t0-0.02)&(yr<=t1+0.02))[0]
    if len(m): cols.append((m[0],m[-1]+1,lo,hi))
def score(r):
    e=0;n=0
    for a,b,lo,hi in cols:
        seg=r[a:b]
        e+=abs(np.nanmin(seg)-lo)+abs(np.nanmax(seg)-hi); n+=2
    return e/n
if __name__=='__main__':
    res=[]
    Y={n:L-np.log(sma(C,n)) for n in [50,100,150,200,250,300,350,400,500,600,750,1000,1250,1500]}
    for n,y in Y.items():
        for a in [0.3,0.35,0.4,0.45,0.5,0.55,0.6]:
            for b in [0.75,1,1.25,1.5,1.75,2,2.26,2.5,3,3.5,4,5]:
                r=np.clip(a+b*y,0,1); res.append((score(r),n,a,b))
    res.sort()
    for x in res[:15]: print(x)
