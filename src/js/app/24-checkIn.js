/* ---------- daily check-in (b114) ---------- */
// One record a day in appData.checkins: {id: "ck-2027-01-01", date, s: {energy: 4, ...}, note}. The id comes from the
// date, so the phone and the computer write to the same record. Scores run 1 to 5.
// settings.ckItems holds the questions once they are edited; a question taken off keeps its old scores.
const CK_DEFAULT = [
    { k: "energy", n: "Energy", lo: "low", hi: "high" },
    { k: "sleep", n: "Sleep", lo: "bad", hi: "great" },
    { k: "appetite", n: "Appetite", lo: "low", hi: "high" },
    { k: "nausea", n: "Nausea", lo: "none", hi: "bad" },
    { k: "joints", n: "Joint pain", lo: "none", hi: "bad" },
  ],
  CK_MAX = 10,
  CK_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M8.3 14c.9 1.4 2.2 2.1 3.7 2.1s2.8-.7 3.7-2.1"/><path d="M9.2 9.7v.1M14.8 9.7v.1"/></svg>';
function ckItems() {
  const l = appData.settings.ckItems;
  return Array.isArray(l) && l.length ? l : CK_DEFAULT;
}
const ckDay = (date) => (appData.checkins || []).find((x) => x.date === date);
function ckScore(date, k) {
  const r = ckDay(date);
  return r && r.s ? toNum(r.s[k]) : 0;
}
function ckSave(date, change) {
  appData.checkins = appData.checkins || [];
  let r = ckDay(date);
  r || ((r = { id: "ck-" + date, date, s: {}, note: "" }), appData.checkins.push(r));
  r.s = r.s || {};
  change(r);
  Object.keys(r.s).length || r.note || (appData.checkins = appData.checkins.filter((x) => x !== r));
  saveData();
}
function ckSeries(k) {
  return (appData.checkins || [])
    .filter((x) => x.s && toNum(x.s[k]) > 0)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((x) => ({ date: x.date, v: toNum(x.s[k]) }));
}
// average score from one date to another (both counted), or null with no scores
function ckAverage(k, from, to) {
  const l = ckSeries(k).filter((p) => p.date >= from && p.date <= to);
  return l.length ? { avg: roundTo(l.reduce((a, p) => a + p.v, 0) / l.length, 1), days: l.length } : null;
}
// five buttons per question. Tapping the chosen one again clears it.
function ckRows(date) {
  const e = htmlEl('<div class="ckrows"></div>');
  for (const it of ckItems()) {
    const v = ckScore(date, it.k),
      row = htmlEl(
        `<div class="ckrow"><span class="ckname">${esc(it.n)}<small>1 ${esc(it.lo)}, 5 ${esc(it.hi)}</small></span><span class="ckdots" role="group" aria-label="${esc(it.n)}">${[1, 2, 3, 4, 5].map((i) => `<button data-v="${i}" aria-pressed="${i === v}" aria-label="${esc(it.n)}: ${i} of 5">${i}</button>`).join("")}</span></div>`,
      );
    row.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => {
        const i = +b.dataset.v;
        ckSave(date, (r) => (r.s[it.k] === i ? delete r.s[it.k] : (r.s[it.k] = i)));
        redrawPage(2);
      }),
    );
    e.appendChild(row);
  }
  return e;
}
// on Today: the questions until all are answered, then one line
function ckPanel() {
  if (false === appData.settings.checkin) return null;
  const T = todayIso(),
    items = ckItems(),
    done = items.every((it) => ckScore(T, it.k)),
    e = htmlEl(`<div class="panel ckbox"><h2>Check-in<a href="#" data-go="checkin">Charts</a></h2></div>`);
  if (done && ui.ckOpen !== T) {
    const row = htmlEl(
      `<div class="ckdone"><p>${items.map((it) => `<span>${esc(it.n)} <b>${ckScore(T, it.k)}</b></span>`).join("")}</p><button class="btn ghost sm">Change</button></div>`,
    );
    row.querySelector("button").addEventListener("click", () => {
      ui.ckOpen = T;
      redrawPage(2);
    });
    e.appendChild(row);
  } else e.appendChild(ckRows(T));
  return e;
}
function checkinView() {
  const e = htmlEl('<div class="stack"></div>'),
    T = todayIso();
  (!ui.ckDay || ui.ckDay > T) && (ui.ckDay = T);
  const date = ui.ckDay,
    rec = ckDay(date);
  e.appendChild(
    htmlEl(
      '<div class="head"><div><h1>Check-in</h1>\n    <p>How you felt, scored 1 to 5, next to what you were taking.</p></div>\n    <button class="btn ghost" id="ck-edit">Change the questions</button></div>',
    ),
  );
  e.querySelector("#ck-edit").addEventListener("click", ckItemsForm);
  const day = htmlEl(
    `<div class="panel"><h2>${esc(relativeDay(date))}<input type="date" id="ck-date" aria-label="Day" max="${T}" value="${date}"></h2><div id="ck-rows"></div><div class="pbody"><div class="field" style="margin:0"><label for="ck-note">Note</label><textarea id="ck-note" rows="2" placeholder="Anything worth remembering about this day">${esc((rec && rec.note) || "")}</textarea></div></div></div>`,
  );
  day.querySelector("#ck-rows").appendChild(ckRows(date));
  day.querySelector("#ck-date").addEventListener("change", (x) => {
    ui.ckDay = x.target.value && x.target.value <= T ? x.target.value : T;
    redrawPage(2);
  });
  day.querySelector("#ck-note").addEventListener("change", (x) => {
    const v = x.target.value.trim();
    ckSave(date, (r) => (r.note = v));
    x.target.defaultValue = x.target.value;
  });
  e.appendChild(day);
  const ev = doseEvents(),
    grid = htmlEl('<div class="grid3"></div>');
  for (const it of ckItems()) {
    const pts = ckSeries(it.k);
    if (pts.length < 2) continue;
    const a = ckAverage(it.k, addDays(T, -6), T),
      b = ckAverage(it.k, addDays(T, -13), addDays(T, -7)),
      card = htmlEl(
        `<div class="panel metric-card" role="button" tabindex="0" aria-label="${esc(it.n)} chart, open full screen"><h2>${esc(it.n)}<span class="tiny">${a ? `${fmt(a.avg, 1)} this week${b ? `, ${fmt(b.avg, 1)} last` : ""}` : "no scores this week"}</span></h2><div style="padding:10px 12px">${sparkSvg(pts.map((p) => p.v), null, 84, markPlaces(pts, ev), [1, 5])}</div></div>`,
      ),
      open = () => openSeriesFull(it.n, "of 5", pts, [1, 5], !0);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (x) => {
      ("Enter" !== x.key && " " !== x.key) || (x.preventDefault(), open());
    });
    grid.appendChild(card);
  }
  if (grid.children.length) {
    ev.length && e.appendChild(markPicker(ev, () => redrawPage(2)));
    e.appendChild(grid);
  }
  const days = (appData.checkins || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1)),
    shown = days.slice(0, ui.ckAll ? days.length : 14);
  if (days.length) {
    const items = ckItems(),
      box = htmlEl(
        `<div class="panel" style="overflow:auto"><h2>Days</h2><table class="cktable"><thead><tr><th>Date</th>${items.map((it) => `<th class="num">${esc(it.n)}</th>`).join("")}<th>Note</th></tr></thead><tbody>${shown.map((r) => `<tr><td><button class="linkbtn" data-d="${r.date}">${esc(daysBetween(r.date, T) < 300 ? shortDate(r.date) : shortDateYear(r.date))}</button></td>${items.map((it) => `<td class="num">${toNum((r.s || {})[it.k]) || "—"}</td>`).join("")}<td class="tiny">${esc(r.note || "")}</td></tr>`).join("")}</tbody></table>${shown.length < days.length ? `<div class="pbody"><button class="btn ghost" id="ck-all">Show all ${days.length} days</button></div>` : ""}</div>`,
      );
    box.querySelectorAll("[data-d]").forEach((b) =>
      b.addEventListener("click", () => {
        ui.ckDay = b.dataset.d;
        redrawPage();
      }),
    );
    const all = box.querySelector("#ck-all");
    all &&
      all.addEventListener("click", () => {
        ui.ckAll = !0;
        redrawPage(2);
      });
    e.appendChild(box);
  } else e.appendChild(htmlEl('<div class="panel"><div class="empty"><b>No scores yet</b>Tap a number for each question above. After two days you get a chart for each.</div></div>'));
  return e;
}
function ckItemsForm() {
  let list = ckItems().map((x) => Object.assign({}, x));
  openForm(
    "Check-in questions",
    `<p class="tiny muted" style="margin:0 0 12px">Up to ${CK_MAX}. The two small boxes say what 1 and 5 mean. Taking a question off keeps its old scores.</p><div id="ck-list"></div><div class="row"><button class="btn ghost sm" id="ck-add">Add a question</button><button class="btn ghost sm" id="ck-reset">Back to the first five</button></div><label class="check" style="margin:16px 0 0"><input type="checkbox" id="ck-on"${false === appData.settings.checkin ? "" : " checked"}><span>Show the check-in on Today</span></label>`,
    '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="ck-save">Save</button>',
  );
  const m = qs("#modal"),
    box = m.querySelector("#ck-list"),
    read = () =>
      box.querySelectorAll(".ckedit").forEach((r, i) => {
        list[i].n = r.querySelector(".ce-n").value.trim();
        list[i].lo = r.querySelector(".ce-lo").value.trim();
        list[i].hi = r.querySelector(".ce-hi").value.trim();
      }),
    draw = () => {
      box.innerHTML = list
        .map(
          (x, i) =>
            `<div class="ckedit"><input class="ce-n" maxlength="40" aria-label="Question ${i + 1}" placeholder="Question" value="${esc(x.n)}"><button class="btn ghost sm" type="button" data-rm="${i}" aria-label="Remove ${esc(x.n || "this question")}">×</button><input class="ce-lo" maxlength="20" aria-label="What 1 means" placeholder="1 means" value="${esc(x.lo)}"><input class="ce-hi" maxlength="20" aria-label="What 5 means" placeholder="5 means" value="${esc(x.hi)}"></div>`,
        )
        .join("");
      m.querySelector("#ck-add").disabled = list.length >= CK_MAX;
    };
  box.addEventListener("click", (x) => {
    const b = x.target.closest("[data-rm]");
    b && (read(), list.splice(+b.dataset.rm, 1), draw());
  });
  m.querySelector("#ck-add").addEventListener("click", () => {
    read();
    list.push({ k: "q" + newId(), n: "", lo: "low", hi: "high" });
    draw();
    [...box.querySelectorAll(".ce-n")].pop().focus();
  });
  m.querySelector("#ck-reset").addEventListener("click", () => {
    list = CK_DEFAULT.map((x) => Object.assign({}, x));
    draw();
  });
  m.querySelector("#ck-save").addEventListener("click", () => {
    read();
    const l = list.filter((x) => x.n).map((x) => Object.assign(x, { lo: x.lo || "low", hi: x.hi || "high" }));
    if (!l.length) return void toast("Keep at least one question.");
    appData.settings.ckItems = JSON.stringify(l) === JSON.stringify(CK_DEFAULT) ? null : l;
    appData.settings.checkin = m.querySelector("#ck-on").checked;
    saveData();
    closeForm();
    redrawPage();
    toast("Saved.");
  });
  draw();
}
// for Insights: averages only, worked out here, for the period, the stretch before it and each side of a change
function ckForInsights(start, end) {
  const items = ckItems().filter((it) => ckAverage(it.k, start, end));
  if (!items.length) return undefined;
  const len = daysBetween(start, end) + 1,
    changes = doseEvents().filter((e) => "stop" !== e.kind && e.date >= addDays(start, -14) && e.date <= end),
    num = (x) => (x ? x.avg : null);
  return {
    scale: "1 to 5 each day, entered by the person",
    questions: items.map((it) => {
      const now = ckAverage(it.k, start, end),
        was = ckAverage(it.k, addDays(start, -len), addDays(start, -1));
      return { question: it.n, one_means: it.lo, five_means: it.hi, average: now.avg, days_scored: now.days, average_in_the_period_before: num(was) };
    }),
    around_changes: changes
      .map((e) => ({
        date: e.date,
        change: "start" === e.kind ? `started ${e.name}${e.to ? " at " + e.to : ""}` : `${e.name} from ${e.from} to ${e.to}`,
        two_weeks_before_and_after: items
          .map((it) => ({ question: it.n, before: ckAverage(it.k, addDays(e.date, -14), addDays(e.date, -1)), after: ckAverage(it.k, e.date, addDays(e.date, 13)) }))
          .filter((x) => x.before && x.after && x.before.days >= 3 && x.after.days >= 3)
          .map((x) => ({ question: x.question, before: x.before.avg, after: x.after.avg })),
      }))
      .filter((x) => x.two_weeks_before_and_after.length),
    notes: (appData.checkins || []).filter((x) => x.note && x.date >= start && x.date <= end).map((x) => ({ date: x.date, note: x.note })),
  };
}
