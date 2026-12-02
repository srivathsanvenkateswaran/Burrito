/**
 * Event studies → data/metrics/<id>/event-studies.json for BTC, ETH, SOL, the
 * three US indices, gold, silver and the dollar index: each asset's path
 * around Fed rate decisions, large IPOs, government shutdowns, Thanksgiving
 * and presidential terms. Which studies a page shows is decided by the chart
 * registry (`classes`, and the opt-in lists in src/lib/classCharts.ts).
 *
 * Paths are stored normalised to each study's default day; the chart
 * re-normalises and averages them in the browser (scripts/lib/eventStudy.ts).
 * Needs data/raw/fred/fed-target{,-upper}.json (npm run data:fred) for the
 * rate studies; without them those studies are skipped with a warning.
 */
import fs from "node:fs";
import path from "node:path";
import { FULL_SUITE } from "./lib/assets";
import { jsonLines } from "./lib/computeAsset";
import { readSeries } from "./lib/marketData";
import {
  bpLabel,
  fedTargetChanges,
  firstCuts,
  firstHikes,
  INAUGURATIONS,
  IPOS,
  mergeFedTarget,
  septemberMidtermHikes,
  SHUTDOWNS,
  thanksgivings,
  type RateRow,
  type TargetChange,
} from "./lib/eventDates";
import {
  eventWindowRoi,
  summarizeStudy,
  type CloseRow,
  type EventInput,
  type EventStudiesFile,
  matchesFilter,
  type EventWindow,
  type StudyData,
} from "./lib/eventStudy";

const root = process.cwd();
/**
 * Crypto majors with a full suite, the indices, the metals and DXY. Single
 * equities are left out: most of their history here starts in 2016, too
 * short for studies whose events go back to 1994.
 */
const STUDY_CLASSES = new Set(["crypto", "index", "commodity", "fx"]);
const ASSET_IDS = FULL_SUITE.filter((a) => STUDY_CLASSES.has(a.class)).map((a) => a.id);

/**
 * Events before this date are left out for the asset. BTC's 2010 closes are
 * a handful of trades a day on the first exchanges, not a market; including
 * November 2010 drags the midterm-Thanksgiving average low from day 48
 * (−17.3%, 2014/2018/2022) to day 22 (−13.2%).
 */
