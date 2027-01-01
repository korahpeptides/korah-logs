// Offline copy of the app (b77). build.mjs copies this to dist/<build>/sw.js and fills in __CACHE__.
//
// - The page itself: fetched fresh whenever there is a connection (so new builds arrive as before),
//   and kept in the cache. With no connection, or no answer in 6 seconds, the cached copy opens.
// - Firebase code and the fonts: cached the first time they load, then served from the cache.
// - Everything else (sync, Insights, analytics) is left alone and simply fails while offline.
const PAGE = __CACHE__;
const LIBS = "kl-libs";
const LIB_URLS = [/^https:\/\/www\.gstatic\.com\/firebasejs\//, /^https:\/\/fonts\.googleapis\.com\//, /^https:\/\/fonts\.gstatic\.com\//];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(PAGE)
      .then((c) => c.add(new Request("./", { cache: "reload" })))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("kl-b") && k !== PAGE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function fromCache(name, key) {
  return caches.open(name).then((c) => c.match(key));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.mode === "navigate" && url.origin === self.location.origin) {
    e.respondWith(
      new Promise((resolve) => {
        let done = false;
        const fallback = () =>
          fromCache(PAGE, "./").then((m) => {
            if (done) return;
            if (m) {
              done = true;
              resolve(m);
            }
          });
        const timer = setTimeout(fallback, 6000);
        fetch(req)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(PAGE).then((c) => c.put("./", copy));
            }
            clearTimeout(timer);
            if (!done) {
              done = true;
              resolve(res);
            }
          })
          .catch(() => {
            clearTimeout(timer);
            fromCache(PAGE, "./").then((m) => {
              if (!done) {
                done = true;
                resolve(m || Response.error());
              }
            });
          });
      }),
    );
    return;
  }

  if (LIB_URLS.some((x) => x.test(req.url))) {
    e.respondWith(
      fromCache(LIBS, req).then(
        (m) =>
          m ||
          fetch(req).then((res) => {
            if (res.ok || res.type === "opaque") {
              const copy = res.clone();
              caches.open(LIBS).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});

// Tapping a notification brings the app forward: on the workout (b109) or on Today for a shot reminder (b114).
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const open = e.notification.data && e.notification.data.open;
  if (open !== "workout" && open !== "today") return;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      if (!list.length) return self.clients.openWindow("./#" + open);
      list[0].postMessage({ open });
      return list[0].focus();
    }),
  );
});

// Shot reminder (b114): the push names the shots by id only. What they are is looked up in the copy the page keeps on
// this device (src/js/alerts/01-shotAlert.js). With no copy, or with names turned off, it just says a shot is due.
async function shotText(m) {
  const ids = Array.isArray(m.k) ? m.k : [];
  if (ids[0] === "test") return ["Shot reminders are working", "This is what one looks like. Tapping it opens Today."];
  if (!ids.length) return ["Open your tracker to keep shot reminders going", "They are set two weeks ahead, each time you open it."];
  const late = m.again ? "Not logged yet: " : "",
    plain = [late + (ids.length === 1 ? (late ? "one shot" : "A shot is due") : ids.length + (late ? " shots" : " shots are due")), "Tap to open your tracker."];
  try {
    const c = await (await (await caches.open("kl-shots")).match("./shots.json")).json(),
      l = c.names ? ids.map((k) => c.lines[k]).filter(Boolean) : [];
    if (!l.length) return plain;
    if (ids.length === 1) return [late ? late + l[0][0] : l[0][0] + " is due", l[0][1]];
    const more = ids.length - l.length;
    return [plain[0], l.map((x) => x.join(", ")).join("\n") + (more ? "\nand " + more + " more" : "")];
  } catch (x) {
    return plain;
  }
}

// Sent by worker-rest: a rest has ended (b110) or a shot is due (b114). iOS requires every push to show something.
self.addEventListener("push", (e) => {
  let m = {};
  try {
    m = e.data.json();
  } catch (x) {}
  if (m.kind === "shot")
    return e.waitUntil(shotText(m).then(([title, body]) => self.registration.showNotification(title, { body, tag: "shot-" + (m.at || 0), data: { open: "today" } })));
  e.waitUntil(
    self.registration
      .getNotifications({ tag: "workout" })
      .then((l) => l.forEach((n) => n.close()))
      .catch(() => {})
      .then(() => self.registration.showNotification(m.title || "Rest is over", { body: m.body || "", tag: "workout", renotify: true, data: { open: "workout" } })),
  );
});
