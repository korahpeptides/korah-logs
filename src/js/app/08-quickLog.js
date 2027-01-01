
function quickLog(e, t, sl) {
  const n = protocolById(e);
  if (!n) return;
  sl = n.split ? sl || "am" : "";
  const a = logFor(e, todayIso(), sl);
  a && deleteLog(a.id, !0);
  const o = doseMath(n),
    i = new Date(),
    l = {
      id: newId(),
      protocolId: e,
      compoundId: n.compoundId,
      date: todayIso(),
      at: i.toISOString(),
      status: t,
      doseMg: "taken" === t ? roundTo(o.doseMg, 6) : 0,
      units: "taken" === t ? roundTo(o.units, 2) : 0,
      volMl: roundTo(o.volMl, 4),
      purgeUnits: 0,
      purgeMg: 0,
      batchId: "taken" === t && o.batch ? o.batch.id : "",
      site: "",
      notes: "",
      ...(sl ? { slot: sl } : {}),
    };
  appData.logs.push(l);
  const r = drawLoggedDose(l);
  return (saveData(), noUnitsNote(n, l, t) || shortNote(l) || (r ? newVialNote(l) : ""));
}
// takes a just-logged dose off its vial and the supplies (shared by quickLog and logOnDate since b113)
function drawLoggedDose(l) {
  let r = null;
  if (l.batchId) {
    fillVialFromBatch(l);
    const sh = stockShort(batchById(l.batchId), l.doseMg);
    (sh && (l.short = sh), (r = takeFromStock(l.batchId, l.doseMg)), r && (l.opened = r));
  }
  return ("taken" === l.status && useSupplies("shot") && (l.sup = 1), r);
}
function shortNote(l) {
  const c = compoundById(l.compoundId);
  return l.short
    ? `Logged ${fmtAmount(l.doseMg, c)}, but that vial only had ${fmtAmount(l.doseMg - l.short, c)} left, so ${fmtAmount(l.short, c)} did not come off stock.`
    : "";
}
function fillVialFromBatch(e) {
  const t = batchById(e.batchId);
  t && ((e.vialMg = toNum(t.vialMg)), toNum(t.bacMl) && (e.bacMl = toNum(t.bacMl)));
}
function newVialNote(e) {
  const t = batchById(e.batchId),
    n = compoundById(e.compoundId);
  return (protocolById(e.protocolId) || {}).pen
    ? "Logged. That started a new pen."
    : t
      ? `Logged. That opened a new ${n ? n.name : ""} vial, counted as mixed with ${fmt(toNum(t.bacMl), 2)} mL like the last one. If you used a different amount, change it on Stock.`
      : "";
}
function noUnitsNote(e, t, n) {
  return "taken" !== n || e.pen || toNum(t.units) > 0
    ? ""
    : t.batchId
      ? `Logged, but no units worked out — ${compoundName(e.compoundId)} has no water entered for its vial. The dose still came off stock; add the water on Stock.`
      : pinFinished(e)
        ? `Logged, but stock was not touched: ${PIN_DONE} Change it in the protocol or on the log screen.`
        : `Logged, but no units worked out — ${compoundName(e.compoundId)} has no vial in stock, so stock was not touched.`;
}
function useSupplies(e) {
  let n = !1;
  for (const t of appData.supplies) t.per === e && ((t.count = Math.max(0, toNum(t.count) - toNum(t.each || 1))), (n = !0));
  return n;
}
function returnSupplies(e) {
  for (const t of appData.supplies) t.per === e && (t.count = toNum(t.count) + toNum(t.each || 1));
}
function protocolsView() {
  const e = htmlEl('<div class="stack"></div>'),
    t = htmlEl(
      `<div class="head"><div><h1>Protocols</h1>\n    <p>${appData.protocols.filter((e) => e.active).length} active. A protocol is one compound on one dose and one schedule, optionally for a set number of weeks.</p></div>\n    <button class="btn" data-newproto="1">New protocol</button></div>`,
    );
  if ((e.appendChild(t), !appData.protocols.length))
    return (
      e.appendChild(
        htmlEl(
          '<div class="panel"><div class="empty"><b>No protocols yet</b>Add one to get a schedule, a draw and a stock countdown.</div></div>',
        ),
      ),
      e
    );
  let n = htmlEl('<div class="grid2"></div>'),
    a = !1;
  for (const t of sortProtocols()) {
    t.active ||
      a ||
      ((a = !0),
      e.appendChild(n),
      e.appendChild(htmlEl('<div class="eyebrow" style="margin:6px 0 -4px">Not running</div>')),
      (n = htmlEl('<div class="grid2"></div>')));
    const s = compoundById(t.compoundId),
      o = doseMath(t),
      i = t.split
        ? openSlotsToday(t).length
          ? null
          : (() => {
              const st = doseSlots(t).map((x) => logFor(t.id, todayIso(), x).status),
                m = st.filter((x) => "missed" === x).length,
                k = st.filter((x) => "skipped" === x).length;
              return {
                status: m ? "missed" : k === st.length ? "skipped" : "taken",
                txt: m
                  ? 2 === m ? "Both missed today" : "1 missed today"
                  : k === st.length ? "Both skipped today" : k ? "1 logged, 1 skipped" : "Both doses logged",
              };
            })()
        : logFor(t.id, todayIso()),
      l = weeksLeft(t),
      d = t.active ? nextDueDate(t, isDue(t, todayIso()) && !openSlotsToday(t).length ? addDays(todayIso(), 1) : todayIso()) : null,
      r = cyclePosition(t, todayIso()),
      c = t.cycling && !r.on;
    let u = null;
    if (c)
      for (let e = 1; e <= 400; e++) {
        const n = addDays(todayIso(), e);
        if (cyclePosition(t, n).on) {
          u = n;
          break;
        }
      }
    const p = nextDoseChange(t, todayIso());
    n.appendChild(
      htmlEl(
        `<div class="panel"><div class="pbody">\n      <div class="spread" style="margin-bottom:2px"><b style="font-size:17px">${esc(s.name)}</b>\n        ${t.active ? (c ? '<span class="pill">Resting</span>' : i ? `<span class="pill ${"taken" === i.status ? "done" : "skipped" === i.status ? "" : "late"}">${i.txt || ("taken" === i.status ? "Logged today" : "skipped" === i.status ? "Skipped today" : "Missed today")}</span>` : isDue(t, todayIso()) ? `<span class="pill due">${t.split && 1 === openSlotsToday(t).length ? slotLabel(openSlotsToday(t)[0]) + " dose due" : "Due today"}</span>` : '<span class="pill">Scheduled</span>') : '<span class="pill">Paused</span>'}</div>\n      <div class="muted tiny" style="margin-bottom:12px">${esc(fmt(toNum(o.dose), 3))} ${esc("iu" === o.unit ? "IU" : o.unit)}${o.phase && o.phase.of ? ` · phase ${o.phase.phase} of ${o.phase.of}${o.phase.holding ? ", held" : ""}` : ""} · ${esc(scheduleText(t))} · ${esc(t.route || "SubQ")}</div>\n      ${blendText(t, o.dose, o.unit) ? `<div class="blsplit">${esc(blendText(t, o.dose, o.unit))}</div>` : ""}\n      ${blankPhaseCount(t) ? `<div class="note warn" style="margin:0 0 12px"><span>⚠</span><span>${blankPhaseCount(t)} titration step${1 === blankPhaseCount(t) ? " has" : "s have"} no length, so ${1 === blankPhaseCount(t) ? "it is" : "they are"} being skipped and the dose above is off. Tap Edit and give ${1 === blankPhaseCount(t) ? "it" : "each of them"} a duration.</span></div>` : ""}\n      ${c ? `<div class="note" style="margin:0 0 12px"><span>ⓘ</span><span>Resting${u ? ` until ${esc(shortDateYear(u))}` : ""}. Nothing is scheduled meanwhile.</span></div>` : ""}\n      ${p ? `<div class="tiny muted" style="margin:-6px 0 12px">Next change ${esc(shortDateYear(p.date))}: ${fmt(toNum(p.dose.dose), 3)} ${"iu" === p.dose.unit ? "IU" : p.dose.unit} · ${esc(schedKindText(scheduleOn(t, p.date)))}</div>` : ""}\n      <div class="grid2" style="gap:10px">\n        <div><div class="eyebrow" style="margin-bottom:2px">Next shot</div><b>${d ? esc(relativeDay(d)) : "—"}</b></div>\n        <div><div class="eyebrow" style="margin-bottom:2px">Length</div>\n          <b>${toNum(t.weeks) ? esc(t.weeks) + " weeks" : "Open ended"}</b>\n          ${null !== l ? `<div class="tiny muted">${l <= 0 ? "Finished" : fmt(l, 1) + " weeks left"}</div>` : ""}</div>\n        <div><div class="eyebrow" style="margin-bottom:2px">Draw</div><b class="mono">${t.pen ? "Pen" : o.units ? fmt(o.units, 1) + "u" : "—"}</b>\n          <div class="tiny muted">${t.pen ? "nothing to draw" : o.batch ? esc(batchText(o.batch)) : "no vial in stock"}</div></div>\n        <div><div class="eyebrow" style="margin-bottom:2px">Stock</div><b class="mono">${esc(fmtAmount(stockMg(t.compoundId), s))}</b></div>\n      </div>\n      ${toNum(t.weeks) ? `<div class="bar" style="margin:12px 0 0"><i style="width:${Math.max(0, Math.min(100, 100 * (1 - (l || 0) / toNum(t.weeks))))}%;background:${s.color}"></i></div>` : ""}\n      <div class="row" style="margin-top:14px">\n        <button class="btn" style="flex:1" data-logfor="${t.id}">Log a shot</button>\n        <button class="btn ghost" data-pauseproto="${t.id}">${t.active ? "Pause" : "Resume"}</button>\n        <button class="btn ghost" data-editproto="${t.id}">Edit</button></div>\n    </div></div>`,
      ),
    );
  }
  return (e.appendChild(n), e);
}
function blendText(e, t, n) {
  if (!e || !e.blend) return "";
  const a = (e.parts || []).filter((e) => e.name && toNum(e.dose) > 0),
    s = a.reduce((e, t) => e + toNum(t.dose), 0);
  if (a.length < 1 || !s) return "";
  const o = "iu" === n ? "IU" : n;
  return a.map((e) => `${e.name} ${fmt((toNum(t) * toNum(e.dose)) / s, 3)} ${o}`).join(" + ");
}