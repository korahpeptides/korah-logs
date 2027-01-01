/* Korah Logs — Insights tab: AI-written protocol and lab reviews, sent through the owner's own Cloudflare Worker. */
var INS_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M11 3.5l1.9 4.9 4.9 1.9-4.9 1.9L11 17.1l-1.9-4.9L4.2 10.3l4.9-1.9z"/><path d="M18.3 14.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>';
var INS_RATING = {
  excellent: ["Excellent", "done"],
  good: ["Good", "done"],
  fair: ["Fair", "due"],
  needs_work: ["Needs work", "due"],
  low: ["Low", "late"],
  watch: ["Watch", "due"],
  needs_attention: ["Needs attention", "late"],
};
var INS_STAGE = {
  early: "Early",
  building: "Building",
  established: "Established",
  maintenance: "Maintenance",
  resting: "Resting",
};
var INS_STATUS = {
  high: ["High", "late"],
  low: ["Low", "late"],
  off_target: ["Off target", "due"],
  borderline: ["Borderline", "due"],
  in_range: ["In range", "done"],
  improved: ["Improved", "done"],
};

var INS_MODELS = [
  ["claude-haiku-5-5", "Haiku: cheaper and faster (recommended)"],
  ["claude-sonnet-5-5", "Sonnet: more thorough, costs more"],
];
function insCfg() {
  appData.settings.ai = appData.settings.ai || { url: "", key: "", context: "" };
  return appData.settings.ai;
}
function insModel() {
  var m = insCfg().model;
  return INS_MODELS.some(function (x) {
    return x[0] === m;
  })
    ? m
    : INS_MODELS[0][0];
}
function insReady() {
  var c = insCfg();
  return !!(String(c.url || "").trim() && String(c.key || "").trim());
}
function insList(kind) {
  return (appData.insights || [])
    .filter(function (x) {
      return x && x.kind === kind;
    })
    .sort(function (a, b) {
      return a.end < b.end ? 1 : a.end > b.end ? -1 : (b.created || 0) - (a.created || 0);
    });
}
function insUnit(u) {
  return u === "iu" ? "IU" : u;
}
function insLogDate(l) {
  return l.date || String(l.at || "").slice(0, 10);
}
function insDow(dt) {
  return WEEKDAYS[parseDate(dt).getDay()] + " " + dt;
}

/* First day of the run the compound is on now: shots with gaps of 21 days or less count as one run. */
function insRunStart(cid, end) {
  var ds = Array.from(
    new Set(
      (appData.logs || [])
        .filter(function (l) {
          return l.compoundId === cid && l.status === "taken";
        })
        .map(insLogDate)
        .filter(function (x) {
          return x && x <= end;
        }),
    ),
  ).sort();
  if (!ds.length) return null;
  var i = ds.length - 1;
  if (daysBetween(ds[i], end) > 21) return null;
  while (i > 0 && daysBetween(ds[i - 1], ds[i]) <= 21) i--;
  return ds[i];
}

/* Everything the app can count by itself. The AI is told to use these numbers as they are. */
function insStats(start, end) {
  var today = todayIso(),
    days = [];
  for (var x = start; x <= end; x = addDays(x, 1)) days.push(x);
  var inPer = function (l) {
    var dt = insLogDate(l);
    return dt >= start && dt <= end;
  };
  var protos = sortProtocols(
    (appData.protocols || []).filter(function (p) {
      return (
        p.active ||
        (appData.logs || []).some(function (l) {
          return l.protocolId === p.id && inPer(l);
        })
      );
    }),
  );
  var rows = [],
    tot = { sched: 0, taken: 0 },
    seen = {};
  protos.forEach(function (p) {
    var c = compoundById(p.compoundId);
    if (!c) return;
    var sched = 0,
      taken = 0,
      missed = [];
    days.forEach(function (dy) {
      if (!isDue(p, dy)) return;
      doseSlots(p, dy).forEach(function (sl) {
        var g = logFor(p.id, dy, sl),
          ok = g && g.status === "taken";
        if (dy === today && !g) return; // still to come today
        if (g && g.status === "skipped") return; // b86: skipped on purpose, not a missed dose
        sched++;
        if (ok) taken++;
        else missed.push(insDow(dy) + (sl ? " " + sl.toUpperCase() : ""));
      });
    });
    var extra = (appData.logs || []).filter(function (l) {
      return l.protocolId === p.id && l.status === "taken" && inPer(l) && !isDue(p, insLogDate(l)) && scheduleKnown(p, insLogDate(l));
    }).length;
    var g = doseOn(p, end),
      run = insRunStart(c.id, end),
      from = run || p.startDate || null;
    var name = c.name;
    if (seen[name.toLowerCase()]) name = c.name + " (" + fmt(toNum(g.dose), 3) + " " + insUnit(g.unit) + ")";
    seen[name.toLowerCase()] = 1;
    tot.sched += sched;
    tot.taken += taken;
    rows.push({
      pid: p.id,
      cid: c.id,
      name: name,
      route: p.route || c.route || "SubQ",
      active: !!p.active,
      dose: fmt(toNum(g.dose), 3) + " " + insUnit(g.unit) + (p.split ? " per shot, AM + PM" : ""),
      schedule: scheduleText(p),
      phase: g.of ? "phase " + g.phase + " of " + g.of + (g.holding ? ", held" : "") : "",
      blend: blendText(p, g.dose, g.unit) || "",
      resting: !!(p.cycling && !cyclePosition(p, end).on),
      runStart: from,
      week: from && from <= end ? Math.floor(daysBetween(from, end) / 7) + 1 : null,
      sched: sched,
      taken: taken,
      extra: extra,
      pct: sched ? Math.round((taken / sched) * 100) : null,
      missed: missed,
      notes: p.notes || "",
    });
  });
  return {
    start: start,
    end: end,
    days: days.length,
    rows: rows,
    sched: tot.sched,
    taken: tot.taken,
    pct: tot.sched ? Math.round((tot.taken / tot.sched) * 100) : null,
    inPer: inPer,
  };
}

