# DXY to Head Higher (2026-11-29, 1hKTd6hW33g)
Summary: Ben's August call ("The Market Is Wrong About the US Dollar", DXY at 99.645) has played out with DXY now at 104; he expects resistance at 105-107 (closer to 106.5 if it gets there quickly), because inflation is forcing rate hikes even as the Nasdaq and S&P fall. Once DXY tops out, likely matching the end of this hiking cycle, risk assets such as Bitcoin and gold should start to recover; until then a rising dollar keeps net liquidity falling.

| # | Timestamp | Chart / analysis (generic name) | Asset(s) | What exactly is shown (axes, series, lines, parameters, time windows) | Burrito match | Notes / gap |
|---|---|---|---|---|---|---|
| 1 | 00:31-02:34, 04:37, 05:37-06:07 | DXY price with target / resistance levels | DXY | DXY daily; marker at the August video (99.645, ~98 in late August), rise to 104 now; horizontal levels at 103, 105-106, and a widened 105-107 resistance zone (106.5 if reached quickly) | PARTIAL btc-vs-dxy | DXY is only drawn as a secondary line against BTC. No standalone DXY chart, no horizontal levels or annotations. Data already in `data/raw/dxy/daily.json` (1971-present) |
| 2 | 03:06-03:37 | Presidential-term overlay | DXY | DXY in Trump's first term (2017-2020) vs his second term (2025-): falls in the post-election year, bases early in the midterm year, then rises; current path lags the first term, and catching up would put DXY at 105-107 | NO | ytd-roi has presidential presets but only for per-asset suites and one calendar year at a time; DXY is not an asset and there's no 4-year term-aligned overlay |
| 3 | 05:07-05:37 | DXY vs BTC | BTC, DXY | DXY dip in Aug-Sep 2026 coinciding with BTC sweeping above its May high; marker at the August video date | YES btc-vs-dxy | No event markers, but the series pair is there |
| 4 | 06:07-07:09 | Net liquidity with DXY overlay | Global net liquidity, DXY, BTC | Net liquidity indicator added to the DXY chart: central banks adding to balance sheets but net liquidity trending down as DXY rises; BTC has underperformed since net liquidity topped in late 2021 | PARTIAL fed-liquidity | Burrito has Fed assets and ON RRP only; no global (ECB/BoJ/PBoC/BoE) aggregate, no TGA, no DXY overlay |
| 5 | 01:32-02:04, 04:07, 06:38-07:09 (verbal) | Rate hikes and the end of the hiking cycle | Fed funds rate, DXY | Inflation forcing hikes while equities fall; DXY reaching 105-107 expected to coincide with the end of the hiking cycle | PARTIAL fed-funds-rate | Fed funds history exists; no DXY overlay and no marker for hiking-cycle start/end |
| 6 | 01:32 (verbal) | Nasdaq and S&P 500 drawdown | NDX, SPX | Both down almost non-stop for the last month and a half | YES price | Also price-drawdown-ath for spx/ndx |
| 7 | 02:04, 06:38 (verbal) | Midterm-year weakness for commodities and crypto as the dollar rises | Gold, silver, BTC, altcoins | Rising dollar in midterm years as a signal that gold, silver, BTC and altcoins head down | PARTIAL ytd-roi | Midterm preset covers BTC/ETH/SOL; gold and silver are not in Burrito |

## Gaps worth building
- Standalone DXY chart with user/annotated levels (#1): already in `data/raw/dxy/daily.json`; needs a DXY page (or DXY as a summary/full asset) and horizontal level lines.
- DXY presidential-term overlay (#2): same DXY data, align on inauguration dates (2017-01-20, 2025-01-20), days on x-axis.
- Global net liquidity with DXY overlay (#4): FRED `WALCL`, `WTREGEN`, `RRPONTSYD`, `ECBASSETSW`, `JPNASSETS`, FX `DEXUSEU`/`DEXJPUS`; DXY already present.
- Fed funds with hiking-cycle markers and DXY overlay (#5): `data/raw/fred/ffr.json` + `data/raw/dxy`.
- Gold and silver as assets (#7): Yahoo `GC=F`, `SI=F` (or Stooq `XAUUSD`, `XAGUSD`).
