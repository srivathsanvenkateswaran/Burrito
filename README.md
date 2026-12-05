<div align="center">

# 🌯 Burrito

**every market, one tortilla**

A local quantitative market-analysis app — 104 charts of price, risk, cycles, on-chain
activity, breadth, derivatives, and US macro, run across crypto, equities and indices.
It runs on your own machine from one DuckDB file and updates itself from free public data
when you ask it to. Running cost: **$0/month**.

![charts](https://img.shields.io/badge/charts-104-e6a144) ![assets](https://img.shields.io/badge/assets-33_full--suite_+_27_coins-8ba7c9) ![cost](https://img.shields.io/badge/running_cost-%240%2Fmo-82b57a) ![license](https://img.shields.io/badge/license-MIT-b391bf)

<img src=".github/media/dashboard.png" alt="Burrito dashboard" width="800" />

</div>

## The 55-second tour

https://github.com/srivathsanvenkateswaran/Burrito/raw/main/.github/media/launch-video.mp4

*(The launch video itself was built with AI — written as HTML compositions in burrito's own design
tokens and rendered to MP4 with [HyperFrames](https://github.com/heygen-com/hyperframes), one
agent per scene.)*

## What is this?

A personal clone of the paid crypto-analytics platforms — built solo in a few days with
[Claude Code](https://claude.com/claude-code), on entirely free data. Highlights:

- **Own risk model** — a 0–1 risk metric read from an asymmetric quadratic **quantile
  regression fan** fitted to each asset's full history (independently implemented; scores
  the 2013/2017/2021 tops at 0.98–0.99 and the 2022 bottom at 0.01)
- **Multi-asset suite** — the same fan/risk/cycle/TA treatment runs on 33 full-suite
  assets: Bitcoin, Ethereum, Solana, 27 equities (Apple, Nvidia, TSMC, the AI-power names)
  and 3 indices (S&P 500, Nasdaq-100, Nasdaq Composite), each with its own dashboard at
  `/assets/<id>`
- **Per-asset fan and dashboard** — every full-suite asset gets its own fitted quantile
  fan, Mayer Multiple, RSI, moving averages, and cycle/drawdown history, not just a scalar
  row in a table; the other 27 tradeable coins keep the lighter risk-dashboard treatment
- **Cross-asset correlations** — rolling and point-in-time correlation between crypto and
  equities (BTC vs SPX, BTC vs NVDA, and more), plus normalized crypto-vs-equities
  comparisons
- **104 charts** in 16 categories: price/cycles/TA, on-chain (MVRV, NUPL, Puell, hash
  ribbons), market structure (dominance, SSR, breadth, correlations), derivatives,
  sentiment, and a full US-macro section (FRED)
- **Every chart teaches** — each page has an "understanding this chart" section
- **⌘K search**, dark/light themes, mobile drawer, date-range zoom, fullscreen charts
- **Updates from inside the app**: when the data is behind, the header says so
  ("Data through Nov 28 · 4 days behind · Update"); one click fetches everything from the
  last stored day to now, recomputes every metric and redraws the charts, with progress
  per source

<div align="center">
<img src=".github/media/risk.png" alt="Risk metric" width="400" /> <img src=".github/media/landing-light.png" alt="Light theme" width="400" />
</div>

## Architecture

Everything here is daily-granularity data, so there is no live feed to keep up with:
fetch what is new, recompute, serve from a local file.

```mermaid
flowchart LR
    A[Free APIs<br/>Binance · Coin Metrics · FRED · blockchain.com<br/>Deribit · Wikimedia · Yahoo · Nasdaq.com<br/>Cboe · Naver · DefiLlama · SEC] -->|npm run data:refresh<br/>or the Update button| B[(data/burrito.duckdb<br/>prices · observations<br/>derived tables)]
    B --> C[compute steps<br/>quantile fans · risk · aggregates]
    C --> B
    B --> D[Next.js server<br/>pages + /api/chart]
    B --> E[Ask AI<br/>read-only SQL]
```

- **One DuckDB file** (`data/burrito.duckdb`, about 90 MB, not in git). Raw prices and
  series sit in narrow tables (`prices`, `observations`), the computed metrics in typed
  tables (`asset_metrics`, `asset_ta`, `onchain_btc`, …). Schema and storage layer:
  `src/lib/store/`, `src/lib/store/migrations/`.
- **Fetchers are incremental**: each reads the last stored day and fetches from a few days
  before it, so opening the app after a week away catches up the whole week. Series that
  providers revise (FRED, DefiLlama) are refetched whole.
- **A refresh never leaves the app half-updated**: it works on a copy of the database and
  swaps it in at the end, then writes a Parquet backup to `data/backups/`.
- **Charts are built on request** by `/api/chart/<asset>/<slug>` and cached in memory until
  the data changes.

## Run it

```bash
git clone https://github.com/srivathsanvenkateswaran/Burrito.git && cd Burrito
npm install
npm run db:import -- --from-git   # one-time: the database from the JSON last committed to git
npm run data:refresh              # fetch everything since then and recompute (a few minutes)
npm run dev                       # http://localhost:3000
```

Day to day:

| Command | What it does |
|---|---|
| `npm run dev` | Run the app with hot reload |
| `npm run build && npm run start` | Run the app as a production server (faster pages) |
| `npm run data:refresh` | Fetch new data, recompute, swap it in, back it up (the in-app **Update** button runs the same) |
| `npm run data:refresh -- --compute` | Recompute only, no fetching |
| `npm run db:backup` / `npm run db:restore` | Snapshot the database to `data/backups/`, or rebuild it from the newest snapshot (`-- --list`, `-- <stamp>`) |
| `npm run sql -- "SELECT …"` | Read-only SQL over the database |

Optional: a free [FRED API key](https://fred.stlouisfed.org/docs/api/api_key.html) in
`.env.local` (`FRED_API_KEY=...`); without one the FRED fetcher uses FRED's keyless CSV
download. `SEC_USER_AGENT` (a contact string) is used for SEC requests.

Yahoo Finance rate-limits requests from outside the US; the equity fetchers fall back to
Nasdaq.com's 10-year window, see [docs/data-pipeline.md](docs/data-pipeline.md).

### Ask AI (local, free)

Every chart page has an **Ask AI** button that answers questions about the chart with
Burrito's own numbers. It needs the [opencode](https://opencode.ai) CLI
(`curl -fsSL https://opencode.ai/install | bash`); the app runs it itself, nothing else to
start. The question goes with a compact digest of the chart's data to one of opencode's
free models, through a read-only agent (`.opencode/agent/burrito-analyst.md`) that can
query the database (read-only SQL) and read `docs/`. No API key needed. Your question and
the chart digest go to the free model's provider. Details: [docs/ask-ai.md](docs/ask-ai.md).

## Hosting

Burrito is a local app; it is not deployed anywhere. The GitHub Actions workflows from the
hosted days (daily data commit, Cloudflare deploy, equity backfill) and the Wrangler config
were removed: data is not committed any more and there is no static export to deploy.
Refresh from the app's Update button or `npm run data:refresh`.

## Data sources & credits

| Source | Used for |
|---|---|
| [Binance](https://binance.com) (spot + futures) | daily OHLCV for 27 coins, open interest, long/short |
| [Coin Metrics community API](https://coinmetrics.io/community-network-data/) | BTC's daily close (USD reference rate), circulating market caps for the tracked coins and the top-150 universe behind dominance, altseason and breadth, on-chain metrics (MVRV, addresses, fees, exchange flows) |
| [blockchain.com](https://www.blockchain.com/explorer/api) | hash rate, miner revenue, BTC network stats |
| [Yahoo Finance](https://finance.yahoo.com) | daily OHLCV + adjusted close for 27 equities and 3 indices, full listing history; GLD and SLV for gold and silver spot |
| [Nasdaq.com](https://www.nasdaq.com) | equity/index OHLCV fallback when Yahoo rate-limits (10-year window) |
| [Cboe](https://www.cboe.com) | S&P 500 close-only history fallback, 1975 onward |
| [Naver Finance](https://finance.naver.com) | Samsung Electronics (005930) daily OHLCV in KRW |
| [DefiLlama](https://defillama.com) | USDT circulating supply |
| [SEC EDGAR (XBRL)](https://www.sec.gov/edgar/sec-api-documentation) | shares outstanding for equity market cap |
| [FRED](https://fred.stlouisfed.org) (St. Louis Fed) | 24 US macro series |
| [Deribit](https://www.deribit.com) | options open interest |
| [alternative.me](https://alternative.me/crypto/fear-and-greed-index/) | Fear & Greed index |
| [Wikimedia](https://wikimedia.org/api/rest_v1/) | Wikipedia pageviews |
| [CoinGecko](https://www.coingecko.com) | supply snapshots for market-cap estimates |

Indicator credits where due: Mayer Multiple (Trace Mayer), Pi Cycle (Philip Swift),
Hash Ribbons (Charles Edwards), Puell Multiple (David Puell), RSI (J. Welles Wilder),
Bull Market Support Band terminology (Benjamin Cowen).

## Inspiration & disclaimers

Burrito is **inspired by [Into The Cryptoverse](https://intothecryptoverse.com)** — the
chart catalog owes its scope to what Benjamin Cowen's platform pioneered. Everything here
is independently implemented from public data and published methods; no ITC data, code, or
proprietary models are used, and our numbers intentionally differ.

**Not financial advice. Just a burrito.** 🌯

## License

MIT — see [LICENSE](LICENSE). The code is yours to fork; the data belongs to its sources
(see their terms before commercial use).
