---
title: Research: matching Into The Cryptoverse
tags: [burrito, research, itc]
---

# Research: matching Into The Cryptoverse

In December 2026 we went through Benjamin Cowen's 20 most recent videos (2026-11-11 to
2026-12-01) to find every chart he uses, check which ones Burrito lacked, and test whether
Burrito's numbers match his. This folder keeps what that work produced. The code changes
it led to are in the app, and about 200 of his values are pinned as regression tests in
`tests/cowen-calibration*.test.ts`.

## Results

- **Chart coverage.** Every chart and analysis shown in the 20 videos is catalogued with its
  Burrito match. The gaps (event studies, gold and silver, YTD averages, realized price, on-chain
  risk and others) were then built.
- **Numbers.** About 640 values were read off his on-screen charts and transcripts and
  recomputed in Burrito. Of the 574 that Burrito can compute, matches rose from 69% to 87%
  after the fixes, and gaps caused by a formula fell from 46 to 4.
- **Price risk.** His headline risk is a moving-average oscillator, not a position in the
  quantile fan. The BTC form was recovered from one of his risk-to-price ladders and fits his
  2010–2024 risk history with a mean error of 0.016; the same family fits the S&P 500. See
  [[risk-metric]] for how Burrito computes it now.

## What's here

| Page | What it holds |
|---|---|
| [[research/chart-audit\|Chart audit]] | The video list, the charts Burrito already had, the deduplicated gap matrix with data sources, what can't be built for free, and the build plan |
| `findings/<video id>` | One page per video: every chart shown, with timestamps, what exactly is on screen, and the Burrito match |
| [[research/validation/FINAL-SCORECARD\|Final scorecard]] | Validation totals before and after the fixes, per metric family, and the known remaining gaps with their causes |
| `validation/<video id>` | The first validation pass: Ben's value, Burrito's value, verdict (match, data, convention, math) and diagnosis for each number, with the frame it was read from |
| `validation/final/<video id>` | The same rows re-scored after the fixes |
| [[research/methodology/PRICE-RISK\|Price risk]] | How ITC's price risk and log-regression fair value work: sources, hypotheses tried, fit tables, and the final per-class model (section 0) |
| [[research/methodology/COMPOSITES\|Composite metrics]] | Ben's definitions of on-chain risk, social risk, short-term bubble risk, recession and liquidity risk, business cycle, net liquidity and other secondary metrics, against Burrito's |
| [[research/methodology/CALIBRATION\|Calibration]] | Every risk value Ben quotes, with date and source |
| `methodology/lab-*` | Output of the risk test bench (`scripts/lab/risk-lab.ts`): the candidate models compared, the fan diagnosis, the moving-average sweep; [[research/methodology/HARNESS\|how to run it]] |
| `scripts/` | The one-off analysis scripts behind these pages, kept for reference. They point at files from the original session and won't run as they are |

## Kept on this machine only

`research-local/` (git-ignored) holds the inputs that are Ben's material or someone else's:
the video transcripts, about 2,900 extracted video frames that the validation tables cite,
digitised copies of his risk charts, captions of his older explainer videos, copies of public
TradingView scripts, fetched web pages, and screenshots from building the features. Paths in
these pages that start with `research-local/` point there. The videos themselves were not
kept; any of them can be downloaded again with `yt-dlp` from the video id.
