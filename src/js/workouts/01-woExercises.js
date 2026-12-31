/*! © 2026 Korah Peptides. All rights reserved. */
// Workouts tab (b101, personal build only): routines, live logging with a rest timer, history, exercises, Hevy import.
//
// Data (synced, see SYNC_LISTS):
//   workouts    {id, title, start:"YYYY-MM-DDTHH:MM", end, notes, ex:[{n:name, note, rest, sets:[{w,r,d,s,t}]}]}
//               w weight lb, r reps, d distance, s seconds, t set type ("" normal, W warm-up, D drop, F failure)
//   woRoutines  {id, name, order, ex:[same as a workout]}
//   woExercises {id, name, type, muscle, equip}   only the user's own exercises; the common ones are WO_LIST
// The workout being done now is NOT in appData: it lives on this device only (localStorage WO_LIVE_KEY) until Finish.
var WO_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M7 7v10M4.5 9v6M17 7v10M19.5 9v6M7 12h10M2.5 11v2M21.5 11v2"/></svg>';
var WO_MUSCLES = ["Abdominals", "Abductors", "Adductors", "Biceps", "Calves", "Cardio", "Chest", "Forearms", "Full Body", "Glutes", "Hamstrings", "Lats", "Lower Back", "Neck", "Quadriceps", "Shoulders", "Traps", "Triceps", "Upper Back", "Other"];
var WO_EQUIP = ["None", "Barbell", "Dumbbell", "Kettlebell", "Machine", "Cable", "Plate", "Band", "Other"];
// type: wr weight and reps · r reps · s time · ds distance and time · wds weight, distance and time (b103)
var WO_TYPES = { wr: "Weight and reps", r: "Reps only", s: "Time", ds: "Distance and time", wds: "Weight, distance and time" };
// name | type | muscle | equipment
var WO_LIST = [
  "Ab Wheel|r|Abdominals|Other", "Arnold Press (Dumbbell)|wr|Shoulders|Dumbbell", "Back Extension (Hyperextension)|wr|Lower Back|None",
  "Back Extension (Machine)|wr|Lower Back|Machine", "Back Extension (Weighted Hyperextension)|wr|Lower Back|Plate",
  "Bench Press (Barbell)|wr|Chest|Barbell", "Bench Press (Dumbbell)|wr|Chest|Dumbbell", "Bench Press - Close Grip (Barbell)|wr|Triceps|Barbell",
  "Bent Over Row (Barbell)|wr|Upper Back|Barbell", "Bicep Curl (Barbell)|wr|Biceps|Barbell", "Bicep Curl (Cable)|wr|Biceps|Cable",
  "Bicep Curl (Dumbbell)|wr|Biceps|Dumbbell", "Bicep Curl (Machine)|wr|Biceps|Machine", "Bulgarian Split Squat|wr|Quadriceps|None",
  "Bulgarian Split Squat (Dumbbell)|wr|Quadriceps|Dumbbell", "Butterfly (Pec Deck)|wr|Chest|Machine", "Cable Crunch|wr|Abdominals|Cable",
  "Calf Press (Machine)|wr|Calves|Machine", "Chest Dip|r|Chest|None", "Chest Fly (Band)|wr|Chest|Band", "Chest Fly (Cable)|wr|Chest|Cable",
  "Chest Fly (Dumbbell)|wr|Chest|Dumbbell", "Chest Fly (Machine)|wr|Chest|Machine", "Chest Press (Machine)|wr|Chest|Machine",
  "Chest Supported Incline Row (Dumbbell)|wr|Upper Back|Dumbbell", "Chin Up|r|Lats|None", "Crunch|r|Abdominals|None", "Crunch (Machine)|wr|Abdominals|Machine",
  "Cycling|ds|Cardio|Other", "Dead Bug|r|Abdominals|None", "Dead Hang|s|Forearms|None", "Deadlift (Barbell)|wr|Glutes|Barbell",
  "Deadlift (Trap Bar)|wr|Glutes|Barbell", "Decline Crunch|r|Abdominals|None", "Dumbbell Row|wr|Upper Back|Dumbbell", "Elliptical|ds|Cardio|Machine",
  "Face Pull|wr|Shoulders|Cable", "Farmers Walk|ds|Forearms|Dumbbell", "Front Raise (Band)|wr|Shoulders|Band", "Front Raise (Cable)|wr|Shoulders|Cable",
  "Front Raise (Dumbbell)|wr|Shoulders|Dumbbell", "Glute Bridge|r|Glutes|None", "Glute Kickback (Machine)|wr|Glutes|Machine", "Goblet Squat|wr|Quadriceps|Dumbbell",
  "Hack Squat (Machine)|wr|Quadriceps|Machine", "Hammer Curl (Cable)|wr|Biceps|Cable", "Hammer Curl (Dumbbell)|wr|Biceps|Dumbbell", "Hanging Leg Raise|r|Abdominals|None",
  "Hip Abduction (Machine)|wr|Abductors|Machine", "Hip Adduction (Machine)|wr|Adductors|Machine", "Hip Thrust (Barbell)|wr|Glutes|Barbell",
  "Hip Thrust (Machine)|wr|Glutes|Machine", "Incline Bench Press (Barbell)|wr|Chest|Barbell", "Incline Bench Press (Dumbbell)|wr|Chest|Dumbbell",
  "Inverted Row|r|Upper Back|None", "Iso-Lateral Row (Machine)|wr|Upper Back|Machine", "Kettlebell Swing|wr|Glutes|Kettlebell", "Lat Pulldown (Cable)|wr|Lats|Cable",
  "Lat Pulldown (Machine)|wr|Lats|Machine", "Lateral Raise (Cable)|wr|Shoulders|Cable", "Lateral Raise (Dumbbell)|wr|Shoulders|Dumbbell",
  "Lateral Raise (Machine)|wr|Shoulders|Machine", "Leg Extension (Machine)|wr|Quadriceps|Machine", "Leg Press (Machine)|wr|Quadriceps|Machine",
  "Leg Press Horizontal (Machine)|wr|Quadriceps|Machine", "Lunge|r|Quadriceps|None", "Lunge (Dumbbell)|wr|Quadriceps|Dumbbell", "Lying Leg Curl (Machine)|wr|Hamstrings|Machine",
  "Overhead Press (Barbell)|wr|Shoulders|Barbell", "Overhead Press (Dumbbell)|wr|Shoulders|Dumbbell", "Overhead Triceps Extension (Cable)|wr|Triceps|Cable",
  "Overhead Triceps Extension (Dumbbell)|wr|Triceps|Dumbbell", "Pallof Press (Cable)|wr|Abdominals|Cable", "Plank|s|Abdominals|None", "Preacher Curl (Machine)|wr|Biceps|Machine",
  "Pull Up|r|Lats|None", "Pull Up (Assisted)|wr|Lats|Machine", "Push Up|r|Chest|None", "Rear Delt Fly (Cable)|wr|Shoulders|Cable", "Rear Delt Fly (Dumbbell)|wr|Shoulders|Dumbbell",
  "Rear Delt Fly (Machine)|wr|Shoulders|Machine", "Reverse Curl (Barbell)|wr|Forearms|Barbell", "Romanian Deadlift (Barbell)|wr|Hamstrings|Barbell",
  "Romanian Deadlift (Dumbbell)|wr|Hamstrings|Dumbbell", "Rowing Machine|ds|Cardio|Machine", "Running|ds|Cardio|None", "Russian Twist|r|Abdominals|None",
  "Seated Cable Row - Bar Grip|wr|Upper Back|Cable", "Seated Cable Row - V Grip (Cable)|wr|Upper Back|Cable", "Seated Calf Raise|wr|Calves|Machine",
  "Seated Incline Curl (Dumbbell)|wr|Biceps|Dumbbell", "Seated Leg Curl (Machine)|wr|Hamstrings|Machine", "Seated Shoulder Press (Machine)|wr|Shoulders|Machine",
  "Shrug (Barbell)|wr|Traps|Barbell", "Shrug (Dumbbell)|wr|Traps|Dumbbell", "Side Plank|s|Abdominals|None", "Single Arm Cable Row|wr|Upper Back|Cable",
  "Single Leg Romanian Deadlift (Dumbbell)|wr|Hamstrings|Dumbbell", "Skullcrusher (Barbell)|wr|Triceps|Barbell", "Sled Push|wds|Quadriceps|Other",
  "Sled Push (Duration)|wds|Quadriceps|Other", "Squat (Barbell)|wr|Quadriceps|Barbell", "Squat (Bodyweight)|r|Quadriceps|None", "Squat (Smith Machine)|wr|Quadriceps|Machine",
  "Stair Machine|ds|Cardio|Machine", "Standing Calf Raise (Machine)|wr|Calves|Machine", "Step Up (Dumbbell)|wr|Quadriceps|Dumbbell", "Straight Arm Lat Pulldown (Cable)|wr|Lats|Cable",
  "Stretching|s|Full Body|None", "T Bar Row|wr|Upper Back|Machine", "Treadmill|ds|Cardio|Machine", "Triceps Dip|r|Triceps|None", "Triceps Extension (Machine)|wr|Triceps|Machine",
  "Triceps Pushdown|wr|Triceps|Cable", "Triceps Rope Pushdown|wr|Triceps|Cable", "Upright Row (Barbell)|wr|Shoulders|Barbell", "Walking|ds|Cardio|None",
  "Wrist Curl (Dumbbell)|wr|Forearms|Dumbbell", "Yoga|s|Full Body|None",
].map(function (x) {
  var p = x.split("|");
  return { name: p[0], type: p[1], muscle: p[2], equip: p[3] };
});
var WO_BY_NAME = {};
WO_LIST.forEach(function (x) {
  WO_BY_NAME[x.name] = x;
});

