import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import {
  anchoredPath,
  bullAnchors,
  dayDiff,
  episodeLows,
  lowestClose,
  median,
  monthEndCloses,
  monthRuns,
  monthlyTrend,
  ratioSeries,
  spliceMonthly,
  ytdChange,
} from "../scripts/lib/metals";
import {
  goldUsdPerOz,
  levelVsReference,
  monthlyColumn,
  parseBundesbankCsv,
  pinkSheetMonth,
  prependHistory,
} from "../scripts/lib/metalsHistory";
import { monthlyReturns, quarterlyReturns } from "../scripts/lib/metrics";
import { columnIndex, readSheet, unzip } from "../scripts/lib/xlsx";
import { sig7, yahooBarDate, yahooWindowParam } from "../scripts/lib/equityData";
import { chartAppliesTo, chartText, chartsForAsset } from "../src/lib/chartText";
import { chartBySlug } from "../src/lib/charts";
import { priceChartRows } from "../src/lib/priceRows";

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

describe("ratioSeries", () => {
  test("divides on the denominator's dates only", () => {
    const btc = [
      { date: "2024-01-05", close: 40000 },
      { date: "2024-01-06", close: 41000 }, // Saturday: no gold bar, dropped
      { date: "2024-01-08", close: 42000 },
    ];
    const gold = [
      { date: "2024-01-05", close: 2000 },
      { date: "2024-01-08", close: 2100 },
      { date: "2024-01-09", close: 2050 }, // no BTC row, dropped
    ];
    assert.deepEqual(ratioSeries(btc, gold), [
      { date: "2024-01-05", value: 20 },
      { date: "2024-01-08", value: 20 },
    ]);
  });
});

describe("ytdChange", () => {
  test("measures from the previous year's last value", () => {
    const pts = [
      { date: "2025-12-30", value: 10 },
      { date: "2025-12-31", value: 20 },
      { date: "2026-01-02", value: 18 },
      { date: "2026-06-01", value: 15 },
    ];
    near(ytdChange(pts)!, -25); // 15 / 20 - 1
  });
  test("null without a prior-year row", () => {
    assert.equal(ytdChange([{ date: "2026-01-02", value: 1 }]), null);
  });
});

test("median of odd and even counts", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
});

describe("monthly resampling", () => {
  test("monthEndCloses keeps each month's last close", () => {
    const rows = [
      { date: "2026-01-02", close: 1 },
      { date: "2026-01-30", close: 2 },
      { date: "2026-02-02", close: 3 },
      { date: "2026-02-27", close: 4 },
      { date: "2026-03-02", close: 5 },
    ];
    assert.deepEqual(monthEndCloses(rows), [
      { month: "2026-01", close: 2 },
      { month: "2026-02", close: 4 },
      { month: "2026-03", close: 5 },
    ]);
  });
  test("spliceMonthly uses history only before the recent series starts", () => {
    const history = [
      { month: "2000-07", close: 280 },
      { month: "2000-08", close: 275 },
      { month: "2000-09", close: 273 },
    ];
    const recent = [
      { month: "2000-08", close: 277 },
      { month: "2000-09", close: 270 },
    ];
    assert.deepEqual(spliceMonthly(history, recent), [
      { month: "2000-07", close: 280 },
      { month: "2000-08", close: 277 },
      { month: "2000-09", close: 270 },
    ]);
  });
  test("spliceMonthly fills a gap inside the recent series, not the months after it", () => {
    const history = ["1998-12", "1999-01", "1999-02", "1999-03", "1999-04"].map((month, i) => ({ month, close: 100 + i }));
    const recent = [
      { month: "1998-12", close: 1 },
      { month: "1999-03", close: 2 },
    ];
    assert.deepEqual(spliceMonthly(history, recent).map((m) => `${m.month}:${m.close}`), [
      "1998-12:1",
      "1999-01:101",
      "1999-02:102",
      "1999-03:2",
    ]);
  });
  test("monthRuns collapses consecutive months", () => {
    assert.deepEqual(monthRuns(["1968-04", "1968-05", "1999-01", "1999-02", "1999-03", "2001-06"]), [
      "1968-04 → 1968-05",
      "1999-01 → 1999-03",
      "2001-06",
    ]);
  });
  test("monthly and quarterly returns skip the period after a data gap", () => {
    const rows = [
      { date: "1998-11-30", close: 100 },
      { date: "1998-12-30", close: 110 },
      { date: "2000-08-30", close: 55 },
      { date: "2000-09-29", close: 66 },
    ];
    assert.deepEqual(
      monthlyReturns(rows).map((m) => [m.year, m.month, Math.round(m.pct)]),
      [
        [1998, 12, 10],
        [2000, 9, 20],
      ],
    );
    // 1998-Q4 → 2000-Q3 spans a gap and no later quarter exists, so no quarterly return
    assert.deepEqual(quarterlyReturns(rows), []);
  });
  test("monthlyTrend: 20M SMA, 21M EMA and 14M RSI by hand", () => {
    // closes 1..25: SMA20 at index 19 = mean(1..20) = 10.5; EMA21 seeds at
    // index 20 with mean(1..21) = 11, then 11 + (22 - 11) * 2/22 = 12 at index 21.
    // A strictly rising series has no losses, so RSI = 100 from index 14.
    const months = Array.from({ length: 25 }, (_, i) => ({ month: `2000-${i}`, close: i + 1 }));
    const t = monthlyTrend(months);
    assert.equal(t[18].sma20, null);
    near(t[19].sma20!, 10.5);
    assert.equal(t[19].ema21, null);
    near(t[20].ema21!, 11);
    near(t[21].ema21!, 12);
    assert.equal(t[13].rsi14, null);
    assert.equal(t[14].rsi14, 100);
  });
});

