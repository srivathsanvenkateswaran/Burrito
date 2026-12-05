"use client";

/**
 * Fetches a chart's spec from /api/chart/<asset>/<slug> (built on request
 * from the local database, src/lib/server/charts.ts) and renders its blocks.
 * Keeping the series out of the HTML and the RSC payload keeps the pages
 * small. The URL carries the data version; when a refresh bumps it, the
 * chart refetches and the old one stays on screen until the new one lands.
 */
import { Fragment, useEffect, useState } from "react";
import type { Block, ChartSpec } from "@/lib/chartSpec";
import { chartUrl, useDataVersion } from "@/components/DataVersion";
import ChartCard from "@/components/ChartCard";
import CategoryBars from "@/components/CategoryBars";
import CompositeRiskChart from "@/components/CompositeRiskChart";
import CorrelationMatrix from "@/components/CorrelationMatrix";
import CryptoHeatmap from "@/components/CryptoHeatmap";
import DataTable from "@/components/DataTable";
import DaysAxisChart from "@/components/DaysAxisChart";
import EventStudyChart from "@/components/EventStudyChart";
import HypotheticalsTable from "@/components/HypotheticalsTable";
import MaStrengthTable from "@/components/MaStrengthTable";
import MetricChart from "@/components/MetricChart";
import MilestoneChart from "@/components/MilestoneChart";
import MultiSeriesChart from "@/components/MultiSeriesChart";
import PeriodHeatmap from "@/components/PeriodHeatmap";
import PriceChart from "@/components/PriceChart";
import RiskColoredPrice from "@/components/RiskColoredPrice";
import StatTable, { StatTiles } from "@/components/StatTable";
import AssetTable from "@/components/AssetTable";
import AnalogueOverlay from "@/components/AnalogueOverlay";
import CycleDrawdownTable from "@/components/CycleDrawdownTable";
import CyclePhaseBars from "@/components/CyclePhaseBars";
import YtdRoiChart from "@/components/YtdRoiChart";

function renderBlock(block: Block) {
  switch (block.kind) {
    case "multi-series":
      return <MultiSeriesChart {...block.props} />;
    case "metric":
      return <MetricChart {...block.props} />;
    case "price":
      return <PriceChart {...block.props} />;
    case "risk-colored":
      return <RiskColoredPrice {...block.props} />;
    case "composite-risk":
      return <CompositeRiskChart {...block.props} />;
    case "days-axis":
      return <DaysAxisChart {...block.props} />;
    case "event-study":
      return <EventStudyChart {...block.props} />;
    case "milestone":
      return <MilestoneChart {...block.props} />;
    case "ytd-roi":
      return <YtdRoiChart {...block.props} />;
    case "period-heatmap":
      return (
        <ChartCard>
          <PeriodHeatmap {...block.props} />
        </ChartCard>
      );
    case "cycle-phase-bars":
      return <CyclePhaseBars {...block.props} />;
    case "cycle-drawdown":
      return <CycleDrawdownTable {...block.props} />;
    case "analogue":
      return <AnalogueOverlay {...block.props} />;
    case "category-bars":
      return <CategoryBars {...block.props} />;
    case "asset-table":
      return <AssetTable {...block.props} />;
    case "crypto-heatmap":
      return <CryptoHeatmap {...block.props} />;
    case "correlation-matrix":
      return <CorrelationMatrix {...block.props} />;
    case "ma-strength":
      return <MaStrengthTable {...block.props} />;
    case "hypotheticals":
      return <HypotheticalsTable {...block.props} />;
    case "stat-tiles":
      return <StatTiles {...block.props} />;
    case "stat-table":
      return <StatTable {...block.props} />;
    case "data-table":
      return <DataTable {...block.props} />;
    case "note":
      return <p className="text-sm text-muted">{block.props.text}</p>;
    case "heading":
      return (
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
          {block.props.text}
        </div>
      );
  }
}

/** A heading carries its own `mb-2`; every other block gets the usual 1.5rem gap. */
function spacing(blocks: Block[], i: number): string {
  if (i === 0) return "";
  return blocks[i - 1].kind === "heading" ? "" : "mt-6";
}

export default function ChartRenderer({
  asset,
  slug,
  height = 460,
}: {
  asset: string;
  /** A chart slug, or `_price` for the price chart. */
  slug: string;
  /** Plot height of the placeholder, so the page doesn't jump when data lands. */
  height?: number;
}) {
  const { version } = useDataVersion();
  const base = `${asset}/${slug}`;
  const src = chartUrl(asset, slug, version);
  // The result carries the URL it came from. A new data version for the same
  // chart keeps showing the previous spec until the refetch lands; a different
  // chart falls back to the placeholder.
  const [loaded, setLoaded] = useState<{ base: string; src: string; spec: ChartSpec | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error(`${res.status}`);
        return res.json() as Promise<ChartSpec>;
      })
      .then((data) => {
        if (!cancelled) setLoaded({ base, src, spec: data });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ base, src, spec: null });
      });
    return () => {
      cancelled = true;
    };
  }, [base, src]);

  const current = loaded && loaded.base === base && (loaded.src === src || loaded.spec) ? loaded : null;

  if (current && !current.spec) {
    return (
      <p className="text-sm text-muted">
        This chart&apos;s data could not be loaded. Reload the page to try again.
      </p>
    );
  }

  if (!current?.spec) {
    return (
      <div
        aria-busy="true"
        className="animate-pulse rounded-xl border border-line bg-surface/50 shadow-[inset_0_1px_0_rgba(237,227,212,0.04)]"
      >
        <div className="h-[45px] border-b border-line/70" />
        <div className="p-3">
          <div className="w-full rounded-lg bg-raise/60" style={{ height }} />
        </div>
      </div>
    );
  }

  // Keyed by URL: a refetch after a data refresh remounts the charts with the new series.
  return (
    <Fragment key={current.src}>
      {current.spec.blocks.map((block, i) => (
        <div key={i} className={spacing(current.spec!.blocks, i)}>
          {renderBlock(block)}
        </div>
      ))}
    </Fragment>
  );
}
