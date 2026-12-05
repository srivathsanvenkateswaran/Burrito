import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
from btc_cal import *
import json
t=np.arange(len(C))+1.0
def fam(n,k,off=0,mode='exp',num=None):
    y=(L if num is None else np.log(sma(C,num)))-np.log(sma(C,n))
    x=y*(t+off)**k
    if mode=='exp': mn=np.minimum.accumulate(x); mx=np.maximum.accumulate(x)
    else: mn=np.full(len(x),x.min()); mx=np.full(len(x),x.max())
    with np.errstate(all='ignore'): r=(x-mn)/(mx-mn)
    return r,x,mn,mx
res=[]
for n in range(200,460,20):
    for k in [0.3,0.35,0.395,0.45,0.5,0.55,0.6,0.7,0.8,0.9]:
        for off in [0,300,592]:
            for mode in ['exp','full']:
                res.append((evaluate(fam(n,k,off,mode)[0]),n,k,off,mode))
res.sort(); print('best P/SMA_n:'); [print(x) for x in res[:8]]
res2=[]
for num in [20,30,50,70]:
    for n in [250,300,350,400,500]:
        for k in [0,0.2,0.395,0.5,0.6,0.8]:
            for mode in ['exp','full']:
                res2.append((evaluate(fam(n,k,0,mode,num)[0]),num,n,k,mode))
res2.sort(); print('best SMA_num/SMA_n:'); [print(x) for x in res2[:6]]
def report(name,r,x=None,mn=None,mx=None,n=None,k=None,off=0):
    rm,rows=evaluate(r,True); print('==',name,'RMSE %.3f'%rm); print('  '+' | '.join('%s: %.2f→%.2f'%(a,b,c) for a,b,c in rows)); print('   bands% to 2026-06:',bands(r))
    if x is not None:
        i=idx(D,'2024-07-23'); ma=sma(C,n)[i]; p0=ma*np.exp(mn[i]/(t[i]+off)**k); p1=ma*np.exp(mx[i]/(t[i]+off)**k); print('   2024-07-23 zero-risk price %.0f (Ben: 17K), one-risk %.0f ; 2026-11-30: P0 %.0f P1 %.0f'%(p0,p1, sma(C,n)[-2]*np.exp(mn[-2]/(t[-2]+off)**k), sma(C,n)[-2]*np.exp(mx[-2]/(t[-2]+off)**k)))
b=res[0]; r,x,mn,mx=fam(b[1],b[2],b[3],b[4]); report('best %s'%str(b[1:]),r,x,mn,mx,b[1],b[2],b[3])
r,x,mn,mx=fam(374,0.395,0,'exp'); report('community 374/0.395 expanding',r,x,mn,mx,374,0.395,0)
r,x,mn,mx=fam(374,0.395,0,'full'); report('community 374/0.395 full',r,x,mn,mx,374,0.395,0)
r,x,mn,mx=fam(350,0,0,'full',50); report('50d/350d ratio full minmax',r)
# burrito current
try:
    m=json.load(open('data/metrics/btc/daily.json'))
    rows=m['rows'] if isinstance(m,dict) else m
    key=[k for k in rows[-1] if 'risk' in k.lower()]; print('burrito keys',key)
    mp={r_['date']:r_.get('risk') for r_ in rows}
    rb=np.array([mp.get(d,np.nan) if mp.get(d) is not None else np.nan for d in D],float); report('Burrito current fan risk',rb)
except Exception as e: print('burrito load fail',e)
