# Risk-model lab: usage

Worktree: `~/Documents/Personal/Finance/burrito-risk` (branch `exp/risk-model`).
Uncommitted lab files, read-only against `data/` (never writes metrics):

- `scripts/lab/riskModels.ts` — candidate formulas + factories (`fanModel`, `maModel`,
  `perClassModel`) and the `MODELS` registry.
- `scripts/lab/riskCalibration.ts` — `QUOTES` (Ben's price-risk numbers) and `EVENTS`
  (reference tops/bottoms). Add a quote here when the dossier finds one.
- `scripts/lab/risk-lab.ts` — the CLI.
- `tests/riskModels.test.ts` — unit tests for the solver and normalisers.

Run from the worktree root (Bash with the sandbox disabled, tsx spawns esbuild):

```
npx tsx scripts/lab/risk-lab.ts                                  # gold,spx,aapl,nvda,cat,btc,eth × all models
npx tsx scripts/lab/risk-lab.ts --models a,b1,d3 --assets gold,spx
npx tsx scripts/lab/risk-lab.ts --assets full                    # every full-suite asset (current risk table)
npx tsx scripts/lab/risk-lab.ts --asof --models a,b1             # + no-look-ahead reading at each event:
                                                                 #   model rerun on data truncated at that row
npx tsx scripts/lab/risk-lab.ts --at 2026-11-27 --assets gold    # value on a given date
npx tsx scripts/lab/risk-lab.ts --out <dir>                      # + <dir>/<model>/<asset>.json weekly series
                                                                 #   rows: {d: date, c: close, r: risk, f: fair}
npx tsx scripts/lab/risk-lab.ts --diagnose --assets gold,spx     # production fan anatomy per decade
```

Output is markdown on stdout (timings on stderr):
1. **Current risk** per asset × model.
2. **Events and quotes**: risk at each reference extreme (the extreme close within ±45
   days of the listed date) and at each Ben quote date; with `--asof`, look-ahead models
   show `full-fit / as-of`.
3. **Scores** per model: mean risk at tops and at bottoms, hit counts (tops ≥ 0.8,
   bottoms ≤ 0.2), Ben error |model − quote| (full-fit and as-of), and pinning (share of
   the last 10 years at ≥ 0.9 and ≤ 0.1, averaged over assets).

## Adding a formula

A model is any object implementing

```ts
interface RiskModel {
  id: string; label: string;
  lookahead: boolean;            // true if row i uses data after i (enables --asof reruns)
  run(input: RiskInput): { risk: (number | null)[]; fair?: (number | null)[] };
}
// RiskInput = { id, cls: AssetClass, dates: string[], closes: number[], ppy: 365|252, origin: string }
```

Append it to `list` in `riskModels.ts` (or build with a factory):

```ts
maModel({ id: "x1", label: "...", shortDays: 50, longDays: 350, timeExp: 0.4,
          norm: "full-minmax" | "expanding-minmax" | "full-pct" | "expanding-pct",
          scale: "calendar" /* days × ppy/365 rows */ | "bars", minYears: 2 })
fanModel({ id: "x2", label: "...", axis: "logtime" | "lineartime", degree: 1 | 2,
           fit: "full" | { strideDays: 91, minYears: 8, windowYears?: 25 } })
perClassModel("x3", "...", { crypto: MODELS.a }, MODELS.b1)
```

`maModel` raw value = ln(SMA_short / SMA_long) × (days since origin + 1)^timeExp
(`shortDays: 1` means the close itself), then the chosen 0–1 normalisation.
`fanModel` fits 9 quantile curves (τ 0.01…0.99) of ln price on the axis by IRLS (pinball
loss matches production's Adam fit to within 0.2% on gold/SPX/AAPL/BTC/ETH), sorts them
at each date and reads risk as the interpolated τ position, exactly as production does.

## Registry today

| id | formula | look-ahead |
|---|---|---|
| a | production: ln P vs ln t (days since origin, ≥365 shift), quadratic, Adam | yes |
| a-irls | same spec, IRLS solver (check) | yes |
| a-wf | same spec, walk-forward expanding refit every 91 d | no |
| b1 | ln P vs linear t, linear (exponential trend), full fit | yes |
| b2 | ln P vs linear t, quadratic, full fit | yes |
| b1-wf | b1 walk-forward expanding, refit every 91 d | no |
| c1 / c2 | crypto → a, everything else → b1 / b2 | yes |
| d1 | ln(SMA50d / SMA350d), full-history min-max | yes |
| d2 | ln(SMA50d / SMA350d), expanding percentile | no |
| d3 | ln(close / SMA374d) × t^0.395, full-history min-max (community replica, unverified) | yes |
| d4 | d3 with expanding min-max | no |
| d5 | ln(close / SMA200w), expanding percentile | no |
| e1 | linear-t linear fan, trailing 25 y window, walk-forward 91 d | no |
| e2 | same, trailing 10 y window | no |
