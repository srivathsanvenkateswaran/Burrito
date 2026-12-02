---
title: Macro Charts
tags: [burrito, charts, macro]
---

# Macro Charts

24 charts. Part of the [[charts/index|chart reference]].

## Inflation YoY

*US CPI, core CPI, PCE and core PCE, year-over-year, with recessions shaded.*

Headline CPI includes everything; core strips food and energy to show the underlying trend. Both are year-over-year changes in the official index — the number that sets the policy weather for every risk asset.

PCE is the Commerce Department's measure of the same thing, and core PCE is the series the Fed's 2% target is actually written against. PCE weights come from what households spend rather than a survey basket, so shelter counts for less and healthcare paid by employers and government counts for more. PCE usually runs a few tenths below CPI; when the two diverge sharply, it is usually shelter or medical prices pulling them apart.

The 2021–2023 spike to 9% and its aftermath created the QT regime that defined crypto's last bear market. Inflation returning toward 2% is what allows easing, which is why this unglamorous chart sits upstream of most charts on this site. Grey bands are NBER recessions: inflation tends to peak late in an expansion and fall hardest during and just after a recession.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/inflation-yoy)

## Crude Oil & BTC Priced in Oil

*WTI crude oil since 1986, and Bitcoin measured in barrels of oil.*

The top panel is the West Texas Intermediate spot price in dollars per barrel (FRED series DCOILWTICO), with NBER recessions shaded. Oil is the most direct input into headline inflation: an energy spike lifts CPI within a month or two, pushes inflation expectations and long yields up, and squeezes consumers, which is why several post-war recessions began just after an oil shock (1990, 2008).

The bottom panel divides Bitcoin's price by the oil price, so it reads as how many barrels one BTC buys. Pricing an asset in a commodity rather than in dollars removes the currency from the comparison: if BTC rises in dollars but falls in barrels, the rally was mostly dollar weakness or inflation, not real gains. A falling line also means energy is outperforming Bitcoin, which tends to happen when inflation, not liquidity, is driving markets.

The note under the chart gives the year-to-date change of both and of the ratio. WTI printed −$37 on 20 April 2020, when storage at the delivery point ran out; that day has no ratio and shows as a gap. FRED's spot series updates several days behind the futures market.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/oil)

## M1 / M2 Money Supply

*US money supply since 1959, log scale.*

M1 is money you can spend now (currency + checking); M2 adds savings and money-market funds. The log scale shows six decades of monetary expansion — including the unprecedented 2020 vertical, when M2 grew ~25% in a year.

Bitcoin's entire pitch is legible against this backdrop: a fixed-supply asset priced in an expanding unit. The 2022–2023 stretch was the first meaningful M2 *contraction* since the 1940s — precisely the crypto bear — before growth resumed.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/money-supply)

## BTC vs. Money Supply

*Bitcoin's price divided by US M1 and M2 — Bitcoin measured against the stock of dollars.*

Both lines divide Bitcoin's dollar price by a measure of US money supply in trillions of dollars, so they rise only when Bitcoin outgrows the money stock. Dividing out monetary expansion answers a narrower question than the price chart does: how much of Bitcoin's rise was more dollars chasing a fixed supply, and how much was Bitcoin gaining ground on them.

Read the M2 line for the long history. M1 has a break in May 2020 (marked): the Fed reclassified savings deposits as transaction accounts, and M1 jumped from about $4.8 trillion to $16 trillion in one month with no change in actual money. BTC ÷ M1 drops by about 70% that month for purely definitional reasons, so only compare M1 readings on the same side of 2020.

On a log scale the ratio has kept Bitcoin's cycle shape: bull markets add far more than the money supply grows and bear markets give a large share back. Money supply moves a few percent a year, so over any single cycle this chart looks much like the price chart; the gap shows over a decade: M2 grew about 1.8× from 2016 to 2026, and that much is taken out of the price.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/btc-vs-m1)

## Fed Balance Sheet & ON RRP

