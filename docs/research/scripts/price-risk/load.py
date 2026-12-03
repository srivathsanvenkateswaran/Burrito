import json,math
R='data/raw'
def load(a,f='daily.json'):
    d=json.load(open(f'{R}/{a}/{f}'))['rows']
    return [r['date'] for r in d],[float(r['close']) for r in d]
def idx(dates,d):
    import bisect
    i=bisect.bisect_right(dates,d)-1
    return i
