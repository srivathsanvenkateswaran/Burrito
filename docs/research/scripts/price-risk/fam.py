import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, datetime as dt, warnings; warnings.simplefilter('ignore')
from load import *; from h_ma import sma
def yearfrac(D): return np.array([(dt.date.fromisoformat(d)-dt.date(1900,1,1)).days/365.25+1900 for d in D])
def load_digit(nm,shift=0.0):
    a=np.array([list(map(float,l.split(','))) for l in open(nm+'_itc_risk_digitised.csv').read().split('\n')[1:] if l]); a[:,:2]+=shift; return a
def make_cols(D,dg,pad=0.01,tmin=None,tmax=None):
    yr=yearfrac(D); cols=[]
    for t0,t1,lo,hi in dg:
        if tmin and t0<tmin: continue
        if tmax and t1>tmax: continue
        m=np.where((yr>=t0-pad)&(yr<=t1+pad))[0]
        if len(m): cols.append((m[0],m[-1]+1,max(lo,0),min(hi,1)))
    return cols
def chart(r,cols):
    e=0;n=0
    for a,b,lo,hi in cols:
        seg=r[a:b]
        if np.isnan(seg).all(): continue
        e+=abs(np.nanmin(seg)-lo)+abs(np.nanmax(seg)-hi); n+=2
    return e/n
def risk(C,n,k,q,kind='ratio',T=None,mode='full',warm=0,upto=None):
    C=np.asarray(C,float); M=sma(C,n); x=C/M if kind=='ratio' else np.log(C/M)
    if T is None: T=np.arange(len(C))+1.0
    e=len(C) if upto is None else upto+1
    if mode=='full': xmin=np.full(len(C),x[warm:e].min())
    else:
        xx=x.copy(); xx[:warm]=x[warm]; xmin=np.minimum.accumulate(xx)
    u=(x-xmin)*T**k
    if mode=='full': umax=np.full(len(C),u[warm:e].max())
    else:
        uu=u.copy(); uu[:warm]=0; umax=np.maximum.accumulate(uu)
    return np.clip(u/np.where(umax>0,umax,np.nan),0,1)**q
