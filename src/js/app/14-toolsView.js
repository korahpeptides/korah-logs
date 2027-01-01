
function toolsView() {
  const e = htmlEl('<div class="stack"></div>');
  e.appendChild(
    htmlEl(
      '<div class="head"><div><h1>Tools</h1>\n    <p>Calculators for the questions that come before anything is recorded. Nothing here changes your stock or your logs.</p></div></div>',
    ),
  );
  const t = htmlEl('<div class="grid2"></div>'),
    n = sortBatches(appData.batches.filter((e) => "finished" !== e.status))
      .map((e) => {
        const t = compoundById(e.compoundId);
        return `<option value="${e.id}">${esc(t ? t.name : "?")} · ${esc(e.vialMg)} ${massUnit(t)}${e.bacMl ? " in " + esc(e.bacMl) + " mL" : ""}</option>`;
      })
      .join(""),
    a = htmlEl(
      `<div class="panel"><h2>Draw calculator</h2><div class="pbody">\n    <p class="tiny muted" style="margin:0 0 12px">What to pull for a dose, from a vial mixed with a known amount of water.</p>\n    <div class="field"><label for="a-from">Start from a vial in stock</label>\n      <select id="a-from"><option value="">Enter the numbers myself</option>${n}</select>\n      <span class="hint">Fills the fields in. Change any of them afterwards.</span></div>\n    <div class="fgrid">\n      <div class="field"><label for="a-vial">Vial strength</label>\n        <div class="unitwrap"><input id="a-vial" type="number" step="any" min="0" value="${toolsDraw.vialMg}">\n          <select id="a-vu"><option value="mg"${"iu" !== toolsDraw.vialUnit ? " selected" : ""}>mg</option>\n            <option value="iu"${"iu" === toolsDraw.vialUnit ? " selected" : ""}>IU</option></select></div></div>\n      <div class="field"><label for="a-bac">Water added (mL)</label><input id="a-bac" type="number" step="any" min="0" value="${toolsDraw.bacMl}">\n        <span class="hint">Bacteriostatic water the vial was mixed with.</span></div></div>\n    <div class="fgrid">\n      <div class="field"><label for="a-dose">Dose</label>\n        <div class="unitwrap"><input id="a-dose" type="number" step="any" min="0" value="${toolsDraw.dose}">\n          <select id="a-unit"><option value="mg"${"mg" === toolsDraw.unit ? " selected" : ""}>mg</option><option value="mcg"${"mcg" === toolsDraw.unit ? " selected" : ""}>mcg</option><option value="iu"${"iu" === toolsDraw.unit ? " selected" : ""}>IU</option></select></div></div>\n      <div class="field"><label for="a-barrel">Syringe barrel</label><select id="a-barrel">\n        <option value="100"${100 == toolsDraw.barrel ? " selected" : ""}>1 mL (100 units)</option>\n        <option value="50"${50 == toolsDraw.barrel ? " selected" : ""}>0.5 mL (50 units)</option>\n        <option value="30"${30 == toolsDraw.barrel ? " selected" : ""}>0.3 mL (30 units)</option></select></div></div>\n    <div id="a-out"></div></div></div>`,
    ),
    s = () => {
      toolsDraw = {
        vialMg: toNum(a.querySelector("#a-vial").value),
        bacMl: toNum(a.querySelector("#a-bac").value),
        dose: toNum(a.querySelector("#a-dose").value),
        unit: a.querySelector("#a-unit").value,
        vialUnit: a.querySelector("#a-vu").value,
        barrel: +a.querySelector("#a-barrel").value,
        from: a.querySelector("#a-from").value,
      };
      const e = { base: "iu" === toolsDraw.vialUnit ? "iu" : "mg" },
        t = ("iu" === toolsDraw.vialUnit) != ("iu" === toolsDraw.unit),
        n = toMg(toolsDraw.dose, toolsDraw.unit),
        s = drawMath(toolsDraw.vialMg, toolsDraw.bacMl, n),
        o = toolsDraw.vialMg - Math.floor(s.perVial) * n;
      a.querySelector("#a-out").innerHTML =
        `\n      <div style="background:var(--surface-2);border:1px solid var(--rule-soft);border-radius:7px;padding:12px">\n        <div class="eyebrow" style="margin:0 0 4px">Draw</div>\n        <div class="big-read">${fmt(s.units, 1)}<small> units</small></div>\n        ${syringeSvg(s.units, toolsDraw.barrel, { compact: !0 })}\n        <div class="tiny muted">${fmt(s.volMl, 3)} mL · ${fmt(s.conc, 2)} ${concUnit(e)}</div>\n        <div class="tiny muted">Makes ${fmt(s.perVial, s.perVial % 1 ? 1 : 0)} doses${o > 5e-4 ? `, with ${fmtAmount(o, e)} left over` : ", with nothing left over"}.</div>\n        ${t ? `<div class="tiny" style="color:var(--due);margin-top:6px">The vial is in ${"iu" === toolsDraw.vialUnit ? "IU" : "mg"} but the dose is in ${"iu" === toolsDraw.unit ? "IU" : toolsDraw.unit}. IU has no fixed mg equivalent, so put both in the same unit or this figure means nothing.</div>` : ""}\n        ${s.units > toolsDraw.barrel ? '<div class="tiny" style="color:var(--alert);margin-top:6px">More than the barrel holds. Use less water, or split the dose.</div>' : ""}\n        ${s.units && s.units < 3 ? '<div class="tiny" style="color:var(--due);margin-top:6px">Under 3 units is hard to measure. More water spreads the same dose over more units.</div>' : ""}\n      </div>`;
    };
  (a.querySelectorAll("input,select").forEach((e) => e.addEventListener("input", s)),
    a.querySelector("#a-from").addEventListener("change", (e) => {
      const t = batchById(e.target.value);
      if (t) {
        ((a.querySelector("#a-vial").value = t.vialMg),
          (a.querySelector("#a-bac").value = t.bacMl || ""),
          (a.querySelector("#a-vu").value = isIU(compoundById(t.compoundId)) ? "iu" : "mg"));
        const e = calcDose(t.compoundId);
        e && ((a.querySelector("#a-dose").value = e.dose), (a.querySelector("#a-unit").value = e.unit));
      }
      s();
    }));
  const o = htmlEl(
      `<div class="panel"><h2>Mixing calculator</h2><div class="pbody">\n    <p class="tiny muted" style="margin:0 0 12px">How much water to add so a dose lands on the syringe mark you want.</p>\n    <div class="field"><label for="b-from">Start from a vial in stock</label>\n      <select id="b-from"><option value="">Enter the numbers myself</option>${n}</select></div>\n    <div class="field"><label for="b-vial">Vial strength</label>\n      <div class="unitwrap"><input id="b-vial" type="number" step="any" min="0" value="${toolsReverse.vialMg}">\n        <select id="b-vu"><option value="mg"${"iu" !== toolsReverse.vialUnit ? " selected" : ""}>mg</option>\n          <option value="iu"${"iu" === toolsReverse.vialUnit ? " selected" : ""}>IU</option></select></div></div>\n    <div class="fgrid">\n      <div class="field"><label for="b-dose">Dose</label>\n        <div class="unitwrap"><input id="b-dose" type="number" step="any" min="0" value="${toolsReverse.dose}">\n          <select id="b-unit"><option value="mg"${"mg" === toolsReverse.unit ? " selected" : ""}>mg</option><option value="mcg"${"mcg" === toolsReverse.unit ? " selected" : ""}>mcg</option><option value="iu"${"iu" === toolsReverse.unit ? " selected" : ""}>IU</option></select></div></div>\n      <div class="field"><label for="b-units">Draw per shot (units)</label><input id="b-units" type="number" step="any" min="0" value="${toolsReverse.units}">\n        <span class="hint" id="b-ml"></span></div></div>\n    <div id="b-out"></div></div></div>`,
    ),
    i = () => {
      toolsReverse = {
        vialMg: toNum(o.querySelector("#b-vial").value),
        dose: toNum(o.querySelector("#b-dose").value),
        unit: o.querySelector("#b-unit").value,
        vialUnit: o.querySelector("#b-vu").value,
        units: toNum(o.querySelector("#b-units").value),
        from: o.querySelector("#b-from").value,
      };
      const e = { base: "iu" === toolsReverse.vialUnit ? "iu" : "mg" },
        t = ("iu" === toolsReverse.vialUnit) != ("iu" === toolsReverse.unit),
        n = toMg(toolsReverse.dose, toolsReverse.unit),
        a = waterMath(toolsReverse.vialMg, n, toolsReverse.units);
      ((o.querySelector("#b-ml").textContent = `${fmt(toolsReverse.units / UNITS_PER_ML, 3)} mL on the syringe`),
        (o.querySelector("#b-out").innerHTML =
          `\n      <div style="background:var(--surface-2);border:1px solid var(--rule-soft);border-radius:7px;padding:12px;display:flex;gap:14px;align-items:flex-start">\n        <div style="flex:none;text-align:center">${vialSvg(1, "var(--signal)", 52)}\n          <div class="tiny muted" style="margin-top:4px">${a.waterMl ? niceCeil(a.waterMl) + " mL vial" : ""}</div></div>\n        <div style="flex:1">\n          <div class="eyebrow" style="margin:0 0 4px">Mix with</div>\n          <div class="big-read">${fmt(a.waterMl, 2)}<small> mL</small></div>\n          <div class="tiny muted" style="margin-top:8px">Your dose lands exactly on that mark.</div>\n          <div class="tiny muted">${fmt(a.conc, 2)} ${concUnit(e)}</div>\n          <div class="tiny muted">Makes ${fmt(a.perVial, a.perVial % 1 ? 1 : 0)} doses.</div>\n          ${t ? '<div class="tiny" style="color:var(--due);margin-top:6px">Vial and dose are in different units. IU does not convert to mg — match them up.</div>' : ""}\n        </div></div>`));
    };
  (o.querySelectorAll("input,select").forEach((e) => e.addEventListener("input", i)),
    o.querySelector("#b-from").addEventListener("change", (e) => {
      const t = batchById(e.target.value);
      if (t) {
        ((o.querySelector("#b-vial").value = t.vialMg),
          (o.querySelector("#b-vu").value = isIU(compoundById(t.compoundId)) ? "iu" : "mg"));
        const e = calcDose(t.compoundId);
        e && ((o.querySelector("#b-dose").value = e.dose), (o.querySelector("#b-unit").value = e.unit));
      }
      i();
    }),
    t.appendChild(a),
    t.appendChild(o),
    e.appendChild(t));
  const l = [...new Set(appData.batches.filter((e) => "finished" !== e.status).map((e) => e.compoundId))];
  if (l.length) {
    // b113: starts from the protocol as it is ("plan" = its own schedule), for every compound picked
    const plan = (cid) => appData.protocols.find((e) => e.compoundId === cid && e.active),
      startFrom = (cid) => {
        const e = plan(cid),
          t = e ? doseOn(e, todayIso()) : { dose: "", unit: isIU(compoundById(cid)) ? "iu" : "mg" };
        toolsRunway = { cid, dose: t.dose, unit: t.unit || "mg", freq: e ? "plan" : "daily", addVials: toolsRunway.addVials, vialMg: toolsRunway.vialMg };
      },
      planText = (cid) => (plan(cid) ? `Same as your protocol (${scheduleText(plan(cid))})` : "Same as your protocol");
    (!toolsRunway.cid || !l.includes(toolsRunway.cid) || ("plan" === toolsRunway.freq && !plan(toolsRunway.cid))) &&
      startFrom(l.includes(toolsRunway.cid) ? toolsRunway.cid : l[0]);
    const t = htmlEl(
        `<div class="panel"><h2>Runway simulator</h2><div class="pbody">\n      <p class="tiny muted" style="margin:0 0 12px">How long your stock lasts at a dose you are thinking about, rather than the one you are on.</p>\n      <div class="fgrid3">\n        <div class="field"><label for="c-c">Compound</label><select id="c-c">${l
          .map((e) => {
            const t = compoundById(e);
            return `<option value="${e}"${toolsRunway.cid === e ? " selected" : ""}>${esc(t.name)}</option>`;
          })
          .join(
            "",
          )}</select>\n          <span class="hint" id="c-hand"></span></div>\n        <div class="field"><label for="c-d">Dose to try</label>\n          <div class="unitwrap"><input id="c-d" type="number" step="any" min="0" value="${esc(toolsRunway.dose)}">\n            <select id="c-u"><option value="mg"${"mg" === toolsRunway.unit ? " selected" : ""}>mg</option><option value="mcg"${"mcg" === toolsRunway.unit ? " selected" : ""}>mcg</option><option value="iu"${"iu" === toolsRunway.unit ? " selected" : ""}>IU</option></select></div>\n          <span class="hint" id="c-now"></span></div>\n        <div class="field"><label for="c-f">How often</label><select id="c-f">\n          <option value="plan"${"plan" === toolsRunway.freq ? " selected" : ""}${plan(toolsRunway.cid) ? "" : " disabled hidden"}>${esc(planText(toolsRunway.cid))}</option>\n          <option value="daily"${"daily" === toolsRunway.freq ? " selected" : ""}>Daily</option>\n          <option value="2"${"2" === toolsRunway.freq ? " selected" : ""}>Every other day</option>\n          <option value="3"${"3" === toolsRunway.freq ? " selected" : ""}>Every 3 days</option>\n          <option value="7"${"7" === toolsRunway.freq ? " selected" : ""}>Weekly</option>\n          <option value="twice"${"twice" === toolsRunway.freq ? " selected" : ""}>Twice a day</option></select></div></div>\n      <div class="fgrid">\n        <div class="field"><label for="c-av">Vials to add</label><input id="c-av" type="number" min="0" step="1" value="${esc(toolsRunway.addVials)}"><span class="hint">Optional</span></div>\n        <div class="field"><label for="c-vm">Of what size (<span id="c-vu">${massUnit(compoundById(toolsRunway.cid))}</span>)</label><input id="c-vm" type="number" step="any" min="0" value="${esc(toolsRunway.vialMg)}" placeholder=""></div></div>\n      <div id="c-out"></div></div></div>`,
      ),
      n = () => {
        toolsRunway = {
          cid: t.querySelector("#c-c").value,
          dose: toNum(t.querySelector("#c-d").value),
          unit: t.querySelector("#c-u").value,
          freq: t.querySelector("#c-f").value,
          addVials: toNum(t.querySelector("#c-av").value),
          vialMg: toNum(t.querySelector("#c-vm").value),
        };
        const e = stockMg(toolsRunway.cid) + toolsRunway.addVials * toolsRunway.vialMg,
          n = toMg(toolsRunway.dose, toolsRunway.unit),
          a = "daily" === toolsRunway.freq ? 1 : "twice" === toolsRunway.freq ? 2 : 1 / toNum(toolsRunway.freq),
          s = n > 0 ? Math.floor(e / n) : null,
          o = "plan" === toolsRunway.freq && plan(toolsRunway.cid) ? (n > 0 ? runOutDays(e, [plan(toolsRunway.cid)], n) : null) : null !== s && a > 0 ? Math.floor(s / a) : null,
          i = toNum(appData.settings.targetDays) || 90,
          l = daysLeft(toolsRunway.cid);
        t.querySelector("#c-hand").textContent = `${fmtAmount(stockMg(toolsRunway.cid), compoundById(toolsRunway.cid))} on hand`;
        const r = appData.protocols.find((e) => e.compoundId === toolsRunway.cid && e.active),
          c = r ? doseOn(r, todayIso()) : null;
        ((t.querySelector("#c-now").textContent = c
          ? `You take ${fmt(toNum(c.dose), 3)} ${"iu" === c.unit ? "IU" : c.unit} at the moment${c.of ? ` — phase ${c.phase} of ${c.of}${c.holding ? ", held" : ""}` : ""}.`
          : ""),
          (t.querySelector("#c-out").innerHTML =
            `\n        <div style="background:var(--surface-2);border:1px solid var(--rule-soft);border-radius:7px;padding:12px">\n          <div class="eyebrow" style="margin:0 0 4px">Your stock lasts</div>\n          <div class="big-read" style="color:${null === o ? "var(--ink-2)" : o >= i ? "var(--done)" : o < 0.34 * i ? "var(--alert)" : "var(--due)"}">${null === o ? "—" : fmtDuration(o)}<small> left</small></div>\n          <div class="bar ${null === o ? "" : o >= i ? "good" : o < 0.34 * i ? "bad" : "warn"}" style="margin:10px 0 8px">\n            <i style="width:${null === o ? 0 : Math.min(100, (o / i) * 100)}%"></i></div>\n          <div class="tiny muted">${null === s ? "Enter a dose." : `${s} doses left${null === o ? "" : ` · until ${shortDateYear(addDays(todayIso(), o))}`}`}</div>\n          <div class="tiny muted">${fmtAmount(e, compoundById(toolsRunway.cid))} on hand${toolsRunway.addVials ? ` (including ${toolsRunway.addVials} new vial${toolsRunway.addVials > 1 ? "s" : ""})` : ""}</div>\n          <div class="tiny muted">As things stand: ${null === l ? "no active protocol" : fmtDuration(l) + " left"}</div>\n        </div>`));
      };
    (t.querySelectorAll("input,select").forEach((e) => e.addEventListener("input", n)),
      t.querySelector("#c-c").addEventListener("change", () => {
        const cid = t.querySelector("#c-c").value,
          e = currentBatch(cid),
          po = t.querySelector('#c-f option[value="plan"]');
        (startFrom(cid),
          (t.querySelector("#c-d").value = toolsRunway.dose),
          (t.querySelector("#c-u").value = toolsRunway.unit),
          (po.textContent = planText(cid)),
          (po.disabled = po.hidden = !plan(cid)),
          (t.querySelector("#c-f").value = toolsRunway.freq),
          (t.querySelector("#c-vu").textContent = massUnit(compoundById(cid))),
          e && (t.querySelector("#c-vm").value = e.vialMg),
          n());
      }),
      e.appendChild(t),
      setTimeout(n, 0));
  }
  return (
    setTimeout(() => {
      (s(), i());
    }, 0),
    e
  );
}
const SYNC_LISTS = [
    "compounds",
    "protocols",
    "batches",
    "solutions",
    "supplies",
    "logs",
    "metrics",
    "weights",
    "labTests",
    "labDraws",
    "insights",
    "insGuides",
    "workouts",
    "woRoutines",
    "woExercises",
    "checkins",
    "alerts",
  ],
  OWN_SYNC_SITE =
    /^my\.korahpeptides\.com$/i.test(location.hostname) || /^rickspeptidetracker\./i.test(location.hostname),
  COMMUNITY_FIREBASE =
    'const firebaseConfig = {\n  apiKey: "AIzaSyCII6ZuPDIFfanFXNqX_QaKG7W5_B7-pYg",\n  authDomain: "korah-peptides.firebaseapp.com",\n  projectId: "korah-peptides",\n  storageBucket: "korah-peptides.firebasestorage.app",\n  messagingSenderId: "28465208707",\n  appId: "1:28465208707:web:09df25830f07778cc06ab6"\n};',
  SHARED_SYNC = !OWN_SYNC_SITE && !!COMMUNITY_FIREBASE.trim(),
  SYNC_HERE = OWN_SYNC_SITE || SHARED_SYNC,
  syncConfigText = () => (SHARED_SYNC ? COMMUNITY_FIREBASE : (appData.settings && appData.settings.sync && appData.settings.sync.config) || ""),
  FIREBASE_VERSIONS = ["12.18.0", "11.10.0", "10.14.1"];