describe("episode lows", () => {
  const gold = [
    { date: "2018-08-16", close: 1176 },
    { date: "2018-09-01", close: 1200 },
    { date: "2018-12-31", close: 1280 },
  ];
  const btc = [
    { date: "2018-08-16", close: 6300 },
    { date: "2018-12-15", close: 3200 },
    { date: "2019-04-01", close: 4100 },
  ];
  test("lowestClose respects the window", () => {
    assert.deepEqual(lowestClose(btc, "2018-01-01", "2018-12-01"), { date: "2018-08-16", close: 6300 });
    assert.equal(lowestClose(btc, "2020-01-01", "2020-12-31"), null);
  });
  test("gap in calendar days after the reference low, open flag", () => {
    const [ep] = episodeLows([{ label: "2018", from: "2018-01-01", to: "2019-06-30" }], { gold, btc }, "gold", "2019-04-01");
    assert.equal(ep.lows.gold!.date, "2018-08-16");
    assert.equal(ep.lows.btc!.date, "2018-12-15");
    assert.equal(ep.gapDays.btc, 121); // Aug 16 → Dec 15: 15 + 30 + 31 + 30 + 15
    assert.equal(ep.gapDays.gold, 0);
    assert.equal(ep.open, true); // window ends 2019-06-30, data ends 2019-04-01
  });
  test("missing asset gives null gaps", () => {
    const [ep] = episodeLows([{ label: "2008", from: "2008-01-01", to: "2009-06-30" }], { gold, btc }, "gold", "2026-01-01");
    assert.equal(ep.lows.gold, null);
    assert.equal(ep.gapDays.btc, null);
    assert.equal(ep.open, false);
  });
});

describe("analogue alignment", () => {
  const rows = [
    { date: "2020-01-01", close: 10 },
    { date: "2020-01-05", close: 5 },
    { date: "2020-01-10", close: 40 },
    { date: "2020-01-20", close: 20 },
    { date: "2020-02-01", close: 30 },
  ];
  test("bullAnchors: highest close, then lowest close in the lookback", () => {
    const a = bullAnchors(rows, "2020-01-01", "2020-12-31", 7)!;
    assert.deepEqual(a.peak, { date: "2020-01-10", close: 40 });
    assert.deepEqual(a.low, { date: "2020-01-05", close: 5 });
    // a 3-day lookback starts 2020-01-07, so only the peak itself is in range
    assert.deepEqual(bullAnchors(rows, "2020-01-01", "2020-12-31", 3)!.low, { date: "2020-01-10", close: 40 });
  });
  test("anchoredPath: multiples of the anchor close on a calendar-day axis", () => {
    assert.deepEqual(anchoredPath(rows, "2020-01-10", 5, 10), [
      { day: -5, value: 0.125 },
      { day: 0, value: 1 },
      { day: 10, value: 0.5 },
    ]);
    // anchor snaps forward to the next available row
    assert.equal(anchoredPath(rows, "2020-01-08", 0, 0)![0].value, 1);
    assert.equal(anchoredPath(rows, "2021-01-01", 0, 0), null);
  });
  test("dayDiff", () => {
    assert.equal(dayDiff("2022-11-21", "2025-10-06"), 1050);
  });
});

