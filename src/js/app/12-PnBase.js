
// b113: the line between the bars follows the route, unless the wording was changed in "Save wording as default"
const LABEL_SUBQ = "For subcutaneous use",
  LABEL_ROUTES = { IM: "For intramuscular use", Oral: "For oral use", Nasal: "For nasal use", Topical: "For topical use" };
function PnBase(e) {
  const t = compoundById(e.compoundId) || { name: "" },
    n = appData.settings.labelDefaults || {},
    a = toNum(e.bacMl) ? toNum(e.vialMg) / toNum(e.bacMl) : 0,
    s = appData.protocols.find((t) => t.compoundId === e.compoundId && t.active),
    use = LABEL_ROUTES[(s && s.route) || t.route] || LABEL_SUBQ;
  let o = "";
  if (s && a) {
    const e = doseOn(s, todayIso()),
      t = (toMg(e.dose, e.unit) / a) * UNITS_PER_ML;
    o = `${fmt(t, 1)}u = ${fmt(toNum(e.dose), 3)}${"iu" === e.unit ? "IU" : e.unit}`;
  }
  return Object.assign(
    {
      ribbon: n.ribbon || "",
      name: t.name,
      under: a ? n.under || "Injection" : "Lyophilised powder",
      strength: a
        ? `${fmt(toNum(e.vialMg), 2)}${isIU(t) ? "IU" : "MG"}/${fmt(toNum(e.bacMl), 2)}ML`
        : `${fmt(toNum(e.vialMg), 2)}${isIU(t) ? "IU" : "MG"}`,
      note: a ? "Multi dose vial" : "Reconstitute before use",
      between: n.between && n.between !== LABEL_SUBQ ? n.between : use,
      bottom: o,
      small: n.small || "",
      made: e.vendor ? `MFG: ${e.vendor}` : n.made || "",
      useby: e.expiry ? shortDateYear(e.expiry) : "",
      lot: e.lot ? `LOT: ${e.lot}` : "",
      coa: e.coa || "",
    },
    e.label || {},
    (e.label || {}).between === LABEL_SUBQ ? { between: use } : {},
  );
}
// ---- Label layout (personal build): per-line size, bold, show/hide and order, QR size and position ----
// Stored in d.settings.labelLayout, so it syncs with settings. Applies to every vial's label.
// The defaults reproduce the original fixed design exactly.
const LB_MAIN = {
    name: { t: "Compound", px: 40, b: !0, gap: 3 },
    under: { t: "Under the name", px: 25, b: !1, gap: 6 },
    strength: { t: "Strength (bar)", px: 34, b: !0, bar: !0, gap: 3 },
    note: { t: "Note under the strength", px: 17, b: !1, gap: 4 },
    between: { t: "Between the bars", px: 24, b: !1, gap: 6 },
    bottom: { t: "Bottom bar", px: 34, b: !0, bar: !0, gap: 0 },
  },
  LB_SIDE = {
    ribbon: { t: "Left ribbon", px: 26 },
    small: { t: "Small print", px: 13 },
    made: { t: "Made by", px: 13 },
    useby: { t: "Use by", px: 13 },
    lot: { t: "Lot", px: 13 },
  };
