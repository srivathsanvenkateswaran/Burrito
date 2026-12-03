import json, math, sys
D='data/metrics/onchain-btc.json'
rows=json.load(open(D))['rows']
dates=[r['date'] for r in rows]
idx={d:i for i,d in enumerate(dates)}
# ITC dashboard (Kx7sy1Evczk ~01:55, recorded ~2026-11-29): current,1M,1Y,4Y
T=['2026-11-29','2026-10-29','2025-11-29','2022-11-29']
ITC={'mvrv':[.240,.412,.483,.093],'mvrvZ':[.146,.267,.343,.063],'puell':[.432,.592,.446,.151],
     'mctc':[.031,.221,.421,.000],'fees':[0,0,0,.156]}
def ser(k):
    if k=='feesBtc': return [ (r['feesUsd']/r['price']) if r.get('feesUsd') and r.get('price') else None for r in rows]
    if k=='feesUsd': return [r.get('feesUsd') for r in rows]
    if k=='minerRevBtc': return [ (r['minerRev']/r['price']) if r.get('minerRev') and r.get('price') else None for r in rows]
    if k=='feeShare': return [ (r['feesUsd']/r['minerRev']) if r.get('feesUsd') and r.get('minerRev') else None for r in rows]
    return [r.get(k) for r in rows]
def sma(v,n):
    out=[None]*len(v); s=0; q=[]
    for i,x in enumerate(v):
        q.append(x)
        if len(q)>n: q.pop(0)
        if len(q)==n and all(y is not None for y in q): out[i]=sum(q)/n
    return out
def mm(v,log=False,start=None,expanding=False):
    f=(lambda x: math.log(x)) if log else (lambda x:x)
    vals=[(i,f(x)) for i,x in enumerate(v) if x is not None and (not log or x>0) and (start is None or dates[i]>=start)]
    out=[None]*len(v)
    if expanding:
        lo=hi=None
        for i,x in vals:
            lo=x if lo is None else min(lo,x); hi=x if hi is None else max(hi,x)
            out[i]=(x-lo)/(hi-lo) if hi>lo else None
        return out
    lo=min(x for _,x in vals); hi=max(x for _,x in vals)
    for i,x in vals: out[i]=(x-lo)/(hi-lo)
    return out
def show(name,v,target):
    got=[v[idx[d]] if d in idx and v[idx[d]] is not None else float('nan') for d in T]
    err=sum(abs(a-b) for a,b in zip(got,target))/4
    print(f"  {name:38s} " + ' '.join(f"{g:6.3f}" for g in got) + f"   MAE {err:.3f}")
for k,tgt in ITC.items():
    print(k, 'ITC', tgt)
    bases={'mvrv':['mvrv'],'mvrvZ':['mvrvZ'],'puell':['puell'],'mctc':['mctc'],'fees':['feesUsd','feesBtc','feeShare']}[k]
    for b in bases:
        v=ser(b)
        for sm in [1,7,30]:
            vv=v if sm==1 else sma(v,sm)
            for log in [False,True]:
                if log and b=='mvrvZ': continue
                for st in [None,'2011-01-01','2012-01-01']:
                    for ex in [False,True]:
                        show(f"{b} sma{sm} log={log} from={st} exp={ex}", mm(vv,log,st,ex), tgt)
