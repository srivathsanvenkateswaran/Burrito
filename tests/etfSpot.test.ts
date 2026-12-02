import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { etfToSpot, ouncesPerShare } from "../scripts/lib/etfSpot";

const GLD = { ozPerShare: 0.1, inception: "2004-11-18", feePerYear: 0.004 };

describe("etfSpot", () => {
  test("metal per share decays at the sponsor fee", () => {
    assert.equal(ouncesPerShare(GLD, "2004-11-18"), 0.1);
    // one Julian year later: 0.1 × 0.996
    const oneYear = new Date(Date.parse("2004-11-18T00:00:00Z") + 365.25 * 86_400_000).toISOString().slice(0, 10);
    assert.ok(Math.abs(ouncesPerShare(GLD, oneYear) - 0.0996) < 1e-6);
    // never more metal than at launch
    assert.equal(ouncesPerShare(GLD, "2004-01-01"), 0.1);
  });

  test("share prices become USD per ounce; volume stays the ETF's", () => {
    const [r] = etfToSpot(
      [{ date: "2004-11-18", open: 44.43, high: 44.49, low: 44.07, close: 44.38, volumeUsd: 265_924_966, volume: 5_992_000 }],
      GLD,
    );
    assert.equal(r.close, 443.8);
    assert.equal(r.open, 444.3);
    assert.equal(r.high, 444.9);
    assert.equal(r.low, 440.7);
    assert.equal(r.adjClose, 443.8);
    assert.equal(r.volumeUsd, 265_924_966);
    assert.equal(r.volume, 5_992_000);
  });
});
