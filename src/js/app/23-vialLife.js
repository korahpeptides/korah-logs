/* ---------- how long a mixed vial has been open (b114) ---------- */
// A mixed vial is good for settings.mixedDays days from the day it was mixed (28 to start with; 0 = no limit),
// or the compound's own number. A use-by date typed on the batch counts too; the earlier of the two wins.
const LIFE_WARN = { open: 5, sealed: 30 }; // days before the date that the warning starts
function mixedDaysFor(c) {
  const own = c && c.mixedDays;
  return null != own && "" !== own ? toNum(own) : toNum(appData.settings.mixedDays);
}
// {open, age, by, left, state} state: "late" (past the date), "due" (close to it) or ""
function vialLife(b) {
  const open = toNum(b.openMg) > 0,
    mixed = open && toNum(b.bacMl) > 0 && b.reconDate ? b.reconDate : "",
    days = mixedDaysFor(compoundById(b.compoundId)),
    by = [mixed && days > 0 ? addDays(mixed, days) : "", b.expiry || ""].filter(Boolean).sort()[0] || "",
    left = by ? daysBetween(todayIso(), by) : null;
  return {
    open,
    age: mixed ? daysBetween(mixed, todayIso()) : null,
    by,
    left,
    state: null === left ? "" : left < 0 ? "late" : left <= (open ? LIFE_WARN.open : LIFE_WARN.sealed) ? "due" : "",
  };
}
const dayCount = (n) => `${n} day${1 === n ? "" : "s"}`;
function lifeAge(l) {
  return null === l.age ? "" : l.age < 1 ? "mixed today" : 1 === l.age ? "mixed yesterday" : `mixed ${l.age} days ago`;
}
function lifeTag(l) {
  return l.left < 0 ? `${dayCount(-l.left)} past use-by` : 0 === l.left ? "Use by today" : `Use within ${dayCount(l.left)}`;
}
// " · mixed 19 days ago · use by Jan 12" for a stock entry
function lifeText(l) {
  const age = lifeAge(l);
  return (age ? ` · ${age}` : "") + (l.by ? ` · use by ${shortDateYear(l.by)}` : "");
}
function lifePill(l) {
  return l.state ? `<span class="pill ${l.state}">${lifeTag(l)}</span>` : "";
}
// the tag beside a compound in the Stock list: the most urgent of its vials
function lifeOfCompound(cid) {
  return liveBatches(cid)
    .map(vialLife)
    .filter((l) => l.state)
    .sort((a, b) => a.left - b.left)[0];
}
// open vials to replace: near or past their date, of something you are running, and not waved off with Keep using
function vialsToReplace() {
  return appData.batches
    .filter((b) => "finished" !== b.status && isRunning(b.compoundId))
    .map((b) => ({ b, l: vialLife(b) }))
    .filter((x) => x.l.open && x.l.state && x.b.lifeOk !== x.l.by)
    .sort((a, b) => a.l.left - b.l.left);
}
function lifePanel() {
  const list = vialsToReplace();
  if (!list.length) return null;
  const e = htmlEl(`<div class="panel lifebox"><h2>${1 === list.length ? "Vial to replace" : "Vials to replace"}</h2></div>`);
  for (const { b, l } of list) {
    const c = compoundById(b.compoundId),
      age = lifeAge(l),
      row = htmlEl(
        `<div class="liferow"><div class="spread"><b>${esc(c ? c.name : "?")}</b>${lifePill(l)}</div><p class="tiny muted">${esc(fmt(toNum(b.vialMg), 2))} ${massUnit(c)} vial${age ? ", " + age : ""}. ${esc(fmtAmount(toNum(b.openMg), c))} still in it${toNum(b.sealed) > 0 ? "" : ", and no sealed one in this batch"}.</p><div class="row"><button class="btn ghost sm" data-editbatch="${b.id}">${toNum(b.sealed) > 0 ? "Open a new vial" : "Edit this vial"}</button><button class="btn ghost sm" data-keep="${b.id}">Keep using it</button></div></div>`,
      );
    row.querySelector("[data-keep]").addEventListener("click", () => {
      b.lifeOk = l.by;
      saveData();
      redrawPage(2);
      toast("Kept. It won’t be mentioned on Today again until you open another vial.");
    });
    e.appendChild(row);
  }
  return e;
}
// one line for the next-shot card and the log screen, or ""
function vialLateNote(b) {
  const l = b ? vialLife(b) : null;
  return l && l.open && "late" === l.state && b.lifeOk !== l.by ? `This vial is ${dayCount(-l.left)} past its use-by date.` : "";
}
