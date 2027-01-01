
function logOnDate(e, t, n, sl) {
  const a = protocolById(e);
  if (!a) return;
  sl = doseSlots(a, t).length > 1 ? sl || "am" : "";
  const o = logFor(e, t, sl);
  o && deleteLog(o.id, !0);
  const i = doseMath(a, t),
    l = new Date(t + "T" + (slotTime(a, sl) || ("pm" === sl ? "20:00" : "am" === sl ? "08:00" : "12:00")));
  appData.logs.push({
    id: newId(),
    protocolId: e,
    compoundId: a.compoundId,
    date: t,
    at: l.toISOString(),
    status: n,
    doseMg: "taken" === n ? roundTo(i.doseMg, 6) : 0,
    units: "taken" === n ? roundTo(i.units, 2) : 0,
    volMl: roundTo(i.volMl, 4),
    purgeUnits: 0,
    purgeMg: 0,
    batchId: "taken" === n && i.batch ? i.batch.id : "",
    site: "",
    notes: "",
    ...(sl ? { slot: sl } : {}),
  });
  const r = appData.logs[appData.logs.length - 1],
    c = drawLoggedDose(r);
  return (saveData(), noUnitsNote(a, r, n) || shortNote(r) || (c ? newVialNote(r) : ""));
}
// b113: deleting a taken shot asks first
function askDelete(id) {
  const g = appData.logs.find((x) => x.id === id);
  if (!g || "taken" !== g.status) return !!g;
  const c = compoundById(g.compoundId);
  return confirm(
    `Delete the ${fmtAmount(toNum(g.doseMg), c)} shot of ${c ? c.name : "this compound"} on ${fullDate(g.date)}${g.at ? ", " + clockTime(new Date(g.at)) : ""}?${g.batchId ? " The dose goes back to its vial." : ""}`,
  );
}
// b105: Korah Color Punch (charcoal) is the look; "paper" is Light. A community member who had picked
// the old Light keeps a light page. In the personal app the old Light also became Color Punch.
function isLightTheme() {
  const e = appData.settings.theme;
  return "paper" === e || (COMMUNITY && "light" === e);
}
function applyTheme() {
  const e = isLightTheme(),
    t = document.querySelector('meta[name="theme-color"]');
  document.documentElement.setAttribute("data-theme", e ? "light" : "dark");
  t && (t.content = e ? "#EEF3F9" : "#161E29");
}
(document.addEventListener("click", (e) => {
  const t = e.target.closest(
    "[data-close],[data-go],[data-logp],[data-missp],[data-skipp],[data-undop],[data-logfor],[data-newproto],[data-editproto],[data-pauseproto],[data-newbatch],[data-editbatch],[data-newsol],[data-editsol],[data-newsup],[data-editsup],[data-calday],[data-mark],[data-clear],[data-newcomp],[data-editcomp],[data-addlib],[data-newmetric],[data-editmetric]",
  );
  if (!t) return;
  const n = t.dataset;
  if (n.hasOwnProperty("close")) closeForm();
  else if ((e.preventDefault(), n.go)) ((ui.tab = n.go), "log" === n.go && (ui.logDraft = null), redrawPage());
  else if (n.logp) {
    const e = quickLog(n.logp, "taken", n.slot);
    (redrawPage(2), toast(e || "Logged."));
  } else if (n.missp) (quickLog(n.missp, "missed", n.slot), redrawPage(2), toast("Marked as missed."));
  // b86: Skip = left out on purpose. Logged as "skipped": not counted as missed, nothing taken from stock.
  else if (n.skipp) (quickLog(n.skipp, "skipped", n.slot), redrawPage(2), toast("Skipped. Tap Skipped to undo."));
  else if (n.undop) {
    const e = logFor(n.undop, todayIso(), n.slot);
    (e && deleteLog(e.id), redrawPage(2), toast("Cleared."));
  } else if (n.logfor) ((ui.logDraft = newLogDraft(n.logfor, n.slot)), (ui.tab = "log"), redrawPage());
  else if (n.hasOwnProperty("newproto")) protocolForm();
  else if (n.editproto) protocolForm(n.editproto);
  else if (n.pauseproto) {
    const e = protocolById(n.pauseproto);
    e &&
      ((e.active = !e.active),
      markPause(e, !e.active),
      saveData(),
      redrawPage(2),
      toast(
        e.active
          ? `${compoundName(e.compoundId)} resumed.`
          : `${compoundName(e.compoundId)} paused. It is off Today until you resume it.`,
      ));
  } else if (n.hasOwnProperty("newbatch")) batchForm();
  else if (n.editbatch) batchForm(n.editbatch);
  else if (n.hasOwnProperty("newsol")) solutionForm();
  else if (n.editsol) solutionForm(n.editsol);
  else if (n.hasOwnProperty("newsup")) supplyForm();
  else if (n.editsup) supplyForm(n.editsup);
  else if (n.calday) ((ui.calDay = n.calday), redrawPage(2));
  else if (n.mark) {
    const e = logOnDate(n.p, n.d, n.mark, n.slot);
    (redrawPage(2), e && toast(e));
  } else
    n.clear
      ? askDelete(n.clear) && (deleteLog(n.clear), redrawPage(2), toast("Deleted."))
      : n.hasOwnProperty("newcomp")
        ? compoundForm()
        : n.editcomp
          ? compoundForm(n.editcomp)
          : n.addlib
            ? (findOrAddCompound(n.addlib), saveData(), redrawPage(), toast(`${n.addlib} added.`))
            : n.hasOwnProperty("newmetric")
              ? readingForm()
              : n.editmetric && readingForm(n.editmetric);
}),
  window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      "system" === appData.settings.theme && (applyTheme(), redrawPage());
    }));
