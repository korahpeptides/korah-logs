/* ---------- saving ---------- */
function woCleanEx(list, needDone) {
  return list
    .map(function (x) {
      var o = {
        n: x.n,
        rest: x.rest == null ? 60 : x.rest,
        sets: x.sets
          .filter(function (s) {
            return !needDone || s.done;
          })
          .map(function (s) {
            var c = {};
            ["w", "r", "d", "s", "t"].forEach(function (k) {
              if (s[k] != null && s[k] !== "") c[k] = s[k];
            });
            return c;
          }),
      };
      if ((x.note || "").trim()) o.note = x.note.trim();
      return o;
    })
    .filter(function (x) {
      return x.sets.length;
    });
}
function woShape(list) {
  return JSON.stringify(
    list.map(function (x) {
      return [x.n, x.sets.length, x.rest == null ? 60 : x.rest];
    }),
  );
}
function woFinishForm() {
  var L = woLive(),
    ex = woCleanEx(L.ex, true),
    left = woSetCount(L) - woSetCount({ ex: ex }),
    mins = Math.max(1, Math.round((Date.now() - L.t0) / 6e4)),
    rt = (appData.woRoutines || []).find(function (x) {
      return x.id === L.routineId;
    });
  if (!ex.length) return toast("Tick at least one set first, or use Discard workout at the bottom.");
  var changed = rt && woShape(L.ex) !== woShape(rt.ex);
  openForm(
    "Finish workout",
    '<div class="lab-counts" style="margin:0 0 14px"><span><b>' + woSetCount({ ex: ex }) + "</b> sets</span><span><b>" + fmt(woVolume({ ex: ex }), 0) + "</b> lbs</span></div>" +
      (left ? '<div class="note warn" style="margin-bottom:12px">' + left + " set" + (left === 1 ? " is" : "s are") + " not ticked and will be left out.</div>" : "") +
      '<div class="fgrid"><div class="field"><label for="wf-t">Name</label><input id="wf-t" value="' + esc(L.title) + '"></div><div class="field"><label for="wf-m">Minutes</label><input id="wf-m" inputmode="numeric" value="' + mins + '"></div></div>' +
      '<div class="field"><label for="wf-n">Notes</label><textarea id="wf-n">' + esc(L.notes || "") + "</textarea></div>" +
      (changed ? '<label class="check"><input type="checkbox" id="wf-r"><span>Also change the routine “' + esc(rt.name) + "” to match today's exercises, sets and rest times</span></label>" : ""),
    '<button class="btn ghost" data-close>Keep going</button><button class="btn" id="wf-save">Save workout</button>',
  );
  qs("#wf-save").addEventListener("click", function () {
    var m = woNum(qs("#wf-m").value) || mins,
      up = qs("#wf-r"),
      w = { id: newId(), title: qs("#wf-t").value.trim() || "Workout", start: L.start, end: localDateTime(new Date(new Date(L.start).getTime() + m * 6e4)), ex: ex };
    if (qs("#wf-n").value.trim()) w.notes = qs("#wf-n").value.trim();
    if (up && up.checked) rt.ex = woCleanEx(L.ex, false);
    appData.workouts.push(w);
    saveData();
    woRestStop();
    woLiveSave(null);
    closeForm();
    ui.woOpen = w.id;
    redrawPage();
    toast("Workout saved.");
  });
}
function woEditWorkout(w) {
  ui.woEdit = { mode: "edit", id: w.id, title: w.title, start: w.start, min: woMins(w), ex: woCopyEx(w.ex) };
  ui.woEdit.was = JSON.stringify(ui.woEdit.ex) + ui.woEdit.title;
  redrawPage();
}
function woSaveEdit() {
  var E = ui.woEdit,
    w = appData.workouts.find(function (x) {
      return x.id === E.id;
    }),
    ex = woCleanEx(E.ex, false).map(function (x) {
      x.sets = x.sets.filter(function (s) {
        return s.w != null || s.r != null || s.d != null || s.s != null;
      });
      return x;
    }).filter(function (x) { return x.sets.length; });
  if (!w) return toast("That workout was deleted.");
  if (!ex.length) return toast("A workout needs at least one set. To remove it, use Delete on its page.");
  w.title = E.title.trim() || "Workout";
  w.start = E.start;
  w.end = localDateTime(new Date(new Date(E.start).getTime() + (woNum(E.min) || 0) * 6e4));
  w.ex = ex;
  saveData();
  ui.woEdit = null;
  ui.woOpen = w.id;
  redrawPage();
  toast("Saved.");
}
function woEditRoutine(rt, ex, title) {
  ui.woEdit = { mode: "routine", id: rt ? rt.id : "", title: rt ? rt.name : title || "", ex: woCopyEx(rt ? rt.ex : ex || []) };
  ui.woEdit.was = JSON.stringify(ui.woEdit.ex) + ui.woEdit.title;
  redrawPage();
}
function woSaveRoutine() {
  var E = ui.woEdit,
    ex = woCleanEx(E.ex, false),
    name = E.title.trim();
  if (!name) return toast("Give the routine a name.");
  if (!ex.length) return toast("Add at least one exercise.");
  var rt = appData.woRoutines.find(function (x) {
    return x.id === E.id;
  });
  if (rt) {
    rt.name = name;
    rt.ex = ex;
  } else appData.woRoutines.push({ id: newId(), name: name, order: appData.woRoutines.length, ex: ex });
  saveData();
  ui.woEdit = null;
  ui.woOpen = null;
  ui.woView = "routines";
  redrawPage();
  toast("Routine saved.");
}

