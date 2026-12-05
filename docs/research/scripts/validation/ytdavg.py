import json,sys,math,statistics as st
R=sys.argv[1]; a=sys.argv[2]; years=[int(x) for x in sys.argv[3].split(',')]; mds=sys.argv[4].split(',')
d={y['year']:{p['md']:1+p['pct']/100 for p in y['points']} for y in json.load(open(f'{R}/data/metrics/{a}/ytd-roi.json'))}
for md in mds:
    v=[d[y].get(md) for y in years if d.get(y) and d[y].get(md) is not None]
    if len(v)<2: print(md,'n',len(v)); continue
    m=st.mean(v); s=st.pstdev(v); ss=st.stdev(v)
    lg=[math.log(x) for x in v]; gm=math.exp(st.mean(lg))
    print(md,'n',len(v),'vals',[round(x,3) for x in v],'mean',round(m,3),'pop sd',round(s,3),'band',round(m-s,3),round(m+s,3),'| samp sd',round(ss,3),round(m-ss,3),round(m+ss,3),'| geo',round(gm,3))
