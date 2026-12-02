/**
 * The four-year US presidential cycle as a year classifier, shared by the
 * cycle-phase filters on the YTD, quarterly and monthly return charts.
 *
 * Bitcoin's halvings (2012, 2016, 2020, 2024) fall in US election years, so
 * the crypto names are aliases for the same buckets: halving = election,
 * post-halving = post-election, bear = midterm. Pure; safe on the client.
 */

export type CyclePhase = "election" | "post-election" | "midterm" | "pre-election";

export const CYCLE_PHASES: { id: CyclePhase; label: string; cryptoAlias: string }[] = [
  { id: "election", label: "election", cryptoAlias: "halving" },
  { id: "post-election", label: "post-election", cryptoAlias: "post-halving" },
  { id: "midterm", label: "midterm", cryptoAlias: "bear" },
  { id: "pre-election", label: "pre-election", cryptoAlias: "pre-halving" },
];

const BY_REMAINDER: CyclePhase[] = ["election", "post-election", "midterm", "pre-election"];

/**
 * Phase of a calendar year. Uses a true modulo, so years before the anchor
 * classify correctly: the old `(y - 2014) % 4 === 0` test also matched 2010
 * only by luck of JS `-4 % 4 === -0`, and `(y - 2015) % 4 === 0` returned
 * `-0`/negative remainders for earlier years.
 */
export function cyclePhase(year: number): CyclePhase {
  return BY_REMAINDER[((year % 4) + 4) % 4];
}

/**
 * The first calendar year of a series that starts after the first week of
 * January (BTC 2010 from 18 Aug, ETH 2017 from 17 Aug, stocks listed
 * mid-year). Its YTD path and averages are not comparable with full years, so
 * the phase presets and the averages leave it out unless the reader opts in.
 * `undefined` when the series starts in the first week of the year.
 */
export function partialFirstYear(firstDate: string | undefined): number | undefined {
  if (!firstDate) return undefined;
  const md = firstDate.slice(5);
  return md > "01-07" ? Number(firstDate.slice(0, 4)) : undefined;
}

/**
 * Years in `phase` ("all" keeps every year), minus the partial first year
 * unless `includePartial`.
 */
export function filterYears(
  years: number[],
  phase: CyclePhase | "all",
  partialYear: number | undefined,
  includePartial: boolean,
): number[] {
  return years.filter(
    (y) =>
      (phase === "all" || cyclePhase(y) === phase) &&
      (includePartial || partialYear === undefined || y !== partialYear),
  );
}

/** Arithmetic mean and population standard deviation (σ, ddof 0). */
export function meanStd(values: number[]): { mean: number; std: number } | null {
  if (values.length === 0) return null;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}
