/**
 * Chart specs for the realized-price and on-chain-risk pages, plus the realized
 * price overlay merged into the BTC/ETH price chart. Split out of chartSpec.ts
 * to keep that file's switch to one line per slug. Build-time only (reads data).
 */
import { loadOnchainBtc, loadOnchainEth, loadOnchainRisk } from "./data";
import type { ChartSpec } from "./chartSpec";
import type { ChartMarker } from "../components/MultiSeriesChart";
import type { CompositeRiskInput } from "../components/CompositeRiskChart";
import type { MetricRow } from "../components/PriceChart";

export interface RegimeCross {
  date: string;
  type: "up" | "down";
}

/**
 * Dates where series `a` moves above (`up`) or below (`down`) series `b` and
 * then stays on the new side for at least `minHold` consecutive points. The
 * event is dated to the first day on the new side; brief pokes across that
 * reverse sooner are ignored. Points where either side is null are skipped.
 */
export function regimeCrosses(
  dates: string[],
  a: (number | null)[],
  b: (number | null)[],
  minHold: number,
): RegimeCross[] {
  const out: RegimeCross[] = [];
  let side: 1 | -1 | 0 = 0;
  let pendingStart = -1;
  let pendingCount = 0;
  for (let i = 0; i < dates.length; i++) {
    const x = a[i];
    const y = b[i];
    if (x === null || y === null || x === y) continue;
    const s: 1 | -1 = x > y ? 1 : -1;
    if (side === 0) {
      side = s;
      continue;
    }
    if (s === side) {
      pendingStart = -1;
      pendingCount = 0;
      continue;
    }
    if (pendingStart < 0) pendingStart = i;
    pendingCount++;
    if (pendingCount >= minHold) {
      out.push({ date: dates[pendingStart], type: s === 1 ? "up" : "down" });
      side = s;
      pendingStart = -1;
      pendingCount = 0;
    }
  }
  return out;
}

/** Red down-arrow where price breaks below realized price, green up-arrow where it reclaims it (no text: they cluster). */
function crossMarkers(events: RegimeCross[]): ChartMarker[] {
  return events.map((e) =>
    e.type === "down"
      ? { date: e.date, position: "aboveBar", color: "#de6b5a", shape: "arrowDown" }
      : { date: e.date, position: "belowBar", color: "#82b57a", shape: "arrowUp" },
  );
}

/** A crossing must hold for this many days to get a marker (filters intraday-noise flips). */
const MIN_HOLD_DAYS = 7;

function priceVsRealized(
  rows: { date: string; price: number | null; realizedPrice: number | null }[],
  symbol: string,
  from: string,
) {
  // Coin Metrics prints a 0 price on a few early-2011 days; log scales can't take it.
  const r = rows.filter((x) => x.date >= from && (x.price ?? 0) > 0 && (x.realizedPrice ?? 0) > 0);
  const dates = r.map((x) => x.date);
  const events = regimeCrosses(
    dates,
    r.map((x) => x.price),
    r.map((x) => x.realizedPrice),
    MIN_HOLD_DAYS,
  );
  return {
    kind: "multi-series" as const,
    props: {
      rightLog: true,
      series: [
        { label: `${symbol} price`, color: "#e6a144", points: r.map((x) => ({ date: x.date, value: x.price })) },
        {
          label: "realized price",
          color: "#8ba7c9",
          points: r.map((x) => ({ date: x.date, value: x.realizedPrice })),
        },
      ],
      markers: crossMarkers(events),
    },
  };
}

export function realizedPriceSpec(): ChartSpec {
  const btc = loadOnchainBtc().rows;
  const eth = loadOnchainEth().rows;
  return {
    blocks: [
      priceVsRealized(btc, "BTC", "2011-01-01"),
      { kind: "heading", props: { text: "BTC price ÷ realized price (= MVRV)" } },
      {
        kind: "metric",
        props: {
          points: btc.flatMap((x) =>
            x.date >= "2011-01-01" && x.price && x.realizedPrice
              ? [{ date: x.date, value: Number((x.price / x.realizedPrice).toFixed(4)) }]
              : [],
          ),
          color: "#8ba7c9",
          thresholds: [
            { value: 3.5, color: "rgba(222,107,90,0.7)", label: "3.5×" },
            { value: 1, color: "rgba(130,181,122,0.7)", label: "at realized price" },
          ],
        },
      },
      { kind: "heading", props: { text: "Ethereum" } },
      priceVsRealized(eth, "ETH", "2016-01-01"),
    ],
  };
}

