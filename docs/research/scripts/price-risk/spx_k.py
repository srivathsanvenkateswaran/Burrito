import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from fam import *
D,C=load('spx'); C=np.array(C)
dg=load_digit('spx',0.03); cols=make_cols(D,dg)
Q=[(('2009-02-20','2009-03-20','min'),0.10),(('2002-07-15','2002-07-31','min'),0.305),(('2002-09-25','2002-10-15','min'),0.244),(('2003-02-25','2003-03-15','min'),0.220),(('2020-03-16','2020-03-25','min'),0.29),('2020-04-09',0.51),(('2022-09-20','2022-10-20','min'),0.36),('2023-05-26',0.572),('2014-09-19',0.704),('2026-11-30',0.622)]
C2=C.copy(); C2[idx(D,'2026-11-30')]=7355.16
def qerr(r):
    e=[]
    for s,t in Q:
        if isinstance(s,str): v=r[idx(D,s)]
        else: seg=r[idx(D,s[0]):idx(D,s[1])+1]; v=seg.min() if s[2]=='min' else seg.max()
        e.append(v-t)
    return np.sqrt(np.mean(np.square(e))),e
res=[]
for kind in ['ratio','log']:
  for n in [150,200,250,300,350,500,750,1000]:
    for k in [0,0.2,0.4,0.6,0.85,1.0]:
      for q in [0.5,0.75,1.0,1.5]:
        for mode in ['full','exp']:
            r=risk(C2,n,k,q,kind,mode=mode,warm=n)
            res.append((chart(r,cols),qerr(r)[0],kind,n,k,q,mode))
res.sort()
print('chartMAE quoteRMSE kind n k q mode')
for x in res[:14]: print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x))
b=res[0]; r=risk(C2,b[3],b[4],b[5],b[2],mode=b[6],warm=b[3]); print(np.round(qerr(r)[1],2))
