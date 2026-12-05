import json,datetime as dt
b=json.load(open('data/raw/btc/daily.json'))['rows']
c={r['date']:r['close'] for r in b}
D=dt.date.fromisoformat
def addm(d,k):
    y,m=d.year,d.month+k
    y+= (m-1)//12; m=(m-1)%12+1
    return d.replace(year=y,month=m)
ben={'2014-08-17':[-5.79,2.14,-8.32,-22.15,-51.00,-48.17],'2018-02-04':[-16.98,-1.86,38.93,17.53,-15.13,-58.65],
'2018-02-25':[7.38,19.36,-12.11,-22.68,-29.76,-60.20],'2020-03-08':[-2.63,-33.92,-9.09,20.47,24.65,542.31],
'2022-11-13':[1.89,-0.45,8.91,33.57,64.46,123.91],'2024-08-04':[-6.80,0.91,-0.47,16.25,67.82,97.53],'2025-11-02':[-3.16,-4.99,-16.49,-28.47,-28.41,-30.20],
'2026-05-31':[-3.95,-16.13,-20.46,7.04,None,None],'2026-11-15':[0.35,-6.66,None,None,None,None]}
for shift in [0,-1]:
  print('shift',shift)
  for d,bv in ben.items():
    e=D(d)+dt.timedelta(shift)
    targets=[e+dt.timedelta(1),e+dt.timedelta(7),addm(e,1),addm(e,3),addm(e,6),addm(e,12)]
    ours=[round((c[t.isoformat()]/c[e.isoformat()]-1)*100,2) if t.isoformat() in c else None for t in targets]
    print(' ',d,'ben',bv,'ours',ours)
