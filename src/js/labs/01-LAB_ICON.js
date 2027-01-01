/* Korah Logs — Labs tab (personal build). Uses the app's shared helpers at call time. */
var LAB_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 3h6M10 3v5.5L5.2 17.2A2.6 2.6 0 0 0 7.5 21h9a2.6 2.6 0 0 0 2.3-3.8L14 8.5V3"/><circle cx="10" cy="15.5" r="1"/><circle cx="14" cy="17.5" r=".8"/></svg>';
var LAB_STATUS_TEXT = {
  hi: "Above lab range",
  lo: "Below lab range",
  tgt: "Off your target",
  ok: "In range",
  "": "",
};

function labTests() {
  return (appData.labTests || []).slice().sort(function (a, b) {
    return (a.order || 0) - (b.order || 0);
  });
}
function labDraws() {
  return (appData.labDraws || []).slice().sort(function (a, b) {
    return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || "") < (b.time || "") ? -1 : 1;
  });
}
function labUnit(t) {
  return String(t.unit || "")
    .split(" – ")[0]
    .trim();
}
function labNum(v) {
  var s = String(v == null ? "" : v)
    .replace(/−/g, "-")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1") // "1,024" is 1024, not 1 (b113)
    .trim();
  var m = s.match(/^([<>≤≥]?)\s*([-+]?\d*\.?\d+)/);
  if (!m) return null;
  return { n: parseFloat(m[2]), q: m[1] };
}
function labNumOk(x) {
  return x !== null && x !== undefined && x !== "" && isFinite(x);
}
function labStatus(t, v) {
  var p = labNum(v);
  if (!p) return "";
  var n = p.n,
    lo = t.lo,
    hi = t.hi,
    tlo = t.tlo,
    thi = t.thi;
  var hasLo = labNumOk(lo),
    hasHi = labNumOk(hi);
  if (p.q === "<" || p.q === "≤") {
    // "<0.1": the true value is at or below n
    if (hasLo && n <= +lo) return "lo";
    if (hasHi && n <= +hi) return labNumOk(tlo) && n <= +tlo ? "tgt" : "ok";
  }
  if (hasLo && n < +lo) return "lo";
  if (hasHi && n > +hi) return "hi";
  if (labNumOk(tlo) && n < +tlo) return "tgt";
  if (labNumOk(thi) && n > +thi) return "tgt";
  if (hasLo || hasHi || labNumOk(tlo) || labNumOk(thi)) return "ok";
  return "";
}
function labCls(st) {
  return st === "hi" || st === "lo" ? "lab-bad" : st === "tgt" ? "lab-tgt" : st === "ok" ? "lab-ok" : "";
}
function labSeries(id) {
  var out = [];
  labDraws().forEach(function (dr) {
    var v = dr.results && dr.results[id];
    if (v === undefined || v === null || String(v).trim() === "") return;
    out.push({ draw: dr, raw: String(v), p: labNum(v) });
  });
  return out;
}
function labTargetText(t) {
  var a = [];
  if (labNumOk(t.tlo)) a.push("at least " + t.tlo);
  if (labNumOk(t.thi)) a.push("under " + t.thi);
  return a.length ? a.join(" and ") + " " + labUnit(t) : "";
}
function labFmtDate(iso) {
  return fullDate(iso);
}
function labShortDate(iso) {
  var x = parseDate(iso);
  return MONTHS[x.getMonth()] + " " + x.getDate() + " '" + String(x.getFullYear()).slice(2);
}
function labTime(tm) {
  var u = splitTime(tm);
  return u ? u.t + (u.ap ? " " + u.ap : "") : "";
}
function labCond(dr) {
  var a = [];
  if (dr.time) a.push(labTime(dr.time));
  if (dr.fasted) a.push(dr.fasted === "yes" ? "fasted" : "not fasted");
  if (dr.workout) a.push(dr.workout === "yes" ? "worked out before" : "no workout before");
  if (dr.weight) a.push(dr.weight + " lb");
  return a.join(" · ");
}

