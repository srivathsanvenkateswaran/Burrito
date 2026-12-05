-- Burrito's local database. See docs/data-pipeline.md for how each table is
-- filled. Raw tables are narrow (a new asset or series adds rows, not
-- columns); derived tables are rebuilt by the compute steps.

-------------------------------------------------------------------- raw data

-- One row per tracked asset (registry facts plus the stored series' header).
CREATE TABLE assets (
  asset_id   VARCHAR PRIMARY KEY,
  symbol     VARCHAR,
  name       VARCHAR,
  class      VARCHAR,
  sector     VARCHAR,
  quote_ccy  VARCHAR,
  source     VARCHAR,          -- price provider kind: binance, yahoo, naver, none
  listed_at  DATE,             -- first stored price row
  meta       JSON
);

-- Daily candles. `source` is per row because some series are spliced
-- (blockchain.info → Coin Metrics/Binance for BTC, a history backfill → Yahoo).
CREATE TABLE prices (
  asset_id   VARCHAR NOT NULL,
  date       DATE NOT NULL,
  open       DOUBLE,
  high       DOUBLE,
  low        DOUBLE,
  close      DOUBLE NOT NULL,
  adj_close  DOUBLE,
  volume     DOUBLE,           -- native units (shares); null on crypto
  volume_usd DOUBLE,           -- quote-currency volume
  source     VARCHAR,
  PRIMARY KEY (asset_id, date)
);

-- Every single-value time series: 'fred:DGS10', 'coinmetrics:btc:CapMVRVCur',
-- 'defillama:stables:total', 'binance:futures-oi-btc:oiUsd', 'sec:shares:aapl' …
CREATE TABLE series (
  series_id    VARCHAR PRIMARY KEY,
  provider     VARCHAR NOT NULL,
  provider_key VARCHAR,
  name         VARCHAR,
  unit         VARCHAR,
  frequency    VARCHAR,
  meta         JSON
);

CREATE TABLE observations (
  series_id VARCHAR NOT NULL,
  date      DATE NOT NULL,     -- monthly series use the first of the month
  value     DOUBLE,            -- null is kept when the source reports "no value"
  source    VARCHAR,
  PRIMARY KEY (series_id, date)
);

-- Coin Metrics top-N snapshots (data/raw/universe/top.json before the move).
CREATE TABLE universe_snapshots (
  date              DATE NOT NULL,
  rank              INTEGER NOT NULL,
  coin_id           VARCHAR NOT NULL,
  price_usd         DOUBLE,
  mcap_usd_millions DOUBLE,
  PRIMARY KEY (date, rank)
);

-- Dated market events (FOMC moves, IPOs, shutdowns, elections, halvings …),
-- from scripts/lib/eventDates.ts and the FRED rate series. Rebuilt by compute-events.
CREATE TABLE events (
  kind  VARCHAR NOT NULL,
  date  DATE NOT NULL,
  label VARCHAR,
  meta  JSON
);

---------------------------------------------------------------- catalog

-- One row per logical dataset (what used to be one JSON file). `key` is the
-- old path without `.json` (raw/btc/daily, raw/fred/dgs10, metrics/btc/ta).
-- `kind` says which table holds the rows; `columns` maps row fields to
-- series ids (kind 'series') or lists the frame's fields; `meta` is the
-- file's header (updatedAt, regression, taus …).
CREATE TABLE datasets (
  key        VARCHAR PRIMARY KEY,
  kind       VARCHAR NOT NULL,  -- prices | series | frame | blob | universe | shares
  entity     VARCHAR,           -- asset id for per-asset datasets
  columns    JSON,
  meta       JSON,
  row_count  BIGINT,
  first_date VARCHAR,
  last_date  VARCHAR,
  updated_at TIMESTAMP
);

-- Small irregular outputs kept whole (distributions, event studies, comparisons …).
CREATE TABLE blobs (
  key        VARCHAR PRIMARY KEY,
  json       JSON NOT NULL,
  updated_at TIMESTAMP
);

-------------------------------------------------------- derived (compute)

-- data/metrics/<id>/daily.json: risk model, fair value bands, moving averages.
CREATE TABLE asset_metrics (
  asset_id     VARCHAR NOT NULL,
  date         DATE NOT NULL,
  close        DOUBLE,
  fair         DOUBLE,
  band_low     DOUBLE,
  band_high    DOUBLE,
  risk         DOUBLE,
  fan_position DOUBLE,
  fair_log_reg DOUBLE,          -- btc only
  sma20w       DOUBLE,
  ema21w       DOUBLE,
  sma50w       DOUBLE,
  sma200w      DOUBLE,
  mayer        DOUBLE,
  rsi14        DOUBLE,
  roi1y        DOUBLE,
  PRIMARY KEY (asset_id, date)
);

-- data/metrics/<id>/ta.json: drawdowns, volatility, MACD, Bollinger, SMAs, supertrend.
CREATE TABLE asset_ta (
  asset_id    VARCHAR NOT NULL,
  date        DATE NOT NULL,
  close       DOUBLE,
  drawdown    DOUBLE,
  dd_intraday DOUBLE,
  vol30       DOUBLE,
  vol60       DOUBLE,
  vol180      DOUBLE,
  macd        DOUBLE,
  macd_signal DOUBLE,
  macd_hist   DOUBLE,
  bb_upper    DOUBLE,
  bb_mid      DOUBLE,
  bb_lower    DOUBLE,
  sma50d      DOUBLE,
  sma200d     DOUBLE,
  sma111d     DOUBLE,
  sma350x2    DOUBLE,
  bubble      DOUBLE,
  st_up       DOUBLE,
  st_down     DOUBLE,
  PRIMARY KEY (asset_id, date)
);

-- data/metrics/<id>/fan.json: quantile-regression fan, one price per tau (taus in datasets.meta).
CREATE TABLE asset_fan (
  asset_id VARCHAR NOT NULL,
  date     DATE NOT NULL,
  q        DOUBLE[],
  PRIMARY KEY (asset_id, date)
);

-- data/metrics/<id>/monthly-returns.json
CREATE TABLE asset_monthly_returns (
  asset_id VARCHAR NOT NULL,
  year     INTEGER NOT NULL,
  month    INTEGER NOT NULL,
  pct      DOUBLE,
  PRIMARY KEY (asset_id, year, month)
);

-- data/metrics/<id>/supply.json (stablecoins)
CREATE TABLE stable_supply (
  asset_id VARCHAR NOT NULL,
  date     DATE NOT NULL,
  supply   DOUBLE,
  chg30d   DOUBLE,
  chg90d   DOUBLE,
  ath      DOUBLE,
  PRIMARY KEY (asset_id, date)
);

-- data/metrics/mcap-aggregates.json: total crypto cap, dominance, stablecoin ratios, trend.
CREATE TABLE mcap_aggregates (
  date                DATE PRIMARY KEY,
  total               DOUBLE,
  btc_dom             DOUBLE,
  eth_dom             DOUBLE,
  alt                 DOUBLE,
  alt_ex_eth_stables  DOUBLE,
  ssr                 DOUBLE,
  stables             DOUBLE,
  usdt                DOUBLE,
  usdc                DOUBLE,
  stables_chg30d      DOUBLE,
  stables_chg90d      DOUBLE,
  stable_dom          DOUBLE,
  usdt_dom            DOUBLE,
  btc_dom_ex_stables  DOUBLE,
  btc_usdt_dom        DOUBLE,
  alt_btc             DOUBLE,
  alt_btc_usdc        DOUBLE,
  eth_btc             DOUBLE,
  fair                DOUBLE,
  fair_low            DOUBLE,
  fair_high           DOUBLE,
  trend_risk          DOUBLE
);

CREATE TABLE altseason (
  date    DATE PRIMARY KEY,
  "value" DOUBLE,
  "count" DOUBLE
);

CREATE TABLE breadth (
  date         DATE PRIMARY KEY,
  adv          DOUBLE,
  "dec"        DOUBLE,
  adv_pct      DOUBLE,
  adi          DOUBLE,
  abi          DOUBLE,
  above20w_pct DOUBLE
);

CREATE TABLE portfolios (
  date  DATE PRIMARY KEY,
  top5  DOUBLE,
  top10 DOUBLE,
  top20 DOUBLE,
  btc   DOUBLE
);

CREATE TABLE onchain_btc (
  date             DATE PRIMARY KEY,
  mvrv             DOUBLE,
  mvrv_z           DOUBLE,
  nupl             DOUBLE,
  rcap             DOUBLE,
  realized_price   DOUBLE,
  puell            DOUBLE,
  s2f              DOUBLE,
  iss_usd          DOUBLE,
  infl_pct         DOUBLE,
  thermo           DOUBLE,
  mctc             DOUBLE,
  rctc             DOUBLE,
  hash_rate        DOUBLE,
  hash_sma30       DOUBLE,
  hash_sma60       DOUBLE,
  hash_over_price  DOUBLE,
  miner_rev        DOUBLE,
  fees_usd         DOUBLE,
  adr_act          DOUBLE,
  tx_cnt           DOUBLE,
  tx_tfr_cnt       DOUBLE,
  blk_cnt          DOUBLE,
  block_size_mb    DOUBLE,
  utxo_count       DOUBLE,
  sply_ex_ntv      DOUBLE,
  flow_in_ex_usd   DOUBLE,
  flow_out_ex_usd  DOUBLE,
  flow_net_ex_usd  DOUBLE,
  sply_cur         DOUBLE,
  price            DOUBLE
);

CREATE TABLE onchain_eth (
  date           DATE PRIMARY KEY,
  adr_act        DOUBLE,
  fees_usd       DOUBLE,
  sply_cur       DOUBLE,
  iss_ntv        DOUBLE,
  mvrv           DOUBLE,
  sply_ex_ntv    DOUBLE,
  tx_cnt         DOUBLE,
  price          DOUBLE,
  realized_price DOUBLE
);

-- data/metrics/onchain-risk-btc.json: the composite and its normalised inputs.
CREATE TABLE onchain_risk_btc (
  date     DATE PRIMARY KEY,
  price    DOUBLE,
  risk     DOUBLE,
  risk_pct DOUBLE,
  mvrv     DOUBLE,
  mvrv_z   DOUBLE,
  puell    DOUBLE,
  mctc     DOUBLE,
  fees     DOUBLE
);

------------------------------------------------------------- operations

-- One row per refresh (npm run data:refresh or the in-app Update button).
CREATE TABLE update_runs (
  run_id      VARCHAR PRIMARY KEY,
  started_at  TIMESTAMP,
  finished_at TIMESTAMP,
  status      VARCHAR,           -- running | ok | partial | failed
  trigger     VARCHAR,           -- cli | app | import
  steps       JSON,
  log         VARCHAR
);

-- Last outcome per fetch step (one row per pipeline step id).
CREATE TABLE source_status (
  source          VARCHAR PRIMARY KEY,
  last_attempt_at TIMESTAMP,
  last_success_at TIMESTAMP,
  last_date       VARCHAR,
  last_error      VARCHAR
);

-- Small key/value facts: data_version (bumped by each refresh/import).
CREATE TABLE meta (
  key   VARCHAR PRIMARY KEY,
  value VARCHAR
);
