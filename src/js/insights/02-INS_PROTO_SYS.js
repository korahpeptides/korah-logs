

var INS_PROTO_SYS =
  "You write a review of one person's self-directed peptide and hormone protocol from the log their tracking app sends you.\n\n" +
  INS_STYLE +
  "\n\n" +
  [
    "Rules for this review:",
    "- Adherence percentages, dose counts and week numbers are already calculated by the app. Use them exactly. Do not recalculate.",
    '- "shot_notes" are the person\'s own notes on their shots. Treat them as their symptom and effect reports.',
    '- "daily_check_ins" are the person\'s own 1 to 5 scores, already averaged by the app. Use the averages exactly, and read each with what 1 and 5 mean for that question. Mention one that moved by about a point or more, and say which change in "around_changes" it lines up with, as timing and not as proof of cause. If it is missing, nothing was scored: leave it out.',
    '- "compound_guides_needed" lists compounds that have no saved write-up yet. Write one compound_guides entry for each, using its ref: what is typically reported at that stage and dose, and what to watch for. These are saved and reused for weeks, so keep them general to the compound, dose and stage, not to this week. Most research peptides have little human data: when that is so, say it in one clause and still give what is known from animal studies or common use, labelled as such. Never write "no information is available". If the list is empty, return an empty compound_guides.',
    "- Advice tied to this person's data belongs in the recommendations. If nothing logged could show whether a compound is working, a recommendation can name the one measurement that would.",
    "- Interactions: flag only real overlaps among the active compounds (same receptor or pathway, stacked side effects, effects on the lab values given). Do not invent interactions.",
    "- Lab notes: say how the lab snapshot bears on the current stack, and how old the labs are relative to compounds started since.",
    "- If a previous report is included, say whether its recommendations were followed where the data shows it.",
    "- Recommendations: at most five, most important first, each concrete.",
    '- "must_cover_flags" is the list of findings the app has already picked out that need your explanation, most important first. Write exactly one flag_notes entry for every one, using its id. Do not drop, merge or reorder them. Routine findings (missed or extra doses, gaps in logging) are explained by the app and are not in this list.',
    '- The headline must lead with the first flag in must_cover_flags if there is one. The summary must mention every flag marked "high".',
    '- The rating is already set by the app and given in "rating". Do not change it or work out your own.',
  ].join("\n");

var INS_LAB_SYS =
  "You analyse one person's blood test history, sent by their tracking app, in the context of the compounds they take.\n\n" +
  INS_STYLE +
  "\n\n" +
  [
    "Rules for this analysis:",
    "- Focus on the focus draw, compared with earlier draws. Say which way each important marker moved and by roughly how much.",
    "- Use the status given for each result (above or below the lab range, off the person's own target, in range). Do not re-flag a value the data marks in range, but do note an in-range value that is moving steadily toward a limit.",
    "- Link changes to the start and stop dates and current protocols only where the timing and the known mechanism fit. Say how sure you are in plain words.",
    "- Note draw conditions that change a result (not fasted, worked out before, time of day for testosterone or cortisol, a statin).",
    "- Watch for the same test under two names or in two units, and say so instead of treating it as a real change.",
    "- Recommendations: at most five, most important first, each concrete. Retest suggestions must say which tests and roughly when.",
    '- "must_cover_flags" is the list of results the app has already picked out on the focus draw, most important first. Write exactly one flag_notes entry for every flag, using its id. Do not drop, merge or reorder them. Each flagged test must also appear in "findings".',
    "- The headline must lead with the first flag in must_cover_flags if there is one.",
    '- The rating is already set by the app and given in "rating". Do not change it or work out your own.',
  ].join("\n");

