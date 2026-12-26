/* ---------- import from Hevy: workout_data.csv and measurement_data.csv ---------- */
function woParseCsv(txt) {
  var rows = [], row = [], cell = "", q = false;
  txt = txt.replace(/^\ufeff/, "");
  for (var i = 0; i < txt.length; i++) {
    var c = txt[i];
    if (q) {
      if (c === '"') txt[i + 1] === '"' ? ((cell += '"'), i++) : (q = false);
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n") (row.push(cell), rows.push(row), (row = []), (cell = ""));
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) (row.push(cell), rows.push(row));
  var head = rows.shift() || [];
  return rows
    .filter(function (r0) { return r0.length > 1; })
    .map(function (r0) {
      var o = {};
      head.forEach(function (h, k) { o[h.trim()] = r0[k] == null ? "" : r0[k]; });
      return o;
    });
}
// "26 Dec 2026, 10:12" -> "2026-12-26T10:12"
function woHevyDate(t) {
  var m = String(t).match(/^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4}),? (\d{1,2}):(\d{2})/);
  if (m) {
    var mo = "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase()) / 3;
    if (mo >= 0 && mo % 1 === 0) return m[3] + "-" + String(mo + 1).padStart(2, "0") + "-" + m[1].padStart(2, "0") + "T" + m[4].padStart(2, "0") + ":" + m[5];
  }
  m = String(t).match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  return m ? m[1] + "T" + m[2] : "";
}
function woFromHevy(rows) {
  var by = {}, out = [], bad = 0;
  rows.forEach(function (x) {
    var st = woHevyDate(x.start_time), num = function (v) { return v === "" || v == null ? null : woNum(v); };
    if (!st || !x.exercise_title) return void bad++;
    var key = st + "|" + x.title, w = by[key];
    if (!w) {
      w = by[key] = { id: "hv-" + st.replace(/\D/g, "") + "-" + x.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30), title: x.title || "Workout", start: st, end: woHevyDate(x.end_time) || st, ex: [] };
      if (x.description) w.notes = x.description;
      out.push(w);
    }
    var ex = w.ex[w.ex.length - 1];
    // a new block starts when the name changes, or the set numbers start again
    if (!ex || ex.n !== x.exercise_title || +x.set_index === 0) {
      ex = { n: x.exercise_title, sets: [] };
      if (x.exercise_notes) ex.note = x.exercise_notes;
      w.ex.push(ex);
    }
    var kg = num(x.weight_kg), km = num(x.distance_km), s = {};
    var v = { w: kg != null ? roundTo(kg * 2.2046226, 2) : num(x.weight_lbs), r: num(x.reps), d: km != null ? roundTo(km * 0.621371, 3) : num(x.distance_miles), s: num(x.duration_seconds) };
    ["w", "r", "d", "s"].forEach(function (k) { if (v[k] != null) s[k] = v[k]; });
    // Hevy's word for the set type
    var t = { warmup: "W", dropset: "D", failure: "F" }[String(x.set_type).replace(/[^a-z]/g, "")];
    if (t) s.t = t;
    ex.sets.push(s);
  });
  return { list: out, bad: bad };
}
function woReadFile(f) {
  return new Promise(function (ok, no) {
    var rd = new FileReader();
    rd.onload = function () { ok(rd.result); };
    rd.onerror = no;
    rd.readAsText(f);
  });
}
async function woImportPick(e) {
  var files = Array.from(e.target.files), wk = [], bad = 0, meas = [];
  e.target.value = "";
  if (!files.length) return;
  for (var i = 0; i < files.length; i++) {
    var rows = [];
    try { rows = woParseCsv(await woReadFile(files[i])); } catch (x) {}
    if (rows.length && "exercise_title" in rows[0]) {
      var p = woFromHevy(rows);
      wk = wk.concat(p.list);
      bad += p.bad;
    } else if (rows.length && "date" in rows[0] && ("weight_lbs" in rows[0] || "weight_kg" in rows[0])) meas = meas.concat(rows);
    else return toast("“" + files[i].name + "” is not a Hevy export. Look for workout_data.csv.");
  }
  woImportForm(wk, meas, bad);
}
function woImportForm(all, meas, bad) {
  var have = {};
  (appData.workouts || []).forEach(function (w) { have[w.id] = have[w.start + "|" + w.title] = 1; });
  var fresh = all.filter(function (w) { return !have[w.id] && !have[w.start + "|" + w.title]; }),
    dates = {};
  appData.metrics.forEach(function (m) { dates[m.date] = 1; });
  var body = meas
    .map(function (x) {
      var kg = woNum(x.weight_kg), o = { date: woHevyDate(x.date).slice(0, 10), weight: kg != null ? roundTo(kg * 2.2046226, 1) : woNum(x.weight_lbs), bf: woNum(x.fat_percent), waist: woNum(x.waist_in) };
      return o;
    })
    .filter(function (x) { return x.date && !dates[x.date] && (x.weight != null || x.bf != null || x.waist != null); });
  if (!fresh.length && !body.length) return toast(all.length ? "Everything in that file is already here." : "There is nothing in that file to import.");
  // routines: the latest session of each name trained in the 60 days before the newest workout
  var sorted = fresh.slice().sort(function (a, b) { return a.start < b.start ? 1 : -1; }), names = {}, rts = [];
  (appData.woRoutines || []).forEach(function (x) { names[x.name] = 1; });
  sorted.forEach(function (w) {
    if (names[w.title] || w.start.slice(0, 10) < addDays(sorted[0].start.slice(0, 10), -60)) return;
    names[w.title] = 1;
    rts.push(w);
  });
  // reps such as 1530 are two numbers typed into one box (15 reps, 30 lbs)
  var odd = 0, oddName = "";
  fresh.forEach(function (w) { w.ex.forEach(function (x) { x.sets.forEach(function (s) { if (woRunTogether(s)) (odd++, (oddName = x.n + ", " + s.r)); }); }); });
  openForm(
    "Import from Hevy",
    (fresh.length
      ? "<p style=\"margin-top:0\"><b>" + fresh.length + " workout" + (fresh.length === 1 ? "" : "s") + "</b> with " + fmt(fresh.reduce(function (a, w) { return a + woSetCount(w); }, 0), 0) + " sets, from " + esc(fullDate(sorted[sorted.length - 1].start.slice(0, 10))) + " to " + esc(fullDate(sorted[0].start.slice(0, 10))) + ".</p>"
      : "") +
      (all.length > fresh.length ? '<p class="tiny muted">' + (all.length - fresh.length) + " already here will be left as they are.</p>" : "") +
      (bad ? '<p class="tiny" style="color:var(--due)">' + bad + " line" + (bad === 1 ? "" : "s") + " could not be read and will be left out.</p>" : "") +
      (rts.length
        ? "<fieldset><legend>Make a routine from the latest session of</legend>" + rts.map(function (w, i) { return '<label class="check"><input type="checkbox" data-rt="' + i + '" checked><span>' + esc(w.title) + ' <span class="tiny muted">' + esc(fullDate(w.start.slice(0, 10))) + " · " + w.ex.length + " exercises</span></span></label>"; }).join("") + "</fieldset>"
        : "") +
      (odd ? '<label class="check"><input type="checkbox" id="wi-odd"><span>' + odd + " sets have reps that look like two numbers run together (" + esc(oddName) + "). Tick to read the first two digits as reps and the last two as lbs.</span></label>" : "") +
      (body.length ? '<label class="check"><input type="checkbox" id="wi-body" checked><span>Add ' + body.length + " body measurement" + (body.length === 1 ? "" : "s") + " to the Weight page</span></label>" : ""),
    '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="wi-go">Import</button>',
  );
  qs("#wi-go").addEventListener("click", async function () {
    var m = qs("#modal"), fix = m.querySelector("#wi-odd"), wb = m.querySelector("#wi-body"), pick = Array.from(m.querySelectorAll("[data-rt]:checked")).map(function (x) { return rts[x.dataset.rt]; });
    fix = fix && fix.checked;
    wb = wb && wb.checked;
    qs("#wi-go").disabled = true;
    if (!(await snapBefore("before importing workouts"))) return void (qs("#wi-go") && (qs("#wi-go").disabled = false));
    if (fix) fresh.forEach(function (w) { w.ex.forEach(function (x) { x.sets.forEach(function (s) { if (woRunTogether(s)) { s.w = s.r % 100; s.r = Math.floor(s.r / 100); } }); }); });
    woAddOwn(fresh);
    appData.workouts = appData.workouts.concat(fresh);
    pick.forEach(function (w) { appData.woRoutines.push({ id: newId(), name: w.title, order: appData.woRoutines.length, ex: woCleanEx(woCopyEx(w.ex.map(function (x) { return { n: x.n, sets: x.sets }; })), false) }); });
    if (wb) {
      body.forEach(function (x) { appData.metrics.push(Object.assign({ id: newId(), date: x.date, notes: "From Hevy" }, x.weight != null ? { weight: x.weight } : {}, x.bf != null ? { bf: x.bf } : {}, x.waist != null ? { waist: x.waist } : {})); });
      appData.settings.trackWeight = true;
    }
    saveData();
    closeForm();
    ui.woView = pick.length ? "routines" : "history";
    redrawPage();
    toast("Imported " + fresh.length + " workout" + (fresh.length === 1 ? "" : "s") + ".");
  });
}
function woRunTogether(s) {
  return s.w == null && s.r >= 1000 && s.r <= 9999 && s.r % 100 > 0;
}
// exercises Hevy knows that this app doesn't become the user's own, with a first guess at the muscle.
// An own copy is also made when a listed exercise was logged with a weight but the list has none for it.
function woAddOwn(list) {
  var seen = {};
  list.forEach(function (w) {
    w.ex.forEach(function (x) {
      var k = (seen[x.n] = seen[x.n] || {});
      x.sets.forEach(function (s) { ["w", "r", "d", "s"].forEach(function (f) { if (s[f] != null) k[f] = 1; }); });
    });
  });
  Object.keys(seen).forEach(function (n) {
    var k = seen[n], type = k.w ? "wr" : k.r ? "r" : k.d ? "ds" : "s", known = WO_BY_NAME[n];
    if (appData.woExercises.some(function (x) { return x.name === n; })) return;
    if (known && (!k.w || woFields(known.type).indexOf("w") >= 0)) return;
    var g = known || woGuess(n);
    appData.woExercises.push({ id: newId(), name: n, type: type, muscle: g.muscle, equip: g.equip });
  });
}
