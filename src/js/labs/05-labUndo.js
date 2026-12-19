/* ---------- b100: undo the last import, delete all lab data ---------- */
/* Just before an import changes anything, the lab lists are copied and kept on this device
   (localStorage "labs:undo", not synced; in memory too, in case storage is full or blocked).
   Undo puts the lab lists back as they were and takes out the home readings that import added.
   Only the most recent import can be undone. */
var LAB_UNDO_KEY = "labs:undo";
var labUndoMem = null;

function labSig() {
  var s = JSON.stringify([appData.labTests || [], appData.labDraws || []]),
    h = 0;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return s.length + ":" + h;
}
function labUndoGet() {
  if (labUndoMem) return labUndoMem;
  try {
    var r = JSON.parse(localStorage.getItem(LAB_UNDO_KEY) || "null");
    if (r && Array.isArray(r.tests) && Array.isArray(r.draws)) return (labUndoMem = r);
  } catch (e) {}
  return null;
}
function labUndoPut(r) {
  labUndoMem = r;
  try {
    if (r) localStorage.setItem(LAB_UNDO_KEY, JSON.stringify(r));
    else localStorage.removeItem(LAB_UNDO_KEY);
  } catch (e) {}
}
/* Called by labApply before it changes anything */
function labUndoSave() {
  labUndoPut({
    at: Date.now(),
    tests: JSON.parse(JSON.stringify(appData.labTests || [])),
    draws: JSON.parse(JSON.stringify(appData.labDraws || [])),
    metricIds: (appData.metrics || []).map(function (m) {
      return m && m.id;
    }),
  });
}
/* Called by labApply after it has saved */
function labUndoDone(summary) {
  var r = labUndoGet();
  if (!r) return;
  var had = {};
  (r.metricIds || []).forEach(function (id) {
    had[id] = 1;
  });
  r.addedMetrics = (appData.metrics || [])
    .map(function (m) {
      return m && m.id;
    })
    .filter(function (id) {
      return id && !had[id];
    });
  delete r.metricIds;
  r.after = labSig();
  r.summary = summary || "";
  labUndoPut(r);
}
function labUndoWhen(r) {
  var d = new Date(r.at),
    iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  var hm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  return (iso === todayIso() ? "today" : labFmtDate(iso)) + " at " + labTime(hm);
}
function labUndoForm() {
  var r = labUndoGet();
  if (!r) {
    toast("There is no import to undo on this device.");
    return;
  }
  var changed = r.after && r.after !== labSig();
  openForm(
    "Undo the last import?",
    '<p style="margin:0 0 10px">This puts your labs back exactly as they were before the import ' +
      esc(labUndoWhen(r)) +
      ". Tests, draws and results it added are removed, and any value it changed goes back to what it was.</p>" +
      (r.summary ? '<p class="tiny muted" style="margin:0 0 10px">That import: ' + esc(r.summary) + "</p>" : "") +
      (r.addedMetrics && r.addedMetrics.length
        ? '<p class="tiny muted" style="margin:0 0 10px">The ' +
          r.addedMetrics.length +
          " home reading" +
          (r.addedMetrics.length === 1 ? "" : "s") +
          " it added to the Weight page are removed too.</p>"
        : "") +
      (changed
        ? '<p class="tiny" style="margin:0 0 10px;color:var(--due)"><b>You have changed your labs since then.</b> Those changes are undone as well.</p>'
        : "") +
      '<p class="tiny muted" style="margin:0">Only the most recent import can be undone. Shots, stock and everything outside Labs are not touched.</p>',
    '<button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="lu-go">Undo import</button>',
  );
  var m = qs("#modal");
  m.querySelector("#lu-go").addEventListener("click", function () {
    labUndoRun();
  });
}
function labUndoRun() {
  var r = labUndoGet();
  if (!r) return;
  appData.labTests = r.tests;
  appData.labDraws = r.draws;
  if (r.addedMetrics && r.addedMetrics.length) {
    var gone = {};
    r.addedMetrics.forEach(function (id) {
      gone[id] = 1;
    });
    appData.metrics = (appData.metrics || []).filter(function (x) {
      return !(x && gone[x.id]);
    });
  }
  labUndoPut(null);
  ui.labTest = null;
  saveData();
  closeForm();
  redrawPage();
  toast("Import undone. Your labs are back to how they were.");
}

/* Delete every test and draw. A safety copy goes to Daily copies first. */
function labDeleteAllForm() {
  var nt = (appData.labTests || []).length,
    nd = (appData.labDraws || []).length;
  openForm(
    "Delete all lab data?",
    '<p style="margin:0 0 10px">This deletes all ' +
      nt +
      " test" +
      (nt === 1 ? "" : "s") +
      " and " +
      nd +
      " draw" +
      (nd === 1 ? "" : "s") +
      ", with every result, notes and targets, from this device" +
      (SYNC_HERE ? " and from your synced copy" : "") +
      ".</p>" +
      '<p class="tiny muted" style="margin:0 0 10px">Shots, protocols, stock and the Weight page are not touched. A copy of everything is kept under Settings → Daily copies on this device first, in case you change your mind.</p>' +
      '<div class="field" style="margin:0"><label for="lx-type">Type <b>DELETE</b> to confirm</label><input id="lx-type" autocomplete="off"></div>',
    '<button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="lx-go" disabled>Delete all lab data</button>',
  );
  var m = qs("#modal");
  var inp = m.querySelector("#lx-type"),
    go = m.querySelector("#lx-go");
  inp.addEventListener("input", function () {
    go.disabled = inp.value.trim().toUpperCase() !== "DELETE";
  });
  go.addEventListener("click", async function () {
    if (go.disabled) return;
    go.disabled = true;
    if (!(await snapBefore("before deleting all lab data"))) {
      go.disabled = false;
      return;
    }
    appData.labTests = [];
    appData.labDraws = [];
    labUndoPut(null);
    ui.labTest = null;
    saveData();
    closeForm();
    redrawPage();
    toast("All lab data deleted. A copy is under Settings → Daily copies.");
  });
}
