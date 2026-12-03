import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  contextForPath,
  contextKey,
  dateAtStart,
  describeError,
  fallbackModel,
  fmtClock,
  fmtDuration,
  fmtTokens,
  modelLabel,
  modelList,
  nextDateIndex,
  siteLink,
  starters,
  trailSummary,
} from "../src/lib/askai";

describe("Ask AI context from the URL", () => {
  test("a /charts page is Bitcoin's chart", () => {
    const ctx = contextForPath("/charts/risk");
    assert.equal(ctx?.asset, "btc");
    assert.equal(ctx?.slug, "risk");
    assert.equal(ctx?.label, "BTC · Risk Metric");
    assert.equal(contextKey(ctx), "btc/risk");
  });

  test("an asset chart page carries its asset", () => {
    const ctx = contextForPath("/assets/eth/risk");
    assert.equal(ctx?.asset, "eth");
    assert.equal(ctx?.symbol, "ETH");
    assert.equal(ctx?.assetClass, "crypto");
  });

  test("a market-wide chart has no ticker", () => {
    const ctx = contextForPath("/charts/yield-curves");
    assert.equal(ctx?.symbol, null);
    assert.equal(ctx?.label, ctx?.title);
  });

  test("other pages and unknown charts have no chart context", () => {
    for (const p of ["/", "/dashboard", "/assets/eth", "/charts/nope", "/assets/nope/risk", "/docs/ask-ai", "/tools/dca"]) {
      assert.equal(contextForPath(p), null, p);
    }
    assert.equal(contextKey(null), "general");
  });
});

describe("Ask AI site links", () => {
  test("names charts and assets, and keeps other pages as they are", () => {
    assert.deepEqual(siteLink("/charts/risk"), { href: "/charts/risk", label: "BTC · Risk Metric" });
    assert.deepEqual(siteLink("/assets/eth/risk/"), { href: "/assets/eth/risk/", label: "ETH · Risk Metric" });
    assert.equal(siteLink("/assets/eth")?.label, "Ethereum");
    assert.deepEqual(siteLink("/tools/dca"), { href: "/tools/dca" });
    assert.deepEqual(siteLink("/docs/risk-metric#fan"), { href: "/docs/risk-metric#fan" });
    assert.deepEqual(siteLink("/dashboard"), { href: "/dashboard" });
  });

  test("drops pages that don't exist", () => {
    for (const p of ["/assets/btc/drawdowns", "/charts/fair-value", "/assets/nope", "/tools/nope", "/api/ask", "/etc/passwd"]) {
      assert.equal(siteLink(p), null, p);
    }
  });
});

describe("Ask AI starters", () => {
  test("general questions without a chart", () => {
    assert.equal(starters(null).length, 4);
  });

  test("event studies ask about the average path", () => {
    const qs = starters(contextForPath("/charts/roi-after-first-rate-hike"));
    assert.match(qs[0], /average path/);
    assert.equal(qs.at(-1), "Explain this chart simply");
  });

  test("uncategorised charts fall back by asset class", () => {
    const btc = starters({ ...contextForPath("/charts/price")!, category: "Zzz" });
    assert.match(btc[1], /cycle bottoms/);
    const spx = starters({ ...contextForPath("/charts/price")!, category: "Zzz", assetClass: "index" });
    assert.match(spx[1], /drawdowns/);
  });
});

describe("Ask AI model names", () => {
  test("turns ids into names", () => {
    assert.equal(modelLabel("opencode/deepseek-v4.1-flash-free"), "DeepSeek V4.1 Flash");
    assert.equal(modelLabel("opencode/big-pickle"), "Big Pickle");
    assert.equal(modelLabel("opencode/hy4-flash-free"), "HY4 Flash");
    assert.equal(modelLabel("opencode/nemotron-3.5-super-vl-free"), "Nemotron 3.5 Super VL");
    assert.equal(modelLabel("opencode/flint-40b-free"), "Flint 40B");
    assert.equal(modelLabel("opencode/mimo-v2.6-flash-free"), "MiMo V2.6 Flash");
    assert.equal(modelLabel("something-new"), "Something New");
  });

  const ids = [
    "opencode/big-pickle",
    "opencode/tidepool-alpha-free",
    "opencode/flint-40b-free",
    "opencode/brand-new-free",
    "opencode/deepseek-v4.1-flash-free",
    "opencode/hy4-flash-free",
  ];

  test("orders the default first and the doubtful last", () => {
    const list = modelList(ids, "opencode/deepseek-v4.1-flash-free");
    assert.deepEqual(
      list.map((m) => [m.label, m.tag]),
      [
        ["DeepSeek V4.1 Flash", "Recommended"],
        ["HY4 Flash", "Fastest"],
        ["Big Pickle", undefined],
        ["Brand New", undefined],
        ["Flint 40B", "Slow"],
        ["Tidepool Alpha", "Unreliable"],
      ],
    );
    assert.equal(list[0].secs, 8);
  });

  test("offers a sound model to fall back to", () => {
    assert.equal(fallbackModel(ids, "opencode/deepseek-v4.1-flash-free", "opencode/deepseek-v4.1-flash-free")?.label, "HY4 Flash");
    assert.equal(fallbackModel(ids, "opencode/deepseek-v4.1-flash-free", "opencode/tidepool-alpha-free")?.label, "DeepSeek V4.1 Flash");
    assert.equal(fallbackModel(["opencode/flint-40b-free"], "opencode/flint-40b-free", "opencode/flint-40b-free"), null);
  });
});

