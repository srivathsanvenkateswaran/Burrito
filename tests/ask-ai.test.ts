import { test, describe } from "node:test";
import assert from "node:assert/strict";
import type { ChartSpec } from "../src/lib/chartSpec";
import type { AssetSummary } from "../src/lib/data";
import {
  chartCatalog,
  chartContext,
  digestSpec,
  downsample,
  fmtNum,
  majorTurns,
  marketOverview,
  valueDaysAgo,
} from "../scripts/lib/chart-digest";
import { OpencodeStream, describeSql, describeStep, freeModels, parseOpencodeLine } from "../scripts/lib/opencode-events";

/** Daily points from `start` for `n` days, valued by `f(i)`. */
function daily(start: string, n: number, f: (i: number) => number | null) {
  const t0 = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => ({
    date: new Date(t0 + i * 86_400_000).toISOString().slice(0, 10),
    value: f(i),
  }));
}

describe("fmtNum", () => {
  test("scales large numbers and trims small ones", () => {
    assert.equal(fmtNum(1.8e12), "1.8T");
    assert.equal(fmtNum(245_300_000_000), "245.3B");
    assert.equal(fmtNum(12_400_000), "12.4M");
    assert.equal(fmtNum(59_978.02), "59,978");
    assert.equal(fmtNum(1.12634), "1.1263");
    assert.equal(fmtNum(0.0123456), "0.0123");
    assert.equal(fmtNum(0), "0");
    assert.equal(fmtNum(null), "n/a");
    assert.equal(fmtNum(Number.NaN), "n/a");
  });
});

describe("downsample", () => {
  test("keeps first and last and the requested count", () => {
    const items = Array.from({ length: 1000 }, (_, i) => i);
    const out = downsample(items, 40);
    assert.equal(out.length, 40);
    assert.equal(out[0], 0);
    assert.equal(out.at(-1), 999);
  });

  test("returns short inputs unchanged", () => {
    assert.deepEqual(downsample([1, 2, 3], 40), [1, 2, 3]);
  });
});

describe("valueDaysAgo", () => {
  test("finds the point on or before the target date", () => {
    const pts = daily("2024-01-01", 400, (i) => i) as { date: string; value: number }[];
    assert.deepEqual(valueDaysAgo(pts, 7), { date: "2025-01-27", value: 392 });
    assert.deepEqual(valueDaysAgo(pts, 365), { date: "2024-02-04", value: 34 });
  });

  test("returns null when history is too short or too sparse", () => {
    const pts = daily("2024-01-01", 20, (i) => i) as { date: string; value: number }[];
    assert.equal(valueDaysAgo(pts, 30), null);
    // two points a year apart: no honest 7d-ago value
    assert.equal(
      valueDaysAgo(
        [
          { date: "2023-01-01", value: 1 },
          { date: "2024-01-01", value: 2 },
        ],
        7,
      ),
      null,
    );
  });
});

