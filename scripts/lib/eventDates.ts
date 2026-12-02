/**
 * Dated events for event studies (scripts/lib/eventStudy.ts), chart markers
 * and the cycle-analogue presets: Fed rate decisions, US elections,
 * inaugurations, government shutdowns, large IPOs, Thanksgiving and BTC's
 * fake-out tops. The one place the site keeps named dates.
 *
 * Pure data and pure functions (no fs), so the app can import it too. The Fed
 * hike/cut lists are derived from FRED's daily target series, which
 * scripts/fetch-fred.ts writes to data/raw/fred/fed-target{,-upper}.json; the
 * caller loads those and passes the rows in.
 *
 * Dates are YYYY-MM-DD, US Eastern calendar days.
 */

export interface DatedEvent {
  date: string;
  label: string;
  /** Free-form tags that event-study filters select on (e.g. "midterm"). */
  tags?: string[];
  /** Scheduled but not yet happened, and may not happen (a funding deadline). */
  tentative?: boolean;
}

// --------------------------------------------------------------------------
// FOMC
// --------------------------------------------------------------------------

/**
 * FOMC policy decision dates (the statement day: the second day of a two-day
 * meeting), 2015 → 2026, plus the two unscheduled rate decisions of March
 * 2020. Source: federalreserve.gov/monetarypolicy/fomchistorical<year>.htm
 * (2015–2020) and fomccalendars.htm (2021–2026), checked 2026-12-02.
 * Unscheduled meetings and notation votes that did not set the rate (e.g.
 * 2019-10-04, 2025-08-22) are left out.
 */
export const FOMC_DECISIONS: string[] = [
  // 2015
  "2015-01-28", "2015-03-18", "2015-04-29", "2015-06-17", "2015-07-29", "2015-09-17", "2015-10-28", "2015-12-16",
  // 2016
  "2016-01-27", "2016-03-16", "2016-04-27", "2016-06-15", "2016-07-27", "2016-09-21", "2016-11-02", "2016-12-14",
  // 2017
  "2017-02-01", "2017-03-15", "2017-05-03", "2017-06-14", "2017-07-26", "2017-09-20", "2017-11-01", "2017-12-13",
  // 2018
  "2018-01-31", "2018-03-21", "2018-05-02", "2018-06-13", "2018-08-01", "2018-09-26", "2018-11-08", "2018-12-19",
  // 2019
  "2019-01-30", "2019-03-20", "2019-05-01", "2019-06-19", "2019-07-31", "2019-09-18", "2019-10-30", "2019-12-11",
  // 2020: 03-03 is the announcement of the 2 March unscheduled meeting's
  // 50bp cut; 03-15 (a Sunday) the unscheduled 100bp cut. The scheduled
  // 17–18 March meeting was cancelled.
  "2020-01-29", "2020-03-03", "2020-03-15", "2020-04-29", "2020-06-10", "2020-07-29", "2020-09-16", "2020-11-05", "2020-12-16",
  // 2021
  "2021-01-27", "2021-03-17", "2021-04-28", "2021-06-16", "2021-07-28", "2021-09-22", "2021-11-03", "2021-12-15",
  // 2022
  "2022-01-26", "2022-03-16", "2022-05-04", "2022-06-15", "2022-07-27", "2022-09-21", "2022-11-02", "2022-12-14",
  // 2023
  "2023-02-01", "2023-03-22", "2023-05-03", "2023-06-14", "2023-07-26", "2023-09-20", "2023-11-01", "2023-12-13",
  // 2024
  "2024-01-31", "2024-03-20", "2024-05-01", "2024-06-12", "2024-07-31", "2024-09-18", "2024-11-07", "2024-12-18",
  // 2025
  "2025-01-29", "2025-03-19", "2025-05-07", "2025-06-18", "2025-07-30", "2025-09-17", "2025-10-29", "2025-12-10",
  // 2026
  "2026-01-28", "2026-03-18", "2026-04-29", "2026-06-17", "2026-07-29", "2026-09-16", "2026-10-28", "2026-12-09",
];

