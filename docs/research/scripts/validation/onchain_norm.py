import json,math,bisect
R='data/metrics/onchain-btc.json'
rows=json.load(open(R))['rows']
dates=['2026-11-30','2026-10-30','2025-11-30','2022-11-30']
ben={'mvrv':[.240,.412,.483,.093],'puell':[.432,.592,.446,.151],'mvrvZ':[.146,.267,.343,.063],'mctc':[.031,.221,.421,.000],'feesUsd':[0,0,0,.156]}
idx={r['date']:i for i,r in enumerate(rows)}
def series(k): return [(r['date'],r.get(k)) for r in rows if r.get(k) not in (None,0) ]
for k,b in ben.items():
    s=series(k); print('==',k,'ben',b)
    vals=dict(s)
    out={}
    for start in ['2010-07-18','2012-01-01']:
        for f,name in [(lambda x:x,'raw'),(lambda x:math.log(x) if x>0 else None,'log')]:
            res=[]
            for d in dates:
                hist=[f(v) for dd,v in s if start<=dd<=d and v>0]
                hist=[h for h in hist if h is not None]
                cur=f(vals[d]); lo,hi=min(hist),max(hist)
                mm=(cur-lo)/(hi-lo)
                pr=sum(1 for h in hist if h<=cur)/len(hist)
                # full-history minmax (lookahead)
                full=[f(v) for dd,v in s if dd>=start and v>0]; mmf=(cur-min(full))/(max(full)-min(full))
                res.append((round(mm,3),round(pr,3),round(mmf,3)))
            print(' ',start,name,'(expanding minmax, expanding pct, full minmax):',res)
    print('  current raw values', [vals.get(d) for d in dates])
