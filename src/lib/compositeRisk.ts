/**
 * Averaging step of a composite risk score, shared by the compute script (which
 * stores the default composite) and the browser (which re-averages whatever
 * inputs the reader has switched on). Kept dependency-free so the client bundle
 * can import it.
 */

/**
 * Per-date mean of the given input series. A date gets a value only when every
 * series has one there, so switching an input on never silently changes what a
 * point is an average of; with no series the result is empty.
 */
export function averageInputs(series: (number | null)[][]): (number | null)[] {
  if (series.length === 0) return [];
  const n = series[0].length;
  const out: (number | null)[] = new Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    let ok = true;
    for (const s of series) {
      const v = s[i];
      if (v === null || v === undefined || !Number.isFinite(v)) {
        ok = false;
        break;
      }
      sum += v;
    }
    out[i] = ok ? sum / series.length : null;
  }
  return out;
}