*Fed total assets alongside the overnight reverse repo facility.*

Two plumbing gauges: the Fed's total assets (the QE/QT dial) and the overnight reverse repo facility, where money-market funds park excess cash. RRP drained from $2.5T to near zero through 2023–24 — a drain that quietly offset QT and cushioned markets.

Net-liquidity thinking (balance sheet minus RRP and the Treasury's account) is why 2023 equities rallied through QT. With RRP empty, QT bites directly — and its end, visible in the balance sheet flattening, is the regime change the QT chart tracks against BTC.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/fed-liquidity)

## Global Net Liquidity

*Fed balance sheet minus the Treasury General Account and reverse repo, plus the ECB, BoJ, People's Bank of China and Bank of England balance sheets in dollars, against Bitcoin.*

US net liquidity is the Fed's total assets (WALCL) minus the Treasury General Account (WTREGEN, the government's cash at the Fed) minus the overnight reverse repo facility (RRPONTSYD). Money sitting in the TGA or parked at the RRP is on the Fed's balance sheet but is not available to markets, so subtracting both gives a better read of the reserves actually circulating than the balance sheet alone. The global line adds the total assets of the Eurosystem (ECBASSETSW), the Bank of Japan (JPNASSETS), the People's Bank of China and the Bank of England, each converted to dollars at the daily exchange rate. The Chinese and British balance sheets come from the Bank for International Settlements' central-bank total assets dataset, which publishes them monthly in local currency.

Every input is taken as of the Fed's weekly Wednesday reporting date. The BoJ, PBoC and BoE report monthly; each month's figure counts from the end of that month and carries forward until the next print, so the latest PBoC and BoE values are usually one to two months old. Converting to dollars means currency moves change the global total even when no central bank does anything: a 10% drop in the yen shrinks the BoJ's contribution by about 10%, which is why a rising dollar reads as falling liquidity. The third panel shows each central bank's assets in dollars so you can see which one moved the total.

Bitcoin is drawn on the left log axis (toggle the S&P 500 in the legend). Liquidity's rise from 2020 to a peak near $31 trillion in late 2021 and the drawdown through 2022 line up with the last crypto cycle; the second panel shows the year-over-year change, which is where turning points appear first. The relationship is loose week to week and has held better at the scale of a cycle. Grey bands are NBER recessions.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/global-net-liquidity)

## Treasury Yield Spreads

*The 10y−2y and 10y−3m Treasury spreads — the recession signal.*

When short rates exceed long rates (spread below zero), the curve is inverted: markets expect rate cuts ahead, historically because a recession forces them. Inversion has preceded every US recession for half a century.

The nuance the chart shows: recessions (grey bands) historically start not at inversion but at the re-steepening — when the spread races back above zero as the Fed cuts into weakness. For crypto, the steepening phase has coincided with the liquidity turns that end bear markets.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/yield-curves)

## 10-Year Treasury Yield

*The 10-year and 2-year Treasury yields since 1962, with the Nasdaq-100 (and optionally Bitcoin) overlaid.*

The 10-year Treasury yield (DGS10) is the rate the rest of the financial system prices off: mortgages, corporate bonds, and the discount rate applied to every stock's future earnings. The 2-year (DGS2) mostly tracks where the market expects the Fed to set short rates over the next two years, so the gap between the two lines is the yield curve shown on the spread chart.

The Nasdaq-100 is overlaid on a log scale (left axis) because long-duration growth stocks are the assets most sensitive to the 10-year: their value sits in earnings far in the future, which a higher discount rate shrinks the most. The 2022 bear market in tech was largely the 10-year moving from 1.5% to over 4%. Bitcoin is in the legend as an optional overlay.

The pattern to look for is the yield turning down near equity lows: falling long yields ease financial conditions and have marked the end of several sell-offs. Yields falling quickly at the same time as stocks, during a recession (grey bands), is the opposite case: a flight to safety. Which one it is depends on whether the 2-year is falling too because the market expects cuts.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/ten-year-yield)

