import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_cal import *
res=[]
t=np.arange(len(C))+1.0
for off in [0,400,570]:   # genesis-offset: 2010-08-18 is ~592 days after 2009-01-03 ; ITC data from 2010-07-17
  for n in [50,100,140,200,250,300,350,374,400,500,700,1000,1400]:
    y=L-np.log(sma(C,n))
    for k in [0,0.2,0.3,0.395,0.5,0.6,0.8,1.0]:
        x=y*(t+off)**k
        for mode in ['exp','full']:
            if mode=='exp':
                mn=np.minimum.accumulate(x); mx=np.maximum.accumulate(x)
            else: mn=x.min(); mx=x.max()
            with np.errstate(all='ignore'): r=(x-mn)/(mx-mn)
            res.append((evaluate(r),off,n,k,mode))
res.sort()
for x in res[:15]: print(x)
rm,rows=None,None
