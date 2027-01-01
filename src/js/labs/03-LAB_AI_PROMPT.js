

/* ---------- import / export ---------- */
/* ---------- import: file, paste from AI, how-to page ---------- */
var LAB_AI_PROMPT = [
  "I am attaching my blood test reports. Turn every result into JSON for my lab tracker app. Follow these rules exactly.",
  "",
  "Reply with the JSON only, in one code block, with nothing before or after it. Do not shorten it or leave tests out because it is long.",
  "",
  "Use this shape:",
  "{",
  '  "format": "korah-labs",',
  '  "version": 1,',
  '  "tests": [',
  '    {"id": "lab-ldl-cholesterol", "name": "LDL Cholesterol", "key": "ldl", "group": "Lipids", "unit": "mmol/L", "range": "<3.5", "lo": null, "hi": 3.5, "tlo": null, "thi": null, "desc": "Cholesterol carried in LDL particles.", "calc": true, "notes": "", "order": 1}',
  "  ],",
  '  "draws": [',
  '    {"id": "draw-2026-05-14", "date": "2026-05-14", "time": "08:30", "label": "", "fasted": "", "workout": "", "weight": "", "statin": "", "notes": "", "results": {"lab-ldl-cholesterol": "2.9"}}',
  "  ],",
  '  "unreadable": []',
  "}",
  "",
  "Rules:",
  '1. One entry in "tests" for each different test across all the reports. Use the test name exactly as the report prints it. A test that appears on several reports is still one entry.',
  '2. Test "id": "lab-" followed by the name in lower case, letters and numbers only, words joined by single hyphens. "Hemoglobin A1c" becomes "lab-hemoglobin-a1c".',
  '3. "group": the section heading the test sits under on the report (for example Lipids, Liver, Kidney, Hormones). If there is none, use "Other".',
  '4. "unit" and "range": exactly as printed. Do not convert units.',
  '5. "lo" and "hi": the low and high numbers of the reference range, as plain numbers. Use null for a side with no limit ("<3.5" means lo null, hi 3.5). If no range is printed, both are null.',
  '6. "tlo" and "thi": always null. Do not make up target values.',
  '7. "desc": one short plain-language sentence on what the test measures. No advice and no comment on my results.',
  '8. "calc": true only if the report marks the value as calculated (for example calculated LDL, eGFR, ratios). Otherwise false.',
  '9. "order": 1, 2, 3 and so on, in the order the tests appear on the most recent report.',
  '10. One entry in "draws" for each date blood was collected. "date" as YYYY-MM-DD. "time" as 24-hour HH:MM if the collection time is printed, otherwise "". Draw "id": "draw-" followed by the date; if two draws share a date, add "-2", "-3".',
  '11. "results": the keys are test ids and the values are the result exactly as printed, as text ("5.4", "<0.1", ">90"). Leave out any test not done that day. Never guess a value.',
  '12. "fasted": "yes" or "no" only if the report says so, otherwise "". Leave "workout", "weight", "statin" and "notes" as "".',
  '13. "label": the panel name or ordering clinic if printed, otherwise "". Do not put my name, health card number, date of birth or address anywhere.',
  '14. If you cannot read a value clearly, leave it out of "results" and add a line to "unreadable", such as "2026-05-14 Ferritin".',
  '15. Before you answer, check every value in "results" against the report a second time.',
  '16. "key": if the test is one of these, put the matching word, otherwise "": ' +
    LAB_CONV_KEYS.join(", ") +
    '. Match by what the test is, not how it is spelled ("Testosterone, Total" is testosterone_total; "Free Testosterone" is testosterone_free; "LDL Cholesterol, calculated" is ldl). Only the key; do not convert anything.',
].join("\n");

function labStr(v) {
  return v === null || v === undefined ? "" : String(v).trim();
}
function labNumOrNull(v) {
  if (v === null || v === undefined || v === "") return null;
  var n = parseFloat(
    String(v)
      .replace(/[<>≤≥\s]/g, "")
      .replace(/(\d),(?=\d{3}(?!\d))/g, "$1"),
  );
  return isFinite(n) ? n : null;
}
function labSlug(name) {
  return (
    "lab-" +
    String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  );
}

