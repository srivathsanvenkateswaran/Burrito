/**
 * How far behind the stored data is, per source group.
 *
 * Expected dates: crypto (and the on-chain, market-cap and derivatives feeds
 * built on it) trade every day, so the newest complete bar is the last closed
 * UTC day. US-listed equities, indices, metals and the dollar index print on
 * NYSE trading days: the newest expected bar is the last trading day on or
 * before that same UTC day, skipping weekends and NYSE holidays. "Days
 * behind" counts the bars missing in between (calendar days for crypto,
 * trading days for exchange series), so Friday's close on a Sunday is 0.
 *
 * Pure: no IO, shared by /api/data/status and the tests.
 */
import { MAX_LAG_OVERRIDES } from "../../scripts/lib/freshness";

const DAY_MS = 86_400_000;

export type Calendar = "daily" | "nyse" | "weekdays";

export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** The last fully closed UTC day at `now`. */
export function lastClosedUtcDay(now: Date): string {
  return new Date(now.getTime() - DAY_MS).toISOString().slice(0, 10);
}

function ymd(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Day of week (0 = Sunday) of a YYYY-MM-DD date. */
function dow(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** The n-th `weekday` (0 = Sunday) of a month; n = -1 for the last. */
function nthWeekday(y: number, m: number, weekday: number, n: number): string {
  if (n > 0) {
    const first = dow(ymd(y, m, 1));
    return ymd(y, m, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
  }
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const last = dow(ymd(y, m, lastDay));
  return ymd(y, m, lastDay - ((last - weekday + 7) % 7));
}

/** Western Easter Sunday (anonymous Gregorian algorithm). */
function easter(y: number): string {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(y, month, day);
}

/** A fixed-date holiday on a weekend is observed Friday (Saturday) or Monday (Sunday). */
function observed(date: string): string {
  const d = dow(date);
  if (d === 6) return addDays(date, -1);
  if (d === 0) return addDays(date, 1);
  return date;
}

const holidayCache = new Map<number, Set<string>>();

/**
 * Full-day NYSE closures for a year: New Year's Day, MLK Day, Presidents' Day,
 * Good Friday, Memorial Day, Juneteenth (from 2022), Independence Day, Labor
 * Day, Thanksgiving and Christmas, with the weekend observance rules (NYSE
 * does not move New Year's Day back into December when it falls on Saturday).
 */
export function nyseHolidays(year: number): Set<string> {
  const hit = holidayCache.get(year);
  if (hit) return hit;
  const days = new Set<string>();
  const ny = ymd(year, 1, 1);
  if (dow(ny) !== 6) days.add(observed(ny));
  days.add(nthWeekday(year, 1, 1, 3)); // MLK Day
  days.add(nthWeekday(year, 2, 1, 3)); // Presidents' Day
  days.add(addDays(easter(year), -2)); // Good Friday
  days.add(nthWeekday(year, 5, 1, -1)); // Memorial Day
  if (year >= 2022) days.add(observed(ymd(year, 6, 19))); // Juneteenth
  days.add(observed(ymd(year, 7, 4)));
  days.add(nthWeekday(year, 9, 1, 1)); // Labor Day
  days.add(nthWeekday(year, 11, 4, 4)); // Thanksgiving
  days.add(observed(ymd(year, 12, 25)));
  holidayCache.set(year, days);
  return days;
}

export function isTradingDay(date: string, calendar: Calendar): boolean {
  if (calendar === "daily") return true;
  const d = dow(date);
  if (d === 0 || d === 6) return false;
  return calendar === "weekdays" || !nyseHolidays(Number(date.slice(0, 4))).has(date);
}

/** The newest date a series on `calendar` should have at `now`. */
export function expectedDate(calendar: Calendar, now: Date): string {
  let d = lastClosedUtcDay(now);
  while (!isTradingDay(d, calendar)) d = addDays(d, -1);
  return d;
}

/** Bars missing between `lastDate` and `expected` (0 when current; never negative). */
export function barsBehind(lastDate: string, expected: string, calendar: Calendar): number {
  let n = 0;
  for (let d = addDays(lastDate, 1); d <= expected; d = addDays(d, 1)) if (isTradingDay(d, calendar)) n++;
  return n;
}

export interface SourceInput {
  group: string;
  id: string;
  lastDate: string | null;
  calendar: Calendar;
  /** Counted toward the headline "days behind" (prices); others are informational. */
  headline: boolean;
}

export interface GroupStatus {
  group: string;
  /** Oldest last date among the group's series (what "data through" means for it). */
  through: string | null;
  newest: string | null;
  expected: string;
  behind: number;
  /** Series further behind than the rest of their group, for the details list. */
  lagging: { id: string; lastDate: string | null; behind: number }[];
  count: number;
  headline: boolean;
}

export interface StatusSummary {
  now: string;
  /** BTC's last date: the reference everything is "through". */
  through: string | null;
  /** Max bars behind across the headline groups and the reference asset. */
  behind: number;
  groups: GroupStatus[];
}

/** Per-id slack, in bars, before a series counts as lagging (KRX holidays etc.). */
function slackFor(id: string): number {
  return MAX_LAG_OVERRIDES[id] ? 3 : 0;
}

export function summarizeStatus(inputs: SourceInput[], now: Date, referenceId = "btc"): StatusSummary {
  const byGroup = new Map<string, SourceInput[]>();
  for (const s of inputs) byGroup.set(s.group, [...(byGroup.get(s.group) ?? []), s]);
  const groups: GroupStatus[] = [];
  for (const [group, list] of byGroup) {
    const calendar = list[0].calendar;
    const expected = expectedDate(calendar, now);
    const dated = list.filter((s) => s.lastDate);
    const sorted = dated.map((s) => s.lastDate!).sort();
    // A group is as current as its typical member: one stale coin shouldn't
    // turn the whole banner on, so use the median, and list the laggards.
    const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
    const behind = median ? barsBehind(median, expected, calendar) : 0;
    // Informational groups (FRED's monthly and quarterly series …) list no laggards.
    const lagging = (list[0].headline ? list : [])
      .map((s) => ({
        id: s.id,
        lastDate: s.lastDate,
        behind: s.lastDate ? barsBehind(s.lastDate, expected, s.calendar) : Infinity,
      }))
      .filter((s) => s.behind > behind + slackFor(s.id))
      .sort((a, b) => b.behind - a.behind)
      .map((s) => ({ ...s, behind: Number.isFinite(s.behind) ? s.behind : -1 }));
    groups.push({
      group,
      through: median,
      newest: sorted.at(-1) ?? null,
      expected,
      behind,
      lagging,
      count: list.length,
      headline: list[0].headline,
    });
  }
  const refInput = inputs.find((s) => s.id === referenceId);
  const ref = refInput?.lastDate ?? null;
  // The headline date is the reference asset's, so its own lag always counts.
  const refBehind = refInput && ref ? barsBehind(ref, expectedDate(refInput.calendar, now), refInput.calendar) : 0;
  const behind = Math.max(0, refBehind, ...groups.filter((g) => g.headline).map((g) => g.behind));
  return { now: now.toISOString(), through: ref, behind, groups };
}
