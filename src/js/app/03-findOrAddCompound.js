
function findOrAddCompound(e) {
  const t = findCompound(e);
  if (t) return t;
  const n = COMPOUND_LIST.find((t) => t[0].toLowerCase() === String(e).trim().toLowerCase()),
    a = {
      id: newId(),
      name: String(e).trim(),
      halfLife: n ? n[1] : "",
      route: n ? n[2] : "SubQ",
      base: (n && n[3]) || "mg",
      color: COMPOUND_COLORS[appData.compounds.length % COMPOUND_COLORS.length],
      notes: "",
    };
  return (appData.compounds.push(a), a);
}
const UNITS_PER_ML = 100;
function batchConc(e) {
  return e && toNum(e.bacMl) ? toNum(e.vialMg) / toNum(e.bacMl) : 0;
}
function batchText(e) {
  if (!e) return "";
  const t = compoundById(e.compoundId),
    n = toNum(e.bacMl);
  return `${fmt(toNum(e.vialMg), 2)} ${massUnit(t)}${n ? ` in ${fmt(n, 2)} mL` : " · not mixed yet"}`;
}
function doseMath(e, t) {
  const n = compoundById(e.compoundId),
    a = currentBatch(e.compoundId),
    s = e.pen ? 0 : batchConc(a),
    o = doseOn(e, t || todayIso()),
    i = toMg(o.dose, o.unit),
    l = s > 0 ? i / s : 0;
  return {
    conc: s,
    doseMg: i,
    volMl: l,
    units: l * UNITS_PER_ML,
    compound: n,
    batch: a,
    dose: o.dose,
    unit: o.unit,
    phase: o,
  };
}
function drawMath(e, t, n) {
  const a = toNum(t) > 0 ? toNum(e) / toNum(t) : 0,
    s = a > 0 ? n / a : 0;
  return { conc: a, volMl: s, units: s * UNITS_PER_ML, perVial: n > 0 ? toNum(e) / n : 0 };
}
function waterMath(e, t, n) {
  const a = toNum(n) / UNITS_PER_ML;
  if (!a || !t) return { waterMl: 0, conc: 0, perVial: 0 };
  const s = t / a;
  return { waterMl: toNum(e) / s, conc: s, perVial: toNum(e) / t };
}
function niceCeil(e) {
  for (const t of [1, 2, 3, 5, 10, 20, 30]) if (e <= t) return t;
  return Math.ceil(e);
}
const UNIT_DAYS = { days: 1, weeks: 7, months: 30, years: 365 };
const periodDays = (e, t) => Math.max(0, Math.round(toNum(e) * (UNIT_DAYS[t] || 7)));
function cyclePosition(e, t) {
  const n = daysBetween(e.startDate || t, t);
  if (!e.cycling) return { on: !0, elapsedOn: n, block: 0, pos: n, onD: 0, offD: 0 };
  const a = periodDays(e.cycleOnN, e.cycleOnUnit) || 1,
    s = periodDays(e.cycleOffN, e.cycleOffUnit),
    o = a + s;
  if (o <= 0) return { on: !0, elapsedOn: n, block: 0, pos: n, onD: a, offD: s };
  const i = ((n % o) + o) % o,
    l = Math.floor(n / o);
  return {
    on: i < a,
    pos: i,
    block: l,
    onD: a,
    offD: s,
    elapsedOn: "restart" === e.cycleResume ? i : l * a + Math.min(i, a),
  };
}
function phaseList(e) {
  const p = e.phases || [];
  return p.filter((e, i) => e && (toNum(e.dur) > 0 || i === p.length - 1));
}
function blankPhaseCount(e) {
  return e.escalate
    ? (e.phases || []).filter((e, i, p) => e && i < p.length - 1 && !(toNum(e.dur) > 0)).length
    : 0;
}
function doseOn(e, t) {
  const n = phaseList(e);
  if (!e.escalate || !n.length) return { dose: e.dose, unit: e.unit, phase: 0, of: 0 };
  const a = cyclePosition(e, t).elapsedOn;
  let s = 0;
  for (let t = 0; t < n.length; t++) {
    const o = periodDays(n[t].dur, n[t].durUnit);
    if (a < s + o)
      return { dose: n[t].dose, unit: n[t].unit || e.unit, phase: t + 1, of: n.length, daysLeft: s + o - a };
    s += o;
  }
  const o = n[n.length - 1];
  return { dose: o.dose, unit: o.unit || e.unit, phase: n.length, of: n.length, holding: toNum(o.dur) > 0 };
}
function phasesLength(e) {
  return phaseList(e).reduce((e, t) => e + periodDays(t.dur, t.durUnit), 0);
}
function nextDoseChange(e, t) {
  const n = doseOn(e, t);
  for (let a = 1; a <= 400; a++) {
    const s = addDays(t, a),
      o = doseOn(e, s);
    if (o.phase !== n.phase || toNum(o.dose) !== toNum(n.dose)) return { date: s, dose: o };
  }
  return null;
}
function cycleText(e) {
  return e.cycling
    ? `${toNum(e.cycleOnN)} ${e.cycleOnUnit || "weeks"} on / ${toNum(e.cycleOffN)} ${e.cycleOffUnit || "weeks"} off`
    : "";
}
function phaseOn(e, t) {
  if (!e.escalate) return null;
  const n = phaseList(e);
  if (!n.length) return null;
  const a = cyclePosition(e, t).elapsedOn;
  let s = 0;
  for (let i = 0; i < n.length; i++) {
    const o = periodDays(n[i].dur, n[i].durUnit);
    if (i === n.length - 1 || a < s + o) return { p: n[i], st: s, i: i };
    s += o;
  }
  return null;
}
function scheduleOn(e, t) {
  const P = phaseOn(e, t || todayIso());
  return P && P.p.ps
    ? { sched: P.p.ps, days: P.p.pdays, intervalDays: P.p.pint, cycleOn: e.cycleOn, cycleOff: e.cycleOff }
    : e;
}
function phaseScheduleField(e, n) {
  const s = e.ps || "";
  return `<div class="phsch"><span class="tiny muted">Schedule</span><select class="ph-s" aria-label="Phase ${n + 1} schedule">${[
    ["", "Same as the protocol"],
    ["daily", "Every day"],
    ["weekdays", "Certain days"],
    ["interval", "Every N days"],
  ]
    .map(([v, l]) => `<option value="${v}"${s === v ? " selected" : ""}>${l}</option>`)
    .join(
      "",
    )}</select>${"weekdays" === s ? `<div class="daypick">${WEEKDAYS.map((d, i) => `<button type="button" data-pd="${n},${i}" aria-pressed="${(e.pdays || []).includes(i)}">${d}</button>`).join("")}</div>` : ""}${"interval" === s ? `<span class="tiny muted">every</span><input class="ph-i" type="number" min="1" step="1" value="${esc(e.pint || 2)}"><span class="tiny muted">days</span>` : ""}</div>`;
}
const DRAFT_KEY = "protocol:draft";
function draftGet(e) {
  try {
    const x = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (!x || (x.edit || "") !== (e || "") || Date.now() - x.at > 6048e5) return null;
    if (e && !protocolById(e)) return null;
    return x;
  } catch (z) {
    return null;
  }
}
function draftSave(x) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(x));
  } catch (z) {}
}
function draftClear() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (z) {}
}
function timeAgo(a) {
  const m = Math.round((Date.now() - a) / 6e4);
  return m < 1
    ? "just now"
    : m < 60
      ? m + " min ago"
      : m < 1440
        ? Math.round(m / 60) + " h ago"
        : Math.round(m / 1440) + " days ago";
}
function isDue(e, t) {
  if (!e.active) return !1;
  if (e.startDate && t < e.startDate) return !1;
  const n = endDate(e);
  if (n && t > n) return !1;
  let a = daysBetween(e.startDate || t, t);
  if (a < 0) return !1;
  if (e.cycling && !cyclePosition(e, t).on) return !1;
  const H = patternFor(e, t);
  if (!H) return !1;
  e = H;
  const P = phaseOn(e, t),
    S = P && P.p.ps ? { sched: P.p.ps, days: P.p.pdays, intervalDays: P.p.pint } : e;
  S !== e && (a = cyclePosition(e, t).elapsedOn - P.st);
  switch (S.sched) {
    case "daily":
      return !0;
    case "weekdays":
      return (S.days || []).includes(parseDate(t).getDay());
    case "interval":
      return a % Math.max(1, toNum(S.intervalDays)) === 0;
    case "cycle": {
      const t = Math.max(1, toNum(e.cycleOn));
      return a % (t + Math.max(0, toNum(e.cycleOff))) < t;
    }
    default:
      return !1;
  }
}
// Schedule history (b82). A change to the dosing pattern applies from schedFrom on.
// Days before it use the pattern saved in schedHist, or count as not due when it isn't known.
function patternOf(e) {
  return {
    sched: e.sched,
    days: (e.days || []).slice(),
    intervalDays: e.intervalDays,
    cycleOn: e.cycleOn,
    cycleOff: e.cycleOff,
    escalate: !!e.escalate,
    phases: (e.phases || []).map((x) => Object.assign({}, x, x.pdays ? { pdays: x.pdays.slice() } : {})),
  };
}
function patternSig(e) {
  const p = patternOf(e),
    ph = p.escalate ? p.phases : [],
    own = ph.some((x) => x && x.ps);
  return JSON.stringify([
    p.sched,
    "weekdays" === p.sched ? p.days.slice().sort() : 0,
    "interval" === p.sched ? toNum(p.intervalDays) : 0,
    "cycle" === p.sched ? [toNum(p.cycleOn), toNum(p.cycleOff)] : 0,
    own
      ? ph.map((x) => [x.ps || "", "weekdays" === x.ps ? (x.pdays || []).slice().sort() : 0, "interval" === x.ps ? toNum(x.pint) : 0, toNum(x.dur), x.durUnit || ""])
      : 0,
  ]);
}
function patternFor(e, t) {
  if (!e.schedFrom || t >= e.schedFrom) return e;
  const h = (e.schedHist || []).find((x) => t <= x.to && (!x.from || t >= x.from));
  return h ? Object.assign({}, e, h.p) : null;
}
// On save of an edited protocol: move schedFrom to today when the pattern changed and the box was left alone,
// and keep the old pattern for the days before it.
// A change to the phase layout itself (new phases, lengths, "Change on a date") already says when things changed, so it is left alone.
function phaseLayoutSig(e) {
  return JSON.stringify(e.escalate ? (e.phases || []).map((x) => [toNum(x.dur), x.durUnit || ""]) : 0);
}
function keepPatternHistory(old, t) {
  const changed = patternSig(old) !== patternSig(t) && phaseLayoutSig(old) === phaseLayoutSig(t);
  let from = t.schedFrom || "";
  (changed && from === (old.schedFrom || "") && (from = todayIso()), from && from <= (t.startDate || "") && (from = ""));
  let h = [];
  if (from) {
    h = (old.schedHist || [])
      .filter((x) => !x.from || x.from < from)
      .map((x) => Object.assign({}, x, x.to >= from ? { to: addDays(from, -1) } : {}));
    const of = old.schedFrom || "";
    changed && (!of || of < from) && h.push({ from: of, to: addDays(from, -1), p: patternOf(old) });
  }
  ((t.schedFrom = from), (t.schedHist = h));
}
function endDate(e) {
  return toNum(e.weeks) ? addDays(e.startDate, 7 * toNum(e.weeks) - 1) : null;
}
function weeksLeft(e) {
  const t = endDate(e);
  if (!t) return null;
  const n = daysBetween(todayIso(), t) + 1;
  return n <= 0 ? 0 : n / 7;
}
function scheduleText(e) {
  const t = schedKindText(scheduleOn(e)) + (e.split ? " · AM + PM" : "");
  return e.cycling ? `${t} · ${cycleText(e)}` : t;
}
function schedKindText(e) {
  switch (e.sched) {
    case "daily":
      return "Every day";
    case "weekdays":
      return (e.days || []).length
        ? (e.days || [])
            .slice()
            .sort()
            .map((e) => WEEKDAYS[e])
            .join(" · ")
        : "No days chosen";
    case "interval": {
      const t = Math.max(1, toNum(e.intervalDays));
      return 2 === t ? "Every other day" : `Every ${t} days`;
    }
    case "cycle":
      return `${toNum(e.cycleOn)} on / ${toNum(e.cycleOff)} off`;
    default:
      return "—";
  }
}
function dueFraction(e) {
  let t = 0;
  const n = e.startDate && e.startDate > todayIso() ? e.startDate : todayIso();
  for (let a = 0; a < 28; a++) isDue(e, addDays(n, a)) && t++;
  return t / 28;
}
function nextDueDate(e, t) {
  for (let n = 0; n < 800; n++) {
    const a = addDays(t, n);
    if (isDue(e, a)) return a;
  }
  return null;
}
function comingUp(e = 14, t = 6) {
  const n = [];
  for (let a = 0; a < e && n.length < t; a++) {
    const e = addDays(todayIso(), a);
    for (const s of appData.protocols)
      if (isDue(s, e) && (0 !== a || openSlotsToday(s).length) && (n.push({ date: e, protocol: s }), n.length >= t)) break;
  }
  return n;
}
const logFor = (e, t, s) =>
    appData.logs.find((n) => n.protocolId === e && n.date === t && (!s || (n.slot || "am") === s)),
  // Doses a day on a date: AM + PM from the split start date (splitFrom) on, one dose before it.
  doseSlots = (e, dt) => (e && e.split && (!e.splitFrom || (dt || todayIso()) >= e.splitFrom) ? ["am", "pm"] : [""]),
  slotTime = (e, s) => ("pm" === s ? e.time2 || "" : e.time || ""),
  slotLabel = (s) => ("am" === s ? "AM" : "pm" === s ? "PM" : ""),
  openSlotsToday = (e) => doseSlots(e).filter((s) => !logFor(e.id, todayIso(), s)),
  logsOn = (e) => appData.logs.filter((t) => t.date === e);
