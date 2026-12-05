import json,math
oc=[r for r in json.load(open('data/metrics/onchain-btc.json'))['rows']]
# mvrvZ with std of mcap
cm=json.load(open('data/raw/onchain/btc.json'))['rows']
s=s2=0;n=0;Z={}
for r in cm:
  m=r.get('CapMrktCurUSD');v=r.get('CapMVRVCur')
  if m and v:
    s+=m;s2+=m*m;n+=1;sd=math.sqrt(max(s2/n-(s/n)**2,0)); Z[r['date']]=(m-m/v)/sd if sd>0 else None
dates=[r['date'] for r in oc]
def ser(f): return [f(r) for r in oc]
def tmean(v,w):
  out=[None]*len(v);acc=0;q=[]
  for i,x in enumerate(v):
    q.append(x)
    if len(q)>w: q.pop(0)
    if len(q)==w and all(y is not None for y in q): out[i]=sum(q)/w
  return out
fees=ser(lambda r:r.get('feesUsd'))
fees7=tmean(fees,7); fees730=tmean(fees,730)
mctc=ser(lambda r:r.get('mctc')); mctc365=tmean(mctc,365)
inputs={
 'mvrv':ser(lambda r:r.get('mvrv')),
 'mvrvZm':[Z.get(d) for d in dates],
 'puell':ser(lambda r:r.get('puell')),
 'mctc':[a/b if a and b else None for a,b in zip(mctc,mctc365)],
 'fees':[a/b if a and b else None for a,b in zip(fees7,fees730)],
 'mctcRaw':mctc,
}
START='2011-07-18'
def minmax(v,log=True,start=START):
  vals=[(math.log(x) if log else x) for d,x in zip(dates,v) if x is not None and d>=start and (x>0 or not log)]
  lo,hi=min(vals),max(vals)
  return [None if x is None or (log and x<=0) else ((math.log(x) if log else x)-lo)/(hi-lo) for x in v]
def expct(v,start=START,minh=365):
  import bisect
  srt=[];out=[]
  for d,x in zip(dates,v):
    if x is None: out.append(None); continue
    o=None
    if len(srt)>=minh:
      lo=bisect.bisect_left(srt,x);hi=bisect.bisect_right(srt,x);o=(lo+(hi-lo)/2)/len(srt)
    bisect.insort(srt,x); out.append(o)
  return out
def fullpct(v):
  vals=sorted(x for x in v if x is not None)
  import bisect
  return [None if x is None else bisect.bisect_left(vals,x)/len(vals) for x in v]
refs={'2025-05-03':0.483,'2019-05-01':0.251,'2026-09-14':0.284,'2018-12-15':0.015,'2021-02-21':0.90,'2021-11-09':0.69,'2022-11-21':0.08,'2024-03-13':0.64,'2026-11-18':0.188}
def report(name,norms,keys):
  comp=[]
  for i in range(len(dates)):
    v=[norms[k][i] for k in keys if norms[k][i] is not None]
    comp.append(sum(v)/len(v) if len(v)==len(keys) else None)
  idx={d:i for i,d in enumerate(dates)}
  err=[(d,round(comp[idx[d]],3) if comp[idx[d]] is not None else None,t) for d,t in refs.items()]
  print(name, err)
keys5=['mvrv','mvrvZm','puell','mctc','fees']
report('expanding pct (Burrito-like, Z fixed)',{k:expct(inputs[k]) for k in keys5},keys5)
report('full-history pct',{k:fullpct(inputs[k]) for k in keys5},keys5)
report('minmax log',{k:minmax(inputs[k]) for k in ['mvrv','puell','mctc','fees']} | {'mvrvZm':minmax(inputs['mvrvZm'],log=False)},keys5)
report('minmax log, raw mctc',{k:minmax(inputs[k]) for k in ['mvrv','puell','mctcRaw','fees']} | {'mvrvZm':minmax(inputs['mvrvZm'],log=False)},['mvrv','mvrvZm','puell','mctcRaw','fees'])
