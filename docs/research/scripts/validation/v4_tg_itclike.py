"""ITC-like BTC daily series: day d = price at 00:00 UTC of d (CoinGecko snapshot).
Burrito rows: Binance (>= 2017-08-17) are end-of-day closes -> shift +1 day;
blockchain.info rows (< 2017-08-17) already behave like start-of-day values."""
import json, datetime as dt
ROOT = "~/Documents/Personal/Finance/burrito-itc"
raw = {r["date"]: r["close"] for r in json.load(open(f"{ROOT}/data/raw/btc/daily.json"))["rows"]}
cm = {r["date"]: r["PriceUSD"] for r in json.load(open(f"{ROOT}/data/raw/onchain/btc.json"))["rows"] if r.get("PriceUSD")}
sh = lambda d, k: (dt.date.fromisoformat(d) + dt.timedelta(days=k)).isoformat()
itc = {**{d: v for d, v in raw.items() if d < "2017-08-17"}, **{sh(d, 1): v for d, v in raw.items() if d >= "2017-08-17"}}
cm_next = {sh(d, 1): v for d, v in cm.items()}  # CM end-of-day labelled as next day's start
TG = {2014: "2014-11-27", 2018: "2018-11-22", 2022: "2022-11-24", 2026: "2026-11-26"}
def p(s, ev, norm):
    b = s[sh(ev, norm)]
    return {k: (s[sh(ev, k)] / b - 1) * 100 for k in range(-90, 91) if sh(ev, k) in s}
for name, s in [("burrito-raw", raw), ("itc-like(raw)", itc), ("itc-like(CM+1)", cm_next)]:
    for norm in (0, -60, -90):
        ps = {y: p(s, d, norm) for y, d in TG.items()}
        avg = {k: sum(ps[y][k] for y in (2014, 2018, 2022)) / 3 for k in range(-90, 91) if all(k in ps[y] for y in (2014, 2018, 2022))}
        frm = min(0, norm)
        mk = min((k for k in avg if k >= frm), key=lambda k: avg[k])
        mins = {y: min((v, k) for k, v in ps[y].items() if k >= frm) for y in ps}
        last26 = max(ps[2026])
        print(f"{name:15s} n={norm:4d} avg@-57={avg.get(-57, float('nan')):6.2f} avg@22={avg[22]:6.2f} avg@48={avg[48]:6.2f} avgMin={avg[mk]:6.2f}@{mk} "
              f"| 2026@-57={ps[2026].get(-57, float('nan')):6.2f} 2026 last d{last26}={ps[2026][last26]:6.2f} | mins " + " ".join(f"{y}:{m[0]:.2f}@{m[1]}" for y, m in mins.items()))
