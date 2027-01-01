
function logView() {
  if (!appData.protocols.length && !appData.compounds.length) {
    const e = htmlEl('<div class="stack"></div>');
    return (
      e.appendChild(
        htmlEl('<div class="head"><div><h1>Log a shot</h1><p>Nothing to log against yet.</p></div></div>'),
      ),
      e.appendChild(
        htmlEl(
          '<div class="panel"><div class="empty"><b>Add a protocol first</b>\n      <button class="btn" data-newproto="1" style="margin-top:10px">New protocol</button></div></div>',
        ),
      ),
      e
    );
  }
  ui.logDraft || (ui.logDraft = newLogDraft());
  const e = ui.logDraft;
  e.route || (e.route = routeOf(protocolById(e.protocolId), e.compoundId));
  const t = htmlEl('<div class="stack"></div>');
  t.appendChild(
    htmlEl(
      '<div class="head"><div><h1>Log a shot</h1>\n    <p>Picking a protocol fills in today’s dose. Change anything before you save it.</p></div></div>',
    ),
  );
  const n = htmlEl('<div class="split"></div>'),
    a = htmlEl('<div class="panel"><div class="pbody" id="lf"></div></div>'),
    s = htmlEl('<div class="stack" id="rf"></div>');
  (n.appendChild(a), n.appendChild(s), t.appendChild(n));
  const o = a.querySelector("#lf");
  o.innerHTML = `\n    <div class="field"><label for="lg-p">Protocol</label>\n      <select id="lg-p"><option value="">Not from a protocol</option>\n        ${runningOptgroups(
    sortProtocols(),
    (e) => e.active,
    (t) => {
      const n = doseOn(t, todayIso());
      return `<option value="${t.id}"${e.protocolId === t.id ? " selected" : ""}>${esc(compoundById(t.compoundId).name)} · ${esc(fmt(toNum(n.dose), 3))} ${esc(n.unit)} · ${esc(routeOf(t, t.compoundId))}${t.split ? " · AM + PM" : ""}</option>`;
    },
  )}\n      </select></div>\n    ${(protocolById(e.protocolId) || {}).split ? `<div class="field"><label>Which dose</label><div class="seg" id="lg-slot">${["am", "pm"].map((s) => `<button type="button" data-sl="${s}" aria-pressed="${e.slot === s}">${slotLabel(s)}${logFor(e.protocolId, isoDate(new Date(e.when)), s) ? " · logged" : ""}</button>`).join("")}</div><span class="hint">This protocol is split into a morning and an evening shot.</span></div>` : ""}\n    <div class="field"><label for="lg-c">Compound</label>\n      <select id="lg-c">${runningOptgroups(
    sortCompounds(),
    (e) => isRunning(e.id),
    (t) => `<option value="${t.id}"${e.compoundId === t.id ? " selected" : ""}>${esc(t.name)}</option>`,
  )}</select></div>\n    <div class="field">\n      <div class="spread"><label for="lg-d" style="margin:0">Dose</label>\n        <div class="seg" id="lg-mode"><button data-mode="amount" aria-pressed="${"amount" === e.mode}">Amount</button>\n          <button data-mode="volume" aria-pressed="${"volume" === e.mode}">Volume</button></div></div>\n      <div class="unitwrap"><input id="lg-d" type="number" step="any" min="0" value="${esc(e.dose)}">\n        ${"amount" === e.mode ? `<select id="lg-u"><option value="mg"${"mg" === e.unit ? " selected" : ""}>mg</option><option value="mcg"${"mcg" === e.unit ? " selected" : ""}>mcg</option><option value="iu"${"iu" === e.unit ? " selected" : ""}>IU</option></select>` : `<select id="lg-u"><option value="units"${"units" === e.unit ? " selected" : ""}>units</option><option value="mL"${"mL" === e.unit ? " selected" : ""}>mL</option></select>`}\n      </div></div>\n    <div id="lg-draw"></div>\n    <div class="field"><label for="lg-purge">Purged priming the needle (units)</label>\n      <input id="lg-purge" type="number" step="any" min="0" value="${esc(e.purge)}">\n      <span class="hint">Optional. Units pushed out before injecting — they come off the vial too.</span></div>\n    <div class="field"><label for="lg-b">Comes off this vial</label>\n      <select id="lg-b"><option value="">Do not touch stock</option>\n        ${appData.batches
    .filter((e) => "finished" !== e.status)
    .map((t) => {
      const n = compoundById(t.compoundId);
      return `<option value="${t.id}"${e.batchId === t.id ? " selected" : ""}>${esc(batchChoiceText(t))}</option>`;
    })
    .join(
      "",
    )}\n      </select><span class="hint">Which open vial this dose comes out of.</span>${!e.batchId && pinFinished(protocolById(e.protocolId)) ? `<span class="hint pinwarn" style="color:var(--due)">${esc(PIN_DONE)}</span>` : ""}</div>\n    <div id="lg-nvbox"></div>`;
  const i = s;
  let l = null;
  function c() {
    const t = batchById(e.batchId),
      n = compoundById(t ? t.compoundId : e.compoundId),
      a = t ? String(null == t.bacMl ? "" : t.bacMl) : "";
    (e.newBacFor === e.batchId && e.newBacBase === a) ||
      ((e.newBacFor = e.batchId), (e.newBacBase = a), (e.newBac = toNum(a) ? a : ""));
    const s = t ? toNum(t.sealed) : 0,
      i = t ? toNum(t.openMg) : 0,
      r = !!(t && s > 0 && i > 0);
    r || (e.newVial = !1);
    const u = !!(t && s > 0 && (e.newVial || i <= 0)),
      p = u ? toNum(e.newBac) : t ? toNum(t.bacMl) : 0,
      m = !e.pen && t && p > 0 ? toNum(t.vialMg) / p : 0;
    let g = 0,
      v = 0,
      b = 0;
    ("amount" === e.mode
      ? ((g = toMg(e.dose, e.unit)), (b = m > 0 ? g / m : 0), (v = b * UNITS_PER_ML))
      : ((b = "units" === e.unit ? toNum(e.dose) / UNITS_PER_ML : toNum(e.dose)), (v = b * UNITS_PER_ML), (g = b * m)),
      (e._doseMg = g),
      (e._units = v),
      (e._volMl = b),
      (e._conc = m),
      (e._drawMl = p));
    const y = m ? (toNum(e.purge) / UNITS_PER_ML) * m : 0,
      f = !!(t && s > 0 && !u && i < g + y - 1e-9),
      lo = !!(t && s <= 0 && i > 0 && i < g + y - 1e-9);
    ((e._opens = u || f),
      (function (t, n, a) {
        const s = [t ? t.id : "", n, a, !!e.newVial].join("|");
        if (s === l) return;
        l = s;
        const i = o.querySelector("#lg-nvbox");
        if (!t || (!a && !n && !vialLateNote(t))) return void (i.innerHTML = "");
        const d = compoundById(t.compoundId),
          r = toNum(t.sealed),
          u = toNum(t.openMg),
          p = toNum(t.bacMl);
        let h = "";
        // b114: the vial this dose comes out of is past its use-by date
        const late = "tick" === n || "empty" === n ? "" : vialLateNote(t);
        late && (h += `<p class="tiny latewarn" style="margin:0 0 12px;color:var(--alert)">${esc(late)}</p>`);
        (a &&
          (h += `<label class="check" style="margin-bottom:4px"><input type="checkbox" id="lg-nv"${e.newVial ? " checked" : ""}><span>This shot starts a new vial</span></label>\n      <p class="tiny muted" style="margin:0 0 12px">Tick when the vial you were using ran dry. The ${esc(fmtAmount(u, d))} the tracker still shows in it is written off, one of your ${esc(r)} sealed vials is opened (mixed today), and this dose comes out of it.</p>`),
          "empty" === n &&
            (h += `<p class="tiny muted" style="margin:0 0 12px">The tracker shows this vial empty, so saving opens one of your ${esc(r)} sealed vials (mixed today) and this dose comes out of it.</p>`),
          "spill" === n &&
            (h += `<p class="tiny muted" style="margin:0 0 12px">Only ${esc(fmtAmount(u, d))} is left in the open vial, so the rest of this dose comes out of a new one: one of your ${esc(r)} sealed vials, mixed today.</p>`),
          "short" === n &&
            (h += `<p class="tiny" style="margin:0 0 12px;color:var(--due)">Only ${esc(fmtAmount(u, d))} is left in this vial and the batch has no sealed ones, so only that much comes off stock. Log ${esc(fmtAmount(u, d))} from it, then the rest from your next vial.</p>`),
          n &&
            "short" !== n &&
            !e.pen &&
            (h += `<div class="field"><label for="lg-nvbac">Water in the new vial (mL)</label>\n      <input id="lg-nvbac" type="number" step="any" min="0" value="${esc(e.newBac)}">\n      <span class="hint">${p ? `Filled in from the last vial (${esc(fmt(p, 2))} mL). Change it if you mixed this one differently.` : "Enter the water you mixed it with."} It is saved to this stock entry.</span></div>`),
          (i.innerHTML = h));
        const m = i.querySelector("#lg-nv");
        m &&
          m.addEventListener("change", (t) => {
            ((e.newVial = t.target.checked), c());
          });
        const g = i.querySelector("#lg-nvbac");
        g &&
          g.addEventListener("input", (t) => {
            ((e.newBac = t.target.value), c());
          });
      })(t, u ? (e.newVial ? "tick" : "empty") : f ? "spill" : lo ? "short" : "", r),
      (o.querySelector("#lg-draw").innerHTML =
        m > 0
          ? `<div style="background:var(--surface-2);border:1px solid var(--rule-soft);border-radius:7px;padding:10px 12px;margin:-4px 0 12px">\n      <div class="tiny mono" style="color:var(--signal);margin-bottom:2px">${fmt(b, 3)} mL · ${fmt(v, 1)} units${"volume" === e.mode ? " · " + fmtAmount(g, compoundById(e.compoundId)) : ""}</div>\n      ${syringeSvg(v, appData.settings.barrel, { compact: !0 })}\n      <div class="tiny muted" id="lg-mix">${u ? "New vial: " : ""}${esc(fmt(toNum(t.vialMg), 2))} ${massUnit(n)} + ${esc(fmt(p, 2))} mL water = ${fmt(m, 2)} ${concUnit(n)}</div>\n      ${v > appData.settings.barrel ? `<div class="tiny" style="color:var(--alert)">Bigger than your ${appData.settings.barrel}-unit barrel.</div>` : ""}\n    </div>`
          : e.pen
            ? '<p class="tiny muted" style="margin:-4px 0 12px">Pre-filled pen: dial it to the dose above. Nothing to draw.</p>'
            : `<p class="tiny" style="color:var(--due);margin:-4px 0 12px">${u ? "Enter the water you mixed the new vial with to see the draw." : "Pick a vial that has been mixed with water to see the draw."}</p>`),
      h());
  }
  function u() {
    if (!e.site) return "No site chosen — tap one, or leave it blank.";
    const t = siteNote(e.site);
    return `<b style="color:var(--ink)">${esc(siteName(e.site))}</b>${t ? `<br>${esc(t)}` : ""}`;
  }
  function p() {
    return ROUTES.includes(e.route)
      ? `<div id="lg-sites">${sitePicker(ui.siteView, e.site, e.route)}</div>\n      <p class="tiny muted" id="lg-sitename" style="text-align:center;margin:8px 0 0">${u()}</p>\n      <div class="legend" style="border:0;padding:8px 0 0;justify-content:center">\n        <span><i style="width:9px;height:9px;border-radius:50%;background:var(--done-soft);border:1.4px solid var(--done)"></i>rested</span>\n        <span><i style="width:9px;height:9px;border-radius:50%;background:var(--due-soft);border:1.4px solid var(--due)"></i>3–6 days</span>\n        <span><i style="width:9px;height:9px;border-radius:50%;background:var(--alert-soft);border:1.4px solid var(--alert)"></i>under 3 days</span>\n      </div>`
      : `<p class="tiny muted" style="text-align:center;margin:0">Route is ${esc(e.route)}, so no injection site. Tap SubQ or IM above if this one was injected.</p>`;
  }
  function h() {
    const t = compoundById(e.compoundId),
      n = t ? halfLifeOf(t) : 0,
      a = new Date(e.when).getTime() || Date.now();
    let s = "";
    if (n) {
      // b78: this shot is absorbed over its time to peak; earlier shots carry on along their own curves.
      const P = timeToPeak(t, e.route),
        ke = Math.LN2 / n,
        kn = absorbRate(ke, P.h),
        D = e._doseMg || 0,
        o = levelAt(e.compoundId, a) || 0,
        L = (h) => (levelAt(e.compoundId, a + 36e5 * h) || 0) + D * fractionInBody(ke, kn, h);
      let pk = o,
        ph = 0;
      for (let x = 0.25; x <= 168; x += x < 24 ? 0.25 : 1) {
        const v = L(x);
        v > pk && ((pk = v), (ph = x));
      }
      const HH = (h) => (h < 1 ? Math.round(60 * h) + " min" : h < 48 ? fmt(h, h < 10 ? 1 : 0) + " h" : fmt(h / 24, 1) + " days"),
        src = "yours" === P.src ? "your setting" : "published" === P.src ? P.note : "a rough guess by route; set your own on the compound";
      s = `<div class="panel"><h2>Level in body<span class="mono tiny">${esc(fmtAmount(o, t))} now</span></h2><div class="pbody">\n        <div class="big-read">${esc(fmtAmount(pk, t))}<small> ${ph ? "at its highest, about " + esc(HH(ph)) + " after this shot" : "right after this shot"}</small></div>\n        <div class="bar" style="margin:10px 0 12px"><i style="width:100%;background:${t.color}"></i></div>\n        <div class="kv"><span>In 24 h</span><b>${esc(fmtAmount(L(24), t))}</b></div>\n        <div class="kv"><span>In 72 h</span><b>${esc(fmtAmount(L(72), t))}</b></div>\n        <div class="kv"><span>Highest, as a multiple of this dose</span><b>${D ? fmt(pk / D, 2) : "—"}×</b></div>\n        <p class="tiny muted" style="margin:10px 0 0">Each shot is absorbed over about ${esc(HH(P.h || 0))} to its peak (${esc(src)}), then cleared by a ${esc(fmt(n, 1))} h half-life. An estimate, not a clinical figure.</p>\n      </div></div>`;
    }
    i.innerHTML =
      s +
      `\n      <div class="panel"><h2>Injection site<div class="seg" id="lg-view">\n        <button data-view="front" aria-pressed="${"front" === ui.siteView}">Front</button>\n        <button data-view="back" aria-pressed="${"back" === ui.siteView}">Back</button></div></h2>\n        <div class="pbody">\n          <div class="spread" style="margin:0 0 12px"><span class="tiny muted">Route for this shot</span>\n            <div class="seg" id="lg-route">${ROUTES.map((t) => `<button data-route="${t}" aria-pressed="${e.route === t}">${t}</button>`).join("")}</div></div>\n          <div id="lg-sitebox">${p()}</div>\n        </div></div>\n      <div class="panel"><div class="pbody">\n        <div class="field"><label for="lg-when">When</label><input id="lg-when" type="datetime-local" value="${esc(e.when)}"></div>\n        <div class="field"><label for="lg-n">Notes</label><textarea id="lg-n" placeholder="Optional">${esc(e.notes)}</textarea></div>\n        <button class="btn big" id="lg-save">Log this shot</button>\n        <p class="tiny muted" style="text-align:center;margin:10px 0 0"><a href="#" data-go="history">View shot history</a></p>\n      </div></div>`;
    const o = () => {
        i.querySelectorAll("#lg-sites [data-site]").forEach((t) =>
          t.setAttribute("data-on", t.dataset.site === e.site ? "1" : "0"),
        );
        const t = i.querySelector("#lg-sitename");
        t && (t.innerHTML = u());
      },
      l = () => {
        i.querySelectorAll("#lg-sites [data-site]").forEach((t) => {
          const n = () => {
            ((e.site = e.site === t.dataset.site ? "" : t.dataset.site), o());
          };
          (t.addEventListener("click", n),
            "BUTTON" !== t.tagName &&
              t.addEventListener("keydown", (e) => {
                ("Enter" !== e.key && " " !== e.key) || (e.preventDefault(), n());
              }));
        });
      };
    (i.querySelectorAll("#lg-view button").forEach((t) =>
      t.addEventListener("click", () => {
        ((ui.siteView = t.dataset.view),
          i.querySelectorAll("#lg-view button").forEach((e) => e.setAttribute("aria-pressed", e === t)));
        const n = i.querySelector("#lg-sites");
        (n && (n.innerHTML = sitePicker(ui.siteView, e.site, e.route)), l(), o());
      }),
    ),
      i.querySelectorAll("#lg-route button").forEach((t) =>
        t.addEventListener("click", () => {
          ((e.route = t.dataset.route),
            e.site && !siteRoutes(e.site).includes(e.route) && (e.site = ""),
            i.querySelectorAll("#lg-route button").forEach((e) => e.setAttribute("aria-pressed", e === t)),
            (i.querySelector("#lg-sitebox").innerHTML = p()),
            l());
        }),
      ),
      l(),
      i.querySelector("#lg-when").addEventListener("change", (t) => {
        ((e.when = t.target.value), (e.whenSet = 1), h());
      }),
      i.querySelector("#lg-n").addEventListener("input", (t) => {
        e.notes = t.target.value;
      }),
      i.querySelector("#lg-save").addEventListener("click", saveLog));
  }
  return (
    o.querySelectorAll("#lg-slot button").forEach((t) =>
      t.addEventListener("click", () => {
        ((e.slot = t.dataset.sl),
          o.querySelectorAll("#lg-slot button").forEach((e) => e.setAttribute("aria-pressed", e === t)));
      }),
    ),
    o.querySelector("#lg-p").addEventListener("change", (t) => {
      t.target.value
        ? ((ui.logDraft = newLogDraft(t.target.value)), (ui.logDraft.when = e.when), redrawPage())
        : ((e.protocolId = ""), (e.pen = !1), c());
    }),
    o.querySelector("#lg-c").addEventListener("change", (t) => {
      const was = protocolById(e.protocolId),
        id = t.target.value;
      if (was && was.compoundId !== id) {
        // b113: another compound can't be logged under this protocol. Move to that compound's own one if there is
        // just one running, else it is a one-off.
        const own = appData.protocols.filter((p) => p.active && p.compoundId === id);
        if (1 === own.length)
          return ((ui.logDraft = Object.assign(newLogDraft(own[0].id), { when: e.when, whenSet: e.whenSet, notes: e.notes })), void redrawPage());
        ((e.protocolId = ""), (e.pen = !1), (e.slot = ""));
      }
      e.compoundId = id;
      const n = currentBatch(id);
      ((e.batchId = n ? n.id : ""),
        "amount" === e.mode && (isIU(compoundById(id)) ? (e.unit = "iu") : "iu" === e.unit && (e.unit = "mg")),
        e.protocolId ||
          ((e.route = routeOf(null, e.compoundId)), e.site && !siteRoutes(e.site).includes(e.route) && (e.site = "")),
        redrawPage());
    }),
    o.querySelectorAll("#lg-mode button").forEach((t) =>
      t.addEventListener("click", () => {
        ((e.mode = t.dataset.mode),
          (e.unit = "amount" === e.mode ? "mg" : "units"),
          "volume" === e.mode && e._units && (e.dose = roundTo(e._units, 2)),
          redrawPage());
      }),
    ),
    o.querySelector("#lg-d").addEventListener("input", (t) => {
      ((e.dose = t.target.value), c());
    }),
    o.querySelector("#lg-u").addEventListener("change", (t) => {
      ((e.unit = t.target.value), c());
    }),
    o.querySelector("#lg-purge").addEventListener("input", (t) => {
      ((e.purge = t.target.value), c());
    }),
    o.querySelector("#lg-b").addEventListener("change", (t) => {
      ((e.batchId = t.target.value), c());
    }),
    c(),
    t
  );
}
function saveLog() {
  const e = ui.logDraft;
  if (!e._doseMg && "amount" === e.mode && !toNum(e.dose)) return void toast("Enter a dose first.");
  if (!e._doseMg)
    return void toast(e._conc ? "Enter a dose first." : "Pick a vial that has been mixed, or switch to Amount and enter the dose.");
  const t = new Date(e.when);
  if (isNaN(t)) return void toast("Enter when you took it.");
  const n = e._conc ? (toNum(e.purge) / UNITS_PER_ML) * e._conc : 0,
    a = {
      id: newId(),
      protocolId: e.protocolId,
      compoundId: e.compoundId,
      date: isoDate(t),
      at: t.toISOString(),
      status: "taken",
      doseMg: roundTo(e._doseMg, 6),
      units: roundTo(e._units, 2),
      volMl: roundTo(e._volMl, 4),
      purgeUnits: toNum(e.purge),
      purgeMg: roundTo(n, 6),
      batchId: e.batchId,
      site: e.site,
      route: e.route || "",
      notes: e.notes,
      ...(e.protocolId && e.slot && (protocolById(e.protocolId) || {}).split ? { slot: e.slot } : {}),
    },
    o = e.protocolId ? logFor(e.protocolId, a.date, a.slot) : null;
  if (o && "taken" === o.status) {
    if (
      !confirm(
        a.slot
          ? `The ${slotLabel(a.slot)} dose of this protocol is already logged on that day. Add another anyway?`
          : "You already have a shot logged against this protocol on that day. Add another anyway?",
      )
    )
      return;
  } else o && deleteLog(o.id, !0);
  if ((appData.logs.push(a), e.batchId)) {
    const t = batchById(e.batchId),
      n = !!(e.newVial && t && toNum(t.sealed) > 0 && toNum(t.openMg) > 0);
    t && ((a.vialMg = toNum(t.vialMg)), toNum(e._drawMl) && (a.bacMl = toNum(e._drawMl)));
    const sh = stockShort(t, a.doseMg + a.purgeMg, n);
    sh && (a.short = sh);
    const s = takeFromStock(e.batchId, a.doseMg + a.purgeMg, n, e._opens ? toNum(e.newBac) : 0);
    s && ((a.opened = s), n && (a.newVial = !0));
  }
  (useSupplies("shot") && (a.sup = 1), saveData(), (ui.logDraft = null), (ui.tab = "today"), redrawPage());
  const i = a.opened ? batchById(a.batchId) : null;
  toast(
    `Logged ${fmtAmount(a.doseMg, compoundById(a.compoundId))} of ${compoundById(a.compoundId).name}.${i ? ` New vial opened${toNum(i.bacMl) ? `, mixed with ${fmt(toNum(i.bacMl), 2)} mL` : ""}.` : ""}`,
  );
}
function deleteLog(e, t) {
  const n = appData.logs.find((t) => t.id === e);
  if (n) {
    if ("taken" === n.status && n.batchId) {
      const e = batchById(n.batchId),
        t = n.opened;
      e && t && t.tok && e.openTok === t.tok && Math.abs(toNum(e.openMg) + toNum(t.fromNew) - toNum(e.vialMg)) < 1e-6
        ? undoOpenVial(e, t)
        : returnToStock(n.batchId, toNum(n.doseMg) + toNum(n.purgeMg) - toNum(n.short));
    }
    n.sup && returnSupplies("shot");
    ((appData.logs = appData.logs.filter((t) => t.id !== e)), t || saveData());
  }
}