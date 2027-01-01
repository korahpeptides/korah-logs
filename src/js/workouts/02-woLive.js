/* ---------- the workout being done now (this device only) ---------- */
var WO_LIVE_KEY = "workouts:live",
  WO_IDLE = 30 * 6e4,
  woLiveMem = null,
  woLiveRead = false,
  woAudio = null,
  woLock = null;
function woLive() {
  if (!woLiveRead) {
    woLiveRead = true;
    try {
      woLiveMem = JSON.parse(localStorage.getItem(WO_LIVE_KEY) || "null");
    } catch (e) {}
  }
  return woLiveMem;
}
function woLiveSave(x) {
  woLiveRead = true;
  woLiveMem = x;
  try {
    x ? localStorage.setItem(WO_LIVE_KEY, JSON.stringify(x)) : localStorage.removeItem(WO_LIVE_KEY);
  } catch (e) {}
}
// The editor works on one of three things: the live workout, a past workout being corrected, or a routine.
function woDoc() {
  return ui.woEdit || (ui.woOpen === "live" ? woLive() : null);
}
function woDocSave() {
  if (!ui.woEdit) woLiveSave(woLive());
}
function woStart(title, ex, routineId) {
  if (woLive()) {
    toast("Finish or discard the workout in progress first.");
    ui.woOpen = "live";
    return redrawPage();
  }
  woLiveSave({ mode: "live", title: title || "Workout", start: localDateTime(new Date()), t0: Date.now(), notes: "", routineId: routineId || "", ex: woCopyEx(ex) });
  ui.woEdit = null;
  ui.woOpen = "live";
  ui.woX = ui.woS = null;
  redrawPage();
}

// b111: a routine opened long before training (the night before, say) must not count those hours or land on that day.
// The clock starts over at the first finished set if the workout had been open for over 30 minutes.
// L.last = when the latest set was finished, so a workout left open afterwards doesn't keep counting either.
function woClockFix(L) {
  if (L.mode !== "live") return;
  var now = Date.now(),
    any = L.ex.some(function (x) { return x.sets.some(function (s) { return s.done; }); });
  if (!any && now - L.t0 > WO_IDLE) {
    L.t0 = now;
    L.start = localDateTime(new Date(now));
  }
  L.last = now;
}

/* ---------- rest timer: kept as an end time, so it is right even after the phone was locked ---------- */
function woRestStart(secs) {
  var L = woLive();
  if (!L || !secs) return;
  L.restEnd = Date.now() + secs * 1000;
  L.restLen = secs;
  woLiveSave(L);
  woAlertSet();
  try {
    woAudio = woAudio || new (window.AudioContext || window.webkitAudioContext)();
    woAudio.resume();
  } catch (e) {}
  try {
    navigator.wakeLock &&
      navigator.wakeLock.request("screen").then(
        function (k) {
          woLock && woLock.release();
          woLock = k;
        },
        function () {},
      );
  } catch (e) {}
  woTick();
}
function woRestStop() {
  var L = woLive();
  woAlertCancel();
  if (L && L.restEnd) {
    delete L.restEnd;
    woLiveSave(L);
  }
  if (woLock) {
    woLock.release().catch(function () {});
    woLock = null;
  }
  woTick();
}
function woBeep() {
  try {
    [0, 0.25, 0.5].forEach(function (t) {
      var o = woAudio.createOscillator(),
        g = woAudio.createGain();
      o.frequency.value = 880;
      g.gain.value = 0.25;
      o.connect(g);
      g.connect(woAudio.destination);
      o.start(woAudio.currentTime + t);
      o.stop(woAudio.currentTime + t + 0.15);
    });
  } catch (e) {}
  try {
    navigator.vibrate && navigator.vibrate([200, 100, 200]);
  } catch (e) {}
}
// once a second: the workout clock and the rest bar
function woTick() {
  var C = woClockOn();
  if (C) {
    var inp = qs("#wf-" + C.xi + "-" + C.si + "-s");
    if (inp) inp.value = woClock(woClockNow(C));
  }
  var L = woLive(),
    bar = document.querySelector("#wo-rest"),
    left = L && L.restEnd ? Math.ceil((L.restEnd - Date.now()) / 1000) : 0;
  document.querySelectorAll("[data-woclock]").forEach(function (x) {
    x.textContent = L ? woClock((Date.now() - L.t0) / 1000) : "";
  });
  if (left > 0) {
    woAlertTick(left);
    if (!bar) {
      bar = htmlEl(
        '<div class="wo-rest" id="wo-rest" role="timer"><i></i><button class="wo-rest-t" data-r="open"><b></b> rest</button><button data-r="-15">−15</button><button data-r="15">+15</button><button data-r="skip">Skip</button></div>',
      );
      bar.addEventListener("click", function (e) {
        var b = e.target.closest("[data-r]"),
          L = woLive();
        if (!b || !L) return;
        if (b.dataset.r === "skip") return woRestStop();
        if (b.dataset.r === "open") {
          ui.tab = "workouts";
          ui.woOpen = "live";
          return redrawPage();
        }
        L.restEnd = (L.restEnd || Date.now()) + 1000 * b.dataset.r;
        L.restLen = Math.max(L.restLen, (L.restEnd - Date.now()) / 1000);
        woLiveSave(L);
        L.restEnd <= Date.now() ? woRestStop() : (woAlertSet(), woTick());
      });
      document.body.appendChild(bar);
    }
    bar.querySelector("b").textContent = woClock(left);
    bar.querySelector("i").style.width = Math.min(100, (100 * left) / (L.restLen || left)) + "%";
  } else {
    bar && bar.remove();
    if (L && L.restEnd) {
      // only sound it when it has just run out, not hours later
      if (Date.now() - L.restEnd < 5000) {
        woBeep();
        toast("Rest is over.");
      }
      woRestStop();
    }
  }
}
setInterval(function () {
  (woLive() || document.querySelector("#wo-rest")) && woTick();
}, 1000);

