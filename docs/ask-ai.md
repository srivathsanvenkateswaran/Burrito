---
title: Ask AI
tags: [burrito, ai]
---

# Ask AI

The header and every chart page have an **Ask AI** button (`⌘J` / `Ctrl+J`). It opens a
panel docked beside the page, so the chart stays in view (below 1100px it floats over the
right edge; on a phone it is a full-screen sheet). On a chart page it reads that chart; the
switch at the top changes to **All charts** for general questions, and on other pages that
is the only scope. A conversation stays with the chart it started on, and each chart keeps
its own.

Every conversation is saved on this machine as you go. The clock button at the top of the
panel opens **History**: all your conversations, newest first, grouped by day, with a search
box that looks through every question and answer. Opening one takes you to the chart it was
about, and a question asked there continues it. An empty panel on a chart also lists the
last few conversations about that chart. A conversation can be deleted from History.

Ask what a chart is saying right now, how it looked at past cycle bottoms, how to read it,
or which asset has the highest risk today. Answers cite Burrito's own numbers with their
dates. On charts with a date axis, a date in an answer is a button: it marks that day on
the chart, moving the chart there if the day is off-screen. Chart paths in an answer are
links that open in the app. Under each question, the line with the query count and the time
opens the working: every query (with its SQL), file and row count behind the answer.

It runs **on your machine, for free**: the app's own `/api/ask` route runs the
[opencode](https://opencode.ai) CLI with one of its free models. No API key, no account
with a paid provider, no separate process to start.

## Setup

1. Install opencode: `curl -fsSL https://opencode.ai/install | bash`, and run `opencode`
   once to sign in to its free tier.
2. Run the app (`npm run dev` or `npm run start`), open any chart and press **Ask AI**.

If opencode isn't found, the panel says so and shows the install step.

| Setting | Default | What it does |
|---|---|---|
| `BURRITO_AI_MODEL` | `opencode/deepseek-v4.1-flash-free` | Default model, if it is in the free list |
| `BURRITO_AI_TIMEOUT_MS` | `180000` | Give up on an answer after this long |
| `OPENCODE_BIN` | found on `PATH` or `~/.opencode/bin` | Path to the opencode CLI |

## How it works

- **Chart context.** When you ask from a chart, the server rebuilds that chart's data with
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
  is read-only: every tool is denied (bash included) except `read`, `grep`, `glob`, `list`
  and `burrito_sql`. Its prompt describes the database schema, so for questions the
  digest can't answer (a specific past date, another asset, an on-chain or macro series,
  an average) it queries the database.
- **The SQL tool.** `opencode.json` registers a small MCP server, `scripts/sql-mcp.mts`,
  with one tool, `sql` (`burrito_sql` to the agent). It runs `scripts/sql.mts`, which opens
  `data/burrito.duckdb` read-only with external file access disabled and the configuration
  locked, so a query can read Burrito's tables and nothing else: no writes, no files, no
  `ATTACH`, no extensions. The query is passed as an argument, never through a shell. At
  most 200 rows come back. `npm run sql -- "SELECT …"` is the same tool for you.
- **Chart digests on disk.** The server also writes a digest of every `/charts/<slug>`
  page to `.ai-cache/charts/` (gitignored), once per data version: the first question
  after a refresh pays for it. General questions get a catalog of all charts, and the
  agent reads those digests before reaching for SQL.
- **Follow-ups** continue the same opencode session, so the context is sent once.
- **Saved conversations.** Once an answer finishes, stops or fails, the panel saves the
  whole conversation with `PUT /api/ask/history/<id>`: every question, answer, step (with
  its SQL), model, timing and error. They go to `data/ask-history.sqlite` (gitignored), a
  SQLite file kept apart from `burrito.duckdb`: the server opens that file read-only, and a
  refresh replaces it with a new copy. `node:sqlite` comes with Node (22.13 or later), so
  there's nothing to install. `GET /api/ask/history?q=` lists and searches them;
  `src/lib/server/askHistory.ts` has the schema.
- **Continuing a saved conversation.** A follow-up on a conversation opened from History
  starts a new opencode session with the chart's current data, plus its last six answers
  at the end of the attached file. The data may have been refreshed since, so the agent is
  told the attached numbers are the current ones. A conversation whose first answers all
  failed is continued the same way.
- **Streaming.** The server turns opencode's JSON events into NDJSON
  (`scripts/lib/opencode-events.ts`): a `step` per finished lookup, described in plain
  words ("Queried daily prices for BTC", with the SQL, the row count and the time it took),
  a `status` for what the model is doing in between, the answer `text`, and a closing `done`
  with the token counts. opencode reports a tool call when it finishes, so steps appear as
  they complete. **Stop** closes the request, which stops the model.

## Models

The model picker lists whatever `opencode models` reports as free (ids ending in `-free`,
plus `big-pickle`). Measured on 2026-12-02, with the old JSON files and the separate
bridge, on three questions (a BTC risk-chart question,
"Which full-suite asset has the highest risk right now?", and a lookup of ETH's risk on
2022-06-18 that needs a data lookup):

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

After the move to the database and the SQL tool, the default model answered (2026-12-02):
"Which macro charts would show whether a recession is coming, and what do they say now?"
in 108s (143s before, reading JSON files), with about two dozen SQL queries; the first-rate-hike,
on-chain-risk and weekly-streaks chart questions in 7s, 49s and 10s; and a lookup of ETH's
close and risk plus the 10-year yield on 2022-06-18 in 9s with two queries. Every number
checked against the database was right.

Free models come and go, and their speed depends on load. If one is slow or errors, pick
another from the list under the question box, which shows each model's name, its measured
time and what testing found. When a model fails, the error offers the next sound one.

## Privacy

Nothing is sent anywhere until you ask. Saved conversations stay in `data/` on this machine. When you do, your question, the chart digest and
any query results or docs the agent reads go to the provider behind the opencode free
model you picked. Burrito's data is public market data, but don't put anything private in
a question. The agent cannot edit files, change data, run shell commands or fetch URLs.

## Limits

- Answers come from a small free model and can be wrong. Numbers in the digest are exact;
  the model's reading of them is not. Not financial advice.
- The agent only knows what is in Burrito's database and `docs/`. It has no news, no
  intraday prices, and no data Burrito doesn't collect; it should say so when asked.
- It answers from the data as of the last refresh; it has no way to fetch newer prices
  itself.
