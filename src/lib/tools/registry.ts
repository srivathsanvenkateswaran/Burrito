/**
 * The interactive tools under /tools. Kept apart from the chart registry
 * (`charts.ts`): a tool has no chart payload of its own, it computes in the
 * browser from the compact series at /api/chart/<id>/_tools.
 *
 * Pure data, safe for client components (Sidebar, SearchPalette).
 */

export interface ToolDef {
  slug: string;
  title: string;
  /** One line for cards, search and the page header. */
  description: string;
  /** 2–3 paragraphs for the "How this works" section. */
  explanation: string[];
  /** Modelling assumptions, listed verbatim on the page. */
  assumptions: string[];
}

export const TOOLS: ToolDef[] = [
  {
    slug: "dca",
    title: "DCA Simulator",
    description:
      "Lump sum vs plain dollar-cost averaging vs a risk-weighted DCA that buys more when the risk metric is low.",
    explanation: [
      "Pick an asset, a window, an amount and a schedule. Plain DCA buys the same cash amount on every scheduled date. Lump sum puts the total that plain DCA ends up investing to work on the first scheduled date, so the two spend exactly the same money. Dynamic DCA scales each scheduled buy by a multiplier read from the risk bands: three times the amount when risk is in the bottom band, nothing at all when it is near the top, and anything you like in between.",
      "Lump sum usually wins in a market that trends up, because all of the money is exposed for the whole window. DCA trades some of that return for a smoother entry and a lower chance of buying everything at a top. The risk-weighted version tries to keep the smooth entry while tilting purchases toward cheap periods; because it spends a different total, compare it on ROI and average cost rather than on final value alone.",
      "Max drawdown here is deposit-adjusted: each contribution raises the running peak by the cash added, so new money is not counted as a gain. It answers how far the position fell below the best it had been, given everything put in so far.",
    ],
    assumptions: [
      "Every buy fills at that day's close (UTC). A scheduled date with no trading (a weekend for equities) fills at the next close.",
      "Monthly buys land on the start date's day of the month, moved back to the month's last day when it is shorter.",
      "A date whose risk value is missing, or falls outside every band, buys the plain amount (×1).",
      "The fee input is a percentage taken from each purchase. No taxes, no slippage, and uninvested cash earns nothing.",
      "The risk series is the same one the risk chart shows. Its low and high extremes come from the whole history, including days after each buy, so earlier values carry some hindsight.",
    ],
  },
  {
    slug: "exit-strategy",
    title: "Exit Strategy Simulator",
    description:
      "Scale out of a holding as the risk metric climbs through a ladder of levels, and compare the result with holding.",
    explanation: [
      "Start with a holding — a number of units and an average cost — at the beginning of the window. The ladder lists risk levels and the share to sell at each. The first day risk reaches a level, that slice is sold at the close; each level fires once. With re-arming switched on, every level resets after risk falls back below the re-arm value, so a window spanning several cycles can sell into each top.",
      "Sizing can be a share of the starting holding (sell 10% of the original stack at each level, so five levels sell half of it) or a share of whatever is left (each sale is smaller than the last and the position never reaches zero). Proceeds stay in cash, so the strategy value is cash plus the market value of the units still held.",
      "The comparison is with doing nothing. In a window that ends near a top, scaling out costs return; in one that runs through a top and into a bear market, the cash raised near the highs is what the ladder is for. Realized P&L is measured against the average cost you enter.",
    ],
    assumptions: [
      "Sales fill at the close (UTC) of the first day risk is at or above a level, minus the fee.",
      "Several levels reached on the same day all sell that day, lowest level first.",
      "Cash from sales earns nothing and is not reinvested. No taxes.",
      "The risk series is the same one the risk chart shows. Its low and high extremes come from the whole history, including days after each sale, so past values carry some hindsight.",
    ],
  },
  {
    slug: "forward-returns",
    title: "Forward Return Analyzer",
    description:
      "Every time a condition triggers — a moving-average cross, a risk threshold, RSI, a drawdown — and what price did 1 day to 1 year later.",
    explanation: [
      "Choose an asset and a condition. An event is the first day the condition becomes true after a day when it was false: the day price closed below its 200-week moving average, the day risk rose above 0.8, the day the drawdown from the all-time high first exceeded 50%. A long stretch inside the condition counts once. For each event the tool reads the close 1 day, 1 week, 1, 3 and 6 months, and 1 year later.",
      "The summary row gives the mean, median, share of positive outcomes, and the best and worst result at each horizon. The base-rate row underneath does the same for every day in the window, which is the number to beat: a signal whose forward returns look like the base rate tells you little, however good the mean looks on its own.",
      "Event samples are small, and events cluster — a choppy market can cross a moving average several times in a month. The cooldown input drops any event within that many days of the previous one so a single episode is counted once.",
    ],
    assumptions: [
      "Horizons are calendar days. The forward close is the first close on or after the event date plus the horizon.",
      "Moving averages, RSI and the all-time high are computed on the full history; the date window only limits which events are listed.",
      "Weekly averages are taken over weekly closes (Monday to Sunday weeks, so Sunday for crypto and the last trading day for stocks and indices), with the day's close standing in for the week still in progress, matching the price chart's 20W and 200W lines.",
      "RSI is Wilder's. Returns are price-only: no dividends, fees or taxes.",
    ],
  },
  {
    slug: "portfolio",
    title: "Portfolio Optimizer & Backtest",
    description:
      "Efficient frontier for 2–8 assets with max-Sharpe and max-Sortino weights, backtested with rebalancing against a benchmark.",
    explanation: [
      "Pick two to eight assets and a window. Each cloud point is a random long-only, fully invested portfolio, plotted by annualized volatility and return; the upper-left edge of the cloud is the efficient frontier. The max-Sharpe portfolio earns the most return per unit of total volatility, the max-Sortino portfolio the most per unit of downside volatility only, and the minimum-volatility portfolio sits at the frontier's left tip. Each is refined beyond the random sample with a deterministic search over the weights.",
      "The backtest invests $10,000 in the selected weights on the first common date and, if a rebalance schedule is set, resets to those weights on the first close of each new month, quarter or year. The benchmark is a buy-and-hold of a single asset over the same dates.",
      "The weights are chosen with the same data they are then tested on, so the backtest flatters them: it shows how the mix behaved, not how it will behave. A short window dominated by one asset's run will put nearly all the weight on that asset. Lengthen the window, or compare several, before reading much into the exact percentages.",
    ],
    assumptions: [
      "Assets are aligned on dates they all trade; mixing crypto with stocks drops weekends and folds weekend moves into Monday.",
      "Annualization uses the observed rows per year of the aligned data. Return is the arithmetic mean daily return annualized.",
      "Sortino's downside deviation uses every period, measured below the risk-free rate.",
      "Prices are in each asset's own quote currency (Samsung is in KRW) with no FX conversion. No fees, taxes or dividends.",
      "Weights are optimized in-sample on the selected window: there is look-ahead in the backtest.",
    ],
  },
];

export function toolBySlug(slug: string): ToolDef | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