/* Pull the JSON out of whatever was pasted: code fences, a sentence before or after, all fine. */
function labParse(txt) {
  var s = String(txt || ""),
    a = s.indexOf("{"),
    b = s.lastIndexOf("}");
  if (a < 0)
    return { err: "No lab data found. Copy the whole reply from the AI app, starting at the first {." };
  var j;
  try {
    if (b <= a) throw 0;
    j = JSON.parse(s.slice(a, b + 1));
  } catch (x) {
    return {
      err: "That text could not be read. It may have been cut off. Copy the whole reply again, or ask the AI to send it again.",
    };
  }
  if (!j || !Array.isArray(j.tests))
    return {
      err: "That is not a labs import. Make sure the AI was given the instructions from the Labs how-to page.",
    };
  return { j: j };
}

/* Merge an import into the log. Nothing already here is deleted. On a test you already have,
   the lab's own facts (name, section, units, range) are updated, but your description, notes and
   targets are kept. On a draw you already have, results are added or updated one by one.
   b113: a test that arrives in another kind of unit (mg/dL for one kept in mmol/L) becomes a test of its own,
   "Glucose (mg/dL)". Before, the new unit and range were put on the old results too. */
function labApply(j) {
  labUndoSave();
  appData.labTests = appData.labTests || [];
  appData.labDraws = appData.labDraws || [];
  appData.metrics = appData.metrics || [];
  var nt = 0,
    ut = 0,
    nd = 0,
    ud = 0,
    nr = 0,
    nm = 0,
    skipped = 0,
    bad = 0;
  var maxOrder = appData.labTests.reduce(function (a, x) {
    return Math.max(a, x.order || 0);
  }, 0);
  var moved = {},
    split = [];
  j.tests.forEach(function (t0) {
    if (!t0) {
      bad++;
      return;
    }
    var name = labStr(t0.name),
      id = labStr(t0.id) || (name ? labSlug(name) : "");
    if (!id || !name) {
      bad++;
      return;
    }
    var inc = {
      id: id,
      name: name,
      key: LAB_CONV_KEYS.indexOf(labStr(t0.key)) >= 0 ? labStr(t0.key) : "",
      group: labStr(t0.group) || "Other",
      unit: labStr(t0.unit),
      range: labStr(t0.range),
      lo: labNumOrNull(t0.lo),
      hi: labNumOrNull(t0.hi),
      tlo: labNumOrNull(t0.tlo),
      thi: labNumOrNull(t0.thi),
      desc: labStr(t0.desc),
      calc: t0.calc === true || t0.calc === "true",
      notes: labStr(t0.notes),
      order: labNumOrNull(t0.order),
    };
    var ix = appData.labTests.findIndex(function (x) {
      return x.id === id;
    });
    if (ix >= 0 && labUnitsDiffer(labUnit(appData.labTests[ix]), labUnit(inc))) {
      moved[id] = inc.id = id + "-" + labUnit(inc).toLowerCase().replace(/[µμ]/g, "u").replace(/%/g, "pct").replace(/[^a-z0-9]+/g, "-");
      inc.name = name + " (" + labUnit(inc) + ")";
      split.push(inc.name);
      // the new name hides which test it is, so the unit conversion goes by the key
      if (!inc.key) inc.key = (labConvEntry(appData.labTests[ix]) || { key: "" }).key;
      ix = appData.labTests.findIndex(function (x) {
        return x.id === inc.id;
      });
    }
    if (ix < 0) {
      inc.order = maxOrder + (inc.order === null ? nt + 1 : inc.order);
      appData.labTests.push(inc);
      nt++;
    } else {
      var ex = appData.labTests[ix],
        mg = Object.assign({}, ex);
      ["name", "group", "unit", "range"].forEach(function (k) {
        if (inc[k]) mg[k] = inc[k];
      });
      ["lo", "hi"].forEach(function (k) {
        if (inc[k] !== null) mg[k] = inc[k];
      });
      if (inc.calc) mg.calc = true;
      if (inc.key) mg.key = inc.key;
      if (!labStr(ex.desc) && inc.desc) mg.desc = inc.desc;
      if (!labStr(ex.notes) && inc.notes) mg.notes = inc.notes;
      ["tlo", "thi"].forEach(function (k) {
        if (!labNumOk(ex[k]) && inc[k] !== null) mg[k] = inc[k];
      });
      appData.labTests[ix] = mg;
      ut++;
    }
  });
  var known = {};
  appData.labTests.forEach(function (t) {
    known[t.id] = 1;
  });
  var orphan = 0;
  (j.draws || []).forEach(function (r0) {
    if (!r0) {
      bad++;
      return;
    }
    var date = labStr(r0.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      bad++;
      return;
    }
    var id = labStr(r0.id) || "draw-" + date;
    var res = {};
    Object.keys(r0.results || {}).forEach(function (k0) {
      var v = labStr(r0.results[k0]),
        k = moved[k0] || k0;
      if (!v) return;
      res[k] = v;
      nr++;
      if (!known[k]) orphan++;
    });
    var flds = {
      date: date,
      time: labStr(r0.time),
      label: labStr(r0.label),
      fasted: /^(yes|no)$/.test(labStr(r0.fasted)) ? labStr(r0.fasted) : "",
      workout: /^(yes|no)$/.test(labStr(r0.workout)) ? labStr(r0.workout) : "",
      weight: labStr(r0.weight),
      statin: labStr(r0.statin),
      notes: labStr(r0.notes),
    };
    var ix = appData.labDraws.findIndex(function (x) {
      return x.id === id;
    });
    if (ix < 0) {
      appData.labDraws.push(Object.assign({ id: id }, flds, { results: res }));
      nd++;
    } else {
      var ex = appData.labDraws[ix],
        mg = Object.assign({}, ex);
      Object.keys(flds).forEach(function (k) {
        if (flds[k]) mg[k] = flds[k];
      });
      mg.results = Object.assign({}, ex.results || {}, res);
      appData.labDraws[ix] = mg;
      ud++;
    }
  });
  var haveDates = {},
    haveIds = {};
  appData.metrics.forEach(function (m) {
    if (!/^home-/.test(m.id || "")) haveDates[m.date] = 1;
    haveIds[m.id] = 1;
  });
  (j.metrics || []).forEach(function (m) {
    if (!m || !m.id) return;
    if (haveIds[m.id] || haveDates[m.date]) {
      skipped++;
      return;
    }
    appData.metrics.push(m);
    nm++;
  });
  if (nm) appData.settings.trackWeight = true;
  saveData();
  ui.labTest = null;
  ui.labHelp = false;
  redrawPage();
  var msg =
    "Imported " +
    nr +
    " result" +
    (nr === 1 ? "" : "s") +
    ". " +
    (nt ? nt + " new test" + (nt === 1 ? "" : "s") + ", " : "") +
    (ut ? ut + " updated, " : "") +
    nd +
    " new draw" +
    (nd === 1 ? "" : "s") +
    (ud ? ", " + ud + " updated" : "") +
    "." +
    (nm ? " " + nm + " home readings added to the Weight page." : "") +
    (skipped ? " " + skipped + " home readings skipped (already logged that day)." : "");
  labUndoDone(msg);
  var unread = (Array.isArray(j.unreadable) ? j.unreadable : []).map(labStr).filter(Boolean);
  var warn = [];
  if (bad)
    warn.push(
      bad + " entr" + (bad === 1 ? "y was" : "ies were") + " skipped because a name or date was missing.",
    );
  if (orphan)
    warn.push(
      orphan +
        " result" +
        (orphan === 1 ? " points" : "s point") +
        " to a test that is not in the list, so " +
        (orphan === 1 ? "it does" : "they do") +
        " not show. Ask the AI to send the whole answer again.",
    );
  if (split.length)
    warn.push(
      "Came in a different unit from your earlier results, so kept as " +
        (split.length === 1 ? "a separate test" : "separate tests") +
        ": " +
        split.join(", ") +
        ".",
    );
  if (unread.length || warn.length) {
    openForm(
      "Imported, with a few things to check",
      '<p style="margin:0 0 12px">' +
        esc(msg) +
        "</p>" +
        (unread.length
          ? '<p style="margin:0 0 6px"><b>The AI could not read these clearly, so they were left out.</b> Type them in yourself with <b>Edit</b> on that draw (Draws view):</p><ul style="margin:0 0 12px;padding-left:20px">' +
            unread
              .map(function (x) {
                return "<li>" + esc(x) + "</li>";
              })
              .join("") +
            "</ul>"
          : "") +
        warn
          .map(function (x) {
            return '<p class="tiny" style="margin:0 0 8px;color:var(--due)">' + esc(x) + "</p>";
          })
          .join(""),
      '<button class="btn ghost" id="li-undo">Undo this import</button><button class="btn" data-close>OK</button>',
    );
    qs("#li-undo").addEventListener("click", labUndoForm);
  } else toast(msg + " Check a few against your reports. Undo last import is at the bottom of Labs.");
}

