import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, json, datetime as dt
from load import *; from h_ma import sma
D,C=load('gold'); C=np.array(C)
yr=np.array([ (dt.date.fromisoformat(d)-dt.date(1980,1,1)).days/365.25+1980 for d in D])
raw=json.load(open('gold_digit_raw.json'))
def col_obs():
    obs=[]
    for x,ymin,ymax,ymed in raw:
        t0=1980+(x-23.3-0.5)/11.67; t1=1980+(x-23.3+0.5)/11.67
        hi=(286-ymin)/269; lo=(286-ymax)/269
        obs.append((t0,t1,min(max(lo,0),1),min(max(hi,0),1)))
    return obs
OBS=col_obs()
def score(risk, pad=0.02, verbose=False):
    # risk: array aligned with D. compare monthly lo/hi (with +-pad years slop)
    e=[];rows=[]
    for t0,t1,lo,hi in OBS:
        m=(yr>=t0-pad)&(yr<=t1+pad)
        r=risk[m]; r=r[~np.isnan(r)]
        if len(r)==0: continue
        e.append(abs(r.min()-lo)); e.append(abs(r.max()-hi)); rows.append((t0,lo,hi,r.min(),r.max()))
    if verbose: return np.mean(e),rows
    return float(np.mean(e))
if __name__=='__main__':
    # print observed yearly summary
    for y in range(1980,2027):
        o=[(lo,hi) for t0,t1,lo,hi in OBS if y<=t0<y+1]
        if o: print(y,'lo %.2f hi %.2f mid %.2f'%(min(a for a,b in o),max(b for a,b in o),np.mean([(a+b)/2 for a,b in o])), 'px %.0f-%.0f'%(C[(yr>=y)&(yr<y+1)].min(),C[(yr>=y)&(yr<y+1)].max()))
