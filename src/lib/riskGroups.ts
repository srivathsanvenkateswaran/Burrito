/**
 * Grouped crypto risk summary: inputs are 0–1 risks organised into groups
 * (price, on-chain, social). A group's score is the plain mean of its counted
 * inputs on that date; "weightless" inputs are shown but not counted; the
 * summary is the plain mean of the groups that have a score. No
 * re-normalisation. Pure; the spec builder loads the series.
 */

export type RiskGroup = "price" | "onchain" | "social";

export const RISK_GROUP_LABELS: Record<RiskGroup, string> = {
  price: "Price metrics",
  onchain: "On-chain metrics",
  social: "Social metrics",
};

export interface GroupInput {
  key: string;
  label: string;
  group: RiskGroup;
  /** false = shown for reference, left out of the group mean. */
  counted: boolean;
  /** 0–1 risk by ISO date. */
  values: Map<string, number>;
}

export interface GroupScores {
  date: string;
  groups: Record<RiskGroup, number | null>;
  summary: number | null;
}

/** Value on or before `date`, looking back at most `maxDays` days (inputs update on different days). */
export function valueAsOf(values: Map<string, number>, date: string, maxDays = 7): number | null {
  const t = Date.parse(`${date}T00:00:00Z`);
  for (let i = 0; i <= maxDays; i++) {
    const d = new Date(t - i * 86_400_000).toISOString().slice(0, 10);
    const v = values.get(d);
    if (v !== undefined) return v;
  }
  return null;
}

/**
 * Group means and summary on `date`. A group needs every counted input to
 * have a value (within the as-of window); otherwise it is null and the summary
 * averages the groups that remain.
 */
export function groupScores(inputs: GroupInput[], date: string, maxDays = 7): GroupScores {
  const groups: Record<RiskGroup, number | null> = { price: null, onchain: null, social: null };
  for (const g of Object.keys(groups) as RiskGroup[]) {
    const counted = inputs.filter((i) => i.group === g && i.counted);
    if (counted.length === 0) continue;
    const vals = counted.map((i) => valueAsOf(i.values, date, maxDays));
    if (vals.some((v) => v === null)) continue;
    groups[g] = (vals as number[]).reduce((s, v) => s + v, 0) / vals.length;
  }
  const present = Object.values(groups).filter((v): v is number => v !== null);
  return { date, groups, summary: present.length ? present.reduce((s, v) => s + v, 0) / present.length : null };
}

/** ISO date `n` calendar months before `date` (day clamped to the month's length). */
export function monthsBefore(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = y * 12 + (m - 1) - n;
  const yy = Math.floor(t / 12);
  const mm = (t % 12) + 1;
  const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  return `${yy}-${String(mm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