var LAB_NOT_JSON =
  "That is a lab report, not the AI's file. This page can't read PDFs, spreadsheets, Word files or photos. Tap \u201cHow to fill this in with an AI app\u201d on the Labs page.";

function labImportInfo(file) {
  openForm(
    "Import AI file (.json)",
    '<p style="margin:0 0 10px"><b>This button only takes one kind of file:</b> a file ending in <span class="mono">.json</span> that an AI app made from your lab reports (usually called <span class="mono">labs-import.json</span>).</p>' +
      '<p style="margin:0 0 10px"><b>It can\'t open your lab reports themselves.</b> PDFs, Excel or Numbers spreadsheets, Word files and photos show up greyed out in the file window, and the Upload or Open button stays grey. That is normal. Nothing is wrong with your files or your computer.</p>' +
      '<p style="margin:0 0 6px"><b>To get your lab reports in:</b></p>' +
      '<ol style="margin:0 0 10px;padding-left:20px">' +
      "<li>Open an AI chat app such as Claude, ChatGPT or Gemini.</li>" +
      "<li>Attach your lab report files and paste the instructions from <b>Show me how</b> below.</li>" +
      "<li>Copy the AI's reply and use <b>Paste from AI</b> on the Labs page. That is the easiest way. No file needed.</li>" +
      "</ol>" +
      '<p class="tiny muted" style="margin:0">Only use <b>Choose my .json file</b> if the AI gave you a file to download instead of text and you saved it to your computer or phone.</p>',
    '<button class="btn ghost" id="li-help">Show me how</button><button class="btn" id="li-pick">Choose my .json file</button>',
  );
  var m = qs("#modal");
  m.querySelector("#li-help").addEventListener("click", function () {
    closeForm();
    ui.tab = "labs";
    ui.labTest = null;
    ui.labHelp = true;
    redrawPage();
  });
  m.querySelector("#li-pick").addEventListener("click", function () {
    closeForm();
    file.click();
  });
}

