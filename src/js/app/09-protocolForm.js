
function protocolForm(e) {
  const DR = draftGet(e),
    t = DR
      ? DR.t
      : e
        ? Object.assign({}, protocolById(e))
        : {
            id: newId(),
            compoundId: "",
            dose: 250,
            unit: "mcg",
            route: "SubQ",
            time: "",
            sched: "daily",
            days: [1, 3, 5],
            intervalDays: 2,
            cycleOn: 5,
            cycleOff: 2,
            startDate: todayIso(),
            weeks: "",
            active: !0,
            notes: "",
            escalate: !1,
            phases: [],
            cycling: !1,
            cycleOnN: 8,
            cycleOnUnit: "weeks",
            cycleOffN: 4,
            cycleOffUnit: "weeks",
            cycleResume: "final",
          };
  t.phases = (t.phases || []).map((e) => Object.assign({}, e));
  const n = DR ? DR.name : (t.compoundId && (compoundById(t.compoundId) || {}).name) || "";
  // b113: early days with no saved pattern can be filled in here (fillPatternGap)
  const gapTo = e ? patternGap(protocolById(e)) : "";
  let gapPick = "";
  openForm(
    e ? "Edit protocol" : "New protocol",
    `${DR ? `<div class="note warn" style="margin:0 0 14px;align-items:center;flex-wrap:wrap"><span>↺</span><span style="flex:1;min-width:160px">Picked up where you left off (${esc(timeAgo(DR.at))}).</span><button type="button" class="btn ghost sm" id="p-discard">Start over</button></div>` : ""}\n    <datalist id="lib">${COMPOUND_LIST.map((e) => `<option value="${esc(e[0])}">`).join("")}</datalist>\n    <div class="field"><label for="p-name">Compound</label>\n      <input id="p-name" list="lib" value="${esc(n)}" placeholder="Start typing — the list has common ones">\n      <span class="hint">Anything not on the list is added as your own.</span></div>\n    <fieldset><legend>Dose</legend><div class="fgrid3">\n      <div class="field"><label for="p-dose" id="p-dlab">${t.split ? "Amount per shot" : "Amount"}</label><input id="p-dose" type="number" step="any" min="0" value="${esc(t.dose)}">\n        <span class="hint" id="p-dosenote" hidden></span><span class="hint" id="p-daily"></span></div>\n      <div class="field"><label for="p-unit">Measured in</label><select id="p-unit">\n        <option value="mcg"${"mcg" === t.unit ? " selected" : ""}>mcg</option><option value="mg"${"mg" === t.unit ? " selected" : ""}>mg</option>\n        <option value="iu"${"iu" === t.unit ? " selected" : ""}>IU</option></select></div>\n      <div class="field"><label>Doses per day</label><div class="seg" id="p-split"><button type="button" data-split="0" aria-pressed="${!t.split}">Once</button><button type="button" data-split="1" aria-pressed="${!!t.split}">Split AM + PM</button></div>\n        <span class="hint">Split gives you a morning and an evening shot, each this amount.</span></div>\n      <div class="field"><label for="p-time" id="p-tlab">${t.split ? "AM time" : "Time of day"}</label><input id="p-time" type="time" value="${esc(t.time || "")}">\n        <span class="hint" id="p-thint">${t.split ? "Optional — leave blank and Today just says AM." : "Optional — orders your Today list."}</span></div>\n      <div class="field" id="p-t2" style="${t.split ? "" : "display:none"}"><label for="p-time2">PM time</label><input id="p-time2" type="time" value="${esc(t.time2 || "")}">\n        <span class="hint">Optional — leave blank and Today just says PM.</span></div>\n      <div class="field" id="p-sf" style="${t.split ? "" : "display:none"}"><label for="p-splitfrom">AM + PM starts on</label><input id="p-splitfrom" type="date" value="${esc(t.splitFrom || "")}">\n        <span class="hint">Days before this count as one dose a day, so they don't show a missed PM dose. Leave blank if it was AM + PM from the start.</span></div>\n      <div class="field"><label for="p-route">Route</label><select id="p-route">\n        ${["SubQ", "IM", "Oral", "Nasal", "Topical"].map((e) => `<option${t.route === e ? " selected" : ""}>${e}</option>`).join("")}</select></div>\n    </div></fieldset>\n    <div class="togrow" style="border-top:0;padding-top:0;margin-bottom:6px">\n      <div><b>Blend</b><span>Several peptides in one vial</span></div>\n      <label class="switch"><input type="checkbox" id="p-blend" ${t.blend ? "checked" : ""}><i></i></label></div>\n    <div id="p-blendbox" style="margin-bottom:14px" ${t.blend ? "" : "hidden"}></div>\n    <div class="togrow" style="margin-bottom:6px"><div><b>Pre-filled pen</b><span>Comes ready to inject, nothing to mix or draw (Mounjaro, Ozempic and the like)</span></div>\n      <label class="switch"><input type="checkbox" id="p-pen" ${t.pen ? "checked" : ""}><i></i></label></div>\n    <fieldset id="p-mixfs" ${t.pen ? "hidden" : ""}><legend>Vial mix</legend>\n      <div class="field"><label for="p-batch">Draws from</label>\n        <select id="p-batch"></select>\n        <span class="hint" id="p-batchhint"></span></div>\n      <div class="field"><label for="p-water">Bac water added to the vial (mL)</label>\n        <input id="p-water" type="number" step="any" min="0" placeholder="e.g. 2">\n        <span class="hint" id="p-waterhint"></span>\n        <span class="tiny mono muted" id="p-waterprev" style="display:block;margin-top:4px"></span></div>\n    </fieldset>\n    <fieldset><legend>Schedule</legend>\n      <div class="field"><label for="p-sched">Pattern</label><select id="p-sched">\n        <option value="daily"${"daily" === t.sched ? " selected" : ""}>Every day</option>\n        <option value="weekdays"${"weekdays" === t.sched ? " selected" : ""}>Certain days of the week</option>\n        <option value="interval"${"interval" === t.sched ? " selected" : ""}>Every N days</option>\n        <option value="cycle"${"cycle" === t.sched ? " selected" : ""}>Days on, days off</option></select></div>\n      <div id="p-extra"></div>\n${e ? `<div class="field"><label for="p-schedfrom">Pattern in use since</label><input id="p-schedfrom" type="date" value="${esc(t.schedFrom || "")}">\n        <span class="hint">Change the days or pattern and this moves to today, so earlier days keep the pattern you had then and don't show missed doses. Leave blank if the pattern hasn't changed since the start.</span></div>${gapTo ? `<div class="note" style="margin:0 0 14px"><span>ⓘ</span><span>Days up to ${esc(shortDateYear(gapTo))} have no saved schedule, so they are left out of adherence. What was it then?<span class="seg" id="p-gap" style="display:flex;margin-top:8px"><button type="button" data-gap="once" aria-pressed="false">Same days, once a day</button><button type="button" data-gap="split" aria-pressed="false">Same days, AM + PM</button></span></span></div>` : ""}` : ""}\n      <div class="fgrid">\n        <div class="field"><label for="p-start">Starts</label><input id="p-start" type="date" value="${esc(t.startDate)}"></div>\n        <div class="field"><label for="p-weeks">Length in weeks</label><input id="p-weeks" type="number" min="0" step="1" value="${esc(t.weeks)}" placeholder="Leave blank for open ended"></div>\n      </div></fieldset>\n    <div class="togrow" style="border-top:0">\n      <div><b>Phases</b><span>Change the dose or the schedule partway through: titration, or daily then a few times a week</span></div>\n      <label class="switch"><input type="checkbox" id="p-esc" ${t.escalate ? "checked" : ""}><i></i></label></div>\n    <div id="p-escbox" ${t.escalate ? "" : "hidden"}></div>\n    <div class="togrow">\n      <div><b>On/off cycling</b><span>Run for a spell, then rest</span></div>\n      <label class="switch"><input type="checkbox" id="p-cyc" ${t.cycling ? "checked" : ""}><i></i></label></div>\n    <div id="p-cycbox" ${t.cycling ? "" : "hidden"}></div>\n    <div class="prev" id="p-preview"></div>\n    <div class="field" style="margin-top:12px"><label for="p-active">Status</label><select id="p-active">\n      <option value="1"${t.active ? " selected" : ""}>Running</option><option value="0"${t.active ? "" : " selected"}>Paused</option></select></div>\n    <div class="field"><label for="p-notes">Notes</label><textarea id="p-notes">${esc(t.notes)}</textarea></div>\n    <p id="p-prev" class="tiny mono muted"></p>`,
    `${e ? '<button class="btn danger" id="p-del">Delete</button>' : ""}\n     <button class="btn ghost" data-close>Cancel</button><button class="btn" id="p-save">${e ? "Save changes" : "Add protocol"}</button>`,
  );
  const a = qs("#modal");
  comboBox(a.querySelector("#p-name"), compoundNameOptions);
  a.querySelectorAll("#p-gap button").forEach((b) =>
    b.addEventListener("click", () => {
      gapPick = gapPick === b.dataset.gap ? "" : b.dataset.gap;
      a.querySelectorAll("#p-gap button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.gap === gapPick));
    }),
  );
  const o = () => {
      ((t.dose = toNum(a.querySelector("#p-dose").value)),
        (t.unit = a.querySelector("#p-unit").value),
        (t.blend = a.querySelector("#p-blend").checked),
        (t.pen = a.querySelector("#p-pen").checked));
      const e = a.querySelectorAll("#p-blendbox .blrow");
      (t.blend &&
        e.length &&
        ((t.parts = [...e].map((e) => {
          const t = e.querySelector(".bl-d").value;
          return { name: e.querySelector(".bl-n").value.trim(), dose: "" === t ? "" : toNum(t) };
        })),
        (t.dose = roundTo(
          t.parts.reduce((e, t) => e + toNum(t.dose), 0),
          6,
        )),
        (a.querySelector("#p-dose").value = t.dose || "")),
        (t.route = a.querySelector("#p-route").value),
        (t.sched = a.querySelector("#p-sched").value),
        (t.time = a.querySelector("#p-time").value),
        (t.time2 = a.querySelector("#p-time2").value),
        (t.splitFrom = t.split ? a.querySelector("#p-splitfrom").value : ""),
        (t.startDate = a.querySelector("#p-start").value || todayIso()),
        a.querySelector("#p-schedfrom") && (t.schedFrom = a.querySelector("#p-schedfrom").value),
        (t.weeks = a.querySelector("#p-weeks").value),
        (t.active = "1" === a.querySelector("#p-active").value),
        (t.notes = a.querySelector("#p-notes").value),
        (t.escalate = a.querySelector("#p-esc").checked),
        (t.cycling = a.querySelector("#p-cyc").checked),
        a.querySelectorAll("#p-escbox .phrow").forEach((e, n) => {
          t.phases[n] &&
            ((t.phases[n].dose = toNum(e.querySelector(".ph-d").value)),
            (t.phases[n].unit = e.querySelector(".ph-u").value),
            (t.phases[n].dur = toNum(e.querySelector(".ph-n").value)),
            (t.phases[n].durUnit = e.querySelector(".ph-du").value),
            (t.phases[n].ps = e.querySelector(".ph-s").value),
            e.querySelector(".ph-i") && (t.phases[n].pint = toNum(e.querySelector(".ph-i").value)));
        }));
      const n = a.querySelector("#p-on-n");
      n &&
        ((t.cycleOnN = toNum(n.value)),
        (t.cycleOnUnit = a.querySelector("#p-on-u").value),
        (t.cycleOffN = toNum(a.querySelector("#p-off-n").value)),
        (t.cycleOffUnit = a.querySelector("#p-off-u").value),
        (t.cycleResume = a.querySelector("#p-resume").value));
      const s = a.querySelector("#p-int"),
        o = a.querySelector("#p-on"),
        i = a.querySelector("#p-off");
      (s && (t.intervalDays = toNum(s.value)), o && (t.cycleOn = toNum(o.value)), i && (t.cycleOff = toNum(i.value)));
    },
    i = () => {
      const e = a.querySelector("#p-extra"),
        n = a.querySelector("#p-sched").value;
      ("weekdays" === n
        ? ((e.innerHTML = `<div class="field"><label>Which days</label><div class="daypick" id="p-dp">${WEEKDAYS.map((e, n) => `<button type="button" data-dow="${n}" aria-pressed="${(t.days || []).includes(n)}">${e}</button>`).join("")}</div></div>`),
          e.querySelectorAll("#p-dp button").forEach((e) =>
            e.addEventListener("click", () => {
              const n = +e.dataset.dow;
              ((t.days = t.days || []),
                (t.days = t.days.includes(n) ? t.days.filter((e) => e !== n) : t.days.concat(n)),
                e.setAttribute("aria-pressed", t.days.includes(n)),
                y());
            }),
          ))
        : (e.innerHTML =
            "interval" === n
              ? `<div class="field"><label for="p-int">Dose every ___ days</label>\n        <input id="p-int" type="number" min="1" step="1" value="${esc(t.intervalDays || 2)}"><span class="hint">2 means every other day.</span></div>`
              : "cycle" === n
                ? `<div class="fgrid"><div class="field"><label for="p-on">Days on</label>\n        <input id="p-on" type="number" min="1" step="1" value="${esc(t.cycleOn || 5)}"></div>\n        <div class="field"><label for="p-off">Days off</label><input id="p-off" type="number" min="0" step="1" value="${esc(t.cycleOff || 2)}"></div></div>`
                : ""),
        e.querySelectorAll("input").forEach((e) => e.addEventListener("input", y)));
    };
  let l = toNum(t.dose);
  const r = () => {
      const e = a.querySelector("#p-blendbox");
      ((e.hidden = !t.blend),
        (a.querySelector("#p-dose").readOnly = !!t.blend),
        t.blend
          ? ((t.parts || []).length ||
              (t.parts = [
                { name: "", dose: "" },
                { name: "", dose: "" },
              ]),
            (e.innerHTML = `<div class="blhead"><span>Peptide</span><span>Per shot (<span class="bl-u"></span>)</span><span></span></div>\n      ${t.parts.map((e, t) => `<div class="blrow">\n        <input class="bl-n" list="lib" value="${esc(e.name)}" placeholder="e.g. BPC-157" aria-label="Peptide ${t + 1}">\n        <input class="bl-d" type="number" step="any" min="0" value="${esc(e.dose)}" aria-label="Amount per shot">\n        <button type="button" class="phdel" data-bl="${t}" title="Remove">×</button></div>`).join("")}\n      <div class="spread" style="padding:9px 0 0">\n        <button type="button" class="btn ghost sm" id="p-addbl" style="white-space:nowrap">+ Add peptide</button>\n        <b class="mono" id="p-bltot" style="font-size:13.5px;white-space:nowrap"></b></div>\n      <div class="note"><span>ⓘ</span><span>Enter what goes into each shot, not the vial label. The split has to match the vial — a 10 mg + 10 mg vial always gives equal amounts.</span></div>`),
            e.querySelectorAll("input").forEach((e) => e.addEventListener("input", y)),
            e.querySelectorAll(".bl-n").forEach((e) => comboBox(e, compoundNameOptions)),
            e.querySelectorAll("[data-bl]").forEach((e) =>
              e.addEventListener("click", () => {
                (o(), t.parts.splice(+e.dataset.bl, 1), r(), y());
              }),
            ),
            e.querySelector("#p-addbl").addEventListener("click", () => {
              (o(), t.parts.push({ name: "", dose: "" }), r(), y());
              const n = e.querySelectorAll(".bl-n");
              n[n.length - 1].focus();
            }))
          : (e.innerHTML = ""));
    },
    c = (e) => {
      const n = toNum(t.dose) || 1,
        a = [];
      for (let s = 1; s <= e; s++)
        a.push({ dose: roundTo((n * s) / e, 4), unit: t.unit, dur: 4, durUnit: "weeks" });
      return a;
    },
    p = (e) =>
      ["weeks", "days", "months", "years"]
        .map((t) => `<option value="${t}"${e === t ? " selected" : ""}>${t}</option>`)
        .join(""),
    h = () => {
      const e = a.querySelector("#p-phases");
      e &&
        ((e.innerHTML = t.phases
          .map((e, n) => {
            return `<div class="phrow"${toNum(e.dur) > 0 || n === t.phases.length - 1 ? "" : ' data-bad="1"'}>\n      <span class="phn">${n + 1}</span>\n      <input class="ph-d" type="number" step="any" min="0" value="${esc(e.dose)}">\n      <select class="ph-u">${((a = e.unit || t.unit), ["mcg", "mg", "iu"].map((e) => `<option value="${e}"${a === e ? " selected" : ""}>${"iu" === e ? "IU" : e}</option>`).join(""))}</select>\n      <span style="display:flex;gap:5px"><input class="ph-n" type="number" step="1" min="1" value="${toNum(e.dur) > 0 ? esc(e.dur) : ""}"${n === t.phases.length - 1 ? ' placeholder="∞" title="Leave blank to keep going"' : ""}>\n        <select class="ph-du" style="width:auto">${p(e.durUnit || "weeks")}</select></span>\n      <button type="button" class="phdel" data-ph="${n}" title="Remove">×</button>${phaseScheduleField(e, n)}\n    </div>`;
            var a;
          })
          .join("")),
        e.querySelectorAll("input,select").forEach((e) => e.addEventListener("input", y)),
        e.querySelectorAll(".ph-s").forEach((x) =>
          x.addEventListener("change", () => {
            (o(),
              t.phases.forEach((P) => {
                "weekdays" === P.ps && !(P.pdays || []).length && (P.pdays = [1, 3, 5]);
              }),
              h(),
              y());
          }),
        ),
        e.querySelectorAll("[data-pd]").forEach((x) =>
          x.addEventListener("click", () => {
            const [i, D] = x.dataset.pd.split(",").map(Number),
              P = t.phases[i];
            if (!P) return;
            ((P.pdays = P.pdays || []),
              (P.pdays = P.pdays.includes(D) ? P.pdays.filter((z) => z !== D) : P.pdays.concat(D)),
              x.setAttribute("aria-pressed", P.pdays.includes(D)),
              y());
          }),
        ),
        e.querySelectorAll(".phdel").forEach((e) =>
          e.addEventListener("click", () => {
            (o(), t.phases.splice(+e.dataset.ph, 1), h(), y());
          }),
        ),
        m());
    },
    m = () => {
      a.querySelectorAll("#p-escbox .phrow").forEach((e, n) => {
        const a = t.phases[n];
        a && (toNum(a.dur) > 0 || n === t.phases.length - 1) ? delete e.dataset.bad : (e.dataset.bad = "1");
      });
      const e = a.querySelector("#p-phsum");
      if (e) {
        const n = phasesLength(t);
        e.textContent = `${t.phases.length} phase${1 === t.phases.length ? "" : "s"} · ${n % 7 == 0 ? n / 7 + " weeks" : n + " days"}${t.phases.length && !(toNum(t.phases[t.phases.length - 1].dur) > 0) ? ", then ongoing" : ""}`;
      }
      const n = a.querySelector("#p-escnote");
      if (n) {
        const e = phaseList(t).slice(-1)[0];
        n.textContent = e
          ? `Each phase can have its own dose and schedule. Leave the last phase’s length blank to keep it going until the protocol ends; if it has a length, dosing carries on afterwards at ${fmt(toNum(e.dose), 3)} ${"iu" === (e.unit || t.unit) ? "IU" : e.unit || t.unit} until the protocol ends.`
          : "Add at least one phase.";
      }
    },
    g = () => {
      const e = a.querySelector("#p-escbox");
      ((e.hidden = !t.escalate),
        t.escalate
          ? (t.phases.length || (t.phases = c(2)),
            (e.innerHTML =
              '<div class="tmpls">\n        <button type="button" class="tmpl" data-esc="2"><b>2-phase ramp</b><span>Half, then full</span></button>\n        <button type="button" class="tmpl" data-esc="3"><b>3-phase ramp</b><span>Third, two thirds, full</span></button>\n        <button type="button" class="tmpl" data-esc="4"><b>4-phase ramp</b><span>Four even steps</span></button>\n        <button type="button" class="tmpl" data-esc="ld"><b>Daily, then 3× a week</b><span>5 weeks daily, then Mon · Wed · Fri</span></button>\n        <button type="button" class="tmpl" data-esc="date"><b>Change on a date</b><span>One dose and schedule up to a date, another from it</span></button>\n      </div>\n      <div class="row" id="p-chg" hidden style="margin:0 0 10px"><label for="p-chgdate" class="tiny muted">New dose or schedule starts on</label><input id="p-chgdate" type="date" style="width:auto"><button type="button" class="btn sm" id="p-chgok">Set up</button></div>\n      <div class="phhead"><span></span><span>Dose</span><span></span><span>Duration</span><span></span></div>\n      <div id="p-phases"></div>\n      <div class="spread" style="padding:9px 0 0">\n        <button type="button" class="btn ghost sm" id="p-addph">+ Add phase</button>\n        <span class="tiny muted" id="p-phsum"></span></div>\n      <div class="note"><span>ⓘ</span><span id="p-escnote"></span></div>'),
            e.querySelector("#p-chgok").addEventListener("click", () => {
              // Phase 1: the dose and schedule as they are now, up to the day before the change.
              // Phase 2: a copy to edit, running from the change date on. Lengths count from the start date.
              o();
              const D = e.querySelector("#p-chgdate").value,
                S0 = t.startDate || todayIso();
              if (!D || D <= S0) return void toast("Pick a date after the protocol's start date.");
              if (t.cycling) return void toast("Turn off On/off cycling first: rest days would shift the change date.");
              const cur = {
                dose: toNum(t.dose),
                unit: t.unit,
                ps: ["daily", "weekdays", "interval"].includes(t.sched) ? t.sched : "",
                pdays: (t.days || []).slice(),
                pint: t.intervalDays,
              };
              ((t.phases = [
                Object.assign({}, cur, { dur: daysBetween(S0, D), durUnit: "days" }),
                Object.assign({}, cur, { pdays: cur.pdays.slice(), dur: 0, durUnit: "weeks" }),
              ]),
                (e.querySelector("#p-chg").hidden = !0),
                h(),
                y(),
                toast("Set. Row 1 runs to " + fullDate(addDays(D, -1)) + ". Change row 2 to the new dose and schedule."));
            }),
            e.querySelectorAll(".tmpl").forEach((e) =>
              e.addEventListener("click", () => {
                if ("date" === e.dataset.esc) {
                  const R = a.querySelector("#p-chg");
                  return ((R.hidden = !1), void a.querySelector("#p-chgdate").focus());
                }
                (o(),
                  (t.phases =
                    "ld" === e.dataset.esc
                      ? [
                          { dose: toNum(t.dose), unit: t.unit, dur: 5, durUnit: "weeks", ps: "daily" },
                          {
                            dose: toNum(t.dose),
                            unit: t.unit,
                            dur: 0,
                            durUnit: "weeks",
                            ps: "weekdays",
                            pdays: [1, 3, 5],
                          },
                        ]
                      : c(+e.dataset.esc)),
                  h(),
                  y());
              }),
            ),
            e.querySelector("#p-addph").addEventListener("click", () => {
              o();
              const e = t.phases[t.phases.length - 1];
              e && !(toNum(e.dur) > 0) && (e.dur = 4);
              (t.phases.push({
                dose: e ? e.dose : toNum(t.dose),
                unit: e ? e.unit : t.unit,
                dur: 4,
                durUnit: "weeks",
              }),
                h(),
                y());
            }),
            h())
          : (e.innerHTML = ""));
    },
    v = () => {
      const e = a.querySelector("#p-cycbox");
      ((e.hidden = !t.cycling),
        t.cycling
          ? ((e.innerHTML = `<div class="tmpls">\n        <button type="button" class="tmpl" data-cyc="8,4"><b>8 on / 4 off</b><span>Common peptide pattern</span></button>\n        <button type="button" class="tmpl" data-cyc="12,4"><b>12 on / 4 off</b><span>Longer run</span></button>\n        <button type="button" class="tmpl" data-cyc="4,2"><b>4 on / 2 off</b><span>Shorter cycle</span></button>\n      </div>\n      <div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:nowrap">\n        <input id="p-on-n" type="number" min="1" step="1" value="${esc(t.cycleOnN)}" style="width:66px">\n        <select id="p-on-u" style="width:auto">${p(t.cycleOnUnit)}</select>\n        <span class="tiny muted">on</span><span class="muted">/</span>\n        <input id="p-off-n" type="number" min="0" step="1" value="${esc(t.cycleOffN)}" style="width:66px">\n        <select id="p-off-u" style="width:auto">${p(t.cycleOffUnit)}</select>\n        <span class="tiny muted">off</span></div>\n      <div class="field"><label for="p-resume">After a rest</label><select id="p-resume">\n        <option value="final"${"restart" !== t.cycleResume ? " selected" : ""}>Carry on at the dose you finished at</option>\n        <option value="restart"${"restart" === t.cycleResume ? " selected" : ""}>Start the ramp again from phase 1</option>\n      </select></div>\n      <div class="note"><span>ⓘ</span><span>Phases only advance on dosing blocks — a rest does not push the ramp forward.</span></div>`),
            e.querySelectorAll(".tmpl").forEach((e) =>
              e.addEventListener("click", () => {
                o();
                const [n, a] = e.dataset.cyc.split(",").map(Number);
                ((t.cycleOnN = n),
                  (t.cycleOffN = a),
                  (t.cycleOnUnit = "weeks"),
                  (t.cycleOffUnit = "weeks"),
                  v(),
                  y());
              }),
            ),
            e.querySelectorAll("input,select").forEach((e) => e.addEventListener("input", y)))
          : (e.innerHTML = ""));
    };
  (a.querySelector("#p-blend").addEventListener("change", (e) => {
    (o(),
      e.target.checked && (l = toNum(t.dose) || l),
      (t.blend = e.target.checked),
      r(),
      t.blend || toNum(a.querySelector("#p-dose").value) || !l || (a.querySelector("#p-dose").value = l),
      y());
  }),
    a.querySelector("#p-pen").addEventListener("change", (e) => {
      ((t.pen = e.target.checked), (a.querySelector("#p-mixfs").hidden = t.pen), y());
    }),
    a.querySelector("#p-batch").addEventListener("change", (e) => {
      ((t.batchId = e.target.value), y());
    }),
    a.querySelector("#p-esc").addEventListener("change", (e) => {
      (o(), (t.escalate = e.target.checked), g(), y());
    }),
    a.querySelector("#p-cyc").addEventListener("change", (e) => {
      (o(), (t.cycling = e.target.checked), v(), y());
    }));
  let b = null;
  const y = () => {
    if (
      (o(),
      (() => {
        const e = a.querySelector("#p-water"),
          n = a.querySelector("#p-waterhint"),
          s = a.querySelector("#p-waterprev"),
          o = findCompound(a.querySelector("#p-name").value),
          l = o ? o.id : "";
        // b97: batch pin. A pin on another compound is dropped; the list is rebuilt when the compound changes.
        const PB = t.batchId ? batchById(t.batchId) : null;
        PB && PB.compoundId !== l && (t.batchId = "");
        const i = o ? (t.batchId ? protocolBatch({ compoundId: l, batchId: t.batchId }) : currentBatch(l)) : null,
          BS = a.querySelector("#p-batch"),
          BH = a.querySelector("#p-batchhint");
        if (BS) {
          const opts = o
            ? appData.batches.filter((x) => x.compoundId === l && (batchHasStock(x) || x.id === t.batchId))
            : [];
          const key = l + "|" + opts.map((x) => x.id).join(",") + "|" + (t.batchId || "");
          BS.dataset.k !== key &&
            ((BS.dataset.k = key),
            (BS.innerHTML =
              `<option value="">Whichever vial is open</option>` +
              opts
                .map((x) => `<option value="${x.id}"${x.id === t.batchId ? " selected" : ""}>${esc(batchChoiceText(x, 1))}</option>`)
                .join("")),
            (BS.value = t.batchId || ""));
          BS.disabled = !opts.length;
          const fin = !!(t.batchId && !i);
          BH.style.color = fin ? "var(--due)" : "";
          BH.textContent = fin
            ? PIN_DONE
            : t.batchId
              ? i && i.id !== t.batchId
                ? "That batch is finished; using another batch of the same strength."
                : "Units and new shots use this batch."
              : "Uses whichever vial is open. Pick a batch to fix it to one strength.";
        }
        const BK = l + "|" + (i ? i.id : "");
        (BK !== b && ((b = BK), (e.value = i && toNum(i.bacMl) ? String(i.bacMl) : "")),
          (e.disabled = !i),
          (n.textContent = i
            ? toNum(i.openMg) > 0
              ? `Saved to your open ${o.name} vial on Stock.`
              : "No vial open yet. Saved to the stock entry and used when the next vial is mixed."
            : "No stock for this compound yet. Add a vial on Stock first, then set the water here."));
        const d = toNum(e.value);
        if (!(i && d > 0)) return void (s.textContent = "");
        const r = doseOn(t, todayIso()),
          c = toNum(i.vialMg) / d,
          u = toMg(r.dose, r.unit);
        s.textContent =
          `${fmt(toNum(i.vialMg), 2)} ${massUnit(o)} + ${fmt(d, 2)} mL = ${fmt(c, 2)} ${concUnit(o)}` +
          (u > 0
            ? ` · ${fmt(toNum(r.dose), 3)} ${"iu" === r.unit ? "IU" : r.unit} = ${fmt((u / c) * UNITS_PER_ML, 1)} units`
            : "");
      })(),
      t.blend)
    ) {
      const e = "iu" === t.unit ? "IU" : t.unit;
      a.querySelectorAll(".bl-u").forEach((t) => (t.textContent = e));
      const n = a.querySelector("#p-bltot");
      n && (n.textContent = `Total ${fmt(toNum(t.dose), 3)} ${e}`);
    }
    const pd = a.querySelector("#p-daily");
    if (pd) {
      const g = doseOn(t, todayIso());
      pd.textContent =
        t.split && toNum(g.dose)
          ? `2 shots a day = ${fmt(2 * toNum(g.dose), 3)} ${"iu" === g.unit ? "IU" : g.unit} daily.`
          : "";
    }
    const e = 7 * dueFraction(t) * doseSlots(t).length,
      n = endDate(t);
    a.querySelector("#p-prev").textContent =
      `${fmt(e, 1)} shots a week · ${fmt(toMg(doseOn(t, todayIso()).dose, doseOn(t, todayIso()).unit) * dueFraction(t) * doseSlots(t).length * 7, 3)} ${massUnit(compoundById(t.compoundId))} a week${n ? " · ends " + shortDateYear(n) : ""}`;
    const s = a.querySelector("#p-dosenote");
    if (s) {
      const e = doseOn(t, todayIso()),
        n = "iu" === e.unit ? "IU" : e.unit;
      ((s.hidden = !(t.escalate && e.of)),
        s.hidden ||
          (s.textContent = `Phases are on, so this box is only the starting point for the phase buttons. Today you are on ${fmt(toNum(e.dose), 3)} ${n} — step ${e.phase} of ${e.of}${e.holding ? ", held" : ""}, from the steps below.`));
    }
    (t.escalate && a.querySelector("#p-phsum") && m(),
      (() => {
        const e = a.querySelector("#p-preview"),
          n = t.startDate || todayIso(),
          s = endDate(t),
          o = [];
        let i = null;
        for (let e = 0; e < 730 && o.length < 8; e++) {
          const a = addDays(n, e);
          if (s && a > s) break;
          const l = cyclePosition(t, a),
            d = doseOn(t, a),
            sc = t.escalate ? schedKindText(scheduleOn(t, a)) : "",
            r = (l.on ? "on" : "off") + "|" + d.dose + "|" + d.unit + "|" + d.phase + "|" + sc;
          r !== i && (o.push({ date: a, on: l.on, a: d, sc: sc }), (i = r));
        }
        o.length < 2 && !t.cycling && !t.escalate
          ? (e.innerHTML = "")
          : (e.innerHTML =
              '<div class="eyebrow" style="margin:0 0 4px">Schedule preview</div>' +
              o
                .map(
                  (e) =>
                    `<div><span class="muted">${esc(shortDateYear(e.date))}</span><b class="mono">${e.on ? `${fmt(toNum(e.a.dose), 3)} ${"iu" === e.a.unit ? "IU" : e.a.unit}${e.a.of ? ` · phase ${e.a.phase}/${e.a.of}${e.a.holding ? " held" : ""}` : ""}${e.sc ? " · " + esc(e.sc) : ""}` : "rest"}</b></div>`,
                )
                .join("") +
              (s ? `<div><span class="muted">${esc(shortDateYear(s))}</span><b class="mono">ends</b></div>` : ""));
      })());
  };
  (a.querySelectorAll("input,select,textarea").forEach((e) => e.addEventListener("input", y)),
    a.querySelector("#p-name").addEventListener("change", (e) => {
      const t = e.target.value.trim(),
        n = findCompound(t),
        s = COMPOUND_LIST.find((e) => e[0].toLowerCase() === t.toLowerCase());
      (((n && "iu" === n.base) || (s && "iu" === s[3])) && (a.querySelector("#p-unit").value = "iu"),
        /^(mounjaro|zepbound|ozempic|wegovy|saxenda|victoza|trulicity)\b/i.test(t) &&
          !a.querySelector("#p-pen").checked &&
          ((a.querySelector("#p-pen").checked = !0), (a.querySelector("#p-mixfs").hidden = !0)),
        y());
    }),
    a.querySelector("#p-sched").addEventListener("change", () => {
      (o(), i(), y());
    }),
    a.querySelectorAll("#p-split button").forEach((e) =>
      e.addEventListener("click", () => {
        (o(),
          (t.split = "1" === e.dataset.split),
          a.querySelectorAll("#p-split button").forEach((n) => n.setAttribute("aria-pressed", n === e)),
          (a.querySelector("#p-t2").style.display = t.split ? "" : "none"),
          (a.querySelector("#p-sf").style.display = t.split ? "" : "none"),
          // Switching an existing protocol to AM + PM: the split starts today unless changed.
          t.split &&
            !a.querySelector("#p-splitfrom").value &&
            (t.startDate || todayIso()) < todayIso() &&
            (a.querySelector("#p-splitfrom").value = todayIso()),
          (a.querySelector("#p-tlab").textContent = t.split ? "AM time" : "Time of day"),
          (a.querySelector("#p-dlab").textContent = t.split ? "Amount per shot" : "Amount"),
          (a.querySelector("#p-thint").textContent = t.split
            ? "Optional — leave blank and Today just says AM."
            : "Optional — orders your Today list."),
          y());
      }),
    ),
    i(),
    r(),
    g(),
    v(),
    y(),
    (() => {
      const W = a.querySelector("#p-water"),
        BD = a.querySelector(".body");
      DR && DR.water && !W.disabled && ((W.value = DR.water), y());
      const snap = () => (o(), JSON.stringify([t, a.querySelector("#p-name").value, W.value]));
      const S0 = snap();
      let TT = null;
      const sv = () => {
        (clearTimeout(TT),
          (TT = setTimeout(() => {
            if (!a.querySelector("#p-save")) return;
            const cur = snap();
            cur !== S0 || DR
              ? draftSave({
                  edit: e || "",
                  at: Date.now(),
                  t: JSON.parse(JSON.stringify(t)),
                  name: a.querySelector("#p-name").value,
                  water: W.value,
                })
              : draftClear();
          }, 250)));
      };
      ["input", "change", "click"].forEach((ev) => BD.addEventListener(ev, sv));
      const X = a.querySelector("#p-discard");
      X &&
        X.addEventListener("click", () => {
          (draftClear(), closeForm(), protocolForm(e));
        });
    })(),
    a.querySelector("#p-save").addEventListener("click", () => {
      o();
      const e = a.querySelector("#p-name").value.trim();
      if (!e) return void toast("Name the compound first.");
      if ("weekdays" === t.sched && !(t.days || []).length) return void toast("Pick at least one day.");
      if (t.split && t.splitFrom && t.splitFrom < (t.startDate || ""))
        return void toast("AM + PM can't start before the protocol does.");
      if (t.split && t.time && t.time2 && t.time2 <= t.time)
        return void toast("The PM time has to be later than the AM time.");
      if (t.escalate) {
        if (!(t.phases || []).length) return void toast("Add at least one titration step.");
        if (t.phases.some((e, i) => i < t.phases.length - 1 && !(toNum(e.dur) > 0)))
          return (toast("Give every phase except the last a length."), void h());
        if (t.phases.some((e) => "weekdays" === e.ps && !(e.pdays || []).length))
          return void toast("Pick at least one day for each phase set to Certain days.");
        if (t.phases.some((e) => !toNum(e.dose))) return (toast("Give every titration step a dose."), void h());
      }
      if (t.blend) {
        if (((t.parts = (t.parts || []).filter((e) => e.name || toNum(e.dose))), t.parts.some((e) => !e.name)))
          return void toast("Name each peptide in the blend.");
        if (t.parts.some((e) => !toNum(e.dose)) || !toNum(t.dose))
          return void toast("Enter how much of each peptide goes into a shot.");
      }
      const n = a.querySelector("#p-water");
      if (!(t.pen || n.disabled || "" === n.value || toNum(n.value) > 0))
        return void toast("Bac water has to be more than 0 mL.");
      t.compoundId = findOrAddCompound(e).id;
      t.batchId && (batchById(t.batchId) || {}).compoundId !== t.compoundId && (t.batchId = "");
      let i = "";
      if (!t.pen && !n.disabled && toNum(n.value) > 0) {
        const e = protocolBatch(t),
          a = toNum(n.value);
        e && a !== toNum(e.bacMl) && ((e.bacMl = String(a)), (i = ` Water set to ${fmt(a, 2)} mL.`));
      }
      const l = appData.protocols.findIndex((e) => e.id === t.id);
      if (l >= 0) {
        const old = appData.protocols[l];
        keepPatternHistory(old, t);
        gapPick && fillPatternGap(t, "split" === gapPick);
        // the saved pauses, not the ones in a draft that may be days old
        for (const k of ["pauses", "pausedFrom"]) k in old ? (t[k] = old[k]) : delete t[k];
        markPause(t, old.active);
      }
      (l >= 0 ? (appData.protocols[l] = t) : appData.protocols.push(t),
        saveData(),
        draftClear(),
        closeForm(),
        redrawPage(),
        toast((l >= 0 ? "Protocol saved." : "Protocol added.") + i));
    }));
  const f = a.querySelector("#p-del");
  f &&
    f.addEventListener("click", () => {
      confirm("Delete this protocol? Shots already logged stay in your history.") &&
        ((appData.protocols = appData.protocols.filter((e) => e.id !== t.id)),
        saveData(),
        draftClear(),
        closeForm(),
        redrawPage(),
        toast("Protocol deleted."));
    });
}