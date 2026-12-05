import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_k import *
res=[]
for n in [336,343,350,357,364,374]:
    for k in [0.6,0.7,0.75,0.8,0.85,0.9,0.95,1.0]:
        for q in [0.5,0.51,0.52,0.53,0.54]:
            for off in [-560,-500,-400,-300,-200,-100,0]:
                r,lr,(p0,p1)=K(n,k,q,off,'full')
                m=LAD[:,0]>=0.1; le=abs(lr-LAD[:,0])[m].mean(); c=chart(r); e=evaluate(r)
                hb=np.abs(bands(r)-np.array([2.34,12.5,14.73,22.5,21,17.3,6,2.5,1.3,0.2])).sum()/100
                res.append((c+e+le+0.2*hb,c,e,le,hb,n,k,q,off,round(p0),round(p1)))
res.sort()
print('obj chart cal ladder hist n k q off P0 P1')
for x in res[:12]: print(tuple(round(float(v),3) for v in x))
print('index-from-data-start (off=-560):'); [print(tuple(round(float(v),3) for v in x)) for x in [y for y in res if y[8]==-560][:4]]
print('genesis (off=0):'); [print(tuple(round(float(v),3) for v in x)) for x in [y for y in res if y[8]==0][:4]]
# expanding variant of the best
b=res[0]
for mode in ['full','exp']:
    r,lr,_=K(int(b[5]),b[6],b[7],b[8],mode); print(mode,'chart %.3f cal %.3f'%(chart(r),evaluate(r)), 'now %.3f'%r[idx(D,'2026-11-30')])
