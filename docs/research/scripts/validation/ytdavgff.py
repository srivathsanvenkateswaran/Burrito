import json,sys,statistics as st,datetime as dt
R=sys.argv[1]; a=sys.argv[2]; years=[int(x) for x in sys.argv[3].split(',')]; mds=sys.argv[4].split(',')
d={y['year']:{p['md']:1+p['pct']/100 for p in y['points']} for y in json.load(open(f'{R}/data/metrics/{a}/ytd-roi.json'))}
allmd=[(dt.date(2024,1,1)+dt.timedelta(days=i)).strftime('%m-%d') for i in range(366)]
def ff(m):
    out={};cur=None
    for md in allmd:
        if md in m: cur=m[md]
        if cur is not None: out[md]=cur
    return out
F={y:ff(d[y]) for y in years if y in d}
for md in mds:
    v=[F[y][md] for y in F if md in F[y]]
    m=st.mean(v); s=st.pstdev(v)
    print(md,'n',len(v),'mean',round(m,3),'band',round(m-s,3),round(m+s,3))