## Fed Funds Rate

*The federal funds effective rate since 1954, with each hike and cut marked, the FOMC's median projection, and optional S&P 500 / BTC overlays.*

The price of money itself. Every hiking and easing cycle since 1954 in one line — including the 2022 sprint from zero to 5%+, the fastest since Volcker, which repriced every asset on earth. The effective rate is a monthly average; the thinner line is the Fed's target at each month-end (the upper bound of the range since December 2008), and arrows mark each month the target moved: red down-arrows for hikes, green up-arrows for cuts, labelled from 1994 on (when the FOMC began announcing its decisions) where a move reverses the previous direction.

The dashed line with dots is the median of the FOMC's own projections for the rate at the end of each coming year, from the latest Summary of Economic Projections, and the horizontal line is the median longer-run rate. Projections are revised every quarter and have often been wrong in both directions; they show what the committee intends now, not a forecast to trade on.

Bitcoin has lived through one full hiking cycle, and the timing was clear: crypto's 2021 top arrived as hikes were priced in, the bottom as they peaked. The S&P 500 and BTC can be switched on in the legend (log scale, left axis) to compare each cycle's first cut or first hike with what risk assets did next. Grey bands are NBER recessions; the easing cycles that began in January 2001 and September 2007 came shortly before one and did not prevent it.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/fed-funds-rate)

## Unemployment & Payrolls

*The unemployment rate and nonfarm payrolls, plus job openings per unemployed person, with recessions shaded.*

The Fed's second mandate. Unemployment is a stair-stepper: it falls slowly for years and spikes fast in recessions — the spikes align with every recession since 1948 (grey bands).

For markets the rule of thumb inverts intuition: deteriorating employment historically forces easing (good for liquidity-sensitive assets, eventually), while red-hot labor markets sustain tight policy. The Sahm rule — a 0.5pt rise in the 3-month average unemployment rate off its low of the prior year — is the classic recession trigger visible here.

The second panel divides JOLTS job openings by the number of unemployed people, the labour-tightness gauge the Fed has leaned on since 2021. Above 1, there are more open jobs than people looking for one, and employers have to compete on wages; the ratio peaked at 2.0 in 2022. A fall back toward 1 cools wage growth without job losses, which is the soft landing; a fall below 1 with unemployment rising is how a slowdown looks in this data. JOLTS starts in December 2000.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/employment)

## GDP & Debt-to-GDP

*Nominal US GDP and federal debt as a share of GDP.*

Output and the leverage carried against it. Debt-to-GDP crossing 100% and staying there post-2020 is the fiscal backdrop for the "debasement trade" — the argument that deficits eventually force accommodative policy regardless of inflation.

This is the slowest-moving chart on the site and the one underpinning the longest-horizon Bitcoin thesis: fixed-supply assets as insurance against fiscal dominance. Quarterly data; decades matter here, not months.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/gdp-and-debt)

## Personal Income & Saving Rate

*Real personal income (ex transfers) and the personal saving rate.*

Real income ex-transfers is the organic earning power of households — one of the four official recession-dating indicators. The saving rate shows what's left after spending: its 2020 spike to 30%+ (stimulus with nowhere to go) was the retail wave that flooded into markets, crypto included.

A saving rate scraping historic lows alongside flat real income is the squeezed-consumer signature — historically late-cycle, and part of why discretionary risk appetite (the fuel of alt seasons) has been thin this cycle.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/personal-income)

## Consumer Sentiment (MCSI)

*The University of Michigan consumer sentiment index since 1952.*

Seven decades of how Americans feel about the economy. The 2022 print was the lowest in the survey's history — below both oil crises and 2008 — driven by inflation's unique power to sour sentiment.

Sentiment is contrarian at extremes: historic lows have been better buying moments than selling ones, for equities and (in its short history) crypto alike. The interesting divergence is sentiment versus spending — people who feel terrible but keep spending have repeatedly postponed predicted recessions.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/consumer-sentiment)

