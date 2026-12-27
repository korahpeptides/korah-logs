/* ---------- workout in progress (b106): one set at a time, big enough to read at arm's length ---------- */
// ui.woX = exercise shown on top, ui.woS = its set. Left empty, they follow the first set not ticked yet.
var WO_STEP = { w: 5, r: 1, d: 5, s: 5 },
  WO_KIND = { "": "Normal set", W: "Warm-up", D: "Drop set", F: "To failure" };
function woOpenSet(ex) {
  return ex.sets.findIndex(function (s) { return !s.done; });
}
function woFocusNow(doc) {
  var xi = ui.woX != null && doc.ex[ui.woX] ? ui.woX : -1;
  if (xi < 0) {
    xi = doc.ex.findIndex(function (x) { return woOpenSet(x) > 0; });
    if (xi < 0) xi = doc.ex.findIndex(function (x) { return woOpenSet(x) === 0; });
    if (xi < 0) xi = doc.ex.length - 1;
  }
  var ex = doc.ex[xi],
    si = ex && ui.woS != null && ex.sets[ui.woS] ? ui.woS : ex ? woOpenSet(ex) : -1;
  return { xi: xi, si: si < 0 && ex ? ex.sets.length - 1 : si };
}
// after a set is ticked: the next open set here, else the next exercise with one
function woFocusNext(doc, xi) {
  var n = doc.ex.length;
  ui.woS = null;
  ui.woX = xi;
  for (var i = 0; i < n; i++) {
    var at = (xi + i) % n;
    if (woOpenSet(doc.ex[at]) >= 0) {
      ui.woX = at;
      return;
    }
  }
}
function woFocusText(f, get) {
  return f.map(function (k) { return woShow(k, get(k)) || (f.length > 2 ? "" : "–"); }).filter(Boolean).join(f.length > 2 ? " · " : " × ") || "–";
}
function woFocusCards(doc, prevOf) {
  var out = [],
    now = woFocusNow(doc),
    xi = now.xi,
    si = now.si,
    ex = doc.ex[xi];
  if (!ex) return out;
  var f = woFields(woExercise(ex.n).type),
    prev = prevOf(ex.n),
    s = ex.sets[si],
    svg = function (d) { return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var steps = !s
    ? ""
    : '<div class="wo-card" data-s="' + si + '">' +
      f
        .map(function (k) {
          var nm = woFieldName(k), id = "wf-" + xi + "-" + si + "-" + k;
          return (
            '<div class="wo-stepper"><button data-a="step" data-f="' + k + '" data-by="-1" aria-label="Less ' + nm + '">' + svg("M4 10h12") + '</button><div><input id="' + id + '" data-k="' + k + '" inputmode="' + (k === "s" ? "text" : "decimal") + '" autocomplete="off" aria-label="' + nm + ", set " + (si + 1) + '" value="' + esc(woShow(k, s[k])) +
            '" placeholder="' + esc(woShow(k, woHint(ex, si, k, prev)) || (k === "s" ? "0:00" : "0")) + '"><label for="' + id + '">' + (k === "w" ? nm : nm.toLowerCase()) + '</label></div><button data-a="step" data-f="' + k + '" data-by="1" aria-label="More ' + nm + '">' + svg("M10 4v12M4 10h12") + "</button></div>"
          );
        })
        .join("") +
      '<p class="wo-last">' + (prev[si] ? 'Last time <span class="wo-prev">' + esc(woFocusText(f, function (k) { return prev[si][k]; })) + "</span>" : '<span class="wo-prev">No earlier set to compare</span>') + "</p>" +
      '<button class="btn' + (s.done ? " ghost" : "") + '" data-a="tick" aria-pressed="' + !!s.done + '">' + (s.done ? "Undo set " : "Finish set ") + (si + 1) + "</button></div>";
  out.push(
    htmlEl(
      '<section class="wo-ex wo-now" data-x="' + xi + '"><div class="wo-exh"><div><button class="wo-exn" data-a="open">' + esc(ex.n) + '</button><div class="muted">' + (s ? "Set " + (si + 1) + " of " + ex.sets.length : "No sets yet") + '</div></div><button class="wo-more" data-a="menu" aria-label="Options for ' + esc(ex.n) + '">⋯</button></div>' +
        '<div class="wo-exopts">' + (f[0] === "w" && s && woUsesPlates(ex.n) ? '<button class="btn ghost sm" data-a="plates">Plates</button>' : "") + '<button class="btn ghost sm" data-a="rest">Rest ' + (ex.rest ? woClock(ex.rest) : "off") + "</button>" +
        (s ? '<button class="btn ghost sm" data-a="type" data-s="' + si + '" title="Tap to mark as warm-up, drop set or failure">' + WO_KIND[s.t || ""] + "</button>" : "") + "</div>" + steps +
        '<div class="wo-setlist">' +
        ex.sets
          .map(function (x, i) {
            var last = prev[i] && f.every(function (k) { return (x[k] != null ? x[k] : woHint(ex, i, k, prev)) === prev[i][k]; });
            return (
              '<button class="wo-setrow" data-a="pick" data-pick="' + i + '"' + (i === si ? ' data-on="1" aria-current="true"' : "") + (x.done ? ' data-done="1"' : "") + "><span>" + (x.t ? WO_KIND[x.t] : "Set " + (i + 1)) + "</span><b>" +
              esc(woFocusText(f, function (k) { return x[k] != null ? x[k] : woHint(ex, i, k, prev); })) + "</b><i>" + (x.done ? "Done" : i === si ? "Now" : last ? "Same as last time" : "") + "</i></button>"
            );
          })
          .join("") +
        '</div><div class="wo-addrow"><button class="btn ghost sm" data-a="addset">Add set</button>' + (ex.sets.length ? '<button class="btn ghost sm" data-a="dellast">Remove last set</button>' : "") + "</div>" +
        '<input class="wo-note" id="wn-' + xi + '" data-k="note" placeholder="Add a note" aria-label="Note for ' + esc(ex.n) + '" value="' + esc(ex.note) + '"></section>',
    ),
  );
  if (doc.ex.length > 1) {
    // the next exercise with a set left, starting after this one
    var up = -1;
    for (var i = 1; i < doc.ex.length && up < 0; i++) if (woOpenSet(doc.ex[(xi + i) % doc.ex.length]) >= 0) up = (xi + i) % doc.ex.length;
    out.push(
      htmlEl(
        '<div class="wo-others">' +
          doc.ex
            .map(function (x, i) {
              if (i === xi) return "";
              var n = x.sets.filter(function (y) { return y.done; }).length, all = x.sets.length;
              return '<button class="wo-other" data-a="pickex" data-px="' + i + '"><b>' + esc(x.n) + "</b><span" + (n && n === all ? ' data-done="1"' : "") + ">" + (n && n === all ? "Done" : (i === up ? "Up next, " : "") + (n ? n + " of " + all + " sets" : all + " set" + (all === 1 ? "" : "s"))) + "</span></button>";
            })
            .join("") + "</div>",
      ),
    );
  }
  return out;
}
// minus and plus: starts from the grey suggestion when nothing is typed yet
function woFocusStep(doc, xi, si, k, dir) {
  var ex = doc.ex[xi],
    s = ex.sets[si],
    from = s[k] != null ? s[k] : woHint(ex, si, k, woPrevFor(doc)(ex.n)) || 0;
  s[k] = roundTo(Math.max(0, from + dir * WO_STEP[k]), 2);
  woDocSave();
  var box = qs("#wf-" + xi + "-" + si + "-" + k),
    row = document.querySelector('.wo-setrow[data-pick="' + si + '"] b');
  if (box) box.value = woShow(k, s[k]);
  if (row) woFocusRow(doc, xi, si);
}
// keeps the list under the card in step with what is typed above it
function woFocusRow(doc, xi, si) {
  var ex = doc.ex[xi],
    prev = woPrevFor(doc)(ex.n),
    row = document.querySelector('.wo-now .wo-setrow[data-pick="' + si + '"] b');
  if (row) row.textContent = woFocusText(woFields(woExercise(ex.n).type), function (k) { return ex.sets[si][k] != null ? ex.sets[si][k] : woHint(ex, si, k, prev); });
}
/* ---------- choosing what to start ---------- */
function woStartForm() {
  var list = woRoutines();
  if (!list.length) return woStart("Workout", []);
  openForm(
    "Start a workout",
    '<div class="wo-pick">' + list.map(function (x) { return '<button class="listrow" data-sr="' + esc(x.id) + '"><span><span class="lname">' + esc(x.name) + '</span><span class="lmeta">' + x.ex.length + " exercise" + (x.ex.length === 1 ? "" : "s") + '</span></span><i class="chev"></i></button>'; }).join("") + "</div>",
    '<button class="btn ghost" data-close>Cancel</button><button class="btn" data-sr="">Empty workout</button>',
  );
  qs("#modal").querySelectorAll("[data-sr]").forEach(function (b) {
    b.addEventListener("click", function () {
      var r0 = list.find(function (x) { return x.id === b.dataset.sr; });
      closeForm();
      r0 ? woStart(r0.name, woAsHints(r0.ex), r0.id) : woStart("Workout", []);
    });
  });
}