describe("digestSpec", () => {
  // Risk-like metric: 2 years of daily data, low of 0.01 on day 100, high 0.95 on day 500.
  const risk = daily("2023-01-01", 731, (i) => (i === 100 ? 0.01 : i === 500 ? 0.95 : 0.5));
  const metricSpec: ChartSpec = {
    blocks: [
      {
        kind: "metric",
        props: {
          points: risk as { date: string; value: number }[],
          thresholds: [{ value: 0.8, color: "red", label: "take profit" }],
        },
      },
    ],
  };

  test("summarises a metric with latest value, extremes, thresholds and history", () => {
    const text = digestSpec(metricSpec);
    assert.match(text, /thresholds: 0\.8 = take profit/);
    assert.match(text, /latest 0\.5 on 2024-12-31/);
    assert.match(text, /all-time min 0\.01 \(2023-04-11\) · max 0\.95 \(2024-05-15\)/);
    // a bounded 0-1 series reports absolute deltas, not percentages
    assert.match(text, /7d \+0 \(from 0\.5\)/);
    assert.doesNotMatch(text, /7d [+-][\d.]+%/);
    const history = text.split("\n").find((l) => l.trim().startsWith("history:"))!;
    assert.equal(history.split(";").length, 40);
  });

  test("uses percent changes for price-like series and skips nulls", () => {
    const price = daily("2024-01-01", 400, (i) => (i < 10 ? null : 100 + i));
    const spec: ChartSpec = {
      blocks: [{ kind: "multi-series", props: { series: [{ label: "close", color: "#fff", points: price }] } }],
    };
    const text = digestSpec(spec);
    assert.match(text, /close \(390 pts, 2024-01-11 → 2025-02-03\)/);
    assert.match(text, /latest 499 on 2025-02-03 · 7d \+1\.4% \(from 492\)/);
    assert.match(text, /1y \+\d/);
  });

  test("handles day-axis, table and heatmap blocks", () => {
    const assets = [
      { id: "btc", symbol: "BTC", name: "Bitcoin", class: "crypto", suite: "full", close: 60000, chg24h: 1.1, roi30d: -22.3, roi1y: -33.6, mcap: null, risk: 0.01, shortHistory: false, mayer: 0.84, above20w: false },
    ] as AssetSummary[];
    const spec: ChartSpec = {
      blocks: [
        { kind: "heading", props: { text: "Paths" } },
        {
          kind: "days-axis",
          props: { series: [{ label: "2022 bottom", color: "#fff", points: [{ day: 0, value: 1 }, { day: 300, value: 2.5 }, { day: 600, value: 1.8 }] }] },
        },
        { kind: "asset-table", props: { assets } },
        { kind: "period-heatmap", props: { columns: ["Q1", "Q2"], returns: [{ year: 2024, period: 1, pct: 10 }, { year: 2024, period: 2, pct: -5 }] } },
      ],
    };
    const text = digestSpec(spec);
    assert.match(text, /2022 bottom: latest 1\.8 at day 600 · min 1 \(day 0\) · max 2\.5 \(day 300\)/);
    assert.match(text, /BTC \| Bitcoin \| crypto \| full \| 60,000 \| 1\.1 \| -22\.3 \| -33\.6 \| 0\.010 \| 0\.84 \| no/);
    assert.match(text, /2024: 10\.0 -5\.0/);
    assert.match(text, /\[block 1: heading\]/);
  });

  test("steps detail down to stay under the character budget", () => {
    const series = Array.from({ length: 12 }, (_, k) => ({
      label: `s${k}`,
      color: "#fff",
      points: daily("2015-01-01", 4000, (i) => 1000 + k + i),
    }));
    const spec: ChartSpec = { blocks: [{ kind: "multi-series", props: { series } }] };
    const full = digestSpec(spec, { maxChars: 1_000_000 });
    const capped = digestSpec(spec, { maxChars: 8000 });
    assert.ok(capped.length <= 8000 + 30, `capped digest is ${capped.length} chars`);
    assert.ok(capped.length < full.length);
    // every series still has its summary line
    for (let k = 0; k < 12; k++) assert.match(capped, new RegExp(`- s${k} \\(`));
  });
});

