/* ---------- progress and calendar pages (b104). Weeks run Sunday to Saturday. ---------- */
var WO_METRICS = { mins: "Duration", vol: "Volume", reps: "Reps" },
  WO_RANGES = { 12: "Last 3 months", 52: "Last year", 0: "All time" };
function woWeekOf(iso) {
  return addDays(iso, -parseDate(iso).getDay());
}
function woByDay() {
  var by = {};
  woList().forEach(function (w) {
    var k = w.start.slice(0, 10);
    (by[k] = by[k] || []).unshift(w);
  });
  return by;
}
// totals per week, oldest first; weeks = 0 means since the first workout
function woWeeks(weeks) {
  var all = woList(),
    now = woWeekOf(todayIso()),
    first = weeks ? addDays(now, -7 * (weeks - 1)) : all.length ? woWeekOf(all[all.length - 1].start.slice(0, 10)) : now,
    out = [],
    at = {};
  for (var k = first; k <= now; k = addDays(k, 7)) out.push((at[k] = { week: k, n: 0, mins: 0, vol: 0, reps: 0, odd: 0 }));
  all.forEach(function (w) {
    var o = at[woWeekOf(w.start.slice(0, 10))];
    if (!o) return;
    o.n++;
    o.mins += woMins(w);
    o.vol += woVolume(w);
    w.ex.forEach(function (x) {
      x.sets.forEach(function (s) {
        // 1530 reps is 15 reps and 30 lbs typed together (see woPastNote): count the 15
        var joined = woRunTogether(s);
        o.reps += joined ? Math.floor(s.r / 100) : s.r || 0;
        if (joined) o.odd++;
      });
    });
  });
  return out;
}
// weeks in a row with a workout, up to this week (or last week, if this one has none yet), and days since the last one
function woStreak() {
  var have = {},
    all = woList(),
    today = todayIso(),
    k = woWeekOf(today),
    n = 0;
  all.forEach(function (w) { have[woWeekOf(w.start.slice(0, 10))] = 1; });
  if (!have[k]) k = addDays(k, -7);
  for (; have[k]; k = addDays(k, -7)) n++;
  return { weeks: n, rest: all.length ? Math.max(0, daysBetween(all[0].start.slice(0, 10), today)) : null };
}
function woStreakTile() {
  var s = woStreak();
  return (
    '<div class="panel lab-tile"><div class="lab-counts" style="margin:0"><span><b>' + s.weeks + "</b> week streak</span>" +
    (s.rest == null ? "" : "<span><b>" + s.rest + "</b> rest day" + (s.rest === 1 ? "" : "s") + "</span>") + "<span><b>" + (appData.workouts || []).length + "</b> workouts</span></div></div>"
  );
}
function woMetricText(m, v) {
  return m === "mins" ? woDur(Math.round(v)) : fmt(v, 0) + (m === "vol" ? " lbs" : " reps");
}
function woStep(max) {
  var p = Math.pow(10, Math.floor(Math.log10(max / 4 || 1))),
    f = max / 4 / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
function woWeekChart(list, m, sel) {
  var W = 360, H = 190, L = 40, B = 22, T = 10,
    unit = m === "mins" ? 60 : 1,
    max = list.reduce(function (a, x) { return Math.max(a, x[m] / unit); }, 0) || 1,
    step = woStep(max),
    top = Math.max(max, step),
    bw = (W - L - 4) / list.length,
    y = function (v) { return T + (H - T - B) * (1 - v / top); },
    out = "", every = Math.ceil(list.length / 6);
  for (var v = 0; v <= top + 1e-9; v += step)
    out += '<line x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g"/><text x="' + (L - 5) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (m === "mins" ? roundTo(v, 1) + "h" : v >= 1000 ? roundTo(v / 1000, 1) + "k" : roundTo(v, 1)) + "</text>";
  list.forEach(function (x, i) {
    var x0 = L + 2 + i * bw, h = y(0) - y(x[m] / unit), gap = Math.min(5, bw * 0.2);
    out += '<rect class="b" data-on="' + (i === sel ? 1 : 0) + '" x="' + (x0 + gap / 2) + '" y="' + (y(0) - h) + '" width="' + (bw - gap) + '" height="' + h + '" rx="' + Math.min(3, bw / 5) + '"/>';
    if (i % every === 0 && i * bw < W - L - 24) out += '<text x="' + (x0 + (list.length > 20 ? 0 : bw / 2)) + '" y="' + (H - 6) + '" text-anchor="' + (list.length > 20 ? "start" : "middle") + '">' + parseDate(x.week).toLocaleDateString(undefined, { month: "short", day: "numeric" }) + "</text>";
    out += '<rect class="h" data-wk="' + i + '" x="' + x0 + '" y="0" width="' + bw + '" height="' + (H - B) + '"><title>' + esc(shortDate(x.week) + ": " + woMetricText(m, x[m])) + "</title></rect>";
  });
  return '<svg class="wo-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + WO_METRICS[m] + ' for each week">' + out + "</svg>";
}
function woProgressPage() {
  var m = ui.woMetric || "mins",
    range = ui.woRange == null ? 12 : ui.woRange,
    list = woWeeks(range),
    sel = ui.woWeek != null && ui.woWeek < list.length ? ui.woWeek : list.length - 1,
    x = list[sel],
    el = htmlEl('<div class="stack" style="gap:12px">' + woStreakTile() + "</div>");
  if (!(appData.workouts || []).length) {
    el.appendChild(htmlEl('<div class="panel"><div class="empty"><b>Nothing to show yet</b>Your weekly totals appear after your first workout or Hevy import.</div></div>'));
    return el;
  }
  el.appendChild(
    htmlEl(
      '<div class="panel wo-prog"><div class="spread"><div><b class="wo-big">' + woMetricText(m, x[m]) + '</b><div class="tiny muted">' + (sel === list.length - 1 ? "This week" : "Week of " + esc(fullDate(x.week))) + " · " + x.n + " workout" + (x.n === 1 ? "" : "s") + "</div></div>" +
        '<select id="wo-range" aria-label="Time range">' + ["12", "52", "0"].map(function (k) { return '<option value="' + k + '"' + (+k === range ? " selected" : "") + ">" + WO_RANGES[k] + "</option>"; }).join("") + "</select></div>" +
        woWeekChart(list, m, sel) +
        '<div class="seg">' + Object.keys(WO_METRICS).map(function (k) { return '<button data-om="' + k + '" aria-pressed="' + (k === m) + '">' + WO_METRICS[k] + "</button>"; }).join("") + "</div>" +
        (m === "reps" && list.some(function (w) { return w.odd; }) ? '<p class="tiny muted" style="margin:10px 0 0">Back extensions saved as 1530 reps are counted as 15 here.</p>' : "") + "</div>",
    ),
  );
  el.querySelector("#wo-range").addEventListener("change", function (e) {
    ui.woRange = +e.target.value;
    ui.woWeek = null;
    e.target.blur();
    redrawPage(1);
  });
  el.addEventListener("click", function (e) {
    var b = e.target.closest("[data-om],[data-wk]");
    if (!b) return;
    if (b.dataset.om) ui.woMetric = b.dataset.om;
    else ui.woWeek = +b.dataset.wk;
    redrawPage(1);
  });
  return el;
}
function woMonthPanel(ym, by) {
  var d = parseDate(ym + "-01"),
    days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
    n = 0, cells = "";
  for (var b = 0; b < d.getDay(); b++) cells += "<span></span>";
  for (var i = 1; i <= days; i++) {
    var iso = ym + "-" + String(i).padStart(2, "0"), w = by[iso], today = iso === todayIso() ? ' data-today="1"' : "";
    if (w) n += w.length;
    cells += w
      ? '<button class="wo-cd" data-cd="' + iso + '"' + today + ' aria-label="' + esc(shortDate(iso) + ": " + w.map(function (x) { return x.title; }).join(", ")) + '"><b>' + i + "</b><small>" + esc(w[0].title) + (w.length > 1 ? " +" + (w.length - 1) : "") + "</small></button>"
      : '<span class="wo-cd"' + today + "><b>" + i + "</b></span>";
  }
  return (
    '<div class="panel"><h2>' + esc(d.toLocaleDateString(undefined, { month: "long", year: "numeric" })) + "<span>" + n + " workout" + (n === 1 ? "" : "s") + '</span></h2><div class="wo-cal"><i>Sun</i><i>Mon</i><i>Tue</i><i>Wed</i><i>Thu</i><i>Fri</i><i>Sat</i>' + cells + "</div></div>"
  );
}
function woYearPanel(y, by, first) {
  var out = "", n = 0;
  for (var m = 0; m < 12; m++) {
    var dots = "", days = new Date(y, m + 1, 0).getDate(), lead = new Date(y, m, 1).getDay();
    for (var b = 0; b < lead; b++) dots += "<span></span>";
    for (var i = 1; i <= days; i++) {
      var w = by[y + "-" + String(m + 1).padStart(2, "0") + "-" + String(i).padStart(2, "0")];
      if (w) n += w.length;
      dots += '<span class="d"' + (w ? ' data-on="1"' : "") + "></span>";
    }
    out += '<div><small>' + new Date(y, m, 1).toLocaleDateString(undefined, { month: "short" }) + '</small><div class="wo-dots">' + dots + "</div></div>";
  }
  return (
    '<div class="panel"><h2><span class="row"><button class="btn ghost sm" data-cy="-1" aria-label="Year before"' + (y > first ? "" : " disabled") + ">‹</button>" + y + '<button class="btn ghost sm" data-cy="1" aria-label="Year after"' + (y < new Date().getFullYear() ? "" : " disabled") + ">›</button></span><span>" + n + " workout" + (n === 1 ? "" : "s") + '</span></h2><div class="wo-year">' + out + "</div></div>"
  );
}
function woCalendarPage() {
  var by = woByDay(),
    all = woList(),
    year = ui.woCal === "year",
    now = todayIso().slice(0, 7),
    first = all.length ? all[all.length - 1].start.slice(0, 7) : now,
    el = htmlEl('<div class="stack" style="gap:12px">' + woStreakTile() + '<div class="seg" style="align-self:flex-start"><button data-cv="month" aria-pressed="' + !year + '">Month</button><button data-cv="year" aria-pressed="' + year + '">Year</button></div></div>');
  if (year) el.appendChild(htmlEl(woYearPanel(ui.woYear || +now.slice(0, 4), by, +first.slice(0, 4))));
  else {
    // newest month first, so today is at the top without scrolling
    var show = ui.woMonths || 3, d = parseDate(now + "-01"), ym = now;
    for (var i = 0; i < show && ym >= first; i++) {
      el.appendChild(htmlEl(woMonthPanel(ym, by)));
      d = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      ym = isoDate(d).slice(0, 7);
    }
    if (ym >= first) el.appendChild(htmlEl('<button class="btn ghost" data-cm="1">Show earlier months</button>'));
  }
  el.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cv],[data-cd],[data-cm],[data-cy]");
    if (!b) return;
    var n = b.dataset;
    if (n.cd) return woOpenDay(by[n.cd], n.cd);
    if (n.cv) ui.woCal = n.cv;
    else if (n.cm) ui.woMonths = (ui.woMonths || 3) + 3;
    else ui.woYear = (ui.woYear || +now.slice(0, 4)) + +n.cy;
    redrawPage(1);
  });
  return el;
}
function woOpenDay(list, iso) {
  var go = function (id) {
    ui.woOpen = id;
    redrawPage();
  };
  if (list.length === 1) return go(list[0].id);
  openForm(
    fullDate(iso),
    '<div class="wo-pick">' + list.map(function (w) { return '<button class="listrow" data-od="' + esc(w.id) + '"><span><span class="lname">' + esc(w.title) + '</span><span class="lmeta">' + woDur(woMins(w)) + " · " + woSetCount(w) + " sets</span></span></button>"; }).join("") + "</div>",
    '<button class="btn ghost" data-close>Close</button>',
  );
  qs("#modal").querySelectorAll("[data-od]").forEach(function (b) {
    b.addEventListener("click", function () {
      closeForm();
      go(b.dataset.od);
    });
  });
}
