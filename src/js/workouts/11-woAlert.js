/* ---------- "Rest is over" on a locked phone (b110, personal tracker only) ---------- */
// The page is asleep while the phone is locked, so the Worker behind the app (worker-rest/index.js) sends the
// alert. It is asked when a rest starts, told again when the rest changes, and called off when the rest is
// skipped or is about to end with the app open (the page beeps by itself then).
var WO_PUSH_KEY = "workouts:push",
  WO_PUSH_PUB = "workouts:pushkey";
function woPushSub() {
  try {
    return woLockOn() ? JSON.parse(localStorage.getItem(WO_PUSH_KEY) || "null") : null;
  } catch (e) {
    return null;
  }
}
// fetched ahead of the tap: iOS wants the subscription straight after it, with no waiting in between
function woPushPrepare() {
  if (!woLockCan() || localStorage.getItem(WO_PUSH_PUB)) return;
  fetch("./rest/key")
    .then(function (r) { return r.json(); })
    .then(function (o) { o.key && localStorage.setItem(WO_PUSH_PUB, o.key); })
    .catch(function () {});
}
async function woPushOn() {
  var pub = localStorage.getItem(WO_PUSH_PUB);
  if (!pub) {
    woPushPrepare();
    return false;
  }
  try {
    var r = await navigator.serviceWorker.ready,
      s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub });
    localStorage.setItem(WO_PUSH_KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    return false;
  }
}
function woPushOff() {
  woAlertCancel();
  localStorage.removeItem(WO_PUSH_KEY);
  if (shotSub()) return; // b114: shot reminders use the same subscription
  navigator.serviceWorker.ready
    .then(function (r) { return r.pushManager.getSubscription(); })
    .then(function (s) { return s && s.unsubscribe(); })
    .catch(function () {});
}
function woAlertPost(path, o) {
  o.seq = Date.now();
  return fetch("./rest/" + path, { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify(o) });
}
// L.alertAt = the end time the Worker has been asked for
function woAlertSet() {
  var L = woLive(),
    sub = woPushSub();
  if (!L || !sub || !(L.restEnd > Date.now() + 500)) return;
  var at = L.restEnd;
  L.alertAt = at;
  woLiveSave(L);
  woAlertPost("set", { sub: sub, at: at, title: "Rest is over", body: woLockText(L).body.split("\n")[0] })
    .then(function (r) {
      if (r.status === 410) {
        localStorage.removeItem(WO_PUSH_KEY);
        woPushOff();
        toast("The rest alert was switched off by the phone. Turn it on again at the bottom of the workout.");
      } else if (!r.ok) throw 0;
    })
    .catch(function () {
      var now = woLive();
      if (now && now.alertAt === at) {
        delete now.alertAt;
        woLiveSave(now);
      }
      toast("No connection, so no rest alert for this one.");
    });
}
function woAlertCancel() {
  var L = woLive(),
    sub = woPushSub(),
    asked = L && L.alertAt;
  if (!asked) return;
  delete L.alertAt;
  woLiveSave(L);
  if (sub && asked > Date.now()) woAlertPost("cancel", { endpoint: sub.endpoint }).catch(function () {});
}
// every second while a rest runs
function woAlertTick(left) {
  if (left <= 3 && document.visibilityState === "visible") woAlertCancel();
}
// locked in the last seconds, after it was called off: ask again
function woAlertHide() {
  var L = woLive();
  if (L && L.restEnd && !L.alertAt) woAlertSet();
}
