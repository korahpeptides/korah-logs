

async function insRunLabs(drawId, id) {
  var draws = labDraws(),
    focus =
      draws.find(function (x) {
        return x.id === drawId;
      }) || draws[draws.length - 1];
  if (!focus) throw new Error("No lab draws yet. Add your labs on the Labs page first.");
  var upto = draws
    .filter(function (x) {
      return x.date <= focus.date;
    })
    .slice(-8);
  var tests = labTests()
    .map(function (t) {
      var s = labSeries(t.id)
        .filter(function (x) {
          return x.draw.date <= focus.date;
        })
        .slice(-8);
      if (!s.length) return null;
      return {
        name: t.name,
        section: t.group,
        unit: t.unit,
        lab_range: t.range || "",
        your_target: labTargetText(t) || undefined,
        calculated: t.calc || undefined,
        what_it_measures: t.desc || undefined,
        results: s.map(function (x) {
          return {
            date: x.draw.date,
            value: x.raw,
            status: LAB_STATUS_TEXT[labStatus(t, x.raw)] || "no range",
          };
        }),
      };
    })
    .filter(Boolean);
  var S = insStats(addDays(todayIso(), -13), todayIso());
  var payload = {
    about_me: insCfg().context || "(not given)",
    focus_draw: focus.date,
    today: todayIso(),
    draws: upto.map(function (x) {
      return {
        date: x.date,
        conditions: labCond(x) || undefined,
        statin: x.statin || undefined,
        panel: x.label || undefined,
        notes: x.notes || undefined,
      };
    }),
    tests: tests,
    current_protocols: S.rows.map(function (r0) {
      return { compound: r0.name, dose: r0.dose, schedule: r0.schedule, current_run_started: r0.runStart };
    }),
    starts_and_stops: labEvents(),
  };
  var focusTests = tests.filter(function (t) {
    return t.results[t.results.length - 1].date === focus.date;
  });
  var flagged = focusTests.filter(function (t) {
    var v = t.results[t.results.length - 1].status;
    return v === LAB_STATUS_TEXT.hi || v === LAB_STATUS_TEXT.lo || v === LAB_STATUS_TEXT.tgt;
  }).length;
  var lflags = insSortFlags(
    insLabFlags(
      focusTests
        .map(function (t) {
          var x = t.results[t.results.length - 1];
          return {
            test: t.name,
            value: x.value,
            unit: labUnit({ unit: t.unit }),
            lab_range: t.lab_range,
            your_target: t.your_target || "",
            status: x.status,
            date: x.date,
          };
        })
        .filter(function (x) {
          return (
            x.status === LAB_STATUS_TEXT.hi ||
            x.status === LAB_STATUS_TEXT.lo ||
            x.status === LAB_STATUS_TEXT.tgt
          );
        }),
    ),
  );
  var LR = insLabRating(lflags);
  payload.must_cover_flags = lflags.map(function (f) {
    return { id: f.id, priority: f.sev, finding: f.text };
  });
  payload.rating = { value: INS_RATING[LR.rating][0], reason: LR.why };
  var res = await insCall(
    INS_LAB_SYS,
    "Analyse my labs, focusing on the draw of " +
      fullDate(focus.date) +
      ". My data:\n\n" +
      JSON.stringify(payload, null, 1),
    INS_LAB_TOOL,
    8000,
  );
  return insSave({
    id: id || "ins-" + newId(),
    kind: "lab",
    start: upto[0].date,
    end: focus.date,
    drawId: focus.id,
    created: Date.now(),
    model: res.model,
    ai: res.out,
    rating: LR.rating,
    ratingWhy: LR.why,
    flags: lflags,
    stats: { markers: focusTests.length, flagged: flagged, draws: upto.length },
  });
}

