
function solutionForm(e) {
  const t = e
    ? Object.assign(
        {},
        appData.solutions.find((t) => t.id === e),
      )
    : { id: newId(), name: "Bacteriostatic water", ml: 30, startMl: 30, vendor: "", notes: "" };
  openForm(
    e ? "Edit solution" : "Add solution",
    `\n    <div class="field"><label for="s-n">Name</label><input id="s-n" value="${esc(t.name)}"></div>\n    <div class="fgrid"><div class="field"><label for="s-ml">Left (mL)</label><input id="s-ml" type="number" step="any" min="0" value="${esc(t.ml)}"></div>\n      <div class="field"><label for="s-st">Started with (mL)</label><input id="s-st" type="number" step="any" min="0" value="${esc(t.startMl)}"></div></div>\n    <div class="field"><label for="s-v">Source</label><input id="s-v" value="${esc(t.vendor)}"></div>`,
    (e ? '<button class="btn danger" id="s-del">Delete</button>' : "") +
      '\n     <button class="btn ghost" data-close>Cancel</button><button class="btn" id="s-save">Save</button>',
  );
  const n = qs("#modal");
  n.querySelector("#s-save").addEventListener("click", () => {
    ((t.name = n.querySelector("#s-n").value.trim() || "Solution"),
      (t.ml = toNum(n.querySelector("#s-ml").value)),
      (t.startMl = toNum(n.querySelector("#s-st").value) || t.ml),
      (t.vendor = n.querySelector("#s-v").value.trim()));
    const e = appData.solutions.findIndex((e) => e.id === t.id);
    (e >= 0 ? (appData.solutions[e] = t) : appData.solutions.push(t), saveData(), closeForm(), redrawPage(), toast("Solution saved."));
  });
  const a = n.querySelector("#s-del");
  a &&
    a.addEventListener("click", () => {
      ((appData.solutions = appData.solutions.filter((e) => e.id !== t.id)), saveData(), closeForm(), redrawPage());
    });
}
function supplyForm(e) {
  const t = e
    ? Object.assign(
        {},
        appData.supplies.find((t) => t.id === e),
      )
    : { id: newId(), name: "Insulin syringes", count: 100, each: 1, per: "shot", lowAt: 10 };
  openForm(
    e ? "Edit supply" : "Add supply",
    `\n    <div class="field"><label for="u-n">Name</label><input id="u-n" value="${esc(t.name)}"></div>\n    <div class="fgrid3">\n      <div class="field"><label for="u-c">How many left</label><input id="u-c" type="number" step="1" min="0" value="${esc(t.count)}"></div>\n      <div class="field"><label for="u-e">Used each time</label><input id="u-e" type="number" step="any" min="0" value="${esc(t.each)}"></div>\n      <div class="field"><label for="u-p">Counts down on</label><select id="u-p">\n        <option value="shot"${"shot" === t.per ? " selected" : ""}>Every shot</option>\n        <option value="mix"${"mix" === t.per ? " selected" : ""}>Every mix</option></select></div></div>\n    <div class="field"><label for="u-l">Warn me at</label><input id="u-l" type="number" step="1" min="0" value="${esc(t.lowAt)}"></div>`,
    (e ? '<button class="btn danger" id="u-del">Delete</button>' : "") +
      '\n     <button class="btn ghost" data-close>Cancel</button><button class="btn" id="u-save">Save</button>',
  );
  const n = qs("#modal");
  n.querySelector("#u-save").addEventListener("click", () => {
    ((t.name = n.querySelector("#u-n").value.trim() || "Supply"),
      (t.count = toNum(n.querySelector("#u-c").value)),
      (t.each = toNum(n.querySelector("#u-e").value) || 1),
      (t.per = n.querySelector("#u-p").value),
      (t.lowAt = toNum(n.querySelector("#u-l").value)));
    const e = appData.supplies.findIndex((e) => e.id === t.id);
    (e >= 0 ? (appData.supplies[e] = t) : appData.supplies.push(t), saveData(), closeForm(), redrawPage(), toast("Supply saved."));
  });
  const a = n.querySelector("#u-del");
  a &&
    a.addEventListener("click", () => {
      ((appData.supplies = appData.supplies.filter((e) => e.id !== t.id)), saveData(), closeForm(), redrawPage());
    });
}
function historyView() {
  const e = htmlEl('<div class="stack"></div>');
  e.appendChild(
    htmlEl(
      `<div class="head"><div><h1>History</h1>\n    <p>${appData.logs.filter((e) => "taken" === e.status).length} shots logged.</p></div>\n    <button class="roundbtn" data-go="log" aria-label="Log a shot" title="Log a shot">+</button></div>`,
    ),
  );
  const t = htmlEl(
    `<div class="seg tabs" id="hv">\n    <button data-v="calendar" aria-pressed="${"calendar" === ui.histView}">Calendar</button>\n    <button data-v="list" aria-pressed="${"list" === ui.histView}">List</button>\n    <button data-v="chart" aria-pressed="${"chart" === ui.histView}">Chart</button>\n    <button data-v="batches" aria-pressed="${"batches" === ui.histView}">Finished batches</button></div>`,
  );
  return (
    t.querySelectorAll("button").forEach((e) =>
      e.addEventListener("click", () => {
        ((ui.histView = e.dataset.v), redrawPage());
      }),
    ),
    e.appendChild(t),
    "calendar" === ui.histView
      ? e.appendChild(calendarView())
      : "list" === ui.histView
        ? (e.appendChild(histListBar()), e.appendChild(historyList()))
        : "chart" === ui.histView
          ? e.appendChild(doseChartView())
          : e.appendChild(finishedTable()),
    e
  );
}
// b91: History > Chart. Bars of the amount taken each day for one compound, from the logged shots.
function doseChartView() {
  const comps = appData.compounds.filter((c) => appData.logs.some((g) => g.compoundId === c.id && "taken" === g.status)),
    wrap = htmlEl('<div class="panel dchart"></div>');
  if (!comps.length)
    return (wrap.appendChild(htmlEl('<div class="empty"><b>Nothing logged yet</b>Log a shot and its chart will show here.</div>')), wrap);
  (comps.some((c) => c.id === ui.chartCid) || (ui.chartCid = comps[0].id), [30, 90, 0].includes(ui.chartRange) || (ui.chartRange = 90));
  const c = compoundById(ui.chartCid),
    today = todayIso(),
    taken = appData.logs.filter((g) => g.compoundId === c.id && "taken" === g.status);
  let first = today;
  for (const g of taken) g.date < first && (first = g.date);
  const start = ui.chartRange ? addDays(today, 1 - ui.chartRange) : first,
    days = Math.max(1, daysBetween(start, today) + 1),
    sums = new Array(days).fill(0),
    counts = new Array(days).fill(0);
  let total = 0,
    shots = 0;
  for (const g of taken) {
    const i = daysBetween(start, g.date);
    if (i < 0 || i >= days) continue;
    const v = toNum(g.doseMg);
    ((sums[i] += v), counts[i]++, (total += v), shots++);
  }
  wrap.innerHTML = `<div class="spread" style="gap:10px;flex-wrap:wrap;margin-bottom:10px"><select id="dcSel" aria-label="Compound">${comps.map((x) => `<option value="${x.id}"${x.id === c.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
    <div class="seg" id="dcRange">${[[30, "30 days"], [90, "90 days"], [0, "All"]].map(([v, l]) => `<button data-r="${v}" aria-pressed="${v === ui.chartRange}">${l}</button>`).join("")}</div></div>
    <div class="mono" style="margin-bottom:8px"><b>${esc(fmtAmount(total, c))}</b> <span class="muted tiny">total over ${shots} shot${1 === shots ? "" : "s"}, ${esc(shortDateYear(start))} to ${esc(shortDateYear(today))}</span></div>
    <div class="dchart-host" style="position:relative;height:260px"></div>`;
  (wrap.querySelector("#dcSel").addEventListener("change", (ev) => {
    ((ui.chartCid = ev.target.value), redrawPage());
  }),
    wrap.querySelectorAll("#dcRange button").forEach((b) =>
      b.addEventListener("click", () => {
        ((ui.chartRange = +b.dataset.r), redrawPage());
      }),
    ));
  const host = wrap.querySelector(".dchart-host"),
    draw = () => {
      if (!host.isConnected) return window.removeEventListener("resize", draw);
      drawDoseBars(host, start, sums, counts, c);
    };
  return (window.addEventListener("resize", draw), requestAnimationFrame(draw), wrap);
}
function drawDoseBars(host, start, sums, counts, c) {
  const W = Math.max(280, Math.floor(host.getBoundingClientRect().width)),
    H = 260,
    m = { l: 54, r: 12, t: 12, b: 34 },
    n = sums.length,
    top = Math.max(...sums, 1e-9),
    ticks = niceTicks(0, top, 4),
    hi = Math.max(top, ticks[ticks.length - 1]),
    pw = W - m.l - m.r,
    slot = pw / n,
    bw = Math.max(1, Math.min(28, slot * 0.8)),
    Y = (v) => m.t + (1 - v / hi) * (H - m.t - m.b),
    base = H - m.b;
  let g = "";
  for (const t of ticks)
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--rule-soft)"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="var(--ink-3)">${esc(fmtAmount(t, c))}</text>`;
  const nx = Math.max(2, Math.min(7, Math.floor(pw / 90)));
  for (let k = 0; k < nx; k++) {
    const f = k / (nx - 1),
      i = Math.round(f * (n - 1)),
      x = m.l + (i + 0.5) * slot;
    g += `<text x="${x}" y="${base + 20}" text-anchor="${0 === k ? "start" : k === nx - 1 ? "end" : "middle"}" font-size="11" font-family="ui-monospace,monospace" fill="var(--ink-3)">${esc(shortDate(addDays(start, i)))}</text>`;
  }
  let bars = "";
  sums.forEach((v, i) => {
    v > 0 && (bars += `<rect x="${roundTo(m.l + (i + 0.5) * slot - bw / 2, 1)}" y="${roundTo(Y(v), 1)}" width="${roundTo(bw, 1)}" height="${roundTo(base - Y(v), 1)}" rx="1.5" fill="${c.color}"/>`);
  });
  host.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.name)} amount taken per day">${g}<line x1="${m.l}" x2="${W - m.r}" y1="${base}" y2="${base}" stroke="var(--ink-3)"/>${bars}</svg><div class="chart-tip" hidden></div>`;
  const tip = host.querySelector(".chart-tip"),
    off = () => {
      tip.hidden = !0;
    };
  (host.addEventListener("pointermove", (ev) => {
    const r = host.getBoundingClientRect(),
      i = Math.floor((ev.clientX - r.left - m.l) / slot);
    if (i < 0 || i >= n) return off();
    const date = addDays(start, i);
    tip.innerHTML = sums[i] > 0 ? `<b>${esc(fmtAmount(sums[i], c))}</b><span>${esc(fullDate(date))}${counts[i] > 1 ? ` · ${counts[i]} shots` : ""}</span>` : `<b>—</b><span>${esc(fullDate(date))} · nothing taken</span>`;
    placeTip(tip, r, m.l + (i + 0.5) * slot, sums[i] > 0 ? Y(sums[i]) : base);
  }),
    host.addEventListener("pointerleave", off),
    host.addEventListener("pointercancel", off));
}
function calendarView() {
  const e = ui.calMonth
      ? parseDate(ui.calMonth + "-01")
      : (() => {
          const e = new Date();
          return new Date(e.getFullYear(), e.getMonth(), 1);
        })(),
    t = e.getFullYear(),
    n = e.getMonth();
  ((ui.calMonth = `${t}-${pad2(n + 1)}`), ui.calDay || (ui.calDay = todayIso()));
  const a = (new Date(t, n, 1).getDay() + 6) % 7,
    o = htmlEl('<div class="split"></div>'),
    i = htmlEl(
      `<div class="calbox">\n    <h2>${e.toLocaleDateString(void 0, { month: "long", year: "numeric" })}<span class="calnav"><button id="pm" aria-label="Month before">‹</button><button id="nm" aria-label="Month after">›</button></span></h2>\n    <div class="cal" id="cal"></div>\n    <p class="tiny muted" style="margin:10px 0 0">A full ring means every shot that day was logged. Tap a day to see which.</p></div>`,
    );
  (i.querySelector("#pm").addEventListener("click", () => {
    ((ui.calMonth = isoDate(new Date(t, n - 1, 1)).slice(0, 7)), redrawPage());
  }),
    i.querySelector("#nm").addEventListener("click", () => {
      ((ui.calMonth = isoDate(new Date(t, n + 1, 1)).slice(0, 7)), redrawPage());
    }));
  const l = i.querySelector("#cal");
  WEEK_ORDER.forEach((e) => l.appendChild(htmlEl(`<div class="cal-h">${WEEKDAYS[e].slice(0, 3)}</div>`)));
  for (let k = 0; k < a; k++) l.appendChild(htmlEl("<span></span>"));
  for (let day = 1, last = new Date(t, n + 1, 0).getDate(); day <= last; day++) {
    const iso = isoDate(new Date(t, n, day)),
      now = iso === todayIso(),
      future = iso > todayIso(),
      r = dayRing(iso);
    l.appendChild(
      htmlEl(
        `<button class="cal-d" data-today="${now ? 1 : 0}" data-future="${future ? 1 : 0}" data-sel="${iso === ui.calDay ? 1 : 0}" data-calday="${iso}" data-taken="${r.taken}" data-of="${r.of}" aria-label="${esc(longDate(iso))}${r.of ? `, ${r.taken} of ${r.of} logged` : r.skipped ? ", skipped" : ""}">${ringSvg(day, r, now, future)}</button>`,
      ),
    );
  }
  o.appendChild(i);
  const d = htmlEl(`<div class="panel"><h2>${esc(ui.calDay === todayIso() ? "Today" : longDate(ui.calDay))}<span>${dayRing(ui.calDay).of && ui.calDay <= todayIso() ? `${dayRing(ui.calDay).taken} of ${dayRing(ui.calDay).of}` : ""}</span></h2><div id="dd"></div></div>`),
    c = d.querySelector("#dd"),
    u = dueOn(ui.calDay),
    // b113: everything logged that day that isn't shown under its protocol below: one-offs, off-schedule shots
    // and a second shot of the same protocol (before, a second one was hidden)
    shown = new Set(u.flatMap((e) => doseSlots(e, ui.calDay).map((x) => (logFor(e.id, ui.calDay, x) || {}).id))),
    p = logsOn(ui.calDay).filter((e) => !shown.has(e.id));
  u.length ||
    p.length ||
    c.appendChild(htmlEl('<div class="empty tiny">Nothing logged or scheduled on this day.</div>'));
  for (const e of u)
    for (const x of doseSlots(e, ui.calDay)) {
      const t = compoundById(e.compoundId),
        n = logFor(e.id, ui.calDay, x),
        a = doseMath(e, ui.calDay),
        s = a.phase,
        o = `${esc(fmt(toNum(a.dose), 3))} ${esc("iu" === a.unit ? "IU" : a.unit)}${a.units ? ` · ${fmt(a.units, a.units % 1 ? 1 : 0)}u` : ""} scheduled${s && s.of ? ` · phase ${s.phase}/${s.of}${s.holding ? ", held" : ""}` : ""}`;
      c.appendChild(
        htmlEl(
          `<div style="padding:11px 16px;border-bottom:1px solid var(--rule-soft)">\n      <div class="spread"><div><b>${esc(t.name)}${x ? " · " + slotLabel(x) : ""}</b>\n        <div class="tiny muted">${n && "taken" === n.status ? `${esc(fmtAmount(toNum(n.doseMg), t))} · ${fmt(toNum(n.units), 1)}u${n.site ? " · " + esc(siteLabel(n)) : ""}` : o}</div></div>\n        <span class="pill ${n ? ("taken" === n.status ? "done" : "skipped" === n.status ? "" : "late") : ui.calDay < todayIso() ? "late" : "due"}">${n ? n.status : ui.calDay < todayIso() ? "missed" : "scheduled"}</span></div>\n      <div class="row" style="margin-top:8px">\n        <button class="btn sm ${n && "taken" === n.status ? "" : "ghost"}" data-mark="taken" data-p="${e.id}" data-d="${ui.calDay}"${x ? ` data-slot="${x}"` : ""}>Taken</button>\n        <button class="btn sm ${n && "missed" === n.status ? "" : "ghost"}" data-mark="missed" data-p="${e.id}" data-d="${ui.calDay}"${x ? ` data-slot="${x}"` : ""}>Missed</button>\n        <button class="btn sm ${n && "skipped" === n.status ? "" : "ghost"}" data-mark="skipped" data-p="${e.id}" data-d="${ui.calDay}"${x ? ` data-slot="${x}"` : ""}>Skipped</button>\n        ${n ? `<button class="btn ghost sm" data-clear="${n.id}">Clear</button>` : ""}</div></div>`,
        ),
      );
    }
  for (const e of p) {
    const t = compoundById(e.compoundId);
    c.appendChild(
      htmlEl(
        `<div style="padding:11px 16px;border-bottom:1px solid var(--rule-soft)">\n      <div class="spread"><div><b>${esc(t ? t.name : "—")}</b>\n        <div class="tiny muted">${"taken" === e.status ? esc(fmtAmount(toNum(e.doseMg), t)) : esc(e.status)}${e.at && "taken" === e.status ? " · " + esc(clockTime(new Date(e.at))) : ""}${e.site ? " · " + esc(siteLabel(e)) : ""} · ${extraLogText(e)}</div></div>\n      <button class="btn ghost sm" data-clear="${e.id}">Clear</button></div></div>`,
      ),
    );
  }
  return (o.appendChild(d), o);
}
// b113: why a log isn't under a scheduled dose that day
function extraLogText(g) {
  const p = g.protocolId && protocolById(g.protocolId);
  return !p
    ? "one-off"
    : isDue(p, g.date)
      ? "second log that day"
      : pausedOn(p, g.date) || (!p.active && (!p.pausedFrom || g.date >= p.pausedFrom))
        ? "protocol paused"
        : scheduleKnown(p, g.date)
          ? "not scheduled that day"
          : "from before the saved schedule";
}
const HIST_PAGE = 50; // b113: the list draws this many at a time; drawing every shot took longer with each one logged
function historyList() {
  const all = appData.logs
      .filter((t) => !ui.histComp || t.compoundId === ui.histComp)
      .slice()
      .sort((e, t) => ((e.at || e.date) < (t.at || t.date) ? 1 : -1)),
    max = ui.histN || HIST_PAGE,
    e = all.slice(0, max),
    t = htmlEl(
      '<div class="panel" style="overflow:auto"><table><thead><tr>\n    <th>When</th><th>Compound</th><th class="num">Dose</th><th class="num">Units</th><th class="num">Purged</th>\n    <th>Site</th><th>Vial</th><th>Status</th><th>Notes</th><th></th></tr></thead><tbody id="tb"></tbody></table></div>',
    ),
    n = t.querySelector("#tb");
  e.length ||
    n.appendChild(htmlEl('<tr><td colspan="10"><div class="empty">Nothing logged yet.</div></td></tr>'));
  for (const t of e) {
    const e = compoundById(t.compoundId),
      a = batchById(t.batchId),
      s = t.at ? new Date(t.at) : parseDate(t.date);
    n.appendChild(
      htmlEl(
        `<tr>\n      <td>${esc(shortDate(t.date))}<div class="tiny muted">${t.at ? esc(clockTime(s)) : ""}${t.slot ? " · " + slotLabel(t.slot) + " dose" : ""}</div></td>\n      <td>${e ? `<button class="hcomp" data-hcomp="${esc(t.compoundId)}">${esc(e.name)}</button>` : "—"}</td>\n      <td class="num">${esc(fmtAmount(toNum(t.doseMg), e))}</td>\n      <td class="num">${t.units ? fmt(toNum(t.units), 1) : "—"}</td>\n      <td class="num">${toNum(t.purgeUnits) ? fmt(toNum(t.purgeUnits), 1) + "u" : "—"}</td>\n      <td>${esc(t.site ? siteLabel(t) : "—")}</td>\n      <td class="tiny">${t.bacMl ? esc(`${fmt(toNum(t.vialMg), 2)} ${massUnit(e)} in ${fmt(toNum(t.bacMl), 2)} mL` + (a && a.lot ? " · " + a.lot : "")) : a ? esc(`${a.vialMg} ${massUnit(e)}` + (a.lot ? " · " + a.lot : "")) : "—"}</td>\n      <td><span class="pill ${"taken" === t.status ? "done" : "skipped" === t.status ? "" : "late"}">${esc(t.status)}</span></td>\n      <td class="tiny">${esc(t.notes || "")}</td>\n      <td class="num"><button class="btn ghost sm" data-clear="${t.id}">Delete</button></td></tr>`,
      ),
    );
  }
  if (all.length <= max) return t;
  const box = htmlEl(`<div class="stack" style="gap:12px"><button class="btn ghost" id="hist-more">Show older (${all.length - max} more)</button></div>`);
  box.querySelector("#hist-more").addEventListener("click", () => {
    ((ui.histN = max + HIST_PAGE), redrawPage(2));
  });
  return (box.prepend(t), box);
}
function finishedTable() {
  const e = appData.batches.filter((e) => "finished" === e.status),
    t = htmlEl(
      '<div class="panel" style="overflow:auto"><table><thead><tr>\n    <th>Compound</th><th class="num">Vial</th><th class="num">Vials</th><th>Source / lot</th><th>Mixed</th><th class="num">Shots from it</th></tr></thead>\n    <tbody id="tb"></tbody></table></div>',
    ),
    n = t.querySelector("#tb");
  e.length ||
    n.appendChild(
      htmlEl(
        '<tr><td colspan="6"><div class="empty">No batches finished yet. They move here when the last vial runs out.</div></td></tr>',
      ),
    );
  for (const t of e) {
    const e = compoundById(t.compoundId),
      a = appData.logs.filter((e) => e.batchId === t.id).length;
    n.appendChild(
      htmlEl(
        `<tr><td>${esc(e ? e.name : "—")}</td><td class="num">${esc(t.vialMg)} ${esc(massUnit(e))}</td>\n      <td class="num">${esc(t.startVials || "—")}</td><td>${esc(t.vendor || "—")}${t.lot ? '<div class="tiny muted">lot ' + esc(t.lot) + "</div>" : ""}</td>\n      <td>${t.reconDate ? esc(shortDate(t.reconDate)) : "—"}</td><td class="num">${a}</td></tr>`,
      ),
    );
  }
  return t;
}
const LABEL_STOCKS = [
  ["White / black", "#FFFFFF", "#111111"],
  ["Matt silver / black", "#C8CBCD", "#111111"],
  ["Black / gold", "#141414", "#C8A44D"],
  ["Black / white", "#141414", "#FFFFFF"],
];
function labelFields(e) {
  const r0 = PnBase(e);
  // Community build: no CoA link or lot on labels, so members can't make labels pointing at Korah's COA pages.
  if (COMMUNITY) return ((r0.coa = ""), (r0.lot = ""), r0);
  if (!r0.coa) {
    const l0 = String(e.lot || "").trim();
    /^KP-\d+$/i.test(l0) && (r0.coa = "https://coa.korahpeptides.com/" + l0.toUpperCase() + ".pdf");
  }
  return r0;
}