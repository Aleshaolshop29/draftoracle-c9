# DraftOracle C9

Monte Carlo draft simulator + agent coach for League of Legends macro
scouting, built for **Cloud9 x JetBrains: Sky's The Limit 2026**
(Category: LoL Macro Scouting & Draft). Deadline: 13 Jan 2027 02:00 WIB.

> **Demo data:** champion ratings are a hand-built sample set, labeled in the
> UI, until official GRID data access is granted. The integration plan is in
> `data/sample_matches.json`.

## Why it wins (vs 2025 winners' DNA)

2025 winners were mostly static scouting dashboards. DraftOracle adds three
things they did not have:

1. **Counterfactual Monte Carlo** — every draft is simulated 10,000 times
   with early/late execution noise and snowball effects; margin distribution,
   blowout and comeback rates are shown, not just a win %.
2. **Calibrated, backtested model** — accuracy, Brier score and calibration
   bins are published in the UI from a 400-draft backtest. The number in the
   demo video is measured, not claimed.
3. **Agent coach + live draft** — explanations are generated from score
   components (base, curve, synergy, counters, coverage), win conditions and
   risks per side, a downloadable 1-page gameplan, and next-pick
   recommendations ranked by resulting win probability for a live draft state.

## Rubric mapping

- **Technological Implementation** — pure-logic engine (`draft-engine.js`)
  shared by browser UI and Node tests; JetBrains IDE + Junie workflow in
  `.junie/`.
- **Design** — dark esports UI, blue/red draft board, animated win-prob bar,
  margin histogram.
- **Potential Impact** — a coach gets a pick recommendation + gameplan in
  under 60 seconds during a live draft.
- **Quality of Idea** — counterfactual simulation + calibration, not another
  stats dashboard.
- **Presentation** — demo flow: change one pick -> probability moves ->
  10,000 sims -> coach explains why -> backtest proves the model.

## Run locally

```bash
cd ~/workspace/cloud9-draftoracle
python3 -m http.server 8765
# open http://localhost:8765
```

No build step, no dependencies, no paid APIs.

## Test

```bash
node tests/engine.test.js
```

Covers champion pool sanity, win-probability antisymmetry, seeded Monte
Carlo determinism, sim-vs-analytic consistency, legal ranked
recommendations, backtest thresholds, and coach output.

## Structure

- `index.html`, `styles.css`, `app.js` — UI
- `draft-engine.js` — model: scoreDraft, winProbability, simulate,
  recommend, backtest, coach
- `tests/engine.test.js` — headless tests
- `data/sample_matches.json` — demo data label + GRID integration plan
- `.junie/` — JetBrains/Junie workflow evidence + AI Workflow Story draft
- `docs/submission-checklist.md` — Devpost submission plan

## Next steps before 13 Jan 2027

1. Claim JetBrains trial from registration email; open repo in WebStorm.
2. Request GRID data access; swap sample ratings for GRID-derived rates and
   refit weights; re-run backtest on held-out matches.
3. Record 3-minute demo video; submit Bonus AI Workflow Story entry too.