function woExercise(name) {
  return (
    (appData.woExercises || []).find(function (x) {
      return x.name === name;
    }) ||
    WO_BY_NAME[name] || { name: name, type: "wr", muscle: "Other", equip: "Other" }
  );
}
function woAllExercises() {
  var own = appData.woExercises || [],
    taken = {};
  own.forEach(function (x) {
    taken[x.name] = 1;
  });
  return own
    .concat(
      WO_LIST.filter(function (x) {
        return !taken[x.name];
      }),
    )
    .sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
}
// a first guess at muscle and equipment for an exercise that isn't in the list; the user can change it
function woGuess(name) {
  var rules = [
      [/calf|calves/i, "Calves"], [/shrug/i, "Traps"], [/upper back|\brow\b/i, "Upper Back"], [/shoulder|rotator|raise|delt|overhead press/i, "Shoulders"],
      [/tricep|pushdown/i, "Triceps"], [/bicep|curl/i, "Biceps"], [/chest|bench|fly|pec/i, "Chest"], [/pulldown|pull ?up|chin/i, "Lats"], [/leg curl|hamstring|romanian/i, "Hamstrings"],
      [/glute|hip thrust|deadlift/i, "Glutes"], [/squat|lunge|leg press|quad|sled/i, "Quadriceps"], [/crunch|plank|\bab\b|core/i, "Abdominals"], [/run|walk|bike|cardio|cycl/i, "Cardio"],
    ],
    eq = [[/dumbbell/i, "Dumbbell"], [/barbell/i, "Barbell"], [/cable|rope/i, "Cable"], [/machine/i, "Machine"], [/band/i, "Band"], [/kettlebell/i, "Kettlebell"]],
    hit = function (list) {
      var m = list.find(function (x) {
        return x[0].test(name);
      });
      return m ? m[1] : "Other";
    };
  return { muscle: hit(rules), equip: hit(eq) };
}

