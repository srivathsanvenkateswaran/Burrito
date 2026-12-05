import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, warnings, json, itertools; warnings.simplefilter('ignore')
from load import *; from h_ma import sma
DASH={'btc':(58125.27,0.380),'eth':(1625.22,0.472),'xrp':(0.9251,0.272),'bnb':(546.24,0.295),'sol':(70.35,0.327),'trx':(0.2957,0.541),'doge':(0.05774,0.057),'link':(9.001,0.343),'spx':(7355.16,0.622),'dxy':(104.014,0.783),'gold':(3665.8*1.0009,0.399)}
def series(a):
    D,C=load(a); C=np.array(C); i=idx(D,'2026-11-30'); C=C[:i+1].copy(); C[-1]=DASH[a][0]; return D[:i+1],C
def twma(C,n=374,k=0.395,mode='exp'):
    t=np.arange(len(C))+1.0; x=(np.log(C)-np.log(sma(C,n)))*t**k
    mn,mx=(np.minimum.accumulate(x),np.maximum.accumulate(x)) if mode=='exp' else (x.min(),x.max())
    return ((x-mn)/(mx-mn))[-1]
def two(C,l=1000,s=200,c=1.2,qlo=0.01,qhi=0.99,k=0.0):
    t=np.arange(len(C))+1.0
    x=(np.log(C)-np.log(sma(C,l))+c*np.minimum(np.log(C)-np.log(sma(C,s)),0))*t**k
    xs=x[min(s,len(x)//4):]; lo,hi=np.quantile(xs,qlo),np.quantile(xs,qhi)
    return float(np.clip((x[-1]-lo)/(hi-lo),0,1))
def fan(a):
    try:
        m=json.load(open(R+'/../metrics/%s/daily.json'%a)); rows=m['rows'] if isinstance(m,dict) else m
        v=[q.get('risk') for q in rows if q['date']<='2026-11-30' and q.get('risk') is not None]; return v[-1]
    except Exception as e: return float('nan')
S={a:series(a) for a in DASH}
recipes={'tw374/.395 exp':lambda C:twma(C),'tw300/.55 full':lambda C:twma(C,300,0.55,'full'),'two 1000/200 q1-99':lambda C:two(C),'two 1000/200 minmax':lambda C:two(C,qlo=0,qhi=1),'two 750/250 c1.1 q1-99':lambda C:two(C,750,250,1.1),'two 1000/200 k.4 minmax':lambda C:two(C,k=0.4,qlo=0,qhi=1)}
print('asset  n_days  Ben | burrito-fan | '+' | '.join(recipes))
err={k:[] for k in recipes}; ferr=[]
for a,(p,want) in DASH.items():
    D,C=S[a]; row=[]
    for k,f in recipes.items():
        v=f(C); row.append(v); err[k].append(v-want)
    fv=fan(a); ferr.append(fv-want)
    print('%-5s %5d  %.3f | %.2f | '%(a,len(C),want,fv)+' | '.join('%.2f'%v for v in row))
print('MAE all: fan %.3f | '%np.nanmean(np.abs(ferr))+' | '.join('%.3f'%np.mean(np.abs(e)) for e in err.values()))
long=[0,8,9,10]
print('MAE long-history (btc,spx,dxy,gold): fan %.3f | '%np.nanmean(np.abs(np.array(ferr)[long]))+' | '.join('%.3f'%np.mean(np.abs(np.array(e)[long])) for e in err.values()))