var INS_KEEP = 10;
function insSave(rep) {
  appData.insights = appData.insights || [];
  var ix = appData.insights.findIndex(function (x) {
    return x.id === rep.id;
  });
  ix >= 0 ? (appData.insights[ix] = rep) : appData.insights.push(rep);
  // b77: keep the newest INS_KEEP reports of each kind; older ones are dropped (and the drop syncs).
  var seen = {};
  appData.insights = appData.insights
    .slice()
    .sort(function (a, b) {
      return (b.created || 0) - (a.created || 0);
    })
    .filter(function (x) {
      var k = x.kind || "";
      seen[k] = (seen[k] || 0) + 1;
      return seen[k] <= INS_KEEP || x.id === rep.id;
    })
    .reverse();
  saveData();
  return rep;
}

/* Runs a generator from a modal button, with a busy state. */
async function insGo(btn, fn) {
  var lbl = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Writing… about a minute";
  try {
    var rep = await fn();
    closeForm();
    ui.tab = "insights";
    ui.insOpen = rep.id;
    redrawPage();
    toast("Report ready.");
  } catch (e) {
    btn.disabled = false;
    btn.textContent = lbl;
    toast(e.message || String(e));
  }
}

/* ---------- views ---------- */
function insPill(kind, map) {
  var x = map[kind];
  return x ? '<span class="pill ' + x[1] + '">' + esc(x[0]) + "</span>" : "";
}
function insRange(a, b) {
  var A = parseDate(a),
    B = parseDate(b);
  return (
    MONTHS[A.getMonth()] +
    " " +
    A.getDate() +
    (A.getFullYear() !== B.getFullYear() ? ", " + A.getFullYear() : "") +
    " – " +
    (A.getMonth() === B.getMonth() && A.getFullYear() === B.getFullYear() ? "" : MONTHS[B.getMonth()] + " ") +
    B.getDate() +
    ", " +
    B.getFullYear()
  );
}
function insBarCls(p) {
  return p === null ? "" : p >= 90 ? "good" : p >= 65 ? "warn" : "bad";
}

function insView() {
  ui.insView = ui.insView || "protocol";
  if (ui.insOpen) {
    var rep = (appData.insights || []).find(function (x) {
      return x.id === ui.insOpen;
    });
    if (rep) return insDetail(rep);
    ui.insOpen = null;
  }
  var el = htmlEl('<div class="stack"></div>'),
    v = ui.insView,
    ready = insReady();
  el.appendChild(
    htmlEl(
      '<div class="head"><div><h1>Insights</h1><p>Reviews of your log and your labs, written by Claude from what you have logged here.</p></div>' +
        (ready
          ? '<button class="btn" id="ins-new">' + (v === "lab" ? "Analyse labs" : "New report") + "</button>"
          : "") +
        "</div>",
    ),
  );
  if (!ready) {
    el.appendChild(insSetup(true));
    return el;
  }
  el.querySelector("#ins-new").addEventListener("click", function () {
    v === "lab" ? insLabForm() : insProtoForm();
  });
  var seg = htmlEl(
    '<div class="seg"><button data-iv="protocol" aria-pressed="' +
      (v === "protocol") +
      '">Protocol reports</button><button data-iv="lab" aria-pressed="' +
      (v === "lab") +
      '">Lab analysis</button></div>',
  );
  seg.querySelectorAll("button").forEach(function (b) {
    b.addEventListener("click", function () {
      ui.insView = b.dataset.iv;
      redrawPage();
    });
  });
  el.appendChild(seg);
  var list = insList(v);
  if (!list.length) {
    el.appendChild(
      htmlEl(
        '<div class="panel"><div class="empty"><b>' +
          (v === "lab" ? "No lab analyses yet" : "No reports yet") +
          "</b>" +
          (v === "lab"
            ? "Claude reads every draw on your Labs page, compares them and links changes to what you started or stopped."
            : "Each report covers a stretch of your log: adherence, where you are on each compound, overlaps in the stack and what to do next.") +
          '<br><br><button class="btn" id="ins-first">' +
          (v === "lab" ? "Analyse labs" : "Write my first report") +
          "</button></div></div>",
      ),
    );
    el.querySelector("#ins-first").addEventListener("click", function () {
      v === "lab" ? insLabForm() : insProtoForm();
    });
  } else {
    var wrap = htmlEl('<div class="stack" style="gap:12px"></div>');
    list.forEach(function (rep) {
      var a = insFix(rep.ai),
        n = a.recommendations.length;
      var foot =
        rep.kind === "lab"
          ? rep.stats.markers +
            ' markers · <span style="color:' +
            (rep.stats.flagged ? "var(--alert)" : "inherit") +
            '">' +
            rep.stats.flagged +
            " flagged</span>"
          : (rep.stats.pct === null ? "" : rep.stats.pct + "% adherence · ") +
            n +
            " recommendation" +
            (n === 1 ? "" : "s");
      wrap.appendChild(
        htmlEl(
          '<button class="ins-card" data-insopen="' +
            esc(rep.id) +
            '"><div class="ins-top"><div><div class="ins-per">' +
            esc(rep.kind === "lab" ? "Draw of " + fullDate(rep.end) : insRange(rep.start, rep.end)) +
            '</div><div class="tiny muted">Written ' +
            esc(fullDate(isoDate(new Date(rep.created)))) +
            "</div></div>" +
            insPill(rep.rating || a.rating, INS_RATING) +
            '</div><div class="ins-hl">' +
            esc(a.headline || "") +
            '</div><div class="ins-foot">' +
            foot +
            "</div></button>",
        ),
      );
    });
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest("[data-insopen]");
      if (b) {
        ui.insOpen = b.dataset.insopen;
        redrawPage();
      }
    });
    el.appendChild(wrap);
  }
  el.appendChild(insSetup(false));
  return el;
}

