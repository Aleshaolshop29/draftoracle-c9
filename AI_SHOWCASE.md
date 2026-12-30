# Best AI-Powered Workflow Story — DraftOracle C9

## The problem I refused to fake

A draft tool can look intelligent while saying nothing testable. I wanted a
League of Legends draft assistant whose every coaching sentence traces back to
a computed number, and whose model can be challenged before a coach trusts it.

DraftOracle C9 is that experiment: a Monte Carlo draft simulator and agent
coach for Cloud9 x JetBrains: Sky's The Limit 2026, Category 2 (LoL Macro
Scouting & Draft Management).

## The workflow that changed the build

1. **Separate the brain from the screen.** The first architectural decision was
   to keep `draft-engine.js` pure logic with no DOM access. The same engine
   powers the browser UI and headless Node tests, so an AI-suggested change can
   be verified without clicking through the interface.
2. **Turn opinions into invariants.** Instead of asking whether the output
   "looked right", the test suite asserts properties a draft model must obey:
   mirror drafts are exactly 50%, swapping blue and red reverses the win
   probability, seeded Monte Carlo runs are deterministic, recommendations are
   legal and ranked, and counterfactual swaps never make the top recommendation
   worse than the current draft.
3. **Make the coach explain, not invent.** Coach text is generated from score
   components — base strength, power curve, synergy, counters and role
   coverage. If the model did not compute it, the coach does not claim it.
4. **Publish the calibration, including the caveat.** The current demo uses a
   clearly labeled hand-built sample set, not official GRID data. On the
   400-draft demo backtest the measured result is 65.3% accuracy with a Brier
   score of 0.218. Those numbers are reproducible with
   `node tests/engine.test.js`; they are evidence about the demo model, not a
   claim about professional-match prediction.
5. **Use JetBrains as the review surface.** The repository carries
   `.junie/guidelines.md` so Junie reviews the project against the same rules:
   keep demo data labeled, never present sample ratings as GRID data, and back
   every UI claim with an engine-computed number. Junie CLI is installed for
   the project workflow; account authentication and the recorded Junie review
   session are the remaining evidence step before final submission.

## A real moment from the build

The most useful AI-assisted decision was rejecting a prettier but weaker
product: a static scouting dashboard. The stronger version asks a coach's real
question — "what changes if I swap this pick?" — then answers with 10,000
counterfactual simulations, margin distribution, blowout and comeback rates,
and a one-page gameplan. In the seeded demo draft, blue's analytic win
probability is 63.4%, the Monte Carlo blue win rate is 60.9%, and the top legal
support recommendation is Nautilus at 65.7%. The gap between analytic and
simulated rates is shown rather than hidden, because execution noise is part
of the story.

## What AI accelerated, and what stayed human

AI accelerated scaffolding, test design, explanation generation and the
iteration loop: change the engine, run the invariants, inspect the failure,
repeat. The human decisions were the constraints: no paid APIs, no scraping,
demo data labeled everywhere, no invented GRID claims, and no coaching sentence
without a number behind it.

## Reproduce it

```bash
node tests/engine.test.js
python3 -m http.server 8765
```

Expected test headline: `ALL TESTS PASSED`, demo win probability 63.4%,
Monte Carlo blue win rate 60.9%, backtest accuracy 65.3%, Brier 0.218.