var INS_REC = {
  type: "object",
  required: ["title", "why", "action", "priority"],
  properties: {
    title: { type: "string", description: "Short and imperative, under 9 words." },
    why: {
      type: "string",
      description: "One or two sentences: the finding in this person's data that prompts it.",
    },
    action: { type: "string", description: "Exactly what to do." },
    priority: { type: "string", enum: ["high", "medium", "low"] },
  },
};
var INS_FLAGNOTES = {
  type: "array",
  description: "Exactly one entry per flag in must_cover_flags, same ids, same order.",
  items: {
    type: "object",
    required: ["id", "explanation"],
    properties: {
      id: { type: "string", description: "The flag id, for example F1." },
      explanation: {
        type: "string",
        description:
          "Two or three plain sentences: what it means for this person, the likely reason from their data, and what to do.",
      },
    },
  },
};
var INS_PROTO_TOOL = {
  name: "protocol_report",
  description: "Return the protocol review.",
  input_schema: {
    type: "object",
    required: [
      "headline",
      "summary",
      "flag_notes",
      "compound_guides",
      "interactions",
      "lab_notes",
      "recommendations",
    ],
    properties: {
      headline: {
        type: "string",
        description: "One sentence. Leads with the first flag in must_cover_flags if there is one.",
      },
      summary: { type: "string", description: "Three to five sentences." },
      flag_notes: INS_FLAGNOTES,
      compound_guides: {
        type: "array",
        description: "One entry per item in compound_guides_needed. Empty if none are needed.",
        items: {
          type: "object",
          required: ["ref", "expect", "watch"],
          properties: {
            ref: { type: "string", description: "The ref from compound_guides_needed, for example C1." },
            expect: {
              type: "string",
              description: "What is typically reported at this stage and dose, two or three sentences.",
            },
            watch: {
              type: "array",
              items: { type: "string" },
              description: "Two to five short side effects or signs to watch, in plain words.",
            },
          },
        },
      },
      interactions: {
        type: "array",
        description: "Real overlaps only. Empty if none.",
        items: {
          type: "object",
          required: ["title", "detail"],
          properties: { title: { type: "string" }, detail: { type: "string" } },
        },
      },
      lab_notes: {
        type: "array",
        items: { type: "string" },
        description: "Short notes on the lab snapshot as it bears on the stack. Empty if no labs.",
      },
      recommendations: { type: "array", items: INS_REC, description: "At most five, most important first." },
    },
  },
};
var INS_LAB_TOOL = {
  name: "lab_report",
  description: "Return the lab analysis.",
  input_schema: {
    type: "object",
    required: [
      "headline",
      "summary",
      "flag_notes",
      "findings",
      "observations",
      "recommendations",
      "clinician_questions",
    ],
    properties: {
      headline: { type: "string", description: "One sentence. Leads with flag F1 if there is one." },
      summary: { type: "string", description: "Three to five sentences." },
      flag_notes: INS_FLAGNOTES,
      findings: {
        type: "array",
        description: "Flagged results and noteworthy changes only, most important first.",
        items: {
          type: "object",
          required: ["test", "status", "detail"],
          properties: {
            test: { type: "string", description: "Test name as given." },
            status: {
              type: "string",
              enum: ["high", "low", "off_target", "borderline", "in_range", "improved"],
            },
            detail: {
              type: "string",
              description:
                "Value, the change from earlier draws, the likely reason, plain words. Two or three sentences.",
            },
          },
        },
      },
      observations: {
        type: "array",
        description:
          "Patterns across several tests, links to compounds, draw-condition and data-quality issues.",
        items: {
          type: "object",
          required: ["title", "detail"],
          properties: { title: { type: "string" }, detail: { type: "string" } },
        },
      },
      recommendations: { type: "array", items: INS_REC, description: "At most five, most important first." },
      clinician_questions: {
        type: "array",
        items: { type: "string" },
        description: "Specific questions to bring to the clinician who ordered the labs. Empty if none.",
      },
    },
  },
};
var INS_PING_TOOL = {
  name: "ping",
  description: "Confirm the connection works.",
  input_schema: { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] },
};

