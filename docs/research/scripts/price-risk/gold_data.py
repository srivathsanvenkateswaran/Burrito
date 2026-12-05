import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, json, datetime as dt, math
from load import *
def gold_patched():
    D,C=load('gold')
    mo={r['month']:r['close'] for r in json.load(open(R+'/gold/monthly-history.json'))['rows']}
    # gap: after 1998-12-30 until first 2000 date
    i=max(k for k,d in enumerate(D) if d<'1999-01-01'); j=i+1
    d0=dt.date.fromisoformat(D[i]); d1=dt.date.fromisoformat(D[j])
    # anchor points: month-end closes
    anchors=[(d0,C[i])]
    y,m=1999,1
    while (y,m)<(d1.year,d1.month):
        k='%04d-%02d'%(y,m)
        nm=dt.date(y+(m==12),(m%12)+1,1)-dt.timedelta(days=1)
        if k in mo and nm<d1: anchors.append((nm,mo[k]))
        m+=1
        if m==13: y+=1;m=1
    anchors.append((d1,C[j]))
    newD=[];newC=[]
    d=d0+dt.timedelta(days=1)
    while d<d1:
        if d.weekday()<5:
            for (a,pa),(b,pb) in zip(anchors,anchors[1:]):
                if a<=d<=b:
                    f=(d-a).days/max((b-a).days,1); newD.append(d.isoformat()); newC.append(math.exp(math.log(pa)*(1-f)+math.log(pb)*f)); break
        d+=dt.timedelta(days=1)
    D2=D[:j]+newD+D[j:]; C2=C[:j]+newC+C[j:]
    return D2,np.array(C2)
def yearfrac(D): return np.array([(dt.date.fromisoformat(d)-dt.date(1980,1,1)).days/365.25+1980 for d in D])
if __name__=='__main__':
    D,C=gold_patched(); print(len(D)); i=D.index('1998-12-30'); print(list(zip(D[i:i+3],C[i:i+3]))); k=D.index('2000-08-30'); print(list(zip(D[k-3:k+2],C[k-3:k+2])))
