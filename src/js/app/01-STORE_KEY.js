/*! © 2026 Korah Peptides. All rights reserved. This app, its code and its compiled reference tables are protected by copyright. Copying, republishing or reselling them without written permission is not allowed. */
const STORE_KEY = "protocol:v2",
  store = (function () {
    if ("undefined" != typeof window && window.storage && "function" == typeof window.storage.get)
      return {
        kind: "app",
        get: async () => {
          try {
            const t = await window.storage.get(STORE_KEY);
            return t && t.value ? t.value : null;
          } catch (e) {
            return null;
          }
        },
        set: async (t) => {
          await window.storage.set(STORE_KEY, t);
        },
      };
    try {
      const t = "__t";
      return (
        localStorage.setItem(t, "1"),
        localStorage.removeItem(t),
        {
          kind: "browser",
          get: async () => localStorage.getItem(STORE_KEY),
          set: async (t) => localStorage.setItem(STORE_KEY, t),
        }
      );
    } catch (e) {}
    let t = null;
    return {
      kind: "memory",
      get: async () => t,
      set: async (e) => {
        t = e;
      },
    };
  })();
let saveTimer = null,
  saveErrorShown = !1,
  saveCount = 0; // b78: bumped on every save; the level estimate's dose cache (doseList) rebuilds when it changes
function saveData() {
  (saveCount++,
    clearTimeout(saveTimer),
    (saveTimer = setTimeout(async () => {
      try {
        (stampChanges(), await store.set(JSON.stringify(appData)), syncSoon());
        COMMUNITY || shotSoon(!0); // b114: the shot reminders follow every change
      } catch (e) {
        saveErrorShown || ((saveErrorShown = !0), toast("Could not save. Export a backup from Settings."));
      }
    }, 200)));
}
// Build stamp and note come from version.json at build time (see build.mjs).
const BUILD_STAMP = __BUILD_STAMP__,
  BUILD_NOTE = __BUILD_NOTE__;
function emptyData() {
  return {
    compounds: [],
    protocols: [],
    batches: [],
    solutions: [],
    supplies: [],
    logs: [],
    weights: [],
    metrics: [],
    labTests: [],
    labDraws: [],
    insights: [],
    insGuides: [],
    workouts: [],
    woRoutines: [],
    woExercises: [],
    checkins: [],
    alerts: [],
    _del: {},
    settings: {
      barrel: 100,
      targetDays: 90,
      theme: "system",
      clock: "12",
      trackWeight: !1,
      name: "",
      mixedDays: 28, // b114: days a mixed vial is good for, 0 = no limit
      checkin: !0, // b114: daily check-in on Today
      ckItems: null,
      shotTime: "09:00", // b114: shot reminders, for shots with no time set
      shotAgain: 0,
      shotNames: !0,
      _m: 0,
      sync: { enabled: !1, config: "", email: "", auto: !0 },
      labelDefaults: {
        ribbon: "",
        under: "Injection",
        between: "For subcutaneous use",
        small: "Store at -20 °C. Protect from light. Not for resale.",
        made: "",
      },
    },
  };
}
let appData = emptyData(),
  ui = {
    tab: "today",
    sel: null,
    calMonth: null,
    calDay: null,
    histView: "calendar",
    chartCid: null,
    chartRange: 90,
    logDraft: null,
    labelId: null,
    siteView: "front",
    schedAlt: !1,
  };