/* ---------- the call ---------- */
var insNoTemp = false; // set if the service refuses the temperature setting, so it is not sent again
async function insCall(system, user, tool, maxTok) {
  try {
    return await insCall0(system, user, tool, maxTok, !insNoTemp);
  } catch (e) {
    if (!insNoTemp && /temperature/i.test((e && e.message) || "")) {
      insNoTemp = true;
      return insCall0(system, user, tool, maxTok, false);
    }
    throw e;
  }
}
async function insCall0(system, user, tool, maxTok, useTemp) {
  var c = insCfg(),
    ctl = new AbortController(),
    tm = setTimeout(function () {
      ctl.abort();
    }, 240000);
  try {
    var res = await fetch(String(c.url).trim(), {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json", "X-App-Key": String(c.key).trim() },
      body: JSON.stringify({
        model: insModel(),
        max_tokens: maxTok || 8000,
        temperature: useTemp ? 0 : undefined,
        system: system,
        messages: [{ role: "user", content: user }],
        tools: [tool],
        tool_choice: { type: "tool", name: tool.name },
      }),
    });
    var txt = await res.text(),
      j = null;
    try {
      j = JSON.parse(txt);
    } catch (x) {}
    if (!res.ok) {
      if (res.status === 401)
        throw new Error("The access key does not match the APP_KEY saved in your Worker.");
      var m = j && j.error ? j.error.message || j.error : "";
      throw new Error(
        m ? "The AI service said: " + m : "The AI service answered with error " + res.status + ".",
      );
    }
    if (j && j.stop_reason === "max_tokens")
      throw new Error("The report ran too long and was cut off. Try a shorter period.");
    var b =
      j &&
      (j.content || []).find(function (x) {
        return x.type === "tool_use";
      });
    if (!b || !b.input) throw new Error("The AI reply came back empty. Try again.");
    return { out: b.input, model: j.model || "", usage: j.usage || null };
  } catch (e) {
    if (e && e.name === "AbortError") throw new Error("No answer after 4 minutes. Try again.");
    if (e instanceof TypeError)
      throw new Error(
        "Could not reach your Worker. Check the Worker address under AI connection, and that you are online.",
      );
    throw e;
  } finally {
    clearTimeout(tm);
  }
}

