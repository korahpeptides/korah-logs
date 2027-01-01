/* ---------- marks on charts (b114): when a compound was started, stopped or changed ---------- */
// Worked out from the shot log. A gap of more than 21 days counts as a stop. A new amount counts as a change
// only when every dosing day in the week from then on has it, so a one-off part dose, a missed PM shot or
// days that alternate between two amounts leave no mark.
const EVENT_GAP = 21;
function plannedOn(cid, date) {
  return appData.protocols
    .filter((p) => p.compoundId === cid && isDue(p, date))
    .reduce((a, p) => {
      const d = doseOn(p, date);
      return a + toMg(d.dose, d.unit) * doseSlots(p, date).length;
    }, 0);
}
// [{date, kind: "start" | "stop" | "change", name, cid, from, to}], oldest first. from and to are text, such as "2 mg".
function doseEvents() {
  const by = new Map(),
    out = [],
    today = todayIso(),
    same = (a, b) => Math.abs(a - b) <= 0.03 * Math.max(a, b);
  for (const g of appData.logs || []) {
    if (!g || "taken" !== g.status || !g.compoundId) continue;
    const d = g.date || String(g.at || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    by.has(g.compoundId) || by.set(g.compoundId, new Map());
    const m = by.get(g.compoundId),
      x = m.get(d) || { mg: 0, n: 0 };
    ((x.mg += toNum(g.doseMg)), x.n++, m.set(d, x));
  }
  for (const [cid, m] of by) {
    const c = compoundById(cid),
      name = compoundName(cid) || "Compound",
      days = [...m.keys()].sort(),
      mg = (d) => m.get(d).mg,
      amount = (d) => (mg(d) > 0 ? fmtAmount(roundTo(mg(d), 6), c) + (m.get(d).n > 1 ? " a day" : "") : ""),
      lasts = (i) => {
        const d = days[i];
        let n = 0;
        for (let k = i; k < days.length && daysBetween(d, days[k]) < 7; k++, n++) if (!same(mg(days[k]), mg(d))) return !1;
        // one day so far: only when it is what the protocol now says
        return n > 1 || addDays(d, 7) <= today || same(mg(d), plannedOn(cid, d));
      };
    let cur = "";
    days.forEach((d, i) => {
      if (!i || daysBetween(days[i - 1], d) > EVENT_GAP) (out.push({ date: d, kind: "start", name, cid, from: "", to: amount(d) }), (cur = d));
      else if (!same(mg(d), mg(cur)) && lasts(i)) (out.push({ date: d, kind: "change", name, cid, from: amount(cur), to: amount(d) }), (cur = d));
      daysBetween(d, days[i + 1] || today) > EVENT_GAP && out.push({ date: d, kind: "stop", name, cid, from: amount(cur), to: "" });
    });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
function eventHtml(e) {
  return "change" === e.kind
    ? `<b>Changed</b> ${esc(e.name)}, ${esc(e.from || "no amount")} to ${esc(e.to || "no amount")}`
    : "start" === e.kind
      ? `<b>Started</b> ${esc(e.name)}${e.to ? " at " + esc(e.to) : ""}`
      : `<b>Stopped</b> ${esc(e.name)}`;
}
// which compounds are marked: ui.markCid is "" (all), "none" or one compound
function pickedEvents(ev) {
  return "none" === ui.markCid ? [] : ui.markCid ? ev.filter((e) => e.cid === ui.markCid) : ev;
}
function markPicker(ev, done) {
  const ids = [...new Set(ev.map((e) => e.cid))].sort((a, b) => compareText(compoundName(a), compoundName(b)));
  ids.includes(ui.markCid) || "none" === ui.markCid || (ui.markCid = "");
  const el = htmlEl(
    `<label class="markpick"><span>Mark on the chart</span><select>${[["", "All compounds"], ...ids.map((x) => [x, compoundName(x) || "Compound"]), ["none", "Nothing"]].map(([v, t]) => `<option value="${v}"${v === ui.markCid ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`,
  );
  el.querySelector("select").addEventListener("change", (x) => {
    ui.markCid = x.target.value;
    done();
  });
  return el;
}
// marks closer together than `gap` share one number
function groupMarks(ev, xOf, gap) {
  const out = [];
  for (const e of ev) {
    const x = xOf(e.date),
      g = out[out.length - 1];
    g && x - g.x < gap ? g.list.push(e) : out.push({ x, list: [e] });
  }
  return out;
}
function marksSvg(groups, base) {
  return groups
    .map((g, i) => {
      const x = g.x.toFixed(1),
        y = 6 + (i % 2) * 11;
      return (
        `<line class="cmark" x1="${x}" x2="${x}" y1="${y + 6}" y2="${base}" stroke="var(--signal)" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>` +
        `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="9.5" font-weight="600" style="font-family:var(--mono)" fill="var(--signal)">${i + 1}</text>`
      );
    })
    .join("");
}
function marksList(groups) {
  return groups.length
    ? `<ol class="lab-evlist">${groups.map((g) => `<li>${g.list.map((e) => `<span>${eventHtml(e)} <span class="muted">${esc(fullDate(e.date))}</span></span>`).join("<br>")}</li>`).join("")}</ol>`
    : "";
}
// where a date falls on a small chart whose readings are evenly spaced: 0 to 1, or null when it is outside
function markPlace(pts, date) {
  for (let i = 0; i < pts.length - 1; i++)
    if (date >= pts[i].date && date <= pts[i + 1].date) {
      const gap = daysBetween(pts[i].date, pts[i + 1].date);
      return (i + (gap ? daysBetween(pts[i].date, date) / gap : 0)) / (pts.length - 1);
    }
  return null;
}
function markPlaces(pts, ev) {
  return [...new Set(pickedEvents(ev).map((e) => markPlace(pts, e.date)))].filter((x) => null !== x);
}
// one compound picked: how the readings moved since it was last started. avg = compare two weeks each side instead
// (for daily scores, where one day says little).
function sinceText(pts, ev, unit, avg) {
  const mine = ui.markCid && "none" !== ui.markCid ? ev.filter((e) => e.cid === ui.markCid) : [];
  if (avg) {
    const e = mine.filter((x) => "stop" !== x.kind).pop();
    if (!e) return "";
    const mean = (a, b) => {
        const l = pts.filter((p) => p.date >= a && p.date < b);
        return l.length >= 3 ? l.reduce((s, p) => s + p.v, 0) / l.length : null;
      },
      b = mean(addDays(e.date, -14), e.date),
      a = mean(e.date, addDays(e.date, 14)),
      what = "start" === e.kind ? `started ${e.name}` : `changed ${e.name} to ${e.to}`;
    return null === a || null === b
      ? `Needs at least three days of scores in the two weeks before and after you ${what} (${shortDateYear(e.date)}) to compare.`
      : `Averaged ${fmt(b, 1)} in the two weeks before you ${what} (${shortDateYear(e.date)}), and ${fmt(a, 1)} in the two weeks after.`;
  }
  const s = mine.filter((x) => "start" === x.kind).pop();
  if (!s) return "";
  const before = pts.filter((p) => p.date <= s.date).pop(),
    from = before && daysBetween(before.date, s.date) <= 30 ? before : pts.find((p) => p.date > s.date),
    last = pts[pts.length - 1];
  if (!from || from === last) return `No readings yet to compare since you started ${s.name} on ${shortDateYear(s.date)}.`;
  const d = roundTo(last.v - from.v, 2);
  return `Since you started ${s.name} on ${shortDateYear(s.date)}: ${fmt(from.v, 1)} to ${fmt(last.v, 1)} ${unit} (${d > 0 ? "+" : ""}${fmt(d, 1)}).`;
}
