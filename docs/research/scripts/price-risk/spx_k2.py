import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from spx_k import *
res=[]
T=np.arange(len(C))+1.0
for kind in ['ratio','log']:
  for n in [250,300,350,400]:
    M=sma(C2,n); x=C2/M if kind=='ratio' else np.log(C2/M)
    for k in [0,0.1,0.2,0.3,0.5]:
      w=(T/T[-1])**k
      u0=x*w if kind=='log' else None
      for lo in ([0.3,0.4,0.5,0.55,0.6,0.65,0.7] if kind=='ratio' else [-1.0,-0.7,-0.55,-0.45,-0.4,-0.35,-0.3]):
        for hi in ([1.25,1.3,1.35,1.4,1.5,1.7,2.0] if kind=='ratio' else [0.22,0.26,0.3,0.35,0.4,0.5,0.7]):
          for q in [0.75,1.0,1.25,1.5,2.0]:
            z=np.clip((x-lo)*w/(hi-lo),0,1); r=z**q
            res.append((chart(r,cols),qerr(r)[0],kind,n,k,lo,hi,q))
res.sort()
print('chartMAE quoteRMSE kind n k lo hi q')
for x in res[:12]: print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x))
b=res[0]; print([y for y in res if y[2]=='log'][0])