function insSetup(open) {
  var c = insCfg();
  var p = htmlEl(
    '<details class="panel ins-setup"' +
      (open ? " open" : "") +
      '><summary>AI connection and about me</summary><div class="pbody">' +
      (open
        ? '<p class="tiny muted" style="margin:0 0 12px">One-time setup. Your log goes to your own Cloudflare Worker, which passes it to Claude and sends the report back. The setup syncs to your other devices.</p>'
        : "") +
      '<div class="field"><label for="ins-url">Worker address</label><input id="ins-url" type="url" placeholder="https://protocol-ai.yourname.workers.dev" value="' +
      esc(c.url) +
      '"></div>' +
      '<div class="field"><label for="ins-key">Access key</label><input id="ins-key" type="password" autocomplete="off" value="' +
      esc(c.key) +
      '"><span class="hint">The APP_KEY you saved in the Worker.</span></div>' +
      '<div class="field"><label for="ins-ctx">About me</label><textarea id="ins-ctx" rows="5" placeholder="What Claude should always know: prescriptions, conditions, goals, anything that changes what counts as normal for you.">' +
      esc(c.context) +
      "</textarea>" +
      '<span class="hint">Sent with every report. Example: "On prescribed TRT, so low LH and FSH are expected. Goals: fat loss, joint repair."</span></div>' +
      '<div class="field"><label for="ins-model">AI model</label><select id="ins-model">' +
      INS_MODELS.map(function (m) {
        return (
          '<option value="' +
          m[0] +
          '"' +
          (m[0] === insModel() ? " selected" : "") +
          ">" +
          esc(m[1]) +
          "</option>"
        );
      }).join("") +
      '</select><span class="hint">The app already picks the flags and the rating, so the cheaper model is enough for the wording.</span></div>' +
      '<div class="field"><label>Saved compound write-ups</label><div class="row"><span class="tiny muted" id="ins-gcount"></span><button class="btn ghost sm" id="ins-gclear">Clear them</button></div>' +
      '<span class="hint">Each compound\'s "what to expect" text is written once per dose and stage, then reused. Clear them to have them written fresh.</span></div>' +
      '<div class="row"><button class="btn" id="ins-save">Save</button><button class="btn ghost" id="ins-test">Test connection</button></div></div></details>',
  );
  var save = function () {
    c.url = p.querySelector("#ins-url").value.trim();
    c.key = p.querySelector("#ins-key").value.trim();
    c.context = p.querySelector("#ins-ctx").value.trim();
    c.model = p.querySelector("#ins-model").value;
    saveData();
  };
  var gc = function () {
    var n = (appData.insGuides || []).length;
    p.querySelector("#ins-gcount").textContent = n + " saved";
    p.querySelector("#ins-gclear").disabled = !n;
  };
  gc();
  p.querySelector("#ins-gclear").addEventListener("click", function () {
    appData.insGuides = [];
    saveData();
    gc();
    toast("Saved write-ups cleared. The next report writes them fresh.");
  });
  p.querySelector("#ins-save").addEventListener("click", function () {
    save();
    toast("Saved.");
    redrawPage();
  });
  p.querySelector("#ins-test").addEventListener("click", async function (e) {
    var b = e.currentTarget;
    save();
    if (!insReady()) {
      toast("Enter the Worker address and access key first.");
      return;
    }
    b.disabled = true;
    b.textContent = "Testing…";
    try {
      await insCall("Call the ping tool with ok true.", "Ping.", INS_PING_TOOL, 50);
      toast("Connected. Claude answered.");
    } catch (x) {
      toast(x.message || String(x));
    }
    b.disabled = false;
    b.textContent = "Test connection";
  });
  return p;
}

