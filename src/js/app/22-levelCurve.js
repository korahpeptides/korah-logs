/* ---------- level curve (b114): what is in your system, before and ahead ---------- */
// The same estimate as levelAt(), drawn over time. Ahead of now it assumes the protocol is followed:
// every shot due, at its dose for that day (phases, rest weeks and end dates count).
// A shot with no time set counts as taken at the time shot reminders use.
function shotClock(p, slot) {
  return slotTime(p, slot) || ("pm" === slot ? "20:00" : "am" === slot ? "08:00" : appData.settings.shotTime || "09:00");
}
// shots still to come, in the same form as doseList(), plus whether one is overdue:
// [time ms, dose, ka, ignore-after hours, overdue]
function plannedDoses(cid, until) {
  const c = compoundById(cid),
    hl = halfLifeOf(c),
    now = Date.now(),
    today = todayIso(),
    out = [];
  if (!hl) return out;
  const ke = Math.LN2 / hl,
    days = Math.min(200, Math.ceil((until - now) / 864e5) + 1);
  for (const p of appData.protocols) {
    if (p.compoundId !== cid || !p.active) continue;
    const ka = absorbRate(ke, timeToPeak(c, routeOf(p, cid)).h),
      far = 30 * Math.max(hl, isFinite(ka) ? Math.LN2 / ka : 0);
    for (let i = 0; i <= days; i++) {
      const date = addDays(today, i);
      if (!isDue(p, date)) continue;
      const o = doseOn(p, date),
        mg = toMg(o.dose, o.unit);
      if (!(mg > 0)) continue;
      for (const s of doseSlots(p, date)) {
        if (logFor(p.id, date, s)) continue;
        // due earlier today and not logged: counted as taken in a few minutes
        const set = new Date(date + "T" + shotClock(p, s)).getTime(),
          t = Math.max(set, now + 3e5);
        t <= until && out.push([t, mg, ka, far, set < now]);
      }
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}
function levelFrom(doses, ke, t) {
  let s = 0;
  for (const [o, mg, ka, far] of doses) {
    if (o > t) break;
    const h = (t - o) / 36e5;
    h < far && (s += mg * fractionInBody(ke, ka, h));
  }
  return s;
}
const hoursToPeak = (ke, ka) => (!isFinite(ka) ? 0 : Math.abs(ka - ke) < 1e-9 * ke ? 1 / ke : Math.log(ka / ke) / (ka - ke));
// {pts: [{t, v}], shots: [{t, mg, ahead}]} between two times. Points are added around every shot, so short peaks show.
function levelCurve(cid, from, to) {
  const hl = halfLifeOf(compoundById(cid)),
    ke = Math.LN2 / hl,
    now = Date.now(),
    plan = plannedDoses(cid, to),
    all = [...doseList(cid).filter((d) => d[0] + 36e5 * d[3] > from), ...plan].sort((a, b) => a[0] - b[0]),
    ts = new Set([now]);
  for (let i = 0; i <= 120; i++) ts.add(Math.round(from + ((to - from) * i) / 120));
  for (const [o, , ka] of all) {
    const tp = 36e5 * hoursToPeak(ke, ka);
    if (o > to || o + 4 * (tp + 36e5 * hl) < from) continue;
    for (const x of [-1, 0, 0.3 * tp, 0.6 * tp, tp, 1.6 * tp, tp + 18e5 * hl, tp + 36e5 * hl, tp + 72e5 * hl, tp + 108e5 * hl]) ts.add(Math.round(o + x));
  }
  return {
    pts: [...ts]
      .filter((t) => t >= from && t <= to)
      .sort((a, b) => a - b)
      .map((t) => ({ t, v: levelFrom(all, ke, t) })),
    shots: all.filter((d) => d[0] >= from && d[0] <= to).map((d) => ({ t: d[0], mg: d[1], ahead: d[0] > now })),
  };
}
// The next low (just before the next shot), the high after it, and when the level settles.
function levelFacts(cid) {
  const hl = halfLifeOf(compoundById(cid)),
    ke = Math.LN2 / hl,
    now = Date.now(),
    plan = plannedDoses(cid, now + 60 * 864e5),
    all = [...doseList(cid), ...plan].sort((a, b) => a[0] - b[0]),
    f = { now: levelFrom(all, ke, now), low: null, high: null, settle: "" };
  if (!plan.length) return f;
  const next = plan[0],
    after = plan.find((d) => d[0] > next[0] + 36e5),
    tp = 36e5 * hoursToPeak(ke, next[2]),
    end = after ? after[0] - 1 : next[0] + Math.max(3 * tp, 36e5 * hl);
  f.low = { t: next[0], v: levelFrom(all, ke, next[0] - 1), overdue: next[4] };
  f.high = { t: next[0], v: 0 };
  for (const t of [next[0], next[0] + tp, ...Array.from({ length: 121 }, (_, i) => next[0] + ((end - next[0]) * i) / 120)]) {
    const v = t <= end ? levelFrom(all, ke, t) : 0;
    v > f.high.v && (f.high = { t, v });
  }
  // the usual wait between shots: the first gap can be short when today's shot is late
  const times = plan.map((d) => d[0]).filter((t, i, l) => !i || t > l[i - 1] + 36e5),
    gaps = times.slice(1).map((t, i) => t - times[i]).slice(times.length > 2 ? 1 : 0);
  if (gaps.length && Math.min(...gaps) / 36e5 > 5 * hl) f.settle = "Each dose clears before the next one, so it does not build up.";
  else {
    const last = doseEvents().filter((e) => e.cid === cid).pop();
    if (last && "stop" !== last.kind) {
      const d = isoDate(new Date(parseDate(last.date).getTime() + 5 * hl * 36e5)),
        why = "start" === last.kind ? "starting" : "your last dose change";
      f.settle = d < todayIso() ? `Level since about ${shortDateYear(d)}: five half-lives after ${why}.` : `Still building. It levels off around ${shortDateYear(d)}, five half-lives after ${why}.`;
    }
  }
  const ch = appData.protocols
    .filter((p) => p.compoundId === cid && p.active && p.escalate)
    .map((p) => nextDoseChange(p, todayIso()))
    .filter(Boolean)
    .sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  ch && (f.settle += `${f.settle ? " " : ""}Your dose goes to ${fmt(toNum(ch.dose.dose), 3)} ${"iu" === ch.dose.unit ? "IU" : ch.dose.unit} on ${shortDate(ch.date)}.`);
  return f;
}
// days shown each side of now: two weeks, or three days for something that clears within a day
const levelDays = (cid) => (halfLifeOf(compoundById(cid)) < 24 ? 3 : 14);
function pathOf(pts, X, Y) {
  return pts.map((p, i) => (i ? "L" : "M") + roundTo(X(p.t), 1) + " " + roundTo(Y(p.v), 1)).join(" ");
}
function levelMini(cid) {
  const n = levelDays(cid),
    now = Date.now(),
    from = now - 864e5 * n,
    to = now + 864e5 * n,
    { pts } = levelCurve(cid, from, to),
    hi = Math.max(...pts.map((p) => p.v), 1e-9),
    X = (t) => ((t - from) / (to - from)) * 320,
    Y = (v) => 50 - (v / hi) * 44,
    past = pts.filter((p) => p.t <= now),
    next = pts.filter((p) => p.t >= now);
  return `<svg class="lvmini" viewBox="0 0 320 54" width="100%" height="54" preserveAspectRatio="none" aria-hidden="true"><path d="${pathOf(past, X, Y)} L 160 50 L 0 50 Z" fill="var(--signal-soft)"/><line x1="0" x2="320" y1="50" y2="50" stroke="var(--rule-soft)" vector-effect="non-scaling-stroke"/><path d="${pathOf(past, X, Y)}" fill="none" stroke="var(--signal)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="${pathOf(next, X, Y)}" fill="none" stroke="var(--signal)" stroke-width="1.6" stroke-dasharray="4 4" vector-effect="non-scaling-stroke" opacity=".75"/><line x1="160" x2="160" y1="2" y2="50" stroke="var(--due)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
}
function levelPanel(ids) {
  const e = htmlEl('<div class="panel"><h2>Estimated in your system</h2><div id="lv"></div></div>'),
    box = e.querySelector("#lv");
  for (const id of ids) {
    const c = compoundById(id),
      last = lastShot(id),
      ago = last ? daysBetween(last.date, todayIso()) : 0,
      row = htmlEl(
        `<button class="lvrow" data-level="${id}"><span class="spread"><b>${esc(c.name)}</b><b class="mono">${esc(fmtAmount(levelAt(id, Date.now()), c))}</b></span><span class="tiny muted">${last ? `Last shot ${0 === ago ? "today" : 1 === ago ? "yesterday" : ago + " days ago"} · ${esc(fmtAmount(toNum(last.doseMg), c))}` : "Nothing logged yet"}</span>${levelMini(id)}</button>`,
      );
    row.addEventListener("click", () => openLevelFull(id));
    box.appendChild(row);
  }
  e.appendChild(
    htmlEl(
      '<p class="tiny muted lvnote">The gold line is now. Solid is the last two weeks, dashed is the next two if you follow your protocol (three days each way for anything that clears within a day). Tap one for its high and low points. Each shot is absorbed over its time to peak, then cleared by its half-life. An estimate, not a clinical figure.</p>',
    ),
  );
  return e;
}
const whenText = (t) => {
  const d = new Date(t);
  return `${relativeDay(isoDate(d))}, ${clockTime(d)}`;
};
function openLevelFull(cid) {
  const c = compoundById(cid),
    f = levelFacts(cid),
    F = openFull(c.name, `${fmtAmount(f.now, c)} now`),
    days = [3, 14, 28, 84],
    seg = htmlEl(`<div class="seg" role="group" aria-label="Days shown each side of now">${days.map((d) => `<button data-n="${d}">${{ 3: "3 days", 14: "2 weeks", 28: "4 weeks", 84: "12 weeks" }[d]}</button>`).join("")}</div>`);
  let n = levelDays(cid);
  F.top.appendChild(seg);
  F.foot.innerHTML =
    (f.low
      ? `<div class="kv"><span>Lowest before your next shot</span><b>${esc(fmtAmount(f.low.v, c))}<small>${f.low.overdue ? "Now: your next shot is due" : esc(whenText(f.low.t))}</small></b></div><div class="kv"><span>Highest after it</span><b>${esc(fmtAmount(f.high.v, c))}<small>${esc(whenText(f.high.t))}</small></b></div>`
      : '<div class="kv"><span>No shots coming up</span><b>It only falls from here</b></div>') +
    (f.settle ? `<p class="tiny">${esc(f.settle)}</p>` : "") +
    (f.low ? '<p class="tiny muted">A blood test at the low point is usually drawn just before the shot.</p>' : "") +
    '<p class="tiny muted">Dashed is what is coming if you follow your protocol. Ticks along the bottom are your shots. An estimate of the amount in your body, not a blood level.</p>';
  F.show(() => {
    seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.n === n));
    drawLevelFull(F.host, cid, n);
  });
  seg.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    b && ((n = +b.dataset.n), F.redraw());
  });
}
function drawLevelFull(host, cid, n) {
  const box = host.getBoundingClientRect(),
    W = Math.max(280, Math.floor(box.width)),
    H = Math.max(180, Math.floor(box.height)),
    m = { l: 58, r: 14, t: 20, b: 34 },
    c = compoundById(cid),
    now = Date.now(),
    from = now - 864e5 * n,
    to = now + 864e5 * n,
    { pts, shots } = levelCurve(cid, from, to),
    ticks = niceTicks(0, Math.max(...pts.map((p) => p.v), 1e-9) * 1.05, 4),
    hi = Math.max(...pts.map((p) => p.v), ticks[ticks.length - 1] || 0, 1e-9) * 1.04,
    base = H - m.b,
    X = (t) => m.l + ((t - from) / (to - from)) * (W - m.l - m.r),
    Y = (v) => m.t + (1 - v / hi) * (base - m.t),
    past = pts.filter((p) => p.t <= now),
    next = pts.filter((p) => p.t >= now),
    font = 'font-size="11" font-family="ui-monospace,monospace" fill="var(--ink-3)"';
  let g = "";
  for (const t of ticks)
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--rule-soft)"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end" ${font}>${esc(fmtAmount(t, c))}</text>`;
  const nx = Math.max(1, Math.min(3, Math.floor((W - m.l - m.r) / 180)));
  for (let k = -nx; k <= nx; k++) {
    if (!k) continue;
    const t = now + (k / nx) * n * 864e5;
    g += `<text x="${X(t)}" y="${base + 22}" text-anchor="${k === -nx ? "start" : k === nx ? "end" : "middle"}" ${font}>${esc(shortDate(isoDate(new Date(t))))}</text>`;
  }
  g += `<text x="${X(now)}" y="${base + 22}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--due)">now</text>`;
  const ticksAt = shots.map((s) => `<line x1="${roundTo(X(s.t), 1)}" x2="${roundTo(X(s.t), 1)}" y1="${base}" y2="${base + 6}" stroke="var(--signal)" stroke-width="1.5"${s.ahead ? ' opacity=".5"' : ""}/>`).join("");
  host.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.name)}: estimated amount in your body, ${n} days back and ${n} days ahead">${g}<path d="${pathOf(past, X, Y)} L ${X(now)} ${base} L ${X(from)} ${base} Z" fill="var(--signal-soft)" opacity=".8"/><line x1="${m.l}" x2="${W - m.r}" y1="${base}" y2="${base}" stroke="var(--ink-3)"/>${ticksAt}<path d="${pathOf(past, X, Y)}" fill="none" stroke="var(--signal)" stroke-width="2.2" stroke-linejoin="round"/><path d="${pathOf(next, X, Y)}" fill="none" stroke="var(--signal)" stroke-width="1.8" stroke-dasharray="5 4" stroke-linejoin="round" opacity=".85"/><line x1="${X(now)}" x2="${X(now)}" y1="${m.t - 8}" y2="${base}" stroke="var(--due)" stroke-width="1.5"/><line class="xh" y1="${m.t}" y2="${base}" stroke="var(--ink-3)" stroke-dasharray="3 3" visibility="hidden"/><circle class="hd" r="6" fill="var(--surface)" stroke="var(--signal)" stroke-width="2.5" visibility="hidden"/></svg><div class="chart-tip" hidden></div>`;
  chartHover(host, (px) => {
    const t = from + ((px - m.l) / (W - m.l - m.r)) * (to - from);
    let i = 0;
    while (i < pts.length - 2 && pts[i + 1].t <= t) i++;
    const a = pts[i],
      b = pts[i + 1],
      v = b ? a.v + ((t - a.t) / (b.t - a.t || 1)) * (b.v - a.v) : a.v,
      d = new Date(t);
    return { x: px, y: Y(v), html: `<b>${esc(fmtAmount(v, c))}</b><span>${esc(shortDate(isoDate(d)))}, ${esc(clockTime(d))}</span>${t > now ? "<span>if you follow your protocol</span>" : ""}` };
  }, m.l, W - m.r, m.t, base);
}
