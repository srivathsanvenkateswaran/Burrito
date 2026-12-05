/**
 * Calibration targets for the risk-model lab: Ben's quoted price-risk values
 * and reference cycle extremes. See scratchpad methodology/CALIBRATION.md for
 * sources (video id + timestamp for every quote).
 */

export interface Quote {
  asset: string;
  /** Last trading date on or before the video was recorded. */
  date: string;
  value: number;
  source: string;
}

/** Price-risk values Ben states on camera. Only gold so far. */
export const QUOTES: Quote[] = [
  { asset: "gold", date: "2026-11-27", value: 0.4, source: "81PqhlATQSo 12:44 (video 2026-11-29): 'currently around like 0.4'" },
];

export interface RefEvent {
  asset: string;
  kind: "top" | "bottom";
  /** Approximate date; the lab takes the extreme close within ±windowDays. */
  date: string;
  windowDays?: number;
}

const ev = (asset: string, kind: "top" | "bottom", ...dates: string[]): RefEvent[] =>
  dates.map((date) => ({ asset, kind, date }));

export const EVENTS: RefEvent[] = [
  ...ev("gold", "top", "1974-12-30", "1980-01-21", "2011-08-22", "2026-01-29"),
  ...ev("gold", "bottom", "1976-08-25", "2001-02-15", "2015-12-17"),
  ...ev("spx", "top", "1929-09-16", "1973-01-11", "1987-08-25", "2000-03-24", "2007-10-09", "2020-02-19", "2022-01-03"),
  ...ev("spx", "bottom", "1932-06-01", "1974-10-03", "2002-10-09", "2009-03-09", "2020-03-23", "2022-10-12"),
  ...ev("aapl", "top", "2000-03-22", "2012-09-19"),
  ...ev("aapl", "bottom", "2003-04-17", "2008-12-05", "2013-04-19"),
  ...ev("nvda", "top", "2002-01-04", "2007-10-31", "2021-11-29"),
  ...ev("nvda", "bottom", "2002-10-08", "2008-11-20", "2022-10-13"),
  ...ev("cat", "top", "2008-05-19", "2012-03-01"),
  ...ev("cat", "bottom", "2009-03-09", "2016-01-20"),
  ...ev("btc", "top", "2011-06-08", "2013-12-04", "2017-12-17", "2021-11-08", "2025-10-06"),
  ...ev("btc", "bottom", "2011-11-18", "2015-01-14", "2018-12-15", "2022-11-21"),
  ...ev("eth", "top", "2018-01-13", "2021-11-08"),
  ...ev("eth", "bottom", "2018-12-15", "2022-06-18"),
];
