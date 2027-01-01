/* ---------- shot reminders on a locked phone (b114, personal tracker only) ---------- */
// The page is asleep most of the day, so the Worker (worker-rest/index.js, /rest/shots) keeps the times and sends a
// push at each one. It is given times and shot ids only. Names and doses stay on the phone: they are put in the
// phone's cache ("kl-shots") and src/sw.js looks them up when the push arrives.
//
// The list covers the next 14 days and is sent again whenever it changes: a shot logged, skipped, moved or paused.
// Each device with reminders on is a record in appData.alerts (synced), so a shot logged on the computer also
// takes the reminder off the phone. Its times are worked out in the phone's own time zone, kept in that record.
var SHOT_DEV = "shots:dev", // this device's id in appData.alerts, while reminders are on
  SHOT_SUB = "shots:sub", // its push subscription
  SHOT_SENT = "shots:sent", // what was last sent for each device: {id: list as text}
  SHOT_DAYS = 14,
  shotTimer = null,
  shotEdited = 0, // when something was last changed here and other devices have not been told yet
  shotState = ""; // "" | "ok" | "offline", shown in Settings
function shotRead(k) {
  try {
    return localStorage.getItem(k) || "";
  } catch (e) {
    return "";
  }
}
function shotSub() {
  try {
    return woLockCan() && Notification.permission === "granted" && shotRead(SHOT_DEV) ? JSON.parse(shotRead(SHOT_SUB) || "null") : null;
  } catch (e) {
    return null;
  }
}
// b115: what this device is called in Settings and on the test button
function shotKind() {
  var u = navigator.userAgent;
  if (/iPhone|iPod/.test(u)) return "iPhone";
  if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/Android/.test(u)) return /Mobile/.test(u) ? "Android phone" : "Android tablet";
  return /Windows/.test(u) ? "Windows computer" : /Macintosh/.test(u) ? "Mac" : "computer";
}
var shotHandheld = function () {
  return /^(iP|Android)/.test(shotKind());
};
// a device turned on before b115 has no name until the tracker is next opened on it
function shotNameOf(r) {
  return r.name || (/apple\.com/.test((r.sub || {}).endpoint || "") ? "Apple device" : "Computer or Android device");
}
var shotZone = function () {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
};
// a clock time on a date in a named time zone, as ms
function shotAt(date, hm, zone) {
  if (!zone || zone === shotZone()) return new Date(date + "T" + hm).getTime();
  var want = Date.parse(date + "T" + hm + ":00Z"),
    f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }),
    offset = function (ms) {
      var p = {};
      f.formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = +x.value; });
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
    },
    guess = want - offset(want);
  return want - offset(guess);
}
// {list: [[time, [shot ids], 1 when it is the second reminder]], lines: {shot id: [name, dose]}}
function shotPlan(zone) {
  var now = Date.now(),
    today = todayIso(),
    again = toNum(appData.settings.shotAgain) * 6e4,
    at = {},
    lines = {},
    add = function (t, key, second) {
      if (t <= now) return;
      var k = t + (second ? "+" : "");
      (at[k] = at[k] || { t: t, ids: [], second: second }).ids.push(key);
    };
  for (var i = -1; i <= SHOT_DAYS; i++) {
    var date = addDays(today, i);
    dueOn(date).forEach(function (p) {
      doseSlots(p, date).forEach(function (s) {
        if (logFor(p.id, date, s)) return;
        var key = p.id + "|" + date + "|" + s,
          t = shotAt(date, shotClock(p, s), zone);
        add(t, key, false);
        if (again) add(t + again, key, true);
        var m = doseMath(p, date);
        lines[key] = [compoundName(p.compoundId) || "Shot", doseText(m) + (m.units ? ", " + fmt(m.units, m.units % 1 ? 1 : 0) + " units" : "")];
      });
    });
  }
  var list = Object.keys(at)
    .map(function (k) { return at[k]; })
    .sort(function (a, b) { return a.t - b.t || (a.second ? 1 : -1); })
    .slice(0, 300)
    .map(function (x) { return x.second ? [x.t, x.ids, 1] : [x.t, x.ids]; });
  // the list runs out if the app isn't opened for two weeks; this one says so
  if (list.length) list.push([shotAt(addDays(today, SHOT_DAYS + 1), appData.settings.shotTime || "09:00", zone), []]);
  return { list: list, lines: lines };
}
function shotPost(sub, list) {
  return fetch("./rest/shots", {
    method: "POST",
    keepalive: true,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sub: sub, seq: Date.now(), list: list }),
  });
}
// changed = the person just changed something here. Other devices' reminders are sent only after such a change, and only
// once a sync has gone through since, so a copy of the app that is behind never overwrites a phone's newer list.
function shotSoon(changed) {
  if (changed) shotEdited = Date.now();
  if (!(appData.alerts || []).length && !shotSub()) return;
  clearTimeout(shotTimer);
  shotTimer = setTimeout(shotSend, 400);
}
async function shotSend() {
  clearTimeout(shotTimer);
  shotTimer = null;
  var mine = shotRead(SHOT_DEV),
    sub = shotSub(),
    stamp = shotEdited,
    edited = stamp && syncState.status === "ok" && syncState.at >= stamp,
    sent = {};
  try {
    sent = JSON.parse(shotRead(SHOT_SENT) || "{}");
  } catch (e) {}
  if (sub) shotRecord(sub);
  var failed = false;
  for (const r of (appData.alerts || []).slice()) {
    var own = r.id === mine;
    if (own ? !sub : !edited) continue;
    var plan = shotPlan(r.zone),
      text = JSON.stringify(plan.list);
    if (own) shotCache(plan.lines);
    if (sent[r.id] === text) continue;
    try {
      var res = await shotPost(own ? sub : r.sub, plan.list);
      if (res.status === 410) {
        // the phone's push service has dropped it: notifications were turned off, or the app was removed
        delete sent[r.id];
        if (own) {
          shotForget();
          toast("Shot reminders were turned off on this " + shotKind() + ". Turn them on again in Settings.");
        } else {
          appData.alerts = appData.alerts.filter(function (x) { return x.id !== r.id; });
          saveData();
        }
        continue;
      }
      if (!res.ok) throw 0;
      sent[r.id] = text;
      if (own) shotState = "ok";
    } catch (e) {
      if (own) shotState = "offline";
      else failed = true; // tried again after the next change
    }
  }
  if (edited && !failed && shotEdited === stamp) shotEdited = 0;
  try {
    shotRead(SHOT_SENT) === JSON.stringify(sent) || localStorage.setItem(SHOT_SENT, JSON.stringify(sent));
  } catch (e) {}
  var s = document.querySelector("#shot-state");
  if (s) s.textContent = shotStateText();
}
// this device's record: added when it is missing (after Erase everything or an import), its time zone kept right
function shotRecord(sub) {
  var id = shotRead(SHOT_DEV),
    r = (appData.alerts = appData.alerts || []).find(function (x) { return x.id === id; }),
    zone = shotZone();
  if (r && r.zone === zone && r.name === shotKind() && r.sub && r.sub.endpoint === sub.endpoint) return;
  if (!r) appData.alerts.push((r = { id: id }));
  r.sub = { endpoint: sub.endpoint, keys: sub.keys };
  r.zone = zone;
  r.name = shotKind();
  saveData();
}
function shotCache(lines) {
  if (!("caches" in window)) return;
  caches
    .open("kl-shots")
    .then(function (c) { return c.put("./shots.json", new Response(JSON.stringify({ names: appData.settings.shotNames !== false, lines: lines }), { headers: { "content-type": "application/json" } })); })
    .catch(function () {});
}
function shotForget() {
  var id = shotRead(SHOT_DEV);
  [SHOT_DEV, SHOT_SUB, SHOT_SENT].forEach(function (k) { localStorage.removeItem(k); });
  if ("caches" in window) caches.delete("kl-shots").catch(function () {});
  appData.alerts = (appData.alerts || []).filter(function (x) { return x.id !== id; });
  shotState = "";
  saveData();
  redrawPage(1);
}
// iOS only allows the permission question straight after a tap
async function shotTurnOn() {
  if (Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted")
    return toast(
      shotHandheld()
        ? "Notifications are off for this app. Turn them on in your " + shotKind() + "’s Settings, under Notifications, then tap this again."
        : "Notifications are blocked for this site. Click the icon beside the web address, allow notifications, then click this again.",
    );
  var pub = localStorage.getItem(WO_PUSH_PUB);
  try {
    if (!pub) {
      pub = (await (await fetch("./rest/key")).json()).key;
      localStorage.setItem(WO_PUSH_PUB, pub);
    }
    var s = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub });
    localStorage.setItem(SHOT_DEV, "d" + newId());
    localStorage.setItem(SHOT_SUB, JSON.stringify(s));
    shotRecord(shotSub());
    await shotSend();
  } catch (e) {
    return toast("Reminders could not be turned on. Check your connection and try again.");
  }
  redrawPage(2);
  toast(shotState === "ok" ? "Shot reminders are on for this " + shotKind() + "." : "On, but the reminder service could not be reached. It tries again next time you open the app.");
}
async function shotTurnOff() {
  var sub = shotSub();
  try {
    var res = sub && (await shotPost(sub, []));
    if (res && !res.ok && res.status !== 410) throw 0;
  } catch (e) {
    return toast("No connection, so reminders are still on. Try again in a moment.");
  }
  shotForget();
  if (!woPushSub())
    navigator.serviceWorker.ready
      .then(function (r) { return r.pushManager.getSubscription(); })
      .then(function (s) { return s && s.unsubscribe(); })
      .catch(function () {});
  redrawPage(2);
  toast("Shot reminders are off for this " + shotKind() + ".");
}
async function shotTest() {
  var sub = shotSub();
  if (!sub) return;
  var list = shotPlan(shotZone()).list;
  list.unshift([Date.now() + 1e4, ["test"]]);
  try {
    if (!(await shotPost(sub, list)).ok) throw 0;
    toast(shotHandheld() ? "Lock your " + shotKind() + " now. The test arrives in about 10 seconds." : "The test arrives on this " + shotKind() + " in about 10 seconds. It doesn’t go to your phone.");
  } catch (e) {
    toast("The reminder service could not be reached. Check your connection.");
  }
}
function shotStateText() {
  if (shotState === "offline") return "The reminder service could not be reached. It tries again next time something changes.";
  var n = shotPlan(shotZone()).list[0];
  return n && n[1].length ? "Next reminder: " + whenText(n[0]) + "." : "Nothing is scheduled in the next two weeks.";
}
function shotPanel() {
  var n = appData.settings,
    on = !!shotSub(),
    kind = shotKind(),
    others = (appData.alerts || []).filter(function (x) { return x.id !== shotRead(SHOT_DEV); }).map(shotNameOf).sort(),
    e = htmlEl(
      '<div class="panel" id="shot-panel"><h2>Shot reminders</h2><div class="pbody"></div></div>',
    ),
    box = e.querySelector(".pbody");
  if (!woLockCan()) {
    box.innerHTML =
      '<p class="tiny muted" style="margin:0">This browser can’t show reminders. On an iPhone, open the tracker from its icon on your home screen, then come back here.</p>';
    return e;
  }
  woPushPrepare();
  box.innerHTML =
    '<p class="tiny muted" style="margin:0 0 12px">A notification when a shot is due, even with the phone locked. It leaves out anything you have logged or skipped. Each device is turned on separately.</p>' +
    '<ul class="shotdevs" id="shot-devs"><li><span>This ' + esc(kind) + '</span><span class="pill' + (on ? " done" : "") + '">' + (on ? "On" : "Off") + "</span></li>" +
    others.map(function (x) { return "<li><span>" + esc(x) + '</span><span class="pill done">On</span></li>'; }).join("") +
    "</ul>" +
    (on ? '<p class="tiny" id="shot-state" style="margin:0 0 12px"></p>' : "") +
    '<div class="row" style="margin-bottom:16px"><button class="btn' + (on ? " ghost" : "") + '" id="shot-on">' + (on ? "Turn off on this " + esc(kind) : "Turn on for this " + esc(kind)) + "</button>" +
    (on ? '<button class="btn ghost" id="shot-test">Send a test to this ' + esc(kind) + "</button>" : "") +
    '</div><div class="fgrid"><div class="field"><label for="shot-time">Shots with no time set</label><input type="time" id="shot-time" value="' + esc(n.shotTime || "09:00") +
    '"><span class="hint">A protocol with its own time uses that. AM and PM shots with no time use 8:00 AM and 8:00 PM.</span></div>' +
    '<div class="field"><label for="shot-again">Remind me again if it isn’t logged</label><select id="shot-again">' +
    [[0, "No"], [30, "After 30 minutes"], [60, "After 1 hour"], [120, "After 2 hours"]]
      .map(function (x) { return '<option value="' + x[0] + '"' + (toNum(n.shotAgain) === x[0] ? " selected" : "") + ">" + x[1] + "</option>"; })
      .join("") +
    '</select></div></div><label class="check" style="margin:0"><input type="checkbox" id="shot-names"' + (n.shotNames === false ? "" : " checked") +
    '><span>Show the compound and dose on the lock screen</span></label>';
  if (on) box.querySelector("#shot-state").textContent = shotStateText();
  box.querySelector("#shot-on").addEventListener("click", on ? shotTurnOff : shotTurnOn);
  if (on) box.querySelector("#shot-test").addEventListener("click", shotTest);
  box.querySelector("#shot-time").addEventListener("change", function (x) {
    n.shotTime = x.target.value || "09:00";
    saveData();
    redrawPage(2);
  });
  box.querySelector("#shot-again").addEventListener("change", function (x) {
    n.shotAgain = +x.target.value;
    saveData();
  });
  box.querySelector("#shot-names").addEventListener("change", function (x) {
    n.shotNames = x.target.checked;
    saveData();
  });
  return e;
}
// reminders already on the lock screen go away once the app is open
function shotClear() {
  if (!shotSub()) return;
  navigator.serviceWorker.ready
    .then(function (r) { return r.getNotifications(); })
    .then(function (l) { l.forEach(function (x) { if (/^shot/.test(x.tag)) x.close(); }); })
    .catch(function () {});
}
function shotOpen() {
  ui.tab = "today";
  ui.sel = null;
}
// on opening the app. A reminder opens it on Today.
function shotStart() {
  if (location.hash === "#today") {
    history.replaceState(null, "", location.pathname + location.search);
    shotOpen();
  }
  shotClear();
  document.addEventListener("visibilitychange", function () {
    // leaving the app right after logging a shot: send the new list before the phone puts the page to sleep
    document.visibilityState === "hidden" ? shotTimer && shotSend() : (shotClear(), shotSoon());
  });
  window.addEventListener("online", function () { shotSoon(); });
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.addEventListener("message", function (e) {
      if (!e.data || e.data.open !== "today" || ui.tab === "today") return;
      closeForm();
      shotOpen();
      redrawPage();
    });
}
// Instructions page
function shotHowTo() {
  return htmlEl(
    '<div class="panel howto"><h2><span class="hdrwrap"><span class="pill">Optional</span>Get a reminder when a shot is due</span><button class="btn sm" data-go="settings">Go to Settings</button></h2><div class="pbody"><ol>' +
      "<li>On your phone, open the tracker from its icon on your home screen. Reminders don’t work from a Safari tab.</li>" +
      "<li>Tap <b>More</b>, then <b>Settings</b>. Under <b>Shot reminders</b>, tap <b>Turn on for this iPhone</b> and choose <b>Allow</b>.</li>" +
      "<li>Tap <b>Send a test to this iPhone</b> and lock it. The test arrives in about 10 seconds.</li></ol>" +
      '<p class="muted">Each device is turned on separately, and a test goes only to the one you press it on. Shots due at the same time come as one reminder, and anything you have already logged or skipped is left out. With sync on, a shot logged on your computer takes the reminder off your phone too. Reminders are set two weeks ahead each time you open the app.</p></div></div>',
  );
}
