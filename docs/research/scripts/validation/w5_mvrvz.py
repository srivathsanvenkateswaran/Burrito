"""MVRV-Z variants vs Ben's 0.565 (2026-11-13). python3 -I w5_mvrvz.py"""
import json, math
R = 'data'
rows = json.load(open(f'{R}/raw/onchain/btc.json'))['rows']
rows = [r for r in rows if r['CapMrktCurUSD'] and r['CapMVRVCur']]
mc = [r['CapMrktCurUSD'] for r in rows]; rc = [m / r['CapMVRVCur'] for m, r in zip(mc, rows)]
dates = [r['date'] for r in rows]
def pstd(xs):
    m = sum(xs) / len(xs); return math.sqrt(sum((x - m) ** 2 for x in xs) / len(xs))
targets = ['2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16', '2026-11-17']
for t in targets:
    i = dates.index(t)
    diff = [a - b for a, b in zip(mc[:i+1], rc[:i+1])]
    z_burrito = diff[-1] / pstd(diff)
    z_glass = diff[-1] / pstd(mc[:i+1])               # (MC-RC)/std(MC), expanding all-time (Glassnode/LookIntoBitcoin)
    # from 2010-07-18 like Glassnode? same as above here (CM starts 2010-07)
    print(t, 'price %.0f' % rows[i]['PriceUSD'], 'burrito(std diff) %.3f' % z_burrito, '| std(MC) %.3f' % z_glass)
# what intraday price would give 0.565 under each formula on 11-13?
i = dates.index('2026-11-13'); sply = mc[i] / rows[i]['PriceUSD']
sd_mc = pstd(mc[:i+1]); diffs = [a - b for a, b in zip(mc[:i+1], rc[:i+1])]; sd_d = pstd(diffs)
for z in [0.565, 0.72]:
    print('Z', z, 'implied price std(MC): %.0f ; std(diff): %.0f' % ((rc[i] + z * sd_mc) / sply, (rc[i] + z * sd_d) / sply))