## Housing Starts & New Home Sales

*New residential construction and new single-family home sales.*

Housing is the economy's most interest-rate-sensitive sector and its most reliable early-cycle indicator — starts roll over a year or more before recessions and trough before recoveries.

The post-2022 freeze is textbook: 7% mortgages froze both construction and sales. Housing turning up while the Fed still holds tight would be the classic early-recovery divergence to watch for.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/housing)

## House Prices & Mortgage Rates

*Case-Shiller national home price index against the 30-year mortgage rate.*

The affordability vice: prices (Case-Shiller, left) against the cost of financing them (30-year fixed, right). The 2022 anomaly — rates doubling while prices barely dipped — came from rate lock-in: nobody sells a 3% mortgage to buy a 7% one, so supply vanished alongside demand.

For the macro picture, shelter is the stickiest large component of CPI, so this chart feeds the inflation chart with a ~12-month lag. Falling rates with resilient prices re-ignites the wealth effect; falling prices would be the deflationary tail risk.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/home-prices-and-mortgages)

## Bank Loans

*Consumer, business, and real-estate loans at US commercial banks.*

Credit creation is the economy's private money supply — most money is born as bank loans. Expanding credit is expansionary regardless of what the Fed does; contracting credit (rare — 2009, briefly 2023) is the true crunch signal.

Composition matters: business lending leads investment cycles, consumer credit tracks household stress (watch it accelerate late-cycle as savings run out), and real-estate lending is the slow giant that broke in 2008.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/bank-loans)

## Financial Conditions (NFCI)

*The Chicago Fed's National Financial Conditions Index — one number for how tight money is.*

The NFCI compresses 105 indicators of risk, credit, and leverage into one weekly number: positive = tighter than average, negative = looser. It's the closest thing to a single dial for "is the financial system easy or stressed?"

Spikes mark every crisis — 2008 dominating, March 2020 second. For crypto, the regime reading matters most: risk assets rally when conditions loosen (NFCI falling), and the index loosening during 2023's Fed tightening explained that year's "impossible" rally.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/nfci)

## High-Yield Credit Spread

*The ICE BofA US high-yield option-adjusted spread: the extra yield junk bonds pay over Treasuries.*

The high-yield spread is how much more a below-investment-grade company pays to borrow than the US government does for the same maturity, in percentage points (FRED series BAMLH0A0HYM2). It is the bond market's real-time price of default risk: it widens when lenders expect defaults or simply want out of risk, and tightens when credit is easy and investors reach for yield.

Credit tends to move before equities at turning points. Spreads widening while stocks still rise is a classic late-cycle warning; a peak in spreads has often lined up with the equity low in a sell-off. Toggle the S&P 500 or Bitcoin in the legend to compare. Spreads below about 3% are historically tight, meaning lenders are charging little for risk; the 2001, 2008 and 2020 recessions pushed them to roughly 10–20%.

FRED only distributes about the last three years of this index (from December 2023) under ICE's licence, so the chart cannot show the 2008 or 2020 spikes. For a long-history read of credit conditions, use the NFCI chart, whose credit sub-index goes back to 1971.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/high-yield-spread)

## Macro Recession Risk

*A coincident 0–1 recession gauge from 1947: employment, national income and product, production and business, and the yield curve, weighted 1/1/1/0.2.*

This gauge asks whether the US economy is in a recession now, not whether one is coming. It combines four categories of FRED data. Employment: job openings, quits, initial and continued jobless claims, and the 3-month average unemployment rate against its 24-month average. National income and product: real GDP, real GDI, real GNP, real GNI, real private investment, real imports and federal tax receipts, each as a year-over-year change. Production and business: industrial production, real manufacturing and trade sales, and business inventories, year over year. Interest rates: how far the 10y − 3m and 10y − 2y spreads are inverted (1 percentage point of inversion scores 1).

