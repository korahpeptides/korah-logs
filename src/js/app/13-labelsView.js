
function labelsView() {
  const e = htmlEl('<div class="stack"></div>'),
    t = appData.batches.filter((e) => "finished" !== e.status);
  if (
    ((ui.labelId && t.some((e) => e.id === ui.labelId)) || (ui.labelId = (t[0] || {}).id || null),
    e.appendChild(
      htmlEl(
        `<div class="head"><div><h1>Vial labels</h1>\n    <p>Print one, or paste it into your label printer's editor. Nothing here changes the vial — it only affects the label.</p></div>\n    ${
          t.length
            ? `<select id="lb-pick" style="width:auto;min-width:220px">${sortBatches(t)
                .map((e) => {
                  const t = compoundById(e.compoundId);
                  return `<option value="${e.id}"${ui.labelId === e.id ? " selected" : ""}>${esc(t ? t.name : "?")} · ${esc(e.vialMg)} ${massUnit(t)}${e.lot ? " · " + esc(e.lot) : ""}</option>`;
                })
                .join("")}</select>`
            : ""
        }</div>`,
      ),
    ),
    !t.length)
  )
    return (
      e.appendChild(
        htmlEl('<div class="panel"><div class="empty"><b>No vials to label</b>Add stock first.</div></div>'),
      ),
      e
    );
  e.querySelector("#lb-pick").addEventListener("change", (e) => {
    ((ui.labelId = e.target.value), redrawPage());
  });
  const n = batchById(ui.labelId),
    base = labelFields(n),
    // Typed-but-unsaved wording is kept in screen state, so a background sync redraw doesn't throw it away.
    a = Object.assign({}, base, ((ui.lbDraft || (ui.lbDraft = {}))[n.id]) || {});
  let o = toNum(n.labelStock) || 0;
  const i = htmlEl('<div class="split"></div>'),
    l = htmlEl(
      `<div class="stack">\n    <div class="panel${COMMUNITY ? "" : " lbsticky"}"><div class="pbody">\n      <div class="labelcard" id="lcard">\n        <img id="limg" alt="Vial label preview" style="width:100%;max-width:472px;height:auto;border-radius:3px">\n      </div>\n      <p class="tiny muted" style="margin:12px 0 0">${toNum(n.bacMl) ? "This batch is mixed, so the label carries its concentration and units per dose." : "This batch is still powder, so the label says so instead of a concentration."}</p>\n    </div></div>${COMMUNITY ? "" : `<div class="panel"><h2>Layout<button type="button" class="btn ${ui.lyOpen ? "" : "ghost "}sm" id="lb-laytog">${ui.lyOpen ? "Done" : "Edit layout"}</button></h2><div class="pbody" id="lb-lay"${ui.lyOpen ? "" : " hidden"}></div></div>`}\n    <div class="panel"><h2>Label stock</h2><div class="pbody">\n      <div class="chips" id="lb-stock">${LABEL_STOCKS.map((e, t) => `<button class="chip" data-si="${t}" aria-pressed="${o === t ? "true" : "false"}">\n        <span class="chipdot" style="background:${e[1]}"></span><span class="chipdot" style="background:${e[2]}"></span>${esc(e[0])}</button>`).join("")}</div>\n      <p class="tiny muted" style="margin:12px 0 0">Preview only. The file you download is always black on white — a thermal printer decides per dot whether to lay ribbon down and cannot know what colour is on the spool, so gold on black and black on silver print from the same image.</p>\n      <p class="tiny muted" style="margin:8px 0 0">40 × 20 mm at 300 dpi — 472×236 pixels. Black and white only.</p>\n      <div class="row" style="margin-top:14px">\n        <button class="btn" id="lb-share" hidden>Save to Photos</button>\n        <button class="btn" id="lb-png">Download PNG</button>\n        <button class="btn ghost" id="lb-print">Print</button></div>\n      <p class="tiny muted" style="margin:8px 0 0" id="lb-hint">You can also press and hold the label to save it.</p>\n    </div></div></div>`,
    ),
    c = htmlEl('<div class="panel"><h2>What is printed</h2><div class="pbody" id="lf2"></div></div>');
  (i.appendChild(l), i.appendChild(c), e.appendChild(i));
  const u = [
    ["ribbon", "Left ribbon"],
    ["name", "Compound"],
    ["under", "Under the name"],
    ["strength", "Strength"],
    ["note", "Note under the strength"],
    ["between", "Between the bars"],
    ["bottom", "Bottom bar"],
    ["small", "Small print (sideways)"],
    ["made", "Made by (sideways)"],
    ["useby", "Use by (sideways)"],
    ["lot", "Lot (sideways)"],
    ["coa", "CoA link (printed as a QR code)"],
  ].filter(([e]) => !COMMUNITY || (e !== "lot" && e !== "coa"));
  c.querySelector("#lf2").innerHTML =
    '<p class="tiny muted" style="margin:0 0 12px">Change any of these and the label redraws.</p>' +
    (COMMUNITY ? "" : `<div class="qrbox"><div class="qrhead">QR address for Niimbot</div><div class="cprow"><input id="lf-coa" value="${esc(a.coa || "")}"><button class="btn sm cpb" type="button" data-cp="coa">Copy address</button></div><p class="tiny muted" style="margin:8px 0 0">Filled in from the lot number when it looks like KP-0001, otherwise type it. In Niimbot, add a QR code element and paste this. Size about 10 × 10 mm with 1 mm clear around it. The picture label draws this same address as its QR code.</p></div>`) +
    u
      .filter(([e]) => "coa" !== e)
      .map(
        ([e, t]) =>
          `<div class="field"><label for="lf-${e}">${t}</label><div class="cprow"><input id="lf-${e}" value="${esc(a[e] || "")}"><button class="btn sm cpb" type="button" data-cp="${e}">Copy</button></div></div>`,
      )
      .join("") +
    '<div class="row"><button class="btn sm" id="lb-savebatch">Save to this vial</button>\n      <button class="btn ghost sm" id="lb-savedef">Save wording as default</button>\n      <button class="btn ghost sm" id="lb-reset">Reset</button></div>';
  const p = document.createElement("canvas"),
    h = l.querySelector("#limg"),
    m = () => {
      u.forEach(([e]) => {
        a[e] = c.querySelector("#lf-" + e).value;
      });
      const dr = {};
      (u.forEach(([e]) => {
        a[e] !== base[e] && (dr[e] = a[e]);
      }),
        Object.keys(dr).length ? (ui.lbDraft[n.id] = dr) : delete ui.lbDraft[n.id]);
      const e = LABEL_STOCKS[o];
      drawLabel(p, a, e[1], e[2]);
      try {
        h.src = p.toDataURL("image/png");
      } catch (e) {}
      l.querySelector("#lcard").style.background = (e[1], "var(--surface-2)");
    };
  (u.forEach(([e]) => c.querySelector("#lf-" + e).addEventListener("input", m)),
    c.querySelectorAll("[data-cp]").forEach((b) =>
      b.addEventListener("click", async () => {
        const el = c.querySelector("#lf-" + b.dataset.cp);
        if (!el) return;
        try {
          await navigator.clipboard.writeText(el.value);
        } catch (x) {
          (el.select(), document.execCommand("copy"));
        }
        toast("Copied.");
      }),
    ),
    l.querySelectorAll("#lb-stock button").forEach((e) =>
      e.addEventListener("click", () => {
        ((o = +e.dataset.si),
          (n.labelStock = o),
          saveData(),
          l
            .querySelectorAll("#lb-stock button")
            .forEach((t) => t.setAttribute("aria-pressed", t === e ? "true" : "false")),
          m());
      }),
    ));
  COMMUNITY || LyPanel(l.querySelector("#lb-lay"), m);
  COMMUNITY ||
    l.querySelector("#lb-laytog").addEventListener("click", (e) => {
      ui.lyOpen = !ui.lyOpen;
      l.querySelector("#lb-lay").hidden = !ui.lyOpen;
      e.target.textContent = ui.lyOpen ? "Done" : "Edit layout";
      e.target.classList.toggle("ghost", !ui.lyOpen);
    });
  const g = () => {
      const e = document.createElement("canvas");
      drawLabel(e, a, "#FFFFFF", "#000000");
      const t = e.toDataURL("image/png"),
        n = atob(t.split(",")[1]),
        s = new Uint8Array(n.length);
      for (let e = 0; e < n.length; e++) s[e] = n.charCodeAt(e);
      return new Blob([s], { type: "image/png" });
    },
    v = () => {
      const e = compoundById(n.compoundId);
      return `label-${(e ? e.name : "vial").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
    };
  l.querySelector("#lb-png").addEventListener("click", () => {
    (download(v(), g()), toast("Label downloaded."));
  });
  const b = l.querySelector("#lb-share");
  try {
    const e = new File([new Blob([1])], "x.png", { type: "image/png" });
    navigator.canShare &&
      navigator.canShare({ files: [e] }) &&
      ((b.hidden = !1),
      (l.querySelector("#lb-hint").textContent =
        "Save to Photos opens the share sheet — choose Save Image, then import it in the Niimbot app."),
      b.addEventListener("click", async () => {
        try {
          await navigator.share({ files: [new File([g()], v(), { type: "image/png" })] });
        } catch (e) {
          e && "AbortError" !== e.name && toast("Could not open the share sheet.");
        }
      }));
  } catch (e) {}
  return (
    l.querySelector("#lb-print").addEventListener("click", () => {
      const e = document.createElement("canvas");
      drawLabel(e, a, "#FFFFFF", "#000000");
      const t = window.open("", "_blank");
      t
        ? (t.document.write(`<img src="${e.toDataURL()}" style="width:40mm;height:20mm">`),
          t.document.close(),
          setTimeout(() => t.print(), 300))
        : toast("Your browser blocked the print window.");
    }),
    c.querySelector("#lb-savebatch").addEventListener("click", () => {
      ((n.label = {}),
        u.forEach(([e]) => {
          n.label[e] = a[e];
        }),
        delete ui.lbDraft[n.id],
        saveData(),
        toast("Label saved to this vial."));
    }),
    c.querySelector("#lb-savedef").addEventListener("click", () => {
      ((appData.settings.labelDefaults = {
        ribbon: a.ribbon,
        under: a.under,
        // the route wording is worked out for each vial, so it is not stored as the default for all of them
        between: Object.values(LABEL_ROUTES).includes(a.between) ? LABEL_SUBQ : a.between,
        small: a.small,
        made: a.made,
      }),
        saveData(),
        toast("Wording saved as your default."));
    }),
    c.querySelector("#lb-reset").addEventListener("click", () => {
      (delete n.label, delete ui.lbDraft[n.id], saveData(), redrawPage(), toast("Reset to the vial’s own values."));
    }),
    // b106: the page itself no longer uses the label font, so ask for it before redrawing
    document.fonts && document.fonts.load && Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(w + ' 20px "IBM Plex Sans"'))).then(m, () => {}),
    setTimeout(m, 30),
    e
  );
}
let toolsDraw = { vialMg: 10, bacMl: 2, dose: 2.5, unit: "mg", vialUnit: "mg", barrel: 100, from: "" },
  toolsReverse = { vialMg: 10, dose: 2.5, unit: "mg", vialUnit: "mg", units: 25, from: "" },
  toolsRunway = { cid: "", dose: "", unit: "mg", freq: "daily", addVials: 0, vialMg: "" };
// b113: the dose a calculator starts from: today's, in the phase the protocol is in
function calcDose(cid) {
  const p = appData.protocols.find((x) => x.compoundId === cid && x.active) || appData.protocols.find((x) => x.compoundId === cid);
  return p ? doseOn(p, todayIso()) : null;
}