function insProtoForm(prefill) {
  var end = (prefill && prefill.end) || todayIso(),
    len = prefill && prefill.start ? daysBetween(prefill.start, prefill.end) + 1 : 14;
  openForm(
    "New protocol report",
    '<div class="fgrid"><div class="field"><label for="ip-len">Covers</label><select id="ip-len">' +
      [
        [7, "One week"],
        [14, "Two weeks"],
        [28, "Four weeks"],
      ]
        .map(function (o) {
          return (
            '<option value="' + o[0] + '"' + (o[0] === len ? " selected" : "") + ">" + o[1] + "</option>"
          );
        })
        .join("") +
      "</select></div>" +
      '<div class="field"><label for="ip-end">Ending on</label><input id="ip-end" type="date" max="' +
      todayIso() +
      '" value="' +
      esc(end) +
      '"></div></div>' +
      '<p class="tiny muted" id="ip-prev" style="margin:0"></p>',
    '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="ip-go">' +
      (prefill ? "Write it again" : "Write report") +
      "</button>",
  );
  var m = qs("#modal");
  var per = function () {
    var e2 = m.querySelector("#ip-end").value || todayIso();
    if (e2 > todayIso()) e2 = todayIso();
    return { start: addDays(e2, -(+m.querySelector("#ip-len").value - 1)), end: e2 };
  };
  var show = function () {
    var p = per(),
      S = insStats(p.start, p.end);
    m.querySelector("#ip-prev").textContent =
      insRange(p.start, p.end) +
      " · " +
      S.rows.length +
      " protocol" +
      (S.rows.length === 1 ? "" : "s") +
      (S.pct === null ? "" : " · " + S.pct + "% of doses logged so far");
  };
  m.querySelectorAll("select,input").forEach(function (x) {
    x.addEventListener("input", show);
  });
  show();
  m.querySelector("#ip-go").addEventListener("click", function (e) {
    var p = per();
    insGo(e.currentTarget, function () {
      return insRunProtocol(p.start, p.end, prefill && prefill.id);
    });
  });
}

