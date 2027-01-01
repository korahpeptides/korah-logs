/* ---------- the sleek look (b106): parts used by Today, History and the phone menu ---------- */
// The four pages with their own button at the bottom of the phone. Everything else is under More.
function mainTabs() {
  return COMMUNITY ? ["today", "protocols", "history", "stock"] : ["today", "workouts", "history", "stock"];
}
function moreIcon() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 7.5h14M5 12h14M5 16.5h14"/></svg>';
}
function moreView() {
  const about = {
      protocols: "Doses and schedules",
      labs: "Bloodwork and targets",
      insights: "Questions about your data",
      checkin: "How you feel, day by day",
      weight: "Weight, blood pressure and glucose",
      library: "Compound reference",
      tools: "Calculators",
      labels: "Print vial labels",
      instructions: "How the tracker works",
      settings: COMMUNITY ? "Sync, theme and backup" : "Reminders, sync, theme and backup",
    },
    tabs = navTabs().filter((x) => !mainTabs().includes(x[0])),
    e = htmlEl('<div class="stack"><div class="head"><div><h1>More</h1></div></div></div>');
  for (const g of [["protocols", "labs", "insights", "checkin", "weight"], ["library", "tools", "labels"], ["instructions", "settings"]]) {
    const rows = g.map((id) => tabs.find((x) => x[0] === id)).filter(Boolean);
    rows.length &&
      e.appendChild(
        htmlEl(
          `<div class="panel">${rows.map((x) => `<button class="listrow morerow" data-go="${x[0]}">${x[2]}<span><span class="lname">${x[1]}</span><span class="lmeta">${about[x[0]] || ""}</span></span><i class="chev"></i></button>`).join("")}</div>`,
        ),
      );
  }
  return (e.appendChild(htmlEl(`<p class="tiny muted" style="margin:0">A log, not medical advice. Build ${esc(BUILD_STAMP)}</p>`)), e);
}
// a syringe filled to the line: units to draw, on the syringe chosen in Settings
function syringeCard(units, barrel) {
  const max = toNum(barrel) || 100,
    fill = Math.min(1, Math.max(0, units / max)) * 240,
    stop = 34 + fill;
  let marks = "";
  for (let i = 0; i <= 5; i++) marks += `<text x="${34 + i * 47.6}" y="50">${fmt((max / 5) * i, 0)}</text>`;
  return `<svg class="syr" viewBox="0 0 310 56" role="img" aria-label="Syringe filled to ${fmt(units, 1)} of ${max} units"><path d="M2 18h26" class="m"/><path d="M28 14h6v8h-6z" class="r"/><rect x="34" y="6" width="240" height="24" rx="5" class="t"/><rect x="34" y="6" width="${roundTo(fill, 1)}" height="24" rx="${Math.min(5, fill / 2)}" class="f"/><rect x="${roundTo(stop, 1)}" y="16" width="${roundTo(304 - stop, 1)}" height="4" class="d"/><rect x="${roundTo(stop, 1)}" y="6" width="5" height="24" rx="1.5" class="s"/><rect x="272" y="1" width="4" height="34" rx="2" class="d"/><rect x="304" y="7" width="5" height="22" rx="2.5" class="d"/><g>${marks}</g></svg>`;
}
// the injection site used longest ago for this route; nothing until at least one site has been logged
function longestRested(route) {
  if (!appData.logs.some((g) => g.site && "taken" === g.status)) return "";
  let best = "",
    at = "9999";
  for (const s of SITES)
    // b113: not the shoulder blades, which need a second person
    if (s[5].includes(route) && s[6] !== NOTE_SHOULDER_BLADE) {
      const u = siteLastUsed(s[0]) || "";
      u < at && ((at = u), (best = s[0]));
    }
  return best;
}
function doseText(a) {
  return `${fmt(toNum(a.dose), 3)} ${"iu" === a.unit ? "IU" : a.unit}`;
}
// top of Today: the first dose not logged yet. rows = today's doses in time order: {p, sl, log}
function nextShotCard(rows) {
  const x = rows.find((r) => !r.log);
  if (!x) {
    const up = comingUp(21, 1, 1)[0],
      st = up && splitTime(slotTime(up.protocol, up.protocol.split ? "am" : ""));
    return htmlEl(
      `<div class="panel nextcard"><b class="nx-name">${rows.length ? (1 === rows.length ? "Today’s shot is done" : `All ${rows.length} shots done`) : "Nothing scheduled today"}</b><p>${up ? `Next is ${esc(compoundName(up.protocol.compoundId))}, ${esc(relativeDay(up.date).toLowerCase() === "tomorrow" ? "tomorrow" : longDate(up.date))}${st ? ` at ${st.t}${st.ap ? " " + st.ap : ""}` : ""}.` : "Nothing is coming up in the next three weeks."}</p></div>`,
    );
  }
  const a = doseMath(x.p),
    low = a.units ? vialShortNote(a.batch, a.doseMg, a.conc) : "",
    late = a.units ? vialLateNote(a.batch) : "", // b114
    time = slotTime(x.p, x.sl),
    st = splitTime(time),
    now = localDateTime(new Date()).slice(11, 16),
    when = st ? `${time < now ? "Due at" : "Next at"} ${st.t}${st.ap ? " " + st.ap : ""}` : x.sl ? `${slotLabel(x.sl)} dose` : "Any time today",
    ds = x.sl ? ` data-slot="${x.sl}"` : "",
    barrel = toNum(appData.settings.barrel) || 100,
    route = routeOf(x.p, x.p.compoundId),
    site = ROUTES.includes(route) ? longestRested(route) : "";
  return htmlEl(
    `<div class="panel nextcard"><div class="spread" style="align-items:flex-start"><div><div class="nx-when">${when}</div><b class="nx-name">${esc(compoundName(x.p.compoundId))}</b></div>${a.units ? `<div class="nx-units"><b>${fmt(a.units, a.units % 1 ? 1 : 0)}</b><span>units</span></div>` : `<div class="nx-units"><b>${esc(doseText(a))}</b></div>`}</div>
    ${a.units ? syringeCard(a.units, barrel) : ""}
    <p>${a.units ? esc(doseText(a)) : x.p.pen ? "Pre-filled pen, nothing to draw" : "No mixed vial in stock, so the draw can’t be worked out"}${site ? `. Longest rested site: ${esc(siteName(site).toLowerCase())}` : ""}${a.units > barrel ? `<br><span style="color:var(--alert)">More than your ${barrel}-unit syringe holds.</span>` : ""}${low ? `<br><span class="shortwarn" style="color:var(--due)">${esc(low)}</span>` : ""}${late ? `<br><span class="latewarn" style="color:var(--alert)">${esc(late)}</span>` : ""}${pinFinished(x.p) ? `<br><span class="pinwarn" style="color:var(--due)">${esc(PIN_DONE)}</span>` : ""}</p>
    <div class="nx-act"><button class="btn" data-logp="${x.p.id}"${ds}>Log shot</button><button class="btn ghost" data-skipp="${x.p.id}"${ds}>Skip</button></div>
    <button class="linkbtn" data-logfor="${x.p.id}"${ds}>Add a site, time or note first</button></div>`,
  );
}
// History calendar: one ring for each day. Doses skipped on purpose are not counted.
function dayRing(iso) {
  const due = dueOn(iso),
    st = due.flatMap((p) => doseSlots(p, iso).map((s) => slotStatus(p.id, iso, s))),
    extra = logsOn(iso).filter((g) => "taken" === g.status && !(g.protocolId && due.some((p) => p.id === g.protocolId))).length,
    taken = st.filter((s) => "taken" === s).length,
    planned = st.filter((s) => "skipped" !== s).length;
  return { taken: planned ? taken : extra, of: planned || extra, skipped: st.length - planned, extra };
}
function ringSvg(n, r, today, future) {
  const part = r.of ? r.taken / r.of : 0;
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${(r.of || r.skipped) && !(future && !r.taken) ? `<circle cx="20" cy="20" r="17.5" class="t"/>${part ? `<circle cx="20" cy="20" r="17.5" class="f"${today && part < 1 ? ' data-now="1"' : ""} stroke-dasharray="${roundTo(110 * part, 1)} 110" transform="rotate(-90 20 20)"/>` : ""}` : ""}<text x="20" y="25" text-anchor="middle">${n}</text></svg>`;
}
