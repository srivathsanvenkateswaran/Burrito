import json
R='data/raw/'
def fred(n): return {r['date']:r['value'] for r in json.load(open(R+f'fred/{n}.json'))['rows']}
un,ffr,cpi,m2,tu=fred('unrate'),fred('ffr'),fred('cpi'),fred('m2'),fred('fed-target-upper')
spx=json.load(open(R+'spx/daily.json')); spx=spx['rows'] if isinstance(spx,dict) else spx
sp={r['date']:r['close'] for r in spx}
def last_on_or_before(d,dic):
    ks=[k for k in dic if k<=d]; return dic[max(ks)] if ks else None
def yoy(d):
    d=max(k for k in cpi if k<=d); y=str(int(d[:4])-1)+d[4:]
    if y not in cpi: y=max(k for k in cpi if k<=y)
    return (cpi[d]/cpi[y]-1)*100
print('target: ITC 0.270 on 2026-11-30 (M2-normalized, monthly)')
for d in ['2026-08-01','2026-09-01','2026-10-01','2026-11-01']:
    s=last_on_or_before(d[:8]+'28',sp)  # rough month-ish close
    u=last_on_or_before(d,un); i=last_on_or_before(d,ffr); c=yoy(max(k for k in cpi if k<=d)); m=last_on_or_before(d,m2)
    v=(s/u**2)*i*c
    print(d, 'spx',s,'un',u,'ffr',i,'cpiYoY',round(c,2),'m2',m, 'raw',round(v,1),'÷M2(bn)',round(v/m,4))
# with SPX at 2026-11-30 and fed target upper
s=sp[max(k for k in sp if k<='2026-11-30')]; u=un['2026-10-01']; c=yoy('2026-10-01'); m=m2['2026-10-01']
for rate,lab in [(ffr['2026-10-01'],'ffr Oct'),(tu['2026-11-30'],'target upper'),(3.88,'')]:
    print('Nov30 spx',s,lab,rate,'->', round((s/u**2)*rate*c/m,4))
# historical peaks for scale: 1969/1973/1981/2000/2007
for d in ['1969-01-01','1973-01-01','1981-01-01','2000-03-01','2007-06-01','2023-09-01']:
    s=last_on_or_before(d[:8]+'28',sp); 
    if s is None: print(d,'no spx'); continue
    u=un[d]; i=ffr[d]; c=yoy(d); m=m2[d]; print(d, round((s/u**2)*i*c/m,3))
