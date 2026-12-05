import json,datetime as dt
R=''
e={x['date']:x for x in json.load(open(R+'data/raw/eth/daily.json'))['rows']}
b={x['date']:x for x in json.load(open(R+'data/raw/btc/daily.json'))['rows']}
r={d:e[d]['close']/b[d]['close'] for d in e if d in b}
print('11-27',r['2026-11-27'],'11-26',r['2026-11-26'])
D=dt.date.fromisoformat
def week(mon):
    s=D(mon); ds=[(s+dt.timedelta(days=i)).isoformat() for i in range(7)]
    v=[r[d] for d in ds if d in r]; return round(min(v),5),round(max(v),5),round(v[-1],5)
for m in ['2018-12-10','2025-08-18','2026-08-17','2018-11-26','2018-12-03','2019-09-09']: print(m,'wk lo/hi/close (daily-close ratio)',week(m))
def ext(s,e,f):
    seg={d:v for d,v in r.items() if s<=d<=e}; k=f(seg,key=seg.get); return k,round(seg[k],5)
print('2018 low close',ext('2018-09-01','2019-01-31',min),'2019 low',ext('2019-01-01','2020-12-31',min))
print('Aug25 high',ext('2025-07-01','2025-09-30',max),'Aug26 high',ext('2026-07-15','2026-09-30',max),'2025 low',ext('2025-01-01','2025-06-30',min),'2026 low',ext('2026-01-01','2026-11-27',min),'Nov25',ext('2025-10-15','2025-12-31',min))