/* Start / stop dates from the shot log: a gap of more than 21 days counts as a stop. */
function labEvents() {
  var by = {};
  (appData.logs || []).forEach(function (l) {
    if (!l || l.status !== "taken" || !l.compoundId) return;
    var dt = l.date || String(l.at || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
    (by[l.compoundId] = by[l.compoundId] || []).push(dt);
  });
  var ev = [],
    today = todayIso();
  Object.keys(by).forEach(function (cid) {
    var name = compoundName(cid) || "Compound";
    var ds = Array.from(new Set(by[cid])).sort();
    var start = ds[0],
      prev = ds[0];
    for (var i = 1; i <= ds.length; i++) {
      var cur = ds[i];
      if (cur === undefined || daysBetween(prev, cur) > 21) {
        ev.push({ date: start, kind: "start", name: name });
        if (cur !== undefined || daysBetween(prev, today) > 21) ev.push({ date: prev, kind: "stop", name: name });
        start = cur;
      }
      prev = cur;
    }
  });
  return ev.sort(function (a, b) {
    return a.date < b.date ? -1 : 1;
  });
}

/* ---------- charts ---------- */
function labSpark(t, ser) {
  var pts = ser.filter(function (x) {
    return x.p;
  });
  if (pts.length < 2)
    return '<div class="lab-spark lab-spark-none tiny muted">' + (pts.length ? "1 result" : "") + "</div>";
  var W = 120,
    H = 30,
    vals = pts.map(function (x) {
      return x.p.n;
    });
  var lo = Math.min.apply(null, vals),
    hi = Math.max.apply(null, vals);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  var y = function (v) {
    return H - 4 - ((v - lo) / (hi - lo)) * (H - 8);
  };
  var x = function (i) {
    return 4 + (i / (pts.length - 1)) * (W - 8);
  };
  var path = pts
    .map(function (p, i) {
      return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.p.n).toFixed(1);
    })
    .join(" ");
  var dots = pts
    .map(function (p, i) {
      return (
        '<circle cx="' +
        x(i).toFixed(1) +
        '" cy="' +
        y(p.p.n).toFixed(1) +
        '" r="2.4" class="lab-dot ' +
        labCls(labStatus(t, p.raw)) +
        '"/>'
      );
    })
    .join("");
  return (
    '<svg class="lab-spark" viewBox="0 0 ' +
    W +
    " " +
    H +
    '" width="' +
    W +
    '" height="' +
    H +
    '" aria-hidden="true"><path d="' +
    path +
    '" fill="none" stroke="var(--ink-3)" stroke-width="1.2"/>' +
    dots +
    "</svg>"
  );
}
function labChart(t, ser, events) {
  var pts = ser.filter(function (x) {
    return x.p;
  });
  if (!pts.length) return '<p class="tiny muted" style="margin:0">No numeric results to chart.</p>';
  var narrow = window.innerWidth < 600,
    W = narrow ? 380 : 720,
    H = narrow ? 250 : 240,
    L = narrow ? 40 : 46,
    R = 10,
    T = 26,
    B = 30;
  var t0 = parseDate(pts[0].draw.date).getTime(),
    t1 = parseDate(pts[pts.length - 1].draw.date).getTime();
  var pad = Math.max((t1 - t0) * 0.04, 20 * 864e5);
  t0 -= pad;
  t1 += pad;
  var vals = pts.map(function (x) {
    return x.p.n;
  });
  [t.lo, t.hi, t.tlo, t.thi].forEach(function (v) {
    if (labNumOk(v)) vals.push(+v);
  });
  var vmin = Math.min.apply(null, vals),
    vmax = Math.max.apply(null, vals);
  var span = vmax - vmin || Math.abs(vmax) || 1;
  vmin -= span * 0.12;
  vmax += span * 0.12;
  if (
    Math.min.apply(
      null,
      pts.map(function (x) {
        return x.p.n;
      }),
    ) >= 0 &&
    vmin < 0
  )
    vmin = 0;
  var X = function (ms) {
    return L + ((ms - t0) / (t1 - t0)) * (W - L - R);
  };
  var Y = function (v) {
    return T + ((vmax - v) / (vmax - vmin)) * (H - T - B);
  };
  var g = "";
  // lab range band
  var bandTop = labNumOk(t.hi) ? Y(+t.hi) : T,
    bandBot = labNumOk(t.lo) ? Y(+t.lo) : H - B;
  if (labNumOk(t.hi) || labNumOk(t.lo))
    g +=
      '<rect x="' +
      L +
      '" y="' +
      Math.max(T, bandTop).toFixed(1) +
      '" width="' +
      (W - L - R) +
      '" height="' +
      Math.max(0, Math.min(H - B, bandBot) - Math.max(T, bandTop)).toFixed(1) +
      '" fill="var(--done-soft)"/>';
  [
    ["lo", t.lo],
    ["hi", t.hi],
  ].forEach(function (a) {
    if (labNumOk(a[1]))
      g +=
        '<line x1="' +
        L +
        '" x2="' +
        (W - R) +
        '" y1="' +
        Y(+a[1]).toFixed(1) +
        '" y2="' +
        Y(+a[1]).toFixed(1) +
        '" stroke="var(--done)" stroke-width="1" opacity=".6"/>';
  });
  [t.tlo, t.thi].forEach(function (v) {
    if (labNumOk(v))
      g +=
        '<line x1="' +
        L +
        '" x2="' +
        (W - R) +
        '" y1="' +
        Y(+v).toFixed(1) +
        '" y2="' +
        Y(+v).toFixed(1) +
        '" stroke="var(--due)" stroke-width="1.2" stroke-dasharray="5 4"/>';
  });
  // y ticks
  for (var k = 0; k <= 4; k++) {
    var v = vmin + ((vmax - vmin) * k) / 4,
      yy = Y(v);
    g +=
      '<line x1="' +
      L +
      '" x2="' +
      (W - R) +
      '" y1="' +
      yy.toFixed(1) +
      '" y2="' +
      yy.toFixed(1) +
      '" stroke="var(--rule-soft)" stroke-width=".6"/>';
    g +=
      '<text x="' +
      (L - 6) +
      '" y="' +
      (yy + 3.5).toFixed(1) +
      '" text-anchor="end" font-size="10" style="font-family:var(--mono)" fill="var(--ink-3)">' +
      fmt(v, Math.abs(vmax - vmin) < 2 ? 2 : Math.abs(vmax - vmin) < 20 ? 1 : 0) +
      "</text>";
  }
  // x ticks: each year/half-year boundary
  var d0 = new Date(t0),
    d1 = new Date(t1),
    cur = new Date(d0.getFullYear(), d0.getMonth() + 1, 1);
  var months = (d1.getFullYear() - d0.getFullYear()) * 12 + d1.getMonth() - d0.getMonth();
  var step = months > 30 ? 6 : months > 12 ? 3 : months > 5 ? 2 : 1;
  while (cur.getMonth() % step) cur.setMonth(cur.getMonth() + 1);
  while (cur.getTime() < t1) {
    var xx = X(cur.getTime());
    g +=
      '<line x1="' +
      xx.toFixed(1) +
      '" x2="' +
      xx.toFixed(1) +
      '" y1="' +
      (H - B) +
      '" y2="' +
      (H - B + 4) +
      '" stroke="var(--ink-3)"/>';
    g +=
      '<text x="' +
      xx.toFixed(1) +
      '" y="' +
      (H - B + 16) +
      '" text-anchor="middle" font-size="10" style="font-family:var(--mono)" fill="var(--ink-3)">' +
      MONTHS[cur.getMonth()] +
      (cur.getMonth() === 0 || step >= 3 ? " '" + String(cur.getFullYear()).slice(2) : "") +
      "</text>";
    cur.setMonth(cur.getMonth() + step);
  }
  g +=
    '<line x1="' +
    L +
    '" x2="' +
    (W - R) +
    '" y1="' +
    (H - B) +
    '" y2="' +
    (H - B) +
    '" stroke="var(--rule)"/>';
  // dose markers
  var shown = (events || []).filter(function (e) {
    var ms = parseDate(e.date).getTime();
    return ms >= t0 && ms <= t1;
  });
  shown.forEach(function (e, i) {
    var xx = X(parseDate(e.date).getTime()).toFixed(1),
      yTop = 6 + (i % 2) * 11;
    g +=
      '<line x1="' +
      xx +
      '" x2="' +
      xx +
      '" y1="' +
      (yTop + 6) +
      '" y2="' +
      (H - B) +
      '" stroke="var(--signal)" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>';
    g +=
      '<text x="' +
      xx +
      '" y="' +
      (yTop + 4) +
      '" text-anchor="middle" font-size="9.5" font-weight="600" style="font-family:var(--mono)" fill="var(--signal)">' +
      (i + 1) +
      "</text>";
  });
  // line + points
  g +=
    '<path d="' +
    pts
      .map(function (p, i) {
        return (i ? "L" : "M") + X(parseDate(p.draw.date).getTime()).toFixed(1) + " " + Y(p.p.n).toFixed(1);
      })
      .join(" ") +
    '" fill="none" stroke="var(--ink-2)" stroke-width="1.6" stroke-linejoin="round"/>';
  pts.forEach(function (p) {
    var st = labStatus(t, p.raw);
    g +=
      '<circle cx="' +
      X(parseDate(p.draw.date).getTime()).toFixed(1) +
      '" cy="' +
      Y(p.p.n).toFixed(1) +
      '" r="4.6" class="lab-dot ' +
      labCls(st) +
      '" stroke="var(--surface)" stroke-width="1.5"><title>' +
      esc(
        labFmtDate(p.draw.date) +
          ": " +
          p.raw +
          " " +
          labUnit(t) +
          (labAltVal(t, p.raw) ? " (" + labAltVal(t, p.raw) + ")" : ""),
      ) +
      "</title></circle>";
  });
  var leg = shown.length
    ? '<ol class="lab-evlist">' +
      shown
        .map(function (e) {
          return (
            "<li><b>" +
            (e.kind === "start" ? "Started" : "Stopped") +
            "</b> " +
            esc(e.name) +
            ' <span class="muted">' +
            esc(labFmtDate(e.date)) +
            "</span></li>"
          );
        })
        .join("") +
      "</ol>"
    : "";
  return (
    '<svg viewBox="0 0 ' +
    W +
    " " +
    H +
    '" width="100%" role="img" aria-label="' +
    esc(t.name) +
    ' over time">' +
    g +
    "</svg>" +
    leg
  );
}

