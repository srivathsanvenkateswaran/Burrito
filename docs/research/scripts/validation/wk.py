import json,sys,datetime as dt
R=''
a=sys.argv[1]; b=json.load(open(f'{R}data/raw/{a}/daily.json'))['rows']
for mon in sys.argv[2:]:
    s=dt.date.fromisoformat(mon); e=s+dt.timedelta(days=6)
    w=[x for x in b if s.isoformat()<=x['date']<=e.isoformat()]
    prev=[x for x in b if x['date']<s.isoformat()][-1]
    print(a,mon,'O',w[0]['open'],'H',max(x['high'] for x in w),'L',min(x['low'] for x in w),'C',w[-1]['close'],w[-1]['date'],'chg',round(w[-1]['close']-prev['close'],2),round(100*(w[-1]['close']/prev['close']-1),2))
