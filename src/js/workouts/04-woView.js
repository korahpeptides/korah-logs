/* ---------- the tab ---------- */
function woView() {
  if (ui.woEdit || (ui.woOpen === "live" && woLive())) return woEditor();
  if (ui.woOpen) {
    var w = (appData.workouts || []).find(function (x) {
      return x.id === ui.woOpen;
    });
    if (w) return woDetail(w);
    ui.woOpen = null;
  }
  var v = ui.woView || ((appData.workouts || []).length ? "progress" : "routines"),
    L = woLive(),
    el = htmlEl('<div class="stack"></div>');
  el.appendChild(
    htmlEl(
      '<div class="head"><div><h1>Workouts</h1><p>' + woStreakLine() + "</p></div></div>",
    ),
  );
  if (L)
    el.appendChild(
      htmlEl(
        '<div class="panel wo-live"><div><b>' + esc(L.title) + '</b><div class="tiny muted">In progress · <span class="mono" data-woclock>' + woClock((Date.now() - L.t0) / 1000) + '</span></div></div><button class="btn" data-w="resume">Continue</button></div>',
      ),
    );
  el.appendChild(
    htmlEl(
      '<div class="seg tabs">' +
        [["progress", "Progress"], ["routines", "Routines"], ["calendar", "Calendar"], ["exercises", "Exercises"]]
          .map(function (x) { return '<button data-wv="' + x[0] + '" aria-pressed="' + (v === x[0] || (v === "history" && x[0] === "progress")) + '">' + x[1] + "</button>"; })
          .join("") + "</div>",
    ),
  );
  if (!L && (v === "routines")) el.appendChild(htmlEl('<button class="btn wo-go" data-w="start">Start workout</button>'));
  el.appendChild(v === "history" ? woHistory() : v === "progress" ? woProgressPage() : v === "calendar" ? woCalendarPage() : v === "exercises" ? woExercisesPage() : woRoutinesPage());
  var file = htmlEl('<input type="file" id="wo-file" accept=".csv,text/csv" multiple hidden>');
  file.addEventListener("change", woImportPick);
  el.appendChild(file);
  el.appendChild(
    htmlEl('<div class="row"><button class="btn ghost sm" data-w="import">Import from Hevy</button>' + ((appData.workouts || []).length ? '<button class="btn ghost sm" data-w="csv">Download as spreadsheet (CSV)</button>' : "") + "</div>"),
  );
  el.addEventListener("click", woClick);
  return el;
}
function woClick(e) {
  var b = e.target.closest("[data-w],[data-wv],[data-wo],[data-rstart],[data-redit]");
  if (!b) return;
  var n = b.dataset,
    rt = function (id) {
      return appData.woRoutines.find(function (x) {
        return x.id === id;
      });
    };
  if (n.wv) {
    ui.woView = n.wv;
    redrawPage(1);
  } else if (n.wo) {
    ui.woOpen = n.wo;
    redrawPage();
  } else if (n.rstart) {
    var r0 = rt(n.rstart);
    woStart(r0.name, woAsHints(r0.ex), r0.id);
  } else if (n.redit) woEditRoutine(rt(n.redit));
  else if (n.w === "start") woStartForm();
  else if (n.w === "resume") {
    ui.woOpen = "live";
    redrawPage();
  } else if (n.w === "newrout") woEditRoutine(null);
  else if (n.w === "newex") woOwnForm(null);
  else if (n.w === "import") qs("#wo-file").click();
  else if (n.w === "more") {
    ui.woMore = (ui.woMore || 30) + 30;
    redrawPage(1);
  } else if (n.w === "csv") woCsv();
}
// a routine's numbers become the grey suggestions, so a new session starts with empty boxes
function woAsHints(list) {
  return woCopyEx(list).map(function (x) {
    x.sets = x.sets.map(function (s) {
      var o = {};
      ["w", "r", "d", "s"].forEach(function (k) {
        if (s[k] != null) o["h" + k] = s[k];
      });
      if (s.t) o.t = s.t;
      return o;
    });
    return x;
  });
}
function woRoutinesPage() {
  var list = woRoutines(),
    el = htmlEl('<div class="stack" style="gap:12px"></div>');
  if (!list.length)
    el.appendChild(
      htmlEl('<div class="panel"><div class="empty"><b>No routines yet</b>Bring in your Hevy file with the button below and routines are made from your latest sessions. Or build one yourself.</div></div>'),
    );
  list.forEach(function (x) {
    var last = woList().find(function (w) { return w.title === x.name; });
    el.appendChild(
      htmlEl(
        '<div class="panel wo-rcard"><div class="spread"><b class="wo-rname">' + esc(x.name) + '</b><button class="btn ghost sm" data-redit="' + esc(x.id) + '">Edit</button></div><p class="tiny muted wo-rlist">' +
          esc(x.ex.map(function (y) { return y.sets.length + " × " + y.n; }).join(", ")) + '</p><div class="spread"><span class="tiny muted">' + (last ? "Last done " + esc(fullDate(last.start.slice(0, 10))) : "Not done yet") +
          '</span><button class="btn" data-rstart="' + esc(x.id) + '">Start</button></div></div>',
      ),
    );
  });
  el.appendChild(htmlEl('<div class="row"><button class="btn ghost" data-w="newrout">New routine</button></div>'));
  return el;
}
function woHistory() {
  var all = woList(),
    n = ui.woMore || 30,
    el = htmlEl('<div class="stack" style="gap:12px"></div>'),
    month = "",
    box;
  if (!all.length) {
    el.appendChild(htmlEl('<div class="panel"><div class="empty"><b>No workouts yet</b>Start a routine, or import your Hevy file below.</div></div>'));
    return el;
  }
  el.appendChild(htmlEl('<div class="spread"><b class="wo-rname">All workouts</b><button class="linkbtn" data-wv="progress">Back to progress</button></div>'));
  all.slice(0, n).forEach(function (w) {
    var m = w.start.slice(0, 7);
    if (m !== month) {
      month = m;
      var inMonth = all.filter(function (x) { return x.start.slice(0, 7) === m; });
      box = htmlEl('<div class="panel"><h2>' + esc(parseDate(m + "-01").toLocaleDateString(undefined, { month: "long", year: "numeric" })) + "<span>" + inMonth.length + " workout" + (inMonth.length === 1 ? "" : "s") + "</span></h2></div>");
      el.appendChild(box);
    }
    box.appendChild(
      htmlEl(
        '<button class="listrow" data-wo="' + esc(w.id) + '"><span class="wo-day mono">' + +w.start.slice(8, 10) + "<small>" + parseDate(w.start.slice(0, 10)).toLocaleDateString(undefined, { weekday: "short" }) + '</small></span><span><span class="lname">' + esc(w.title) + '</span><span class="lmeta">' +
          woDur(woMins(w)) + " · " + woSetCount(w) + " sets" + (woVolume(w) ? " · " + fmt(woVolume(w), 0) + " lbs" : "") + "</span></span></button>",
      ),
    );
  });
  if (all.length > n) el.appendChild(htmlEl('<button class="btn ghost" data-w="more">Show older workouts</button>'));
  return el;
}
function woExercisesPage() {
  var el = htmlEl('<div class="stack" style="gap:12px">' + woFilterBar("wl") + '<div class="panel" id="wl-list"></div><div class="row"><button class="btn ghost" data-w="newex">New exercise</button></div></div>');
  woWireList(el, "wl", woExerciseForm);
  return el;
}
function woDetail(w) {
  var el = htmlEl('<div class="stack"></div>');
  el.appendChild(
    htmlEl(
      '<div class="head"><div><button class="btn ghost sm" data-d="back" style="margin-bottom:10px">‹ Workouts</button><h1>' + esc(w.title) + "</h1><p>" + esc(longDate(w.start.slice(0, 10))) + ", " + esc(clockTime(new Date(w.start))) + "</p></div></div>",
    ),
  );
  el.appendChild(
    htmlEl('<div class="panel lab-tile"><div class="lab-counts" style="margin:0"><span><b>' + woDur(woMins(w)) + "</b></span><span><b>" + woSetCount(w) + "</b> sets</span><span><b>" + fmt(woVolume(w), 0) + "</b> lbs</span></div>" + (w.notes ? '<p style="margin:10px 0 0">' + esc(w.notes) + "</p>" : "") + "</div>"),
  );
  w.ex.forEach(function (x) {
    var i = 0;
    el.appendChild(
      htmlEl(
        '<div class="panel wo-ex"><div class="wo-exh"><button class="wo-exn" data-dx="' + esc(x.n) + '">' + esc(x.n) + "</button></div>" + (x.note ? '<p class="tiny muted" style="margin:0 0 6px">' + esc(x.note) + "</p>" : "") +
          x.sets.map(function (s) { i++; return '<div class="wo-dset"><span class="wo-n" data-t="' + (s.t || "") + '">' + (s.t || i) + '</span><span class="mono">' + esc(woSetText(s)) + "</span></div>"; }).join("") + "</div>",
      ),
    );
  });
  el.appendChild(htmlEl('<div class="row"><button class="btn" data-d="again">Do this again</button><button class="btn ghost" data-d="edit">Edit</button><button class="btn ghost" data-d="rout">Save as routine</button><button class="btn danger" data-d="del">Delete</button></div>'));
  el.addEventListener("click", function (e) {
    var b = e.target.closest("[data-d],[data-dx]");
    if (!b) return;
    if (b.dataset.dx) return woExerciseForm(b.dataset.dx);
    var a = b.dataset.d;
    if (a === "back") {
      ui.woOpen = null;
      ui.woView = ui.woView || "history";
      redrawPage();
    } else if (a === "again") woStart(w.title, woAsHints(w.ex));
    else if (a === "edit") woEditWorkout(w);
    else if (a === "rout") woEditRoutine(null, w.ex, w.title);
    else if (confirm("Delete this workout from " + fullDate(w.start.slice(0, 10)) + "?")) {
      appData.workouts = appData.workouts.filter(function (x) { return x.id !== w.id; });
      saveData();
      ui.woOpen = null;
      redrawPage();
      toast("Workout deleted.");
    }
  });
  return el;
}
function woCsv() {
  var rows = [["workout", "start", "end", "exercise", "note", "set", "type", "weight_lbs", "reps", "distance", "seconds", "heart_rate_bpm"]];
  woList().forEach(function (w) {
    w.ex.forEach(function (x) {
      x.sets.forEach(function (s, i) {
        rows.push([w.title, w.start, w.end, x.n, x.note || "", i + 1, { W: "warm-up", D: "drop", F: "failure" }[s.t] || "normal", s.w, s.r, s.d, s.s, s.h]);
      });
    });
  });
  var csv = "\ufeff" + rows.map(function (r0) { return r0.map(function (c) { return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
  download("workouts-" + todayIso() + ".csv", new Blob([csv], { type: "text/csv" }));
  toast("Spreadsheet downloaded.");
}
