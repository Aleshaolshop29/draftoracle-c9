# AI workflow evidence — DraftOracle C9

Verified locally on 30 Dec 2026:
1. Junie CLI installed from the official JetBrains npm package; `junie --help`
   runs. Authenticated Junie review still requires the participant JetBrains
   account session, so no completed Junie session is claimed yet.
2. `.junie/guidelines.md` constrains AI review: pure-logic engine, labeled
   demo data, no GRID claims without official data, every UI claim backed by
   an engine-computed number.
3. Agent loop: change engine -> `node tests/engine.test.js` -> inspect
   invariant failures -> repeat. Current result: ALL TESTS PASSED, demo win
   prob 63.4%, Monte Carlo 60.9%, backtest accuracy 65.3%, Brier 0.218.
4. Bonus story: `AI_SHOWCASE.md` at repository root.
