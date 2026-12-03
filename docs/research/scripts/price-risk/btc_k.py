import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_j import *
from ladders import BTC24
import datetime as dt
LAD=np.array(BTC24)
g=dt.date(2009,1,3).toordinal(); days=np.array([dt.date.fromisoformat(d).toordinal()-g for d in D],float)
def K(n,k,q,off=0,mode='full',upto=None):
    M=sma(C,n); x=C/M; T=days+off
    if mode=='full':
        e=len(C) if upto is None else upto+1
        xmin=np.full(len(C),x[:e].min())
    else: xmin=np.minimum.accumulate(x)
    u=(x-xmin)*T**k
    umax=np.full(len(C),u[:(len(C) if upto is None else upto+1)].max()) if mode=='full' else np.maximum.accumulate(u)
    r=np.clip(u/umax,0,1)**q
    lx=LAD[:,1]/M[i24]; lr=np.clip((lx-xmin[i24])*T[i24]**k/umax[i24],0,1)**q
    return r,lr,(xmin[i24]*M[i24], (umax[i24]/T[i24]**k+xmin[i24])*M[i24])
if __name__=='__main__':
    res=[]
    for n in range(330,431,4):
        for k in [0.8,0.9,1.0,1.1,1.2]:
            for q in [0.48,0.5,0.52,0.55]:
                for off in [-300,0,300]:
                    for mode,upto in [('full',None),('full24',i24),('exp',None)]:
                        r,lr,(p0,p1)=K(n,k,q,off,'full' if mode!='exp' else 'exp',upto)
                        m=LAD[:,0]>=0.1
                        le=abs(lr-LAD[:,0])[m].mean(); c=chart(r); e=evaluate(r)
                        res.append((c+e+le,c,e,le,n,k,q,off,mode,round(p0),round(p1)))
    res.sort()
    print('obj chart cal ladder n k q off mode P0 P1   (ladder: 17050, 164844)')
    for x in res[:14]: print(tuple(round(float(v),3) if not isinstance(v,str) else v for v in x))
    b=res[0]; r,lr,_=K(b[4],b[5],b[6],b[7],'full' if b[8]!='exp' else 'exp',i24 if b[8]=='full24' else None)
    rm,rows=evaluate(r,True); print(' | '.join('%s: %.2f→%.2f'%(a_,b_,c_) for a_,b_,c_ in rows))
    BEN=np.array([2.34,12.5,14.73,22.5,21,17.3,6,2.5,1.3,0.2]); print(bands(r),BEN)
    print('ladder pred:',' '.join('%.2f→%.3f'%(a,b_) for a,b_ in zip(LAD[::4,0],lr[::4])))
