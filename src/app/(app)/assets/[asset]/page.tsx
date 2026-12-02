import Link from "next/link";
import { notFound } from "next/navigation";
import { assetChartSlugs, getAsset, toChartAsset, type AssetDef } from "@/lib/assets";
import { chartBySlug } from "@/lib/charts";
import { chartText } from "@/lib/chartText";
import { hasMetrics, loadMetrics, loadSupply } from "@/lib/data";
import { pageData } from "@/lib/server/data";
import { fmtPct, fmtPrice } from "@/lib/format";
import { Stat, riskTone } from "@/components/StatTile";
import ChartRenderer from "@/components/chart-page/ChartRenderer";

function classLabel(cls: string): string {
  if (cls === "fx") return "FX";
  return cls.charAt(0).toUpperCase() + cls.slice(1);
}

function Chips({ def }: { def: AssetDef }) {
  return (
    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
      <span className="rounded-full border border-line px-2.5 py-0.5">{classLabel(def.class)}</span>
      <span className="rounded-full border border-line px-2.5 py-0.5">{def.sector}</span>
    </div>
  );
}

function Heading({ def }: { def: AssetDef }) {
  return (
    <header className="mb-6">
      <Chips def={def} />
      <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">
        {def.name} <span className="text-muted">{def.symbol}</span>
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">{def.about}</p>
    </header>
  );
}

function ChartGrid({ id, def }: { id: string; def: AssetDef }) {
  const slugs = assetChartSlugs(id, true);
  const chartAsset = toChartAsset(def);
  if (slugs.length === 0) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {slugs.map((slug) => {
        const def2 = chartBySlug(slug);
        if (!def2) return null;
        const text = chartText(def2, chartAsset);
        return (
          <Link
            key={slug}
            href={`/assets/${id}/${slug}`}
            className="rounded-lg border border-line bg-surface/50 p-4 transition-colors hover:border-faint/60 hover:bg-raise"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-faint">{def2.category}</div>
            <div className="mt-1 text-sm font-medium text-fg">{text.title}</div>
            <p className="mt-1 line-clamp-2 text-xs text-muted">{text.description}</p>
          </Link>
        );
      })}
    </div>
  );
}

export default async function AssetPage({ params }: { params: Promise<{ asset: string }> }) {
  const { asset: id } = await params;
  const def = getAsset(id);
  if (!def || (def.suite !== "full" && def.suite !== "supply")) notFound();

  // --- USDT: supply-only asset, no price/risk suite ---------------------
  if (def.suite === "supply") {
    const { last, updatedThrough } = await pageData(() => {
      const s = loadSupply(id);
      return { last: s.rows.at(-1), updatedThrough: s.updatedThrough };
    });
    return (
      <main className="px-4 py-6 sm:px-8 sm:py-8">
        <Heading def={def} />
        <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Supply" value={last ? `$${(last.supply / 1e9).toFixed(2)}B` : "—"} sub="circulating" />
          <Stat
            label="30d change"
            value={last?.chg30d == null ? "—" : fmtPct(last.chg30d)}
            tone={last?.chg30d == null ? undefined : last.chg30d >= 0 ? "text-gain" : "text-loss"}
          />
          <Stat
            label="90d change"
            value={last?.chg90d == null ? "—" : fmtPct(last.chg90d)}
            tone={last?.chg90d == null ? undefined : last.chg90d >= 0 ? "text-gain" : "text-loss"}
          />
          <Stat label="All-time high" value={last ? `$${(last.ath / 1e9).toFixed(2)}B` : "—"} />
        </div>
        <Link
          href={`/assets/${id}/stablecoin-supply`}
          className="inline-block rounded-lg border border-line bg-surface/50 px-4 py-3 text-sm text-fg transition-colors hover:border-faint/60 hover:bg-raise"
        >
          View the full supply chart →
        </Link>
        <footer className="mt-8 text-xs text-faint">data through {updatedThrough} · updates daily</footer>
      </main>
    );
  }

  // --- Full-suite asset without a computed suite yet (e.g. spcx: too young) ---
  const metrics = await pageData(() => {
    if (!hasMetrics(id)) return null;
    const m = loadMetrics(id);
    return { last: m.rows.at(-1)!, updatedThrough: m.updatedThrough };
  });
  if (!metrics) {
    return (
      <main className="px-4 py-6 sm:px-8 sm:py-8">
        <Heading def={def} />
        <ChartRenderer asset={id} slug="_price" />
        <p className="mt-4 max-w-2xl text-xs text-faint">
          {def.name}&apos;s listing is too recent for the fitted risk and cycle suite — those charts need
          roughly a year of history before the fit means anything. This is the raw close price so far.
        </p>
      </main>
    );
  }

  // --- Normal full-suite asset -------------------------------------------
  const { last, updatedThrough } = metrics;

  return (
    <main className="px-4 py-6 sm:px-8 sm:py-8">
      <Heading def={def} />

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat
          label="Risk"
          value={last.risk === null ? "—" : last.risk.toFixed(3)}
          tone={last.risk === null ? undefined : riskTone(last.risk)}
          sub="0 = cheap · 1 = euphoric"
        />
        <Stat
          label="Fair value"
          value={last.fair === null ? "—" : fmtPrice(last.fair, def.quote)}
          sub="fan median (τ 0.5)"
        />
        <Stat label="Mayer Multiple" value={last.mayer === null ? "—" : last.mayer.toFixed(2)} sub="price / 200d SMA" />
        <Stat label="RSI (14d)" value={last.rsi14 === null ? "—" : last.rsi14.toFixed(0)} sub="Wilder" />
        <Stat
          label="1y ROI"
          value={last.roi1y === null ? "—" : fmtPct(last.roi1y)}
          tone={last.roi1y === null ? undefined : last.roi1y >= 0 ? "text-gain" : "text-loss"}
        />
      </div>

      <section className="mb-10">
        <ChartRenderer asset={id} slug="_price" />
      </section>

      <section>
        <h2 className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
          {def.symbol}&apos;s charts
        </h2>
        <ChartGrid id={id} def={def} />
      </section>

      <footer className="mt-8 text-xs text-faint">data through {updatedThrough} · updates daily</footer>
    </main>
  );
}