let fb = null,
  syncing = !1,
  syncTimer = null,
  seenItems = {},
  seenSettings = {}, // b77: last-seen value of each setting (kept apart from seenItems, whose unknown keys count as deletions)
  syncState = { status: "off", msg: "", at: 0 };
function itemText(e) {
  const t = {};
  for (const n in e) "_m" !== n && "_mk" !== n && (t[n] = e[n]);
  return JSON.stringify(t);
}
function stampChanges() {
  const e = Date.now(),
    t = {};
  for (const n of SYNC_LISTS)
    for (const a of appData[n] || []) {
      if (!a || !a.id) continue;
      t[a.id] = 1;
      const n = itemText(a);
      seenItems[a.id] !== n && ((a._m = e), (seenItems[a.id] = n));
    }
  appData._del = appData._del || {};
  // b77: "__settings" is not an item; before b77 it was marked deleted and re-stamped on every save.
  for (const n in seenItems) "__settings" === n || t[n] || appData._del[n] || ((appData._del[n] = e), delete seenItems[n]);
  const n = itemText(appData.settings || {});
  seenItems.__settings !== n && ((appData.settings._m = e), (seenItems.__settings = n));
  // b77: each setting gets its own change time, so two devices changing different settings both keep theirs.
  const st = appData.settings || {};
  st._mk = st._mk || {};
  for (const k in st) {
    if ("_m" === k || "_mk" === k) continue;
    const v = JSON.stringify(st[k]);
    seenSettings[k] !== v && ((st._mk[k] = e), (seenSettings[k] = v));
  }
}
function rememberSeen() {
  seenItems = {};
  for (const e of SYNC_LISTS) for (const t of appData[e] || []) t && t.id && (seenItems[t.id] = itemText(t));
  seenItems.__settings = itemText(appData.settings || {});
  seenSettings = {};
  for (const k in appData.settings || {}) "_m" !== k && "_mk" !== k && (seenSettings[k] = JSON.stringify(appData.settings[k]));
}
function mergeData(e, t) {
  const n = Object.assign({}, t._del || {});
  for (const t in e._del || {}) n[t] = Math.max(n[t] || 0, e._del[t]);
  const a = emptyData();
  a._del = n;
  for (const s of SYNC_LISTS) {
    const o = {};
    for (const e of t[s] || []) e && e.id && (o[e.id] = e);
    for (const t of e[s] || []) {
      if (!t || !t.id) continue;
      const e = o[t.id];
      (!e || (t._m || 0) >= (e._m || 0)) && (o[t.id] = t);
    }
    a[s] = Object.keys(o)
      .map((e) => o[e])
      .filter((e) => !(n[e.id] && n[e.id] > (e._m || 0)));
  }
  a.settings = mergeSettings(e.settings || {}, t.settings || {});
  // b79: deletion markers are kept 90 days, long enough for every device to have synced since, then dropped
  // (a device that has not synced for 90 days could bring a deleted item back). "__" keys were never items.
  const cut = Date.now() - DEL_KEEP_DAYS * 864e5;
  for (const k in a._del) (k.startsWith("__") || a._del[k] < cut) && delete a._del[k];
  return a;
}
const DEL_KEEP_DAYS = 90;
// b113: a sync used to swap the settings for a new object, while an open page (Settings) still wrote to the old one,
// so the next change was lost. Now the merged values go into the object already in use.
function adoptSettings(old, now) {
  const plain = (x) => x && "object" == typeof x && !Array.isArray(x);
  if (!plain(old) || old === now) return now;
  for (const k of Object.keys(old)) k in now || delete old[k];
  for (const k of Object.keys(now)) old[k] = old[k] !== now[k] && plain(old[k]) && plain(now[k]) ? adoptSettings(old[k], now[k]) : now[k];
  return old;
}
// b77: merge settings one by one. Each side's change time per setting is in _mk; a copy from before b77
// has none, so its whole-settings time (_m) stands in. Ties keep this device's value.
function mergeSettings(mine, theirs) {
  const myAll = mine._m || 0,
    theirAll = theirs._m || 0,
    myKeys = mine._mk || {},
    theirKeys = theirs._mk || {},
    out = Object.assign(emptyData().settings, theirAll > myAll ? theirs : mine),
    times = {};
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    if ("_m" === k || "_mk" === k) continue;
    const inMine = k in mine,
      inTheirs = k in theirs,
      myT = inMine ? myKeys[k] || myAll : 0,
      theirT = inTheirs ? theirKeys[k] || theirAll : 0;
    out[k] = inTheirs && (!inMine || theirT > myT) ? theirs[k] : mine[k];
    times[k] = Math.max(myT, theirT);
  }
  out._m = Math.max(myAll, theirAll);
  out._mk = times;
  return out;
}