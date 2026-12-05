import json,math,sys
cm=json.load(open('data/raw/onchain/btc.json'))['rows']
rows=[]
for r in cm:
  m=r.get('CapMrktCurUSD'); v=r.get('CapMVRVCur')
  if m and v: rows.append((r['date'],m,m/v))
def run(kind, start=None):
  s=s2=0;n=0;out={}
  for d,m,rc in rows:
    if start and d<start: continue
    x = m if kind=='mcap' else (m-rc)
    s+=x;s2+=x*x;n+=1
    mean=s/n; sd=math.sqrt(max(s2/n-mean*mean,0))
    out[d]=(m-rc)/sd if sd>0 else None
  return out
A=run('diff'); B=run('mcap'); C=run('mcap','2010-07-18')
for d in ['2013-04-09','2013-12-04','2015-01-14','2017-12-17','2018-12-15','2021-04-13','2021-11-09','2022-11-21','2024-03-13','2025-10-06','2026-11-17','2026-11-18']:
  print(d, 'diffStd %.3f'%A[d], 'mcapStd %.3f'%B[d])
print('--- yearly max/min (mcapStd)')
for y in range(2011,2027):
  v=[(d,x) for d,x in B.items() if d.startswith(str(y)) and x is not None]
  mx=max(v,key=lambda t:t[1]); mn=min(v,key=lambda t:t[1]); print(y,'max',mx[0],round(mx[1],2),'min',mn[0],round(mn[1],2))
print('--- yearly min (diffStd, Burrito current)')
for y in [2011,2012,2014,2015,2018,2019,2020,2022,2023,2026]:
  v=[(d,x) for d,x in A.items() if d.startswith(str(y)) and x is not None]; mn=min(v,key=lambda t:t[1]); print(y,mn[0],round(mn[1],2))
