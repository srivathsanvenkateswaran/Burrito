"""Reproduce ITC's BTC Thanksgiving midterm average under alternative data/conventions.
Usage: python3 -I v4_tg_repro.py
"""
import json, datetime as dt, math, statistics as st

ROOT = "~/Documents/Personal/Finance/burrito-itc"
raw = {r["date"]: r["close"] for r in json.load(open(f"{ROOT}/data/raw/btc/daily.json"))["rows"]}
cm = {r["date"]: r["PriceUSD"] for r in json.load(open(f"{ROOT}/data/raw/onchain/btc.json"))["rows"] if r.get("PriceUSD")}

def shift(d, k):
    return (dt.date.fromisoformat(d) + dt.timedelta(days=k)).isoformat()

# variant series
series = {
    "burrito-raw": raw,
    # blockchain.info rows (< 2017-08-17) moved back one day
    "raw-shift-early": {**{shift(d, -1): v for d, v in raw.items() if d < "2017-08-17"}, **{d: v for d, v in raw.items() if d >= "2017-08-17"}},
    "coinmetrics": cm,
}
TG = {2014: "2014-11-27", 2018: "2018-11-22", 2022: "2022-11-24", 2026: "2026-11-26"}

def path(s, ev, norm, pre=90, post=90):
    base = s.get(shift(ev, norm))
    out = {}
    for k in range(-pre, post + 1):
        v = s.get(shift(ev, k))
        if v is not None and base:
            out[k] = (v / base - 1) * 100
    return out

for name, s in series.items():
    for norm in (0, -60, -90):
        ps = {y: path(s, d, norm) for y, d in TG.items()}
        avg = {}
        for k in range(-90, 91):
            vals = [ps[y][k] for y in (2014, 2018, 2022) if k in ps[y]]
            if len(vals) == 3:
                avg[k] = sum(vals) / 3
        mink = min((k for k in avg if k >= min(0, norm)), key=lambda k: avg[k])
        # local min near day 22
        loc = min(range(15, 30), key=lambda k: avg[k])
        sd48 = st.stdev([ps[y][48] for y in (2014, 2018, 2022)])
        mins = {y: min(((v, k) for k, v in ps[y].items() if k >= min(0, norm))) for y in ps}
        print(f"{name:16s} norm={norm:4d} avg@-60={avg.get(-60, float('nan')):6.2f} avg@-1={avg[-1]:6.2f} avg@0={avg[0]:6.2f} "
              f"avgMin={avg[mink]:6.2f}@{mink} localMin(15-30)={avg[loc]:6.2f}@{loc} | 2026@-1={ps[2026].get(-1, float('nan')):.2f} 2026@0={ps[2026].get(0, float('nan')):.2f} "
              f"| per-year min: " + " ".join(f"{y}:{m[0]:.2f}@{m[1]}" for y, m in mins.items()))

print("\n# probe days, norm 0")
for name, s in series.items():
    ps = {y: path(s, d, 0) for y, d in TG.items()}
    def avg(k):
        v = [ps[y][k] for y in (2014, 2018, 2022) if k in ps[y]]
        return sum(v) / len(v)
    print(name, " ".join(f"d{k}: avg={avg(k):.2f} 2026={ps[2026].get(k, float('nan')):.2f}" for k in (-57, -1, 22, 48, 60)))
