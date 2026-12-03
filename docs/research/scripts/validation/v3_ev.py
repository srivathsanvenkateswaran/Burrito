import json,sys
R=''
asset=sys.argv[1]
d=json.load(open(f'{R}data/metrics/{asset}/event-studies.json'))['studies']
for k in ['roi-after-first-rate-hike','roi-after-september-midterm-hike','roi-around-thanksgiving']:
    s=d[k]; print('==',k)
    ws=[w for w in s['windows'] if not w['inProgress']]
    if k=='roi-after-first-rate-hike': ws=[w for w in ws if w['date']>='2015']
    if k=='roi-around-thanksgiving': ws=[w for w in ws if w['date'][:4] in('2014','2018','2022','2010')]
    cur=[w for w in s['windows'] if w['inProgress']][-1]
    maps=[dict((p[0],p[1]) for p in w['points']) for w in ws]
    for w,m in zip(ws,maps):
        post={k2:v for k2,v in m.items() if 0<=k2<=365}
        mn=min(post,key=post.get); print(' ',w['label'],'min',mn,post[mn],'d72',m.get(72),'d76',m.get(76))
    days=sorted(set.intersection(*[set(m) for m in maps]))
    avg={x:sum(m[x] for m in maps)/len(maps) for x in days}
    post={x:v for x,v in avg.items() if 0<=x<=365}
    mn=min(post,key=post.get); print('  AVG min day',mn,round(post[mn],2),'avg d72',round(avg.get(72,float('nan')),2))
    for x in range(60,100):
        if x in avg: print(f'   d{x}:{avg[x]:.1f}',end='')
    print()
    cm=dict((p[0],p[1]) for p in cur['points']); print('  current',cur['label'],{x:cm.get(x) for x in (0,1,60,65,70,71,72,73,76)}, 'min post',min((v,k2) for k2,v in cm.items() if k2>=0))