function labImport(e) {
  var f = e.target.files[0];
  if (!f) return;
  if (/\.(pdf|xlsx?|xlsm|csv|numbers|docx?|pages|odt|ods|jpe?g|png|heic|gif|webp|txt)$/i.test(f.name || "")) {
    e.target.value = "";
    toast(LAB_NOT_JSON);
    return;
  }
  var rd = new FileReader();
  rd.onload = function () {
    var head = String(rd.result || "").slice(0, 8);
    if (/^%PDF|^PK/.test(head)) {
      toast(LAB_NOT_JSON);
      return;
    }
    var p = labParse(rd.result);
    if (p.err) {
      toast(p.err);
      return;
    }
    labApply(p.j);
  };
  rd.readAsText(f);
  e.target.value = "";
}

function labPasteForm() {
  openForm(
    "Paste from AI",
    '<p class="tiny muted" style="margin:0 0 10px">Paste the whole reply from the AI app, then press Import. It is fine if the paste includes the AI\'s own words before or after the data.</p>' +
      '<div class="field"><label for="lp-t">AI reply</label><textarea id="lp-t" spellcheck="false" autocapitalize="off" autocomplete="off" style="min-height:220px;font-family:var(--mono);font-size:12px" placeholder="{ &quot;format&quot;: &quot;korah-labs&quot;, …"></textarea></div>' +
      '<p class="tiny muted" style="margin:0">Importing adds to what is here. It never deletes a test or a draw, and it keeps your own targets and notes.</p>',
    '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="lp-go">Import</button>',
  );
  var m = qs("#modal");
  m.querySelector("#lp-go").addEventListener("click", function () {
    var p = labParse(m.querySelector("#lp-t").value);
    if (p.err) {
      toast(p.err);
      return;
    }
    closeForm();
    labApply(p.j);
  });
}