function dueOn(e) {
  return sortProtocols(appData.protocols.filter((t) => isDue(t, e)));
}
function slotStatus(e, t, s) {
  const n = logFor(e, t, s);
  if (n) return n.status;
  const a = protocolById(e);
  return a && isDue(a, t) ? (t < todayIso() ? "missed" : "scheduled") : null;
}
function adherence(e = 30) {
  let t = 0,
    n = 0;
  for (let a = 0; a < e; a++) {
    const e = addDays(todayIso(), -a);
    for (const a of appData.protocols) {
      if (!isDue(a, e)) continue;
      for (const x of doseSlots(a, e)) {
        const s = logFor(a.id, e, x);
        if (s && "skipped" === s.status) continue; // b86: a skip on purpose doesn't count against adherence
        t++;
        s && "taken" === s.status && n++;
      }
    }
  }
  return { sched: t, taken: n, pct: t ? Math.round((n / t) * 100) : null };
}
function siteLastUsed(e) {
  const t = appData.logs
    .filter((t) => t.site === e && "taken" === t.status)
    .sort((e, t) => (e.date < t.date ? 1 : -1));
  return t.length ? t[0].date : null;
}
function siteRest(e) {
  const t = siteLastUsed(e);
  if (!t) return "fresh";
  const n = daysBetween(t, todayIso());
  return n < 3 ? "recent" : n < 7 ? "soon" : "fresh";
}
function restedSite(e) {
  let t = null,
    n = "9999";
  for (const [e] of SITES) {
    const a = siteLastUsed(e);
    if (!a) return e;
    a < n && ((n = a), (t = e));
  }
  return t;
}
const compoundName = (e) => (compoundById(e) || {}).name || "",
  compareText = (e, t) => String(e || "").localeCompare(String(t || ""), void 0, { sensitivity: "base", numeric: !0 }),
  isRunning = (e) => appData.protocols.some((t) => t.compoundId === e && t.active);
