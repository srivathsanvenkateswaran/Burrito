/**
 * Saved Ask AI conversations: they round-trip through the SQLite file, a save
 * replaces the previous version, search reaches answers, bad bodies are
 * refused, and a continued conversation hands the model its earlier answers.
 */
import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "burrito-ask-history-"));
process.env.BURRITO_ASK_HISTORY = path.join(dir, "history.sqlite");

import {
  closeHistory,
  deleteConversation,
  getConversation,
  listConversations,
  parseConversation,
  saveConversation,
  titleFor,
  type ConversationInput,
} from "../src/lib/server/askHistory";
import { recapText } from "../src/lib/server/ask";
import { contextFor, fmtWhen, historyGroup, newConversationId, pathFor } from "../src/lib/askai";

after(() => {
  closeHistory();
  fs.rmSync(dir, { recursive: true, force: true });
});

const ex = (question: string, answer: string, askedAt: number) => ({
  question,
  answer,
  steps: [{ kind: "sql", title: "Queried prices", detail: "SELECT 1", result: "1 row", ms: 120 }],
  model: "opencode/deepseek-v4.1-flash-free",
  ms: 9400,
  usage: { input: 12000, output: 400 },
  askedAt,
});

function conv(id: string, exchanges: ReturnType<typeof ex>[], asset: string | null = "btc", slug: string | null = "risk"): ConversationInput {
  const parsed = parseConversation(id, { asset, slug, sessionId: "ses_abc123def", exchanges });
  if ("error" in parsed) throw new Error(parsed.error);
  return parsed;
}

describe("conversation store", () => {
  test("a saved conversation reads back exactly", () => {
    const c = conv("aaaaaaaa1", [ex("Where is risk now?", "Risk is 0.42 as of 2026-12-04.", 1000), ex("And at the 2022 low?", "0.05 on 2022-11-21.", 2000)]);
    const summary = saveConversation(c);
    assert.equal(summary.title, "Where is risk now?");
    assert.equal(summary.count, 2);
    assert.equal(summary.createdAt, 1000);
    const back = getConversation("aaaaaaaa1");
    assert.ok(back);
    assert.equal(back.sessionId, "ses_abc123def");
    assert.equal(back.asset, "btc");
    assert.deepEqual(back.exchanges, c.exchanges);
  });

  test("saving again replaces the exchanges instead of adding to them", () => {
    saveConversation(conv("aaaaaaaa1", [ex("Where is risk now?", "Risk is 0.43.", 1000)]));
    const back = getConversation("aaaaaaaa1")!;
    assert.equal(back.exchanges.length, 1);
    assert.equal(back.exchanges[0].answer, "Risk is 0.43.");
  });

  test("errors and stops are kept", () => {
    const parsed = parseConversation("bbbbbbbb2", {
      asset: null,
      slug: null,
      sessionId: null,
      exchanges: [{ ...ex("Which asset is riskiest?", "", 3000), error: "No answer after 180s", stopped: true, usage: undefined }],
    });
    assert.ok(!("error" in parsed));
    saveConversation(parsed);
    const back = getConversation("bbbbbbbb2")!;
    assert.equal(back.asset, null);
    assert.equal(back.exchanges[0].error, "No answer after 180s");
    assert.equal(back.exchanges[0].stopped, true);
    assert.equal(back.exchanges[0].usage, undefined);
  });

  test("the list is newest first and search reaches answers", () => {
    const list = listConversations();
    assert.deepEqual(list.map((c) => c.id), ["bbbbbbbb2", "aaaaaaaa1"]);
    assert.deepEqual(listConversations({ query: "0.43" }).map((c) => c.id), ["aaaaaaaa1"]);
    assert.deepEqual(listConversations({ query: "RISKIEST" }).map((c) => c.id), ["bbbbbbbb2"]);
    assert.deepEqual(listConversations({ query: "risk nothing-like-this" }), []);
  });

  test("delete removes the conversation and its exchanges", () => {
    assert.equal(deleteConversation("bbbbbbbb2"), true);
    assert.equal(getConversation("bbbbbbbb2"), null);
    assert.equal(deleteConversation("bbbbbbbb2"), false);
  });
});

