# Junie guidelines — DraftOracle C9

- Review `draft-engine.js` as pure logic: no DOM, no paid APIs, no scraping.
- Keep demo data labeled. Never present sample ratings as official GRID data.
- Every model claim must trace to a computed number: win probability, Monte
  Carlo rate, backtest accuracy, Brier score or calibration.
- Prefer invariant tests over eyeballing: antisymmetry, mirror draft 50%,
  seeded determinism, legal ranked recommendations, non-worsening swaps.
- Flag any coaching sentence that cannot be traced to score components.
