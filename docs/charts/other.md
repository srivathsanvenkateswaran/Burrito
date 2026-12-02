---
title: Other Charts
tags: [burrito, charts, other]
---

# Other Charts

4 charts. Part of the [[charts/index|chart reference]].

## Benford's Law

*Do Bitcoin's price digits follow the distribution of naturally occurring numbers?*

Benford's Law says that in many naturally occurring datasets, smaller leading digits dominate: numbers starting with 1 appear ~30% of the time, with 9 under 5%. The bars compare Bitcoin's daily closing prices against that theoretical curve.

Data spanning many orders of magnitude should follow Benford closely — and Bitcoin, whose price went from $0.07 to over $100,000, does, which is a neat statistical fingerprint of organic, multiplicative growth. Strong deviations in other assets can hint at manipulated or range-pinned prices.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/benfords-law)

## Price Milestone Crossings

*Every crossing of a round-number price level, plotted as events over time.*

Each dot marks a day when price crossed a round-number milestone ($1k, $10k, $20k, …) in either direction. Clusters of dots at one level show price churning around that milestone; a level with a single dot was crossed once and never revisited.

Round numbers act as psychological support and resistance, and this chart makes the battlegrounds visible — the $10k and $20k levels were each crossed dozens of times before finally being left behind, while levels conquered in strong trends barely register a second dot.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/price-milestone-crossings)

## Days Since % Decline

*Days since BTC last closed 10%, 20%, 25%, 30%, 40%, 50% or 60% below its running peak.*

Each counter tracks one drawdown size. It follows the highest daily close since its last reset, rises by one every calendar day, and drops to zero on the first close that sits the chosen percentage below that high. The high then resets to that day's close, so the counter only fires again after another full leg down of the same size from a new high, or from that low. Only daily closes count, so an intraday wick through the threshold that recovers by the close does not reset anything. Price is drawn behind the counters on a log scale; the 10%, 20% and 30% counters show first and the legend switches on the 25%, 40%, 50% and 60% ones.

The smaller thresholds measure how long a trend has gone without a meaningful correction: a 10% counter in the hundreds of days is a market that has climbed without a pullback, which is when complacency builds. The larger ones measure time since the last real bear-market leg; when several of them reset on the same day, a crash or capitulation has just happened, and how long they then run tells you how long the market has gone without another.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/days-since-percentage-decline)

## Days Since % Gain

*Days since BTC last closed 10%, 20%, 25%, 30%, 40%, 50% or 60% above its running low.*

The mirror image of Days Since % Decline. Each counter follows the lowest daily close since its last reset and drops to zero on the first close that sits the chosen percentage above it; the low then resets to that day's close, so another full leg up of the same size is needed before it fires again. Only daily closes count, and the 10%, 20% and 30% counters show first.

Large rallies off a low cluster in two regimes: bull-market advances and violent bear-market bounces. A very tall counter at the larger thresholds means the market has gone a long time without a sustained move up, which has historically been common in late bears and early accumulation phases, when volatility is compressed.

**Available for:** crypto · equities · indices

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/days-since-percentage-gain)
