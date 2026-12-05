import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_j import *
from ladders import BTC24
LAD=np.array(BTC24); t=np.arange(len(C))+1.0
def model(n,k,q,kind,mode,off=0,warm=0):
    M=sma(C,n); base={'ratio':C/M,'ratio1':C/M-1,'log':np.log(C/M)}[kind]
    w=(t+off)**k; u=base*w
    us=u.copy(); us[:warm]=u[warm]
    if mode=='exp': mn=np.minimum.accumulate(us); mx=np.maximum.accumulate(us)
    else: mn=np.full(len(u),us.min()); mx=np.full(len(u),us.max())
    z=np.clip((u-mn)/(mx-mn),0,1); r=z**q
    # ladder
    P=LAD[:,1]; bl={'ratio':P/M[i24],'ratio1':P/M[i24]-1,'log':np.log(P/M[i24])}[kind]*w[i24]
    lr=np.clip((bl-mn[i24])/(mx[i24]-mn[i24]),0,1)**q
    return r,abs(lr-LAD[:,0]).mean(),abs(lr-LAD[:,0]).max()
res=[]
for kind in ['ratio','ratio1','log']:
  for n in [300,350,374,400,450,500]:
    for k in [0,0.2,0.3,0.395,0.5,0.6,0.8,1.0]:
      for q in [0.4,0.5,0.6,0.75,1.0]:
        for mode in ['exp','full']:
          for off in [0,592]:
            r,lm,lx=model(n,k,q,kind,mode,off)
            c=chart(r); e=evaluate(r)
            res.append((c+e+lm,c,e,lm,lx,kind,n,k,q,mode,off))
res.sort()
print('obj chartMAE calRMSE ladMAE ladMax kind n k q mode off')
for x in res[:15]: print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x))
for kind in ['ratio','ratio1','log']:
    b=[x for x in res if x[5]==kind][0]; print('best',kind,tuple(round(float(v),3) if not isinstance(v,str) else v for v in b))