function LLget() {
  const L = (!COMMUNITY && appData.settings.labelLayout) || {},
    keys = Object.keys(LB_MAIN),
    order = (Array.isArray(L.order) ? L.order : []).filter((k, i, a) => keys.includes(k) && a.indexOf(k) === i);
  keys.forEach((k) => order.includes(k) || order.push(k));
  const m = {},
    sd = {};
  keys.forEach((k) => {
    const v = (L.m && L.m[k]) || {};
    m[k] = { sc: +v.sc || 100, b: "boolean" == typeof v.b ? v.b : LB_MAIN[k].b, h: !!v.h, two: !!v.two };
  });
  Object.keys(LB_SIDE).forEach((k) => {
    const v = (L.sd && L.sd[k]) || {};
    sd[k] = { sc: +v.sc || 100, h: !!v.h };
  });
  const q = L.qr || {};
  return {
    order,
    m,
    sd,
    qr: { size: ["s", "m", "l"].includes(q.size) ? q.size : "m", pos: ["top", "middle", "bottom"].includes(q.pos) ? q.pos : "bottom", h: !!q.h },
  };
}
function drawLabel(e, t, n, a) {
  const L = LLget();
  ((e.width = 472), (e.height = 236));
  const s = e.getContext("2d");
  ((s.fillStyle = n), s.fillRect(0, 0, 472, 236), (s.fillStyle = a));
  const F = '"IBM Plex Sans",Arial,sans-serif',
    o = (e, t, n, a) => {
      let i = Math.max(6, Math.round(n));
      do {
        if (((s.font = `${a || "700"} ${i}px ${F}`), s.measureText(e).width <= t)) break;
        i -= 1;
      } while (i > 6);
      return i;
    };
  let i = 8;
  if (t.ribbon && !L.sd.ribbon.h) {
    const e = 40;
    (s.fillRect(8, 8, e, 220), s.save(), s.translate(8 + e / 2, 222), s.rotate(-Math.PI / 2));
    const l = o(t.ribbon, 206, (26 * L.sd.ribbon.sc) / 100, "700");
    ((s.fillStyle = n),
      (s.textAlign = "left"),
      (s.textBaseline = "middle"),
      (s.font = `700 ${l}px ${F}`),
      s.fillText(t.ribbon, 0, 0),
      s.restore(),
      (s.fillStyle = a),
      (i = 8 + e + 10));
  }
  // Sideways lines down the right edge.
  const side = ["small", "made", "useby", "lot"]
    .filter((k) => t[k] && !L.sd[k].h && !(COMMUNITY && "lot" === k))
    .map((k) => {
      const px = Math.max(6, Math.round((13 * L.sd[k].sc) / 100));
      return { k, px, sp: px + 4 };
    });
  let l = 464;
  if (side.length) {
    let edge = 466.5;
    side.forEach((x) => {
      const cx = edge - x.sp / 2;
      ((edge -= x.sp), s.save(), s.translate(cx, 228), s.rotate(-Math.PI / 2));
      const n = o(t[x.k], 220, x.px, "600");
      ((s.font = `600 ${n}px ${F}`), (s.textAlign = "left"), (s.textBaseline = "middle"), s.fillText(t[x.k], 0, 0), s.restore());
    });
    l = edge - 6.5;
  }
  let r = l - 8;
  if (!COMMUNITY && t.coa && !L.qr.h && "undefined" != typeof qrcode)
    try {
      const e = qrcode(0, "Q");
      (e.addData(t.coa), e.make());
      const o = e.getModuleCount(),
        q = 4,
        w = o + 2 * q,
        auto = 3 * w <= 150 ? 3 : 2;
      let k = "s" === L.qr.size ? 2 : "l" === L.qr.size ? auto + 1 : auto;
      for (; k > 1 && w * k > 220; ) k--;
      const z = w * k,
        d = r - z,
        c = "top" === L.qr.pos ? 8 : "middle" === L.qr.pos ? Math.round((236 - z) / 2) : 228 - z;
      ((s.fillStyle = n), s.fillRect(d, c, z, z), (s.fillStyle = a));
      for (let t = 0; t < o; t++)
        for (let n = 0; n < o; n++) e.isDark(t, n) && s.fillRect(d + (q + n) * k, c + (q + t) * k, k, k);
      r = d - 8;
    } catch (e) {}
  const c = r - i;
  // Main lines, top to bottom in the chosen order. If they don't fit, everything shrinks together.
  // "2 lines": split at the word break that makes the longer half shortest ("Research Use Only" -> "Research" / "Use Only").
  const split2 = (txt, w) => {
    const ws = String(txt).trim().split(/\s+/);
    if (ws.length < 2) return [txt];
    s.font = `${w} 40px ${F}`;
    let best = null;
    for (let i = 1; i < ws.length; i++) {
      const p = [ws.slice(0, i).join(" "), ws.slice(i).join(" ")],
        mw = Math.max(s.measureText(p[0]).width, s.measureText(p[1]).width);
      (!best || mw < best.mw) && (best = { p, mw });
    }
    return best.p;
  };
  const items = L.order
    .filter((k) => t[k] && !L.m[k].h)
    .map((k) => {
      const w = L.m[k].b ? "700" : "400";
      return { k, sp: LB_MAIN[k], w, ln: L.m[k].two ? split2(t[k], w) : [t[k]] };
    });
  const measure = (f) => {
    let H = 0;
    items.forEach((x) => {
      const start = (x.sp.px * L.m[x.k].sc * f) / 100,
        wd = x.sp.bar ? c - 16 : c;
      ((x.px = x.ln.reduce((mn, q) => Math.min(mn, o(q, wd, start, x.w)), 1e3)),
        (x.lg = Math.round(x.px * 0.08)),
        (x.th = x.ln.length * x.px + (x.ln.length - 1) * x.lg),
        (x.h = x.sp.bar ? x.th + 12 : x.th),
        (H += x.h + x.sp.gap));
    });
    return H;
  };
  let f = 1,
    H = measure(f);
  for (let n = 0; n < 6 && H > 220; n++) ((f *= 220 / H), (H = measure(f)));
  let u = 12;
  items.forEach((x, idx) => {
    s.textAlign = "left";
    if (x.sp.bar) {
      const y = idx === items.length - 1 ? Math.max(u, 228 - x.h) : u;
      (s.fillRect(i, y, c, x.h), (s.fillStyle = n), (s.font = `${x.w} ${x.px}px ${F}`), (s.textBaseline = "middle"));
      const y0 = y + 6 + x.px / 2 + 1 + (x.h - 12 - x.th) / 2;
      (x.ln.forEach((q, j) => s.fillText(q, i + 8, y0 + j * (x.px + x.lg))), (s.fillStyle = a), (u = y + x.h + x.sp.gap));
    } else
      ((s.font = `${x.w} ${x.px}px ${F}`),
        (s.textBaseline = "top"),
        x.ln.forEach((q, j) => s.fillText(q, i, u + j * (x.px + x.lg))),
        (u += x.h + x.sp.gap));
  });
}
// Layout panel on the Labels tab (personal build only). Changes save straight away and apply to every label.
const LyPanel = COMMUNITY ? null : function (box, redraw) {
  if (!box) return;
  const save = (L) => ((appData.settings.labelLayout = L), saveData(), redraw(), draw()),
    pct = (v) => `<span class="mono lypct">${v}%</span>`,
    sz = (k, v) =>
      `<button type="button" class="lyb" data-a="dn" data-k="${k}" aria-label="Smaller"${v <= 50 ? " disabled" : ""}>−</button>${pct(v)}<button type="button" class="lyb" data-a="up" data-k="${k}" aria-label="Bigger"${v >= 160 ? " disabled" : ""}>+</button>`,
    show = (k, h) =>
      `<button type="button" class="lyb lyshow" data-a="hide" data-k="${k}" aria-pressed="${!h}">${h ? "Hidden" : "Shown"}</button>`;
  function draw() {
    const L = LLget(),
      n = L.order.length;
    box.innerHTML =
      '<p class="tiny muted" style="margin:0 0 10px">Applies to every vial’s label. Saved as you go. If the lines don’t fit, they all shrink together.</p>' +
      '<div class="lysec">Main lines, top to bottom</div>' +
      L.order
        .map((k, i) => {
          const v = L.m[k];
          return `<div class="lyrow${v.h ? " lyoff" : ""}"><span class="lyname">${esc(LB_MAIN[k].t)}</span><div class="lyctl">${sz(k, v.sc)}<button type="button" class="lyb lybold" data-a="bold" data-k="${k}" aria-pressed="${v.b}" aria-label="Bold">B</button><button type="button" class="lyb lytwo" data-a="two" data-k="${k}" aria-pressed="${v.two}" title="Split the words over two lines">2 lines</button>${show(k, v.h)}<button type="button" class="lyb" data-a="mu" data-k="${k}" aria-label="Move up"${i ? "" : " disabled"}>↑</button><button type="button" class="lyb" data-a="md" data-k="${k}" aria-label="Move down"${i < n - 1 ? "" : " disabled"}>↓</button></div></div>`;
        })
        .join("") +
      '<div class="lysec">Ribbon and sideways lines</div>' +
      Object.keys(LB_SIDE)
        .map((k) => {
          const v = L.sd[k];
          return `<div class="lyrow${v.h ? " lyoff" : ""}"><span class="lyname">${esc(LB_SIDE[k].t)}</span><div class="lyctl">${sz("s:" + k, v.sc)}${show("s:" + k, v.h)}</div></div>`;
        })
        .join("") +
      '<div class="lysec">QR code</div>' +
      `<div class="lyrow${L.qr.h ? " lyoff" : ""}"><span class="lyname">Size</span><div class="lyctl"><div class="seg">${[["s", "Small"], ["m", "Medium"], ["l", "Large"]].map(([v, t]) => `<button type="button" data-a="qs" data-v="${v}" aria-pressed="${L.qr.size === v}">${t}</button>`).join("")}</div>${show("qr", L.qr.h)}</div></div>` +
      `<div class="lyrow${L.qr.h ? " lyoff" : ""}"><span class="lyname">Position</span><div class="lyctl"><div class="seg">${[["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]].map(([v, t]) => `<button type="button" data-a="qp" data-v="${v}" aria-pressed="${L.qr.pos === v}">${t}</button>`).join("")}</div></div></div>` +
      '<div class="row" style="margin-top:12px"><button type="button" class="btn ghost sm" data-a="reset">Reset layout</button></div>';
  }
  box.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-a]");
    if (!b || b.disabled) return;
    const L = LLget(),
      a = b.dataset.a,
      k0 = b.dataset.k || "",
      side = k0.startsWith("s:"),
      k = side ? k0.slice(2) : k0,
      it = "qr" === k ? L.qr : side ? L.sd[k] : L.m[k];
    if ("reset" === a) return ((appData.settings.labelLayout = null), saveData(), redraw(), draw(), toast("Layout reset."));
    if ("up" === a || "dn" === a) it.sc = Math.max(50, Math.min(160, it.sc + ("up" === a ? 10 : -10)));
    else if ("bold" === a) it.b = !it.b;
    else if ("two" === a) it.two = !it.two;
    else if ("hide" === a) it.h = !it.h;
    else if ("mu" === a || "md" === a) {
      const i = L.order.indexOf(k),
        j = "mu" === a ? i - 1 : i + 1;
      if (j < 0 || j >= L.order.length) return;
      ((L.order[i] = L.order[j]), (L.order[j] = k));
    } else if ("qs" === a) L.qr.size = b.dataset.v;
    else if ("qp" === a) L.qr.pos = b.dataset.v;
    save(L);
  });
  draw();
};