import json,sys
R='data/'
def raw(a): return [(r['date'],r['close']) for r in json.load(open(R+'raw/%s/daily.json'%a))['rows']]
def met(a):
    d=json.load(open(R+'metrics/%s/daily.json'%a)); return [(r['date'],r['close']) for r in d['rows']]
num,den=sys.argv[1],sys.argv[2]
n=raw(num); dd=dict(raw(den)); dn=dict(n)
# inner join (Burrito vs-benchmark convention)
common=[(d,c/dd[d]) for d,c in n if d in dd]
# as-of join: numerator every day, denominator last available
import bisect
dk=sorted(dd); 
def asof(d):
    i=bisect.bisect_right(dk,d)-1; return dd[dk[i]] if i>=0 else None
asofr=[(d,c/asof(d)) for d,c in n if asof(d)]
def yearly(s):
    ye={}
    for d,v in s: ye[d[:4]]=(d,v)
    ys=sorted(ye); out=[]
    for a,b in zip(ys,ys[1:]): out.append((b,ye[b][0],round(ye[b][1],4),round((ye[b][1]/ye[a][1]-1)*100,2)))
    return out
for (y,d,v,p),(y2,d2,v2,p2) in zip(yearly(common),yearly(asofr)):
    print(y,'inner',d,v,p,'| asof',d2,v2,p2)
print('last common',common[-1],'last asof',asofr[-1])