Every input except the yield curve is turned into a 0–1 score by the same rule. A reading at or below its 90th percentile across non-recession months scores 0, so ordinary expansion noise stays at zero, and a reading as bad as the median peak the input reached inside past NBER recessions scores 1. Each category is the average of the inputs that exist that month (job openings and quits start in 2000, business inventories in 1992), and the headline is a weighted average with employment, income and production at 1 and interest rates at 0.2. The curve gets a low weight because it inverts a year or more before recessions start and is usually positive again by the time they arrive. Quarterly national-accounts data and monthly releases carry forward for up to four months until the next print.

The result sits near 0 through expansions and peaked between about 0.5 and 1 in every recession since 1948 except the shallow 1990–91 one, which reached 0.36. In 2023 it rose to about 0.13, as real investment, imports and tax receipts fell year over year and the curve was deeply inverted, without a recession following. The calibration uses NBER's recession dates, which are only known in hindsight, so treat history as a fit rather than a forecast record. For signals that tend to move before a recession, see the leading recession signals chart. Grey bands are NBER recessions.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/recession-risk)

## Leading Recession Signals

*A transparent 0–1 gauge of four early-warning signals: yield-curve inversion, the Sahm rule, jobless claims and financial conditions.*

Each month gets four scores between 0 and 1, and the composite is their plain average. Yield curve: the share of the last 12 months in which the 10-year minus 3-month spread averaged below zero (12 inverted months = 1). Sahm rule: the 3-month average unemployment rate minus its lowest 3-month average of the prior 12 months, divided by 0.5, so the textbook trigger scores 1. Jobless claims: the month's average initial claims against their lowest monthly average of the past year, where a 20% rise scores 1. Financial conditions: the month's average Chicago Fed NFCI divided by 0.5, with anything looser than average (below zero) scoring 0. Scores are capped at 0 and 1, and a month appears only once all four inputs have reported, so the series starts in 1982 and ends a month or two behind.

This is a leading gauge, unlike the coincident macro recession risk: half its weight is on the yield curve and financial conditions, which deteriorate before output and jobs do. The thresholds are round numbers chosen in advance, not fitted to past recessions, and the weights are equal. On revised data, and counting from the first recession month in FRED's USREC series, it crossed 0.5 about ten months before the 1990 recession, one month before 2001, two months before 2008, and only once the 2020 recession had begun, since a pandemic gives no warning. It also crossed 0.5 in August–September 2023 and from May 2024 to January 2025, when the inverted curve and the Sahm trigger lined up and no recession followed. Treat a high reading as conditions that have preceded recessions, not a forecast.

Expect it to be early, late or wrong around shocks and when a single input is distorted (the curve was inverted for two years with no recession). It uses revised data, so past readings look cleaner than they did in real time, especially the Sahm component. The second panel shows each component so you can see which one is driving the reading. Grey bands are NBER recessions.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/recession-risk-leading)

## Liquidity Risk

*A monthly 0–1 score of US liquidity conditions from the policy rate, Treasury yields, the dollar, the Fed's net liquidity and funding stress.*

Five gauges of how tight money is, each scaled 0–1 between its loosest and tightest month since 2004. Policy rate: the effective fed funds rate. Yields: the 10-year Treasury yield. Dollar strength: the dollar index level. Central-bank liquidity: the year-over-year change in US net liquidity (Fed assets minus the Treasury General Account and reverse repo), inverted so that a shrinking balance of reserves scores high. Funding stress: the TED spread (3-month LIBOR over 3-month bills) until July 2021, when LIBOR was being retired, then SOFR minus the interest the Fed pays on reserves. The score is the average of the five, rescaled so its own history runs from 0 to 1.

Low readings are loose regimes and high readings tight ones; the reference lines split the range into very loose, loose, tight and very tight quarters. The history shows the policy cycle clearly: about 0.85–0.9 in 2006–07 with rates at 5.25%, under 0.1 by late 2008 once the Fed had cut to zero and started buying bonds, near 0.1–0.2 through the zero-rate years, about 0.55–0.6 in 2018–19 as rates rose and the balance sheet shrank, near 0 again by late 2020, and at its tightest in October 2023. It read about 0.89 in October 2026, with the 10-year yield's monthly average at its highest of the whole period and the dollar strong.

