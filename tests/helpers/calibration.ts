/**
 * Records every value a calibration test checks, when CALIBRATION_LOG names
 * a file, so the storage migration can show the numbers themselves did not
 * move (not only that they stayed inside the tolerance).
 */
import fs from "node:fs";
import path from "node:path";

const seq = new Map<string, number>();

export function recordCalibration(file: string, what: string, actual: unknown, expected: number): void {
  const log = process.env.CALIBRATION_LOG;
  if (!log) return;
  const name = path.basename(file);
  const n = (seq.get(name) ?? 0) + 1;
  seq.set(name, n);
  fs.appendFileSync(log, `${JSON.stringify({ file: name, seq: n, what, actual, expected })}\n`);
}
