
function stockView() {
  const e = htmlEl('<div class="stack"></div>'),
    t = [...new Set(appData.batches.filter((e) => "finished" !== e.status).map((e) => e.compoundId))];
  (e.appendChild(
    htmlEl(
      `<div class="head"><div><h1>Stock</h1>\n    <p>${t.length} compound${1 === t.length ? "" : "s"} on hand</p></div>\n    <button class="btn ghost" data-newbatch="1">Add stock</button></div>`,
    ),
  ),
    t.length ||
      e.appendChild(
        htmlEl(
          '<div class="panel"><div class="empty"><b>Nothing in stock</b>Add a batch and the countdown starts.</div></div>',
        ),
      ));
  // b106: whatever runs out first is on top; tap a compound for its vials
  const left = (x) => (null === daysLeft(x) ? 1e9 : daysLeft(x)),
    order = [...sortCompoundIds(t).filter(isRunning).sort((x, y) => left(x) - left(y)), ...sortCompoundIds(t).filter((x) => !isRunning(x))],
    first = order[0];
  if (first && isRunning(first) && null !== daysLeft(first))
    e.appendChild(
      htmlEl(
        `<div class="panel nextcard"><div class="nx-when">Runs out first</div><div class="spread" style="align-items:baseline"><b class="nx-name">${esc(compoundName(first))}</b><b class="nx-name" style="white-space:nowrap">${esc(fmtDuration(daysLeft(first)))}</b></div><p>Lasts until ${esc(longDate(addDays(todayIso(), daysLeft(first))))}.</p></div>`,
      ),
    );
  let n = !1;
  const list = htmlEl('<div class="stklist"></div>');
  t.length && e.appendChild(list);
  for (const a of order) {
    isRunning(a) ||
      n ||
      ((n = !0), list.appendChild(htmlEl('<div class="eyebrow" style="margin:22px 0 8px">Not running</div>')));
    const t = compoundById(a),
      s = liveBatches(a),
      o = daysLeft(a),
      i = stockStatus(a),
      l = toNum(appData.settings.targetDays) || 90,
      r = null === o ? null : addDays(todayIso(), o),
      c = dosesLeft(a),
      u = dailyUse(a),
      p = appData.protocols.filter((e) => e.compoundId === a && e.active),
      ends = 1 === p.length && r && endDate(p[0]) && endDate(p[0]) < r ? endDate(p[0]) : "",
      h = htmlEl(
        `<details class="stk" data-stk="${a}" data-low="${null === o ? "" : o <= 7 ? "out" : o < 0.34 * l ? "low" : ""}"${(ui.stk || {})[a] ? " open" : ""}><summary><span class="stk-n"><b>${esc(t.name)}</b><span class="muted">${sealedCount(a)} sealed${openVialCount(a) ? `, ${openVialCount(a)} open` : ""}</span>${lifeOfCompound(a) ? lifePill(lifeOfCompound(a)) : ""}</span><span class="stk-d">${null === o ? "" : esc(fmtDuration(o))}</span><i class="chev"></i><span class="stk-bar"><i style="width:${null === o ? 0 : Math.min(100, (o / l) * 100)}%"></i></span></summary><div class="pbody">\n      <div class="muted tiny" style="margin-bottom:16px"><span class="pill ${i.cls}" style="float:right">${esc(i.text)}</span>${esc(fmtAmount(stockMg(a), t))} on hand · ${sealedCount(a)} sealed vial${1 === sealedCount(a) ? "" : "s"} · ${openVialCount(a)} open</div>\n      <div class="grid2">\n        <div>\n          <div class="eyebrow">How long it lasts</div>\n          <div class="spread" style="align-items:baseline">\n            <div class="big-read" style="color:${null === o ? "var(--ink-2)" : o >= l ? "var(--done)" : o < 0.34 * l ? "var(--alert)" : "var(--due)"}">${null === o ? "—" : esc(fmtDuration(o))}<small> left</small></div>\n            <span class="tiny muted">${r ? "until " + esc(shortDateYear(r)) : ""}</span></div>\n          <div class="bar ${null === o ? "" : o >= l ? "good" : o < 0.34 * l ? "bad" : "warn"}" style="margin:10px 0 4px">\n            <i style="width:${null === o ? 0 : Math.min(100, (o / l) * 100)}%"></i></div>\n          <div class="tiny muted">${null === o ? "No active protocol draws on this." : o >= l ? `At or above your ${l}-day target` : `Below your ${l}-day target`}${ends ? `. Your protocol ends ${esc(shortDateYear(ends))}; this is how long it lasts if you carry on.` : ""}</div>\n        </div>\n        <div>\n          <div class="eyebrow">Drawn down by</div>\n          ${
          p.length
            ? p
                .map((e) => {
                  const t = doseOn(e, todayIso());
                  return `<div class="tiny" style="margin-bottom:3px">${esc(fmt(toNum(t.dose), 3))} ${esc("iu" === t.unit ? "IU" : t.unit)} ${esc(scheduleText(e).toLowerCase())}</div>`;
                })
                .join("")
            : '<div class="tiny muted">Nothing active.</div>'
        }\n          ${null !== c ? `<div class="tiny muted" style="margin-top:6px">${c} doses left${u > 0 ? ` · ${fmt(u, 3)} ${massUnit(t)} a day` : ""}</div>` : ""}\n        </div>\n      </div>\n      <div id="bl-${a}" style="margin-top:16px;border-top:1px solid var(--rule-soft)"></div>\n    </div></details>`,
      ),
      m = h.querySelector("#bl-" + a);
    h.addEventListener("toggle", () => {
      (ui.stk = ui.stk || {})[a] = h.open;
    });
    for (const e of s) {
      const n = usedPercent(e),
        a = toNum(e.startVials) * toNum(e.vialMg);
      m.appendChild(
        htmlEl(
          `<div class="listrow" style="padding:12px 0">\n        <span style="display:flex;gap:2px;flex:none">${vialSvg(toNum(e.openMg) / (toNum(e.vialMg) || 1), t.color, 30)}${e.sealed > 0 ? vialSvg(1, t.color, 30) : ""}</span>\n        <span><span class="lname">${esc(e.vialMg)} ${massUnit(t)} vial</span>\n          <span class="lmeta">${e.sealed} sealed · ${esc(fmtAmount(toNum(e.openMg), t))} open${e.bacMl ? ` · mixed with ${esc(e.bacMl)} mL` : " · not mixed yet"}${e.vendor ? " · " + esc(e.vendor) : ""}${e.lot ? " · lot " + esc(e.lot) : ""}${esc(lifeText(vialLife(e)))}</span>${lifePill(vialLife(e))}</span>\n        <span class="lright" style="min-width:180px;display:block">\n          <div class="bar" style="margin-bottom:4px"><i style="width:${n}%;background:${t.color}"></i></div>\n          <span class="tiny muted">${Math.round(n)}% used · ${esc(fmtAmount(Math.max(0, a - (toNum(e.sealed) * toNum(e.vialMg) + toNum(e.openMg))), t))} of ${esc(fmtAmount(a, t))}</span></span>\n        <span class="lright"><button class="btn ghost sm" data-editbatch="${e.id}">Edit</button></span></div>`,
        ),
      );
    }
    list.appendChild(h);
  }
  const a = htmlEl('<div class="grid2"></div>'),
    s = htmlEl(
      '<div class="panel"><h2>Solutions<button class="btn ghost sm" data-newsol="1">Add solution</button></h2><div id="sl"></div></div>',
    ),
    o = s.querySelector("#sl");
  appData.solutions.length ||
    o.appendChild(
      htmlEl(
        '<div class="empty tiny">No bacteriostatic water or diluent tracked. Add some and mixing a vial will draw from it.</div>',
      ),
    );
  for (const e of appData.solutions)
    o.appendChild(
      htmlEl(
        `<div class="listrow"><span><span class="lname">${esc(e.name)}</span>\n      <span class="lmeta">${esc(fmt(toNum(e.ml), 1))} mL left of ${esc(fmt(toNum(e.startMl), 1))} mL${e.vendor ? " · " + esc(e.vendor) : ""}</span></span>\n      <span class="lright"><button class="btn ghost sm" data-editsol="${e.id}">Edit</button></span></div>`,
      ),
    );
  const i = htmlEl(
      '<div class="panel"><h2>Supplies<button class="btn ghost sm" data-newsup="1">Add supply</button></h2><div id="su"></div></div>',
    ),
    l = i.querySelector("#su");
  appData.supplies.length ||
    l.appendChild(
      htmlEl(
        '<div class="empty tiny">Filters, syringes, pen needles — anything a mix or a shot uses up. Give one a rule and it counts itself down.</div>',
      ),
    );
  for (const e of appData.supplies) {
    const t = toNum(e.count) <= toNum(e.lowAt || 10);
    l.appendChild(
      htmlEl(
        `<div class="listrow"><span><span class="lname">${esc(e.name)}</span>\n      <span class="lmeta">${esc(e.each || 1)} per ${"mix" === e.per ? "mix" : "shot"}</span></span>\n      <span class="lright"><span class="pill ${t ? "late" : ""}">${esc(fmt(toNum(e.count), 0))} left</span>\n        <button class="btn ghost sm" data-editsup="${e.id}">Edit</button></span></div>`,
      ),
    );
  }
  return (a.appendChild(s), a.appendChild(i), e.appendChild(a), e);
}
function batchForm(e) {
  const t = e
      ? Object.assign({}, batchById(e))
      : {
          id: newId(),
          compoundId: "",
          vialMg: 5,
          sealed: 1,
          startVials: "",
          openMg: 0,
          bacMl: "",
          reconDate: "",
          vendor: "",
          lot: "",
          coa: "",
          received: todayIso(),
          expiry: "",
          notes: "",
          status: "sealed",
        },
    n = (t.compoundId && (compoundById(t.compoundId) || {}).name) || "",
    a = toNum(t.openMg) > 0,
    bu = "iu" === t.vialUnit || (t.compoundId && isIU(compoundById(t.compoundId))) ? "IU" : "mg",
    o = t.bacMl || "";
  openForm(
    e ? "Edit stock" : "Add stock",
    `\n    <datalist id="lib2">${COMPOUND_LIST.map((e) => `<option value="${esc(e[0])}">`).join("")}</datalist>\n    <div class="field"><label for="b-name">Compound</label><input id="b-name" list="lib2" value="${esc(n)}" placeholder="Start typing — the list has common ones"></div>\n    <div class="field"><label for="b-mg">Strength per vial</label>\n      <div class="unitwrap"><input id="b-mg" type="number" step="any" min="0" value="${esc(t.vialMg)}">\n        <select id="b-unit"><option value="mg"${"iu" !== t.vialUnit ? " selected" : ""}>mg</option>\n          <option value="iu"${"iu" === t.vialUnit ? " selected" : ""}>IU</option></select></div>\n      <span class="hint">What the vial is labelled as, before you mix it. Choose IU for anything labelled that way — the compound is then held in IU everywhere.</span></div>\n    <div class="fgrid">\n      <div class="field"><label for="b-sealed">Sealed vials</label><input id="b-sealed" type="number" min="0" step="1" value="${esc(t.sealed)}">\n        <span class="hint">Unopened vials in this batch.</span></div>\n      <div class="field"><label for="b-start">Vials in the batch to start with</label>\n        <input id="b-start" type="number" min="0" step="1" value="${esc(t.startVials)}" placeholder="Same as unopened">\n        <span class="hint">Only if you have already used some — it is what the used percentage is measured against.</span></div>\n    </div>\n    <div id="b-more"></div><button class="btn ghost sm" type="button" id="b-addrow" style="margin:0 0 14px">+ Add another strength</button><label class="check"><input type="checkbox" id="b-hasopen" ${a ? "checked" : ""}><span>I have a vial already open</span></label>\n    <div class="b-openrow"><button class="btn ghost sm" type="button" id="b-opennew">Open new vial</button>\n      <span class="hint" id="b-openhint"${a && e && t.reconDate === todayIso() ? ' style="color:var(--due)"' : ""}>${a && e && t.reconDate === todayIso() ? "A vial was already opened today. Only press this if you have opened another one." : "Takes one from Sealed vials, fills the open vial to full strength and sets Mixed on to today."}</span></div>\n    <div id="b-open" ${a ? "" : "hidden"}>\n      <div class="fgrid3">\n        <div class="field"><label for="b-openmg">Left in the open vial (<span class="b-ru">${bu}</span>)</label><input id="b-openmg" type="number" step="any" min="0" value="${esc(t.openMg || t.vialMg)}"></div>\n        <div class="field"><label for="b-bac">Water it was mixed with (mL)</label><input id="b-bac" type="number" step="any" min="0" value="${esc(t.bacMl)}"></div>\n        <div class="field"><label for="b-recon">Mixed on</label><input id="b-recon" type="date" value="${esc(t.reconDate)}"></div>\n      </div></div>\n    <details class="batch"><summary>Batch details (optional)</summary><div>\n      <div class="fgrid"><div class="field"><label for="b-vendor">Source</label><input id="b-vendor" value="${esc(t.vendor)}"></div>\n        <div class="field"><label for="b-lot">Lot</label><input id="b-lot" value="${esc(t.lot)}"></div></div>\n      <div class="fgrid"><div class="field"><label for="b-recv">Received</label><input id="b-recv" type="date" value="${esc(t.received)}"></div>\n        <div class="field"><label for="b-exp">Use by</label><input id="b-exp" type="date" value="${esc(t.expiry)}"></div></div>\n      <div class="field"><label for="b-coa">CoA link</label><input id="b-coa" value="${esc(t.coa)}" placeholder="https://"></div>\n      <div class="field"><label for="b-notes">Notes</label><textarea id="b-notes">${esc(t.notes)}</textarea></div>\n    </div></details>\n    <p id="b-prev" class="tiny mono muted"></p>`,
    `${e ? '<button class="btn danger" id="b-del">Delete</button>' : ""}\n     <button class="btn ghost" data-close>Cancel</button><button class="btn" id="b-save">${e ? "Save" : "Add to stock"}</button>`,
  );
  const i = qs("#modal");
  comboBox(i.querySelector("#b-name"), compoundNameOptions);
  const l = i.querySelector("#b-hasopen");
  let r = !1;
  l.addEventListener("change", () => {
    if (l.checked) {
      const e = Math.max(0, Math.round(toNum(m.value)));
      e > 0 && ((m.value = e - 1), (r = !0));
    }
    ((i.querySelector("#b-open").hidden = !l.checked), g(), w());
  });
  let c = 0;
  const p = i.querySelector("#b-opennew"),
    h = i.querySelector("#b-openhint"),
    m = i.querySelector("#b-sealed"),
    g = () => {
      p.disabled = Math.round(toNum(m.value)) < 1;
    };
  (p.addEventListener("click", () => {
    const t = Math.round(toNum(m.value));
    if (t < 1) return void toast("No sealed vials left to open.");
    const n = toNum(i.querySelector("#b-mg").value);
    if (!n) return void toast("Enter the strength per vial first.");
    ((m.value = t - 1),
      l.checked || ((l.checked = !0), (i.querySelector("#b-open").hidden = !1)),
      (i.querySelector("#b-openmg").value = n),
      (i.querySelector("#b-recon").value = todayIso()),
      c++,
      (h.style.color = ""),
      (h.textContent = `${1 === c ? "New vial opened" : c + " new vials opened"}. Press ${e ? "Save" : "Add to stock"} to keep it, or Cancel to undo.`),
      g(),
      w());
    const a = i.querySelector("#b-bac");
    toNum(a.value) || a.focus();
  }),
    m.addEventListener("input", g),
    g(),
    l.addEventListener("change", () => {
      l.checked ||
        (!c && !r) ||
        ((m.value = Math.round(toNum(m.value)) + c + (r ? 1 : 0)),
        (c = 0),
        (r = !1),
        (h.textContent =
          "Takes one from Sealed vials, fills the open vial to full strength and sets Mixed on to today."),
        g(),
        w());
    }));
  const v = i.querySelector("#b-more"),
    b = () => (v ? [...v.querySelectorAll(".b-row")] : []),
    y = () => {
      const e = "iu" === i.querySelector("#b-unit").value ? "IU" : "mg";
      i.querySelectorAll(".b-ru").forEach((t) => (t.textContent = e));
    };
  v &&
    (i.querySelector("#b-addrow").addEventListener("click", () => {
      const e = htmlEl(
        `<div class="b-row">\n        <div class="b-top">\n          <div class="field" style="flex:1"><label>Strength (<span class="b-ru">mg</span>)</label><input class="b-rmg" type="number" step="any" min="0"></div>\n          <div class="field" style="flex:1"><label>Sealed vials</label><input class="b-rsealed" type="number" min="0" step="1" value="1"></div>\n          <div class="field"><button class="btn ghost b-rm" type="button" aria-label="Remove this strength">×</button></div>\n        </div>\n        <details class="batch"><summary>Batch details (optional)</summary><div>\n          <div class="fgrid"><div class="field"><label>Source</label><input class="b-rvendor"></div>\n            <div class="field"><label>Lot</label><input class="b-rlot"></div></div>\n          <div class="fgrid"><div class="field"><label>Received</label><input class="b-rrecv" type="date" value="${todayIso()}"></div>\n            <div class="field"><label>Use by</label><input class="b-rexp" type="date"></div></div>\n          <div class="field"><label>CoA link</label><input class="b-rcoa" placeholder="https://"></div>\n          <div class="field"><label>Notes</label><textarea class="b-rnotes"></textarea></div>\n        </div></details></div>`,
      );
      (v.appendChild(e), y(), w(), e.querySelector(".b-rmg").focus());
    }),
    v.addEventListener("input", () => w()),
    v.addEventListener("click", (e) => {
      const t = e.target.closest(".b-rm");
      t && (t.closest(".b-row").remove(), w());
    }),
    i.querySelector("#b-unit").addEventListener("change", y));
  const f = () => {
      ((t.vialMg = toNum(i.querySelector("#b-mg").value)),
        (t.vialUnit = i.querySelector("#b-unit").value),
        (t.sealed = Math.max(0, Math.round(toNum(i.querySelector("#b-sealed").value)))));
      const e = i.querySelector("#b-start").value;
      ((t.openMg = l.checked ? toNum(i.querySelector("#b-openmg").value) : 0),
        (t.bacMl = l.checked ? i.querySelector("#b-bac").value : a ? "" : o),
        (t.reconDate = l.checked ? i.querySelector("#b-recon").value : ""),
        (t.startVials = "" !== e ? toNum(e) : t.sealed + (l.checked ? 1 : 0)),
        (t.vendor = i.querySelector("#b-vendor").value.trim()),
        (t.lot = i.querySelector("#b-lot").value.trim()),
        (t.received = i.querySelector("#b-recv").value),
        (t.expiry = i.querySelector("#b-exp").value),
        (t.coa = i.querySelector("#b-coa").value.trim()),
        (t.notes = i.querySelector("#b-notes").value),
        (t.status = t.sealed > 0 || t.openMg > 0 ? (t.openMg > 0 ? "open" : "sealed") : "finished"));
    },
    w = () => {
      f();
      const e =
          t.sealed * t.vialMg +
          t.openMg +
          b().reduce(
            (e, t) => e + toNum(t.querySelector(".b-rmg").value) * toNum(t.querySelector(".b-rsealed").value),
            0,
          ),
        n = toNum(t.bacMl) ? t.vialMg / toNum(t.bacMl) : 0,
        a = { base: "iu" === i.querySelector("#b-unit").value ? "iu" : "mg" },
        s = Math.max(0, Math.round(toNum(t.startVials)));
      i.querySelector("#b-prev").textContent =
        `${fmtAmount(e, a)} on hand${s ? ` · batch of ${s} vial${1 === s ? "" : "s"}` : ""}${n ? ` · open vial at ${fmt(n, 2)} ${concUnit(a)}` : ""}`;
    };
  (i.querySelectorAll("input,textarea").forEach((e) => e.addEventListener("input", w)),
    w(),
    i.querySelector("#b-save").addEventListener("click", () => {
      f();
      const n = i.querySelector("#b-name").value.trim();
      if (!n) return void toast("Name the compound first.");
      const a = findOrAddCompound(n);
      if (((a.base = "iu" === t.vialUnit ? "iu" : a.base || "mg"), (t.compoundId = a.id), !t.vialMg))
        return void toast("Enter what the vial is labelled as.");
      const o = appData.batches.findIndex((e) => e.id === t.id);
      o >= 0 ? (appData.batches[o] = t) : appData.batches.push(t);
      const u = c + (r ? 1 : 0),
        p = l.checked ? (e ? u : Math.max(1, u)) : 0;
      if ((l.checked && u && (t.openTok = newId()), toNum(t.bacMl))) for (let e = 0; e < p; e++) useWater(toNum(t.bacMl));
      for (const e of b()) {
        const n = toNum(e.querySelector(".b-rmg").value),
          a = Math.max(0, Math.round(toNum(e.querySelector(".b-rsealed").value)));
        if (!n || !a) continue;
        const s = e.querySelector(".b-rvendor").value.trim(),
          o = e.querySelector(".b-rlot").value.trim(),
          i = e.querySelector(".b-rrecv").value,
          l = e.querySelector(".b-rexp").value,
          r = e.querySelector(".b-rcoa").value.trim(),
          c = e.querySelector(".b-rnotes").value;
        appData.batches.push({
          id: newId(),
          compoundId: t.compoundId,
          vialMg: n,
          vialUnit: t.vialUnit,
          sealed: a,
          startVials: a,
          openMg: 0,
          bacMl: "",
          reconDate: "",
          vendor: s,
          lot: o,
          coa: r,
          received: i || t.received,
          expiry: l,
          notes: c,
          status: "sealed",
        });
      }
      (saveData(), closeForm(), redrawPage(), toast("Stock saved."));
    }));
  const k = i.querySelector("#b-del");
  k &&
    k.addEventListener("click", () => {
      confirm("Delete this batch?") &&
        ((appData.batches = appData.batches.filter((e) => e.id !== t.id)), saveData(), closeForm(), redrawPage(), toast("Batch deleted."));
    });
}
function useWater(e) {
  const t = appData.solutions.find((e) => toNum(e.ml) > 0);
  return (t && ((t.ml = Math.max(0, roundTo(toNum(t.ml) - e, 3))), useSupplies("mix")), t ? t.id : "");
}