const PAGES = {
  instructions: instructionsView,
  today: todayView,
  log: logView,
  protocols: protocolsView,
  stock: stockView,
  history: historyView,
  labels: labelsView,
  tools: toolsView,
  library: libraryView,
  weight: weightView,
  checkin: checkinView,
  labs: labView,
  // b80: Insights code is left out of the community file entirely (page.html), so no reference to it there.
  ...(COMMUNITY ? {} : { insights: insView, workouts: woView }),
  settings: settingsView,
  more: moreView,
};
// redrawPage() goes to the top. redrawPage(1) is for redraws nobody asked for: it stays where the page is scrolled and
// waits while a box is being typed in. redrawPage(2) (b113) is for a tap: it stays in place and always redraws.
let drawnDay = ""; // the date the page was last drawn on
function redrawPage(k) {
  const y0 = window.scrollY;
  if (k && 2 !== k) {
    const a0 = document.activeElement;
    if (a0 && /^(INPUT|SELECT|TEXTAREA)$/.test(a0.tagName) && qs("#view").contains(a0)) return;
  }
  drawnDay = todayIso();
  ("weight" !== ui.tab || appData.settings.trackWeight || (ui.tab = "today"), drawRail());
  const e = qs("#view"),
    tab0 = ui.tab,
    keep = k ? findUnsaved(e) : [];
  ((e.innerHTML = ""), e.appendChild((PAGES[ui.tab] || todayView)()), keep.length && ui.tab === tab0 && restoreUnsaved(e, keep));
  window.scrollTo({ top: k ? y0 : 0 });
  COMMUNITY || shotSoon();
}
// b113: left open past midnight (or brought back the next morning), the page used to go on showing yesterday.
function newDay() {
  const was = drawnDay;
  if (!was || was === todayIso()) return;
  (ui.calDay === was && (ui.calDay = null), ui.calMonth === was.slice(0, 7) && (ui.calMonth = null));
  ui.logDraft && !ui.logDraft.whenSet && (ui.logDraft.when = localDateTime(new Date()));
  redrawPage(1);
}
(document.addEventListener("visibilitychange", () => "visible" === document.visibilityState && newDay()),
  window.addEventListener("focus", newDay),
  window.addEventListener("pageshow", newDay),
  setInterval(newDay, 3e4));
