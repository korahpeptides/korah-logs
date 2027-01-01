
const toBase64 = (e) => {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode.apply(null, e.subarray(n, n + 32768));
    return btoa(t);
  },
  fromBase64 = (e) => {
    const t = atob(e),
      n = new Uint8Array(t.length);
    for (let a = 0; a < t.length; a++) n[a] = t.charCodeAt(a);
    return n;
  };
async function keyFromPassphrase(e, t) {
  const n = await crypto.subtle.importKey("raw", new TextEncoder().encode(e), "PBKDF2", !1, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: t, iterations: 25e4, hash: "SHA-256" },
    n,
    { name: "AES-GCM", length: 256 },
    !1,
    ["encrypt", "decrypt"],
  );
}
// b77: the synced copy is gzip-compressed before it is encrypted (z: 1). Text like this shrinks several
// times over, which keeps it well under Firestore's 1 MB limit for one record.
async function gzip(e) {
  if ("undefined" == typeof CompressionStream) return null;
  const t = new Blob([e]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(t).arrayBuffer());
}
async function gunzip(e) {
  const t = new Blob([e]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(t).text();
}
async function packRecord(e, t) {
  const j = JSON.stringify(e),
    z = await gzip(j);
  if (!t) return z ? { enc: 0, z: 1, body: toBase64(z) } : { enc: 0, body: j };
  const n = crypto.getRandomValues(new Uint8Array(16)),
    a = crypto.getRandomValues(new Uint8Array(12)),
    s = await keyFromPassphrase(t, n),
    o = await crypto.subtle.encrypt({ name: "AES-GCM", iv: a }, s, z || new TextEncoder().encode(j));
  return Object.assign({ enc: 1, salt: toBase64(n), iv: toBase64(a), body: toBase64(new Uint8Array(o)) }, z ? { z: 1 } : {});
}
async function unpackRecord(e, t) {
  if (!e.enc) return JSON.parse(e.z ? await gunzip(fromBase64(e.body)) : e.body);
  if (!t) throw new Error("This log is encrypted. Enter your passphrase.");
  const n = await keyFromPassphrase(t, fromBase64(e.salt));
  let a;
  try {
    a = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(e.iv) }, n, fromBase64(e.body));
  } catch (e) {
    throw new Error("That passphrase does not open this log.");
  }
  return JSON.parse(e.z ? await gunzip(new Uint8Array(a)) : new TextDecoder().decode(a));
}
// b77: content of the synced lists and settings, without change times, to tell whether a sync changed anything.
function contentSignature(e) {
  const t = [];
  for (const n of SYNC_LISTS) t.push((e[n] || []).map(itemText).sort().join("\u0001"));
  return (t.push(itemText(e.settings || {}), JSON.stringify(e._del || {})), t.join("\u0002"));
}
const SYNC_MAX = 1e6;
function parseFirebaseConfig(e) {
  const t = {};
  for (const n of ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"]) {
    const a = e.match(new RegExp(n + "\\s*:\\s*[\"']([^\"']+)[\"']"));
    a && (t[n] = a[1]);
  }
  if (!t.apiKey || !t.projectId) {
    try {
      const t = JSON.parse(e);
      if (t.apiKey && t.projectId) return t;
    } catch (e) {}
    throw new Error(
      "That does not look like a Firebase config. Copy the whole block, from the opening brace to the closing one.",
    );
  }
  return (t.authDomain || (t.authDomain = t.projectId + ".firebaseapp.com"), t);
}
async function loadFirebase() {
  if (fb) return fb;
  let e;
  for (const t of FIREBASE_VERSIONS)
    try {
      const [e, n, a] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${t}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${t}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${t}/firebase-firestore.js`),
      ]);
      return ((fb = { v: t, app: e, auth: n, fs: a }), fb);
    } catch (t) {
      e = t;
    }
  throw new Error("Could not load Firebase. Check the connection. (" + ((e && e.message) || "") + ")");
}
// b77: true while Firebase may still be restoring a saved session (no password is kept any more).
function sessionRestoring() {
  return !!(fb && fb.authI && !fb._ready);
}
function hasPassphrase() {
  try {
    return !!localStorage.getItem("protocol:pass");
  } catch (e) {
    return !1;
  }
}
// b113: a newly typed passphrase replaces the saved one only once it has opened the cloud copy (syncNow)
let passBefore = null;
function tryPassphrase(p) {
  const had = localStorage.getItem("protocol:pass") || "";
  had !== p && (null === passBefore && (passBefore = had), localStorage.setItem("protocol:pass", p));
}
function dropPassphrase() {
  if (null === passBefore) return !1;
  const had = passBefore;
  return ((passBefore = null), had ? localStorage.setItem("protocol:pass", had) : localStorage.removeItem("protocol:pass"), !!had);
}
function syncSettings() {
  return appData.settings.sync || (appData.settings.sync = { enabled: !1, config: "", email: "", auto: !0 });
}
async function firebaseReady() {
  const e = syncConfigText();
  if (!e) throw new Error("Paste your Firebase config first.");
  const t = await loadFirebase();
  if (!t.instance) {
    const n = parseFirebaseConfig(e);
    ((t.instance = t.app.initializeApp(n)),
      (t.authI = t.auth.getAuth(t.instance)),
      (t.db = t.fs.getFirestore(t.instance)));
    let a = !1;
    for (const e of [t.auth.indexedDBLocalPersistence, t.auth.browserLocalPersistence])
      if (e)
        try {
          (await t.auth.setPersistence(t.authI, e), (a = !0));
          break;
        } catch (e) {}
    t.persisted = a;
  }
  return t;
}
async function syncSignIn(e, t, n) {
  const a = await firebaseReady(),
    l = syncSettings();
  // b77: "Stay signed in" is handled by Firebase's own session storage; the password is never saved.
  if (!1 === l.remember && a.auth.browserSessionPersistence)
    try {
      await a.auth.setPersistence(a.authI, a.auth.browserSessionPersistence);
    } catch (e) {}
  const o = n ? a.auth.createUserWithEmailAndPassword : a.auth.signInWithEmailAndPassword,
    i = await o(a.authI, e, t);
  return ((l.email = e), saveData(), i.user);
}
async function restoreSession() {
  const e = syncSettings();
  if (!e.enabled || !syncConfigText() || !e.email) return null;
  const t = await firebaseReady();
  // b77: wait for Firebase to restore the saved session instead of signing in again with a stored password.
  if (!t._ready) {
    try {
      t.authI.authStateReady
        ? await t.authI.authStateReady()
        : await new Promise((r) => {
            const u = t.auth.onAuthStateChanged(t.authI, () => (u(), r()));
          });
    } catch (e) {}
    t._ready = !0;
  }
  return t.authI.currentUser || null;
}
async function syncSignOut() {
  (fb && fb.authI && (await fb.auth.signOut(fb.authI)), (syncState = { status: "off", msg: "", at: 0 }), redrawPage());
}
// b87: change the sign-in email on the same account. Same account id, so the cloud copy stays put and nothing moves.
// Firebase asks for the current password first, then emails a link to the new address; the email changes only when it is tapped.
async function changeSyncEmail(newEmail, password) {
  const u = syncUser();
  if (!u) return void toast("Sign in with your current email first, then change it.");
  if (!newEmail || newEmail.toLowerCase() === String(u.email || "").toLowerCase())
    return void toast("Type the NEW email in the Email box and your current password in the Password box, then tap Change email.");
  if (!password) return void toast("Type your current password in the Password box first. Firebase asks for it before changing the email.");
  try {
    const t = await firebaseReady();
    await t.auth.reauthenticateWithCredential(u, t.auth.EmailAuthProvider.credential(u.email, password));
    await t.auth.verifyBeforeUpdateEmail(u, newEmail);
    toast(`A link is on its way to ${newEmail} (check spam). Your email changes only when you tap it. Then sign in with the new email, the same password and the same passphrase on each device. Your data stays where it is.`);
  } catch (e) {
    const m = e.message || String(e);
    toast(
      /invalid-credential|wrong-password/.test(m)
        ? "That password is not right. Type your current password."
        : /invalid-email|invalid-new-email/.test(m)
          ? "That new email does not look right."
          : /email-already-in-use/.test(m)
            ? "That email already has an account here."
            : /too-many-requests/.test(m)
              ? "Too many tries. Wait a few minutes and try again."
              : m,
    );
  }
}
function syncUser() {
  return fb && fb.authI ? fb.authI.currentUser : null;
}
async function syncNow(e) {
  if (!SYNC_HERE) return;
  if (!syncSettings().enabled || syncing) return;
  const n = localStorage.getItem("protocol:pass") || "";
  try {
    ((syncing = !0), (syncState = { status: "working", msg: "Syncing…", at: syncState.at }), e || showSyncStatus());
    const a = await firebaseReady(),
      s = syncUser();
    if (!s) throw new Error("Sign in first.");
    if (n.length < 8) throw new Error("Set a passphrase of at least 8 characters in Settings → Sync first.");
    const o = a.fs.doc(a.db, "logs", s.uid);
    stampChanges();
    const base = appData,
      g = contentSignature(appData),
      // read the cloud copy, merge, write it back. b79: inside a Firestore transaction, so if another device
      // writes between the read and the write, Firestore runs this again on the newer copy instead of
      // letting one device overwrite the other.
      job = async (get, put) => {
        const i = await get();
        let l = base;
        i.exists() && (l = mergeData(base, await unpackRecord(i.data(), n)));
        const r = await packRecord(l, n),
          sz = (r.body || "").length + 400;
        if (sz > SYNC_MAX)
          throw new Error(
            "Your synced log is " +
              Math.round(sz / 1024) +
              " KB, over the 1 MB that one sync record can hold. Delete old Insights reports, then sync again.",
          );
        return ((r.updatedAt = Date.now()), put(r), { l, sz });
      };
    let res;
    if (a.fs.runTransaction)
      res = await a.fs.runTransaction(a.db, (tx) => job(() => tx.get(o), (r) => tx.set(o, r)));
    else {
      let w;
      ((res = await job(() => a.fs.getDoc(o), (r) => (w = r))), await a.fs.setDoc(o, w));
    }
    // anything saved on this device while the sync was running is merged in, not lost
    const live = appData.settings;
    (stampChanges(), (appData = mergeData(appData, res.l)), (appData.settings = adoptSettings(live, appData.settings)), rememberSeen(), (passBefore = null));
    await store.set(JSON.stringify(appData));
    const behind = contentSignature(appData) !== contentSignature(res.l);
    ((syncState = { status: "ok", msg: "", at: Date.now(), kb: Math.round(res.sz / 1024) }),
      e || toast("Synced."),
      contentSignature(appData) !== g ? redrawPage(1) : showSyncStatus(),
      behind && syncSoon(),
      COMMUNITY || shotSoon()); // b114: now other devices can be told too
  } catch (t) {
    /passphrase does not open/.test(t.message || "") && dropPassphrase() && (t = new Error(t.message + " The one saved on this device was kept."));
    // b87: after an email change Firebase ends the old session; say so plainly.
    /user-token-expired|requires-recent-login|user-disabled|user-not-found/.test(t.message || "") &&
      (t = new Error("Please sign in again. If you just changed your email, use the new one."));
    ((syncState = { status: "error", msg: t.message || String(t), at: syncState.at }),
      e || toast(t.message || "Sync failed."),
      showSyncStatus());
  } finally {
    syncing = !1;
  }
}
function syncSoon() {
  if (!SYNC_HERE) return;
  const e = appData.settings && appData.settings.sync;
  e && e.enabled && e.auto && (clearTimeout(syncTimer), (syncTimer = setTimeout(() => syncNow(!0), 4e3)));
}
function showSyncStatus() {
  const e = document.querySelector("#sync-status");
  if (!e) return;
  const t = syncUser();
  e.innerHTML =
    "working" === syncState.status
      ? '<span class="pill">Syncing…</span>'
      : !t && syncSettings().enabled && syncSettings().email && sessionRestoring() && "error" !== syncState.status
        ? '<span class="pill">Reconnecting…</span>'
        : "error" === syncState.status
          ? `<span class="pill late">Problem</span> <span class="tiny" style="color:var(--alert)">${esc(syncState.msg)}</span>`
          : t
            ? `<span class="pill done">Signed in as ${esc(t.email)}</span>${syncState.at ? ` <span class="tiny muted">last synced ${esc(clockTime(new Date(syncState.at)))}${syncState.kb ? ` · ${syncState.kb} KB of 1,000 KB` : ""}</span>` : ""}`
            : '<span class="pill">Not signed in</span>';
}