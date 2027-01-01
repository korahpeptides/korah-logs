/* ---------- b99: Canadian / US units ---------- */
/* The stored value is always the one the lab printed. This only adds the other country's unit
   for display. Conversions are fixed numbers per test, never done by the AI.
   Each entry: key (what the AI puts in "key"), names (to match older imports by test name),
   si / us (units as labs print them, compared after labUnitNorm), f (us = si x f).
   Tests that read the same number in both countries (ALT, AST, eGFR, TSH, ferritin, sodium, ...)
   are left out on purpose. Lp(a) is left out because nmol/L and mg/dL can't be converted.
   Insulin is left out because labs use different factors (6.0 or 6.945). */
var LAB_CONV = [
  {
    key: "glucose",
    names: /^(fasting )?(plasma |serum |blood )?glucose( fasting| random)?$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 18.016,
  },
  {
    key: "cholesterol_total",
    names: /^(total )?cholesterol( total)?$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 38.67,
  },
  {
    key: "ldl",
    names:
      /^(ldl|ldl cholesterol|ldl c|cholesterol ldl|ldl cholesterol calc(ulated)?|calculated ldl( cholesterol)?|ldl cholesterol direct)$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 38.67,
  },
  {
    key: "hdl",
    names: /^(hdl|hdl cholesterol|hdl c|cholesterol hdl)$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 38.67,
  },
  {
    key: "non_hdl",
    names: /^non ?hdl( cholesterol| c)?$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 38.67,
  },
  {
    key: "triglycerides",
    names: /^triglycerides?$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 88.57,
  },
  {
    key: "apob",
    names: /^(apo ?b|apolipoprotein b)( 100)?$/,
    si: "g/L",
    us: "mg/dL",
    f: 100,
  },
  {
    key: "apoa1",
    names: /^(apo ?a1|apo ?a 1|apolipoprotein a1|apolipoprotein a 1)$/,
    si: "g/L",
    us: "mg/dL",
    f: 100,
  },
  {
    key: "creatinine",
    names: /^(serum )?creatinine( serum)?$/,
    si: "umol/L",
    us: "mg/dL",
    f: 1 / 88.42,
  },
  {
    key: "urea",
    names: /^(urea|bun|blood urea nitrogen|urea nitrogen)$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 2.801,
  },
  {
    key: "uric_acid",
    names: /^(uric acid|urate)$/,
    si: "umol/L",
    us: "mg/dL",
    f: 1 / 59.48,
  },
  {
    key: "bilirubin_total",
    names: /^(total )?bilirubin( total)?$/,
    si: "umol/L",
    us: "mg/dL",
    f: 1 / 17.1,
  },
  {
    key: "calcium",
    names: /^(total )?calcium( total)?$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 4.008,
  },
  {
    key: "magnesium",
    names: /^magnesium$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 2.431,
  },
  {
    key: "phosphate",
    names: /^(phosphate|phosphorus|inorganic phosphate)$/,
    si: "mmol/L",
    us: "mg/dL",
    f: 3.097,
  },
  {
    key: "albumin",
    names: /^(serum )?albumin$/,
    si: "g/L",
    us: "g/dL",
    f: 0.1,
  },
  {
    key: "protein_total",
    names: /^(total )?protein( total)?$/,
    si: "g/L",
    us: "g/dL",
    f: 0.1,
  },
  {
    key: "hemoglobin",
    names: /^(hemoglobin|haemoglobin|hgb|hb)$/,
    si: "g/L",
    us: "g/dL",
    f: 0.1,
  },
  { key: "mchc", names: /^mchc$/, si: "g/L", us: "g/dL", f: 0.1 },
  {
    key: "hematocrit",
    names: /^(hematocrit|haematocrit|hct)$/,
    si: "L/L",
    us: "%",
    f: 100,
  },
  {
    key: "iron",
    names: /^(serum )?iron$/,
    si: "umol/L",
    us: "ug/dL",
    f: 5.585,
  },
  {
    key: "tibc",
    names: /^(tibc|total iron binding capacity)$/,
    si: "umol/L",
    us: "ug/dL",
    f: 5.585,
  },
  {
    key: "vitamin_d",
    names:
      /^(25 ?oh )?vitamin d( 25 ?oh| 25 hydroxy| total)?$|^25 hydroxy ?vitamin d( total)?$/,
    si: "nmol/L",
    us: "ng/mL",
    f: 1 / 2.496,
  },
  {
    key: "vitamin_b12",
    names: /^(vitamin b12|b12|cobalamin|vitamin b 12)$/,
    si: "pmol/L",
    us: "pg/mL",
    f: 1.355,
  },
  {
    key: "folate",
    names: /^(serum |rbc )?folate( serum)?$|^folic acid$/,
    si: "nmol/L",
    us: "ng/mL",
    f: 1 / 2.266,
  },
  {
    key: "testosterone_total",
    names: /^(total )?testosterone( total)?$/,
    si: "nmol/L",
    us: "ng/dL",
    f: 28.84,
  },
  {
    key: "testosterone_free",
    names:
      /^(free testosterone|testosterone free)( calc(ulated)?)?$|^calculated free testosterone$/,
    si: "pmol/L",
    us: "pg/mL",
    f: 0.2884,
  },
  {
    key: "estradiol",
    names: /^(estradiol|oestradiol|e2)$/,
    si: "pmol/L",
    us: "pg/mL",
    f: 1 / 3.671,
  },
  {
    key: "progesterone",
    names: /^progesterone$/,
    si: "nmol/L",
    us: "ng/mL",
    f: 1 / 3.18,
  },
  {
    key: "dhea_s",
    names:
      /^(dhea ?s|dhea sulfate|dhea sulphate|dehydroepiandrosterone sulfate)$/,
    si: "umol/L",
    us: "ug/dL",
    f: 36.81,
  },
  {
    key: "cortisol",
    names: /^(am |morning )?cortisol( am| morning)?$/,
    si: "nmol/L",
    us: "ug/dL",
    f: 1 / 27.59,
  },
  {
    key: "free_t4",
    names: /^(free t4|ft4|free thyroxine|t4 free)$/,
    si: "pmol/L",
    us: "ng/dL",
    f: 1 / 12.87,
  },
  {
    key: "free_t3",
    names: /^(free t3|ft3|free triiodothyronine|t3 free)$/,
    si: "pmol/L",
    us: "pg/mL",
    f: 0.651,
  },
  {
    key: "igf1",
    names: /^(igf ?1|igf i|insulin like growth factor 1)$/,
    si: "nmol/L",
    us: "ng/mL",
    f: 7.649,
  },
  { key: "zinc", names: /^zinc$/, si: "umol/L", us: "ug/dL", f: 6.54 },
  /* HbA1c is a formula, not a factor: mmol/mol = (% - 2.15) x 10.929 */
  {
    key: "hba1c",
    names:
      /^(hemoglobin a1c|haemoglobin a1c|hba1c|a1c|glycated hemoglobin|glycated haemoglobin)$/,
    si: "mmol/mol",
    us: "%",
    a1c: true,
  },
];
var LAB_CONV_KEYS = LAB_CONV.map(function (c) {
  return c.key;
});

