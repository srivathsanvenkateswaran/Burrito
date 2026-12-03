import json,datetime as dt
R='data'
b=json.load(open(R+'/raw/btc/daily.json'))['rows']
c={r['date']:r['close'] for r in b}
m={r['date']:r for r in json.load(open(R+'/metrics/btc/daily.json'))['rows']}
D=dt.date.fromisoformat
sun=[r['date'] for r in b if D(r['date']).weekday()==6]
wc=[c[d] for d in sun]
def sma(n):
    out=[None]*len(wc)
    for i in range(n-1,len(wc)): out[i]=sum(wc[i-n+1:i+1])/n
    return out
# compare burrito sma on sundays vs own
s20=sma(20); s200=sma(200)
mx20=max(abs(m[d]['sma20w']/s20[i]-1) for i,d in enumerate(sun) if s20[i] and m[d]['sma20w']); mx200=max(abs(m[d]['sma200w']/s200[i]-1) for i,d in enumerate(sun) if s200[i] and m[d]['sma200w'])
print('burrito sma vs own weekly (Sundays) max rel diff 20w/200w',mx20,mx200)
idx={d:i for i,d in enumerate(sun)}
for n,checks in [(20,['2016-10-23']),(200,['2023-06-25','2026-03-15'])]:
    s=sma(n)
    for d in checks:
        i=idx[d]; print(n,'W',d,'close',round(wc[i],2),'sma(own)',round(s[i],2),'burrito field',m[d].get('sma%dw'%n))
def events(n,field=True):
    out=[]
    for i in range(1,len(sun)):
        d0,d1=sun[i-1],sun[i]
        a0=m[d0].get('sma%dw'%n); a1=m[d1].get('sma%dw'%n)
        if a0 and a1 and c[d0]>=a0 and c[d1]<a1: out.append(d1)
    return out
e20=events(20); e200=events(200)
print('20W events',len(e20),e20); print('200W events',len(e200),e200)
def addm(d,k):
    y,mo=d.year,d.month+k; y+=(mo-1)//12; mo=(mo-1)%12+1
    try: return d.replace(year=y,month=mo)
    except ValueError: return d.replace(year=y,month=mo,day=28)
def fwd(d,mode):
    e=D(d); ts=[e+dt.timedelta(1),e+dt.timedelta(7),addm(e,1),addm(e,3),addm(e,6),addm(e,12)]
    return [round((c[t.isoformat()]/c[d]-1)*100,2) if t.isoformat() in c else None for t in ts]
ben={'2018-02-04':[-16.98,-1.86,38.93,17.53,-15.13,-58.65],'2022-11-13':[1.89,-0.45,8.91,33.57,64.46,123.91],'2024-08-04':[-6.80,0.91,-0.47,16.25,67.82,97.53],'2025-11-02':[-3.16,-4.99,-16.49,-28.47,-28.41,-30.20],'2014-08-17':[-5.79,2.14,-8.32,-22.15,-51.00,-48.17],'2026-11-15':[0.35,-6.66,None,None,None,None]}
for d,bv in ben.items():
    o=fwd(d,0); print(d,'in events' if d in e20 else 'NOT in events','ben',bv); print('   ours',o,'maxabs',max(abs(x-y) for x,y in zip(o,bv) if x is not None and y is not None))
print('near-threshold 2025-09-28:',c['2025-09-28'],m['2025-09-28']['sma20w'], c['2025-09-28']/m['2025-09-28']['sma20w']-1)
for d in ['2016-08-28','2016-09-25','2016-10-09']: print(d,c[d],m[d]['sma20w'],c[d]/m[d]['sma20w']-1, 'prev', c[(D(d)-dt.timedelta(7)).isoformat()], m[(D(d)-dt.timedelta(7)).isoformat()]['sma20w'])
print('2023-10-01',c['2023-10-01'],m['2023-10-01']['sma200w'],c['2023-10-01']/m['2023-10-01']['sma200w']-1)
print('200W events 2023', [d for d in e200 if d.startswith('2023') or d.startswith('2022')])
