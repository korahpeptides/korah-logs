
function labByTest(tests) {
  var wrap = htmlEl('<div class="stack"></div>');
  labGroups(tests).forEach(function (gr) {
    var rows = "";
    gr[1].forEach(function (t) {
      var s = labSeries(t.id);
      if (!s.length) return;
      var num = s.filter(function (x) {
          return x.p;
        }),
        last = num.length ? num[num.length - 1] : s[s.length - 1],
        prev = num.length > 1 ? num[num.length - 2] : null,
        st = labStatus(t, last.raw);
      if (ui.labFlag && !(st === "hi" || st === "lo" || st === "tgt")) return;
      var delta = "";
      if (prev && prev.p && last.p) {
        var dv = last.p.n - prev.p.n,
          pst = labStatus(t, prev.raw);
        var fixed = (pst === "hi" || pst === "lo" || pst === "tgt") && st === "ok";
        delta =
          (dv ? (dv > 0 ? "▲ " : "▼ ") + fmt(Math.abs(dv), 3) : "no change") +
          " since " +
          labShortDate(prev.draw.date) +
          (fixed ? ' · <span class="lab-ok"><b>back in range</b></span>' : "");
      }
      rows +=
        '<button class="lab-row" data-ltest="' +
        t.id +
        '" data-lname="' +
        esc(t.name.toLowerCase()) +
        '">' +
        '<span class="lab-name"><b>' +
        esc(t.name) +
        '</b><span class="tiny muted">' +
        esc(t.range || "") +
        (t.calc ? " · calculated" : "") +
        "</span></span>" +
        labSpark(t, s) +
        '<span class="lab-val"><span><span class="lab-num ' +
        labCls(st) +
        '">' +
        esc(last.p ? last.raw.split("/")[0] : last.raw) +
        '</span> <span class="tiny muted">' +
        esc(last.p ? labUnit(t) : "") +
        "</span></span>" +
        (labAltVal(t, last.raw) ? '<span class="tiny muted lab-alt">' + esc(labAltVal(t, last.raw)) + "</span>" : "") +
        '<span class="tiny muted lab-when">' +
        esc(labShortDate(last.draw.date)) +
        (delta ? " · " + delta : "") +
        "</span></span></button>";
    });
    if (!rows) return;
    var p = htmlEl(
      '<div class="panel" data-lgroup="1"><h2>' +
        esc(gr[0]) +
        '</h2><div class="lab-rows">' +
        rows +
        "</div></div>",
    );
    wrap.appendChild(p);
  });
  if (!wrap.children.length)
    wrap.appendChild(
      htmlEl(
        '<div class="panel"><div class="empty"><b>Nothing flagged</b>Every test\'s most recent result is in range.</div></div>',
      ),
    );
  wrap.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ltest]");
    if (b) {
      ui.labTest = b.dataset.ltest;
      redrawPage();
    }
  });
  return wrap;
}
function labTable(tests, draws) {
  draws = draws.slice().reverse(); // newest draw in the first column (b108)
  var head =
    '<tr><th class="lab-stick">Test</th>' +
    draws
      .map(function (dr) {
        return (
          '<th class="num"><button class="lab-dh" data-ldraw="' +
          dr.id +
          '">' +
          esc(labShortDate(dr.date)) +
          '</button><div class="tiny muted" style="font-weight:400">' +
          esc(
            [dr.time ? labTime(dr.time) : "", dr.workout === "yes" ? "workout" : ""]
              .filter(Boolean)
              .join(" · "),
          ) +
          "</div></th>"
        );
      })
      .join("") +
    "</tr>";
  var body = "";
  labGroups(tests).forEach(function (gr) {
    var rows = "";
    gr[1].forEach(function (t) {
      var s = labSeries(t.id);
      if (!s.length) return;
      if (
        ui.labFlag &&
        !s.some(function (x) {
          var st = labStatus(t, x.raw);
          return st === "hi" || st === "lo" || st === "tgt";
        })
      )
        return;
      rows +=
        '<tr data-lname="' +
        esc(t.name.toLowerCase()) +
        '"><td class="lab-stick"><button class="lab-tn" data-ltest="' +
        t.id +
        '">' +
        esc(t.name) +
        '</button><div class="tiny muted">' +
        esc(labUnit(t)) +
        " · " +
        esc(t.range || "") +
        "</div>" +
        (labAltRange(t) ? '<div class="tiny muted lab-alt">' + esc(labAltRange(t)) + "</div>" : "") +
        "</td>" +
        draws
          .map(function (dr) {
            var v = dr.results && dr.results[t.id];
            var av = v ? labAltVal(t, v) : "";
            return (
              '<td class="num ' +
              labCls(v ? labStatus(t, v) : "") +
              '">' +
              (v ? esc(v) : "") +
              (av ? '<div class="tiny muted lab-alt">' + esc(av) + "</div>" : "") +
              "</td>"
            );
          })
          .join("") +
        "</tr>";
    });
    if (rows)
      body +=
        '<tbody data-lgroup="1"><tr class="lab-grp"><td class="lab-stick" colspan="1">' +
        esc(gr[0]) +
        '</td><td colspan="' +
        draws.length +
        '"></td></tr>' +
        rows +
        "</tbody>";
  });
  var p = htmlEl(
    '<div class="panel lab-tablewrap"><table class="lab-table"><thead>' +
      head +
      "</thead>" +
      body +
      "</table></div>",
  );
  p.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ltest]");
    if (b) {
      ui.labTest = b.dataset.ltest;
      redrawPage();
      return;
    }
    var dd = e.target.closest("[data-ldraw]");
    if (dd) labDrawForm(dd.dataset.ldraw);
  });
  return p;
}
function labDrawList(draws, tests) {
  var byId = {};
  tests.forEach(function (t) {
    byId[t.id] = t;
  });
  var wrap = htmlEl(
    '<div class="panel" style="overflow:auto"><table><thead><tr><th>Date</th><th>Conditions</th><th class="num">Results</th><th class="num">Flagged</th><th>Notes</th><th></th></tr></thead><tbody></tbody></table></div>',
  );
  var tb = wrap.querySelector("tbody");
  draws
    .slice()
    .reverse()
    .forEach(function (dr) {
      var ids = Object.keys(dr.results || {}),
        fl = 0;
      ids.forEach(function (id) {
        var t = byId[id];
        if (t) {
          var st = labStatus(t, dr.results[id]);
          if (st === "hi" || st === "lo") fl++;
        }
      });
      tb.appendChild(
        htmlEl(
          "<tr><td><b>" +
            esc(labFmtDate(dr.date)) +
            '</b></td><td class="tiny">' +
            esc(labCond(dr)) +
            (dr.statin ? '<div class="muted">' + esc(dr.statin) + "</div>" : "") +
            '</td><td class="num">' +
            ids.length +
            '</td><td class="num ' +
            (fl ? "lab-bad" : "") +
            '">' +
            (fl || "—") +
            '</td><td class="tiny">' +
            esc([dr.label, dr.notes].filter(Boolean).join(" — ")) +
            '</td><td class="num"><button class="btn ghost sm" data-ldraw="' +
            dr.id +
            '">Edit</button></td></tr>',
        ),
      );
    });
  wrap.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ldraw]");
    if (b) labDrawForm(b.dataset.ldraw);
  });
  return wrap;
}
function labDetail(id) {
  var t = appData.labTests.find(function (x) {
    return x.id === id;
  });
  var s = labSeries(id),
    all = doseEvents(),
    pick = markPicker(all, function () {
      redrawPage(2);
    }),
    ev = pickedEvents(all);
  var el = htmlEl('<div class="stack lab-root"></div>');
  el.appendChild(
    htmlEl(
      '<div class="head"><div><button class="btn ghost sm" id="lab-back" style="margin-bottom:8px">‹ All labs</button><h1>' +
        esc(t.name) +
        '</h1></div><button class="btn ghost" id="lab-edit">Edit test</button></div>',
    ),
  );
  el.querySelector("#lab-back").addEventListener("click", function () {
    ui.labTest = null;
    redrawPage();
  });
  el.querySelector("#lab-edit").addEventListener("click", function () {
    labTestForm(id);
  });
  var tgt = labTargetText(t);
  el.appendChild(
    htmlEl(
      '<div class="panel"><div class="pbody lab-facts">' +
        '<div><div class="tiny muted">Lab range</div><b>' +
        esc(t.range || "—") +
        "</b></div>" +
        '<div><div class="tiny muted">Units</div><b>' +
        esc(t.unit || "—") +
        "</b></div>" +
        (labAltRange(t)
          ? '<div><div class="tiny muted">' +
            esc(labConv(t).to) +
            ' units</div><b class="lab-alt">' +
            esc(labAltRange(t)) +
            "</b></div>"
          : "") +
        (tgt
          ? '<div><div class="tiny muted">Your target</div><b class="lab-tgt">' + esc(tgt) + "</b></div>"
          : "") +
        (t.calc ? '<div><div class="tiny muted">Source</div><b>Calculated, not lab-reported</b></div>' : "") +
        (t.desc
          ? '<div class="lab-what"><div class="tiny muted">What it measures</div><b>' +
            esc(t.desc) +
            "</b></div>"
          : "") +
        "</div></div>",
    ),
  );
  el.appendChild(
    htmlEl(
      '<div class="panel"><h2>Over time<span class="tiny lab-legend"><span class="lab-band">▮ lab range</span>' +
        (tgt ? '<span class="lab-tgt">- - your target</span>' : "") +
        '<span style="color:var(--signal)">┆ start, stop or dose change</span></span></h2><div class="pbody">' +
        labChart(t, s, ev) +
        "</div></div>",
    ),
  );
  if (all.length) el.lastElementChild.querySelector(".pbody").prepend(pick);
  // results table with what changed between draws
  var rows = "";
  for (var i = s.length - 1; i >= 0; i--) {
    var x = s[i],
      st = labStatus(t, x.raw),
      from = i > 0 ? s[i - 1].draw.date : null;
    var ch = from
      ? all.filter(function (e) {
          return e.date > from && e.date <= x.draw.date;
        })
      : [];
    var chs = ch
      .map(function (e) {
        return eventHtml(e);
      })
      .join("<br>");
    rows +=
      "<tr><td><b>" +
      esc(labFmtDate(x.draw.date)) +
      '</b><div class="tiny muted">' +
      esc(labCond(x.draw)) +
      "</div>" +
      (chs ? '<div class="tiny lab-chm">' + chs + "</div>" : "") +
      "</td>" +
      '<td class="num"><span class="lab-num ' +
      labCls(st) +
      '">' +
      esc(x.raw) +
      "</span>" +
      (labAltVal(t, x.raw) ? '<div class="tiny muted lab-alt">' + esc(labAltVal(t, x.raw)) + "</div>" : "") +
      '</td><td class="tiny ' +
      labCls(st) +
      '">' +
      esc(LAB_STATUS_TEXT[st] || "") +
      "</td>" +
      '<td class="tiny lab-chc">' +
      (chs || '<span class="muted">—</span>') +
      "</td></tr>";
  }
  el.appendChild(
    htmlEl(
      '<div class="panel" style="overflow:auto"><h2>Results<span class="tiny muted">value as reported' +
        (String(t.unit).indexOf(" – ") > 0
          ? " · Canada / US"
          : labAltRange(t)
            ? " · other unit worked out by the app"
            : "") +
        '</span></h2><table class="lab-res"><thead><tr><th>Draw</th><th class="num">Result</th><th></th><th class="lab-chc">Changes in your log since the draw before</th></tr></thead><tbody>' +
        rows +
        "</tbody></table></div>",
    ),
  );
  if (t.notes)
    el.appendChild(
      htmlEl('<div class="panel"><h2>Notes</h2><div class="pbody lab-notes">' + esc(t.notes) + "</div></div>"),
    );
  return el;
}