const MIN_EVENT_DATE: Record<string, string> = { btc: "2011-01-01" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (date: string) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

function readFred(id: string): RateRow[] | null {
  const file = path.join(root, "data", "raw", "fred", `${id}.json`);
  if (!fs.existsSync(file)) return null;
  return (JSON.parse(fs.readFileSync(file, "utf8")) as { rows: RateRow[] }).rows;
}

/**
 * Daily closes. ETH's exchange history starts 2017-08-17, so earlier days
 * come from Coin Metrics' reference rate (data/raw/onchain/eth.json
 * PriceUSD, 2015-08-08 →, stored to 6 significant digits) — enough to cover
 * the December 2015 hike.
 */
function closes(id: string): CloseRow[] {
  const series = readSeries(id);
  const rows = (series?.rows ?? []).map((r) => ({ date: r.date, close: r.close }));
  if (id === "eth" && rows.length > 0) {
    const file = path.join(root, "data", "raw", "onchain", "eth.json");
    if (fs.existsSync(file)) {
      const onchain = JSON.parse(fs.readFileSync(file, "utf8")) as {
        rows: { date: string; PriceUSD: number | null }[];
      };
      const first = rows[0].date;
      const early = onchain.rows
        .filter((r) => r.date < first && r.PriceUSD !== null && r.PriceUSD > 0)
        .map((r) => ({ date: r.date, close: r.PriceUSD as number }));
      return [...early, ...rows];
    }
  }
  return rows;
}

interface StudyDef extends Omit<StudyData, "windows"> {
  slug: string;
  events: EventInput[];
}

const rateEvent = (c: TargetChange): EventInput => ({
  date: c.date,
  label: `${monthYear(c.date)} (${bpLabel(c.change)})`,
});

function studyDefs(): StudyDef[] {
  const defs: StudyDef[] = [];
  const dfedtar = readFred("fed-target");
  const dfedtaru = readFred("fed-target-upper");
  if (dfedtar && dfedtaru) {
    const changes = fedTargetChanges(mergeFedTarget(dfedtar, dfedtaru));
    const rate = { pre: 30, post: 365, normDays: [0, -30], valueMode: "pct" as const };
    defs.push(
      {
        slug: "roi-after-first-rate-hike",
        ...rate,
        eventNoun: "first hike",
        filters: [
          { id: "all", label: "all cycles since 1994" },
          { id: "recent", label: "2015 onward", tags: ["since-2015"] },
        ],
        events: firstHikes(changes).map((c) => ({
          ...rateEvent(c),
          tags: c.date >= "2015-01-01" ? ["since-2015"] : [],
        })),
      },
      {
        slug: "roi-after-september-midterm-hike",
        ...rate,
        eventNoun: "hike",
        filters: [{ id: "all", label: "all" }],
        events: septemberMidtermHikes(changes).map(rateEvent),
      },
      {
        slug: "roi-after-first-rate-cut",
        ...rate,
        eventNoun: "first cut",
        filters: [{ id: "all", label: "all cycles since 1994" }],
        events: firstCuts(changes).map(rateEvent),
      },
    );
  } else {
    console.warn("events: data/raw/fred/fed-target{,-upper}.json missing — skipping rate studies (run npm run data:fred)");
  }
  const lastYear = new Date().getUTCFullYear();
  defs.push(
    {
      slug: "roi-around-ipo",
      pre: 60,
      post: 180,
      normDays: [0, -30, -60],
      valueMode: "pct",
      eventNoun: "IPO",
      filters: [
        { id: "all", label: "all listed IPOs" },
        { id: "mega", label: "SpaceX & Anthropic", tags: ["mega"] },
      ],
      events: IPOS,
    },
    {
      slug: "roi-around-government-shutdown",
      pre: 60,
      post: 90,
      normDays: [-30, 0, -60],
      valueMode: "pct",
      eventNoun: "shutdown",
      filters: [
        { id: "all", label: "all shutdowns" },
        { id: "full", label: "government-wide only", tags: ["full"] },
      ],
      events: SHUTDOWNS,
    },
    {
      slug: "roi-around-thanksgiving",
      pre: 90,
      post: 90,
      normDays: [0, -30, -60, -90],
      valueMode: "pct",
      eventNoun: "Thanksgiving",
      filters: [
        { id: "midterm", label: "midterm years", tags: ["midterm"] },
        { id: "all", label: "every year" },
        { id: "presidential", label: "presidential-election years", tags: ["presidential"] },
      ],
      events: thanksgivings(1975, lastYear),
    },
    {
      slug: "presidential-term-roi",
      pre: 30,
      post: 1461,
      normDays: [0],
      valueMode: "multiple",
      eventNoun: "inauguration",
      filters: [
        { id: "all", label: "every term" },
        { id: "trump", label: "Trump terms", tags: ["trump"] },
        { id: "second", label: "second terms", tags: ["second-term"] },
      ],
      events: INAUGURATIONS,
    },
  );
  return defs;
}

/**
 * One window per event, normalised at the first of `normDays` that the
 * event's data covers (a future event can only be normalised before it).
 */
function windowsFor(rows: CloseRow[], def: StudyDef, minDate = ""): EventWindow[] {
  return def.events.filter((ev) => ev.date >= minDate).flatMap((ev) => {
    for (const normDay of def.normDays) {
      const w = eventWindowRoi(rows, [ev], { pre: def.pre, post: def.post, normDay });
      if (w.length > 0) return w;
    }
    return [];
  });
}

function main() {
  const defs = studyDefs();
  for (const id of ASSET_IDS) {
    const rows = closes(id);
    if (rows.length === 0) {
      console.warn(`events: no closes for ${id} — skipping`);
      continue;
    }
    const lastDate = rows[rows.length - 1].date;
    const file: EventStudiesFile = { updatedThrough: lastDate, studies: {} };
    const notes: string[] = [];
    for (const def of defs) {
      const { slug, events: _events, ...cfg } = def;
      void _events;
      const windows = windowsFor(rows, def, MIN_EVENT_DATE[id]);
      file.studies[slug] = { ...cfg, windows };
      const f = def.filters[0];
      const s = summarizeStudy(windows, {
        normDay: def.normDays[0],
        post: def.post,
        lastDate,
        include: (w) => matchesFilter(w, f),
      });
      const low = s.averageStats;
      notes.push(
        `${slug}: ${windows.length} events, ${s.paths.length} in "${f.label}" @ norm ${def.normDays[0]}` +
          (low?.minDay != null ? `, avg low ${low.min}% @ day ${low.minDay}` : "") +
          (s.current ? `, current ${s.current.label} day ${s.current.today}` : ""),
      );
    }
    const dir = path.join(root, "data", "metrics", id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "event-studies.json"), jsonLines(file) + "\n");
    console.log(`${id} (through ${lastDate})\n  ${notes.join("\n  ")}`);
  }
}

main();