/* Latest result of each lab test up to a date. */
function insLabSnap(end, flaggedOnly) {
  var out = [];
  labTests().forEach(function (t) {
    var s = labSeries(t.id).filter(function (x) {
      return x.draw.date <= end;
    });
    if (!s.length) return;
    var last = s[s.length - 1],
      stt = labStatus(t, last.raw);
    if (flaggedOnly && !(stt === "hi" || stt === "lo" || stt === "tgt")) return;
    out.push({
      test: t.name,
      value: last.raw,
      unit: labUnit(t),
      lab_range: t.range || "",
      your_target: labTargetText(t),
      status: LAB_STATUS_TEXT[stt] || "no range",
      date: last.draw.date,
    });
  });
  return out;
}

/* ---------- flags and ratings: worked out by the app, never by the AI ----------
   Every report for the same data now gets the same flags in the same order and the same rating.
   Claude only explains them. */
var INS_SEV_RANK = { high: 0, medium: 1, low: 2 };
var INS_SEV = { high: ["Act on", "late"], medium: ["Check", "due"], low: ["Note", ""] };
var INS_TIERS = ["excellent", "good", "fair", "needs_work", "low"];
function insAvg(a) {
  return (
    a.reduce(function (x, y) {
      return x + y.v;
    }, 0) / a.length
  );
}
function insSortFlags(f) {
  return f
    .map(function (x, i) {
      x._i = i;
      return x;
    })
    .sort(function (a, b) {
      return INS_SEV_RANK[a.sev] - INS_SEV_RANK[b.sev] || a._i - b._i;
    })
    .map(function (x, i) {
      delete x._i;
      x.id = "F" + (i + 1);
      return x;
    });
}
/* Lab results outside the lab range (high priority) or off your own target (check). */
function insLabFlags(list) {
  return list.map(function (x) {
    var bad = x.status === LAB_STATUS_TEXT.hi || x.status === LAB_STATUS_TEXT.lo;
    var why = bad
      ? x.status.toLowerCase() + (x.lab_range ? " (" + x.lab_range + ")" : "")
      : "off your target" + (x.your_target ? " (" + x.your_target + ")" : "");
    return {
      sev: bad ? "high" : "medium",
      kind: "lab",
      title: x.test,
      text: x.test + " " + x.value + (x.unit ? " " + x.unit : "") + " on " + fullDate(x.date) + ": " + why + ".",
    };
  });
}
/* Home readings over the 90 days to the end date. Only rises are flagged. */
function insHomeFlags(end) {
  var out = [],
    ms = (appData.metrics || [])
      .filter(function (m) {
        return m.date <= end && m.date >= addDays(end, -90);
      })
      .sort(function (a, b) {
        return a.date < b.date ? -1 : 1;
      });
  if (!ms.length) return out;
  // [field, name, unit, rise that counts, level that counts (average of last 3), who sets that level]
  [
    // Home glucose meters can read up to 15% off, and diabetes cut-offs apply to lab results only,
    // so home glucose is only checked for a rise, and is set against the latest lab result (insLabGlucose).
    ["glucose", "Home-meter fasting glucose", "mmol/L", 0.4, null, ""],
    ["weight", "Weight", "lb", 4, null, ""],
    ["sbp", "Blood pressure, top number", "mmHg", 8, 135, "the home-reading limit Hypertension Canada uses"],
    [
      "dbp",
      "Blood pressure, bottom number",
      "mmHg",
      5,
      85,
      "the home-reading limit Hypertension Canada uses",
    ],
    ["hr", "Resting pulse", "bpm", 8, null, ""],
  ].forEach(function (rl) {
    var pts = ms
      .filter(function (m) {
        return m[rl[0]] !== "" && m[rl[0]] != null && isFinite(parseFloat(m[rl[0]]));
      })
      .map(function (m) {
        return { date: m.date, v: parseFloat(m[rl[0]]) };
      });
    if (!pts.length) return;
    var k = Math.min(3, Math.max(1, Math.floor(pts.length / 2))),
      last = pts.slice(-k),
      first = pts.slice(0, k);
    var la = insAvg(last),
      parts = [];
    if (pts.length >= 4) {
      var fa = insAvg(first);
      if (la - fa >= rl[3])
        parts.push(
          "up from about " +
            fmt(fa, 1) +
            " to " +
            fmt(la, 1) +
            " " +
            rl[2] +
            " between " +
            fullDate(first[0].date) +
            " and " +
            fullDate(last[last.length - 1].date),
        );
    }
    if (rl[4] !== null && la >= rl[4])
      parts.push("recent average " + fmt(la, 1) + " " + rl[2] + " is at or above " + rl[4] + ", " + rl[5]);
    if (!parts.length) return;
    var f = { sev: "medium", kind: "home", title: rl[1], text: rl[1] + ": " + parts.join("; ") + "." };
    if (rl[0] === "glucose") {
      var lab = insLabGlucose(end);
      if (lab) {
        f.text +=
          " Your latest lab fasting glucose was " + lab.value + " on " + fullDate(lab.date) + " (" + lab.status.toLowerCase() + ").";
        f.note =
          "Home meters can read up to 15% off, and the diabetes cut-offs only apply to lab results, so the lab value is the one to go by." +
          (lab.ok
            ? " Your lab value is normal. A rise on the same home meter can still be worth watching: if it keeps climbing, mention it at your next blood test."
            : " Your lab value is also outside the lab range, so raise it with your clinician.");
        if (lab.ok) f.sev = "low";
        // An out-of-range lab glucose is already flagged by the lab rules, so this stays "Check".
        else f.sev = "medium";
      }
    }
    out.push(f);
  });
  var lastDate = ms[ms.length - 1].date;
  if (daysBetween(lastDate, end) > 7)
    out.push({
      sev: "low",
      kind: "data",
      title: "Home readings",
      text: "No home readings logged since " + fullDate(lastDate) + ", so recent trends cannot be checked.",
      note: "Log weight and fasting glucose at least once a week so these reports can spot changes early.",
    });
  return out;
}
/* Latest lab fasting glucose up to a date, if a lab test for it exists. */
function insLabGlucose(end) {
  var t = labTests().find(function (x) {
    return /glucose/i.test(x.name) && /fast/i.test(x.name);
  });
  if (!t) return null;
  var ser = labSeries(t.id).filter(function (x) {
    return x.draw.date <= end;
  });
  if (!ser.length) return null;
  var last = ser[ser.length - 1],
    st = labStatus(t, last.raw);
  return {
    value: last.raw.split("/")[0] + " " + labUnit(t),
    date: last.draw.date,
    status: LAB_STATUS_TEXT[st] || "no range",
    ok: st === "ok" || st === "",
  };
}
/* Fixed wording for missed doses, with the pattern if there is one. */
function insMissNote(missed) {
  var am = missed.filter(function (x) {
      return / AM$/.test(x);
    }).length,
    pm = missed.filter(function (x) {
      return / PM$/.test(x);
    }).length,
    days = missed.map(function (x) {
      return x.slice(0, 3);
    }),
    pat = "";
  if (missed.length > 1 && pm === missed.length) pat = "All were evening doses. ";
  else if (missed.length > 1 && am === missed.length) pat = "All were morning doses. ";
  else if (
    missed.length > 1 &&
    days.every(function (x) {
      return x === days[0];
    })
  )
    pat = "All fell on a " + days[0] + ". ";
  return (
    pat +
    "If any were taken but not logged, log them on the right day. Otherwise nothing to do unless it keeps happening."
  );
}
/* Everything the protocol report must cover. */
function insProtoFlags(S, labSnap) {
  var f = insLabFlags(labSnap).concat(insHomeFlags(S.end));
  S.rows.forEach(function (r0) {
    if (r0.extra)
      f.push({
        sev: "medium",
        kind: "dose",
        title: r0.name,
        text:
          r0.name +
          ": " +
          r0.extra +
          " dose" +
          (r0.extra === 1 ? "" : "s") +
          " logged on a day it is not scheduled.",
        note: "If it was a real extra shot, your weekly total was higher than planned. If it was logged on the wrong day, move it in History so adherence and stock stay right.",
      });
    if (r0.missed.length)
      f.push({
        sev: "low",
        kind: "dose",
        title: r0.name,
        text: r0.name + ": missed " + r0.missed.join(", ") + ".",
        note: insMissNote(r0.missed),
      });
  });
  // Compounds taken in the 21 days before the end date that have no protocol in this report.
  var inRows = {};
  S.rows.forEach(function (r0) {
    inRows[r0.cid] = 1;
  });
  var loose = {};
  (appData.logs || []).forEach(function (l) {
    var dt = insLogDate(l);
    if (l.status === "taken" && l.compoundId && !inRows[l.compoundId] && dt <= S.end && dt > addDays(S.end, -21))
      loose[l.compoundId] = 1;
  });
  var names = Object.keys(loose).map(compoundName).filter(Boolean).sort();
  if (names.length)
    f.push({
      sev: "low",
      kind: "data",
      title: "Not on a protocol",
      text:
        names.join(", ") +
        (names.length === 1 ? " was" : " were") +
        " logged in the last 3 weeks but " +
        (names.length === 1 ? "is" : "are") +
        " not on a running protocol, so " +
        (names.length === 1 ? "it is" : "they are") +
        " not reviewed here.",
      note:
        "Add a protocol for " +
        (names.length === 1 ? "it" : "each") +
        " if you want it covered in these reports.",
    });
  return insSortFlags(f);
}
function insProtoRating(pct, flags) {
  var base = pct === null ? 1 : pct >= 90 ? 0 : pct >= 80 ? 1 : pct >= 65 ? 2 : pct >= 50 ? 3 : 4;
  var high = flags.filter(function (x) {
    return x.sev === "high";
  }).length;
  var idx = Math.min(4, base + (high ? 1 : 0)),
    lbl = function (i) {
      return INS_RATING[INS_TIERS[i]][0];
    };
  var why =
    (pct === null ? "No doses were scheduled in this period" : pct + "% of doses logged rates " + lbl(base)) +
    (high
      ? "; lowered one step for " + high + " result" + (high === 1 ? "" : "s") + " outside the lab range"
      : "") +
    ".";
  return { rating: INS_TIERS[idx], why: why };
}
function insLabRating(flags) {
  var high = flags.filter(function (x) {
      return x.sev === "high";
    }).length,
    med = flags.filter(function (x) {
      return x.sev === "medium";
    }).length;
  return high
    ? {
        rating: "needs_attention",
        why: high + " result" + (high === 1 ? "" : "s") + " outside the lab range on this draw.",
      }
    : med
      ? {
          rating: "watch",
          why: med + " result" + (med === 1 ? "" : "s") + " off your own target on this draw.",
        }
      : { rating: "good", why: "Every result on this draw is in range." };
}