/* ---------- choosing and adding exercises ---------- */
function woFilterBar(id) {
  return (
    '<div class="wo-filter"><input type="search" id="' + id + '-q" placeholder="Search exercises" aria-label="Search exercises"><select id="' + id + '-m" aria-label="Muscle"><option value="">All muscles</option>' +
    WO_MUSCLES.map(function (x) { return "<option>" + x + "</option>"; }).join("") + '</select><select id="' + id + '-e" aria-label="Equipment"><option value="">All equipment</option>' +
    WO_EQUIP.map(function (x) { return "<option>" + x + "</option>"; }).join("") + "</select></div>"
  );
}
function woWireList(root, id, pick) {
  var box = root.querySelector("#" + id + "-list"),
    q = root.querySelector("#" + id + "-q"),
    m = root.querySelector("#" + id + "-m"),
    eq = root.querySelector("#" + id + "-e"),
    count = {};
  (appData.workouts || []).forEach(function (w) {
    (w.ex || []).forEach(function (x) {
      count[x.n] = (count[x.n] || 0) + 1;
    });
  });
  function draw() {
    var words = q.value.trim().toLowerCase().split(/\s+/),
      list = woAllExercises().filter(function (x) {
        var n = x.name.toLowerCase();
        return (!m.value || x.muscle === m.value) && (!eq.value || x.equip === eq.value) && words.every(function (w) { return n.indexOf(w) >= 0; });
      });
    // the ones already used come first, most used at the top
    list.sort(function (a, b) {
      return (count[b.name] || 0) - (count[a.name] || 0) || a.name.localeCompare(b.name);
    });
    box.innerHTML = list.length
      ? list
          .map(function (x) {
            return '<button class="listrow" data-ex="' + esc(x.name) + '"><span><span class="lname">' + esc(x.name) + '</span><span class="lmeta">' + esc(x.muscle) + (x.id ? " · yours" : "") + '</span></span><span class="lright tiny muted">' + (count[x.name] ? count[x.name] + "×" : "") + "</span></button>";
          })
          .join("")
      : '<div class="empty">Nothing matches. Use “New exercise” to add it.</div>';
  }
  [q, m, eq].forEach(function (x) {
    x.addEventListener("input", draw);
  });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ex]");
    b && pick(b.dataset.ex);
  });
  draw();
}
function woPicker(done) {
  openForm("Choose an exercise", woFilterBar("wp") + '<div class="wo-pick" id="wp-list"></div>', '<button class="btn ghost" data-close>Cancel</button><button class="btn ghost" id="wp-new">New exercise</button>');
  woWireList(qs("#modal"), "wp", function (name) {
    closeForm();
    done(name);
  });
  qs("#wp-new").addEventListener("click", function () {
    woOwnForm(null, done, qs("#wp-q").value.trim());
  });
}
function woOwnForm(x, done, name) {
  var o = x || { name: name || "", type: "wr", muscle: "Other", equip: "Other" },
    opts = function (list, cur) {
      return list.map(function (v) { return "<option" + (v === cur ? " selected" : "") + ">" + v + "</option>"; }).join("");
    };
  openForm(
    x ? "Edit exercise" : "New exercise",
    '<div class="field"><label for="we-n">Name</label><input id="we-n" value="' + esc(o.name) + '"></div><div class="field"><label for="we-t">What you record</label><select id="we-t">' +
      Object.keys(WO_TYPES).map(function (k) { return '<option value="' + k + '"' + (k === o.type ? " selected" : "") + ">" + WO_TYPES[k] + "</option>"; }).join("") +
      '</select></div><div class="fgrid"><div class="field"><label for="we-m">Main muscle</label><select id="we-m">' + opts(WO_MUSCLES, o.muscle) + '</select></div><div class="field"><label for="we-e">Equipment</label><select id="we-e">' + opts(WO_EQUIP, o.equip) + "</select></div></div>",
    '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="we-save">Save exercise</button>',
  );
  qs("#we-save").addEventListener("click", function () {
    var n = qs("#we-n").value.trim();
    if (!n) return toast("Give the exercise a name.");
    if (n.toLowerCase() !== o.name.toLowerCase() || !x) {
      if (woAllExercises().some(function (y) { return y !== x && y.name.toLowerCase() === n.toLowerCase(); })) return toast("You already have an exercise with that name.");
    }
    var rec = x || { id: newId() },
      old = rec.name;
    rec.name = n;
    rec.type = qs("#we-t").value;
    rec.muscle = qs("#we-m").value;
    rec.equip = qs("#we-e").value;
    if (!x) appData.woExercises.push(rec);
    else if (old !== n) {
      // history and routines point at exercises by name
      var L = woLive();
      appData.workouts.concat(appData.woRoutines, L ? [L] : []).forEach(function (w) {
        (w.ex || []).forEach(function (y) {
          if (y.n === old) y.n = n;
        });
      });
      L && woLiveSave(L);
      var bars = appData.settings.woBars;
      if (bars && bars[old] != null) {
        bars[n] = bars[old];
        delete bars[old];
      }
    }
    saveData();
    closeForm();
    done ? done(n) : redrawPage(1);
  });
}
// one exercise: every past session
function woExerciseForm(name) {
  var x = woExercise(name),
    s = woSessions(name);
  openForm(
    name,
    '<p class="muted" style="margin-top:0">' + esc(x.muscle) + " · " + esc(x.equip === "None" ? "No equipment" : x.equip) + " · done " + s.length + " time" + (s.length === 1 ? "" : "s") + "</p>" +
      (s.length
        ? s
            .slice(0, 40)
            .map(function (h) {
              return (
                '<div class="wo-sess"><div class="spread"><b>' + esc(fullDate(h.w.start.slice(0, 10))) + '</b><span class="tiny muted">' + esc(h.w.title) + "</span></div>" + (h.note ? '<div class="tiny muted">' + esc(h.note) + "</div>" : "") +
                '<div class="mono tiny">' + h.sets.map(function (y) { return (y.t ? y.t + " " : "") + esc(woSetText(y)); }).join("<br>") + "</div></div>"
              );
            })
            .join("") + (s.length > 40 ? '<p class="tiny muted">Showing the last 40.</p>' : "")
        : '<div class="empty">Not done yet.</div>'),
    (x.id ? '<button class="btn ghost" id="wx-edit">Edit exercise</button>' : "") + '<button class="btn" data-close>Close</button>',
  );
  var b = qs("#wx-edit");
  b && b.addEventListener("click", function () {
    woOwnForm(x);
  });
}
