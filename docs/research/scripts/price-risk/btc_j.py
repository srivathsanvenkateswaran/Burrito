import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_cal import *
import warnings; warnings.simplefilter('ignore')
import datetime as dt
CAL.append(('2026-11-12',0.434,2,'dash 11-12')); CAL.append(('2024-07-23',0.572,3,'ladder now'))
yrf=np.array([(dt.date.fromisoformat(d)-dt.date(2010,1,1)).days/365.25+2010 for d in D])
dg=np.array([list(map(float,l.split(','))) for l in open('btc_itc_risk_digitised.csv').read().split('\n')[1:] if l]); dg[:,:2]+=0.172
cols=[]
for t0,t1,lo,hi in dg:
    m=np.where((yrf>=t0-0.01)&(yrf<=t1+0.01))[0]
    if len(m): cols.append((m[0],m[-1]+1,max(lo,0),min(hi,1)))
def chart(r):
    e=0;n=0
    for a,b,lo,hi in cols:
        seg=r[a:b]
        if np.isnan(seg).all(): continue
        e+=abs(np.nanmin(seg)-lo)+abs(np.nanmax(seg)-hi); n+=2
    return e/n
i24=idx(D,'2024-07-23')
if __name__=='__main__':
    print('n  lo  R | chart MAE | cal RMSE')
    for n in [100,140,200,250,300,350,374,400,500,600,700,1000,1400]:
        M=sma(C,n); lo=16300/M[i24]; Rg=139580/M[i24]
        r=np.clip(-0.033+np.sqrt(np.maximum(C/M-lo,0)/Rg),0,1)
        print(n,round(lo,3),round(Rg,3),'|',round(chart(r),3),'|',round(evaluate(r),3))
