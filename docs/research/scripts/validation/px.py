import json,sys
# usage: px.py repo asset from to
repo,asset,a,b=sys.argv[1:5]
r=json.load(open(f'{repo}/data/raw/{asset}/daily.json'))['rows']
for x in r:
  if a<=x['date']<=b: print(x['date'],'O',x['open'],'H',x['high'],'L',x['low'],'C',x['close'])
