"""Try to reproduce ITC on-chain risk (0.217 latest on 2026-11-12/13, 0.462 on 2025-09-26). python3 -I w5_ocrisk.py"""
import json, math
R = 'data'
raw = [r for r in json.load(open(f'{R}/raw/onchain/btc.json'))['rows'] if r['CapMrktCurUSD'] and r['CapMVRVCur']]
oc = {r['date']: r for r in json.load(open(f'{R}/metrics/onchain-btc.json'))['rows']}
ds = [r['date'] for r in raw]
mc = [r['CapMrktCurUSD'] for r in raw]; rc = [m / r['CapMVRVCur'] for m, r in zip(mc, raw)]
# expanding Z with std(MC)
z = []; s = s2 = 0
for i, m in enumerate(mc):
    s += m; s2 += m * m; n = i + 1; sd = math.sqrt(max(s2 / n - (s / n) ** 2, 0)); z.append((m - rc[i]) / sd if sd else None)
ser = {
    'mvrv': [r['CapMVRVCur'] for r in raw],
    'mvrvZ_stdMC': z,
    'puell': [oc[d]['puell'] for d in ds],
    'mctc': [oc[d]['mctc'] for d in ds],
}
def minmax(vals, log=False, start='2011-01-01'):
    xs = [(math.log(v) if log else v) if v is not None and (v > 0 or not log) else None for v in vals]
    pool = [x for x, d in zip(xs, ds) if x is not None and d >= start]
    lo, hi = min(pool), max(pool)
    return [None if x is None else min(max((x - lo) / (hi - lo), 0), 1) for x in xs]
tests = ['2025-09-26', '2026-11-12', '2026-11-13', '2024-03-13', '2021-04-13', '2022-11-21', '2018-12-15']
for log in (False, True):
    norm = {k: minmax(v, log=log and k != 'mvrvZ_stdMC') for k, v in ser.items()}
    comp = [None if any(norm[k][i] is None for k in norm) else sum(norm[k][i] for k in norm) / len(norm) for i in range(len(ds))]
    print('log' if log else 'lin', {t: round(comp[ds.index(t)], 3) for t in tests})
    for k in norm: print('   ', k, {t: round(norm[k][ds.index(t)], 3) for t in tests if norm[k][ds.index(t)] is not None})