function insLabForm(prefill) {
  var draws = labDraws();
  if (!draws.length) {
    toast("No lab draws yet. Add your labs on the Labs page first.");
    return;
  }
  var cur = (prefill && prefill.drawId) || draws[draws.length - 1].id;
  openForm(
    "Lab analysis",
    '<div class="field"><label for="il-draw">Focus on the draw of</label><select id="il-draw">' +
      draws
        .slice()
        .reverse()
        .map(function (x) {
          return (
            '<option value="' +
            esc(x.id) +
            '"' +
            (x.id === cur ? " selected" : "") +
            ">" +
            esc(fullDate(x.date)) +
            (x.label ? " · " + esc(x.label) : "") +
            "</option>"
          );
        })
        .join("") +
      "</select>" +
      '<span class="hint">Claude compares it with up to seven earlier draws and your start and stop dates.</span></div>',
    '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="il-go">' +
      (prefill ? "Analyse again" : "Analyse") +
      "</button>",
  );
  var m = qs("#modal");
  m.querySelector("#il-go").addEventListener("click", function (e) {
    var id = m.querySelector("#il-draw").value;
    insGo(e.currentTarget, function () {
      return insRunLabs(id, prefill && prefill.id);
    });
  });
}

function insRecs(list) {
  if (!list || !list.length) return "";
  return (
    '<div class="panel"><h2>Recommendations</h2><div class="pbody stack" style="gap:10px">' +
    list
      .map(function (x) {
        return (
          '<div class="ins-rec" data-p="' +
          esc(x.priority || "") +
          '"><div class="spread"><b>' +
          esc(x.title) +
          "</b>" +
          (x.priority === "high" ? '<span class="pill late">Priority</span>' : "") +
          "</div>" +
          '<p class="muted" style="margin:4px 0 6px">' +
          esc(x.why) +
          '</p><p style="margin:0">' +
          esc(x.action) +
          "</p></div>"
        );
      })
      .join("") +
    "</div></div>"
  );
}
function insNotes(title, list) {
  if (!list || !list.length) return "";
  return (
    '<div class="panel"><h2>' +
    esc(title) +
    '</h2><div class="pbody stack" style="gap:10px">' +
    list
      .map(function (x) {
        return typeof x === "string"
          ? '<p style="margin:0">' + esc(x) + "</p>"
          : "<div><b>" +
              esc(x.title) +
              '</b><p class="muted" style="margin:3px 0 0">' +
              esc(x.detail) +
              "</p></div>";
      })
      .join("") +
    "</div></div>"
  );
}

/* Claude sometimes sends a list as text. Turn every list field back into a real list. */
function insArr(x) {
  if (typeof x === "string") {
    var t = x.trim();
    if (!t) return [];
    try {
      x = JSON.parse(t);
    } catch (e) {
      return [t];
    }
  }
  if (x && !Array.isArray(x) && typeof x === "object") return [x];
  return Array.isArray(x) ? x : [];
}
function insFix(a) {
  if (typeof a === "string") {
    try {
      a = JSON.parse(a);
    } catch (e) {
      a = { summary: a };
    }
  }
  a = Object.assign({}, a || {});
  [
    "flag_notes",
    "compounds",
    "compound_guides",
    "interactions",
    "lab_notes",
    "recommendations",
    "findings",
    "observations",
    "clinician_questions",
  ].forEach(function (k) {
    a[k] = insArr(a[k]);
  });
  a.compounds = a.compounds.map(function (c) {
    c = typeof c === "object" && c ? Object.assign({}, c) : { name: String(c) };
    c.watch = insArr(c.watch);
    return c;
  });
  ["recommendations", "findings", "observations", "interactions"].forEach(function (k) {
    a[k] = a[k].map(function (x) {
      return typeof x === "object" && x
        ? x
        : { title: String(x), detail: "", why: "", action: String(x), test: String(x) };
    });
  });
  ["headline", "summary"].forEach(function (k) {
    if (a[k] != null && typeof a[k] !== "string") a[k] = String(a[k]);
  });
  return a;
}