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
// Someone who turned it on before the rest alert existed (b109) gets "Turn on rest alert" once.
function woLockButton() {
  var on = woLockOn(),
    full = on && !!woPushSub(),
    b = htmlEl('<button class="btn ghost" id="wo-lock" aria-pressed="' + full + '">' + (full ? "Lock screen and rest alert: on" : on ? "Turn on rest alert" : "Show on lock screen") + "</button>");
  woPushPrepare();
  b.addEventListener("click", async function () {
    if (full) {
      woPushOff();
      localStorage.removeItem(WO_LOCK_KEY);
      woLockClear();
      redrawPage(1);
      return toast("Lock screen display and rest alert are off.");
    }
    if (!on && (await Notification.requestPermission()) !== "granted")
      return toast("Notifications are off for this app. Turn them on in iPhone Settings, Notifications, then tap this again.");
    localStorage.setItem(WO_LOCK_KEY, "1");
    var ok = await woPushOn();
    ok && woAlertSet();
    redrawPage(1);
    toast(ok ? "On. Lock your phone and it tells you when your rest is over." : "The rest alert could not be turned on. Check your connection and tap Turn on rest alert.");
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
    document.visibilityState === "hidden" ? (woLockShow(), woAlertHide()) : woLockClear();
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
