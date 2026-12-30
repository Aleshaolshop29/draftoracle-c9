"use strict";
const assert = require("assert");
const E = require("../draft-engine.js");

const blue = ["K'Sante", "Sejuani", "Ahri", "Kai'Sa", "Rakan"];
const red = ["Jax", "Vi", "Azir", "Varus", "Lulu"];

// Champion pool sanity: 6 per role, unique names.
assert.strictEqual(E.CHAMPIONS.length, 30);
E.ROLES.forEach((r) => assert.strictEqual(E.byRole(r).length, 6, r));
assert.strictEqual(new Set(E.CHAMPIONS.map((c) => c.name)).size, 30);

// Win probability is a probability and antisymmetric.
const p = E.winProbability(blue, red);
assert.ok(p > 0 && p < 1, "p in (0,1): " + p);
assert.ok(Math.abs(p + E.winProbability(red, blue) - 1) < 1e-9, "antisymmetry");
assert.ok(Math.abs(E.winProbability(blue, blue) - 0.5) < 1e-9, "mirror = 50%");

// Stronger draft must be favored.
const strong = ["Aatrox", "Viego", "Ahri", "Kai'Sa", "Rakan"];
const weak = ["Gnar", "Kindred", "Akali", "Lucian", "Karma"];
assert.ok(E.winProbability(strong, weak) > 0.5, "strong favored");

// Monte Carlo: deterministic per seed, consistent with win probability.
const s1 = E.simulate(blue, red, 10000, 42);
const s2 = E.simulate(blue, red, 10000, 42);
assert.strictEqual(s1.blueWinRate, s2.blueWinRate, "seeded determinism");
assert.ok(Math.abs(s1.blueWinRate - p) < 0.06, "sim ~ analytic: " + s1.blueWinRate + " vs " + p);
assert.ok(Math.abs(s1.histogram.reduce((a, b) => a + b, 0) - 1) < 1e-9, "histogram sums to 1");

// Recommendation: legal picks only, ranked, improves or holds probability.
const partialBlue = ["K'Sante", "Sejuani", "Ahri", "Kai'Sa"]; // support open
const recs = E.recommend(partialBlue, red, "blue", 3);
assert.strictEqual(recs.length, 3);
recs.forEach((r) => {
  assert.strictEqual(r.role, "Support");
  assert.ok(!red.includes(r.name), "not already picked");
});
assert.ok(recs[0].winProb >= recs[1].winProb && recs[1].winProb >= recs[2].winProb, "ranked");

// Counterfactual swaps: legal, ranked, never worse than current draft at top.
const swaps = E.recommendSwap(blue, red, "blue", 3);
assert.strictEqual(swaps.length, 3);
swaps.forEach((s) => {
  assert.ok(blue.includes(s.out));
  assert.ok(!blue.includes(s.name) && !red.includes(s.name));
  assert.strictEqual(E.champ(s.name).role, E.champ(s.out).role);
});
assert.ok(swaps[0].delta >= 0, "best swap not worse: " + swaps[0].delta);

// Backtest: beats coin flip on demo sample, sane Brier.
const b = E.backtest(400, 777);
assert.ok(b.accuracy > 0.55, "accuracy > 55%: " + b.accuracy);
assert.ok(b.brier < 0.25, "Brier < 0.25: " + b.brier);
assert.strictEqual(b.calibration.reduce((a, c) => a + c.n, 0), 400);

// Coach produces a gameplan with a favorite and both win conditions.
const lines = E.coach(blue, red);
assert.ok(lines.length >= 4);
assert.ok(lines.some((l) => l.includes("Blue win condition")));
assert.ok(lines.some((l) => l.includes("Red win condition")));

console.log("ALL TESTS PASSED");
console.log("demo draft win prob (blue):", (p * 100).toFixed(1) + "%");
console.log("monte carlo blue win rate:", (s1.blueWinRate * 100).toFixed(1) + "%");
console.log("backtest accuracy:", (b.accuracy * 100).toFixed(1) + "%", "brier:", b.brier.toFixed(3));
console.log("top support pick:", recs[0].name, (recs[0].winProb * 100).toFixed(1) + "%");
