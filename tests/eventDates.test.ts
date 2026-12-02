import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  bpLabel,
  decisionDate,
  electionDay,
  fedTargetChanges,
  firstCuts,
  firstHikes,
  FOMC_DECISIONS,
  mergeFedTarget,
  midtermElectionDays,
  septemberMidtermHikes,
  thanksgiving,
  thanksgivings,
  type RateRow,
} from "../scripts/lib/eventDates";

describe("calendar dates", () => {
  test("Thanksgiving is the fourth Thursday of November", () => {
    assert.equal(thanksgiving(2026), "2026-11-26");
    assert.equal(thanksgiving(2022), "2022-11-24");
    assert.equal(thanksgiving(2018), "2018-11-22");
    assert.equal(thanksgiving(2014), "2014-11-27");
    assert.equal(thanksgiving(2012), "2012-11-22"); // Nov 1 was a Thursday
    assert.deepEqual(thanksgivings(2021, 2022).map((t) => t.tags), [[], ["midterm"]]);
  });
  test("Election Day is the Tuesday after the first Monday", () => {
    assert.equal(electionDay(2026), "2026-11-03");
    assert.equal(electionDay(2022), "2022-11-08");
    assert.equal(electionDay(2018), "2018-11-06");
    assert.equal(electionDay(2014), "2014-11-04");
    assert.equal(electionDay(2024), "2024-11-05");
    assert.equal(electionDay(2016), "2016-11-08"); // Nov 1 was a Tuesday → the 8th
  });
  test("midterm election days are the even non-presidential years", () => {
    const days = midtermElectionDays(1978, 2026);
    assert.equal(days.length, 13);
    assert.equal(days[0], "1978-11-07");
    assert.equal(days[2], "1986-11-04");
    assert.deepEqual(days.slice(-3), ["2018-11-06", "2022-11-08", "2026-11-03"]);
    assert.deepEqual(midtermElectionDays(2023, 2025), []);
  });
});

describe("Fed target changes (fixture)", () => {
  const rows: RateRow[] = [
    { date: "2017-01-01", value: 1 },
    { date: "2017-03-16", value: 1.25 }, // hike, day after the 03-15 statement
    { date: "2017-06-15", value: 1.5 },
    { date: "2019-08-01", value: 1.25 }, // cut, after 07-31
    { date: "2019-09-19", value: 1 },
    { date: "2022-03-17", value: 1.25 }, // first hike after cuts
    { date: "2022-09-22", value: 2 }, // September midterm hike
  ];
  const ch = fedTargetChanges(rows);
  test("dates map to the FOMC statement day", () => {
    assert.deepEqual(
      ch.map((c) => [c.date, c.change]),
      [
        ["2017-03-15", 0.25],
        ["2017-06-14", 0.25],
        ["2019-07-31", -0.25],
        ["2019-09-18", -0.25],
        ["2022-03-16", 0.25],
        ["2022-09-21", 0.75],
      ],
    );
    assert.equal(decisionDate("2008-12-16"), "2008-12-16"); // no listed meeting: unchanged
  });
  test("first hikes, first cuts, September midterm hikes", () => {
    assert.deepEqual(firstHikes(ch).map((c) => c.date), ["2022-03-16"]);
    assert.deepEqual(firstCuts(ch).map((c) => c.date), ["2019-07-31"]);
    assert.deepEqual(septemberMidtermHikes(ch).map((c) => c.date), ["2022-09-21"]);
    assert.equal(bpLabel(0.75), "+75bp");
    assert.equal(bpLabel(-0.5), "−50bp");
  });
});

// The committed FRED files: the derived lists must match the hand-verified dates.
const fred = (id: string) =>
  JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "raw", "fred", `${id}.json`), "utf8")).rows as RateRow[];
const haveFred = fs.existsSync(path.join(process.cwd(), "data", "raw", "fred", "fed-target-upper.json"));

describe("Fed target changes (DFEDTAR + DFEDTARU)", { skip: !haveFred }, () => {
  const ch = haveFred ? fedTargetChanges(mergeFedTarget(fred("fed-target"), fred("fed-target-upper"))) : [];
  test("first hikes of each cycle since 1994", () => {
    assert.deepEqual(
      firstHikes(ch).map((c) => c.date),
      ["1994-02-04", "1997-03-25", "1999-06-30", "2004-06-30", "2015-12-16", "2022-03-16", "2026-09-16"],
    );
    // FRED's effective dates for the three post-2008 cases
    assert.deepEqual(
      firstHikes(ch, "2008-01-01").map((c) => c.effective),
      ["2015-12-16", "2022-03-17", "2026-09-17"],
    );
  });
  test("September hikes in midterm years", () => {
    assert.deepEqual(
      septemberMidtermHikes(ch).map((c) => [c.date, c.effective]),
      [
        ["2018-09-26", "2018-09-27"],
        ["2022-09-21", "2022-09-22"],
        ["2026-09-16", "2026-09-17"],
      ],
    );
  });
  test("first cuts of each easing cycle since 1994", () => {
    assert.deepEqual(
      firstCuts(ch).map((c) => c.date),
      ["1995-07-06", "1998-09-29", "2001-01-03", "2007-09-18", "2019-07-31", "2024-09-18"],
    );
  });
  test("every target change since 2015 falls on a listed FOMC decision", () => {
    const unmatched = ch.filter((c) => c.date >= "2015-01-01" && !FOMC_DECISIONS.includes(c.date));
    assert.deepEqual(unmatched, []);
  });
});
