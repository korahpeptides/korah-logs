
function absorbRate(ke, tp) {
  if (!(tp > 0)) return 1 / 0;
  const k = ke + "|" + tp;
  if (absorbRateCache.has(k)) return absorbRateCache.get(k);
  const f = (ka) => (Math.abs(ka - ke) < 1e-12 ? 1 / ke : Math.log(ka / ke) / (ka - ke));
  let lo = 1e-7,
    hi = 1e4;
  for (let i = 0; i < 80; i++) {
    const m = Math.sqrt(lo * hi);
    f(m) > tp ? (lo = m) : (hi = m);
  }
  const r = Math.sqrt(lo * hi);
  return (absorbRateCache.set(k, r), r);
}
// fraction of one dose in the body h hours after it was taken
function fractionInBody(ke, ka, h) {
  if (h < 0) return 0;
  if (!isFinite(ka)) return Math.exp(-ke * h);
  if (Math.abs(ka - ke) < 1e-9 * ke) return ke * h * Math.exp(-ke * h);
  return (ka / (ka - ke)) * (Math.exp(-ke * h) - Math.exp(-ka * h));
}
// taken doses of one compound as [time ms, dose, ka, ignore-after hours], oldest first; rebuilt after each save
let doseCache = null;
function doseList(cid) {
  (doseCache && doseCache.v === saveCount && doseCache.d === appData && doseCache.logs === appData.logs) || (doseCache = { v: saveCount, d: appData, logs: appData.logs, m: new Map() });
  let r = doseCache.m.get(cid);
  if (r) return r;
  r = [];
  const c = compoundById(cid),
    hl = c ? halfLifeOf(c) : 0;
  if (hl) {
    const ke = Math.LN2 / hl;
    for (const g of appData.logs) {
      if (g.compoundId !== cid || "taken" !== g.status) continue;
      const ka = absorbRate(ke, timeToPeak(c, g.route).h);
      r.push([new Date(g.at || g.date + "T12:00").getTime(), toNum(g.doseMg), ka, 30 * Math.max(hl, isFinite(ka) ? Math.LN2 / ka : 0)]);
    }
    r.sort((a, b) => a[0] - b[0]);
  }
  return (doseCache.m.set(cid, r), r);
}
function levelAt(e, t) {
  const n = compoundById(e),
    a = n ? halfLifeOf(n) : 0;
  if (!a) return null;
  const ke = Math.LN2 / a;
  let s = 0;
  for (const [o, dose, ka, far] of doseList(e)) {
    if (o > t) break;
    const h = (t - o) / 36e5;
    h < far && (s += dose * fractionInBody(ke, ka, h));
  }
  return s;
}
function lastShot(e) {
  return (
    appData.logs
      .filter((t) => t.compoundId === e && "taken" === t.status)
      .sort((e, t) => ((e.at || e.date) < (t.at || t.date) ? 1 : -1))[0] || null
  );
}
const qs = (e) => document.querySelector(e);
function htmlEl(e) {
  const t = document.createElement("template");
  return ((t.innerHTML = e.trim()), t.content.firstElementChild);
}
function esc(e) {
  return String(null == e ? "" : e).replace(
    /[&<>"']/g,
    (e) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[e],
  );
}
function compoundNameOptions() {
  const e = new Set(),
    t = [];
  for (const n of sortCompounds()) {
    const a = String(n.name || "").trim();
    a && !e.has(a.toLowerCase()) && (e.add(a.toLowerCase()), t.push(a));
  }
  for (const n of COMPOUND_LIST) e.has(n[0].toLowerCase()) || (e.add(n[0].toLowerCase()), t.push(n[0]));
  return t;
}
function comboBox(e, t) {
  if (!e || e.dataset.combo) return;
  const n = document.activeElement === e;
  ((e.dataset.combo = "1"), e.setAttribute("autocomplete", "off"), e.removeAttribute("list"));
  const a = document.createElement("div");
  ((a.className = "combo"), e.parentNode.insertBefore(a, e), a.appendChild(e));
  const s = htmlEl('<button type="button" class="combo-btn" tabindex="-1" aria-label="Show the list">▾</button>'),
    o = htmlEl('<div class="combo-list" hidden></div>');
  (a.appendChild(s), a.appendChild(o));
  let i = [],
    l = -1,
    d = !1;
  const r = () => {
      ((o.hidden = !0), (l = -1));
    },
    c = () => {
      ([...o.children].forEach((e, t) => e.classList.toggle("on", t === l)),
        l >= 0 && o.children[l] && o.children[l].scrollIntoView({ block: "nearest" }));
    },
    u = (t) => {
      ((d = !0),
        (e.value = t),
        e.dispatchEvent(new Event("input", { bubbles: !0 })),
        e.dispatchEvent(new Event("change", { bubbles: !0 })),
        (d = !1),
        r(),
        e.focus());
    },
    p = (n) => {
      const a = n ? "" : e.value.trim().toLowerCase();
      if (((i = t().filter((e) => !a || e.toLowerCase().includes(a))), (o.innerHTML = ""), i.length))
        for (const e of i) {
          const t = htmlEl(`<button type="button" class="combo-opt">${esc(e)}</button>`);
          (t.addEventListener("mousedown", (t) => {
            (t.preventDefault(), u(e));
          }),
            o.appendChild(t));
        }
      else o.appendChild(htmlEl('<div class="combo-empty">Nothing matches — type your own name.</div>'));
      ((l = -1), (o.hidden = !1));
    };
  (s.addEventListener("mousedown", (e) => e.preventDefault()),
    s.addEventListener("click", () => {
      o.hidden ? p(!0) : r();
    }),
    e.addEventListener("click", () => {
      !d && o.hidden && p(!0);
    }),
    e.addEventListener("input", () => {
      d || p(!1);
    }),
    e.addEventListener("blur", () => setTimeout(r, 150)),
    e.addEventListener("keydown", (e) => {
      "ArrowDown" === e.key
        ? (o.hidden ? p(!0) : ((l = Math.min(l + 1, i.length - 1)), c()), e.preventDefault())
        : "ArrowUp" !== e.key || o.hidden
          ? "Enter" === e.key && !o.hidden && l >= 0
            ? (u(i[l]), e.preventDefault())
            : "Escape" !== e.key || o.hidden || (r(), e.stopPropagation())
          : ((l = Math.max(l - 1, 0)), c(), e.preventDefault());
    }),
    n && e.focus());
}
let comboTimer;
function toast(e) {
  const t = qs("#toast");
  ((t.textContent = e),
    (t.hidden = !1),
    clearTimeout(comboTimer),
    (comboTimer = setTimeout(
      () => {
        t.hidden = !0;
      },
      Math.max(3200, 60 * String(e).length),
    )));
}
function openForm(e, t, n) {
  ((qs("#modal").innerHTML =
    `<h3>${esc(e)}<button class="x" data-close aria-label="Close">×</button></h3>\n    <div class="body">${t}</div><div class="foot">${n}</div>`),
    (qs("#scrim").hidden = !1));
  const a = qs("#modal").querySelector("input,select,textarea");
  a && a.focus();
}
function closeForm() {
  ((qs("#scrim").hidden = !0), (qs("#modal").innerHTML = ""), ui.dirty && ((ui.dirty = !1), redrawPage()));
}
function syringeSvg(e, t, n) {
  const a = t || 100,
    s = (n = n || {}).compact ? 64 : 92,
    o = n.compact ? 16 : 26,
    i = n.compact ? 26 : 30,
    l = Math.min(1, Math.max(0, e / a)),
    d = 26 + 404 * l,
    r = a <= 50 ? 1 : 2,
    c = a <= 30 || a <= 50 ? 5 : 10;
  let u = "";
  for (let e = 0; e <= a; e += r) {
    const t = 26 + (e / a) * 404,
      s = e % c === 0;
    ((u += `<line x1="${t}" y1="${o}" x2="${t}" y2="${o + (s ? 10 : 5)}" stroke="var(--ink-3)" stroke-width="${s ? 1.1 : 0.7}"/>`),
      s &&
        !n.compact &&
        (u += `<text x="${t}" y="${o + 22}" font-size="9" font-family="ui-monospace,monospace" fill="var(--ink-3)" text-anchor="middle">${e}</text>`));
  }
  return `<svg viewBox="0 0 520 ${s}" width="100%" height="${s}" role="img"\n    aria-label="Syringe filled to ${fmt(e, 1)} of ${a} units">\n    <rect x="26" y="${o}" width="404" height="${i}" rx="3" fill="var(--field)" stroke="var(--rule)"/>\n    <rect x="26" y="${o}" width="${Math.max(0, d - 26)}" height="${i}" rx="3" fill="var(--signal-soft)"/>\n    <line x1="${d}" y1="${o - 7}" x2="${d}" y2="${o + i + 2}" stroke="var(--signal)" stroke-width="2"/>\n    ${u}\n    <rect x="430" y="${o + 7}" width="14" height="${i - 14}" fill="var(--ink-3)"/>\n    <line x1="444" y1="${o + i / 2}" x2="504" y2="${o + i / 2}" stroke="var(--ink-3)" stroke-width="2"/>\n    <rect x="12" y="${o - 4}" width="10" height="${i + 8}" rx="2" fill="var(--ink-3)"/>\n    <text x="${d}" y="${o - 11}" font-size="11" font-family="ui-monospace,monospace" fill="var(--signal)"\n      text-anchor="${l > 0.85 ? "end" : "middle"}">${fmt(e, 1)}u</text></svg>`;
}
function vialSvg(e, t, n) {
  n = n || 34;
  const a = Math.max(0, Math.min(1, e)) * (n - 12);
  return `<svg width="15" height="${n}" viewBox="0 0 15 ${n}" aria-hidden="true">\n    <rect x="2.5" y="5" width="10" height="${n - 7}" rx="2" fill="var(--field)" stroke="var(--rule)"/>\n    <rect x="2.5" y="${n - 2 - a}" width="10" height="${a}" rx="2" fill="${t}" opacity=".8"/>\n    <rect x="1" y="1.5" width="13" height="4" rx="1.5" fill="var(--ink-3)"/></svg>`;
}
// marks (b114): places from 0 to 1 along the chart where a compound was started, stopped or changed
// range (b114): a fixed [lowest, highest]. t = null leaves out the "peak" text.
function sparkSvg(e, t, n, marks, range) {
  n = n || 110;
  const a = range ? range[1] : Math.max(...e, 1e-9),
    s = range ? range[0] : Math.min(...e, 0),
    o = a - s || 1,
    i = e
      .map((t, a) => [8 + (a / (e.length - 1 || 1)) * 504, n - 8 - ((t - s) / o) * (n - 16)])
      .map((e, t) => (t ? "L" : "M") + roundTo(e[0], 1) + " " + roundTo(e[1], 1))
      .join(" ");
  return `<svg viewBox="0 0 520 ${n}" width="100%" height="${n}" preserveAspectRatio="none" role="img" aria-label="trend">\n    <path d="${i} L 512 ${n - 8} L 8 ${n - 8} Z" fill="var(--signal-soft)"/>\n    ${(marks || []).map((x) => `<line class="cmark" x1="${roundTo(8 + 504 * x, 1)}" x2="${roundTo(8 + 504 * x, 1)}" y1="16" y2="${n - 8}" stroke="var(--signal)" stroke-width="1" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" opacity=".7"/>`).join("")}\n    <path d="${i}" fill="none" stroke="var(--signal)" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>\n    ${null === t ? "" : `<text x="8" y="12" font-size="10" font-family="ui-monospace,monospace" fill="var(--ink-3)">peak ${fmt(a, 2)} ${t}</text>`}</svg>`;
}
document.addEventListener("keydown", (e) => {
  "Escape" !== e.key || qs("#scrim").hidden || closeForm();
});