/* ---------- views ---------- */
function labView() {
  ui.labView = ui.labView || "tests";
  if (ui.labHelp) return labHelpView();
  if (
    ui.labTest &&
    (appData.labTests || []).some(function (t) {
      return t.id === ui.labTest;
    })
  )
    return labDetail(ui.labTest);
  ui.labTest = null;
  var el = htmlEl('<div class="stack lab-root"></div>');
  var tests = labTests(),
    draws = labDraws();
  el.appendChild(
    htmlEl(
      '<div class="head"><div><h1>Labs</h1><p>Every blood draw in one place, checked against the lab range and your own targets. Start and stop dates from your shot log show on each chart.</p></div>' +
        '<div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn" id="lab-paste">Paste from AI</button><button class="btn ghost" id="lab-imp">Import AI file (.json)</button><button class="btn ghost" id="lab-newdraw">Add a draw</button></div></div>',
    ),
  );
  el.appendChild(
    htmlEl(
      '<p class="tiny" style="margin:-8px 0 0"><a href="#" data-labhelp="1">How to fill this in with an AI app</a></p>',
    ),
  );
  var file = htmlEl('<input type="file" accept=".json,application/json" hidden id="lab-file">');
  el.appendChild(file);
  file.addEventListener("change", labImport);
  el.querySelector("#lab-imp").addEventListener("click", function () {
    labImportInfo(file);
  });
  el.querySelector("#lab-newdraw").addEventListener("click", function () {
    labDrawForm();
  });
  el.querySelector("#lab-paste").addEventListener("click", labPasteForm);
  if (!tests.length) {
    var em = htmlEl(
      '<div class="panel"><div class="empty"><b>No lab results yet</b>The quick way in: an AI chat app reads your lab reports and you paste its answer here.<br><br>' +
        '<button class="btn" data-labhelp="1">Show me how</button><br><br><span class="tiny">Or type them in: press <a href="#" id="lab-emtest">Add a test</a> for each test, then Add a draw.</span></div></div>',
    );
    em.querySelector("#lab-emtest").addEventListener("click", function (e) {
      e.preventDefault();
      labTestForm();
    });
    el.appendChild(em);
    return el;
  }
  // summary of latest values
  var cnt = { bad: 0, tgt: 0, ok: 0 },
    flagged = [];
  tests.forEach(function (t) {
    var s = labSeries(t.id);
    if (!s.length) return;
    var nn = s.filter(function (x) {
        return x.p;
      }),
      last = nn.length ? nn[nn.length - 1] : s[s.length - 1],
      st = labStatus(t, last.raw);
    if (st === "hi" || st === "lo") {
      cnt.bad++;
      flagged.push([t, last, st]);
    } else if (st === "tgt") {
      cnt.tgt++;
      flagged.push([t, last, st]);
    } else if (st === "ok") cnt.ok++;
  });
  var hasTgt = tests.some(function (t) {
    return labNumOk(t.tlo) || labNumOk(t.thi);
  });
  var lastDraw = draws[draws.length - 1];
  el.appendChild(
    htmlEl(
      '<div class="lab-sum">' +
        '<div class="panel lab-tile"><div class="tiny muted">Latest draw</div><div class="lab-big">' +
        (lastDraw ? esc(labFmtDate(lastDraw.date)) : "—") +
        '</div><div class="tiny muted">' +
        draws.length +
        " draws · " +
        tests.length +
        " tests</div></div>" +
        '<div class="panel lab-tile"><div class="tiny muted">Most recent result of each test</div><div class="lab-counts"><span class="lab-bad"><b>' +
        cnt.bad +
        "</b> out of lab range</span>" +
        (hasTgt ? '<span class="lab-tgt"><b>' + cnt.tgt + "</b> off your target</span>" : "") +
        '<span class="lab-ok"><b>' +
        cnt.ok +
        "</b> in range</span></div></div></div>",
    ),
  );
  // controls
  var v = ui.labView;
  var ctl = htmlEl(
    '<div class="lab-ctl"><div class="seg" id="lab-seg"><button data-lv="tests" aria-pressed="' +
      (v === "tests") +
      '">By test</button><button data-lv="table" aria-pressed="' +
      (v === "table") +
      '">Table</button><button data-lv="draws" aria-pressed="' +
      (v === "draws") +
      '">Draws</button></div>' +
      (v !== "draws"
        ? '<label class="check" style="margin:0"><input type="checkbox" id="lab-flag" ' +
          (ui.labFlag ? "checked" : "") +
          '><span>Flagged only</span></label><input id="lab-q" class="lab-q" type="search" placeholder="Find a test" value="' +
          esc(ui.labQ || "") +
          '">'
        : "") +
      (tests.some(function (t) {
        return labConv(t);
      })
        ? '<label class="check" style="margin:0" title="Adds the Canadian or US unit next to what the lab printed"><input type="checkbox" id="lab-both" ' +
          (labBothOn() ? "checked" : "") +
          "><span>Canadian + US units</span></label>"
        : "") +
      '<span class="lab-legend tiny"><span class="lab-bad">● Out of lab range</span>' +
      (hasTgt ? '<span class="lab-tgt">● Off your target</span>' : "") +
      '<span class="lab-ok">● In range</span></span></div>',
  );
  ctl.querySelectorAll("[data-lv]").forEach(function (b) {
    b.addEventListener("click", function () {
      ui.labView = b.dataset.lv;
      redrawPage();
    });
  });
  var bo = ctl.querySelector("#lab-both");
  if (bo)
    bo.addEventListener("change", function () {
      appData.settings.labBoth = bo.checked;
      saveData();
      bo.blur();
      redrawPage(1);
    });
  var fl = ctl.querySelector("#lab-flag");
  if (fl)
    fl.addEventListener("change", function () {
      ui.labFlag = fl.checked;
      redrawPage();
    });
  el.appendChild(ctl);
  var body =
    v === "table" ? labTable(tests, draws) : v === "draws" ? labDrawList(draws, tests) : labByTest(tests);
  el.appendChild(body);
  var q = ctl.querySelector("#lab-q");
  if (q) {
    var apply = function () {
      ui.labQ = q.value;
      var s = q.value.trim().toLowerCase();
      body.querySelectorAll("[data-lname]").forEach(function (n) {
        n.hidden = !!s && n.dataset.lname.indexOf(s) < 0;
      });
      body.querySelectorAll("[data-lgroup]").forEach(function (g) {
        g.hidden = !g.querySelector("[data-lname]:not([hidden])");
      });
    };
    q.addEventListener("input", apply);
    if (q.value) apply();
  }
  el.appendChild(
    htmlEl(
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ghost sm" id="lab-newtest">Add a test</button><button class="btn ghost sm" id="lab-csv">Download as spreadsheet (CSV)</button>' +
        (labUndoGet()
          ? '<button class="btn ghost sm" id="lab-undo" title="Puts your labs back as they were before the last import">Undo last import (' +
            esc(labUndoWhen(labUndoGet())) +
            ")</button>"
          : "") +
        '<button class="btn danger sm" id="lab-delall">Delete all lab data</button></div>',
    ),
  );
  if (el.querySelector("#lab-undo")) el.querySelector("#lab-undo").addEventListener("click", labUndoForm);
  el.querySelector("#lab-delall").addEventListener("click", labDeleteAllForm);
  el.querySelector("#lab-newtest").addEventListener("click", function () {
    labTestForm();
  });
  el.querySelector("#lab-csv").addEventListener("click", labCsv);
  el.appendChild(
    htmlEl(
      '<p class="tiny muted" style="margin:0">A log, not medical advice. Ranges are the ones on your lab reports; your ordering clinicians interpret them.</p>',
    ),
  );
  return el;
}
function labGroups(tests) {
  var gs = [],
    idx = {};
  tests.forEach(function (t) {
    var g = t.group || "Other";
    if (!(g in idx)) {
      idx[g] = gs.length;
      gs.push([g, []]);
    }
    gs[idx[g]][1].push(t);
  });
  return gs;
}