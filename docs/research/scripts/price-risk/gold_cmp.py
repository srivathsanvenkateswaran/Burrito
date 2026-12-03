import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from gold_fit3 import *
def halfyear_table(series_dict):
    print('period  obs_lo obs_hi | '+' | '.join(series_dict))
    for h in np.arange(1980,2027,0.5):
        o=[(lo,hi) for t0,t1,lo,hi in gf.OBS if h<=t0<h+0.5]
        m=(yr>=h)&(yr<h+0.5)
        if not o or not m.any(): continue
        s='%.1f  %.2f %.2f  P %4.0f-%4.0f| '%(h,min(a for a,b in o),max(b for a,b in o),C[m].min(),C[m].max())
        for k,v in series_dict.items(): s+='%.2f %.2f | '%(np.nanmin(v[m]),np.nanmax(v[m]))
        print(s)
if __name__=='__main__':
    B=np.clip((L-np.log(sma(C,1250))-np.log(0.760))/0.8813,0,1)
    y250=L-np.log(sma(C,250)); y1000=L-np.log(sma(C,1000))
    halfyear_table({'B5y':B,'ln(P/sma250)':y250,'ln(P/sma1000)':y1000})