describe("request validation", () => {
  test("refuses bad ids, scopes and bodies", () => {
    assert.ok("error" in parseConversation("../etc", { asset: null, slug: null, exchanges: [ex("q", "a", 1)] }));
    assert.ok("error" in parseConversation("aaaaaaaa1", { asset: "btc", slug: null, exchanges: [ex("q", "a", 1)] }));
    assert.ok("error" in parseConversation("aaaaaaaa1", { asset: "BTC;drop", slug: "risk", exchanges: [ex("q", "a", 1)] }));
    assert.ok("error" in parseConversation("aaaaaaaa1", { asset: null, slug: null, exchanges: [] }));
    assert.ok("error" in parseConversation("aaaaaaaa1", { asset: null, slug: null, exchanges: [{ question: "q" }] }));
  });

  test("a malformed session id is dropped, not stored", () => {
    const parsed = parseConversation("aaaaaaaa1", { asset: null, slug: null, sessionId: "rm -rf", exchanges: [ex("q", "a", 1)] });
    assert.ok(!("error" in parsed) && parsed.sessionId === null);
  });

  test("titles are one line and capped", () => {
    assert.equal(titleFor("  Where is\n risk  now? "), "Where is risk now?");
    assert.equal(titleFor("x".repeat(300)).length, 118);
  });
});

describe("continuing a saved conversation", () => {
  test("the recap carries the last answered exchanges, oldest first", () => {
    const history = Array.from({ length: 8 }, (_, i) => ({ question: `Q${i}`, answer: `A${i}` }));
    const recap = recapText(history)!;
    assert.equal(recap.count, 6);
    assert.ok(!recap.text.includes("Q1") && recap.text.indexOf("Q2") < recap.text.indexOf("Q7"));
    assert.match(recap.text, /attached data is current/);
  });

  test("skips empty answers and junk, and long answers are cut", () => {
    assert.equal(recapText([{ question: "Q", answer: "  " }, null, "x"]), null);
    assert.equal(recapText("not a list"), null);
    const recap = recapText([{ question: "Q", answer: "y".repeat(5000) }])!;
    assert.match(recap.text, /cut short/);
    assert.ok(recap.text.length < 3200);
  });
});

describe("history helpers", () => {
  const now = new Date(2026, 11, 5, 15, 0).getTime();
  test("groups by day", () => {
    assert.equal(historyGroup(new Date(2026, 11, 5, 0, 5).getTime(), now), "Today");
    assert.equal(historyGroup(new Date(2026, 11, 4, 23, 50).getTime(), now), "Yesterday");
    assert.equal(historyGroup(new Date(2026, 11, 1).getTime(), now), "Previous 7 days");
    assert.equal(historyGroup(new Date(2026, 10, 20).getTime(), now), "November 2026");
  });

  test("formats when", () => {
    assert.equal(fmtWhen(new Date(2026, 11, 5, 9, 7).getTime(), now), "09:07");
    assert.equal(fmtWhen(new Date(2026, 11, 3, 14, 5).getTime(), now), "Thu 14:05");
    assert.equal(fmtWhen(new Date(2026, 10, 28).getTime(), now), "Nov 28");
    assert.equal(fmtWhen(new Date(2025, 10, 28).getTime(), now), "Nov 28, 2025");
  });

  test("a saved scope maps back to its chart page", () => {
    const btc = contextFor("btc", "risk")!;
    assert.equal(btc.label, "BTC · Risk Metric");
    assert.equal(pathFor(btc), "/charts/risk");
    assert.equal(pathFor(contextFor("eth", "risk")!), "/assets/eth/risk");
    assert.equal(contextFor(null, null), null);
    assert.equal(contextFor("btc", "no-such-chart"), null);
  });

  test("conversation ids pass the server's check", () => {
    for (let i = 0; i < 50; i++) assert.match(newConversationId(), /^[a-z0-9]{8,40}$/);
  });
});