// b77: a background redraw (redrawPage(1)) rebuilds the page from saved data. findUnsaved() notes every box on the page
// whose contents differ from what the page drew (typed but not saved); restoreUnsaved() puts them back in the
// rebuilt page. A box is put back only into the same box (same id, or same place, type and name) and
// only when the rebuilt box was drawn with the same starting value, so fresh data is never overwritten.
function fieldValues(el) {
  if ("checkbox" === el.type || "radio" === el.type) return [el.checked, el.defaultChecked];
  if ("SELECT" === el.tagName) {
    const o = [...el.options],
      df = o.find((x) => x.defaultSelected) || (el.multiple ? null : o[0]);
    return [el.value, df ? df.value : ""];
  }
  return [el.value, el.defaultValue];
}
function findUnsaved(root) {
  const out = [];
  root.querySelectorAll("input,select,textarea").forEach((el, i) => {
    if (/^(file|button|submit|reset|image|hidden)$/.test(el.type)) return;
    // b113: the workout editor saves every box as it is typed. Putting a box back here could write its number
    // into another set after one was removed.
    if (el.closest(".wo-edit")) return;
    const [v, dv] = fieldValues(el);
    // b83: a password box shown with its eye button is still a password box (it is redrawn hidden)
    v !== dv && out.push({ i, id: el.id, name: el.name, tag: el.tagName, type: el.dataset.eye ? "password" : el.type, v, dv });
  });
  return out;
}
function restoreUnsaved(root, keep) {
  const all = [...root.querySelectorAll("input,select,textarea")],
    put = [];
  for (const f of keep) {
    let el = f.id ? root.querySelector("#" + CSS.escape(f.id)) : null;
    if (!el && !f.id) {
      const c = all[f.i];
      c && !c.id && c.tagName === f.tag && c.type === f.type && c.name === f.name && (el = c);
    }
    if (!el || el.tagName !== f.tag || el.type !== f.type) continue;
    const [v, dv] = fieldValues(el);
    if (v !== dv || dv !== f.dv) continue;
    "checkbox" === f.type || "radio" === f.type ? (el.checked = f.v) : (el.value = f.v);
    put.push(el);
  }
  // then let each box update whatever it drives (totals, previews), as if it had just been typed in
  for (const el of put)
    el.isConnected &&
      el.dispatchEvent(new Event("SELECT" === el.tagName || "checkbox" === el.type || "radio" === el.type ? "change" : "input", { bubbles: !0 }));
}
!(async function () {
  try {
    const e = await store.get();
    if (e) {
      const t = JSON.parse(e);
      ((appData = Object.assign(emptyData(), t)), (appData.settings = Object.assign(emptyData().settings, t.settings || {})));
    }
  } catch (e) {}
  const e = migrateSites();
  (rememberSeen(),
    applyTheme(),
    COMMUNITY || (woLockStart(), shotStart()),
    redrawPage(),
    e && saveData(),
    syncReconnect(),
    "memory" === store.kind && toast("This copy cannot save. Export a backup before you close it."));
  // b77: the sign-in password is no longer kept on the device (Firebase keeps the session itself).
  try {
    localStorage.removeItem("protocol:pw");
  } catch (e) {}
  // b79: today's copy (src/js/snapshots.js), on opening and on coming back to the app on a new day.
  (snapDaily(), document.addEventListener("visibilitychange", () => "visible" === document.visibilityState && snapDaily()));
  // b83: eye button on every password / passphrase box, so what is typed can be checked.
  addPasswordEyes();
  // b77: offline copy of the app (src/sw.js). Only on a real web address, not a file opened from disk.
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol))
    navigator.serviceWorker.register("./sw.js").catch(() => {});
})();

// b83: wraps each password box (sync password, passphrase, Insights key) with a show/hide eye button.
// Boxes are redrawn often, so new ones are picked up as they appear. Redrawn boxes start hidden again.
// Icons live in a function: the startup code above runs before top-level constants down here exist.
function pwEyeIcon(shut) {
  return shut
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
}
function wrapPasswordBox(input) {
  if (input.dataset.eye) return;
  input.dataset.eye = "1";
  const wrap = document.createElement("span");
  wrap.className = "pw-wrap";
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pw-eye";
  btn.setAttribute("aria-label", "Show");
  btn.setAttribute("aria-pressed", "false");
  btn.innerHTML = pwEyeIcon(false);
  btn.addEventListener("mousedown", (e) => e.preventDefault()); // keep the cursor in the box
  btn.addEventListener("click", () => {
    const show = "password" === input.type;
    // b84: the passphrase box is drawn empty even when one is saved on this device; showing it fills in the saved one,
    // hiding it again empties the box (if untouched) so it goes back to "already set on this device".
    const saved = savedSecretFor(input);
    if (show && !input.value && saved) (input.value = saved), (input.dataset.filled = "1");
    else if (!show && input.dataset.filled && input.value === saved) (input.value = ""), delete input.dataset.filled;
    input.type = show ? "text" : "password";
    btn.innerHTML = pwEyeIcon(show);
    btn.setAttribute("aria-label", show ? "Hide" : "Show");
    btn.setAttribute("aria-pressed", show ? "true" : "false");
  });
  wrap.appendChild(btn);
}
// The saved value a password box can show when it is empty. Only the sync passphrase is kept on the device
// (the sign-in password never is, rule 13).
function savedSecretFor(input) {
  if ("sy-ph" !== input.id) return "";
  try {
    return localStorage.getItem("protocol:pass") || "";
  } catch (e) {
    return "";
  }
}
function addPasswordEyes() {
  const scan = () => document.querySelectorAll('input[type="password"]:not([data-eye])').forEach(wrapPasswordBox);
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
}