const COMPOUND_COLORS = ["#27567F", "#2C6349", "#A8690F", "#6B4A86", "#93362A", "#1F6E75", "#7A5C22", "#4A5F7A"],
  COMPOUND_LIST = [
    ["5-Amino-1MQ", 5.5, "SubQ"],
    ["ACE-031", 288, "SubQ"],
    ["Adalank", null, "Nasal"],
    ["Adamax", null, "SubQ"],
    ["Adipotide (Prohibitin-TP01)", null, "SubQ"],
    ["AHK-Cu (Copper Tripeptide-3)", null, "Topical"],
    ["AICAR", null, "SubQ"],
    ["AOD-9604", 3, "SubQ"],
    ["ARA-290", 0.03, "SubQ"],
    ["Argireline", null, "Topical"],
    ["Bioglutide", null, "Oral"],
    ["BPC-157", 4, "SubQ"],
    ["BPC-157/TB-500 Blend", null, "SubQ"],
    ["Bromantane (Ladasten)", 11.2, "Oral"],
    ["Cagrilintide", 180, "SubQ"],
    ["Cardiogen", null, "SubQ"],
    ["Cartalax", null, "SubQ"],
    ["Cerebrolysin", null, "IM"],
    ["CJC-1295 (DAC)", 168, "SubQ"],
    ["CJC-1295 no-DAC", 0.5, "SubQ"],
    ["Cortagen", null, "SubQ"],
    ["Cortexin", null, "IM"],
    ["Cyclic Glycine-Proline", null, "Oral"],
    ["Dihexa", 300, "Oral"],
    ["DSIP", null, "SubQ"],
    ["Eloralintide", null, "SubQ"],
    ["Epitalon", 3, "SubQ"],
    ["FGL(L)", null, "SubQ"],
    ["Follistatin 344", null, "IM"],
    ["FOXO4-DRI", null, "SubQ"],
    ["Frag 176-191", null, "SubQ"],
    ["GHK-Cu", 2, "SubQ"],
    ["GHRP-2", null, "SubQ"],
    ["GHRP-6", 2.5, "SubQ"],
    ["GHRP-6 + CJC-1295 No DAC", null, "SubQ"],
    ["GLOW (GHK-Cu + BPC-157 + TB-500)", null, "SubQ"],
    ["Glutathione", 0.2, "IM"],
    ["Gonadorelin", 0.4, "SubQ"],
    ["HCG", 30, "SubQ", "iu"],
    ["Hexarelin", 1, "SubQ"],
    ["HGH / Somatropin", 3.4, "SubQ", "iu"],
    ["HMG", null, "SubQ", "iu"],
    ["Humanin", 0.5, "SubQ"],
    ["IGF-1 DES", null, "SubQ"],
    ["IGF-1 LR3", 25, "SubQ"],
    ["Ipamorelin", 2, "SubQ"],
    ["Ipamorelin + CJC-1295", null, "SubQ"],
    ["Kisspeptin-10", 0.1, "SubQ"],
    ["KLOW (KPV + GHK-Cu + BPC-157 + TB-500)", null, "SubQ"],
    ["KPV", 1.5, "SubQ"],
    ["L-Carnitine", null, "SubQ"],
    ["Lipo-C", null, "IM"],
    ["Liraglutide", 13, "SubQ"],
    ["Livagen", null, "SubQ"],
    ["LL-37", 1, "SubQ"],
    ["Matrixyl", null, "Topical"],
    ["Mazdutide", 120, "SubQ"],
    ["Melanotan I", 0.5, "SubQ"],
    ["Melanotan II", 1, "SubQ"],
    ["Methylene Blue", 5.25, "Oral"],
    ["MGF", null, "SubQ"],
    ["MK-677 (Ibutamoren)", null, "Oral"],
    ["MOTS-c", 2, "SubQ"],
    ["NA Semax Amidate", null, "Nasal"],
    ["NAD+", null, "SubQ"],
    ["Omberacetam (Noopept)", null, "Oral"],
    ["Orforglipron (Foundayo)", 39, "Oral"],
    ["Ovagen", null, "SubQ"],
    ["Oxytocin", 0.1, "Nasal"],
    ["P21", null, "SubQ"],
    ["PE-22-28", null, "Nasal"],
    ["PEG-MGF", null, "SubQ"],
    ["Pinealon", null, "SubQ"],
    ["PNC-27", null, "SubQ"],
    ["Prostamax", null, "SubQ"],
    ["PT-141", 2.7, "SubQ"],
    ["Retatrutide", 144, "SubQ"],
    ["Selank", null, "Nasal"],
    ["Semaglutide", 165, "SubQ"],
    ["Semax", null, "Nasal"],
    ["Sermorelin", 0.2, "SubQ"],
    ["SLU-PP-332", null, "SubQ"],
    ["Snap-8", null, "Topical"],
    ["SS-31", 5, "SubQ"],
    ["Survodutide", 144, "SubQ"],
    ["TB-500", null, "SubQ"],
    ["TB4-Frag (β4 1-4)", null, "SubQ"],
    ["TB4-Frag (β4 17-23)", null, "SubQ"],
    ["Tesam. + Ipam. Blend", null, "SubQ"],
    ["Tesamorelin", 0.6, "SubQ"],
    ["Tesofensine", 220, "Oral"],
    ["Testagen", null, "SubQ"],
    ["Testosterone", 192, "SubQ"],
    ["Thyamlin / Thymogen", null, "SubQ"],
    ["Thymalin", null, "IM"],
    ["Thymosin alpha-1", 2, "SubQ"],
    ["Thymosin Beta-4", null, "SubQ"],
    ["Thymulin", null, "SubQ"],
    ["Tirzepatide", 120, "SubQ"],
    ["Vesugen", null, "SubQ"],
    ["VIP", 0.03, "Nasal"],
  ],
  DOSE_TABLE = [
    ["BPC-157/TB-500 Blend", "250 mcg", "250 mcg", "1.5 mg", "250-500 mcg each"],
    ["DSIP", "100 mcg", "250 mcg", "700 mcg", "100-300 mcg"],
    ["GHRP-6 + CJC-1295 No DAC", "100 mcg", "150 mcg", "200 mcg", "100-200 mcg each"],
    ["GLOW (GHK-Cu + BPC-157 + TB-500)", "5 units", "7.5 units", "10 units", "5-10 units"],
    ["Gonadorelin", "100 mcg", "150 mcg", "200 mcg", "100-200 mcg"],
    ["IGF-1 DES", "50 mcg", "75 mcg", "100 mcg", "50-100 mcg"],
    ["KLOW (KPV + GHK-Cu + BPC-157 + TB-500)", "5 units", "7.5 units", "10 units", "5-10 units"],
    ["KPV", "100 mcg", "500 mcg", "1 mg", "200-400 mcg"],
    ["MGF", "200 mcg", "300 mcg", "400 mcg", "200-400 mcg"],
    ["MOTS-c", "200 mcg", "5 mg", "10 mg", "5-10 mg"],
    ["Retatrutide", "500 mcg", "500 mcg–2 mg", "12 mg", "2 → 12 mg"],
    ["SS-31", "500 mcg", "5 mg–10 mg", "10 mg", "1-2 mg"],
    ["Tesamorelin", "1 mg", "1 mg–2 mg", "2 mg", "2 mg"],
    ["5-Amino-1MQ", "167 mcg", "50 mg–150 mg", "150 mg", "50-100 mg"],
    ["Adamax", "100 mcg", "100 mcg–500 mcg", "1 mg", ""],
    ["ACE-031", "500 mcg", "500 mcg", "500 mcg", ""],
    ["AICAR", "1 mg", "2.5 mg", "50 mg", "2.5-50 mg"],
    ["AOD-9604", "250 mcg", "300 mcg", "1 mg", "300-500 mcg"],
    ["ARA-290", "1 mg", "4 mg", "8 mg", "2-4 mg"],
    ["Argireline", "", "Topical (cosmetic)", "", ""],
    ["BPC-157", "200 mcg", "500 mcg", "1 mg", "250-500 mcg"],
    ["Cagrilintide", "100 mcg", "250 mcg–2.4 mg", "4.5 mg", "0.25 → 2.4 mg"],
    ["Cerebrolysin", "8 mg", "5-10 mL", "215 mg", "1-5 mL"],
    ["CJC-1295 No DAC", "100 mcg", "150 mcg–200 mcg", "500 mcg", "100-300 mcg"],
    ["CJC-1295 WITH DAC", "100 mcg", "2 mg", "2 mg", "1-2 mg"],
    ["Cortexin", "1 mg", "1 mg–10 mg", "10 mg", ""],
    ["Dihexa", "5 mg", "20 mg/ml top.", "20 mg", "5-20 mg"],
    ["Epitalon", "100 mcg", "3 mg–5 mg", "10 mg", "500 mcg-1 mg"],
    ["FGL(L)", "1 mg", "1 mg–2 mg", "2 mg", ""],
    ["Follistatin 344", "50 mcg", "50 mcg", "100 mcg", ""],
    ["FOXO4-DRI", "250 mcg", "1 mg", "10 mg", "2-10 mg"],
    ["Frag 176-191", "", "500 mcg AM", "", ""],
    ["GHK-Cu", "200 mcg", "1.7 mg–2 mg", "2 mg", "1-2 mg"],
    ["GHRP-2", "100 mcg", "100 mcg", "333 mcg", "100-300 mcg"],
    ["GHRP-6", "100 mcg", "100 mcg", "500 mcg", "100-300 mcg"],
    ["HCG", "250 IU", "250 IU–500 IU", "5000 IU", "250-500 IU (with TRT)\n500-1000 IU (mono)"],
    ["Hexarelin", "100 mcg", "0.5-1 mcg/kg", "200 mcg", "100-200 mcg"],
    ["HMG", "75 IU", "75 IU", "150 IU", "75-150 IU"],
    ["Humanin", "25 mcg", "1 mg", "1 mg", "25-50 mcg (low)\n500 mcg-1 mg (standard)"],
    ["IGF-1 LR3", "20 mcg", "50 mcg", "100 mcg", "40-80 mcg"],
    ["Ipamorelin", "100 mcg", "200 mcg–300 mcg", "300 mcg", "200-300 mcg"],
    ["Ipamorelin + CJC-1295", "100 mcg", "200 mcg–250 mcg", "300 mcg", ""],
    ["Kisspeptin", "100 mcg", "125 mcg", "500 mcg", "100-200 mcg"],
    ["L-Carnitine", "50 mg", "200 mg–600 mg", "1500 mg", ""],
    ["Liraglutide", "600 mcg", "600 mcg–3 mg", "3 mg", ""],
    ["LL-37", "50 mcg", "125 mcg", "500 mcg", "100-200 mcg"],
    ["Matrixyl", "", "Topical 2-8%", "", ""],
    ["Mazdutide", "1 mg", "1 mg", "6 mg", ""],
    ["Melanotan 1", "100 mcg", "250 mcg", "500 mcg", "0.25-0.5 mg"],
    ["Melanotan 2", "166 mcg", "500 mcg–1 mg", "1 mg", "0.25-0.5 mg"],
    ["Methylene Blue", "5 mg", "5 mg–10 mg", "25 mg", ""],
    ["MK-677 (Ibutamoren)", "10 mg", "12.5 mg", "30 mg", "10-25 mg"],
    ["NAD+", "25 mg", "100 mg", "250 mg", "50-200 mg"],
    ["Oxytocin", "4 mcg", "50 mcg", "500 mcg", "4-10 mcg"],
    ["P21", "250 mcg", "250 mcg", "1 mg", ""],
    ["PE-22-28", "50 mcg", "250 mcg", "700 mcg", ""],
    ["PEG-MGF", "50 mcg", "50 mcg–100 mcg", "500 mcg", "200-400 mcg"],
    ["PT-141", "500 mcg", "500 mcg–1.5 mg", "8 mg", "1-2 mg"],
    ["Selank", "100 mcg", "500 mcg–750 mcg", "1 mg", "100-300 mcg"],
    ["Semaglutide", "250 mcg", "250 mcg–500 mcg", "5 mg", "0.25 → 2.4 mg"],
    ["Semax", "100 mcg", "400 mcg–700 mcg", "1 mg", "200-600 mcg"],
    ["Sermorelin", "100 mcg", "250 mcg–300 mcg", "500 mcg", "200-500 mcg"],
    ["SLU-PP-332", "250 mcg", "250 mcg", "2.5 mg", ""],
    ["Snap-8", "330 mcg", "Topical 10mg/30ml", "1 mg", ""],
    ["TB-500", "100 mcg", "4 mg–5 mg", "10 mg", "2-2.5 mg"],
    ["TB4-Frag (β4 1-4)", "200 mcg", "200 mcg–400 mcg", "400 mcg", ""],
    ["TB4-Frag (β4 17-23)", "200 mcg", "200 mcg–400 mcg", "400 mcg", ""],
    ["Tesam. + Ipam. Blend", "100 mcg", "100 mcg", "2 mg", "1-2 mg (tesamorelin)\n100-200 mcg (ipamorelin)"],
    ["Tesofensine", "250 mcg", "250 mcg", "500 mcg", "250-500 mcg"],
    ["Thyamlin / Thymogen", "50 mcg", "2 mg", "2 mg", ""],
    ["Thymalin", "5 mg", "5 mg–10 mg", "100 mg", "5-10 mg"],
    ["Thymosin Alpha-1", "100 mcg", "1.2 mg–1.5 mg", "2 mg", "1.6 mg"],
    ["Thymosin Beta-4", "1.6 mg", "", "1.6 mg", ""],
    ["Thymulin", "500 mcg", "500 mcg–1 mg", "1 mg", ""],
    ["Tirzepatide", "500 mcg", "2.5 mg", "15 mg", "2.5 → 15 mg"],
    ["VIP", "25 mcg", "50 mcg", "200 mcg", ""],
    ["PNC-27", "100 mcg", "0.2-0.4 mL", "500 mcg", ""],
    ["Pinealon", "100 mcg", "20 mg–40 mg", "40 mg", "100-300 mcg"],
    ["Cortagen", "1 mg", "1 mg", "2 mg", ""],
    ["NA Semax Amidate", "600 mcg", "600 mcg", "600 mcg", ""],
    ["Melanotan II", "250 mcg", "250 mcg", "500 mcg", "0.25-0.5 mg"],
    ["Cartalax", "100 mcg", "1 capsule (100mcg)", "5 mg", "2 mg"],
    ["Survodutide", "600 mcg", "600 mcg", "6.4 mg", ""],
    ["Melanotan I", "250 mcg", "250 mcg", "500 mcg", "0.25-0.5 mg"],
    ["Adipotide (Prohibitin‑TP01)", "0.43 mg/kg", "0.43 mg/kg", "0.5 mg/kg", "0.5 mg/kg"],
    ["Orforglipron (Foundayo)", "800 mcg", "800 mcg", "36 mg", ""],
    ["Adalank", "200 mcg", "200 mcg–300 mcg", "300 mcg", ""],
    ["HGH (Somatropin)", "", "0.5-4 IU", "", "0.5-4 IU"],
    ["AHK-Cu (Copper Tripeptide-3)", "", "0.5-1% solution/serum", "", ""],
    ["Cyclic Glycine-Proline", "20 mcg", "20 mcg–40 mcg", "40 mcg", ""],
    ["Omberacetam (Noopept)", "10 mg", "10 mg", "10 mg", ""],
    ["Lipo-C", "500 mcg", "1 mL", "1.5 mg", ""],
    ["Glutathione", "100 mg", "200 mg–400 mg", "600 mg", "100-200 mg (SubQ)\n200-600 mg (IM)"],
    ["Prostamax", "500 mcg", "500 mcg–1 mg", "2 mg", ""],
    ["TRT", "100 mg", "100 mg–200 mg", "200 mg", ""],
    ["Bioglutide", "50 mg", "50 mg", "50 mg", ""],
    ["Testagen", "100 mcg", "100 mcg", "300 mcg", ""],
    ["Vesugen", "0.4 mg/kg", "0.4 mg/kg", "0.4 mg/kg", ""],
    ["Livagen", "500 mcg", "", "2 mg", ""],
    ["Ovagen", "10 mcg", "", "150 mcg", ""],
    ["Cardiogen", "2 mg", "10 mg", "10 mg", ""],
    ["Bromantane (Ladasten)", "50 mg", "50 mg", "50 mg", ""],
    ["Eloralintide", "1 mg", "1 mg", "1 mg", ""],
  ],
  DOSE_ALIASES = { cjc1295dac: "cjc1295withdac", kisspeptin10: "kisspeptin", testosterone: "trt" },
  nameKey = (e) =>
    String(e || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ""),
  NAME_ALIASES = [
    ["BPC-157/TB-500 Blend", ["Wolverine"], []],
    ["Tirzepatide", ["Mounjaro", "Zepbound"], []],
    [
      "Ipamorelin + CJC-1295",
      ["CJC-1295 w Ipamorelin"],
      ["Ipamorelin w CJC-1295", "CJC-1295 no-DAC w Ipamorelin", "CJC-1295 + Ipamorelin"],
    ],
  ],
  aliasToKey = new Map(),
  aliasesByKey = new Map();
