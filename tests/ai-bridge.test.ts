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
  marketOverview,
  valueDaysAgo,
} from "../scripts/lib/chart-digest";
import { OpencodeStream, describeTool, freeModels, parseOpencodeLine } from "../scripts/lib/opencode-events";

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
      ],
      "https://example.test",
    );
    assert.match(text, /^CHART CATALOG \(site https:\/\/example\.test\)/);
    assert.match(text, /\nRisk: risk \(Risk Metric\); risk-dashboard \(Risk Dashboard \[market-wide\]\)/);
    assert.match(text, /\nOn-chain: mvrv \(MVRV \[BTC only\]\)/);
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

  test("turns tool calls into status lines with repo-relative paths", () => {
    const out = parseOpencodeLine(
      line({
        type: "tool_use",
        sessionID: "ses_abc123",
        part: { tool: "read", state: { status: "completed", input: { filePath: "/repo/data/metrics/btc/daily.json" } } },
      }),
      root,
    );
    assert.deepEqual(out.events, [{ type: "status", text: "Reading data/metrics/btc/daily.json…" }]);
    assert.equal(describeTool("grep", { pattern: '"date":"2022-06-18"', path: "data/metrics/eth/daily.json" }), 'Searching data/metrics/eth/daily.json for "date":"2022-06-18"…');
    assert.equal(describeTool("glob", { pattern: "docs/**/*.md" }), "Looking for docs/**/*.md…");
    assert.equal(describeTool("mystery", {}), "Using mystery…");
  });

  test("reports failed tools and opencode errors", () => {
    const failed = parseOpencodeLine(line({ type: "tool_use", part: { tool: "read", state: { status: "error", input: { filePath: "x.json" } } } }));
    assert.deepEqual(failed.events, [{ type: "status", text: "Reading x.json failed" }]);
    const err = parseOpencodeLine(line({ type: "error", error: { name: "APIError", data: { message: "rate limited" } } }));
    assert.deepEqual(err.events, [{ type: "error", message: "rate limited" }]);
  });

  test("ignores step events, blank text and garbage", () => {
    assert.deepEqual(parseOpencodeLine(line({ type: "step_start", sessionID: "ses_x1y2z3" })).events, []);
    assert.deepEqual(parseOpencodeLine(line({ type: "step_finish", part: { cost: 0 } })).events, []);
    assert.deepEqual(parseOpencodeLine(line({ type: "text", part: { text: "  " } })).events, []);
    assert.deepEqual(parseOpencodeLine("not json").events, []);
    assert.deepEqual(parseOpencodeLine("{broken").events, []);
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