/**
 * 2027 schedule, "tentative until confirmed at the preceding meeting"
 * (fomccalendars.htm, checked 2026-12-02). Kept apart from FOMC_DECISIONS so
 * nothing treats them as having happened.
 */
export const FOMC_TENTATIVE: string[] = [
  "2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-10-27", "2027-11-17",
];

// --------------------------------------------------------------------------
// Fed target rate: changes, first hikes, first cuts
// --------------------------------------------------------------------------

export interface RateRow {
  date: string;
  value: number;
}

export interface TargetChange {
  /** Date the new target took effect (FRED's observation date). */
  effective: string;
  /** Policy decision date: the FOMC statement day when one is listed the same or the previous day, else `effective`. */
  date: string;
  from: number;
  to: number;
  /** Percentage points, rounded to 4 dp. */
  change: number;
}

/**
 * One daily target series: DFEDTAR (single target, 1982-09-27 → 2008-12-15)
 * followed by DFEDTARU (upper limit of the target range, 2008-12-16 →). The
 * upper limit is the conventional continuation; on 2008-12-16 the target
 * went from 1.00 to a 0–0.25 range, which reads as a cut to 0.25.
 */
export function mergeFedTarget(dfedtar: RateRow[], dfedtaru: RateRow[]): RateRow[] {
  const cutoff = dfedtaru[0]?.date ?? "9999-12-31";
  return [...dfedtar.filter((r) => r.date < cutoff), ...dfedtaru].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  );
}

