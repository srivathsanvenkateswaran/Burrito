---
title: Ask AI
tags: [burrito, ai]
---

# Ask AI

Every chart page has an **Ask AI** button, and the header has one for general questions.
It opens a chat drawer where you can ask what a chart is saying right now, how it looked at
past cycle bottoms, how to read it, or which asset has the highest risk today. Answers cite
Burrito's own numbers with their dates.

It runs **on your machine, for free**. The site is a static export with no server, so the
drawer talks to a small bridge you start locally, and the bridge runs the
[opencode](https://opencode.ai) CLI with one of its free models. No API key, no account
with a paid provider.

## Setup

1. Install opencode: `curl -fsSL https://opencode.ai/install | bash`
2. In a clone of the repo: `npm install`, then `npm run ai`
3. Open any chart (locally with `npm run dev`, or on the deployed site) and press **Ask AI**.

The bridge prints the opencode binary it found, the default model, and its URL
(`http://127.0.0.1:7878`). If the drawer can't reach it, it shows these steps instead.

| Setting | Default | What it does |
|---|---|---|
| `BURRITO_AI_PORT` | `7878` | Port the bridge listens on (always `127.0.0.1`) |
| `BURRITO_AI_MODEL` | `opencode/deepseek-v4.1-flash-free` | Default model, if it is in the free list |
| `BURRITO_AI_ORIGINS` | — | Extra comma-separated site origins allowed to call the bridge |
| `BURRITO_AI_TIMEOUT_MS` | `180000` | Give up on an answer after this long |
| `OPENCODE_BIN` | found on `PATH` or `~/.opencode/bin` | Path to the opencode CLI |
| `NEXT_PUBLIC_BURRITO_AI_URL` | `http://127.0.0.1:7878` | Where the site looks for the bridge (build time) |

## How it works

- **Chart context.** When you ask from a chart, the bridge rebuilds that chart's data with
  the same `chartSpec()` the site uses and condenses it into a digest: for each series the
  latest value and date, 7-day, 30-day and 1-year changes, all-time and yearly lows and
  highs with dates, and about 40 evenly spaced historical points. Charts that aren't plain
  lines are written out as tables: an event study lists each past event's low and its date
  with returns at +30/+90/+180/+365 days, the average path, and the event in progress as
  "today = day N" against the average; the on-chain risk composite gives every input's
  reading at past cycle lows and highs. The chart's title,
  description and explanation go with it, plus a one-row-per-asset market overview. The
  whole context stays under roughly 7k tokens and is attached to the first message.
- **The agent.** opencode runs a project agent, `.opencode/agent/burrito-analyst.md`, which
  is read-only: every tool is denied except `read`, `grep`, `glob` and `list`. Its prompt
  carries a map of `data/` and `docs/`, so for questions the digest can't answer (a
  specific past date, another asset, an on-chain series) it looks the numbers up in the
  repo's data files.
- **Chart digests on disk.** At startup the bridge also writes a digest of every
  `/charts/<slug>` page to `.ai-cache/charts/` (gitignored). General questions get a
  catalog of all charts, and the agent reads those digests instead of parsing the large,
  often single-line raw data files. That took "which chart shows whether alts beat
  Bitcoin?" from 2–3 minutes of searching to about 15 seconds.
- **Follow-ups** continue the same opencode session, so the context is sent once.
- **Streaming.** The bridge turns opencode's JSON events into a stream of status lines
  ("Searching data/metrics/eth/daily.json…") and answer text. Closing the request stops
  the model.

## Models

The model picker lists whatever `opencode models` reports as free (ids ending in `-free`,
plus `big-pickle`). Measured on 2026-12-02 with three questions (a BTC risk-chart question,
"Which full-suite asset has the highest risk right now?", and a lookup of ETH's risk on
2022-06-18 that needs a file read):

| Model | Risk chart | General | ETH lookup | Notes |
|---|---|---|---|---|
| `deepseek-v4.1-flash-free` (default) | 10.1s | 7.5s | 5.5s | All correct; clean, well-cited answers; noticed on its own that ETH's metrics file stops at 2026-09-14 |
| `big-pickle` | 7.7s | 6.5s | 8.1s | All correct; timed out once on a harder multi-file question |
| `hy4-flash-free` | 6.1s | 4.9s | 5.7s | Fastest and correct, but sometimes leaks "I'll check…" narration into the answer |
| `nemotron-3.5-super-vl-free` | 10.6s | 10.0s | 5.1s | Correct |
| `nemotron-3.5-lightning-free` | 5.8s | 14.7s | 9.3s | Correct, terse |
| `mimo-v2.6-flash-free` | 12.7s | 7.7s | 12.2s | Correct, wordy |
| `iceman-free` | 12.5s | 9.5s | 14.2s | Correct |
| `flint-40b-free` | 35.0s | 44.3s | 16.6s | Correct but slow |
| `seaglass-alpha-free` | — | — | — | No answer within 180s |
| `tidepool-alpha-free` | — | — | — | "Model is unavailable" |

On three harder questions (MVRV history, NVDA's drawdown against its worst, and "which chart
shows whether alts beat Bitcoin?"), DeepSeek answered all three correctly in 15–46s,
`hy4-flash` in 6–46s, and `big-pickle` timed out on one. DeepSeek is the default for being
correct every time with the cleanest answers; `hy4-flash` is the pick if you want speed.

Free models come and go, and their speed depends on load. If one is slow or errors, pick
another in the drawer.

## Privacy

Nothing is sent anywhere until you ask. When you do, your question, the chart digest and
any data files the agent reads go to the provider behind the opencode free model you
picked. Burrito's data is public market data, but don't put anything private in a question.
The bridge listens only on `127.0.0.1`, accepts requests only from the allowed site
origins, and the agent cannot edit files, run commands or fetch URLs.

## Using it from the deployed site

The deployed site (HTTPS) can call the bridge on `127.0.0.1` too. Chrome asks the bridge
first with a Private Network Access preflight, which the bridge answers; newer Chrome
versions may also show a one-time "access devices on your local network" prompt, which you
need to allow. Safari blocks HTTPS pages from calling plain-HTTP localhost, so use Chrome or
Firefox there, or run the site locally with `npm run dev`.

## Limits

- Answers come from a small free model and can be wrong. Numbers in the digest are exact;
  the model's reading of them is not. Not financial advice.
- The agent only knows what is in this repo's `data/` and `docs/`. It has no news, no
  intraday prices, and no data Burrito doesn't collect; it should say so when asked.
- It needs the repo checked out locally: the bridge reads the same data files the site is
  built from. After a `git pull` brings new data, restart `npm run ai`.