function sortProtocols(e) {
  return (e || appData.protocols)
    .slice()
    .sort(
      (e, t) =>
        (e.active ? 0 : 1) - (t.active ? 0 : 1) ||
        compareText(compoundName(e.compoundId), compoundName(t.compoundId)) ||
        toNum(e.dose) - toNum(t.dose) ||
        compareText(e.id, t.id),
    );
}
function sortCompoundIds(e) {
  return e.slice().sort((e, t) => (isRunning(e) ? 0 : 1) - (isRunning(t) ? 0 : 1) || compareText(compoundName(e), compoundName(t)));
}
function sortCompounds(e) {
  return (e || appData.compounds)
    .slice()
    .sort((e, t) => (isRunning(e.id) ? 0 : 1) - (isRunning(t.id) ? 0 : 1) || compareText(e.name, t.name));
}
function runningOptgroups(e, t, n) {
  const a = e.filter(t),
    s = e.filter((e) => !t(e));
  return a.length && s.length
    ? `<optgroup label="Running">${a.map(n).join("")}</optgroup><optgroup label="Not running">${s.map(n).join("")}</optgroup>`
    : e.map(n).join("");
}
function sortBatches(e) {
  return e
    .slice()
    .sort(
      (e, t) =>
        (isRunning(e.compoundId) ? 0 : 1) - (isRunning(t.compoundId) ? 0 : 1) ||
        compareText(compoundName(e.compoundId), compoundName(t.compoundId)) ||
        toNum(e.vialMg) - toNum(t.vialMg),
    );
}
function stockMg(e) {
  return liveBatches(e).reduce((e, t) => e + toNum(t.sealed) * toNum(t.vialMg) + toNum(t.openMg), 0);
}
function sealedCount(e) {
  return liveBatches(e).reduce((e, t) => e + toNum(t.sealed), 0);
}
function openVialCount(e) {
  return liveBatches(e).filter((e) => toNum(e.openMg) > 0).length;
}
function dailyUse(e) {
  return appData.protocols
    .filter((t) => t.compoundId === e && t.active)
    .reduce((e, t) => {
      const n = doseOn(t, todayIso());
      return e + toMg(n.dose, n.unit) * dueFraction(t) * doseSlots(t).length;
    }, 0);
}
function dosesLeft(e) {
  const t = appData.protocols.filter((t) => t.compoundId === e && t.active);
  if (!t.length) return null;
  const n = doseOn(t[0], todayIso()),
    a = toMg(n.dose, n.unit);
  return a > 0 ? Math.floor(stockMg(e) / a) : null;
}
function daysLeft(e) {
  const t = dailyUse(e);
  return t ? Math.floor(stockMg(e) / t) : null;
}
function stockStatus(e) {
  const t = daysLeft(e),
    n = toNum(appData.settings.targetDays) || 90;
  return null === t
    ? { text: "No protocol", cls: "" }
    : t <= 7
      ? { text: "Almost out", cls: "late" }
      : t < 0.34 * n
        ? { text: "Running low", cls: "due" }
        : t < n
          ? { text: "Below target", cls: "due" }
          : { text: "Well stocked", cls: "done" };
}
function takeFromStock(e, t, n, a) {
  const s = batchById(e);
  if (!s) return null;
  let o = null;
  const i = toNum(s.openMg);
  if ((n || i < t - 1e-9) && toNum(s.sealed) > 0) {
    const e = n ? 0 : Math.max(0, i);
    ((o = openNewVial(s, a)), (o.fromNew = roundTo(t - e, 6)), (s.openMg = Math.max(0, roundTo(toNum(s.openMg) - o.fromNew, 6))));
  } else s.openMg = Math.max(0, roundTo(i - t, 6));
  return (s.openMg <= 0 && toNum(s.sealed) <= 0 && (s.status = "finished"), o);
}
function openNewVial(e, t) {
  const n = {
    tok: newId(),
    prevTok: e.openTok || "",
    prevOpen: toNum(e.openMg),
    prevRecon: e.reconDate || "",
    prevStatus: e.status || "",
    solId: "",
    water: 0,
    fromNew: 0,
  };
  (toNum(t) > 0 &&
    toNum(t) !== toNum(e.bacMl) &&
    ((n.prevBac = null == e.bacMl ? "" : e.bacMl), (e.bacMl = String(toNum(t)))),
    (e.sealed = toNum(e.sealed) - 1),
    (e.openMg = toNum(e.vialMg)),
    (e.reconDate = todayIso()),
    (e.status = "open"),
    (e.openTok = n.tok));
  const a = toNum(e.bacMl);
  if (a) {
    const e = useWater(a);
    e && ((n.solId = e), (n.water = a));
  }
  return n;
}
function undoOpenVial(e, t) {
  if (
    ((e.sealed = toNum(e.sealed) + 1),
    (e.openMg = toNum(t.prevOpen)),
    (e.reconDate = t.prevRecon || ""),
    (e.openTok = t.prevTok || ""),
    (e.status = t.prevStatus || (toNum(t.prevOpen) > 0 ? "open" : "sealed")),
    "prevBac" in t && (e.bacMl = t.prevBac),
    t.solId)
  ) {
    const e = appData.solutions.find((e) => e.id === t.solId);
    e && ((e.ml = roundTo(toNum(e.ml) + toNum(t.water), 3)), returnSupplies("mix"));
  }
}
function returnToStock(e, t) {
  const n = batchById(e);
  n &&
    ((n.openMg = Math.min(toNum(n.vialMg), roundTo(toNum(n.openMg) + t, 6))),
    "finished" === n.status && (n.status = "open"));
}
function usedPercent(e) {
  const t = toNum(e.startVials) * toNum(e.vialMg);
  if (!t) return 0;
  const n = toNum(e.sealed) * toNum(e.vialMg) + toNum(e.openMg);
  return Math.max(0, Math.min(100, 100 * (1 - n / t)));
}
function halfLifeOf(c) {
  if (!c) return 0;
  const v = toNum(c.halfLife);
  if (v) return v;
  const r = COMPOUND_LIST.find((x) => canonicalKey(x[0]) === canonicalKey(c.name));
  return r ? toNum(r[1]) : 0;
}
// b78: level estimate with absorption. Each dose is absorbed over its time to peak, then cleared by its
// half-life (one-compartment model, first-order absorption):
//   amount(h) = dose × ka/(ka−ke) × (e^(−ke·h) − e^(−ka·h)),  ke = ln2 / half-life
// ka is solved from the time to peak: tpeak = ln(ka/ke)/(ka−ke). No time to peak (IV) means no delay.
// Time to peak, in order: the compound's own setting, a published figure (PEAK_TIMES), a rough figure by route (roughPeakTime).
const PEAK_TIMES = new Map(
  [
    ["Semaglutide", 48, "label: 1–3 days"],
    ["Tirzepatide", 24, "label: median 24 h (8–72 h)"],
    ["Liraglutide", 10, "label: 8–12 h"],
    ["Cagrilintide", 48, "phase 1b trial: median 24–72 h"],
  ].map((x) => [canonicalKey(x[0]), x]),
);
function roughPeakTime(route, hl) {
  return "IV" === route ? 0 : "SubQ" === route ? 24 : "IM" === route ? 4 : "Oral" === route ? 2 : 1;
}
function timeToPeak(c, route) {
  if (c && toNum(c.peakTime)) return { h: toNum(c.peakTime), src: "yours" };
  const r = PEAK_TIMES.get(canonicalKey(c.name));
  return r ? { h: r[1], src: "published", note: r[2] } : { h: roughPeakTime(route, halfLifeOf(c)), src: "rough" };
}
function absorbRate(ke, tpeak) {
  if (!tpeak) return 1e9;
  let ka = ke * 2;
  for (let i = 0; i < 20; i++) {
    const f = Math.log(ka / ke) / (ka - ke) - tpeak;
    if (Math.abs(f) < 1e-6) break;
    ka *= 1 + f / tpeak;
  }
  return ka;
}
function fractionInBody(ke, ka, h) {
  if (!h) return 0;
  return (ka / (ka - ke)) * (Math.exp(-ke * h) - Math.exp(-ka * h));
}
function levelAt(cid, ms) {
  const c = compoundById(cid);
  if (!c) return 0;
  const hl = halfLifeOf(c);
  if (!hl) return 0;
  const ke = Math.LN2 / hl;
  let total = 0;
  for (const log of appData.logs.filter((l) => l.compoundId === cid && "taken" === l.status)) {
    const at = new Date(log.at).getTime();
    if (at > ms) continue;
    const h = (ms - at) / 36e5;
    const P = timeToPeak(c, log.route);
    const ka = absorbRate(ke, P.h);
    total += toNum(log.doseMg) * fractionInBody(ke, ka, h);
  }
  return total;
}
function recentPeak(cid) {
  const now = Date.now();
  let pk = 0;
  for (let d = 0; d < 30; d++) {
    const v = levelAt(cid, now - d * 864e5);
    pk = Math.max(pk, v);
  }
  return pk;
}
function lastShot(cid) {
  const logs = appData.logs.filter((l) => l.compoundId === cid && "taken" === l.status).sort((a, b) => (a.date < b.date ? 1 : -1));
  return logs.length ? logs[0] : null;
}
function fmtAmount(mg, c) {
  if (!c) return fmt(mg, 2) + " mg";
  const base = c.base || "mg";
  if ("mcg" === base) return fmt(mg * 1000, 1) + " mcg";
  if ("iu" === base) return fmt(mg, 1) + " IU";
  return fmt(mg, 2) + " mg";
}
function massUnit(c) {
  return (c && c.base) || "mg";
}
function concUnit(c) {
  return massUnit(c) + "/mL";
}
function liveBatches(cid) {
  return appData.batches.filter((b) => b.compoundId === cid && "finished" !== b.status);
}
function currentBatch(cid) {
  const live = liveBatches(cid);
  return live.find((b) => toNum(b.openMg) > 0) || live.find((b) => toNum(b.sealed) > 0) || live[0] || null;
}
function batchById(id) {
  return appData.batches.find((b) => b.id === id) || null;
}
function compoundById(id) {
  return appData.compounds.find((c) => c.id === id) || null;
}
function protocolById(id) {
  return appData.protocols.find((p) => p.id === id) || null;
}
function toMg(dose, unit) {
  const n = toNum(dose);
  return "mcg" === unit ? n / 1000 : "iu" === unit ? n : n;
}
function toNum(x) {
  return Number(x) || 0;
}
function fmt(n, d) {
  return Number(n).toFixed(d).replace(/\.?0+$/, "");
}
function roundTo(n, d) {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}
function todayIso() {
  return isoDate(new Date());
}
function isoDate(d) {
  return d.toISOString().slice(0, 10);
}
function addDays(iso, n) {
  const d = parseDate(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 864e5);
}
function parseDate(iso) {
  return new Date(iso + "T00:00:00");
}
function localDateTime(d) {
  return d.toISOString().slice(0, 16);
}
function splitTime(t) {
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  const ap = h >= 12 ? "PM" : "AM";
  const hh = h % 12 || 12;
  return { t: `${hh}:${String(m).padStart(2, "0")}`, ap };
}
function fullDate(iso) {
  return parseDate(iso).toLocaleDateString(void 0, { weekday: "long", month: "long", day: "numeric" });
}
function relativeDay(iso) {
  const d = daysBetween(todayIso(), iso);
  return 0 === d ? "Today" : 1 === d ? "Tomorrow" : -1 === d ? "Yesterday" : fullDate(iso);
}
function fmtDuration(days) {
  if (days < 1) return "less than a day";
  if (days < 14) return Math.round(days) + " days";
  if (days < 60) return Math.round(days / 7) + " weeks";
  return Math.round(days / 30) + " months";
}
function esc(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function newId() {
  return Math.random().toString(36).slice(2, 10);
}
function htmlEl(html) {
  const d = document.createElement("div");
  d.innerHTML = html;
  return d.firstElementChild;
}
function qs(sel) {
  return document.querySelector(sel);
}
function toast(msg) {
  // simple toast implementation would go here
  console.log(msg);
}
function saveData() {
  localStorage.setItem("korah-logs", JSON.stringify(appData));
}
function useSupplies(kind) {
  // supply tracking
}
function returnSupplies(kind) {
  // return supplies
}
function useWater(ml) {
  // water use
  return null;
}
const COMPOUND_COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ROUTES = ["SubQ", "IM", "Oral", "Nasal", "Topical"];
const SITES = []; // populated elsewhere
const FIG_FRONT = "";
const FIG_BACK = "";
const LAB_ICON = "";
const INS_ICON = "";
const COMMUNITY = false;
const BUILD_STAMP = "b94";