describe("digestSpec: richer block kinds", () => {
  test("price: realized price, latest candle, intraday extremes and event markers", () => {
    const rows = daily("2024-01-01", 10, (i) => 100 + i).map((p, i) => ({
      date: p.date,
      close: p.value as number,
      fair: null,
      bandLow: null,
      bandHigh: null,
      sma20w: null,
      ema21w: null,
      sma50w: null,
      sma200w: null,
      realized: 80 + i,
      ...(i >= 5 ? { o: 100 + i, h: i === 7 ? 150 : 110 + i, l: i === 6 ? 50 : 95 + i } : {}),
    }));
    const text = digestSpec({
      blocks: [
        {
          kind: "price",
          props: {
            rows,
            events: [
              { date: "2024-01-03", kind: "fomc", text: "+25bp", color: "#f00" },
              { date: "2024-01-04", kind: "fomc", text: "", color: "#f00" },
              { date: "2024-01-06", kind: "election", text: "midterm", color: "#00f" },
            ],
          },
        },
      ],
    });
    assert.match(text, /- realized price \(on-chain cost basis; overlay toggle\) \(10 pts/);
    assert.match(text, /latest 89 on 2024-01-10/);
    assert.match(text, /daily candles \(OHLC on 5 rows, 2024-01-06 → 2024-01-10/);
    assert.match(text, /latest candle 2024-01-10 O 109 H 119 L 104 C 109/);
    assert.match(text, /intraday highest high 150 \(2024-01-08\) · lowest low 50 \(2024-01-07\)/);
    assert.match(text, /FOMC decisions \(2, latest 2\): 2024-01-03 \+25bp @ 102; 2024-01-04 hold @ 103/);
    assert.match(text, /US elections \(1, latest 1\): 2024-01-06 midterm @ 105/);
  });

  test("majorTurns finds the lowest and highest value within the window", () => {
    const pts = daily("2020-01-01", 60, (i) => (i === 10 ? 1 : i === 30 ? 9 : i === 55 ? 2 : 5));
    const turns = majorTurns(
      pts.map((p) => p.date),
      pts.map((p) => p.value),
      10,
    );
    assert.deepEqual(
      turns.map((t) => [pts[t.i].date, t.kind, t.provisional]),
      [
        // the series' first point counts: its window only runs forward
        ["2020-01-01", "high", false],
        ["2020-01-11", "low", false],
        ["2020-01-31", "high", false],
        ["2020-02-25", "low", true],
      ],
    );
  });

  test("composite-risk: latest composite and inputs, plus readings at price cycle lows/highs", () => {
    const n = 1200;
    const dates = daily("2020-01-01", n, () => 0).map((p) => p.date);
    // price bottoms on day 400 and tops on day 900
    const price = dates.map((_, i) => (i === 400 ? 10 : i === 900 ? 1000 : 100));
    const a = dates.map((_, i) => (i === 400 ? 0.1 : i === 900 ? 0.9 : 0.5));
    const b = dates.map((_, i) => (i === 400 ? 0.3 : i === 900 ? 0.7 : 0.4));
    const c = dates.map(() => 0.99);
    const text = digestSpec({
      blocks: [
        {
          kind: "composite-risk",
          props: {
            dates,
            price,
            priceLabel: "BTC",
            thresholds: [{ value: 0.9, color: "red", label: "0.9" }],
            inputs: [
              { key: "a", label: "MVRV", color: "#fff", defaultOn: true, values: a },
              { key: "b", label: "Puell", color: "#fff", defaultOn: true, values: b },
              { key: "c", label: "NUPL", color: "#fff", defaultOn: false, values: c },
            ],
          },
        },
      ],
    });
    assert.match(text, /mean of the inputs switched on by default: MVRV, Puell; off by default \(reader can toggle\): NUPL/);
    assert.match(text, /latest 2023-04-14: composite 0\.450 · BTC 100 · MVRV 0\.500 · Puell 0\.400 · NUPL \(off\) 0\.990/);
    assert.match(text, /date \| turn \| BTC \| composite \| MVRV \| Puell \| NUPL \(off\)/);
    assert.match(text, /2021-02-04 \| low \| 10 \| 0\.200 \| 0\.100 \| 0\.300 \| 0\.990/);
    assert.match(text, /2022-06-19 \| high \(so far\) \| 1,000 \| 0\.800 \| 0\.900 \| 0\.700 \| 0\.990/);
  });

  test("event-study: per-event stats, averages per event set and the in-progress event", () => {
    const text = digestSpec({
      blocks: [
        {
          kind: "event-study",
          props: {
            symbol: "BTC",
            lastDate: "2024-02-10",
            pre: 10,
            post: 100,
            normDays: [0, -10],
            valueMode: "pct",
            eventNoun: "first hike",
            filters: [
              { id: "all", label: "all hikes" },
              { id: "recent", label: "recent", tags: ["recent"] },
            ],
            windows: [
              { label: "Jan 2020", date: "2020-01-01", tags: [], baseDate: "2020-01-01", inProgress: false, points: [[-10, 0], [0, 0], [30, -10], [50, -20], [90, 5], [100, 10]] },
              { label: "Jan 2021", date: "2021-01-01", tags: ["recent"], baseDate: "2021-01-01", inProgress: false, points: [[0, 0], [30, -30], [60, -40], [90, -10], [100, 0]] },
              { label: "Jan 2024", date: "2024-01-01", tags: ["recent"], baseDate: "2024-01-01", inProgress: true, points: [[0, 0], [20, -15], [40, -25]] },
            ],
          },
        },
      ],
    });
    assert.match(text, /BTC around each first hike; .* window d-10 to d\+100; y = % change from the close on day 0 \(reader can re-normalise to day -10\)/);
    assert.match(text, /Jan 2020 \| 2020-01-01 \| - \| -20% \(d\+50, 2020-02-20\) \| \+10% \(d\+100\) \| -10% \| \+5% \| n\/a \| n\/a/);
    assert.match(text, /Jan 2021 \| 2021-01-01 \| recent \| -40% \(d\+60, 2021-03-02\)/);
    assert.match(text, /Jan 2024 \[in progress\] \| 2024-01-01/);
    assert.match(text, /average of past events \[all hikes\] \(n=2\): low -30% at d\+60 .* \+30d -20% .* at d\+40: -20% ±14\.1 \(1σ\)/);
    assert.match(text, /average of past events \[recent\] \(n=1\): low -40% at d\+60 .* at d\+40: -30%/);
    assert.match(
      text,
      /IN PROGRESS: Jan 2024 \(2024-01-01\), today = day 40 \(data through 2024-02-10\): now -25% vs average of past events -20% at the same day \(-5\.0 pts vs the all-events average\); low so far -25% \(d\+40, 2024-02-10\)/,
    );
    assert.match(text, /average path \(all events\): d\+0 \+0%; .*d\+100 \+5%/);
  });

  test("cycle-phase-bars: one row per year tagged with its cycle year, plus averages", () => {
    const text = digestSpec({
      blocks: [
        {
          kind: "cycle-phase-bars",
          props: {
            categories: ["Q1", "Q2"],
            mode: "average",
            crypto: true,
            partialYear: 2019,
            years: [
              { year: 2019, values: [null, 50] },
              { year: 2020, values: [10, 20] },
              { year: 2021, values: [30, null] },
              { year: 2022, values: [-5, -6] },
            ],
          },
        },
      ],
    });
    assert.match(text, /2019 \(pre-election\/pre-halving\) \[partial\] \| \. \| 50\.0/);
    assert.match(text, /2022 \(midterm\/bear\) \[current\] \| -5\.0 \| -6\.0/);
    assert.match(text, /average all years \(n=2\) \| 20\.0 \| 20\.0/);
    assert.match(text, /average election\/halving years \(n=1: 2020\) \| 10\.0 \| 20\.0/);
  });

  test("cycle-drawdown: per-cycle table and the cycle in progress", () => {
    const base = { daysUnderwater: null, recoveryDate: null, drawdownChangePts: null, weeksChange: null };
    const text = digestSpec({
      blocks: [
        {
          kind: "cycle-drawdown",
          props: {
            cycles: [
              { ...base, peakDate: "2021-11-10", peakPrice: 69000, troughDate: "2022-11-21", troughPrice: 15800, drawdownPct: -77.1, daysToTrough: 376, weeksToTrough: 53.7, recoveryDate: "2024-03-05", daysUnderwater: 846, inProgress: false, lastDate: "2024-03-05", lastPrice: 69000, currentDrawdownPct: 0, daysSincePeak: 846 },
              { ...base, peakDate: "2025-10-06", peakPrice: 124000, troughDate: "2026-06-30", troughPrice: 58600, drawdownPct: -52.7, daysToTrough: 267, weeksToTrough: 38.1, drawdownChangePts: 24.4, weeksChange: -15.6, inProgress: true, lastDate: "2026-12-01", lastPrice: 59700, currentDrawdownPct: -51.9, daysSincePeak: 421 },
            ],
          },
        },
      ],
    });
    assert.match(text, /2021-11-10 \| 69,000 \| 2022-11-21 \| 15,800 \| -77\.1% \| 376 \(53\.7\) \| 2024-03-05 \| 846 \| -/);
    assert.match(text, /2025-10-06 \[in progress\] \| 124,000 \| 2026-06-30 \(low so far\) .* not yet \| - \| \+24\.4 pts, -15\.6 wk/);
    assert.match(text, /cycle in progress since 2025-10-06: day 421, latest close 59,700 on 2026-12-01 = -51\.9% from the peak/);
  });

  test("analogue: per-anchor path stats, the arithmetic average and the live episode", () => {
    // 400 calendar days from 2020-01-01; price 100 except a dip after each anchor
    const closes = Array.from({ length: 400 }, (_, i) => (i === 140 ? 50 : i === 390 ? 80 : 100)) as (number | null)[];
    closes[5] = null; // a day without a close
    const text = digestSpec({
      blocks: [
        {
          kind: "analogue",
          props: {
            start: "2020-01-01",
            closes,
            presets: [
              {
                id: "tops",
                label: "tops",
                pre: 10,
                post: 60,
                note: "Two tops.",
                anchors: [
                  { label: "May 2020", date: "2020-05-10" },
                  { label: "Jan 2021", date: "2021-01-01" },
                ],
              },
            ],
          },
        },
      ],
    });
    assert.match(text, /Latest close 100 on 2021-02-03/);
    assert.match(text, /preset "tops" \(d-10 to d\+60\): Two tops\./);
    assert.match(text, /anchor \| date \| anchor close \| d-10 \| low after \(day, date\) \| high after \(day\) \| \+30d \| \+60d \| latest/);
    assert.match(text, /May 2020 \| 2020-05-10 \| 100 \| \+0% \| -50% \(d\+10, 2020-05-20\) \| \+0% \(d\+0\) \| \+0% \| \+0% \| -/);
    assert.match(text, /Jan 2021 \[in progress, today = day 33\] \| 2021-01-01 .* \| \+0% now/);
    assert.match(text, /arithmetic average of finished episodes \(n=1\): \+30d \+0% · \+60d \+0% · at d\+33 \+0% vs Jan 2021 \+0%/);
  });

  test("stat tiles and tables render as compact text", () => {
    const text = digestSpec({
      blocks: [
        { kind: "stat-tiles", props: { tiles: [{ label: "Current streak", value: "8 red weeks", sub: "since week of 5 Oct 2026, -30.6%", tone: "loss" }, { label: "Longest", value: "9 weeks" }] } },
        {
          kind: "stat-table",
          props: {
            caption: "Completed weeks only.",
            columns: [{ label: "Weeks", align: "right" }, { label: "First week" }, { label: "Change", align: "right" }],
            rows: [
              { cells: ["9", "28 Mar 2022", "-37.1%"] },
              { cells: ["8", "5 Oct 2026", ""], highlight: true },
            ],
          },
        },
      ],
    });
    assert.match(text, /Current streak: 8 red weeks \(since week of 5 Oct 2026, -30\.6%\)\nLongest: 9 weeks/);
    assert.match(text, /table note: Completed weeks only\.\nWeeks \| First week \| Change\n9 \| 28 Mar 2022 \| -37\.1%\n8 \| 5 Oct 2026 \| - \(highlighted: current\)/);
  });

  test("an unknown block kind degrades to a placeholder instead of throwing", () => {
    const spec = { blocks: [{ kind: "future-kind", props: {} }] } as unknown as ChartSpec;
    assert.match(digestSpec(spec), /no digest for block kind future-kind/);
  });

  test("new kinds stay under the size budget", () => {
    const dates = daily("2012-01-01", 5000, () => 0).map((p) => p.date);
    const inputs = Array.from({ length: 7 }, (_, k) => ({
      key: `k${k}`,
      label: `input ${k}`,
      color: "#fff",
      defaultOn: k < 5,
      values: dates.map((_, i) => ((i * (k + 1)) % 100) / 100),
    }));
    const spec: ChartSpec = {
      blocks: [{ kind: "composite-risk", props: { dates, price: dates.map((_, i) => 100 + Math.sin(i / 200) * 50), inputs } }],
    };
    const capped = digestSpec(spec, { maxChars: 6000 });
    assert.ok(capped.length <= 6000 + 30, `capped digest is ${capped.length} chars`);
    assert.match(capped, /latest 2025-09-08: composite/);
  });
});

describe("chartContext and marketOverview", () => {
  test("puts prose before the digest", () => {
    const ctx = chartContext({
      slug: "risk",
      assetLabel: "Bitcoin (BTC)",
      title: "Risk Metric",
      description: "0-1 risk score",
      explanation: ["Para one.", "Para two."],
      spec: null,
      updatedThrough: "2026-11-30",
    });
    assert.match(ctx, /^CHART CONTEXT: "Risk Metric" for Bitcoin \(BTC\) \(slug risk\)/);
    assert.match(ctx, /Data through: 2026-11-30/);
    assert.match(ctx, /> Para two\./);
    assert.match(ctx, /\(no data for this chart\)/);
  });

  test("tabulates every asset", () => {
    const text = marketOverview({
      updatedAt: "2026-12-01T16:33:19.786Z",
      assets: [
        { id: "aapl", symbol: "AAPL", name: "Apple", class: "equity", suite: "full", close: 354, chg24h: -1.27, roi30d: 2.7, roi1y: 26.9, mcap: 5e12, risk: 0.99, shortHistory: false, mayer: 1.16, above20w: true },
        { id: "spcx", symbol: "SPCX", name: "SpaceX", class: "equity", suite: "full", close: 90, chg24h: 0, roi30d: null, roi1y: null, mcap: null, risk: null, shortHistory: true, mayer: null, above20w: null },
      ] as AssetSummary[],
    });
    assert.match(text, /updated 2026-12-01/);
    assert.match(text, /AAPL \| Apple \| equity \| full \| 354 \| -1\.27 \| 2\.7 \| 26\.9 \| 0\.990 \| 1\.16 \| yes/);
    assert.match(text, /SPCX .* \| n\/a \| n\/a \| n\/a \| n\/a \| n\/a$/m);
  });
});

describe("chartCatalog", () => {
  test("groups charts by category and tags scope", () => {
    const text = chartCatalog(
      [
        { slug: "risk", title: "Risk Metric", category: "Risk", scope: "asset" },
        { slug: "mvrv", title: "MVRV", category: "On-chain", scope: "btc" },
        { slug: "risk-dashboard", title: "Risk Dashboard", category: "Risk", scope: "global" },
        { slug: "weekly-streaks", title: "Weekly Streaks", category: "Price", scope: "asset", classes: ["crypto", "index"] },
        { slug: "roi-after-first-rate-hike", title: "ROI After First Rate Hike", category: "Events", scope: "asset", classes: ["crypto", "index"], assets: ["btc", "spx"] },
      ],
      "https://example.test",
    );
    assert.match(text, /^CHART CATALOG \(site https:\/\/example\.test\)/);
    assert.match(text, /\nRisk: risk \(Risk Metric\); risk-dashboard \(Risk Dashboard \[market-wide\]\)/);
    assert.match(text, /\nOn-chain: mvrv \(MVRV \[BTC only\]\)/);
    assert.match(text, /\nPrice: weekly-streaks \(Weekly Streaks \[crypto\/index only\]\)/);
    assert.match(text, /\nEvents: roi-after-first-rate-hike \(ROI After First Rate Hike \[only btc, spx\]\)/);
  });
});

describe("opencode event parser", () => {
  const root = "/repo";
  const line = (o: unknown) => JSON.stringify(o);

  test("maps text events and carries the session id", () => {
    const out = parseOpencodeLine(
      line({ type: "text", sessionID: "ses_abc123", part: { type: "text", text: "Risk is **0.01**." } }),
      root,
    );
    assert.equal(out.sessionId, "ses_abc123");
    assert.deepEqual(out.events, [{ type: "text", text: "Risk is **0.01**." }]);
  });

  test("turns a finished SQL call into a step with the query, row count and time", () => {
    const out = parseOpencodeLine(
      line({
        type: "tool_use",
        sessionID: "ses_abc123",
        part: {
          tool: "burrito_sql",
          state: {
            status: "completed",
            input: { query: "SELECT date, close FROM asset_metrics WHERE asset_id = 'btc' AND date = '2022-06-18'" },
            output: "date | close\n-----|------\n2022-06-18 | 19013.87\n(1 row)",
            time: { start: 1000, end: 1042 },
          },
        },
      }),
      root,
    );
    assert.deepEqual(out.events, [
      {
        type: "step",
        kind: "sql",
        title: "Queried risk and valuation metrics for BTC",
        detail: "SELECT date, close FROM asset_metrics WHERE asset_id = 'btc' AND date = '2022-06-18'",
        result: "1 row",
        ms: 42,
      },
    ]);
  });

  test("describes SQL by the tables and assets it touches", () => {
    assert.equal(describeSql("SHOW TABLES"), "Listed the database tables");
    assert.equal(describeSql("describe prices"), "Checked the columns of daily prices");
    assert.equal(describeSql("SELECT 1 + 1"), "Ran a calculation");
    assert.equal(
      describeSql("SELECT p.date FROM prices p JOIN asset_metrics m USING (asset_id, date) WHERE asset_id IN ('btc', 'eth')"),
      "Queried daily prices and risk and valuation metrics for BTC and ETH",
    );
    assert.equal(
      describeSql("WITH lows AS (SELECT * FROM onchain_btc), x AS (SELECT * FROM lows) SELECT * FROM x JOIN events ON true"),
      "Queried Bitcoin on-chain data and event dates",
    );
    assert.equal(describeSql("SELECT * FROM mystery_table -- from prices\nLIMIT 1"), "Queried mystery_table");
    assert.equal(describeSql("SELECT * FROM observations WHERE series_id = 'fred:DGS10'"), "Queried macro and on-chain series");
  });

  test("reports truncated and failed SQL", () => {
    const more = describeStep("burrito_sql", { status: "completed", input: { query: "SELECT * FROM prices" }, output: "…\n(200 rows, more not shown; add LIMIT/WHERE or --max-rows)" });
    assert.equal(more.result, "first 200 rows");
    const bad = describeStep("burrito_sql", { status: "completed", input: { query: "SELECT nope FROM prices" }, output: 'SQL error: Binder Error: column "nope" not found\nLINE 1' });
    assert.equal(bad.failed, true);
    assert.equal(bad.result, 'Binder Error: column "nope" not found');
  });

  test("names files by what they are", () => {
    const opts = { root, chartTitle: (slug: string) => (slug === "mvrv" ? "MVRV" : undefined) };
    assert.deepEqual(describeStep("read", { input: { filePath: "/repo/.ai-cache/charts/mvrv.md" } }, opts), {
      type: "step",
      kind: "read",
      title: "Read the MVRV chart's data",
      detail: ".ai-cache/charts/mvrv.md",
    });
    assert.equal(describeStep("read", { input: { path: ".ai-cache/charts/pi-cycle.md" } }, opts).title, "Read the pi-cycle chart's data");
    assert.equal(describeStep("read", { input: { path: "docs/risk-metric.md" } }).title, "Read the risk metric docs");
    assert.equal(describeStep("read", { input: { path: "docs/snapshot.md" } }).title, "Read today's market snapshot");
    assert.equal(describeStep("read", { input: { path: "docs/charts/cycles.md" } }).title, "Read the cycles chart explanations");
    assert.equal(describeStep("read", { input: { path: "opencode.json" } }).title, "Read opencode.json");
    assert.equal(describeStep("grep", { input: { pattern: "halving", path: "docs" } }).title, "Searched docs for “halving”");
    assert.equal(describeStep("glob", { input: { pattern: "docs/**/*.md" } }).title, "Looked for files matching docs/**/*.md");
    assert.equal(describeStep("list", { input: {} }).title, "Listed the repo");
    assert.equal(describeStep("mystery", {}).title, "Used mystery");
  });

  test("reports failed tools and opencode errors", () => {
    const failed = parseOpencodeLine(
      line({ type: "tool_use", part: { tool: "read", state: { status: "error", input: { filePath: "x.json" }, error: "File not found: x.json" } } }),
    );
    assert.deepEqual(failed.events, [
      { type: "step", kind: "read", title: "Read x.json", detail: "x.json", failed: true, result: "File not found: x.json" },
    ]);
    const err = parseOpencodeLine(line({ type: "error", error: { name: "APIError", data: { message: "rate limited" } } }));
    assert.deepEqual(err.events, [{ type: "error", message: "rate limited" }]);
  });

  test("step boundaries carry token counts; blank text and garbage are ignored", () => {
    const start = parseOpencodeLine(line({ type: "step_start", sessionID: "ses_x1y2z3" }));
    assert.deepEqual([start.events, start.boundary], [[], "start"]);
    const finish = parseOpencodeLine(
      line({ type: "step_finish", part: { tokens: { input: 123, output: 92, reasoning: 8, cache: { read: 5504, write: 0 } } } }),
    );
    assert.deepEqual([finish.events, finish.boundary, finish.usage], [[], "finish", { input: 5627, output: 100 }]);
    assert.deepEqual(parseOpencodeLine(line({ type: "text", part: { text: "  " } })).events, []);
    assert.deepEqual(parseOpencodeLine("not json").events, []);
    assert.deepEqual(parseOpencodeLine("{broken").events, []);
  });

  test("OpencodeStream says what the model is doing between lookups and sums tokens", () => {
    const s = new OpencodeStream(root);
    const tool = line({ type: "tool_use", part: { tool: "burrito_sql", state: { status: "completed", input: { query: "SHOW TABLES" }, output: "name\n(21 rows)" } } });
    const fin = line({ type: "step_finish", part: { tokens: { input: 100, output: 10 } } });
    const events = s.push(
      [line({ type: "step_start" }), tool, fin, line({ type: "step_start" }), line({ type: "text", part: { text: "Done." } }), fin, ""].join("\n"),
    );
    assert.deepEqual(events, [
      { type: "status", text: "Working out what to look up" },
      { type: "step", kind: "sql", title: "Listed the database tables", detail: "SHOW TABLES", result: "21 rows" },
      { type: "status", text: "Reading what came back" },
      { type: "status", text: "Reading what came back" },
      { type: "text", text: "Done." },
    ]);
    assert.deepEqual(s.usage, { input: 200, output: 20 });
  });

  test("OpencodeStream reassembles split lines and separates text parts", () => {
    const s = new OpencodeStream(root);
    const a = line({ type: "text", sessionID: "ses_abc123", part: { text: "First." } });
    const b = line({ type: "text", sessionID: "ses_abc123", part: { text: "Second." } });
    const events = [...s.push(a.slice(0, 10)), ...s.push(`${a.slice(10)}\n${b.slice(0, 5)}`), ...s.push(b.slice(5)), ...s.end()];
    assert.deepEqual(events, [
      { type: "text", text: "First." },
      { type: "text", text: "\n\nSecond." },
    ]);
    assert.equal(s.sessionId, "ses_abc123");
    assert.equal(s.textSeen, true);
  });

  test("freeModels keeps -free models and big-pickle only", () => {
    const out = freeModels(
      ["opencode/big-pickle", "opencode/deepseek-v4.1-flash-free", "opencode/gpt-5", "anthropic/claude-x", "", "Some banner text"].join("\n"),
    );
    assert.deepEqual(out, ["opencode/big-pickle", "opencode/deepseek-v4.1-flash-free"]);
  });
});
