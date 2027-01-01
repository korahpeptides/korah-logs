
function compoundForm(e) {
  const t = e
    ? Object.assign({}, compoundById(e))
    : { id: newId(), name: "", halfLife: "", route: "SubQ", color: COMPOUND_COLORS[appData.compounds.length % COMPOUND_COLORS.length], notes: "" };
  openForm(
    e ? "Edit compound" : "Add a compound",
    `\n    <datalist id="lib3">${COMPOUND_LIST.map((e) => `<option value="${esc(e[0])}">`).join("")}</datalist>\n    <div class="field"><label for="c-n">Name</label><input id="c-n" list="lib3" value="${esc(t.name)}"></div>\n    <div class="fgrid3">\n      <div class="field"><label for="c-h">Half-life (hours)</label><input id="c-h" type="number" step="any" min="0" value="${esc(t.halfLife)}">\n        <span class="hint">Leave blank to skip the decay curve.</span></div>\n      <div class="field"><label for="c-tp">Time to peak (hours)</label><input id="c-tp" type="number" step="any" min="0" value="${esc(t.tPeak || "")}" placeholder="${esc(fmt(timeToPeak(Object.assign({}, t, { tPeak: "" })).h, 1))}">\n        <span class="hint">How long after a shot it is highest in the blood. Blank uses ${esc(timeToPeak(Object.assign({}, t, { tPeak: "" })).note)}.</span></div>\n      <div class="field"><label for="c-base">Measured in</label><select id="c-base">\n        <option value="mg"${"iu" !== t.base ? " selected" : ""}>mg / mcg</option>\n        <option value="iu"${"iu" === t.base ? " selected" : ""}>IU</option></select>\n        <span class="hint">IU compounds stay in IU everywhere — nothing is converted.</span></div>\n      <div class="field"><label for="c-r">Usual route</label><select id="c-r">\n        ${["SubQ", "IM", "Oral", "Nasal", "Topical"].map((e) => `<option${t.route === e ? " selected" : ""}>${e}</option>`).join("")}</select></div>\n      <div class="field"><label for="c-col">Colour</label><select id="c-col">\n        ${COMPOUND_COLORS.map((e) => `<option value="${e}"${t.color === e ? " selected" : ""}>${e}</option>`).join("")}</select></div>\n      <div class="field"><label for="c-md">Days good once mixed</label><input id="c-md" type="number" step="1" min="0" value="${esc(null == t.mixedDays ? "" : t.mixedDays)}" placeholder="${esc(toNum(appData.settings.mixedDays))}">\n        <span class="hint">Blank uses your usual number, in Settings. 0 means no limit, for oils and anything that isn’t mixed with water.</span></div></div>\n    <div class="field"><label for="c-notes">Notes</label><textarea id="c-notes">${esc(t.notes)}</textarea></div>`,
    (e ? '<button class="btn danger" id="c-del">Delete</button>' : "") +
      '\n     <button class="btn ghost" data-close>Cancel</button><button class="btn" id="c-save">Save</button>',
  );
  const n = qs("#modal");
  (comboBox(n.querySelector("#c-n"), compoundNameOptions),
    n.querySelector("#c-n").addEventListener("change", (e) => {
      const t = COMPOUND_LIST.find((t) => t[0].toLowerCase() === e.target.value.trim().toLowerCase());
      t && t[1] && !n.querySelector("#c-h").value && (n.querySelector("#c-h").value = t[1]);
    }),
    n.querySelector("#c-save").addEventListener("click", () => {
      if (((t.name = n.querySelector("#c-n").value.trim()), !t.name)) return void toast("Give it a name.");
      ((t.halfLife = n.querySelector("#c-h").value),
        (t.tPeak = n.querySelector("#c-tp").value),
        (t.route = n.querySelector("#c-r").value),
        (t.mixedDays = n.querySelector("#c-md").value.trim()),
        (t.base = n.querySelector("#c-base").value),
        (t.color = n.querySelector("#c-col").value),
        (t.notes = n.querySelector("#c-notes").value));
      const e = appData.compounds.findIndex((e) => e.id === t.id);
      (e >= 0 ? (appData.compounds[e] = t) : appData.compounds.push(t), saveData(), closeForm(), redrawPage(), toast("Saved."));
    }));
  const a = n.querySelector("#c-del");
  a &&
    a.addEventListener("click", () => {
      confirm("Delete this compound? Its protocols, stock and logs go too.") &&
        ((appData.compounds = appData.compounds.filter((e) => e.id !== t.id)),
        (appData.protocols = appData.protocols.filter((e) => e.compoundId !== t.id)),
        (appData.batches = appData.batches.filter((e) => e.compoundId !== t.id)),
        (appData.logs = appData.logs.filter((e) => e.compoundId !== t.id)),
        saveData(),
        closeForm(),
        redrawPage(),
        toast("Deleted."));
    });
}
(document.addEventListener("visibilitychange", () => {
  "visible" === document.visibilityState && (syncUser() ? syncNow(!0) : ((reconnectTries = 0), syncReconnect()));
}),
  window.addEventListener("online", () => {
    // b113: signed in already: send what was logged while offline
    syncUser() ? syncNow(!0) : ((reconnectTries = 0), syncReconnect());
  }));