/* ---------- editor: live workout, past workout or routine ---------- */
function woPrevFor(doc) {
  var cache = {};
  return function (name) {
    if (!(name in cache)) {
      var s = woSessions(name, doc.mode === "edit" ? doc.id : "");
      if (doc.mode === "edit")
        s = s.filter(function (x) {
          return x.w.start < doc.start;
        });
      cache[name] = s.length ? s[0].sets : [];
    }
    return cache[name];
  };
}
// b113: last time the weight stayed the same and then went up (110, 110, 120): start at the heavier one this time.
// A weight that climbs from the first set to the second (280, 300, 340) is a plan of its own and stays as it was.
// at = the set it was reached on; the sets before it are the ones that change. null when it doesn't apply.
function woJump(name, prev) {
  var w = prev.filter(function (s) { return !s.t && s.w != null; }).map(function (s) { return s.w; });
  if (w.length < 3 || w[0] !== w[1] || /assist/i.test(name)) return null;
  var top = w.reduce(function (a, x) { return Math.max(a, x); }, 0);
  return top > w[0]
    ? { w: top, at: prev.findIndex(function (s) { return !s.t && s.w === top; }) }
    : null;
}
// what an empty box stands for: last session's number for that set, else the routine's, else the set above
function woHint(ex, i, k, prev) {
  var s = ex.sets[i],
    p = prev[i],
    up = k === "w" && !s.t && !(p && p.t) ? woJump(ex.n, prev) : null;
  if (up && i < up.at) return up.w;
  if (p && p[k] != null) return p[k];
  if (s["h" + k] != null) return s["h" + k];
  return i ? (ex.sets[i - 1][k] != null ? ex.sets[i - 1][k] : woHint(ex, i - 1, k, prev)) : null;
}
function woEditor() {
  var doc = woDoc(),
    live = doc.mode === "live",
    rout = doc.mode === "routine",
    prevOf = woPrevFor(doc),
    el = htmlEl('<div class="stack wo-edit"></div>');
  var top = htmlEl(
    '<div class="wo-top"><button class="btn ghost sm" data-a="back">' + (live ? "Hide" : "Cancel") + "</button>" +
      (live ? '<span class="wo-title"><b>' + esc(doc.title) + '</b><span class="wo-clock" data-woclock>' + woClock((Date.now() - doc.t0) / 1000) + "</span></span>" : '<b class="wo-clock">' + (rout ? (doc.id ? "Edit routine" : "New routine") : "Edit workout") + "</b>") +
      '<button class="btn sm" data-a="finish">' + (live ? "Finish" : "Save") + "</button></div>",
  );
  el.appendChild(top);
  if (!live) el.appendChild(
    htmlEl(
      '<div class="field" style="margin:0"><label for="wo-title">' + (rout ? "Routine name" : "Workout name") + '</label><input id="wo-title" value="' + esc(doc.title) + '"></div>',
    ),
  );
  if (doc.mode === "edit")
    el.appendChild(
      htmlEl(
        '<div class="fgrid"><div class="field"><label for="wo-start">Started</label><input type="datetime-local" id="wo-start" value="' + esc(doc.start) +
          '"></div><div class="field"><label for="wo-min">Minutes</label><input id="wo-min" inputmode="numeric" value="' + esc(doc.min) + '"></div></div>',
      ),
    );
  if (!doc.ex.length) el.appendChild(htmlEl('<div class="panel"><div class="empty"><b>No exercises yet</b>Add the first one below.</div></div>'));
  if (live) woFocusCards(doc, prevOf).forEach(function (x) { el.appendChild(x); });
  else doc.ex.forEach(function (ex, xi) {
    var info = woExercise(ex.n),
      f = woFields(info.type),
      prev = prevOf(ex.n),
      // b113: heart rate can be added or corrected on a past workout
      showH = doc.mode === "edit" && (ex.sets.some(function (s) { return s.h != null; }) || (ui.woHr || []).indexOf(xi) >= 0);
    el.appendChild(
      htmlEl(
        '<div class="panel wo-ex" data-x="' + xi + '"><div class="wo-exh"><button class="wo-exn" data-a="open">' + esc(ex.n) + '</button><button class="btn ghost sm" data-a="menu" aria-label="Options for ' + esc(ex.n) + '">⋯</button></div>' +
          '<div class="wo-exopts"><button class="btn ghost sm" data-a="rest">Rest ' + (ex.rest ? woClock(ex.rest) : "off") + "</button>" + (!rout && f[0] === "w" && ex.sets.length && woUsesPlates(ex.n) ? '<button class="btn ghost sm" data-a="plates">Plates</button>' : "") +
          (doc.mode === "edit" && !showH ? '<button class="btn ghost sm" data-a="hr">Heart rate</button>' : "") + "</div>" +
          '<input class="wo-note" data-k="note" placeholder="Note" aria-label="Note for ' + esc(ex.n) + '" value="' + esc(ex.note) + '">' +
          '<div class="wo-sets' + (rout ? " wo-rout" : "") + (f.length < 2 ? " wo-one" : f.length > 2 ? " wo-three" : "") + '"><div class="wo-row wo-hrow"><span>Set</span><span>Last time</span>' +
          f.map(function (k) { return "<span>" + (f.length > 2 && k === "d" ? "Dist." : woFieldName(k)) + "</span>"; }).join("") + "<span></span></div>" +
          ex.sets
            .map(function (s, i) {
              return (
                '<div class="wo-row" data-s="' + i + '" data-done="' + (s.done ? 1 : 0) + '"><button class="wo-n" data-a="type" data-t="' + (s.t || "") + '" title="Tap to mark as warm-up, drop set or failure">' + (s.t || i + 1) + "</button>" +
                '<span class="wo-prev">' + (prev[i] ? esc(f.length > 2 ? f.map(function (k) { return woShow(k, prev[i][k]); }).filter(Boolean).join(" · ") || "–" : f.map(function (k) { return woShow(k, prev[i][k]) || "–"; }).join(" × ")) : "–") + "</span>" +
                f
                  .map(function (k) {
                    var h = woHint(ex, i, k, prev);
                    return '<input data-k="' + k + '" inputmode="' + (k === "s" ? "text" : "decimal") + '" autocomplete="off" aria-label="' + woFieldName(k) + ", set " + (i + 1) + '" value="' + esc(woShow(k, s[k])) + '" placeholder="' + esc(woShow(k, h) || (k === "s" ? "0:00" : "")) + '">';
                  })
                  .join("") +
                (live
                  ? '<button class="wo-tick" data-a="tick" aria-pressed="' + !!s.done + '" aria-label="Set ' + (i + 1) + ' done">✓</button>'
                  : '<button class="wo-del" data-a="delset" aria-label="Remove set ' + (i + 1) + '">×</button>') +
                (showH ? '<label class="wo-hrline">Heart rate <input data-k="h" inputmode="decimal" autocomplete="off" aria-label="Heart rate, set ' + (i + 1) + '" value="' + esc(woShow("h", s.h)) + '"> bpm</label>' : "") +
                "</div>"
              );
            })
            .join("") +
          '</div><div class="wo-addrow"><button class="btn ghost sm" data-a="addset">+ Add set</button>' +
          (live && ex.sets.length ? '<button class="btn ghost sm" data-a="dellast">Remove last set</button>' : "") + "</div></div>",
      ),
    );
  });
  el.appendChild(htmlEl('<button class="btn ghost" data-a="addex">Add exercise</button>'));
  if (live && woLockCan()) el.appendChild(woLockButton());
  if (live) el.appendChild(htmlEl('<button class="btn danger" data-a="discard">Discard workout</button>'));
  if (rout && doc.id) el.appendChild(htmlEl('<button class="btn danger" data-a="delrout">Delete routine</button>'));
  el.addEventListener("input", woEditorInput);
  el.addEventListener("focusin", woPlateFocus);
  el.addEventListener("click", woEditorClick);
  return el;
}
function woEditorInput(e) {
  var doc = woDoc(),
    t = e.target;
  if (!doc) return;
  if (t.id === "wo-title") doc.title = t.value;
  else if (t.id === "wo-start") doc.start = t.value || doc.start;
  else if (t.id === "wo-min") doc.min = t.value;
  else {
    var box = t.closest("[data-x]"),
      row = t.closest("[data-s]"),
      k = t.dataset.k;
    if (!box || !k) return;
    var ex = doc.ex[box.dataset.x];
    if (k === "note") ex.note = t.value;
    else if (row) {
      var v = k === "s" ? woSecs(t.value) : woNum(t.value),
        s = ex.sets[row.dataset.s];
      // typing a time takes over from a running stopwatch
      if (doc.mode === "live" && k === "s" && woClockOn(+box.dataset.x, +row.dataset.s)) {
        delete doc.clock;
        box.querySelector("[data-a=clock]").textContent = "Start timer";
      }
      if (v == null || (k === "h" && !v)) delete s[k];
      else s[k] = v;
      if (doc.mode === "live") woFocusRow(doc, +box.dataset.x, +row.dataset.s);
    }
  }
  woDocSave();
}
// fills a set's empty boxes with the grey numbers shown in them
function woFillSet(doc, xi, si) {
  var ex = doc.ex[xi],
    s = ex.sets[si],
    prev = woPrevFor(doc)(ex.n);
  woFields(woExercise(ex.n).type).forEach(function (k) {
    if (s[k] == null) {
      var h = woHint(ex, si, k, prev);
      if (h != null) s[k] = h;
    }
  });
  return woFields(woExercise(ex.n).type).some(function (k) {
    return s[k] != null && (k !== "w" || s.r != null || woExercise(ex.n).type !== "wr");
  });
}
function woEditorClick(e) {
  var b = e.target.closest("[data-a]"),
    doc = woDoc();
  if (!b || !doc) return;
  var a = b.dataset.a,
    box = b.closest("[data-x]"),
    row = b.closest("[data-s]"),
    xi = box ? +box.dataset.x : -1,
    ex = doc.ex[xi],
    si = row ? +row.dataset.s : -1;
  // Hide leaves the stopwatch running; anything else that redraws or moves sets stops it first and keeps its time
  if (doc.mode === "live" && ["clock", "step", "back"].indexOf(a) < 0) woClockStop();
  if (a === "clock") {
    woClockOn(xi, si) ? woClockStop() : woClockStart(xi, si);
    ui.woX = xi;
    ui.woS = si;
    return redrawPage(1);
  }
  if (a === "back") {
    if (ui.woEdit && ui.woEdit.was !== JSON.stringify(ui.woEdit.ex) + ui.woEdit.title && !confirm("Leave without saving your changes?")) return;
    ui.woEdit = null;
    ui.woOpen = null;
    return redrawPage();
  }
  if (a === "finish") return doc.mode === "live" ? woFinishForm() : doc.mode === "edit" ? woSaveEdit() : woSaveRoutine();
  if (a === "discard") {
    if (confirm("Discard this workout? The sets you ticked are not saved.")) {
      woRestStop();
      woLiveSave(null);
      ui.woOpen = null;
      redrawPage();
    }
    return;
  }
  if (a === "delrout") {
    if (confirm("Delete the routine “" + doc.title + "”? Workouts you already did stay in your history.")) {
      appData.woRoutines = appData.woRoutines.filter(function (x) {
        return x.id !== doc.id;
      });
      saveData();
      ui.woEdit = null;
      redrawPage();
      toast("Routine deleted.");
    }
    return;
  }
  if (a === "addex") return woPicker(function (name) {
    doc.ex.push({ n: name, note: "", rest: 60, sets: [{}, {}, {}] });
    woDocSave();
    if (doc.mode === "live") {
      ui.woX = doc.ex.length - 1;
      ui.woS = null;
      return redrawPage();
    }
    redrawPage(1);
    var all = document.querySelectorAll(".wo-ex");
    all.length && all[all.length - 1].scrollIntoView({ block: "center" });
  });
  if (a === "step") return woFocusStep(doc, xi, si, b.dataset.f, +b.dataset.by);
  if (a === "pick" || a === "pickex") {
    ui.woX = a === "pick" ? xi : +b.dataset.px;
    ui.woS = a === "pick" ? +b.dataset.pick : null;
    document.activeElement && document.activeElement.blur();
    return redrawPage(a === "pick" ? 1 : 0);
  }
  if (a === "open") return woExerciseForm(ex.n);
  if (a === "menu") return woExMenu(doc, xi);
  if (a === "rest") return woRestForm(ex);
  if (a === "hr") {
    (ui.woHr = ui.woHr || []).push(xi);
    return redrawPage(2);
  }
  if (a === "plates") {
    var ph = b.closest("[data-ps-for]");
    return woPlateForm(xi, ph ? +ph.dataset.psFor : doc.mode === "live" ? woFocusNow(doc).si : null);
  }
  if (a === "type") {
    var order = ["", "W", "D", "F"],
      s0 = ex.sets[si];
    s0.t = order[(order.indexOf(s0.t || "") + 1) % 4];
    if (!s0.t) delete s0.t;
    ui.woX = xi;
    ui.woS = si;
  } else if (a === "addset") {
    ex.sets.push({});
    ui.woX = xi;
    ui.woS = null;
  }
  else if (a === "delset") ex.sets.splice(si, 1);
  else if (a === "dellast") {
    if (ex.sets[ex.sets.length - 1].done && !confirm("The last set is ticked as done. Remove it?")) return;
    ex.sets.pop();
    ui.woX = xi;
    ui.woS = null;
  } else if (a === "tick") {
    var s = ex.sets[si];
    if (s.done) {
      delete s.done;
      ui.woX = xi;
      ui.woS = si;
    } else {
      if (!woFillSet(doc, xi, si)) return toast("Type what you did for this set first.");
      woClockFix(doc);
      s.done = 1;
      woFocusNext(doc, xi);
      woRestStart(ex.rest);
    }
  }
  woDocSave();
  document.activeElement && document.activeElement.blur();
  redrawPage(1);
}
function woExMenu(doc, xi) {
  var ex = doc.ex[xi];
  openForm(
    ex.n,
    '<div class="stack" style="gap:8px"><button class="btn ghost" data-m="up"' + (xi ? "" : " disabled") + '>Move up</button><button class="btn ghost" data-m="down"' + (xi < doc.ex.length - 1 ? "" : " disabled") +
      '>Move down</button><button class="btn ghost" data-m="swap">Swap for another exercise</button><button class="btn danger" data-m="del">Remove from this ' + (doc.mode === "routine" ? "routine" : "workout") + "</button></div>",
    '<button class="btn ghost" data-close>Close</button>',
  );
  qs("#modal").querySelectorAll("[data-m]").forEach(function (b) {
    b.addEventListener("click", function () {
      var m = b.dataset.m;
      if (m === "swap")
        return woPicker(function (name) {
          ex.n = name;
          ex.sets = ex.sets.map(function () {
            return {};
          });
          woDocSave();
          redrawPage(1);
        });
      if (m === "del") {
        if (ex.sets.some(function (s) { return s.done; }) && !confirm("Remove " + ex.n + " and its ticked sets?")) return;
        doc.ex.splice(xi, 1);
        ui.woX = ui.woS = null;
      } else {
        doc.ex.splice(xi, 1);
        doc.ex.splice(xi + (m === "up" ? -1 : 1), 0, ex);
        if (doc.mode === "live") ui.woX = doc.ex.indexOf(ex);
      }
      woDocSave();
      closeForm();
      redrawPage(1);
    });
  });
}
function woRestForm(ex) {
  openForm(
    "Rest after each set",
    '<p class="muted" style="margin-top:0">' + esc(ex.n) + '</p><div class="chips">' +
      [0, 30, 45, 60, 90, 120, 180, 240, 300]
        .map(function (s) {
          return '<button class="chip" data-rs="' + s + '" aria-pressed="' + (s === (ex.rest || 0)) + '">' + (s ? woClock(s) : "Off") + "</button>";
        })
        .join("") + "</div>",
    '<button class="btn ghost" data-close>Close</button>',
  );
  qs("#modal").querySelectorAll("[data-rs]").forEach(function (b) {
    b.addEventListener("click", function () {
      ex.rest = +b.dataset.rs;
      woDocSave();
      closeForm();
      redrawPage(1);
    });
  });
}
