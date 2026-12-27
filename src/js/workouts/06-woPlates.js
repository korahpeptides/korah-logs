/* ---------- plate calculator (b102): what to load on each side for a weight ---------- */
// settings.woPlates = plates the gym has (lb); settings.woBars = {exercise name: weight of its bar or sled, lb}
var WO_PLATES = [100, 55, 45, 35, 25, 10, 5, 2.5, 1.25],
  WO_BARS = [[0, "None"], [15, "15 lbs"], [25, "EZ bar, 25"], [35, "Short, 35"], [45, "Standard, 45"], [55, "Trap bar, 55"]];
function woMyPlates() {
  var p = appData.settings.woPlates;
  return Array.isArray(p) ? p : [45, 35, 25, 10, 5, 2.5];
}
function woUsesPlates(name) {
  if (woExercise(name).type !== "wr") return false;
  return ["Barbell", "Machine", "Plate", "Other"].indexOf(woExercise(name).equip) >= 0;
}
function woBarFor(name) {
  var b = (appData.settings.woBars || {})[name];
  return b != null ? b : woExercise(name).equip === "Barbell" ? 45 : 0;
}
// Fewest plates for one side. If the weight can't be made exactly, the closest one below it.
// Counted in quarter pounds so 1.25 and 2.5 stay whole numbers.
function woLoad(target, bar, plates) {
  var side = Math.floor(((target - bar) / 2) * 4 + 1e-6);
  if (target < bar) return { list: [], total: bar, exact: false, under: true };
  side = Math.min(side, 4000);
  var sizes = plates.slice().sort(function (a, b) { return b - a; }),
    best = [0],
    from = [0];
  for (var i = 1; i <= side; i++) {
    best[i] = Infinity;
    sizes.forEach(function (p) {
      var k = p * 4;
      if (k <= i && best[i - k] + 1 < best[i]) {
        best[i] = best[i - k] + 1;
        from[i] = p;
      }
    });
  }
  var at = side;
  while (at > 0 && best[at] === Infinity) at--;
  var total = bar + at / 2,
    list = [];
  while (at > 0) {
    list.push(from[at]);
    at -= from[at] * 4;
  }
  list.sort(function (a, b) { return b - a; });
  return { list: list, total: total, exact: Math.abs(total - target) < 0.001, under: false };
}
function woPlateSvg(list, bar) {
  // the sleeve is as long as it needs to be, then the whole picture scales to fit
  var w = 30,
    x0 = 96,
    W = Math.max(300, x0 + list.length * (w + 3) + 30),
    size = { 100: 128, 55: 124, 45: 120, 35: 104, 25: 88, 10: 68, 5: 54, 2.5: 44, 1.25: 38 };
  return (
    '<svg class="wo-plates" viewBox="0 0 ' + W + ' 140" role="img" aria-label="One side: ' + (list.join(", ") || "no plates") + '"><rect x="6" y="63" width="80" height="14" rx="3" class="b"/><rect x="' + (x0 + 2) + '" y="61" width="' + (W - x0 - 10) + '" height="18" rx="4" class="b"/><rect x="84" y="50" width="12" height="40" rx="3" class="c"/>' +
    '<text x="45" y="54" class="bt">' + (bar ? fmt(bar, 2) : "") + "</text>" +
    list
      .map(function (p, i) {
        var h = size[p] || 60,
          x = x0 + 3 + i * (w + 3);
        return '<rect x="' + x + '" y="' + (70 - h / 2) + '" width="' + w + '" height="' + h + '" rx="5" class="p"/><text x="' + (x + w / 2) + '" y="75" class="pt">' + p + "</text>";
      })
      .join("") + "</svg>"
  );
}
function woPlateForm(xi, si) {
  var doc = woDoc(),
    ex = doc && doc.ex[xi];
  if (!ex || !ex.sets.length) return;
  if (si == null) {
    si = ex.sets.findIndex(function (s) { return !s.done; });
    if (si < 0) si = ex.sets.length - 1;
  }
  var h = ex.sets[si].w != null ? ex.sets[si].w : woHint(ex, si, "w", woPrevFor(doc)(ex.n)),
    start = ex.sets[si].w,
    all = WO_PLATES;
  openForm(
    "Plate calculator",
    '<p class="muted" style="margin:0 0 10px">' + esc(ex.n) + ", set " + (si + 1) + '</p><div class="wo-ptop"><button class="btn ghost" data-ps="-5">−5</button><input id="wp-w" inputmode="decimal" autocomplete="off" aria-label="Weight in lbs" value="' + esc(woShow("w", h)) + '"><button class="btn ghost" data-ps="5">+5</button></div><div id="wp-out"></div>' +
      '<div class="field"><label>Plates your gym has (lbs)</label><div class="chips wo-pchips">' + all.map(function (p) { return '<button class="chip" data-pp="' + p + '">' + p + "</button>"; }).join("") + "</div></div>" +
      '<div class="field"><label>Bar or sled (lbs)</label><div class="chips wo-pchips">' + WO_BARS.map(function (b) { return '<button class="chip" data-pb="' + b[0] + '">' + b[1] + "</button>"; }).join("") + '</div><div class="row" style="margin-top:8px"><span class="tiny muted">Other weight</span><input id="wp-b" class="wo-pbar" inputmode="decimal" aria-label="Bar or sled weight in lbs"><span class="tiny muted">Remembered for this exercise.</span></div></div>',
    '<button class="btn ghost" data-close>Close</button><button class="btn" id="wp-use">Use this weight</button>',
  );
  var m = qs("#modal"),
    box = m.querySelector("#wp-w"),
    other = m.querySelector("#wp-b"),
    use = m.querySelector("#wp-use"),
    pick = null;
  // openForm puts the cursor in the first box; here that would cover the picture with the keyboard
  document.activeElement && document.activeElement.blur();
  function setBar(v) {
    appData.settings.woBars = Object.assign({}, appData.settings.woBars);
    appData.settings.woBars[ex.n] = v;
    saveData();
  }
  function draw(keepOther) {
    var bar = woBarFor(ex.n),
      mine = woMyPlates(),
      t = woNum(box.value),
      out = m.querySelector("#wp-out");
    m.querySelectorAll("[data-pp]").forEach(function (b) { b.setAttribute("aria-pressed", mine.indexOf(+b.dataset.pp) >= 0); });
    var known = false;
    m.querySelectorAll("[data-pb]").forEach(function (b) {
      var on = +b.dataset.pb === bar;
      known = known || on;
      b.setAttribute("aria-pressed", on);
    });
    if (!keepOther) other.value = known ? "" : bar;
    if (t == null) {
      pick = null;
      out.innerHTML = '<p class="muted" style="text-align:center">Type a weight above.</p>';
    } else {
      var L = woLoad(t, bar, mine),
        n = {};
      L.list.forEach(function (p) { n[p] = (n[p] || 0) + 1; });
      pick = L.total;
      var words = Object.keys(n).map(Number).sort(function (a, b) { return b - a; }).map(function (p) { return n[p] + " × " + p; }).join(" + ");
      out.innerHTML =
        woPlateSvg(L.list, bar) + '<p class="wo-pline"><b>' + (words ? "Each side: " + words : "No plates needed") + "</b></p>" +
        (L.exact ? "" : '<div class="note warn" style="justify-content:center">' + (L.under ? "The bar alone is " + fmt(bar, 2) + " lbs." : fmt(t, 2) + " can't be made with these plates. This is " + fmt(L.total, 2) + " lbs.") + "</div>");
    }
    use.disabled = pick == null;
    use.textContent = pick == null ? "Use this weight" : "Use " + fmt(pick, 2) + " lbs";
  }
  box.addEventListener("input", function () { draw(); });
  other.addEventListener("input", function () {
    var v = woNum(other.value);
    if (v == null) return;
    setBar(v);
    draw(true);
  });
  m.querySelector(".body").addEventListener("click", function (e) {
    var b = e.target.closest("[data-ps],[data-pp],[data-pb]");
    if (!b) return;
    if (b.dataset.ps) box.value = woShow("w", Math.max(0, (woNum(box.value) || 0) + +b.dataset.ps));
    else if (b.dataset.pb) setBar(+b.dataset.pb);
    else {
      var p = +b.dataset.pp,
        mine = woMyPlates().slice(),
        i = mine.indexOf(p);
      i < 0 ? mine.push(p) : mine.splice(i, 1);
      appData.settings.woPlates = mine.sort(function (a, c) { return c - a; });
      saveData();
    }
    draw();
  });
  use.addEventListener("click", function () {
    ex.sets[si].w = pick;
    woDocSave();
    closeForm();
    redrawPage(1);
  });
  draw();
}
// a "Plates" button appears under the set whose weight box was tapped
function woPlateFocus(e) {
  var t = e.target,
    row = t.closest && t.closest("[data-s]"),
    box = t.closest && t.closest("[data-x]"),
    doc = woDoc();
  if (t.dataset.k !== "w" || !row || !box || !doc || doc.mode === "live" || !woUsesPlates(doc.ex[box.dataset.x].n)) return;
  if (row.nextElementSibling && row.nextElementSibling.classList.contains("wo-phelp")) return;
  document.querySelectorAll(".wo-phelp").forEach(function (x) { x.remove(); });
  row.after(htmlEl('<div class="wo-phelp" data-ps-for="' + row.dataset.s + '"><button class="btn ghost sm" data-a="plates">Plates for set ' + (+row.dataset.s + 1) + "</button></div>"));
}