async function labCopyPrompt(btn) {
  var ok = false;
  try {
    await navigator.clipboard.writeText(LAB_AI_PROMPT);
    ok = true;
  } catch (x) {}
  if (!ok) {
    var ta = document.createElement("textarea");
    ta.value = LAB_AI_PROMPT;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    try {
      ok = document.execCommand("copy");
    } catch (x) {}
    ta.remove();
  }
  if (ok) {
    if (btn) {
      btn.textContent = "Copied ✓";
      setTimeout(function () {
        btn.textContent = "Copy the instructions";
      }, 2500);
    }
    toast("Instructions copied. Paste them into the AI chat.");
  } else {
    toast('Could not copy. Open "See the instructions" below and copy the text by hand.');
  }
}

function labHelpView() {
  var synced = typeof SYNC_HERE !== "undefined" && SYNC_HERE;
  var el = htmlEl('<div class="stack lab-root howto-wrap"></div>');
  el.appendChild(
    htmlEl(
      '<div class="head"><div><button class="btn ghost sm" id="lh-back" style="margin-bottom:8px">‹ Labs</button><h1>Fill in your labs with AI</h1>' +
        "<p>An AI chat app can read your lab reports and turn every result into text this page understands. You paste it in once and your whole history appears, charted. It saves typing in every number.</p></div></div>",
    ),
  );
  el.querySelector("#lh-back").addEventListener("click", function () {
    ui.labHelp = false;
    redrawPage();
  });

  el.appendChild(
    htmlEl(
      '<div class="panel howto"><h2>What you need</h2><div class="pbody"><ul>' +
        "<li><b>Your lab reports.</b> PDFs from your lab's patient portal work best. Clear, flat photos of paper reports also work.</li>" +
        "<li><b>An AI chat app that can read files</b>, such as Claude, ChatGPT or Gemini, on your phone or computer. The free versions handle a few reports at a time.</li>" +
        "</ul>" +
        '<div class="note"><span>ⓘ</span><span><b>Your lab reports don\'t go straight into this page.</b> It can\'t read PDFs, Excel spreadsheets, Word files or photos, which is why they look greyed out if you try <b>Import AI file</b>. The AI app reads your reports for you and turns them into text this page understands. Follow the steps below.</span></div>' +
        "</div></div>",
    ),
  );

  var steps = htmlEl(
    '<div class="panel howto"><h2>Step by step</h2><div class="pbody">' +
      "<p><b>1. Copy the instructions.</b> They tell the AI exactly how to lay out your results so this page can read them.</p>" +
      '<p><button class="btn" id="lh-copy">Copy the instructions</button></p>' +
      '<details class="batch" style="margin:0 0 14px"><summary>See the instructions</summary><div><pre class="lab-pre" id="lh-pre"></pre></div></details>' +
      "<p><b>2. Start a new chat in the AI app.</b> Attach your reports with the paperclip or <b>+</b> button. Then paste the instructions into the message box and send.</p>" +
      '<p><b>3. Copy the AI\'s reply.</b> It is a block of text that starts with <span class="mono">{</span>. Most apps put a <b>Copy</b> button on the block. If yours does not, press and hold (or select) the whole block and copy it.</p>' +
      "<p><b>4. Paste it here.</b> Come back to <b>Labs</b>, tap <b>Paste from AI</b>, paste, and tap <b>Import</b>.</p>" +
      "<p><b>5. Check it.</b> Open a few tests and compare them with your reports. AI can misread a number, especially from a photo. Fix a wrong value with <b>Edit</b> on that draw (Draws view).</p>" +
      '<div class="note"><span>ⓘ</span><span><b>If the AI gives you a file instead of text</b> (usually called <span class="mono">labs-import.json</span>): click it to download it, so it lands in your Downloads folder. Then on the Labs page tap <b>Import AI file (.json)</b>, then <b>Choose my .json file</b>, open <b>Downloads</b>, click the .json file and press <b>Upload</b> or <b>Open</b>. If you would rather not deal with files, ask the AI: <i>"Show it as text instead of a file"</i>, then use <b>Paste from AI</b>.</span></div>' +
      "</div></div>",
  );
  steps.querySelector("#lh-pre").textContent = LAB_AI_PROMPT;
  steps.querySelector("#lh-copy").addEventListener("click", function (e) {
    labCopyPrompt(e.currentTarget);
  });
  el.appendChild(steps);

  el.appendChild(
    htmlEl(
      '<div class="panel howto"><h2>Adding results later</h2><div class="pbody"><ul>' +
        "<li>When new bloodwork comes back, start a <b>new</b> chat, paste the same instructions and attach only the new report. Then Paste from AI as before.</li>" +
        "<li>Importing adds to what is here. It never deletes anything, and it keeps the targets and notes you set yourself.</li>" +
        "<li>New results line up with the tests you already have because the test names are the same. If a test ever shows up twice because a lab spelled it differently, type the result into the original with <b>Edit</b> on the draw, then delete the extra test.</li>" +
        "</ul></div></div>",
    ),
  );

  el.appendChild(
    htmlEl(
      '<div class="panel howto"><h2>If something goes wrong</h2><div class="pbody"><ul>' +
        "<li><b>The AI stops partway or says the answer is too long:</b> send fewer reports at a time and import each answer. They add together.</li>" +
        '<li><b>"That text could not be read":</b> part of the reply was not copied. Copy the whole block again, or ask the AI to send it again.</li>' +
        "<li><b>The AI says it could not read some values:</b> after importing, a list shows which ones. Type them in yourself.</li>" +
        '<li><b>The AI answers in words, not data:</b> paste the instructions again and say "Reply with the JSON only."</li>' +
        "</ul></div></div>",
    ),
  );

  el.appendChild(
    htmlEl(
      '<div class="panel howto"><h2>Your privacy</h2><div class="pbody">' +
        "<p>Your reports go to the company that runs the AI app you choose. Before you upload, you can cover or crop out your name, health card number and address; the AI does not need them. Check that app's settings for whether your chats are used to train it.</p>" +
        "<p>Inside this app your labs are stored on this device with the rest of your log" +
        (synced
          ? ", and if you turn on sync they are scrambled with your passphrase before they leave it"
          : "") +
        ".</p>" +
        '<p class="tiny muted">This page is a log, not medical advice. The ranges come from your own lab reports; your doctor interprets them.</p>' +
        "</div></div>",
    ),
  );
  return el;
}

