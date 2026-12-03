import json,datetime as dt
R='data/'
def J(p): return json.load(open(R+p))
def rows(a): return J(f'metrics/{a}/daily.json')['rows']
def closes(a): return {r['date']:r['close'] for r in rows(a)}
def raw(a): return {r['date']:r for r in J(f'raw/{a}/daily.json')['rows']}
def oc(a='btc'): return {r['date']:r for r in J(f'raw/onchain/{a}.json')['rows']}
def D(s): return dt.date.fromisoformat(s)
def add(s,n): return (D(s)+dt.timedelta(days=n)).isoformat()
