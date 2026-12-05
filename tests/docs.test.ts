import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveWikilinks } from "../src/lib/docs";

test("wikilinks resolve to /docs paths", () => {
  assert.equal(resolveWikilinks("[[risk-metric]]"), "[risk-metric](/docs/risk-metric)");
  assert.equal(resolveWikilinks("[[charts/index|Chart reference]]"), "[Chart reference](/docs/charts)");
  assert.equal(resolveWikilinks("[[index]]"), "[index](/docs/)");
});

test("a table's escaped pipe is not part of the link target", () => {
  assert.equal(
    resolveWikilinks("| [[research/chart-audit\\|Chart audit]] | x |"),
    "| [Chart audit](/docs/research/chart-audit) | x |",
  );
});
