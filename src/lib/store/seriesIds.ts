/**
 * Raw single-value datasets → series ids in the `series`/`observations` tables.
 * A dataset with several value fields per date (Coin Metrics on-chain, Binance
 * long/short ratios) becomes one series per field.
 *
 * Ids are `<provider>:<key…>`; the provider is also each observation's
 * default `source`.
 */
export interface SeriesDef {
  seriesId: string;
  provider: string;
  providerKey: string | null;
  name: string | null;
  unit: string | null;
  frequency: string | null;
}

type Header = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

/** Which key in a row holds the date: monthly metal histories use `month` (YYYY-MM). */
export function dateKeyFor(key: string): "date" | "month" {
  return /^raw\/[a-z]+\/monthly-history$/.test(key) ? "month" : "date";
}

export function seriesDefFor(key: string, header: Header, field: string): SeriesDef {
  const unit = str(header.unit);
  const mk = (
    seriesId: string,
    provider: string,
    providerKey: string | null,
    name: string | null,
    frequency: string | null = null,
  ): SeriesDef => ({ seriesId, provider, providerKey, name, unit, frequency });

  let m: RegExpExecArray | null;
  if ((m = /^raw\/fred\/(.+)$/.exec(key))) {
    const fredId = str(header.fredId) ?? m[1].toUpperCase();
    return mk(`fred:${fredId}`, "fred", fredId, m[1]);
  }
  if (key === "raw/fed-assets") return mk("fred:WALCL", "fred", "WALCL", "fed-assets", "weekly");
  if (key === "raw/fear-greed") return mk("alternative.me:fear-greed", "alternative.me", "fng", "fear-greed", "daily");
  if ((m = /^raw\/cbta\/(.+)$/.exec(key))) {
    return mk(`bis:cbta:${m[1]}`, "bis", str(header.source), str(header.name) ?? m[1], "monthly");
  }
  if ((m = /^raw\/derivs\/(.+)$/.exec(key))) {
    const provider = m[1].startsWith("options-") ? "deribit" : "binance";
    return mk(`${provider}:${m[1]}:${field}`, provider, m[1], `${m[1]} ${field}`, "daily");
  }
  if ((m = /^raw\/mcap\/(.+)$/.exec(key))) {
    return mk(`coinmetrics:mcap:${m[1]}`, "coinmetrics", m[1], `${m[1]} market cap`, "daily");
  }
  if ((m = /^raw\/onchain-bc\/(.+)$/.exec(key))) {
    return mk(`blockchain.info:${m[1]}`, "blockchain.info", m[1], m[1], "daily");
  }
  if ((m = /^raw\/onchain\/(.+)$/.exec(key))) {
    return mk(`coinmetrics:${m[1]}:${field}`, "coinmetrics", `${m[1]}.${field}`, field, "daily");
  }
  if ((m = /^raw\/wiki\/(.+)$/.exec(key))) {
    return mk(`wikimedia:pageviews:${m[1]}`, "wikimedia", m[1], `${m[1]} pageviews`, "daily");
  }
  if ((m = /^raw\/stables\/(.+)$/.exec(key))) {
    const id = m[1] === "aggregate" ? "total" : m[1];
    return mk(`defillama:stables:${id}`, "defillama", id, `stablecoins ${id}`, "daily");
  }
  if ((m = /^raw\/social\/(.+)$/.exec(key))) {
    return mk(`apple:${m[1]}:${field}`, "apple", str(header.appId), `${m[1]} ${field}`, "daily");
  }
  if (key === "raw/gold/history-daily") {
    return mk("bundesbank:gold-fix", "bundesbank", "BBEX3.D.XAU", "gold daily fixing", "daily");
  }
  if ((m = /^raw\/([a-z]+)\/monthly-history$/.exec(key))) {
    return mk(`worldbank:${m[1]}-monthly`, "worldbank", m[1], `${m[1]} monthly average`, "monthly");
  }
  const rest = key.replace(/^raw\//, "").replace(/\//g, ":");
  return mk(`local:${rest}:${field}`, "local", null, rest, null);
}