for (const [e, t, n] of NAME_ALIASES) {
  const a = nameKey(e);
  aliasesByKey.set(a, t);
  for (const e of [...t, ...n]) aliasToKey.set(nameKey(e), a);
}
const canonicalKey = (e) => {
    const t = nameKey(e);
    return aliasToKey.get(t) || t;
  },
  doseRowsByKey = new Map(DOSE_TABLE.map((e) => [nameKey(e[0]), e])),
  doseRowFor = (e) => {
    const t = canonicalKey(e);
    return doseRowsByKey.get(t) || doseRowsByKey.get(DOSE_ALIASES[t]) || null;
  };
function doseCell(e) {
  const t = doseRowFor(e);
  if (!t || !(t[2] || t[1] || t[3])) return "—";
  const n = (e) => String(e).replace(/[\s\u2013-]/g, ""),
    a = t[1] && t[3] && t[1] !== t[3] && n(t[2]) !== n(t[1] + t[3]) ? `${t[1]} – ${t[3]}` : "";
  return `<div>${esc(t[2] || "—")}</div>${a ? `<div class="tiny muted">range ${esc(a)}</div>` : ""}`;
}
function jibhCell(e) {
  const t = doseRowFor(e);
  return t && t[4]
    ? t[4]
        .split("\n")
        .map((e) => {
          const t = e.match(/^(.*\S)\s+(\([^)]*\))\s*$/);
          return t ? `<div>${esc(t[1])}<span class="nm2">${esc(t[2])}</span></div>` : `<div>${esc(e)}</div>`;
        })
        .join("")
    : "—";
}