/* ---------- saved compound write-ups ----------
   "What to expect" and "watch for" depend on the compound, dose and stage, not on this week's log,
   so each is written once and reused. Stage is worked out by the app. */
function insStage(r0) {
  if (r0.resting) return "resting";
  if (!r0.week || r0.week <= 2) return "early";
  if (r0.week <= 8) return "building";
  if (r0.week <= 20) return "established";
  return "maintenance";
}
function insGuideKey(r0) {
  return [compoundName(r0.cid).toLowerCase(), r0.dose, r0.route, r0.blend || "", insStage(r0)].join("|");
}
function insGuideId(key) {
  var h = 0;
  for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return "g-" + (h >>> 0).toString(36);
}
function insGuideFor(r0) {
  var key = insGuideKey(r0);
  return (
    (appData.insGuides || []).find(function (g) {
      return g.key === key;
    }) || null
  );
}

/* ---------- prompts ---------- */
var INS_STYLE = [
  "The reader is an informed layperson, not a doctor. Plain language comes first: the first time you use a medical term or abbreviation, explain it in a few words in brackets.",
  'Be direct, specific and short. No pep talk, no filler, no general disclaimers, no "everyone is different".',
  "Use only the data you are given. Never invent doses, dates, symptoms, readings, lab values or study figures. If you cite a study result, it must be one you are sure of.",
  'Read "about_me" before judging anything. A result that is expected for this person (for example very low LH and FSH, the pituitary signals to the testes, while on prescribed testosterone) is not a problem: say once that it is expected and why, then move on.',
  "Only suggest raising something with a clinician when there is a specific finding to raise, and then say exactly what to raise.",
  "Home readings come from the person's own devices. A home glucose meter can read up to 15% off, and diabetes cut-offs for glucose apply to lab results only. When a lab result for the same measure exists, go by the lab result and do not blame a compound for a home-meter number the lab does not confirm.",
].join("\n");