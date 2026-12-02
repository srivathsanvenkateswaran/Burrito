/**
 * Named anchor dates for the cycle-analogue overlay. Pure data plus the
 * calendar helpers that turn a daily close array into anchor-aligned paths;
 * safe on the client.
 */

export interface AnalogueAnchor {
  label: string;
  date: string; // YYYY-MM-DD
}

export interface AnaloguePreset {
  id: string;
  label: string;
  anchors: AnalogueAnchor[];
  /** Days shown before and after each anchor. */
  pre: number;
  post: number;
  /** One line on what the anchors are. */
  note: string;
}

/**
 * BTC "fake-out" tops: a rally above a prior high (and the 50-week SMA) that
 * failed within weeks and unwound below the 200-week SMA. Each date is the
 * highest daily close of that rally.
 */
export const BTC_FAKE_OUTS: AnalogueAnchor[] = [
  { label: "Jul 2015", date: "2015-07-13" },
  { label: "Feb 2020", date: "2020-02-14" },
  { label: "Mar 2022", date: "2022-03-29" },
  { label: "Sep 2026", date: "2026-09-21" },
];

/** US midterm election days (first Tuesday after the first Monday of November). */
export const MIDTERM_ELECTIONS: string[] = [
  "1978-11-07", "1982-11-02", "1986-11-04", "1990-11-06", "1994-11-08", "1998-11-03",
  "2002-11-05", "2006-11-07", "2010-11-02", "2014-11-04", "2018-11-06", "2022-11-08",
  "2026-11-03",
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function anchorLabel(date: string): string {
  return `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
}

const DAY_MS = 86_400_000;

export function dayIndex(start: string, date: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY_MS);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The path around one anchor as multiples of the anchor-day close, on a
 * calendar-day axis from −pre to +post. `closes[i]` is the close on
 * `start + i` days (null on days without trading). An anchor on a day without
 * a close moves to the next close within a week. `null` when the anchor is
 * outside the series.
 */
export function anchorPath(
  start: string,
  closes: (number | null)[],
  anchor: string,
  pre: number,
  post: number,
): { anchorDate: string; points: { day: number; value: number }[]; truncated: boolean } | null {
  let a = dayIndex(start, anchor);
  if (a < 0 || a >= closes.length) return null;
  let shift = 0;
  while (closes[a] === null && shift < 7 && a + 1 < closes.length) {
    a++;
    shift++;
  }
  const base = closes[a];
  if (base === null || base <= 0) return null;
  const points: { day: number; value: number }[] = [];
  for (let d = -pre; d <= post; d++) {
    const i = a + d;
    if (i < 0 || i >= closes.length) continue;
    const c = closes[i];
    if (c !== null) points.push({ day: d, value: c / base });
  }
  return { anchorDate: addDays(start, a), points, truncated: a + post >= closes.length };
}
