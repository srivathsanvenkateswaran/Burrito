import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from fam import *
from gold_data import gold_patched
import gold_k as G
DASH={'eth':(1625.22,0.472),'xrp':(0.9251,0.272),'bnb':(546.24,0.295),'sol':(70.35,0.327),'trx':(0.2957,0.541),'doge':(0.05774,0.057),'link':(9.001,0.343)}
def mm(C,n,k,q,warm=None,T=None):
    C=np.asarray(C,float); M=sma(C,n); x=C/M; T=np.arange(len(C))+1.0 if T is None else T; warm=n if warm is None else warm
    lo=x[warm:].min(); u=(x-lo)*T**k; return np.clip(u/u[warm:].max(),0,1)**q
S={}
for a,(p,w) in DASH.items():
    D,C=load(a); i=idx(D,'2026-11-30'); C=np.array(C[:i+1]); C[-1]=p; S[a]=C
print('--- alts dashboard MAE by (n,k,q,warm)')
out=[]
for n in [200,250,300,350,400]:
  for k in [0,0.2,0.4,0.83]:
    for q in [0.4,0.52,0.65,0.8,1.0]:
      for warm in [0,n]:
        v=[mm(S[a],n,k,q,warm)[-1] for a in DASH]; e=np.mean([abs(x-DASH[a][1]) for x,a in zip(v,DASH)]); out.append((e,n,k,q,warm,np.round(v,2)))
out.sort(key=lambda x:x[0])
for x in out[:8]: print(round(float(x[0]),3),x[1:5],x[5])
print('want',[DASH[a][1] for a in DASH])
print('--- gold min-max family: chart86+, chartAll, ladderMAE, now(0.399)')
D,C=G.D,G.C; out=[]
T=G.T
i30=D.index('2026-11-30')
for n in [250,350,500,750,1000]:
  for k in [-0.3,-0.15,0,0.1,0.2]:
    for q in [0.52,0.65,0.8,1.0,1.25,1.5]:
      for s0 in [G.s0,0]:
        Cs=C[s0:]; M=sma(Cs,n); x=Cs/M; Ts=np.arange(len(Cs))+1.0; lo=x[n:].min(); u=(x-lo)*Ts**k; hi=u[n:].max()
        r=np.full(len(C),np.nan); r[s0:]=np.clip(u/hi,0,1)**q
        lad=[]
        for (L,ix,adj) in [(G.GOLD26,G.i26,1/1.0009),(G.GOLD24,G.i24,1.0)]:
            for rr,p in L[::3]: lad.append(abs(np.clip((p*adj/M[ix-s0]-lo)*Ts[ix-s0]**k/hi,0,1)**q-rr))
        out.append((G.chart(np.nan_to_num(r,nan=0.5),G.cols91),G.chart(np.nan_to_num(r,nan=0.5),G.cols),np.mean(lad),n,k,q,s0,round(float(r[i30]),3)))
out.sort()
for x in out[:8]: print(tuple(round(float(v),3) for v in x))
print('--- DXY (0.783 @104.014):')
D2,C2=load('dxy'); i=idx(D2,'2026-11-30'); C2=np.array(C2[:i+1]); C2[-1]=104.014
for n in [250,350]:
    for k,q in [(0,1.0),(0.1,1.25),(0,1.25),(0,0.8),(0,0.52)]: print(n,k,q,round(float(mm(C2,n,k,q)[-1]),3))