describe("Ask AI time and trail", () => {
  test("clock and durations", () => {
    assert.equal(fmtClock(0), "0:00");
    assert.equal(fmtClock(7_900), "0:07");
    assert.equal(fmtClock(102_000), "1:42");
    assert.equal(fmtDuration(420), "0.4 s");
    assert.equal(fmtDuration(9_440), "9.4 s");
    assert.equal(fmtDuration(48_300), "48 s");
    assert.equal(fmtDuration(108_000), "1 min 48 s");
    assert.equal(fmtTokens(950), "950");
    assert.equal(fmtTokens(5_627), "5.6k");
    assert.equal(fmtTokens(48_200), "48k");
  });

  test("summarises the working", () => {
    assert.equal(trailSummary([{ kind: "context" }, { kind: "sql" }, { kind: "sql" }, { kind: "read" }], 9_440), "2 queries · 1 file read · 9.4 s");
    assert.equal(trailSummary([{ kind: "context" }], 6_100), "Answered from the attached data · 6.1 s");
    assert.equal(trailSummary([], null), "Answered from the conversation");
    assert.equal(trailSummary([{ kind: "sql" }], 1_000), "1 query · 1.0 s");
    assert.equal(trailSummary([{ kind: "context" }], 2_600, false), "Data attached · 2.6 s");
    assert.equal(trailSummary([{ kind: "context" }, { kind: "sql" }], 2_600, false), "1 query · 2.6 s");
    assert.equal(trailSummary([], 400, false), "0.4 s");
  });
});

describe("Ask AI errors", () => {
  test("names the failure and whether another model would help", () => {
    const timeout = describeError("No answer after 180s; the free model may be overloaded. Try again or pick another model.", "Flint 40B");
    assert.deepEqual([timeout.kind, timeout.title, timeout.switchModel], ["timeout", "Flint 40B gave no answer in time.", true]);
    const down = describeError("Model is unavailable", "Tidepool Alpha");
    assert.deepEqual([down.kind, down.switchModel, down.detail], ["model", true, "Model is unavailable"]);
    assert.equal(describeError("too many questions in flight; try again shortly").kind, "busy");
    assert.equal(describeError("Failed to fetch").kind, "offline");
    const other = describeError("opencode exited with code 1 and no answer");
    assert.deepEqual([other.kind, other.switchModel], ["other", false]);
  });
});

describe("Ask AI dates in answers", () => {
  test("reads ISO and written dates", () => {
    assert.deepEqual(dateAtStart("2022-06-18, when"), { raw: "2022-06-18", iso: "2022-06-18" });
    assert.deepEqual(dateAtStart("June 18, 2022."), { raw: "June 18, 2022", iso: "2022-06-18" });
    assert.deepEqual(dateAtStart("Nov 21 2022"), { raw: "Nov 21 2022", iso: "2022-11-21" });
    assert.deepEqual(dateAtStart("21 November 2022 low"), { raw: "21 November 2022", iso: "2022-11-21" });
    assert.deepEqual(dateAtStart("3rd Jan 2009"), { raw: "3rd Jan 2009", iso: "2009-01-03" });
  });

  test("rejects impossible dates, bare months and dates not at the start", () => {
    assert.equal(dateAtStart("2022-13-01"), null);
    assert.equal(dateAtStart("2023-02-30"), null);
    assert.equal(dateAtStart("November 2022"), null);
    assert.equal(dateAtStart("on 2022-06-18"), null);
    assert.equal(dateAtStart("12022-06-18"), null);
  });

  test("finds where the next date starts", () => {
    assert.equal(nextDateIndex("low on 2022-06-18"), 7);
    assert.equal(nextDateIndex("bottomed June 18, 2022"), 9);
    assert.equal(nextDateIndex("risk 0.136, Mayer 0.478"), -1);
  });
});
