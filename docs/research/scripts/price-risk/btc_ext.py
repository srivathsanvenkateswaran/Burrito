import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_cal import *
import datetime as dt
g=dt.date(2009,1,3).toordinal()
days=np.array([dt.date.fromisoformat(d).toordinal()-g for d in D],float)
EV=[('2011-06 top','2011-05-25','2011-06-20','max',0.86),('2011-11 low','2011-10-15','2011-12-10','min',0.03),('2013-04 top','2013-04-01','2013-04-15','max',1.0),('2013-11 top','2013-11-20','2013-12-10','max',0.92),('2015-01 low','2015-01-05','2015-01-25','min',0.0),('2015-08 low','2015-08-15','2015-08-30','min',0.14),('2017-12 top','2017-12-10','2017-12-22','max',1.0),('2018-12 low','2018-12-05','2018-12-20','min',0.10),('2019-06 top','2019-06-20','2019-07-12','max',0.62),('2020-03 low','2020-03-10','2020-03-20','min',0.135),('2021 top','2021-01-01','2021-04-20','max',0.93),('2022-06 low','2022-06-10','2022-07-05','min',0.14),('2022-11','2022-11-30','2022-11-30','min',0.234),('2024-07-23','2024-07-23','2024-07-23','max',0.572),('2025-11-30','2025-11-30','2025-11-30','max',0.412),('2026-11-30','2026-11-30','2026-11-30','max',0.381)]
for n in [350,374,400]:
    M=sma(C,n); x=C/M
    print('n=%d'%n)
    for name,a,b,k,r in EV:
        i0,i1=idx(D,a),idx(D,b); seg=x[i0:i1+1]; j=i0+(np.argmax(seg) if k=='max' else np.argmin(seg))
        z=r**(1/0.52)
        print('  %-12s %s ratio %.3f days %d  Ben r %.3f z %.3f'%(name,D[j],x[j],days[j],r,z))
