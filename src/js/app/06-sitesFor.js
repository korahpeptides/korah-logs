
function sitesFor(e, t) {
  return SITES.filter((n) => n[2] === e && (!t || n[5].includes(t)));
}
function siteRestFor(e) {
  return siteRest(e);
}
function siteTitle(e, t) {
  const n = siteLastUsed(e);
  return t + (n ? " — last used " + shortDate(n) + " (" + daysBetween(n, todayIso()) + "d ago)" : " — never used");
}
function dotRadius(e, t, n, a) {
  let s = 1e9;
  for (const o of e) o[0] !== t && (s = Math.min(s, Math.hypot(o[3] - n, o[4] - a)));
  return Math.max(12, Math.min(24, s / 2));
}
function bodyMapSvg(e, t, n, a) {
  const s = sitesFor(e, a);
  return `<svg class="bodymap photo" viewBox="0 0 307 776" role="group" aria-label="${e} ${a || ""} injection sites">\n    ${"front" === e ? FIG_FRONT : FIG_BACK}\n    ${s.map(([e, a, , o, i]) => `<g class="site" data-site="${e}" data-on="${t === e ? 1 : 0}"\n        data-rest="${n ? siteRestFor(e) : ""}" role="button" tabindex="0" aria-label="${esc(a)}">\n        <title>${esc(siteTitle(e, a))}</title>\n        <circle cx="${o}" cy="${i}" r="11"/><circle class="hit" cx="${o}" cy="${i}" r="${roundTo(dotRadius(s, e, o, i), 1)}"/></g>`).join("")}\n  </svg>`;
}
function sitePicker(e, t, n) {
  return `<div class="sitepick">\n    ${bodyMapSvg(e, t, !0, n)}\n    <div class="sitelist">${sitesFor(e, n)
    .map(
      ([e, n]) =>
        `<button class="sitebtn" data-site="${e}" data-on="${t === e ? 1 : 0}" data-rest="${siteRestFor(e)}"\n        title="${esc(siteTitle(e, n))}">${esc(n)}</button>`,
    )
    .join("")}</div></div>`;
}
const ICONS = {
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/></svg>',
  today:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8.5"/></svg>',
  proto:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 3h6M10 3v6.2L5.6 18a2.4 2.4 0 0 0 2.1 3.5h8.6A2.4 2.4 0 0 0 18.4 18L14 9.2V3"/><path d="M7.4 14.5h9.2"/></svg>',
  stock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 3h8v3.5l1.5 2V20a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V8.5L8 6.5V3z"/><path d="M6.5 13h11"/></svg>',
  hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  label:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3.5 8.5A2 2 0 0 1 5.5 6.5h8l7 5.5-7 5.5h-8a2 2 0 0 1-2-2z"/><circle cx="8" cy="12" r="1.2"/></svg>',
  tools:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M8 7.5h8M8 12h2m3 0h3M8 16.5h2m3 0h3"/></svg>',
  lib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 4.5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 4.5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/></svg>',
  weight:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 17l5-6 4 3.5L21 6"/><path d="M3 21h18"/></svg>',
  set: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9L5.3 5.3"/></svg>',
};
function navTabs() {
  const e = [
    ["today", "Today", ICONS.today],
    ...(COMMUNITY ? [["protocols", "Protocols", ICONS.proto]] : [["workouts", "Workouts", WO_ICON]]),
    ["history", "History", ICONS.hist],
    ["stock", "Stock", ICONS.stock],
    ...(COMMUNITY ? [] : [["protocols", "Protocols", ICONS.proto]]),
    ["labs", "Labs", LAB_ICON],
    ...(COMMUNITY ? [] : [["insights", "Insights", INS_ICON]]),
    ["labels", "Labels", ICONS.label],
    ["tools", "Tools", ICONS.tools],
    ["library", "Library", ICONS.lib],
  ];
  return (
    appData.settings.trackWeight && e.push(["weight", "Weight", ICONS.weight]),
    e.push(["instructions", "Instructions", ICONS.help]),
    e.push(["settings", "Settings", ICONS.set]),
    e
  );
}
// b79: which app this is, shown in the side menu, Settings and the sync box.
const APP_KIND = COMMUNITY ? "Community" : "Personal",
  APP_OTHER = COMMUNITY ? "Personal" : "Community";