function labUnitNorm(u) {
  return String(u || "")
    .toLowerCase()
    .replace(/[µμ]/g, "u")
    .replace(/mcg/g, "ug")
    .replace(/\s+/g, "");
}
/* b113: what a unit measures, so "ug/L" and "ng/mL" (the same number) match while "mmol/L" and "mg/dL" don't.
   Gives "" for a unit it doesn't know. */
function labUnitCanon(u) {
  var s = labUnitNorm(u);
  var m = s.match(/^([munpf]?)(mol|eq|g|iu|u)\/(l|dl|ml|ul)$/);
  if (m) {
    var up = { "": 0, m: -3, u: -6, n: -9, p: -12, f: -15 }[m[1]],
      down = { l: 0, dl: -1, ml: -3, ul: -6 }[m[3]];
    return { mol: "mol", eq: "mol", g: "g", iu: "u", u: "u" }[m[2]] + ":" + (up - down);
  }
  if (/^x?(10)?[\^*]?e?9\/l$/.test(s) || /^(x?10[\^*]?e?3|k|thou(sand)?)\/(ul|mm3)$/.test(s)) return "count:9";
  if (/^x?(10)?[\^*]?e?12\/l$/.test(s) || /^(x?10[\^*]?e?6|m|mil(lion)?)\/(ul|mm3)$/.test(s)) return "count:12";
  if (s === "%" || s === "l/l" || s === "mmol/mol") return s;
  return "";
}
function labUnitsDiffer(a, b) {
  var x = labUnitCanon(a),
    y = labUnitCanon(b);
  return !!(x && y && x !== y);
}
function labConvEntry(t) {
  if (!t) return null;
  var k = String(t.key || "").trim();
  if (k) {
    for (var i = 0; i < LAB_CONV.length; i++)
      if (LAB_CONV[i].key === k) return LAB_CONV[i];
  }
  var n = String(t.name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  for (var j = 0; j < LAB_CONV.length; j++)
    if (LAB_CONV[j].names.test(n)) return LAB_CONV[j];
  return null;
}
/* How to show this test in the other country's unit, or null. Needs a known test AND a unit that
   matches one side of it exactly, so an odd unit never gets a wrong number. Tests already typed in
   with both units ("mmol/L – mg/dL") are left alone. */
function labConv(t) {
  if (!t || String(t.unit || "").indexOf(" – ") > 0) return null;
  var c = labConvEntry(t);
  if (!c) return null;
  var u = labUnitNorm(labUnit(t));
  if (u === labUnitNorm(c.si))
    return {
      unit: c.us,
      to: "US",
      fn: c.a1c
        ? function (x) {
            return x / 10.929 + 2.15;
          }
        : function (x) {
            return x * c.f;
          },
    };
  if (u === labUnitNorm(c.us))
    return {
      unit: c.si,
      to: "Canadian",
      fn: c.a1c
        ? function (x) {
            return (x - 2.15) * 10.929;
          }
        : function (x) {
            return x / c.f;
          },
    };
  return null;
}
function labRound(x) {
  var a = Math.abs(x),
    d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3;
  return fmt(x, d);
}
/* Display setting: on unless switched off on the Labs page. Synced with the other settings. */
function labBothOn() {
  return !(appData.settings && appData.settings.labBoth === false);
}
/* The other unit for one result, as text ("888 ng/dL"), or "" */
function labAltVal(t, raw) {
  if (!labBothOn()) return "";
  var cv = labConv(t),
    p = labNum(String(raw == null ? "" : raw).split("/")[0]);
  if (!cv || !p) return "";
  return p.q + labRound(cv.fn(p.n)) + " " + cv.unit;
}
/* The lab range in the other unit ("242–836 ng/dL"), or "" */
function labAltRange(t) {
  if (!labBothOn()) return "";
  var cv = labConv(t);
  if (!cv) return "";
  var lo = labNumOk(t.lo) ? labRound(cv.fn(+t.lo)) : null,
    hi = labNumOk(t.hi) ? labRound(cv.fn(+t.hi)) : null;
  var r =
    lo !== null && hi !== null
      ? lo + "–" + hi
      : hi !== null
        ? "<" + hi
        : lo !== null
          ? ">" + lo
          : "";
  return r ? r + " " + cv.unit : cv.unit;
}
