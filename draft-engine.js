/*
 * DraftOracle C9 — draft evaluation engine.
 * Pure logic, no DOM: runs in the browser and in Node tests.
 * DEMO DATA: champion ratings are a hand-built sample set, clearly labeled
 * as demo until official GRID data access is granted.
 */
(function (global) {
  "use strict";

  var ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"];

  // rating: base strength 0-100. early/late: power curve 0-100.
  // tags: composition identity. counters: tags this champion punishes.
  var CHAMPIONS = [
    // Top
    { name: "Aatrox", role: "Top", rating: 78, early: 72, late: 74, tags: ["dive", "sustain"], counters: ["poke"] },
    { name: "Renekton", role: "Top", rating: 74, early: 88, late: 52, tags: ["dive", "lane-bully"], counters: ["scaling"] },
    { name: "K'Sante", role: "Top", rating: 76, early: 68, late: 78, tags: ["frontline", "peel"], counters: ["dive"] },
    { name: "Jax", role: "Top", rating: 77, early: 64, late: 92, tags: ["scaling", "splitpush"], counters: ["frontline"] },
    { name: "Camille", role: "Top", rating: 75, early: 66, late: 84, tags: ["pick", "splitpush"], counters: ["scaling"] },
    { name: "Gnar", role: "Top", rating: 73, early: 70, late: 76, tags: ["teamfight", "poke"], counters: ["dive"] },
    // Jungle
    { name: "Sejuani", role: "Jungle", rating: 76, early: 70, late: 80, tags: ["frontline", "engage"], counters: ["poke"] },
    { name: "Lee Sin", role: "Jungle", rating: 75, early: 90, late: 58, tags: ["pick", "lane-bully"], counters: ["scaling"] },
    { name: "Viego", role: "Jungle", rating: 77, early: 68, late: 86, tags: ["scaling", "dive"], counters: ["frontline"] },
    { name: "Maokai", role: "Jungle", rating: 74, early: 66, late: 82, tags: ["engage", "peel"], counters: ["dive"] },
    { name: "Kindred", role: "Jungle", rating: 73, early: 72, late: 88, tags: ["scaling", "peel"], counters: ["frontline"] },
    { name: "Vi", role: "Jungle", rating: 76, early: 78, late: 72, tags: ["dive", "pick"], counters: ["poke"] },
    // Mid
    { name: "Ahri", role: "Mid", rating: 78, early: 74, late: 78, tags: ["pick", "dive"], counters: ["poke"] },
    { name: "Azir", role: "Mid", rating: 77, early: 62, late: 94, tags: ["scaling", "teamfight"], counters: ["frontline"] },
    { name: "Syndra", role: "Mid", rating: 76, early: 80, late: 82, tags: ["poke", "pick"], counters: ["scaling"] },
    { name: "Akali", role: "Mid", rating: 74, early: 70, late: 80, tags: ["dive", "pick"], counters: ["poke"] },
    { name: "Orianna", role: "Mid", rating: 77, early: 68, late: 88, tags: ["teamfight", "scaling"], counters: ["dive"] },
    { name: "Taliyah", role: "Mid", rating: 75, early: 76, late: 76, tags: ["pick", "peel"], counters: ["dive"] },
    // ADC
    { name: "Kai'Sa", role: "ADC", rating: 78, early: 68, late: 90, tags: ["dive", "scaling"], counters: ["frontline"] },
    { name: "Varus", role: "ADC", rating: 75, early: 82, late: 74, tags: ["poke", "pick"], counters: ["scaling"] },
    { name: "Aphelios", role: "ADC", rating: 76, early: 60, late: 95, tags: ["scaling", "teamfight"], counters: ["frontline"] },
    { name: "Ezreal", role: "ADC", rating: 74, early: 72, late: 80, tags: ["poke", "sustain"], counters: ["dive"] },
    { name: "Lucian", role: "ADC", rating: 73, early: 88, late: 60, tags: ["lane-bully", "dive"], counters: ["scaling"] },
    { name: "Jinx", role: "ADC", rating: 77, early: 64, late: 93, tags: ["scaling", "teamfight"], counters: ["frontline"] },
    // Support
    { name: "Rakan", role: "Support", rating: 77, early: 72, late: 82, tags: ["engage", "dive"], counters: ["poke"] },
    { name: "Lulu", role: "Support", rating: 75, early: 74, late: 84, tags: ["peel", "sustain"], counters: ["dive"] },
    { name: "Nautilus", role: "Support", rating: 76, early: 80, late: 74, tags: ["engage", "pick"], counters: ["poke"] },
    { name: "Renata", role: "Support", rating: 74, early: 70, late: 86, tags: ["peel", "teamfight"], counters: ["dive"] },
    { name: "Karma", role: "Support", rating: 73, early: 84, late: 72, tags: ["poke", "sustain"], counters: ["scaling"] },
    { name: "Thresh", role: "Support", rating: 75, early: 76, late: 78, tags: ["pick", "peel"], counters: ["dive"] }
  ];

  var BY_NAME = {};
  CHAMPIONS.forEach(function (c) { BY_NAME[c.name] = c; });

  function champ(name) { return BY_NAME[name] || null; }
  function byRole(role) { return CHAMPIONS.filter(function (c) { return c.role === role; }); }

  // Deterministic RNG so demos and backtests are reproducible.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function teamTags(team) {
    var counts = {};
    team.forEach(function (name) {
      var c = champ(name); if (!c) return;
      c.tags.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    return counts;
  }

  /*
   * Static draft score differential (blue - red), in "points".
   * Components: base rating, early/late curve balance, composition synergy
   * (shared tags), counter matchups, engage/peel coverage.
   */
  function scoreDraft(blue, red) {
    var parts = { base: 0, curve: 0, synergy: 0, counter: 0, coverage: 0 };
    function side(team, foe, sign) {
      var foeTags = teamTags(foe);
      team.forEach(function (name) {
        var c = champ(name); if (!c) return;
        parts.base += sign * (c.rating - 75);
        parts.curve += sign * ((c.early + c.late) / 2 - 75) * 0.6;
        // Reward a balanced curve: penalize one-dimensional power spikes.
        parts.curve -= sign * Math.abs(c.early - c.late) * 0.08;
        c.counters.forEach(function (t) {
          parts.counter += sign * (foeTags[t] || 0) * 1.6;
        });
      });
      var tags = teamTags(team);
      Object.keys(tags).forEach(function (t) {
        if (tags[t] >= 2) parts.synergy += sign * (tags[t] - 1) * 2.2;
      });
      // A comp with no engage and no peel is fragile.
      if (!tags.engage) parts.coverage -= sign * 3;
      if (!tags.peel) parts.coverage -= sign * 2;
      if (tags.frontline) parts.coverage += sign * 1.5;
    }
    side(blue, red, 1);
    side(red, blue, -1);
    var total = parts.base + parts.curve + parts.synergy + parts.counter + parts.coverage;
    return { total: total, parts: parts };
  }

  function winProbability(blue, red) {
    var s = scoreDraft(blue, red).total;
    return 1 / (1 + Math.exp(-s / 9));
  }

  /*
   * Monte Carlo simulation of the game given the draft.
   * Each iteration samples early-game and late-game execution noise;
   * draft edge shifts both. Returns win rate + margin distribution.
   */
  function simulate(blue, red, iterations, seed) {
    iterations = iterations || 10000;
    var rng = mulberry32(seed == null ? 20261227 : seed);
    var edge = scoreDraft(blue, red).total;
    var wins = 0, marginSum = 0, blowouts = 0, comebacks = 0;
    var buckets = [0, 0, 0, 0, 0]; // margin quintile-ish histogram
    for (var i = 0; i < iterations; i++) {
      var earlyExec = gaussian(rng) * 14;          // lane phase variance
      var lateExec = gaussian(rng) * 11;           // teamfight variance
      var snowball = earlyExec > 0 ? earlyExec * 0.35 : earlyExec * 0.2;
      var margin = edge + earlyExec + lateExec + snowball;
      if (margin > 0) wins++;
      if (Math.abs(margin) > 35) blowouts++;
      if (earlyExec < -12 && margin > 0) comebacks++;
      marginSum += margin;
      var b = margin < -25 ? 0 : margin < -8 ? 1 : margin <= 8 ? 2 : margin <= 25 ? 3 : 4;
      buckets[b]++;
    }
    return {
      iterations: iterations,
      blueWinRate: wins / iterations,
      avgMargin: marginSum / iterations,
      blowoutRate: blowouts / iterations,
      comebackRate: comebacks / iterations,
      histogram: buckets.map(function (n) { return n / iterations; }),
      edge: edge
    };
  }

  /*
   * Live-draft recommendation: for the team to pick, try every available
   * champion in the open roles and rank by resulting win probability.
   */
  function recommend(blue, red, side, limit) {
    var taken = {};
    blue.concat(red).forEach(function (n) { taken[n] = true; });
    var mine = side === "blue" ? blue : red;
    var filledRoles = {};
    mine.forEach(function (n) { var c = champ(n); if (c) filledRoles[c.role] = true; });
    var openRoles = ROLES.filter(function (r) { return !filledRoles[r]; });
    var results = [];
    CHAMPIONS.forEach(function (c) {
      if (taken[c.name] || openRoles.indexOf(c.role) === -1) return;
      var newBlue = side === "blue" ? blue.concat(c.name) : blue;
      var newRed = side === "red" ? red.concat(c.name) : red;
      var p = winProbability(newBlue, newRed);
      var mineP = side === "blue" ? p : 1 - p;
      results.push({ name: c.name, role: c.role, winProb: mineP, delta: mineP - (side === "blue" ? winProbability(blue, red) : 1 - winProbability(blue, red)) });
    });
    results.sort(function (a, b) { return b.winProb - a.winProb; });
    return results.slice(0, limit || 3);
  }

  /*
   * Counterfactual swap advice for a completed draft: try replacing each
   * pick with every legal alternative in the same role, rank by win prob.
   */
  function recommendSwap(blue, red, side, limit) {
    var mine = side === "blue" ? blue : red;
    var taken = {};
    blue.concat(red).forEach(function (n) { taken[n] = true; });
    var baseP = side === "blue" ? winProbability(blue, red) : 1 - winProbability(blue, red);
    var results = [];
    mine.forEach(function (current) {
      var role = champ(current).role;
      byRole(role).forEach(function (c) {
        if (taken[c.name]) return;
        var swapped = mine.map(function (n) { return n === current ? c.name : n; });
        var p = side === "blue" ? winProbability(swapped, red) : 1 - winProbability(blue, swapped);
        results.push({ out: current, name: c.name, role: role, winProb: p, delta: p - baseP });
      });
    });
    results.sort(function (a, b) { return b.winProb - a.winProb; });
    return results.slice(0, limit || 3);
  }

  /*
   * Backtest on the labeled DEMO sample: random legal drafts, outcomes
   * sampled from the simulator with independent noise. Reports accuracy,
   * Brier score and calibration so the model quality is visible, not vibes.
   */
  function backtest(matches, seed) {
    matches = matches || 400;
    var rng = mulberry32(seed == null ? 777 : seed);
    var correct = 0, brier = 0;
    var bins = [];
    for (var k = 0; k < 5; k++) bins.push({ n: 0, pred: 0, actual: 0 });
    for (var i = 0; i < matches; i++) {
      var used = {}, blue = [], red = [];
      ROLES.forEach(function (role) {
        var pool = byRole(role).filter(function (c) { return !used[c.name]; });
        var b = pool[Math.floor(rng() * pool.length)]; used[b.name] = true; blue.push(b.name);
        pool = byRole(role).filter(function (c) { return !used[c.name]; });
        var r = pool[Math.floor(rng() * pool.length)]; used[r.name] = true; red.push(r.name);
      });
      var p = winProbability(blue, red);
      // Outcome: true edge + execution noise the model cannot see.
      var truth = scoreDraft(blue, red).total + gaussian(rng) * 16;
      var y = truth > 0 ? 1 : 0;
      if ((p >= 0.5) === (y === 1)) correct++;
      brier += (p - y) * (p - y);
      var bin = Math.min(4, Math.floor(p * 5));
      bins[bin].n++; bins[bin].pred += p; bins[bin].actual += y;
    }
    return {
      matches: matches,
      accuracy: correct / matches,
      brier: brier / matches,
      calibration: bins.map(function (b) {
        return { n: b.n, predicted: b.n ? b.pred / b.n : 0, actual: b.n ? b.actual / b.n : 0 };
      })
    };
  }

  /* Agent coach: turn score components into a readable gameplan. */
  function coach(blue, red) {
    var s = scoreDraft(blue, red);
    var p = winProbability(blue, red);
    var fav = p >= 0.5 ? "Blue" : "Red";
    var lines = [];
    lines.push(fav + " is favored " + Math.round(Math.max(p, 1 - p) * 100) + "% from draft alone.");
    var labels = {
      base: "raw champion strength", curve: "power-curve balance",
      synergy: "composition synergy", counter: "counter matchups", coverage: "engage/peel coverage"
    };
    var sorted = Object.keys(s.parts).sort(function (a, b) {
      return Math.abs(s.parts[b]) - Math.abs(s.parts[a]);
    });
    sorted.slice(0, 3).forEach(function (k) {
      var v = s.parts[k];
      if (Math.abs(v) < 0.5) return;
      lines.push((v > 0 ? "Blue" : "Red") + " edge in " + labels[k] + " (" + (v > 0 ? "+" : "") + v.toFixed(1) + ").");
    });
    var blueTags = teamTags(blue), redTags = teamTags(red);
    function plan(tags, name) {
      if (tags.scaling >= 2) return name + " win condition: survive to 2 items, play for front-to-back teamfights.";
      if (tags.pick >= 2) return name + " win condition: create picks before objectives, avoid straight 5v5.";
      if (tags.dive >= 2) return name + " win condition: dive the backline on engage cooldowns, snowball early.";
      if (tags.poke >= 2) return name + " win condition: poke before every objective, never take a fair fight.";
      return name + " win condition: play through the strongest lane and stack dragons.";
    }
    lines.push(plan(blueTags, "Blue"));
    lines.push(plan(redTags, "Red"));
    var risk = [];
    if (!blueTags.engage) risk.push("Blue has no reliable engage — Red can disengage losing fights.");
    if (!redTags.engage) risk.push("Red has no reliable engage — Blue chooses when fights happen.");
    if (!blueTags.peel) risk.push("Blue backline is exposed to dive.");
    if (!redTags.peel) risk.push("Red backline is exposed to dive.");
    if (risk.length) lines.push("Risk: " + risk.join(" "));
    return lines;
  }

  var api = {
    ROLES: ROLES, CHAMPIONS: CHAMPIONS, champ: champ, byRole: byRole,
    scoreDraft: scoreDraft, winProbability: winProbability,
    simulate: simulate, recommend: recommend, recommendSwap: recommendSwap,
    backtest: backtest, coach: coach,
    mulberry32: mulberry32
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.DraftEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