/* ---------- building and saving reports ---------- */
async function insRunProtocol(start, end, id) {
  var S = insStats(start, end);
  if (!S.rows.length) throw new Error("No protocols ran in that period.");
  var prev = insList("protocol").filter(function (x) {
    return x.id !== id && x.end < end;
  })[0];
  var logs = (appData.logs || []).filter(S.inPer);
  var labSnap = insLabSnap(end, true),
    flags = insProtoFlags(S, labSnap),
    R = insProtoRating(S.pct, flags);
  var need = [];
  S.rows.forEach(function (r0) {
    if (
      !insGuideFor(r0) &&
      !need.some(function (x) {
        return insGuideKey(x.r0) === insGuideKey(r0);
      })
    )
      need.push({ ref: "C" + (need.length + 1), r0: r0 });
  });
  var payload = {
    about_me: insCfg().context || "(not given)",
    period: { from: start, to: end, days: S.days, today: todayIso() },
    must_cover_flags: flags
      .filter(function (f) {
        return !f.note;
      })
      .map(function (f) {
        return { id: f.id, priority: f.sev, finding: f.text };
      }),
    rating: { value: INS_RATING[R.rating][0], reason: R.why },
    compound_guides_needed: need.map(function (x) {
      return {
        ref: x.ref,
        compound: compoundName(x.r0.cid),
        dose: x.r0.dose,
        route: x.r0.route,
        blend_per_shot: x.r0.blend || undefined,
        stage: insStage(x.r0),
        week_on_compound: x.r0.week,
      };
    }),
    overall_adherence: { doses_scheduled: S.sched, doses_taken: S.taken, percent: S.pct },
    protocols: S.rows.map(function (r0) {
      return {
        compound: r0.name,
        route: r0.route,
        dose_now: r0.dose,
        schedule: r0.schedule,
        phase: r0.phase || undefined,
        blend_per_shot: r0.blend || undefined,
        resting_in_cycle: r0.resting || undefined,
        paused: r0.active ? undefined : true,
        current_run_started: r0.runStart,
        week_on_compound: r0.week,
        doses_scheduled: r0.sched,
        doses_taken: r0.taken,
        adherence_percent: r0.pct,
        extra_doses_off_schedule: r0.extra || undefined,
        missed: r0.missed.length ? r0.missed : undefined,
        protocol_notes: r0.notes || undefined,
      };
    }),
    one_off_shots: logs
      .filter(function (l) {
        return !l.protocolId && l.status === "taken";
      })
      .map(function (l) {
        return { date: insLogDate(l), compound: compoundName(l.compoundId), dose: fmtAmount(toNum(l.doseMg), compoundById(l.compoundId)) };
      }),
    shot_notes: logs
      .filter(function (l) {
        return l.notes;
      })
      .map(function (l) {
        return { date: insLogDate(l), compound: compoundName(l.compoundId), note: l.notes };
      }),
    home_readings: (appData.metrics || [])
      .filter(function (m) {
        return m.date <= end && m.date >= addDays(end, -90);
      })
      .sort(function (a, b) {
        return a.date < b.date ? -1 : 1;
      })
      .map(function (m) {
        var o = { date: m.date };
        METRICS.forEach(function (f) {
          if (m[f[0]] !== "" && m[f[0]] != null) o[f[1] + " (" + f[2] + ")"] = m[f[0]];
        });
        if (m.notes) o.notes = m.notes;
        return o;
      }),
    daily_check_ins: ckForInsights(start, end),
    lab_snapshot: labSnap,
    latest_lab_draw:
      (
        labDraws()
          .filter(function (x) {
            return x.date <= end;
          })
          .slice(-1)[0] || {}
      ).date || "none",
    starts_and_stops_last_120_days: labEvents().filter(function (e) {
      return e.date <= end && e.date >= addDays(end, -120);
    }),
    previous_report: prev
      ? {
          period: prev.start + " to " + prev.end,
          rating: prev.rating || prev.ai.rating,
          headline: prev.ai.headline,
          recommendations: insFix(prev.ai).recommendations.map(function (x) {
            return x.title;
          }),
        }
      : undefined,
  };
  var res = await insCall(
    INS_PROTO_SYS,
    "Review my protocol for " +
      fullDate(start) +
      " to " +
      fullDate(end) +
      ". My log:\n\n" +
      JSON.stringify(payload, null, 1),
    INS_PROTO_TOOL,
    8000,
  );
  // Save the new write-ups, then copy each compound's write-up into the report so it never changes later.
  appData.insGuides = appData.insGuides || [];
  insArr(res.out.compound_guides).forEach(function (g) {
    var x = need.find(function (n) {
      return (
        n.ref ===
        String(g && g.ref)
          .trim()
          .toUpperCase()
      );
    });
    if (!x || !g.expect) return;
    var key = insGuideKey(x.r0);
    if (insGuideFor(x.r0)) return;
    appData.insGuides.push({
      id: insGuideId(key),
      key: key,
      compound: compoundName(x.r0.cid),
      dose: x.r0.dose,
      stage: insStage(x.r0),
      expect: String(g.expect),
      watch: insArr(g.watch).map(String),
      created: Date.now(),
      model: res.model,
    });
  });
  var guides = S.rows.map(function (r0) {
    var g = insGuideFor(r0);
    return { name: r0.name, stage: insStage(r0), expect: g ? g.expect : "", watch: g ? g.watch : [] };
  });
  return insSave({
    id: id || "ins-" + newId(),
    kind: "protocol",
    guides: guides,
    start: start,
    end: end,
    created: Date.now(),
    model: res.model,
    ai: res.out,
    rating: R.rating,
    ratingWhy: R.why,
    flags: flags,
    stats: {
      sched: S.sched,
      taken: S.taken,
      pct: S.pct,
      rows: S.rows.map(function (r0) {
        return {
          name: r0.name,
          week: r0.week,
          dose: r0.dose,
          schedule: r0.schedule,
          sched: r0.sched,
          taken: r0.taken,
          pct: r0.pct,
        };
      }),
    },
  });
}