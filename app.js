(function () {
  "use strict";
  var E = window.DraftEngine;
  var DEFAULTS = {
    blue: ["K'Sante", "Sejuani", "Ahri", "Kai'Sa", "Rakan"],
    red: ["Jax", "Vi", "Azir", "Varus", "Lulu"]
  };

  function buildPicks(side) {
    var wrap = document.getElementById(side + "-picks");
    E.ROLES.forEach(function (role, i) {
      var row = document.createElement("div");
      row.className = "pick";
      var label = document.createElement("label");
      label.textContent = role;
      var sel = document.createElement("select");
      sel.id = side + "-" + role;
      sel.dataset.side = side; sel.dataset.role = role;
      var empty = document.createElement("option");
      empty.value = ""; empty.textContent = "— open slot —";
      sel.appendChild(empty);
      E.byRole(role).forEach(function (c) {
        var o = document.createElement("option");
        o.value = c.name; o.textContent = c.name + "  (" + c.rating + ")";
        sel.appendChild(o);
      });
      sel.value = DEFAULTS[side][i];
      sel.addEventListener("change", refresh);
      row.appendChild(label); row.appendChild(sel);
      wrap.appendChild(row);
    });
  }

  function team(side) {
    return E.ROLES.map(function (role) {
      return document.getElementById(side + "-" + role).value;
    }).filter(Boolean);
  }

  function refresh() {
    var blue = team("blue"), red = team("red");
    var p = E.winProbability(blue, red);
    document.getElementById("wp-blue").textContent = Math.round(p * 100) + "%";
    document.getElementById("wp-red").textContent = Math.round((1 - p) * 100) + "%";
    document.getElementById("wp-fill").style.width = (p * 100) + "%";

    var coach = document.getElementById("coach-lines");
    coach.innerHTML = "";
    E.coach(blue, red).forEach(function (line) {
      var li = document.createElement("li"); li.textContent = line; coach.appendChild(li);
    });

    var side = document.getElementById("pick-side").value;
    var recs = E.recommend(blue, red, side, 3);
    var ol = document.getElementById("recommendations");
    ol.innerHTML = "";
    if (!recs.length) {
      // Draft complete: counterfactual swap advice instead of an empty panel.
      var swaps = E.recommendSwap(blue, red, side, 3);
      var head = document.createElement("li");
      head.innerHTML = "<i>Draft complete — best counterfactual swaps:</i>";
      ol.appendChild(head);
      swaps.forEach(function (r) {
        var li = document.createElement("li");
        li.innerHTML = r.out + " → <b>" + r.name + "</b> (" + r.role + ") → " +
          Math.round(r.winProb * 100) + "% win prob (" +
          (r.delta >= 0 ? "+" : "") + (r.delta * 100).toFixed(1) + " pts)";
        ol.appendChild(li);
      });
      return;
    }
    recs.forEach(function (r) {
      var li = document.createElement("li");
      li.innerHTML = "<b>" + r.name + "</b> (" + r.role + ") → " +
        Math.round(r.winProb * 100) + "% win prob (" +
        (r.delta >= 0 ? "+" : "") + (r.delta * 100).toFixed(1) + " pts)";
      ol.appendChild(li);
    });
  }

  function simulate() {
    var blue = team("blue"), red = team("red");
    var t0 = performance.now();
    var r = E.simulate(blue, red, 10000);
    var ms = Math.max(1, Math.round(performance.now() - t0));
    document.getElementById("sim-results").innerHTML =
      "<b>" + r.iterations.toLocaleString() + " sims in " + ms + "ms.</b> " +
      "Blue wins <b>" + (r.blueWinRate * 100).toFixed(1) + "%</b>, avg margin " +
      r.avgMargin.toFixed(1) + ", blowout rate " + (r.blowoutRate * 100).toFixed(0) +
      "%, comeback-from-early-deficit rate " + (r.comebackRate * 100).toFixed(1) + "%.";
    var hist = document.getElementById("histogram");
    hist.innerHTML = "";
    var max = Math.max.apply(null, r.histogram);
    r.histogram.forEach(function (v, i) {
      var bar = document.createElement("div");
      bar.className = "bar" + (i < 2 ? " neg" : "");
      bar.style.height = (v / max * 100) + "%";
      bar.title = (v * 100).toFixed(1) + "% of games";
      hist.appendChild(bar);
    });
  }

  function backtest() {
    var b = E.backtest(400);
    var rows = b.calibration.map(function (c, i) {
      return "<tr><td>" + (i * 20) + "–" + (i * 20 + 20) + "%</td><td>" + c.n +
        "</td><td>" + (c.predicted * 100).toFixed(0) + "%</td><td>" +
        (c.actual * 100).toFixed(0) + "%</td></tr>";
    }).join("");
    document.getElementById("backtest").innerHTML =
      '<div class="big-stats"><div><b>' + (b.accuracy * 100).toFixed(1) +
      '%</b><span>accuracy (' + b.matches + ' drafts)</span></div><div><b>' +
      b.brier.toFixed(3) + '</b><span>Brier score (lower = better)</span></div></div>' +
      "<table><tr><th>Predicted</th><th>n</th><th>Avg pred</th><th>Actual</th></tr>" + rows + "</table>";
  }

  function gameplan() {
    var blue = team("blue"), red = team("red");
    var p = E.winProbability(blue, red);
    var sim = E.simulate(blue, red, 10000);
    var md = "# DraftOracle C9 — Gameplan\n\n" +
      "**Blue:** " + blue.join(", ") + "\n\n**Red:** " + red.join(", ") + "\n\n" +
      "**Draft win probability:** Blue " + Math.round(p * 100) + "% / Red " + Math.round((1 - p) * 100) + "%\n\n" +
      "**Monte Carlo (10,000 sims):** Blue wins " + (sim.blueWinRate * 100).toFixed(1) +
      "%, blowout rate " + (sim.blowoutRate * 100).toFixed(0) + "%\n\n## Coach notes\n" +
      E.coach(blue, red).map(function (l) { return "- " + l; }).join("\n") +
      "\n\n_Demo data: sample ratings until GRID access is granted._\n";
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = "draftoracle-gameplan.md";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  buildPicks("blue");
  buildPicks("red");
  document.getElementById("pick-side").addEventListener("change", refresh);
  document.getElementById("simulate-btn").addEventListener("click", simulate);
  document.getElementById("gameplan-btn").addEventListener("click", gameplan);
  refresh();
  simulate();
  backtest();
})();
