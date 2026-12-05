import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, datetime as dt
from load import *
def weekly(a):
    D,C=load(a); wk={}
    for d,c in zip(D,C):
        y,w,_=dt.date.fromisoformat(d).isocalendar(); wk[(y,w)]=(d,c)
    return [v[0] for v in wk.values()],np.array([v[1] for v in wk.values()])
for a,date,p0,note in [('btc','2024-07-23',17000,'BTC ladder risk0 2024-07-23'),('gold','2024-10-22',1450,'gold ladder risk0 2024-10-22'),('gold','2026-11-23',3055.51,'gold ladder risk0 2026-11-23')]:
    D,W=weekly(a); i=max(k for k,d in enumerate(D) if d<=date)
    print(note,p0,'| 200W SMA weekly closes %.0f | 50W %.0f | 100W %.0f | 300W %.0f'%(W[i-199:i+1].mean(),W[i-49:i+1].mean(),W[i-99:i+1].mean(),W[max(0,i-299):i+1].mean()))