document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-labhelp]");
  if (b) {
    e.preventDefault();
    ui.tab = "labs";
    ui.labTest = null;
    ui.labHelp = true;
    redrawPage();
  }
});

function labCsv() {
  var draws = labDraws(),
    tests = labTests();
  var rows = [
    ["Section", "Test", "Units", "Range"].concat(
      draws.map(function (x) {
        return x.date + (x.time ? " " + x.time : "");
      }),
    ),
  ];
  rows.push(
    ["", "Worked out before", "", ""].concat(
      draws.map(function (x) {
        return x.workout;
      }),
    ),
  );
  rows.push(
    ["", "Fasted", "", ""].concat(
      draws.map(function (x) {
        return x.fasted;
      }),
    ),
  );
  rows.push(
    ["", "Body weight", "lb", ""].concat(
      draws.map(function (x) {
        return x.weight;
      }),
    ),
  );
  rows.push(
    ["", COMMUNITY ? "Medications at the time" : "Statin / ezetimibe", "", ""].concat(
      draws.map(function (x) {
        return x.statin;
      }),
    ),
  );
  tests.forEach(function (t) {
    rows.push(
      [t.group, t.name, t.unit, t.range].concat(
        draws.map(function (x) {
          return (x.results || {})[t.id] || "";
        }),
      ),
    );
  });
  var csv =
    "﻿" +
    rows
      .map(function (r0) {
        return r0
          .map(function (c) {
            return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"';
          })
          .join(",");
      })
      .join("\n");
  download("labs-" + todayIso() + ".csv", new Blob([csv], { type: "text/csv" }));
  toast("Spreadsheet downloaded.");
}