function appKindBadge() {
  return `<span class="appkind">${APP_KIND}</span>`;
}
function appKindLine(more) {
  return `<div class="appkind-line">${appKindBadge()}<span>You are in the <b>${APP_KIND}</b> app (${esc(location.hostname || "this file")}).${more ? " " + more : ""}</span></div>`;
}
function drawRail() {
  const e = dueOn(todayIso()).reduce((a, e) => a + openSlotsToday(e).length, 0),
    t = qs("#rail");
  t.innerHTML = "";
  const n = htmlEl(
    '<div class="brand"><b>Protocol</b>' + appKindBadge() + '<button class="addbtn" id="quickAdd" title="Log a shot" aria-label="Log a shot">+</button></div>',
  );
  (n.querySelector("#quickAdd").addEventListener("click", () => {
    ((ui.tab = "log"), (ui.logDraft = null), redrawPage());
  }),
    t.appendChild(n));
  // b106: on a phone the menu is four pages and More; the rest are hidden there by the stylesheet
  const main = mainTabs(),
    under = !main.includes(ui.tab) && "log" !== ui.tab;
  document.body.toggleAttribute("data-live", !COMMUNITY && "workouts" === ui.tab && "live" === ui.woOpen && !!woLive());
  for (const [n, a, s] of [...navTabs(), ["more", "More", moreIcon()]]) {
    const o = htmlEl(
      `<button class="navbtn" data-nav="${"more" === n ? "more" : main.includes(n) ? "main" : "rest"}" aria-current="${"more" === n ? under : ui.tab === n}">${s}<span>${a}</span>${"today" === n && e ? `<span class="dotcount">${e}</span>` : ""}</button>`,
    );
    (o.addEventListener("click", () => {
      ((ui.tab = n), (ui.sel = null), (ui.labTest = null), (ui.labHelp = !1), (ui.insOpen = null), (ui.histN = 0), "live" !== ui.woOpen && (ui.woOpen = null), redrawPage());
    }),
      t.appendChild(o));
  }
  t.appendChild(
    htmlEl(
      `<div class="railfoot">A log, not medical advice.<br>\n    &copy; 2026 Korah Peptides. All rights reserved.<br>\n    <span class="mono" style="font-size:10.5px">Build ${esc(BUILD_STAMP)}</span></div>`,
    ),
  );
}
function todayView() {
  const e = todayIso(),
    t = dueOn(e),
    n = t.flatMap((t) => openSlotsToday(t)),
    a = htmlEl('<div class="stack"></div>'),
    s = appData.settings.name ? ", " + appData.settings.name : "";
  if (
    (a.appendChild(
      htmlEl(
        `<div class="head"><div>\n    <h1>Today${esc(s)}</h1>\n    <p>${esc(longDate(e))}</p></div>\n    ${appData.protocols.length ? '<button class="roundbtn" data-go="log" aria-label="Log a shot" title="Log a shot">+</button>' : ""}</div>`,
      ),
    ),
    !appData.protocols.length)
  ) {
    const e = htmlEl(
      '<div class="panel"><div class="empty"><b>Set up your first protocol</b>\n      A protocol is one compound, one dose and one schedule. Stock and the draw follow from it.<br><br>\n      <button class="btn" data-newproto="1">New protocol</button></div></div>',
    );
    return (a.appendChild(e), a);
  }
  const o = htmlEl('<div class="split"></div>'),
    i = htmlEl('<div class="stack"></div>'),
    l = t
      .flatMap((t) => doseSlots(t).map((s) => ({ p: t, sl: s, log: logFor(t.id, e, s) })))
      .sort((e, t) => {
        const k = (x) => slotTime(x.p, x.sl) || ("am" === x.sl ? "11:59" : "99:99");
        return k(e).localeCompare(k(t)) || compareText(compoundName(e.p.compoundId), compoundName(t.p.compoundId));
      }),
    r = htmlEl(
      `<div class="schedbox"><h2>Schedule<span>${l.length ? `${l.length - n.length} of ${l.length} done` : ""}</span></h2><div class="sched" id="sc"></div></div>`,
    ),
    c = r.querySelector("#sc");
  const nx = l.find((x) => !x.log);
  i.appendChild(nextShotCard(l));
  for (const { p: e, log: t, sl: sl } of l) {
    const n = compoundById(e.compoundId),
      a = doseMath(e),
      s = splitTime(slotTime(e, sl)),
      o = t ? t.status : "due",
      ds = sl ? ` data-slot="${sl}"` : "";
    c.appendChild(
      htmlEl(
        `<div class="schedrow" data-s="${o}"${nx && nx.p === e && nx.sl === sl ? ' data-next="1"' : ""}>\n      <button class="schedinner" data-logfor="${e.id}"${ds}>\n        <span class="schedtime">${s ? `${s.t}${s.ap ? " " + s.ap : ""}` : sl ? slotLabel(sl) : "Any time"}</span>\n        <span class="schedmain"><b>${esc(n.name)}</b>\n          <span>${sl ? slotLabel(sl) + " dose · " : ""}${esc(doseText(a))}${a.units ? `, ${fmt(a.units, a.units % 1 ? 1 : 0)} units` : ""}${a.phase && a.phase.of ? ` · phase ${a.phase.phase}/${a.phase.of}` : ""}${pinFinished(e) ? `<span class="pinwarn" style="display:block;color:var(--due)">${esc(PIN_DONE)}</span>` : ""}${!t && a.units && vialShortNote(a.batch, a.doseMg, a.conc) ? `<span class="shortwarn" style="display:block;color:var(--due)">${esc(vialShortNote(a.batch, a.doseMg, a.conc))}</span>` : ""}</span></span>\n      </button>\n      <span class="schedact">${"taken" === o ? `<button class="donebtn" data-undop="${e.id}"${ds} title="Logged — tap to undo">✓</button>` : "missed" === o ? `<button class="skipbtn" data-undop="${e.id}"${ds} title="Missed — tap to clear">✕</button>` : "skipped" === o ? `<button class="skippedbtn" data-undop="${e.id}"${ds} title="Skipped — tap to undo">Skipped</button>` : `<button class="skipdose" data-skipp="${e.id}"${ds} title="Skip this dose on purpose">Skip</button><button class="logbtn" data-logp="${e.id}"${ds} aria-label="Log ${esc(n.name)}" title="Log"></button>`}</span>\n    </div>`,
      ),
    );
  }
  l.length && i.appendChild(r);
  const u = comingUp(21, 5, 1);
  if (u.length) {
    const e = htmlEl('<div class="panel"><h2>Coming up</h2><div id="nu"></div></div>'),
      t = e.querySelector("#nu");
    for (const { date: e, protocol: n } of u) {
      const a = compoundById(n.compoundId),
        s = splitTime(n.time);
      t.appendChild(
        htmlEl(
          `<div class="listrow"><span class="cbar" style="background:${a.color}"></span>\n        <span style="width:104px;flex:none" class="lmeta">${esc(relativeDay(e))}${s ? ` · ${s.t}${s.ap ? " " + s.ap.toLowerCase() : ""}` : ""}</span>\n        <span><span class="lname">${esc(a.name)}</span><span class="lmeta">${((e) => `${esc(fmt(toNum(e.dose), 3))} ${esc("iu" === e.unit ? "IU" : e.unit)}`)(doseOn(n, e))}${n.split ? " · AM + PM" : ""}</span></span>\n      </div>`,
        ),
      );
    }
    i.appendChild(e);
  }
  o.appendChild(i);
  const p = htmlEl('<div class="stack"></div>'),
    h = sortCompoundIds([...new Set(appData.protocols.map((e) => e.compoundId))]).filter((e) => halfLifeOf(compoundById(e)));
  if (h.length) {
    const e = htmlEl(
        '<div class="panel"><h2>Estimated in your system</h2><div class="pbody" id="lv"></div></div>',
      ),
      t = e.querySelector("#lv");
    for (const e of h) {
      const n = compoundById(e),
        a = levelAt(e, Date.now()),
        s = Math.max(recentPeak(e), halfLifeOf(n) ? 1e-9 : 0),
        o = lastShot(e),
        i = o ? daysBetween(o.date, todayIso()) : null;
      t.appendChild(
        htmlEl(
          `<div style="margin-bottom:14px">\n        <div class="spread"><b>${esc(n.name)}</b><b class="mono">${esc(fmtAmount(a, n))}</b></div>\n        <div class="tiny muted" style="margin:1px 0 6px">${o ? `Last shot ${0 === i ? "today" : 1 === i ? "yesterday" : i + " days ago"} · ${esc(fmtAmount(toNum(o.doseMg), n))}` : "Nothing logged yet"}</div>\n        <div class="bar"><i style="width:${s > 0 ? Math.min(100, (a / s) * 100) : 0}%;background:${n.color}"></i></div>\n      </div>`,
        ),
      );
    }
    (t.appendChild(
      htmlEl(
        '<p class="tiny muted" style="margin:0">Worked out from your logged shots: each is absorbed over its time to peak, then cleared by its half-life. The bar is against each compound\'s highest level in the last 30 days. An estimate, not a clinical figure.</p>',
      ),
    ),
      p.appendChild(e));
  }
  const m = htmlEl(
      '<div class="panel"><h2>All stock<a href="#" data-go="stock">View all</a></h2><div id="st"></div></div>',
    ),
    g = m.querySelector("#st"),
    v = [...new Set(appData.batches.filter((e) => "finished" !== e.status).map((e) => e.compoundId))];
  v.length || g.appendChild(htmlEl('<div class="empty tiny">Nothing in stock yet.</div>'));
  for (const e of v) {
    const t = compoundById(e),
      n = daysLeft(e);
    g.appendChild(
      htmlEl(
        `<div class="listrow"><span class="cbar" style="background:${t.color}"></span>\n      <span><span class="lname">${esc(t.name)}</span><span class="lmeta">${esc(fmtAmount(stockMg(e), t))} on hand</span></span>\n      <span class="lright"><span class="mono tiny">${null === n ? "—" : esc(fmtDuration(n)) + " left"}</span></span></div>`,
      ),
    );
  }
  p.appendChild(m);
  const b = adherence(30);
  return (
    p.appendChild(
      htmlEl(
        `<div class="panel"><h2>Adherence</h2><div class="pbody">\n    <div class="big-read">${null === b.pct ? "—" : b.pct + "%"}<small> last 30 days · ${b.taken}/${b.sched}</small></div></div></div>`,
      ),
    ),
    o.appendChild(p),
    a.appendChild(o),
    a
  );
}
function routeOf(e, t) {
  return (e && e.route) || (compoundById(t) || {}).route || "SubQ";
}
// with no protocol named: the first shot still to take today, else the next one coming up (b113)
function newLogDraft(e, sl) {
  const t = e
      ? protocolById(e)
      : dueOn(todayIso())
          .filter((p) => p.active && openSlotsToday(p).length)
          .sort((a, b) => timeSortKey(a).localeCompare(timeSortKey(b)))[0] ||
        (comingUp(21, 1, 1)[0] || {}).protocol ||
        appData.protocols[0],
    n = new Date();
  if (!t) {
    const e = (appData.compounds[0] || {}).id || "";
    return {
      protocolId: "",
      compoundId: e,
      dose: "",
      unit: "mg",
      mode: "amount",
      purge: 0,
      batchId: "",
      site: "",
      route: routeOf(null, e),
      when: localDateTime(n),
      notes: "",
    };
  }
  const a = protocolBatch(t),
    s = doseOn(t, todayIso());
  return {
    protocolId: t.id,
    compoundId: t.compoundId,
    dose: s.dose,
    unit: s.unit,
    mode: "amount",
    purge: 0,
    batchId: a ? a.id : "",
    site: "",
    route: routeOf(t, t.compoundId),
    when: localDateTime(n),
    notes: "",
    pen: !!t.pen,
    slot: t.split ? sl || openSlotsToday(t)[0] || (n.getHours() < 12 ? "am" : "pm") : "",
  };
}
