import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np
from load import *; from h_ma import sma
D,C=load('btc'); C=np.array(C); C[idx(D,'2026-11-30')]=58125.27; print('2026-11-30 set to 58125.27 (dashboard)') if __name__=='__main__' else None; L=np.log(C)
# (date or (d0,d1,'min'/'max'), target, weight, note)
CAL=[
 (('2015-01-05','2015-01-20','min'),0.02,1,'Jan 2015 ~0'),
 (('2018-12-07','2018-12-20','min'),0.10,1,'Dec 2018 ~0.1'),
 (('2019-06-20','2019-07-12','max'),0.62,1,'2019 peak 0.6-0.65'),
 (('2020-03-10','2020-03-20','min'),0.135,1,'Mar 2020 0.135'),
 ('2020-09-06',0.44,1,'Sep 2020 mid .4-.5'),
 ('2020-11-23',0.61,1,'18.3k >0.6'),
 (('2021-03-10','2021-04-16','max'),0.94,1,'2021 peak .94'),
 (('2021-07-15','2021-07-22','min'),0.37,0.5,'Jul 2021 <0.4'),
 ('2022-11-30',0.234,2,'dash 4Y'),
 ('2023-12-08',0.61,1,'just above .6'),
 ('2025-11-30',0.412,2,'dash 1Y'),
 ('2026-06-13',0.25,0.5,'0.2-0.3 band'),
 ('2026-10-30',0.473,2,'dash 1M'),
 ('2026-11-30',0.381,2,'dash now'),
 (('2017-12-10','2017-12-20','max'),0.95,0.5,'2017 top >0.9'),
 (('2013-11-25','2013-12-06','max'),0.95,0.5,'2013 top >0.9'),
 (('2011-06-01','2011-06-12','max'),0.92,0.3,'2011 top >0.8'),
]
def val(r,spec):
    if isinstance(spec,str): return r[idx(D,spec)]
    a,b,k=spec; seg=r[idx(D,a):idx(D,b)+1]
    return np.nanmin(seg) if k=='min' else np.nanmax(seg)
def evaluate(r,verbose=False):
    e=0;w=0;rows=[]
    for spec,t,wt,note in CAL:
        v=val(r,spec); e+=wt*(v-t)**2; w+=wt; rows.append((note,t,round(float(v),3)))
    rm=(e/w)**.5
    return (rm,rows) if verbose else rm
def bands(r):
    h=np.histogram(r[~np.isnan(r)][:idx(D,'2026-06-14')],bins=np.linspace(0,1,11))[0]; return np.round(100*h/h.sum(),1)
if __name__=='__main__':
    for spec,t,wt,note in CAL:
        if isinstance(spec,str): print(spec,C[idx(D,spec)],note)
    print('2024-07-23',C[idx(D,'2024-07-23')])
