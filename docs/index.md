---
title: Burrito Docs
tags: [burrito, docs]
---

# 🌯 Burrito Documentation

**Burrito** is a local quantitative market-analysis app: 135 charts of price, risk, cycles,
events, on-chain activity, market breadth, derivatives and US macro, run across crypto,
equities, indices, metals and the dollar. It runs on your machine (`npm run dev`), keeps its
data in a local DuckDB file, and refreshes from free public data when you press Update.

## Start here

- [[risk-metric]] — how the 0–1 risk score and the quantile regression fan work
- [[assets]] — every asset tracked: class, sector, source, history, and what's not available for equities
- [[data-pipeline]] — where every number comes from, and how the site updates itself
- [[charts/index|Chart reference]] — every chart, with full explanations
- [[snapshot]] — today's market readings (auto-updated daily)
- [[ask-ai]] — ask questions about any chart, answered locally by a free model
- [[faq]] — honest answers about accuracy, differences from other sites, and limits
- [[research/index|Research]] — the audit of Cowen's videos, the validation against his numbers, and how his formulas were worked out

## Using these docs in Obsidian

This documentation is a plain-markdown folder with frontmatter and wikilinks — it **is**
an Obsidian vault. Two ways to use it:

1. **Open `docs/` as a vault** in your checkout. A data refresh regenerates [[snapshot]]
   and the chart reference in place.
2. **Export**: `npm run docs:generate` also writes `public/burrito-vault.zip` (not
   committed) if you want a copy for another vault.

## The one-paragraph philosophy

Everything on burrito is **daily-granularity, immutable-once-closed data**. That single
observation drives the whole design: fetch only the days you're missing, store them in one
local DuckDB file, derive every metric with pure functions, and serve it from your own
machine. No API keys, no hosting, nothing to babysit. Not financial advice — just math
on a warm plate.
