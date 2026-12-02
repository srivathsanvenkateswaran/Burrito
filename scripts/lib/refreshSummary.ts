/**
 * One line per refresh step saying what changed, from the dataset catalog
 * before and after it: "btc +4 days", "crypto: 26 assets +4 days",
 * "FRED: 3 of 60 series updated", "37 datasets recomputed".
 */
export interface DatasetSnap {
  rowCount: number;
  lastDate: string | null;
  updatedAt: string | null;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function family(key: string): string {
  if (key === "raw/fear-greed") return "Fear & Greed";
  if (key === "raw/fed-assets") return "Fed assets";
  const m = /^raw\/([a-z0-9-]+)\//.exec(key);
  if (!m) return key.startsWith("raw/") ? "other" : "derived";
  const label: Record<string, string> = {
    fred: "FRED",
    cbta: "BIS",
    derivs: "derivatives",
    mcap: "market caps",
    "onchain-bc": "blockchain.info",
    onchain: "Coin Metrics on-chain",
    wiki: "Wikipedia",
    stables: "stablecoins",
    social: "app rank",
    universe: "universe",
    sec: "SEC",
  };
  return label[m[1]] ?? "prices";
}

export function describeChanges(
  kind: string,
  before: Map<string, DatasetSnap>,
  after: Map<string, DatasetSnap>,
): { summary: string; changes: string[] } {
  const changed = [...after.entries()].filter(([k, v]) => {
    const b = before.get(k);
    return !b || b.rowCount !== v.rowCount || b.lastDate !== v.lastDate || b.updatedAt !== v.updatedAt;
  });
  if (kind !== "fetch") {
    const n = changed.length;
    return { summary: n ? `${plural(n, "dataset")} recomputed` : "nothing to recompute", changes: changed.map(([k]) => k) };
  }
  const changes: string[] = [];
  const priceAdds = new Map<number, string[]>();
  const fams = new Map<string, { updated: number; total: number; added: number }>();
  for (const [k] of after) {
    const f = family(k);
    if (f !== "prices") fams.set(f, { ...(fams.get(f) ?? { updated: 0, total: 0, added: 0 }), total: (fams.get(f)?.total ?? 0) + 1 });
  }
  for (const [k, v] of changed) {
    const b = before.get(k);
    const added = v.rowCount - (b?.rowCount ?? 0);
    const f = family(k);
    if (f === "prices") {
      const id = k.split("/")[1];
      changes.push(`${id} ${added >= 0 ? "+" : ""}${added} → ${v.lastDate}`);
      if (added > 0) priceAdds.set(added, [...(priceAdds.get(added) ?? []), id]);
    } else {
      const s = fams.get(f)!;
      s.updated++;
      s.added += Math.max(0, added);
      changes.push(`${k.slice(4)} ${added >= 0 ? "+" : ""}${added} → ${v.lastDate ?? "?"}`);
    }
  }
  const parts: string[] = [];
  for (const [n, ids] of [...priceAdds].sort((a, b) => b[0] - a[0])) {
    const who = ids.length === 1 ? ids[0] : `${ids.length} assets (${ids.slice(0, 4).join(", ")}${ids.length > 4 ? ", …" : ""})`;
    parts.push(`${who} +${plural(n, "day")}`);
  }
  for (const [f, s] of fams) {
    if (s.updated) parts.push(`${f}: ${s.updated} of ${s.total} updated${s.added ? ` (+${s.added} rows)` : ""}`);
  }
  if (!parts.length) parts.push(changed.length ? `${plural(changed.length, "dataset")} rewritten, no new days` : "already current");
  return { summary: parts.join("; "), changes };
}