const METRICS = [
  ["weight", "Weight", "lb"],
  ["bf", "Body fat", "%"],
  ["sbp", "Systolic BP", "mmHg"],
  ["dbp", "Diastolic BP", "mmHg"],
  ["hr", "Resting pulse", "bpm"],
  ["glucose", "Fasting glucose (home meter)", "mmol/L"],
  ["waist", "Waist", "in"],
];
function weightView() {
  const e = htmlEl('<div class="stack"></div>');
  e.appendChild(
    htmlEl(
      '<div class="head"><div><h1>Weight</h1>\n    <p>Readings sit alongside the protocol, so a change is easy to line up against what you started or stopped.</p></div>\n    <button class="btn" data-newmetric="1">Add a reading</button></div>',
    ),
  );
  const t = appData.metrics.slice().sort((e, t) => (e.date < t.date ? 1 : -1));
  if (!t.length)
    return (
      e.appendChild(
        htmlEl(
          '<div class="panel"><div class="empty"><b>Nothing logged yet</b>Weight, blood pressure, pulse, fasting glucose — whatever you actually measure.</div></div>',
        ),
      ),
      e
    );
  const n = htmlEl('<div class="grid3"></div>'),
    ev = doseEvents(); // b114: starts, stops and dose changes, marked on every chart
  for (const [e, a, s] of METRICS) {
    const pts = metricSeries(e);
    if (pts.length < 2) continue;
    const o = pts.map((p) => p.v),
      i = o[o.length - 1],
      l = i - o[0],
      card = htmlEl(
        `<div class="panel metric-card" role="button" tabindex="0" aria-label="${esc(a)} chart, open full screen" title="Click to open full screen"><h2>${a}<span class="mono tiny">${fmt(i, 1)} ${s}${l ? ` (${l > 0 ? "+" : ""}${fmt(l, 1)})` : ""}</span></h2>\n      <div class="spark-hit" style="padding:10px 12px"><div class="spark-wrap">${sparkSvg(o, null, 100, markPlaces(pts, ev), metricRange(o))}<i class="spark-dot" hidden></i><div class="chart-tip" hidden></div></div></div></div>`,
      );
    (miniHover(card.querySelector(".spark-wrap"), pts, s, 100),
      card.addEventListener("click", () => openMetricFull(e, a, s)),
      card.addEventListener("keydown", (ev) => {
        ("Enter" !== ev.key && " " !== ev.key) || (ev.preventDefault(), openMetricFull(e, a, s));
      }),
      n.appendChild(card));
  }
  n.children.length && ev.length && e.appendChild(markPicker(ev, () => redrawPage(2)));
  n.children.length && e.appendChild(n);
  const a = htmlEl(
      `<div class="panel" style="overflow:auto"><table><thead><tr><th>Date</th>\n    ${METRICS.map(([, e, t]) => `<th class="num">${e}<div class="tiny muted">${t}</div></th>`).join("")}<th>Notes</th><th></th></tr></thead>\n    <tbody id="tb"></tbody></table></div>`,
    ),
    s = a.querySelector("#tb");
  for (const e of t)
    s.appendChild(
      htmlEl(
        `<tr><td>${esc(fullDate(e.date))}</td>\n    ${METRICS.map(([t]) => `<td class="num">${"" !== e[t] && null != e[t] ? esc(e[t]) : "—"}</td>`).join("")}\n    <td class="tiny">${esc(e.notes || "")}</td>\n    <td class="num"><button class="btn ghost sm" data-editmetric="${e.id}">Edit</button></td></tr>`,
      ),
    );
  return (e.appendChild(a), e);
}
function metricSeries(key) {
  return appData.metrics
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .filter((m) => "" !== m[key] && null != m[key])
    .map((m) => ({ date: m.date, v: toNum(m[key]) }));
}
function chartTipHtml(pt, prev, unit) {
  const d = prev ? pt.v - prev.v : 0;
  return `<b>${fmt(pt.v, 1)} ${esc(unit)}</b><span>${esc(fullDate(pt.date))}</span>${prev && d ? `<span>${d > 0 ? "+" : ""}${fmt(d, 1)} since ${esc(fullDate(prev.date))}</span>` : ""}`;
}
function betweenTipHtml(a, b, f, unit) {
  const days = Math.round(f * daysBetween(a.date, b.date)),
    date = addDays(a.date, days),
    v = a.v + f * (b.v - a.v);
  return `<b>~${fmt(v, 1)} ${esc(unit)}</b><span>${esc(fullDate(date))}</span><span>between readings of ${fmt(a.v, 1)} and ${fmt(b.v, 1)}<br>(${esc(shortDate(a.date))} to ${esc(shortDate(b.date))})</span>`;
}
function placeTip(tip, box, x, y) {
  tip.hidden = !1;
  const w = tip.offsetWidth,
    h = tip.offsetHeight;
  let left = x - w / 2,
    top = y - h - 12;
  (top < 2 && (top = y + 14),
    (left = Math.max(2, Math.min(box.width - w - 2, left))),
    (tip.style.left = left + "px"),
    (tip.style.top = top + "px"));
}
// b114: the small charts fill their height with the readings. They used to start at zero, which drew every line flat.
function metricRange(vals) {
  const lo = Math.min(...vals),
    hi = Math.max(...vals),
    pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.02 || 1;
  return [lo - pad, hi + pad];
}
function miniHover(wrap, pts, unit, h) {
  const dot = wrap.querySelector(".spark-dot"),
    tip = wrap.querySelector(".chart-tip"),
    vals = pts.map((p) => p.v),
    [lo, hi] = metricRange(vals),
    span = hi - lo || 1,
    off = () => {
      ((dot.hidden = !0), (tip.hidden = !0));
    };
  (wrap.addEventListener("pointermove", (ev) => {
    const box = wrap.getBoundingClientRect();
    if (!box.width) return;
    const last = pts.length - 1,
      vx = ((ev.clientX - box.left) / box.width) * 520,
      pos = Math.max(0, Math.min(last, ((vx - 8) / 504) * last)),
      i = Math.min(last - 1, Math.floor(pos)),
      f = pos - i,
      v = pts[i].v + f * (pts[i + 1].v - pts[i].v),
      px = ((8 + (pos / (last || 1)) * 504) / 520) * box.width,
      py = ((h - 8 - ((v - lo) / span) * (h - 16)) / h) * box.height,
      near = f < 0.08 ? i : f > 0.92 ? i + 1 : -1;
    ((dot.style.left = px + "px"), (dot.style.top = py + "px"), (dot.hidden = !1));
    tip.innerHTML = near >= 0 ? chartTipHtml(pts[near], pts[near - 1], unit) : betweenTipHtml(pts[i], pts[i + 1], f, unit);
    placeTip(tip, box, px, py);
  }),
    wrap.addEventListener("pointerleave", off),
    wrap.addEventListener("pointercancel", off));
}
function niceTicks(lo, hi, want) {
  const raw = (hi - lo) / Math.max(1, want),
    mag = Math.pow(10, Math.floor(Math.log10(raw || 1))),
    step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) || 10 * mag,
    out = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + step * 1e-6; t += step) out.push(roundTo(t, 6));
  return out;
}
// b114: the full-screen chart page, shared by readings, check-in scores and the level curve.
// top = room for buttons under the title, host = the chart, foot = text below it.
function openFull(title, sum) {
  const prevFocus = document.activeElement,
    ov = htmlEl(
      `<div class="mfull" role="dialog" aria-modal="true" aria-label="${esc(title)} chart"><div class="mfull-head"><h2>${esc(title)}</h2><span class="mono mfull-sum">${esc(sum)}</span><button class="x" aria-label="Close">×</button></div><div class="mfull-top"></div><div class="mfull-chart"></div><div class="mfull-foot"></div></div>`,
    ),
    F = { ov, top: ov.querySelector(".mfull-top"), host: ov.querySelector(".mfull-chart"), foot: ov.querySelector(".mfull-foot"), redraw() {} },
    redraw = () => F.redraw(),
    close = () => {
      (window.removeEventListener("resize", redraw),
        document.removeEventListener("keydown", onKey, !0),
        ov.remove(),
        prevFocus && prevFocus.focus && prevFocus.focus());
    },
    onKey = (ev) => {
      "Escape" === ev.key && (ev.stopPropagation(), close());
    };
  F.show = (draw) => {
    F.redraw = draw;
    (ov.querySelector(".x").addEventListener("click", close),
      document.addEventListener("keydown", onKey, !0),
      window.addEventListener("resize", redraw),
      document.body.appendChild(ov),
      draw(),
      ov.querySelector(".x").focus());
  };
  return F;
}
// the line and the value that follow the finger or mouse. at(px) gives {x, y, html} for a place on the chart.
function chartHover(host, at, x0, x1, y0, y1) {
  const xh = host.querySelector(".xh"),
    hd = host.querySelector(".hd"),
    tip = host.querySelector(".chart-tip"),
    off = () => {
      (xh.setAttribute("visibility", "hidden"), hd.setAttribute("visibility", "hidden"), (tip.hidden = !0));
    };
  host.onpointermove = (ev) => {
    const r = host.getBoundingClientRect(),
      p = at(Math.max(x0, Math.min(x1, ev.clientX - r.left)));
    (xh.setAttribute("x1", p.x),
      xh.setAttribute("x2", p.x),
      xh.setAttribute("visibility", "visible"),
      hd.setAttribute("cx", p.x),
      hd.setAttribute("cy", p.y),
      hd.setAttribute("visibility", "visible"),
      (tip.innerHTML = p.html),
      placeTip(tip, r, p.x, p.y));
  };
  host.onpointerleave = host.onpointercancel = off;
}
// range = [lowest, highest] when the scale is fixed. Gives back the marks it drew, for the list below the chart.
function drawMetricFull(host, pts, unit, ev = [], range) {
  const box = host.getBoundingClientRect(),
    W = Math.max(280, Math.floor(box.width)),
    H = Math.max(180, Math.floor(box.height)),
    m = { l: 54, r: 22, t: 30, b: 38 },
    vals = pts.map((p) => p.v);
  let lo = Math.min(...vals),
    hi = Math.max(...vals);
  const pad = (hi - lo) * 0.1 || Math.abs(hi) * 0.02 || 1;
  range ? ([lo, hi] = range) : ((lo -= pad), (hi += pad));
  const t0 = parseDate(pts[0].date).getTime(),
    t1 = parseDate(pts[pts.length - 1].date).getTime(),
    tspan = t1 - t0 || 1,
    Xd = (d) => m.l + ((parseDate(d).getTime() - t0) / tspan) * (W - m.l - m.r),
    Y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b),
    xy = pts.map((p) => [Xd(p.date), Y(p.v)]),
    line = xy.map((c, i) => (i ? "L" : "M") + roundTo(c[0], 1) + " " + roundTo(c[1], 1)).join(" "),
    base = H - m.b,
    groups = groupMarks(
      pickedEvents(ev).filter((e) => e.date >= pts[0].date && e.date <= pts[pts.length - 1].date),
      Xd,
      12,
    );
  let g = "";
  for (const t of range ? Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) : niceTicks(lo, hi, Math.max(3, Math.floor((H - m.t - m.b) / 60))))
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--rule-soft)"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="var(--ink-3)">${fmt(t, 1)}</text>`;
  const nx = Math.max(2, Math.min(7, Math.floor((W - m.l - m.r) / 110)));
  for (let k = 0; k < nx; k++) {
    const f = nx > 1 ? k / (nx - 1) : 0,
      d = new Date(t0 + f * tspan),
      x = m.l + f * (W - m.l - m.r);
    g += `<line x1="${x}" x2="${x}" y1="${base}" y2="${base + 5}" stroke="var(--ink-3)"/><text x="${x}" y="${base + 20}" text-anchor="${0 === k ? "start" : k === nx - 1 ? "end" : "middle"}" font-size="11" font-family="ui-monospace,monospace" fill="var(--ink-3)">${esc(d.toLocaleDateString(void 0, { month: "short", day: "numeric", year: "2-digit" }))}</text>`;
  }
  const dots = pts.length <= 90 ? xy.map((c) => `<circle cx="${roundTo(c[0], 1)}" cy="${roundTo(c[1], 1)}" r="3" fill="var(--signal)"/>`).join("") : "";
  host.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="trend with hover values">${g}<path d="${line} L ${xy[xy.length - 1][0]} ${base} L ${xy[0][0]} ${base} Z" fill="var(--signal-soft)" opacity=".8"/>${marksSvg(groups, base)}<path d="${line}" fill="none" stroke="var(--signal)" stroke-width="2.2" stroke-linejoin="round"/>${dots}<line class="xh" y1="${m.t}" y2="${base}" stroke="var(--ink-3)" stroke-dasharray="3 3" visibility="hidden"/><circle class="hd" r="6" fill="var(--surface)" stroke="var(--signal)" stroke-width="2.5" visibility="hidden"/></svg><div class="chart-tip" hidden></div>`;
  chartHover(
    host,
    (px) => {
      let i = 0;
      while (i < xy.length - 2 && xy[i + 1][0] <= px) i++;
      const dx = xy[i + 1][0] - xy[i][0],
        f = dx > 0 ? (px - xy[i][0]) / dx : 0,
        cy = xy[i][1] + f * (xy[i + 1][1] - xy[i][1]),
        snap = Math.abs(px - xy[i][0]) < 7 ? i : Math.abs(px - xy[i + 1][0]) < 7 ? i + 1 : -1;
      return {
        x: snap >= 0 ? xy[snap][0] : px,
        y: snap >= 0 ? xy[snap][1] : cy,
        html: snap >= 0 ? chartTipHtml(pts[snap], pts[snap - 1], unit) : betweenTipHtml(pts[i], pts[i + 1], f, unit),
      };
    },
    xy[0][0],
    xy[xy.length - 1][0],
    m.t,
    base,
  );
  return groups;
}
// avg = daily scores: compare averages each side of a change instead of first and last readings
function openSeriesFull(title, unit, pts, range, avg) {
  if (pts.length < 2) return;
  const vals = pts.map((p) => p.v),
    last = vals[vals.length - 1],
    chg = last - vals[0],
    ev = doseEvents(),
    F = openFull(title, `${fmt(last, 1)} ${unit}${chg && !avg ? ` (${chg > 0 ? "+" : ""}${fmt(chg, 1)})` : ""}`);
  ev.length && F.top.appendChild(markPicker(ev, () => F.redraw()));
  F.show(() => {
    const groups = drawMetricFull(F.host, pts, unit, ev, range);
    const since = sinceText(pts, ev, unit, avg);
    F.foot.innerHTML = `${since ? `<p class="mfull-since">${esc(since)}</p>` : ""}<div class="mfull-marks">${marksList(groups)}</div><p class="tiny muted">${pts.length} ${avg ? "days scored" : "readings"}, ${fullDate(pts[0].date)} to ${fullDate(pts[pts.length - 1].date)} · low ${fmt(Math.min(...vals), 1)} · high ${fmt(Math.max(...vals), 1)} ${unit} · hover or touch anywhere along the line, including between ${avg ? "days" : "readings"}</p>`;
    // the list below takes its room from the chart, so the chart is drawn again at the size that is left
    drawMetricFull(F.host, pts, unit, ev, range);
  });
}
function openMetricFull(key, title, unit) {
  openSeriesFull(title, unit, metricSeries(key));
}
function readingForm(e) {
  const t = e
    ? Object.assign(
        {},
        appData.metrics.find((t) => t.id === e),
      )
    : Object.assign({ id: newId(), date: todayIso(), notes: "" }, ...METRICS.map(([e]) => ({ [e]: "" })));
  openForm(
    e ? "Edit reading" : "Add a reading",
    `\n    <div class="field"><label for="m-date">Date</label><input id="m-date" type="date" value="${esc(t.date)}"></div>\n    <div class="fgrid3">${METRICS.map(([e, n, a]) => `<div class="field"><label for="m-${e}">${n} <span class="muted">(${a})</span></label>\n      <input id="m-${e}" type="number" step="any" value="${esc(t[e])}"></div>`).join("")}</div>\n    <div class="field"><label for="m-n">Notes</label><textarea id="m-n">${esc(t.notes)}</textarea></div>`,
    (e ? '<button class="btn danger" id="m-del">Delete</button>' : "") +
      '\n     <button class="btn ghost" data-close>Cancel</button><button class="btn" id="m-save">Save reading</button>',
  );
  const n = qs("#modal");
  n.querySelector("#m-save").addEventListener("click", () => {
    ((t.date = n.querySelector("#m-date").value || todayIso()),
      METRICS.forEach(([e]) => (t[e] = n.querySelector("#m-" + e).value)),
      (t.notes = n.querySelector("#m-n").value));
    const e = appData.metrics.findIndex((e) => e.id === t.id);
    (e >= 0 ? (appData.metrics[e] = t) : appData.metrics.push(t), saveData(), closeForm(), redrawPage(), toast("Reading saved."));
  });
  const a = n.querySelector("#m-del");
  a &&
    a.addEventListener("click", () => {
      ((appData.metrics = appData.metrics.filter((e) => e.id !== t.id)), saveData(), closeForm(), redrawPage());
    });
}