/* ---------- workout on the lock screen (b109, personal tracker only) ---------- */
// iOS gives the ticking lock-screen card (Live Activity) to App Store apps only. A home-screen web app can
// show a notification, so one is put up each time the phone is locked or the app is left during a workout,
// and taken down on coming back. Tapping it opens the workout (notificationclick in src/sw.js).
// The on/off choice is kept on this device, because the permission belongs to the device too.
var WO_LOCK_KEY = "workouts:lock",
  WO_LOCK_TAG = "workout";
function woLockCan() {
  return "Notification" in window && "serviceWorker" in navigator && /^https?:$/.test(location.protocol);
}
function woLockOn() {
  try {
    return woLockCan() && Notification.permission === "granted" && localStorage.getItem(WO_LOCK_KEY) === "1";
  } catch (e) {
    return false;
  }
}
// what the lock screen says. Times are clock times: a notification can't count down by itself.
function woLockText(L) {
  var now = woFocusNow(L),
    ex = L.ex[now.xi],
    s = ex && ex.sets[now.si],
    out = [];
  if (s && !s.done) {
    var prev = woPrevFor(L)(ex.n),
      nums = woFocusText(woFields(woExercise(ex.n).type), function (k) { return s[k] != null ? s[k] : woHint(ex, now.si, k, prev); });
    out.push("Next: " + ex.n + ", set " + (now.si + 1) + " of " + ex.sets.length + (/\d/.test(nums) ? " (" + nums + ")" : ""));
  } else if (ex) out.push("All sets done. Tap to finish.");
  if (L.restEnd > Date.now()) out.push("Rest ends " + new Date(L.restEnd).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }));
  out.push("Started " + clockTime(new Date(L.t0)));
  return { title: L.title || "Workout", body: out.join("\n") };
}
function woLockShow() {
  var L = woLive();
  if (!L || !woLockOn()) return;
  var t = woLockText(L);
  navigator.serviceWorker.ready
    .then(function (r) { return r.showNotification(t.title, { body: t.body, tag: WO_LOCK_TAG, silent: true, data: { open: "workout" } }); })
    .catch(function () {});
}
function woLockClear() {
  if (!woLockCan()) return;
  navigator.serviceWorker.ready
    .then(function (r) { return r.getNotifications({ tag: WO_LOCK_TAG }); })
    .then(function (l) { l.forEach(function (n) { n.close(); }); })
    .catch(function () {});
}
function woLockOpen() {
  ui.tab = "workouts";
  ui.woEdit || (ui.woOpen = woLive() ? "live" : null);
}
// the button at the bottom of a workout. iOS only allows the permission question straight after a tap.
function woLockButton() {
  var b = htmlEl('<button class="btn ghost" id="wo-lock" aria-pressed="' + woLockOn() + '">' + (woLockOn() ? "Lock screen: on" : "Show on lock screen") + "</button>");
  b.addEventListener("click", async function () {
    var turnOn = !woLockOn();
    if (turnOn && (await Notification.requestPermission()) !== "granted")
      return toast("Notifications are off for this app. Turn them on in iPhone Settings, Notifications, then tap this again.");
    try {
      turnOn ? localStorage.setItem(WO_LOCK_KEY, "1") : localStorage.removeItem(WO_LOCK_KEY);
    } catch (e) {}
    turnOn || woLockClear();
    redrawPage(1);
    toast(turnOn ? "On. Lock your phone to see it." : "Lock screen display is off.");
  });
  return b;
}
// on opening the app: from the notification, or fresh with a workout still going, go straight to the workout
function woLockStart() {
  var tapped = location.hash === "#workout";
  if (tapped) history.replaceState(null, "", location.pathname + location.search);
  if (tapped || (woLive() && woLockOn())) woLockOpen();
  woLockClear();
  document.addEventListener("visibilitychange", function () {
    document.visibilityState === "hidden" ? woLockShow() : woLockClear();
  });
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.addEventListener("message", function (e) {
      if (!e.data || e.data.open !== "workout") return;
      if (ui.tab === "workouts" && ui.woOpen === "live") return;
      closeForm();
      woLockOpen();
      redrawPage();
    });
}