/** Calendar date `days` after `date` (negative for before). */
export function addDays(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`) + days * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

/**
 * Map a target change's effective date to the decision date. From 2017 the
 * new target took effect the day after the statement; in 2015–2016 and
 * before 2008 FRED dates the change on the statement day itself.
 */
export function decisionDate(effective: string, fomc: string[] = FOMC_DECISIONS): string {
  if (fomc.includes(effective)) return effective;
  const prev = addDays(effective, -1);
  if (fomc.includes(prev)) return prev;
  return effective;
}

/** Every day the target changed, oldest first. */
export function fedTargetChanges(rows: RateRow[]): TargetChange[] {
  const out: TargetChange[] = [];
  for (let i = 1; i < rows.length; i++) {
    const from = rows[i - 1].value;
    const to = rows[i].value;
    if (to === from) continue;
    out.push({
      effective: rows[i].date,
      date: decisionDate(rows[i].date),
      from,
      to,
      change: Number((to - from).toFixed(4)),
    });
  }
  return out;
}

/**
 * The FOMC began announcing target changes in February 1994. Before that the
 * DFEDTAR dates are when the New York desk implemented a change, not news
 * days, and in the 1980s the target moved by 1/16ths several times a month,
 * so the derived lists start here.
 */
export const ANNOUNCED_TARGET_SINCE = "1994-01-01";

/**
 * First hike of a hiking cycle: a target increase whose previous change was
 * a cut. This gives 1994-02-04, 1997-03-25, 1999-06-30, 2004-06-30,
 * 2015-12-16, 2022-03-16 and 2026-09-16 (decision dates).
 *
 * A "no hike in the prior six months" rule was considered and rejected: it
 * also flags 2016-12-14, the second hike of the 2015 cycle after a one-year
 * pause, which nobody counts as a new cycle.
 */
export function firstHikes(changes: TargetChange[], since = ANNOUNCED_TARGET_SINCE): TargetChange[] {
  return changes.filter((c, i) => c.change > 0 && i > 0 && changes[i - 1].change < 0 && c.date >= since);
}

/** First cut of an easing cycle: a target decrease whose previous change was a hike. */
export function firstCuts(changes: TargetChange[], since = ANNOUNCED_TARGET_SINCE): TargetChange[] {
  return changes.filter((c, i) => c.change < 0 && i > 0 && changes[i - 1].change > 0 && c.date >= since);
}

/** US midterm election years: 2014, 2018, 2022, 2026, … */
export function isMidtermYear(year: number): boolean {
  return year % 4 === 2;
}

/** US presidential election years: 2012, 2016, 2020, 2024, … */
export function isPresidentialYear(year: number): boolean {
  return year % 4 === 0;
}

/** Any hike decided in September of a midterm year: 2018-09-26, 2022-09-21, 2026-09-16. */
export function septemberMidtermHikes(
  changes: TargetChange[],
  since = ANNOUNCED_TARGET_SINCE,
): TargetChange[] {
  return changes.filter(
    (c) =>
      c.change > 0 &&
      c.date >= since &&
      c.date.slice(5, 7) === "09" &&
      isMidtermYear(Number(c.date.slice(0, 4))),
  );
}

/** "+25bp" / "−50bp" for a target change. */
export function bpLabel(change: number): string {
  const bp = Math.round(change * 100);
  return `${bp > 0 ? "+" : "−"}${Math.abs(bp)}bp`;
}

// --------------------------------------------------------------------------
// Calendar-generated dates
// --------------------------------------------------------------------------

function ymd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Day of week of a date, 0 = Sunday. */
function weekday(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** US Thanksgiving: the fourth Thursday of November. */
export function thanksgiving(year: number): string {
  const firstThursday = 1 + ((4 - weekday(year, 11, 1) + 7) % 7);
  return ymd(year, 11, firstThursday + 21);
}

/** US federal Election Day: the Tuesday after the first Monday of November (2 → 8 Nov). */
export function electionDay(year: number): string {
  const firstMonday = 1 + ((1 - weekday(year, 11, 1) + 7) % 7);
  return ymd(year, 11, firstMonday + 1);
}

function years(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** Thanksgiving of every year in [from, to], tagged "midterm" / "presidential" by election cycle. */
export function thanksgivings(from: number, to: number): DatedEvent[] {
  return years(from, to).map((y) => ({
    date: thanksgiving(y),
    label: String(y),
    tags: isMidtermYear(y) ? ["midterm"] : isPresidentialYear(y) ? ["presidential"] : [],
  }));
}

/** Every even-year federal election day in [from, to]. */
export function elections(from: number, to: number): DatedEvent[] {
  return years(from, to)
    .filter((y) => y % 2 === 0)
    .map((y) => {
      const presidential = isPresidentialYear(y);
      return {
        date: electionDay(y),
        label: `${y} ${presidential ? "presidential" : "midterm"} election`,
        tags: [presidential ? "presidential" : "midterm"],
      };
    });
}

/** Midterm election days in [from, to] as bare dates: 1978-11-07, …, 2022-11-08, 2026-11-03. */
export function midtermElectionDays(from: number, to: number): string[] {
  return elections(from, to)
    .filter((e) => e.tags?.includes("midterm"))
    .map((e) => e.date);
}

// --------------------------------------------------------------------------
// Hand-kept lists
// --------------------------------------------------------------------------

/**
 * BTC "fake-out" tops: a rally above a prior high (and the 50-week SMA) that
 * failed within weeks and unwound below the 200-week SMA. Each date is the
 * highest daily close of that rally. Anchors for the cycle-analogue overlay.
 */
export const BTC_FAKE_OUTS: DatedEvent[] = [
  { label: "Jul 2015", date: "2015-07-13" },
  { label: "Feb 2020", date: "2020-02-14" },
  { label: "Mar 2022", date: "2022-03-29" },
  { label: "Sep 2026", date: "2026-09-21" },
];

/**
 * Presidential inaugurations (20 January since 1937). In 1985 and 2013 the
 * 20th was a Sunday: the oath was taken privately that day and publicly on
 * the 21st; the term starts on the 20th either way, which is the date used.
 * Source: Joint Congressional Committee on Inaugural Ceremonies (inaugural.senate.gov).
 */
export const INAUGURATIONS: DatedEvent[] = [
  { date: "1977-01-20", label: "Carter 1977", tags: ["democrat"] },
  { date: "1981-01-20", label: "Reagan 1981", tags: ["republican"] },
  { date: "1985-01-20", label: "Reagan 1985", tags: ["republican", "second-term"] },
  { date: "1989-01-20", label: "Bush 1989", tags: ["republican"] },
  { date: "1993-01-20", label: "Clinton 1993", tags: ["democrat"] },
  { date: "1997-01-20", label: "Clinton 1997", tags: ["democrat", "second-term"] },
  { date: "2001-01-20", label: "Bush 2001", tags: ["republican"] },
  { date: "2005-01-20", label: "Bush 2005", tags: ["republican", "second-term"] },
  { date: "2009-01-20", label: "Obama 2009", tags: ["democrat"] },
  { date: "2013-01-20", label: "Obama 2013", tags: ["democrat", "second-term"] },
  { date: "2017-01-20", label: "Trump 2017", tags: ["republican", "trump"] },
  { date: "2021-01-20", label: "Biden 2021", tags: ["democrat"] },
  { date: "2025-01-20", label: "Trump 2025", tags: ["republican", "second-term", "trump"] },
];

/**
 * US federal government shutdowns since 1990: the first day without
 * appropriations (funding lapsed at midnight before it). Sources: CRS
 * R49105 "Lapses in DHS Appropriations: History and Plans" (Aug 2026, Table
 * 1) for 2013–2026, and CRS RS20348 for the 1990s. 2018-02-09 lasted a few
 * hours overnight. The two 2026 lapses hit DHS only (partial shutdowns).
 *
 * 2026-12-12 is tentative: the FY2027 continuing resolution (P.L. 119-103,
 * signed 2026-09-02) funds the government through 2026-12-11, so a lapse
 * would start on the 12th. Drop the flag, or the entry, once it resolves.
 */
export const SHUTDOWNS: DatedEvent[] = [
  { date: "1990-10-06", label: "Oct 1990", tags: ["full"] },
  { date: "1995-11-14", label: "Nov 1995", tags: ["full"] },
  { date: "1995-12-16", label: "Dec 1995", tags: ["full"] },
  { date: "2013-10-01", label: "Oct 2013", tags: ["full"] },
  { date: "2018-01-20", label: "Jan 2018", tags: ["full"] },
  { date: "2018-02-09", label: "Feb 2018", tags: ["full"] },
  { date: "2018-12-22", label: "Dec 2018", tags: ["full"] },
  { date: "2025-10-01", label: "Oct 2025", tags: ["full"] },
  { date: "2026-01-31", label: "Jan 2026 (DHS)", tags: ["partial"] },
  { date: "2026-02-14", label: "Feb 2026 (DHS)", tags: ["partial"] },
  { date: "2026-12-12", label: "Dec 2026 (deadline)", tags: ["full"], tentative: true },
];

/**
 * Large IPOs and listings, dated by first trading day (not pricing day).
 * Sources: the issuers' listing announcements; SpaceX and Anthropic checked
 * against Yahoo's `firstTradeDate` for SPCX and ANT on 2026-12-02. SpaceX
 * priced on Thursday 2026-06-11 and first traded on Friday 06-12, which is
 * also the first row of data/raw/spcx/daily.json. Coinbase was a direct
 * listing, not an underwritten IPO.
 */
export const IPOS: DatedEvent[] = [
  { date: "2012-05-18", label: "Facebook", tags: ["tech"] },
  { date: "2014-09-19", label: "Alibaba", tags: ["tech"] },
  { date: "2019-05-10", label: "Uber", tags: ["tech"] },
  { date: "2021-04-14", label: "Coinbase", tags: ["tech", "crypto"] },
  { date: "2021-11-10", label: "Rivian", tags: ["tech"] },
  { date: "2023-09-14", label: "Arm", tags: ["tech"] },
  { date: "2026-06-12", label: "SpaceX", tags: ["tech", "mega"] },
  { date: "2026-11-19", label: "Anthropic", tags: ["tech", "mega"] },
];
