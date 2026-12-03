import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from fam import *
from gold_data import gold_patched
from ladders import GOLD26,GOLD24
D,C=gold_patched(); C=np.array(C)
s0=next(i for i,d in enumerate(D) if d>='1979-01-01')
dg=load_digit('gold',0.0); cols=make_cols(D,dg,pad=0.02)
cols91=[c for c in cols if yearfrac([D[c[0]]])[0]>=1986]
i26=D.index('2026-11-23'); i24=D.index('2024-10-22')
T=np.arange(len(C))-s0+1.0; T[T<1]=1
res=[]
for kind in ['ratio','log']:
  for n in [200,250,350,500,750,1000,1250]:
    M=sma(C,n); x=C/M if kind=='ratio' else np.log(C/M)
    for k in [-0.3,-0.15,0,0.15,0.3]:
      w=(T/T[-1])**k
      los=[0.5,0.6,0.65,0.7,0.75,0.8,0.85] if kind=='ratio' else [-0.6,-0.5,-0.4,-0.33,-0.27,-0.22,-0.17]
      his=[1.2,1.3,1.4,1.5,1.65,1.8,2.0,2.3] if kind=='ratio' else [0.15,0.2,0.26,0.33,0.4,0.5,0.6,0.75]
      for lo in los:
        for hi in his:
          for q in [0.6,0.8,1.0,1.25,1.5]:
            r=np.clip((x-lo)*w/(hi-lo),0,1)**q
            lad=[]
            for (L,ix,adj) in [(GOLD26,i26,1/1.0009),(GOLD24,i24,1.0)]:
                for rr,p in L[::3]:
                    xv=(p*adj/M[ix]) if kind=='ratio' else np.log(p*adj/M[ix]); lad.append(abs(np.clip((xv-lo)*w[ix]/(hi-lo),0,1)**q-rr))
            res.append((chart(r,cols91),chart(r,cols),np.mean(lad),kind,n,k,lo,hi,q))
res.sort()
print('chart86+ chartAll ladderMAE kind n k lo hi q')
for x in res[:10]: print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x))
res.sort(key=lambda x:x[0]+x[2]); print('best chart+ladder:'); [print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x)) for x in res[:6]]
