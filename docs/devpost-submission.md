# Devpost submission pack — DraftOracle C9

Deadline: 13 Jan 2027 02:00 WIB (12 Jan 2027 14:00 EST).
Category: Category 2 (LoL): Macro Scouting & Draft Management System.
Bonus: Best AI-Powered Workflow Story — paste the public AI_SHOWCASE.md URL
into the bonus prize field.

## Project name
DraftOracle C9

## Tagline
Counterfactual Monte Carlo draft simulation with a coach that explains every
number it shows.

## Description
DraftOracle C9 helps a League of Legends coach answer the live-draft question
static dashboards cannot: what changes if this pick changes? Every draft is
simulated 10,000 times with early/late execution noise and snowball effects,
showing margin distribution, blowout and comeback rates instead of a single
win percentage. A calibrated demo backtest publishes accuracy, Brier score and
calibration bins in the UI. The agent coach generates win conditions, risks,
next-pick recommendations and a downloadable one-page gameplan from score
components, so every sentence traces to a computed number.

Demo data disclosure: champion ratings are a hand-built sample set, labeled in
the UI, until official GRID data access is granted. No sample rating is
presented as official GRID data.

## JetBrains tools
Junie CLI and the committed .junie/guidelines.md define the AI review workflow:
pure-logic engine, headless invariant tests, labeled demo data, and no UI claim
without an engine-computed number. Final submission must include the recorded
authenticated Junie/IDE session evidence; do not claim a session that has not
happened.

## Methodology
scoreDraft combines base strength, power curve, synergy, counters and role
coverage. winProbability is antisymmetric by construction and tested.
simulate runs seeded Monte Carlo drafts. recommend ranks only legal picks.
recommendSwap ranks same-role counterfactual swaps. backtest reports accuracy,
Brier score and calibration over 400 demo drafts. coach converts components
into win conditions and risks.

## Measured demo evidence
node tests/engine.test.js -> ALL TESTS PASSED; demo draft win prob 63.4%;
Monte Carlo blue win rate 60.9%; backtest accuracy 65.3%; Brier 0.218; top
support pick Nautilus 65.7%.

## Still required before final submit
1. Public repo URL with LICENSE, README, AI_SHOWCASE.md and .junie committed.
2. Working demo URL.
3. Public YouTube demo video up to 3 minutes.
4. Authenticated JetBrains/Junie session evidence.
5. Bonus field contains the public AI_SHOWCASE.md URL.
6. Reopen the saved Devpost entry after submit; receipt is the saved entry,
   not the clicked button.
