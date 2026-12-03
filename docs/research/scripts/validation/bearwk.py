import json,datetime as dt
R=''
b=json.load(open(R+'data/raw/btc/daily.json'))['rows']
D=dt.date.fromisoformat
def mon(d): d=D(d); return d-dt.timedelta(days=d.weekday())
for name,s,e,asof in [('2013',  '2013-10-01','2015-06-01',None),('2017','2017-11-01','2019-03-01',None),('2021','2021-10-01','2023-01-31',None),('2025','2025-09-01','2026-11-27','2026-11-27')]:
    seg=[x for x in b if s<=x['date']<=e]
    for key in ('close','intraday'):
        hi=max(seg,key=lambda x:x['close'] if key=='close' else x['high'])
        after=[x for x in seg if x['date']>=hi['date']]
        lo=min(after,key=lambda x:x['close'] if key=='close' else x['low'])
        end=asof or lo['date']
        days=(D(end)-D(hi['date'])).days
        bars=((mon(end)-mon(hi['date'])).days)//7
        print(name,key,'peak',hi['date'],'low',lo['date'],'to',end,'days',days,'weeks',round(days/7,1),'weekly-bar diff',bars)