/* ---------- forms ---------- */
function labOpt(v, cur) {
  return ["", "yes", "no"]
    .map(function (o) {
      return (
        '<option value="' +
        o +
        '"' +
        (o === (cur || "") ? " selected" : "") +
        ">" +
        (o ? o[0].toUpperCase() + o.slice(1) : "—") +
        "</option>"
      );
    })
    .join("");
}
function labDrawForm(id) {
  var dr = id
    ? JSON.parse(
        JSON.stringify(
          appData.labDraws.find(function (x) {
            return x.id === id;
          }),
        ),
      )
    : {
        id: "draw-" + newId(),
        date: todayIso(),
        time: "",
        label: "",
        workout: "",
        fasted: "",
        weight: "",
        statin: "",
        notes: "",
        results: {},
      };
  var tests = labTests();
  var fields = labGroups(tests)
    .map(function (gr) {
      return (
        '<fieldset class="lab-fs"><legend>' +
        esc(gr[0]) +
        '</legend><div class="lab-fgrid">' +
        gr[1]
          .map(function (t) {
            return (
              '<div class="field"><label for="lr-' +
              t.id +
              '">' +
              esc(t.name) +
              ' <span class="muted">(' +
              esc(labUnit(t)) +
              ')</span></label><input id="lr-' +
              t.id +
              '" data-lr="' +
              t.id +
              '" value="' +
              esc((dr.results || {})[t.id] || "") +
              '" placeholder="' +
              esc(t.range || "") +
              '"></div>'
            );
          })
          .join("") +
        "</div></fieldset>"
      );
    })
    .join("");
  openForm(
    id ? "Edit draw" : "Add a draw",
    '<div class="fgrid3"><div class="field"><label for="ld-date">Date</label><input id="ld-date" type="date" value="' +
      esc(dr.date) +
      '"></div>' +
      '<div class="field"><label for="ld-time">Time drawn</label><input id="ld-time" type="time" value="' +
      esc(dr.time) +
      '"></div>' +
      '<div class="field"><label for="ld-wt">Body weight <span class="muted">(lb)</span></label><input id="ld-wt" type="number" step="any" value="' +
      esc(dr.weight) +
      '"></div>' +
      '<div class="field"><label for="ld-fast">Fasted</label><select id="ld-fast">' +
      labOpt("", dr.fasted) +
      "</select></div>" +
      '<div class="field"><label for="ld-wo">Worked out before</label><select id="ld-wo">' +
      labOpt("", dr.workout) +
      "</select></div>" +
      '<div class="field"><label for="ld-st">' + (COMMUNITY ? "Medications at the time" : "Statin / ezetimibe") + '</label><input id="ld-st" value="' +
      esc(dr.statin) +
      '"></div></div>' +
      '<div class="field"><label for="ld-lab">Ordered by / panel</label><input id="ld-lab" value="' +
      esc(dr.label) +
      '"></div>' +
      '<div class="field"><label for="ld-n">Notes</label><textarea id="ld-n">' +
      esc(dr.notes) +
      "</textarea></div>" +
      '<p class="tiny muted" style="margin:4px 0 12px">Type results as the lab prints them. For a second unit use a slash (4.9/88). Leave blank anything not drawn. A value like &lt;0.1 is fine.</p>' +
      fields,
    (id ? '<button class="btn danger" id="ld-del">Delete draw</button>' : "") +
      '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="ld-save">Save draw</button>',
  );
  var m = qs("#modal");
  m.querySelector("#ld-save").addEventListener("click", function () {
    dr.date = m.querySelector("#ld-date").value || todayIso();
    dr.time = m.querySelector("#ld-time").value;
    dr.weight = m.querySelector("#ld-wt").value;
    dr.fasted = m.querySelector("#ld-fast").value;
    dr.workout = m.querySelector("#ld-wo").value;
    dr.statin = m.querySelector("#ld-st").value.trim();
    dr.label = m.querySelector("#ld-lab").value.trim();
    dr.notes = m.querySelector("#ld-n").value;
    var res = {};
    m.querySelectorAll("[data-lr]").forEach(function (i) {
      var v = i.value.trim();
      if (v) res[i.dataset.lr] = v;
    });
    // keep results for tests that no longer exist rather than silently dropping them
    Object.keys(dr.results || {}).forEach(function (k) {
      if (
        !tests.some(function (t) {
          return t.id === k;
        })
      )
        res[k] = dr.results[k];
    });
    dr.results = res;
    appData.labDraws = appData.labDraws || [];
    var ix = appData.labDraws.findIndex(function (x) {
      return x.id === dr.id;
    });
    ix >= 0 ? (appData.labDraws[ix] = dr) : appData.labDraws.push(dr);
    saveData();
    closeForm();
    redrawPage();
    toast("Draw saved.");
  });
  var del = m.querySelector("#ld-del");
  if (del)
    del.addEventListener("click", function () {
      if (del.dataset.sure !== "1") {
        del.dataset.sure = "1";
        del.textContent = "Press again to delete";
        return;
      }
      appData.labDraws = appData.labDraws.filter(function (x) {
        return x.id !== dr.id;
      });
      saveData();
      closeForm();
      redrawPage();
      toast("Draw deleted.");
    });
}
function labTestForm(id) {
  var t = id
    ? Object.assign(
        {},
        appData.labTests.find(function (x) {
          return x.id === id;
        }),
      )
    : {
        id: "lab-" + newId(),
        name: "",
        group: "",
        desc: "",
        unit: "",
        range: "",
        lo: null,
        hi: null,
        tlo: null,
        thi: null,
        calc: false,
        notes: "",
        order:
          (appData.labTests || []).reduce(function (a, x) {
            return Math.max(a, x.order || 0);
          }, 0) + 1,
      };
  var groups = Array.from(
    new Set(
      labTests()
        .map(function (x) {
          return x.group;
        })
        .filter(Boolean),
    ),
  );
  var nv = function (v) {
    return labNumOk(v) ? v : "";
  };
  openForm(
    id ? "Edit test" : "Add a test",
    '<div class="field"><label for="lt-name">Name</label><input id="lt-name" value="' +
      esc(t.name) +
      '"></div>' +
      '<div class="fgrid3"><div class="field"><label for="lt-grp">Section</label><input id="lt-grp" list="lt-grps" value="' +
      esc(t.group) +
      '"><datalist id="lt-grps">' +
      groups
        .map(function (g) {
          return '<option value="' + esc(g) + '">';
        })
        .join("") +
      "</datalist></div>" +
      '<div class="field"><label for="lt-unit">Units</label><input id="lt-unit" value="' +
      esc(t.unit) +
      '"></div>' +
      '<div class="field"><label for="lt-range">Range as printed</label><input id="lt-range" value="' +
      esc(t.range) +
      '"></div></div>' +
      '<p class="tiny muted" style="margin:0 0 8px">The numbers below drive the colours, in the first unit listed. Leave a box blank if there is no limit on that side.</p>' +
      '<div class="fgrid3"><div class="field"><label for="lt-lo">Lab low limit</label><input id="lt-lo" type="number" step="any" value="' +
      nv(t.lo) +
      '"></div>' +
      '<div class="field"><label for="lt-hi">Lab high limit</label><input id="lt-hi" type="number" step="any" value="' +
      nv(t.hi) +
      '"></div><div></div>' +
      '<div class="field"><label for="lt-tlo">Your target: at least</label><input id="lt-tlo" type="number" step="any" value="' +
      nv(t.tlo) +
      '"></div>' +
      '<div class="field"><label for="lt-thi">Your target: under</label><input id="lt-thi" type="number" step="any" value="' +
      nv(t.thi) +
      '"></div></div>' +
      '<div class="field"><label for="lt-desc">What it measures</label><input id="lt-desc" value="' +
      esc(t.desc) +
      '"></div>' +
      '<label class="check"><input type="checkbox" id="lt-calc" ' +
      (t.calc ? "checked" : "") +
      "><span>Calculated, not lab-reported</span></label>" +
      '<div class="field"><label for="lt-notes">Notes</label><textarea id="lt-notes" rows="5">' +
      esc(t.notes) +
      "</textarea></div>",
    (id ? '<button class="btn danger" id="lt-del">Delete test</button>' : "") +
      '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="lt-save">Save test</button>',
  );
  var m = qs("#modal");
  var num = function (sel) {
    var v = m.querySelector(sel).value.trim();
    return v === "" ? null : parseFloat(v);
  };
  m.querySelector("#lt-save").addEventListener("click", function () {
    var name = m.querySelector("#lt-name").value.trim();
    if (!name) {
      m.querySelector("#lt-name").focus();
      return;
    }
    t.name = name;
    t.group = m.querySelector("#lt-grp").value.trim() || "Other";
    t.unit = m.querySelector("#lt-unit").value.trim();
    t.range = m.querySelector("#lt-range").value.trim();
    t.lo = num("#lt-lo");
    t.hi = num("#lt-hi");
    t.tlo = num("#lt-tlo");
    t.thi = num("#lt-thi");
    t.desc = m.querySelector("#lt-desc").value.trim();
    t.calc = m.querySelector("#lt-calc").checked;
    t.notes = m.querySelector("#lt-notes").value;
    appData.labTests = appData.labTests || [];
    var ix = appData.labTests.findIndex(function (x) {
      return x.id === t.id;
    });
    ix >= 0 ? (appData.labTests[ix] = t) : appData.labTests.push(t);
    saveData();
    closeForm();
    redrawPage();
    toast("Test saved.");
  });
  var del = m.querySelector("#lt-del");
  if (del)
    del.addEventListener("click", function () {
      if (del.dataset.sure !== "1") {
        del.dataset.sure = "1";
        del.textContent = "Press again — removes its results too";
        return;
      }
      appData.labTests = appData.labTests.filter(function (x) {
        return x.id !== t.id;
      });
      (appData.labDraws || []).forEach(function (dr) {
        if (dr.results && t.id in dr.results) {
          delete dr.results[t.id];
        }
      });
      ui.labTest = null;
      saveData();
      closeForm();
      redrawPage();
      toast("Test deleted.");
    });
}