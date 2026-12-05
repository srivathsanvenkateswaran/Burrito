/** Parsing for FRED's keyless graph CSV (fredgraph.csv?id=SERIES). */

/** `observation_date,ID` CSV; missing observations are blank or ".". */
export function parseFredCsv(text: string): { date: string; value: number }[] {
  return text
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .flatMap((line) => {
      const [date, raw] = line.split(",");
      const value = Number(raw);
      return raw === undefined || raw === "" || raw === "." || !Number.isFinite(value)
        ? []
        : [{ date, value }];
    });
}

