

/* ---------- History → List: filter to one compound ---------- */
function histListBar() {
  var ids = Array.from(
    new Set(
      (appData.logs || [])
        .map(function (l) {
          return l.compoundId;
        })
        .filter(Boolean),
    ),
  );
  var comps = ids
    .map(function (id) {
      return { id: id, name: compoundName(id) || "Deleted compound" };
    })
    .sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  if (ui.histComp && ids.indexOf(ui.histComp) < 0) ui.histComp = null;
  var el = htmlEl('<div class="stack" style="gap:12px"></div>');
  var bar = htmlEl(
    '<div class="lab-ctl"><label class="tiny muted" for="h-comp">Show</label><select id="h-comp" class="lab-q" style="width:auto;min-width:200px"><option value="">All compounds</option>' +
      comps
        .map(function (c) {
          return (
            '<option value="' +
            esc(c.id) +
            '"' +
            (c.id === ui.histComp ? " selected" : "") +
            ">" +
            esc(c.name) +
            "</option>"
          );
        })
        .join("") +
      "</select>" +
      (ui.histComp
        ? '<button class="btn ghost sm" id="h-all">Show all</button>'
        : '<span class="tiny muted">Tip: tap a compound name in the list to see only its shots.</span>') +
      "</div>",
  );
  bar.querySelector("#h-comp").addEventListener("change", function (e) {
    ui.histComp = e.target.value || null;
    ui.histN = 0;
    redrawPage();
  });
  var all = bar.querySelector("#h-all");
  if (all)
    all.addEventListener("click", function () {
      ui.histComp = null;
      redrawPage();
    });
  el.appendChild(bar);
  if (ui.histComp) {
    var L = appData.logs.filter(function (l) {
      return l.compoundId === ui.histComp;
    });
    var tk = L.filter(function (l) {
      return l.status === "taken";
    })
      .map(function (l) {
        return l.date || String(l.at || "").slice(0, 10);
      })
      .filter(Boolean)
      .sort();
    var other = L.length - tk.length;
    var runs = 0,
      prev = null;
    Array.from(new Set(tk)).forEach(function (dt) {
      if (!prev || daysBetween(prev, dt) > 21) runs++;
      prev = dt;
    });
    var c = compoundById(ui.histComp),
      mg = L.filter(function (l) {
        return l.status === "taken";
      }).reduce(function (a, l) {
        return a + toNum(l.doseMg);
      }, 0);
    el.appendChild(
      htmlEl(
        '<div class="panel lab-tile"><div class="lab-counts" style="margin:0">' +
          "<span><b>" +
          tk.length +
          "</b> taken</span>" +
          (other ? '<span class="muted"><b>' + other + "</b> missed or skipped</span>" : "") +
          (tk.length
            ? '<span>First <b style="font-size:15px">' +
              esc(fullDate(tk[0])) +
              '</b></span><span>Last <b style="font-size:15px">' +
              esc(fullDate(tk[tk.length - 1])) +
              "</b></span>"
            : "") +
          (mg ? '<span>Total <b style="font-size:15px">' + esc(fmtAmount(mg, c)) + "</b></span>" : "") +
          (runs > 1 ? '<span class="muted">' + runs + " separate runs (gaps over 21 days)</span>" : "") +
          "</div></div>",
      ),
    );
  }
  return el;
}
document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-hcomp]");
  if (b) {
    ui.histComp = b.dataset.hcomp;
    ui.histN = 0;
    redrawPage();
  }
});
