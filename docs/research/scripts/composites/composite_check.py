import math
exec(open('channel_calib.py').read().split("res=[]")[0])
L=lambda x: math.log(x)
cfgs={
 'best':{'mvrv':('mvrv',30,False,HIGHS_W11,True,L),'mvrvZ':('mvrvZ',30,False,HIGHS,True,lambda x:x),
         'puell':('puell',30,True,HIGHS,False,L),'mctc':('mctc',1,True,HIGHS_W11,False,L),'fees':('feeShare',30,True,HIGHS,False,L)},
 'uniform':{k:(b,30,lg,HIGHS,False,L) for k,b,lg in [('mvrv','mvrv',True),('mvrvZ','mvrvZ',False),('puell','puell',True),('mctc','mctc',True),('fees','feeShare',True)]},
}
quotes=[('2026-11-12',.21),('2026-11-13',None),('2026-11-17',.188),('2026-11-19',.175),('2026-11-20',.149),('2026-11-23',.165),('2026-11-29',.151),('2026-11-30',.15)]
hist=[('2011-11-18',.00343),('2015-01-14',.0098),('2018-12-15',.0012),('2020-03-12',None),('2022-06-18',None),('2022-11-08',.128),('2022-11-21',.077),('2021-04-14',None),('2017-12-17',None),('2013-12-04',None),('2024-03-13',None),('2025-10-06',None)]
import json
burr={r['date']:r['risk'] for r in json.load(open('data/metrics/onchain-risk-btc.json'))['rows']}
for name,cfg in cfgs.items():
    comps={}
    for k,(b,sm,lg,hs,lf,xf) in cfg.items():
        v0=ser(b); v=v0 if sm==1 else sma(v0,sm)
        comps[k]=channel(v,lg,hs,lf,xf)
    comp=[None]*len(dates)
    for i in range(len(dates)):
        xs=[comps[k][i] for k in comps]
        if all(x is not None for x in xs): comp[i]=sum(xs)/len(xs)
    print('==',name)
    for d,q in quotes+hist:
        i=idx.get(d); print(f"  {d} ITC={q}  ours5={comp[i]:.3f}  burrito_now={burr.get(d)}" if comp[i] is not None else f"  {d} none")
    json.dump({'dates':dates,'comp':comp,**comps},open(f'composite_{name}.json','w'))