/* ---------- numbers and text ---------- */
function woNum(v) {
  var n = parseFloat(String(v == null ? "" : v).replace(",", "."));
  return isFinite(n) && n >= 0 ? n : null;
}
// "1:30" or "90" -> 90
function woSecs(v) {
  var t = String(v == null ? "" : v).trim();
  if (!t) return null;
  if (t.indexOf(":") < 0) return woNum(t);
  return t.split(":").reduce(function (a, x) {
    return a * 60 + (parseInt(x, 10) || 0);
  }, 0);
}
function woClock(s) {
  s = Math.max(0, Math.round(s || 0));
  var h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    x = String(s % 60).padStart(2, "0");
  return h ? h + ":" + String(m).padStart(2, "0") + ":" + x : m + ":" + x;
}
function woMins(w) {
  var a = new Date(w.start),
    b = new Date(w.end || w.start),
    m = Math.round((b - a) / 6e4);
  return isFinite(m) && m > 0 ? m : 0;
}
function woDur(m) {
  return m >= 60 ? Math.floor(m / 60) + "h " + (m % 60) + "min" : m + "min";
}
function woVolume(w) {
  return (w.ex || []).reduce(function (a, x) {
    return x.sets.reduce(function (b, s) {
      return b + (s.w || 0) * (s.r || 0);
    }, a);
  }, 0);
}
function woSetCount(w) {
  return (w.ex || []).reduce(function (a, x) {
    return a + x.sets.length;
  }, 0);
}
function woFields(type) {
  return { wr: ["w", "r"], r: ["r"], s: ["s"], ds: ["d", "s"], wds: ["w", "d", "s"] }[type] || ["w", "r"];
}
function woFieldName(k) {
  return { w: "lbs", r: "Reps", s: "Time", d: "Distance", h: "Heart rate" }[k];
}
function woShow(k, v) {
  return v == null || v === "" ? "" : k === "s" ? woClock(v) : fmt(v, 2).replace(/,/g, "");
}
function woSetText(s) {
  var p = [];
  if (s.w != null) p.push(fmt(s.w, 2) + " lbs" + (s.r != null ? " × " + fmt(s.r, 0) : s.d != null || s.s ? "" : " × –"));
  else if (s.r != null) p.push(fmt(s.r, 0) + " reps");
  if (s.d != null) p.push("distance " + fmt(s.d, 2));
  if (s.s) p.push(woClock(s.s));
  if (s.h != null) p.push(fmt(s.h, 0) + " bpm");
  return p.join(" · ") || "–";
}
function woList() {
  return (appData.workouts || []).slice().sort(function (a, b) {
    return a.start < b.start ? 1 : a.start > b.start ? -1 : 0;
  });
}
// past sessions of one exercise, newest first: [{w: workout, sets, note}]
function woSessions(name, skipId) {
  var out = [];
  woList().forEach(function (w) {
    if (w.id === skipId) return;
    var sets = [],
      note = "";
    (w.ex || []).forEach(function (x) {
      if (x.n === name) {
        sets = sets.concat(x.sets);
        note = note || x.note || "";
      }
    });
    if (sets.length) out.push({ w: w, sets: sets, note: note });
  });
  return out;
}
function woCopyEx(list, done) {
  return (list || []).map(function (x) {
    return {
      n: x.n,
      note: x.note || "",
      rest: x.rest == null ? 60 : x.rest,
      sets: x.sets.map(function (s) {
        var o = Object.assign({}, s);
        if (done) o.done = 1;
        return o;
      }),
    };
  });
}
function woRoutines() {
  return (appData.woRoutines || []).slice().sort(function (a, b) {
    return (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name);
  });
}