describe("Pink Sheet parsing", () => {
  test("month labels", () => {
    assert.equal(pinkSheetMonth("1971M08"), "1971-08");
    assert.equal(pinkSheetMonth("1971"), null);
    assert.equal(pinkSheetMonth(5), null);
  });
  test("monthlyColumn finds the header and skips non-numeric cells", () => {
    const grid = [
      ["World Bank Commodity Price Data"],
      [null, "Crude oil", "Gold", "Silver"],
      [null, "($/bbl)", "($/troy oz)", "($/troy oz)"],
      ["1968M04", 1.6, 37.86, 2.2],
      ["1968M05", 1.6, "…", 2.3],
      ["notes"],
    ];
    assert.deepEqual(monthlyColumn(grid, "Gold"), [{ month: "1968-04", close: 37.86 }]);
    assert.deepEqual(monthlyColumn(grid, "Silver").map((r) => r.close), [2.2, 2.3]);
    assert.throws(() => monthlyColumn(grid, "Platinum"));
  });
});

describe("Bundesbank gold history", () => {
  test("parses SDMX-CSV by header and skips missing observations", () => {
    const csv = "\uFEFFDATAFLOW,BBK_STD_FREQ,TIME_PERIOD,OBS_VALUE,BBK_UNIT\nBBK:BBEX3(1.0),D,1968-06-18,5290,DEM\nBBK:BBEX3(1.0),D,1968-06-22,.,DEM\nBBK:BBEX3(1.0),D,1968-06-24,5293,DEM\n";
    assert.deepEqual(parseBundesbankCsv(csv), [
      { date: "1968-06-18", value: 5290 },
      { date: "1968-06-24", value: 5293 },
    ]);
  });
  test("DEM per kg and DEM per USD → USD per troy ounce, on common dates", () => {
    // 5290 / 3.9976 / 32.1507466 = 41.1590…
    const out = goldUsdPerOz(
      [
        { date: "1968-06-18", value: 5290 },
        { date: "1968-06-19", value: 5345 },
      ],
      [{ date: "1968-06-18", value: 3.9976 }],
    );
    assert.deepEqual(out, [{ date: "1968-06-18", value: 41.159 }]);
  });
  test("level vs a monthly reference is the median ratio of monthly means", () => {
    const daily = [
      { date: "2000-01-03", value: 99 },
      { date: "2000-01-04", value: 101 }, // mean 100
      { date: "2000-02-01", value: 204 }, // mean 204
      { date: "2000-03-01", value: 290 }, // mean 290
    ];
    const ref = [
      { month: "2000-01", close: 100 },
      { month: "2000-02", close: 200 },
      { month: "2000-03", close: 300 },
      { month: "2000-04", close: 400 },
    ];
    near(levelVsReference(daily, ref)!, 1); // ratios 1, 1.02, 0.9667 → median 1
    assert.equal(levelVsReference(daily, []), null);
  });
  test("prependHistory adds close-only rows before the recent series only", () => {
    const recent = [{ date: "2000-08-30", open: 1, high: 2, low: 1, close: 2, volumeUsd: 5 }];
    const out = prependHistory(
      [
        { date: "1998-12-30", value: 288 },
        { date: "2000-08-30", value: 999 },
      ],
      recent,
    );
    assert.deepEqual(out, [{ date: "1998-12-30", open: 288, high: 288, low: 288, close: 288, volumeUsd: 0 }, recent[0]]);
  });
});

