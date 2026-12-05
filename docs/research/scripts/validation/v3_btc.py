import json, datetime as dt
R=''
def rows(a, r=R): return json.load(open(f'{r}data/raw/{a}/daily.json'))['rows']
def D(s): return dt.date.fromisoformat(s)
b=rows('btc')
c={x['date']:x['close'] for x in b}
print('BTC 11-26/27 close', c['2026-11-26'], c['2026-11-27'])
# cycle peaks & troughs (close and intraday)
def ath_dd(rs, key_hi='close', key_lo='close'):
    pass
cycles=[('2011-06-01','2011-12-31'),('2013-11-01','2015-03-01'),('2017-12-01','2019-01-31'),('2021-11-01','2023-01-31'),('2025-01-01','2026-12-31')]
for lo_s,hi_s in [('2011-01-01','2011-12-31'),('2013-01-01','2015-12-31'),('2017-06-01','2019-03-01'),('2021-01-01','2023-03-01'),('2025-01-01','2026-12-31')]:
    seg=[x for x in b if lo_s<=x['date']<=hi_s]
    pk=max(seg,key=lambda x:x['close']); after=[x for x in seg if x['date']>=pk['date']]
    tr=min(after,key=lambda x:x['close'])
    pkh=max(seg,key=lambda x:x['high']); afterh=[x for x in seg if x['date']>=pkh['date']]; trl=min(afterh,key=lambda x:x['low'])
    print(f"close {pk['date']} {pk['close']} -> {tr['date']} {tr['close']} dd={100*(1-tr['close']/pk['close']):.1f}% days={(D(tr['date'])-D(pk['date'])).days} wks={(D(tr['date'])-D(pk['date'])).days/7:.1f} | intraday {pkh['date']} {pkh['high']} -> {trl['date']} {trl['low']} dd={100*(1-trl['low']/pkh['high']):.1f}% wks={(D(trl['date'])-D(pkh['date'])).days/7:.1f}")
# current dd at 11-27 vs ATH
ath=max(x['close'] for x in b if x['date']<='2026-11-27'); athd=[x['date'] for x in b if x['close']==ath][0]
print('ATH close',athd,ath,'dd at 11-27',100*(1-c['2026-11-27']/ath))
athh=max(b,key=lambda x:x['high']); print('ATH high',athh['date'],athh['high'])
print('weeks from ATH close to 11-27',(D('2026-11-27')-D(athd)).days/7,'from ATH high', (D('2026-11-27')-D(athh['date'])).days/7)
# 2026 lows to date
seg=[x for x in b if x['date']>=athd]; m=min(seg,key=lambda x:x['close']); ml=min(seg,key=lambda x:x['low'])
print('cycle low close',m['date'],m['close'],100*(1-m['close']/ath),'low intraday',ml['date'],ml['low'],100*(1-ml['low']/athh['high']))
# 2019 sub-cycle
seg=[x for x in b if '2019-01-01'<=x['date']<='2020-04-01']; pk=max(seg,key=lambda x:x['close']); tr=min([x for x in seg if x['date']>pk['date']],key=lambda x:x['close'])
pkh=max(seg,key=lambda x:x['high']); trl=min([x for x in seg if x['date']>pkh['date']],key=lambda x:x['low'])
print('2019->2020 close',pk['date'],pk['close'],tr['date'],tr['close'],100*(1-tr['close']/pk['close']),'intraday',pkh['date'],pkh['high'],trl['date'],trl['low'],100*(1-trl['low']/pkh['high']))
# ta.json drawdown troughs
ta=json.load(open(R+'data/metrics/btc/ta.json'))['rows']
for s,e in [('2011-01-01','2012-01-01'),('2013-12-01','2015-12-31'),('2018-01-01','2019-01-31'),('2022-01-01','2023-01-01'),('2025-10-01','2026-12-31')]:
    m=min([x for x in ta if s<=x['date']<=e],key=lambda x:x['drawdown']); print('ta drawdown min',m['date'],m['drawdown'])
print('ta dd 11-27',[x['drawdown'] for x in ta if x['date']=='2026-11-27'])