Every scale uses the whole 2004–2026 range, so a new extreme rescales past readings. Funding stress mostly shows the 2007–08 crisis and the March 2020 dash for cash, while the policy rate and yields drive most of the rest. Bitcoin is on the left log axis for comparison: crypto's big rallies have come from loose regimes, and 2022's bear market from the fastest move into a tight one. Grey bands are NBER recessions.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/liquidity-risk)

## Business Cycle Indicator

*(S&P 500 ÷ unemployment²) × fed funds rate × CPI inflation, divided by M2: one monthly line for where the US cycle stands.*

Each month multiplies four readings of the cycle and divides by the money supply: the S&P 500's month-end close, divided by the square of the unemployment rate, times the effective fed funds rate, times CPI inflation over the past year (in percent), divided by M2 in billions of dollars. Late in an expansion stocks are high, unemployment is low, and the Fed has raised rates to fight inflation, so all four push the line up together. In a recession stocks fall, unemployment jumps (and is squared), and the Fed cuts, so the line collapses. Dividing by M2 takes out the decades of money growth that would otherwise make every new cycle look larger than the last.

The macro inputs are the latest figures published by the end of each month, so the current month uses the previous month's unemployment, fed funds and money supply. October 2025's CPI was never published because of the government shutdown, so there is no year-over-year inflation figure for October 2026 and September's carries forward. Peaks came in near 0.43 in early 1980, 0.46 in mid-2000 and 0.43 in early 2023; the 2006 peak was much lower (about 0.18) because inflation and rates were moderate. The lower panel shows the same product without the M2 division.

It is a description of the cycle's stage, not a timing tool: the line can stay high for years in a long expansion, and its sharpest falls come once a recession is already under way. Grey bands are NBER recessions.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/business-cycles)

## Bear Markets & Quantitative Tightening

*Bitcoin against the Fed's balance sheet, with Quantitative Tightening episodes marked.*

Quantitative Tightening (QT) is the Federal Reserve shrinking its balance sheet — draining the liquidity that QE injected. The blue line is the Fed's total assets (FRED series WALCL); the markers flag when each QT episode started and ended. Bitcoin, the most liquidity-sensitive large asset in existence, has lived and died by this line.

The pattern this chart is named for: both of Bitcoin's deepest modern bears happened *during* QT — the 2018 bear during QT1 (ended August 2019) and the 2022 bear during QT2 — and the endings of QT have historically marked the transition back to easier conditions that bull markets grew out of.

The current setup is why this chart matters now: the balance sheet stopped shrinking around late 2025 and has begun ticking up — QT2 is effectively over — while BTC sits deep in a drawdown. If the 2019 rhyme holds, this is the part of the cycle where liquidity stops being a headwind. A rhyme, not a law.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/qt-ending-bear-markets)

## BTC vs. DXY

*Bitcoin against the US Dollar Index — historically strongly negatively correlated.*

The DXY measures the dollar's strength against a basket of major currencies (euro, yen, pound, and others). Bitcoin, priced in dollars and behaving like a liquidity-sensitive risk asset, has historically moved inversely to it: dollar strength coincides with BTC weakness and vice versa.

The big alignments are striking: the 2021 crypto top formed as DXY bottomed, the 2022 bear market tracked DXY's violent rally to 114, and BTC's recoveries have coincided with dollar retreats. The mechanism is macro: a rising dollar usually means tightening global liquidity — the tide that floats or sinks all risk assets.

BTC is on the log scale (right axis), DXY linear (left). The correlation is a regime, not a law — it weakens in quiet macro periods and tightens when the Fed dominates the narrative.

[View live chart →](https://burrito-finance.srivathsanvenkateswaran.workers.dev/charts/btc-vs-dxy)
