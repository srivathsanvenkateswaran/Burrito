import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, warnings, json; warnings.simplefilter('ignore')
from load import *; from h_ma import sma
D,C=load('spx'); C=np.array(C); C[idx(D,'2026-11-30')]=7355.16; L=np.log(C)
CAL=[(('2009-02-20','2009-03-20','min'),0.10,'2009 low .10'),(('2002-07-15','2002-07-31','min'),0.305,'Jul 2002 .305'),(('2002-09-25','2002-10-15','min'),0.244,'Oct 2002 .244'),(('2003-02-25','2003-03-15','min'),0.220,'Mar 2003 .220'),
     (('2020-03-16','2020-03-25','min'),0.29,'Mar 2020 .29'),('2020-04-09',0.51,'Apr 2020 .51'),(('2021-04-01','2021-12-31','max'),0.87,'2021 .8-.9'),(('2022-09-20','2022-10-20','min'),0.36,'Oct 2022 .36'),('2023-05-26',0.572,'May 2023 .572'),('2026-11-30',0.622,'now .622')]
def val(r,spec):
    if isinstance(spec,str): return r[idx(D,spec)]
    a,b,k=spec; seg=r[idx(D,a):idx(D,b)+1]; return np.nanmin(seg) if k=='min' else np.nanmax(seg)
def ev(r,v=False):
    rows=[(n,t,float(val(r,s))) for s,t,n in CAL]; rm=np.sqrt(np.mean([(a-b)**2 for _,a,b in rows]))
    return (rm,rows) if v else rm
t=np.arange(len(C))+1.0
res=[]
for n in [100,200,250,300,374,500,750,1000]:
    y=L-np.log(sma(C,n))
    for k in [0,0.2,0.395,0.6,1.0]:
        x=y*t**k
        for mode in ['exp','full']:
            mn,mx=(np.minimum.accumulate(x),np.maximum.accumulate(x)) if mode=='exp' else (x.min(),x.max())
            res.append((ev((x-mn)/(mx-mn)),'tw-ma',n,k,mode))
Dn={n:L-np.log(sma(C,n)) for n in [50,100,200,250,500,750,1000,1250,1500,2000]}
for l in [500,750,1000,1250,1500,2000]:
    for s in [50,100,200,250]:
        for b in [0.5,0.75,1.0,1.25,1.5,2.0]:
            for c in [0,0.5,1.0,1.5,2.0]:
                for a in [0.3,0.35,0.4,0.45,0.5,0.55,0.6]:
                    res.append((ev(np.clip(a+b*Dn[l]+c*np.minimum(Dn[s],0),0,1)),'clip2',l,s,(a,b,c)))
res.sort()
for x in res[:6]: print(x)
print([x for x in res if x[1]=='tw-ma'][:4])
gold=(750,50,(0.45,1.0,1.1227)); r=np.clip(0.45+1.0*Dn[750]+1.1227*np.minimum(Dn[50],0),0,1); print('gold-chart params on SPX',ev(r,True))
b=res[0]
if b[1]=='clip2': r=np.clip(b[4][0]+b[4][1]*Dn[b[2]]+b[4][2]*np.minimum(Dn[b[3]],0),0,1); print(ev(r,True))
try:
    m=json.load(open(R+'/../metrics/spx/daily.json')); rows=m['rows'] if isinstance(m,dict) else m; mp={q['date']:q.get('risk') for q in rows}
    rb=np.array([mp.get(d) if mp.get(d) is not None else np.nan for d in D],float); print('burrito fan',ev(rb,True))
except Exception as e: print('no burrito',e)
# DXY
D2,C2=load('dxy'); C2=np.array(C2); L2=np.log(C2); i=idx(D2,'2026-11-30')
for l,s,a,b,c in [(750,50,0.45,1.0,1.1227)]+([(b[2],b[3])+b[4]] if b[1]=='clip2' else []):
    print('DXY clip2',(l,s,a,b,c),'-> %.3f (Ben 0.783)'%np.clip(a+b*(L2[i]-np.log(sma(C2,l)[i]))+c*min(L2[i]-np.log(sma(C2,s)[i]),0),0,1), 'dL %.3f'%(L2[i]-np.log(sma(C2,l)[i])))