/** Build a minimal deflate-compressed ZIP in memory. */
function zip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text));
    const nameBuf = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(text.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(text.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, data);
    centrals.push(central, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(files).length, 8);
  eocd.writeUInt16LE(Object.keys(files).length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}

describe("xlsx reader", () => {
  test("columnIndex", () => {
    assert.equal(columnIndex("A5"), 0);
    assert.equal(columnIndex("Z1"), 25);
    assert.equal(columnIndex("AB7"), 27);
  });
  test("reads shared strings, numbers and sparse cells from a named sheet", () => {
    const buf = zip({
      "xl/workbook.xml": '<workbook><sheets><sheet name="Hidden" sheetId="1" r:id="rId1"/><sheet name="Monthly Prices" sheetId="2" r:id="rId2"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>',
      "xl/sharedStrings.xml": "<sst><si><t>Gold</t></si><si><r><t>1968</t></r><r><t>M04</t></r></si><si><t>A &amp; B</t></si></sst>",
      "xl/worksheets/sheet1.xml": "<worksheet><sheetData/></worksheet>",
      "xl/worksheets/sheet2.xml":
        '<worksheet><sheetData><row r="1"><c r="C1" t="s"><v>0</v></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3"><v>37.86</v></c><c r="D3" t="s"><v>2</v></c></row></sheetData></worksheet>',
    });
    assert.equal(unzip(buf).size, 5);
    const grid = readSheet(buf, "Monthly Prices");
    assert.deepEqual(grid[0], [null, null, "Gold"]);
    assert.deepEqual(grid[1], []);
    assert.deepEqual(grid[2], ["1968M04", null, 37.86, "A & B"]);
    assert.deepEqual(monthlyColumn(grid, "Gold"), [{ month: "1968-04", close: 37.86 }]);
  });
});

describe("Yahoo helpers", () => {
  test("bar dates: midnight stamps under a stale DST offset and 09:30 opens", () => {
    // GC=F 2026-07-01 is stamped 04:00Z (midnight EDT); gmtoffset reports EST (-18000).
    assert.equal(yahooBarDate(Date.parse("2026-07-01T04:00:00Z") / 1000, -18000), "2026-07-01");
    // Winter midnight EST stamp.
    assert.equal(yahooBarDate(Date.parse("2026-12-01T05:00:00Z") / 1000, -18000), "2026-12-01");
    // Stock 09:30 EDT open.
    assert.equal(yahooBarDate(Date.parse("2026-07-01T13:30:00Z") / 1000, -14400), "2026-07-01");
    // Futures session that opens 18:00 the evening before.
    assert.equal(yahooBarDate(Date.parse("2026-11-30T23:00:00Z") / 1000, -18000), "2026-12-01");
  });
  test("max range is sent as an explicit period", () => {
    assert.equal(yahooWindowParam("max", 1_800_000_000), "period1=-2208988800&period2=1800000000");
    assert.equal(yahooWindowParam("1mo"), "range=1mo");
  });
  test("sig7 restores quoted prices", () => {
    assert.equal(sig7(3627.699951171875), 3627.7);
    assert.equal(sig7(42.79800033569336), 42.798);
  });
});

describe("class chart membership", () => {
  test("commodity and fx are opt-in; defaults unchanged", () => {
    const risk = chartBySlug("risk")!;
    const volume = chartBySlug("volume")!;
    const monthly = chartBySlug("monthly-trend")!;
    assert.equal(chartAppliesTo(risk, "commodity"), true);
    assert.equal(chartAppliesTo(risk, "fx"), false);
    assert.equal(chartAppliesTo(volume, "commodity"), false);
    assert.equal(chartAppliesTo(chartBySlug("benfords-law")!, "commodity"), false);
    assert.equal(chartAppliesTo(chartBySlug("benfords-law")!, "equity"), true);
    assert.equal(chartAppliesTo(monthly, "fx"), true);
    assert.equal(chartAppliesTo(monthly, "equity"), false);
    assert.equal(chartsForAsset("fx").length, 18);
    assert.equal(chartsForAsset("commodity").length, 26);
  });
  test("the opt-in list overrides a chart's own classes", () => {
    // presidential-term-roi lists crypto and index only, yet opts in for metals and DXY
    const term = chartBySlug("presidential-term-roi")!;
    assert.deepEqual(term.classes, ["crypto", "index"]);
    assert.equal(chartAppliesTo(term, "commodity"), true);
    assert.equal(chartAppliesTo(term, "fx"), true);
    assert.equal(chartAppliesTo(term, "equity"), false);
    // cycle charts stay off for DXY, which has no growth trend
    assert.equal(chartAppliesTo(chartBySlug("cycle-drawdown-stats")!, "fx"), false);
    assert.equal(chartAppliesTo(chartBySlug("cycle-drawdown-stats")!, "commodity"), true);
  });
  test("class prose overrides the Bitcoin default", () => {
    const silver = { id: "silver", symbol: "XAG", name: "Silver", class: "commodity" as const };
    assert.match(chartText(chartBySlug("price")!, silver).explanation[0], /^Silver is charted from COMEX futures/);
    // gold's longer history has its own text, ahead of the class text
    const gold = { id: "gold", symbol: "XAU", name: "Gold", class: "commodity" as const };
    assert.match(chartText(chartBySlug("price")!, gold).explanation[0], /^Gold's daily series runs from June 1968/);
    // charts without an asset override fall back to the class text
    assert.match(chartText(chartBySlug("volatility")!, gold).explanation[0], /rolling window of 30, 60 or 180 trading days/);
  });
});

describe("price-chart payload", () => {
  test("keeps every date and only the fields PriceChart draws", () => {
    const row = {
      date: "1927-12-30", close: 17.66, fair: 18, bandLow: 15, bandHigh: 20,
      sma20w: null, ema21w: null, sma50w: null, sma200w: null,
      risk: 0.5, mayer: 1, rsi14: 50, roi1y: null,
    };
    assert.deepEqual(priceChartRows([row, { ...row, date: "1928-01-03" }]).map((r) => Object.keys(r).length), [9, 9]);
    assert.equal(priceChartRows([row])[0].close, 17.66);
  });
});