/** Realized price per date for the assets that have one (BTC, ETH). */
function realizedByDate(assetId: string): Map<string, number> | null {
  const rows = assetId === "btc" ? loadOnchainBtc().rows : assetId === "eth" ? loadOnchainEth().rows : null;
  if (!rows) return null;
  const m = new Map<string, number>();
  for (const r of rows) if (r.realizedPrice !== null && r.realizedPrice > 0) m.set(r.date, r.realizedPrice);
  return m;
}

/** Adds `realized` to price-chart rows for BTC/ETH so PriceChart can offer the overlay; other assets pass through. */
export function withRealizedPrice<T extends MetricRow>(assetId: string, rows: T[]): T[] {
  const m = realizedByDate(assetId);
  if (!m) return rows;
  return rows.map((r) => ({ ...r, realized: m.get(r.date) ?? null }));
}

const INPUT_COLORS: Record<string, string> = {
  mvrv: "#e6a144",
  mvrvZ: "#8ba7c9",
  puell: "#82b57a",
  mctc: "#b391bf",
  fees: "#de6b5a",
};

const fmtBound = (v: number) => (Math.abs(v) >= 10 ? v.toFixed(1) : Math.abs(v) >= 0.1 ? v.toFixed(3) : v.toPrecision(2));

export function onchainRiskSpec(): ChartSpec {
  const { inputs, rows } = loadOnchainRisk();
  const r = rows.filter((x) => x.date >= "2011-01-01");
  const round3 = (v: unknown) => (typeof v === "number" ? Number(v.toFixed(3)) : null);
  const series: CompositeRiskInput[] = inputs.map((inp) => ({
    key: inp.key,
    label: inp.label,
    color: INPUT_COLORS[inp.key] ?? "#a29382",
    defaultOn: inp.default,
    values: r.map((x) => round3(x[inp.key])),
  }));
  const hasPct = r.some((x) => typeof x.riskPct === "number");
  const bandText = inputs
    .map((i) => {
      const cur = i.bands?.at(-1);
      return `${i.label} = ${i.transform}${cur ? `, current band ${fmtBound(cur.lower)}–${fmtBound(cur.upper)}` : ""}`;
    })
    .join("; ");
  return {
    blocks: [
      {
        kind: "composite-risk",
        props: {
          dates: r.map((x) => x.date),
          price: r.map((x) => x.price),
          inputs: series,
          priceLabel: "BTC",
          thresholds: [
            { value: 0.9, color: "rgba(222,107,90,0.7)", label: "0.9" },
            { value: 0.1, color: "rgba(130,181,122,0.7)", label: "0.1" },
          ],
        },
      },
      { kind: "note", props: { text: `Inputs, each scaled between its cycle floor and ceiling and clipped to 0–1: ${bandText}.` } },
      ...(hasPct
        ? ([
            { kind: "heading", props: { text: "Cycle-band composite vs. the look-ahead-free percentile version" } },
            {
              kind: "multi-series",
              props: {
                height: 300,
                series: [
                  { label: "cycle-band composite (default)", color: "#ede3d4", points: r.map((x) => ({ date: x.date, value: round3(x.risk) })) },
                  {
                    label: "expanding-percentile composite",
                    color: "#8ba7c9",
                    lineWidth: 1,
                    points: r.map((x) => ({ date: x.date, value: round3(x.riskPct) })),
                  },
                ],
                thresholds: [{ value: 0.1, color: "rgba(130,181,122,0.7)", label: "0.1" }],
              },
            },
          ] as ChartSpec["blocks"])
        : []),
    ],
  };
}
