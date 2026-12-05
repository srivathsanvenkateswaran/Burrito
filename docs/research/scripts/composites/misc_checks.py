import json
from datetime import date
B='data/'
btc=json.load(open(B+'raw/btc/daily.json')); btc=btc['rows'] if isinstance(btc,dict) else btc
dates=[r['date'] for r in btc]; cl=[r['close'] for r in btc]; ix={d:i for i,d in enumerate(dates)}
def dd(a,b): return (date.fromisoformat(b)-date.fromisoformat(a)).days
# Days since X% drawdown, def A: from running peak since last reset
def days_since_dd(X, mode):
    out=[0]*len(cl); last=0; peak=cl[0]
    for i in range(1,len(cl)):
        if mode=='reset_peak':
            peak=max(peak,cl[i])
            if cl[i]<=peak*(1-X/100): last=i; peak=cl[i]
        elif mode=='ath':
            peak=max(peak,cl[i])
            if cl[i]<=peak*(1-X/100) and (i==0 or cl[i-1]>peak*(1-X/100)): last=i
        out[i]=dd(dates[last],dates[i])
    return out
print('Days-since check, 2024-01-05 (Ben: 10%=141, 20%=116, 25%=422, 30%=422, 50%=422, 60%=572)')
for X in [10,20,25,30,40,50,60]:
    print(X, {m:days_since_dd(X,m)[ix['2024-01-05']] for m in ['reset_peak','ath']})
# single-day (Burrito)
m=json.load(open(B+'metrics/btc/days-since.json'))
for t in m['declines']:
    print('burrito single-day',t['threshold'], t['days'][m['dates'].index('2024-01-05')])
# ROI bands 2x minimum days around Dec 2020
def days_to(i,mult):
    tgt=cl[i]*mult
    for j in range(i+1,len(cl)):
        if cl[j]>=tgt: return dd(dates[i],dates[j])
best=min(((days_to(ix[d],2),d) for d in dates if '2020-11-01'<=d<='2021-01-31' and days_to(ix[d],2)), default=None); print('2x min Nov20-Jan21',best,'(Ben ~23 days Dec 2020)')
best=min(((days_to(ix[d],4),d) for d in dates if '2020-09-01'<=d<='2020-12-31' and days_to(ix[d],4)), default=None); print('4x min Sep-Dec20',best,'(Ben ~109 days Nov 2020)')
best=min(((days_to(ix[d],6),d) for d in dates if '2020-08-01'<=d<='2020-10-31' and days_to(ix[d],6)), default=None); print('6x min Aug-Oct20',best,'(Ben ~389 days Sep 2020)')
# altseason on 2023-03-24 (Ben 22.92, top50, 90d)
a=json.load(open(B+'metrics/altseason.json'))['rows']
for r in a:
    if r['date'] in ('2023-03-24','2023-03-23','2026-11-30') : print('altseason',r)
print('last altseason', a[-1])
