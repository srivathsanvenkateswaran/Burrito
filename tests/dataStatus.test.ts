import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  barsBehind,
  expectedDate,
  isTradingDay,
  lastClosedUtcDay,
  nyseHolidays,
  summarizeStatus,
  type SourceInput,
} from "../src/lib/dataStatus";

const at = (iso: string) => new Date(iso);

describe("NYSE calendar", () => {
  test("2026 holidays, with weekend observance", () => {
    assert.deepEqual([...nyseHolidays(2026)].sort(), [
      "2026-01-01",
      "2026-01-19", // MLK
      "2026-02-16", // Presidents' Day
      "2026-04-03", // Good Friday
      "2026-05-25", // Memorial Day
      "2026-06-19", // Juneteenth
      "2026-07-03", // Independence Day (Saturday) observed Friday
      "2026-09-07", // Labor Day
      "2026-11-26", // Thanksgiving
      "2026-12-25",
    ]);
  });

  test("New Year's Day on a Saturday is not moved back into December", () => {
    // 2022-01-01 was a Saturday: no holiday on 2021-12-31.
    assert.ok(!nyseHolidays(2022).has("2021-12-31"));
    assert.ok(!nyseHolidays(2021).has("2021-12-31"));
    assert.ok(isTradingDay("2021-12-31", "nyse"));
  });

  test("Juneteenth only from 2022; Christmas on Sunday observed Monday", () => {
    assert.ok(!nyseHolidays(2021).has("2021-06-18"));
    assert.ok(nyseHolidays(2022).has("2022-06-20"));
    assert.ok(nyseHolidays(2022).has("2022-12-26"));
  });

  test("weekends and holidays are not trading days; crypto trades daily", () => {
    assert.equal(isTradingDay("2026-11-28", "nyse"), false); // Saturday
    assert.equal(isTradingDay("2026-11-26", "nyse"), false); // Thanksgiving
    assert.equal(isTradingDay("2026-11-26", "weekdays"), true);
    assert.equal(isTradingDay("2026-11-28", "daily"), true);
  });
});

describe("expected dates and bars behind", () => {
  test("crypto expects the last closed UTC day", () => {
    assert.equal(lastClosedUtcDay(at("2026-12-02T17:00:00Z")), "2026-12-01");
    assert.equal(expectedDate("daily", at("2026-12-02T00:30:00Z")), "2026-12-01");
  });

  test("equities on a Sunday expect Friday; the day after Thanksgiving expects Wednesday", () => {
    assert.equal(expectedDate("nyse", at("2026-11-29T12:00:00Z")), "2026-11-27");
    assert.equal(expectedDate("nyse", at("2026-11-27T12:00:00Z")), "2026-11-25");
  });

  test("Friday's close on a Sunday is not behind; a week away counts trading days", () => {
    assert.equal(barsBehind("2026-11-27", expectedDate("nyse", at("2026-11-29T12:00:00Z")), "nyse"), 0);
    // Wed 11-25 → Tue 12-01: Fri 27, Mon 30, Tue 1 (Thanksgiving skipped)
    assert.equal(barsBehind("2026-11-25", "2026-12-01", "nyse"), 3);
    assert.equal(barsBehind("2026-11-27", "2026-12-01", "daily"), 4);
    assert.equal(barsBehind("2026-12-01", "2026-12-01", "daily"), 0);
    assert.equal(barsBehind("2026-12-03", "2026-12-01", "daily"), 0);
  });
});

describe("summarizeStatus", () => {
  const now = at("2026-12-02T09:00:00Z");
  const crypto = (id: string, lastDate: string | null): SourceInput => ({ group: "Crypto prices", id, lastDate, calendar: "daily", headline: true });
  const stock = (id: string, lastDate: string): SourceInput => ({ group: "US equities and indices", id, lastDate, calendar: "nyse", headline: true });

  test("four days after the last look: 4 days behind, through BTC's date", () => {
    const s = summarizeStatus([crypto("btc", "2026-11-27"), crypto("eth", "2026-11-27"), stock("spx", "2026-11-25")], now);
    assert.equal(s.through, "2026-11-27");
    assert.equal(s.behind, 4);
    const eq = s.groups.find((g) => g.group === "US equities and indices")!;
    assert.equal(eq.behind, 3);
  });

  test("current data is 0 behind; one stale coin is listed, not headlined", () => {
    const s = summarizeStatus(
      [crypto("btc", "2026-12-01"), crypto("eth", "2026-12-01"), crypto("sol", "2026-12-01"), crypto("ton", "2026-11-20"), stock("spx", "2026-12-01")],
      now,
    );
    assert.equal(s.behind, 0);
    const c = s.groups.find((g) => g.group === "Crypto prices")!;
    assert.deepEqual(c.lagging.map((l) => [l.id, l.behind]), [["ton", 11]]);
  });

  test("informational groups never raise the headline", () => {
    const s = summarizeStatus(
      [crypto("btc", "2026-12-01"), { group: "Macro (FRED, BIS)", id: "fred/gdp", lastDate: "2026-07-01", calendar: "daily", headline: false }],
      now,
    );
    assert.equal(s.behind, 0);
  });

  test("the reference asset's own lag counts even when its group's median is current", () => {
    const s = summarizeStatus([crypto("btc", "2026-11-29"), crypto("eth", "2026-12-01"), crypto("sol", "2026-12-01")], now);
    assert.equal(s.behind, 2);
  });
});
