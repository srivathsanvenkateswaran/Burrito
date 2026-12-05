import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_k import *
for n,k,q in [(350,0.80,0.52),(350,0.83,0.52),(350,0.85,0.52),(350,0.83,0.5),(350,0.85,0.53)]:
    r,lr,(p0,p1)=K(n,k,q,-560,'full'); re,_,_=K(n,k,q,-560,'exp')
    m=LAD[:,0]>=0.1
    hb=np.abs(bands(r)-np.array([2.34,12.5,14.73,22.5,21,17.3,6,2.5,1.3,0.2])).sum()/100
    print((n,k,q),'chart %.3f cal %.3f ladder %.4f hist %.3f P0 %.0f P1 %.0f | expanding: chart %.3f cal %.3f'%(chart(r),evaluate(r),abs(lr-LAD[:,0])[m].mean(),hb,p0,p1,chart(re),evaluate(re)))
r,lr,_=K(350,0.83,0.52,-560,'full'); rm,rows=evaluate(r,True); print(' | '.join('%s: %.3f→%.3f'%(a_,b_,c_) for a_,b_,c_ in rows))
for d in ['2026-10-30','2026-11-12','2026-11-13','2026-06-13','2022-06-18','2020-03-17','2015-02-11','2022-10-23']: print(d,round(float(r[idx(D,d)]),3),C[idx(D,d)])
M=sma(C,350); x=C/M; print('xmin',x.min(),D[int(np.argmin(x))],'umax date',D[int(np.argmax((x-x.min())*(days-560)**0.83))])
