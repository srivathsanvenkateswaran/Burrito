import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_fit3 import *
i26=D.index('2026-11-23'); i24=D.index('2024-10-22')
def expnorm(x):
    mn=np.minimum.accumulate(x); mx=np.maximum.accumulate(x)
    with np.errstate(all='ignore'): r=(x-mn)/(mx-mn)
    return r,mn,mx
res=[]
for start in ['1978-01-03','1979-01-02','1979-07-02','1980-01-02']:
    s=D.index(start); Cs=C[s:]; Ls=L[s:]; t=np.arange(len(Cs))+1.0
    for n in [50,100,150,200,250,300,374,500,750,1000,1250]:
        y=Ls-np.log(sma(Cs,n))
        for k in [0,0.2,0.395,0.6,0.8,1.0,1.3,1.6,2.0]:
            for warm in [0,250]:
                x=y*t**k
                if warm: x[:warm]=x[warm]
                r,mn,mx=expnorm(x)
                full=np.full(len(C),0.5); full[s:]=np.nan_to_num(r,nan=0.5)
                ii=i26-s; jj=i24-s
                slope26=t[ii]**k/(mx[ii]-mn[ii]); slope24=t[jj]**k/(mx[jj]-mn[jj])
                res.append((score(full),start,n,k,warm,round(float(r[ii]),3),round(float(r[jj]),3),round(float(slope26),2),round(float(slope24),2)))
res.sort()
print('score start n k warm r26(0.404) r24(0.688) slope26(2.26/1.13) slope24(1.2)')
for x in res[:25]: print(x)
