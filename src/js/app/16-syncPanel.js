
function syncPanel() {
  const e = syncSettings(),
    n = "undefined" != typeof localStorage && localStorage.getItem("protocol:pass"),
    a = htmlEl(
      `<div class="panel"><h2>Sync between devices<span id="sync-status"></span></h2><div class="pbody">${appKindLine(`Its sign-in accounts are separate from the ${APP_OTHER} app's: an email and password made in one does not work in the other.`)}\n    <p class="tiny muted" style="margin:0 0 12px">${SHARED_SYNC ? "Optional. Off by default — everything works without it. Turn it on to keep your phone and your computer level: sign in with the same email, password and passphrase on both. Your log is scrambled in this browser with your passphrase before it uploads, so what is stored is unreadable to anyone else, including whoever runs this site. Logging on one device does not wipe the other." : "Optional. Off by default — everything works without it. When it is on, your log is merged\n      through your own Firebase project so the phone and the PC stay level. Records are matched by id and the newer edit wins, so logging\n      on one device does not wipe the other."}</p>\n    <label class="check"><input type="checkbox" id="sy-on" ${e.enabled ? "checked" : ""}><span>Turn sync on</span></label>\n    <div id="sy-body" ${e.enabled ? "" : "hidden"}>\n      ${SHARED_SYNC ? "" : `<div class="field"><label for="sy-cfg">Firebase config</label>\n        <textarea id="sy-cfg" style="min-height:110px;font-family:var(--mono);font-size:12px" placeholder="Paste the whole firebaseConfig block from the Firebase console">${esc(e.config)}</textarea>\n        <span class="hint">Project settings › Your apps › the web app › Config. Paste it all; the fields are picked out for you.</span></div>`}\n      <form id="sy-form" class="fgrid" action="#" method="post" autocomplete="on">\n        <div class="field"><label for="sy-em">Email</label><input id="sy-em" name="email" type="email" autocomplete="username" value="${esc(e.email)}"></div>\n        <div class="field"><label for="sy-pw">Password</label>\n          <input id="sy-pw" name="password" type="password" autocomplete="current-password" placeholder="${sessionRestoring() ? "•••••• saved on this device" : "At least 6 characters"}"></div>\n        <button type="submit" hidden tabindex="-1" aria-hidden="true"></button>\n      </form>\n      <label class="check"><input type="checkbox" id="sy-rem" ${!1 !== e.remember ? "checked" : ""}>\n        <span>Stay signed in on this device</span></label>\n      <div class="field"><label for="sy-ph">Passphrase (encryption, required)</label>\n        <input id="sy-ph" type="password" autocomplete="off" placeholder="${n ? "•••••• already set on this device" : "At least 8 characters"}">\n        <span class="hint">${SHARED_SYNC ? "Scrambles the log in your browser before it uploads. Use the same passphrase on both devices. <b>There is no way to recover it.</b> If you lose it, the only way back is to start the cloud copy over from a device that still has your data. Write it down somewhere real." : "Scrambles the log in your browser before it uploads, so the database holds text nobody can read — not Google, not me.\n          Use the same passphrase on both devices. <b>There is no way to recover it.</b> Lose it and the synced copy is gone for good, so write it down somewhere real."}</span></div>\n      ${SYNC_HERE ? '<div class="field"><label for="sy-ph2">Repeat passphrase (new accounts only)</label>\n        <input id="sy-ph2" type="password" autocomplete="off"></div>' : ""}\n      <div class="row" style="margin-bottom:10px">\n        <button class="btn" id="sy-in">Sign in</button>\n        <button class="btn ghost" id="sy-new">Create account</button>\n        <button class="btn ghost" id="sy-go">Sync now</button>\n        <button class="btn ghost" id="sy-out">Sign out</button>\n        <button class="btn ghost" id="sy-fp">Forgot password</button>\n        <button class="btn ghost" id="sy-ce">Change email</button></div>\n      <label class="check" style="margin:0"><input type="checkbox" id="sy-auto" ${!1 !== e.auto ? "checked" : ""}><span>Sync automatically a few seconds after a change</span></label>\n      ${SYNC_HERE ? '<p class="tiny muted" style="margin:12px 0 0">Lost your passphrase? Type a new one above, then\n        <button class="btn ghost sm" id="sy-reset">Replace the cloud copy with this device</button>\n        The old cloud copy is gone for good; this device’s data becomes the new one.</p>' : ""}\n    </div></div></div>`,
    ),
    o = a.querySelector("#sy-on");
  o.addEventListener("change", () => {
    ((e.enabled = o.checked), (a.querySelector("#sy-body").hidden = !o.checked), saveData(), showSyncStatus());
  });
  const i = a.querySelector("#sy-cfg");
  (i &&
    i.addEventListener("input", (t) => {
      ((e.config = t.target.value), saveData());
    }),
    a.querySelector("#sy-auto").addEventListener("change", (t) => {
      ((e.auto = t.target.checked), saveData());
    }),
    a.querySelector("#sy-rem").addEventListener("change", (t) => {
      ((e.remember = t.target.checked), saveData());
    }));
  const l = async (e) => {
    let {
      em: t,
      pw: n,
      ph: s,
    } = {
      em: a.querySelector("#sy-em").value.trim(),
      pw: a.querySelector("#sy-pw").value,
      ph: a.querySelector("#sy-ph").value,
    };
    if (!s && hasPassphrase())
      try {
        s = localStorage.getItem("protocol:pass");
      } catch (e) {}
    if (t && n) {
      // b78: a passphrase is required on both builds (before b78 the personal build allowed none).
      {
        if (!s) return void toast("Choose a passphrase of at least 8 characters.");
        if (s.length < 8) return void toast("The passphrase needs at least 8 characters.");
        const t = a.querySelector("#sy-ph").value,
          n = a.querySelector("#sy-ph2").value;
        if (e && t !== n) return void toast("The two passphrases do not match.");
      }
      try {
        ((syncState = { status: "working", msg: "", at: syncState.at }),
          showSyncStatus(),
          localStorage.setItem("protocol:pass", s || ""),
          await syncSignIn(t, n, e),
          await syncNow());
      } catch (e) {
        let t = e.message || String(e);
        (/email-already-in-use/.test(t)
          ? (t = "That email already has an account — use Sign in instead.")
          : /invalid-credential|wrong-password|user-not-found/.test(t)
            ? (t = `Email or password not recognised in the ${APP_KIND} app. Its accounts are separate from the ${APP_OTHER} app's, so check you are in the right one.`)
            : /weak-password/.test(t)
              ? (t = "Password needs to be at least 6 characters.")
              : /operation-not-allowed/.test(t)
                ? (t = SHARED_SYNC
                    ? "Sync is not available right now. Try again later."
                    : "Turn on Email/Password in Firebase under Authentication › Sign-in method.")
                : /unauthorized-domain|auth\/invalid-api-key/.test(t)
                  ? (t = SHARED_SYNC
                      ? "Sync is not set up for this address yet."
                      : "Add this site’s address to Authorized domains in Firebase Authentication settings.")
                  : /permission-denied|Missing or insufficient/.test(t) &&
                    (t = SHARED_SYNC
                      ? "The sync service refused that. Try again later."
                      : "Firestore rules are blocking this. Paste the rule from the setup steps."),
          (syncState = { status: "error", msg: t, at: syncState.at }),
          showSyncStatus(),
          toast(t));
      }
    } else toast("Enter your email and password.");
  };
  // b85: email and password sit in a real form and Sign in submits it, so the phone's or browser's password manager
  // (iCloud Keychain, Google Password Manager) offers to save them and fills them in next time. The app itself still
  // never stores the password (rule 13). Enter in the password box signs in too.
  let newAcct = !1;
  const syForm = a.querySelector("#sy-form"),
    submitSignIn = (isNew) => {
      newAcct = isNew;
      syForm.requestSubmit ? syForm.requestSubmit() : syForm.dispatchEvent(new Event("submit", { cancelable: !0 }));
    };
  syForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const isNew = newAcct;
    newAcct = !1;
    l(isNew);
  });
  (a.querySelector("#sy-in").addEventListener("click", () => submitSignIn(!1)),
    a.querySelector("#sy-new").addEventListener("click", () => submitSignIn(!0)),
    a.querySelector("#sy-go").addEventListener("click", () => {
      const e = a.querySelector("#sy-ph").value;
      (e && localStorage.setItem("protocol:pass", e), syncNow());
    }),
    a.querySelector("#sy-out").addEventListener("click", () => {
      (localStorage.removeItem("protocol:pass"), syncSignOut());
    }),
    a.querySelector("#sy-fp").addEventListener("click", async () => {
      const e = a.querySelector("#sy-em").value.trim();
      if (e)
        try {
          const t = await firebaseReady();
          (await t.auth.sendPasswordResetEmail(t.authI, e),
            toast(
              `If that email has an account in the ${APP_KIND} app, a reset link is on its way (check spam). No email means no account here: accounts in the ${APP_OTHER} app are separate. It does not reset your passphrase.`,
            ));
        } catch (e) {
          toast(
            /invalid-email/.test(e.message || "")
              ? "That email does not look right."
              : e.message || "Could not send it.",
          );
        }
      else toast("Type your email first.");
    }),
    a.querySelector("#sy-ce").addEventListener("click", () =>
      changeSyncEmail(a.querySelector("#sy-em").value.trim(), a.querySelector("#sy-pw").value),
    ));
  const r = a.querySelector("#sy-reset");
  return (
    r &&
      r.addEventListener("click", async () => {
        const e = a.querySelector("#sy-ph").value;
        if (e.length < 8) toast("Type the new passphrase (8+ characters) in the Passphrase box first.");
        else if (syncUser())
          if (appData.compounds.length || appData.logs.length) {
            if (
              confirm(
                "This replaces the synced copy in the cloud with what is on THIS device, scrambled with the passphrase you just typed. Anything that was only in the old cloud copy is lost for good. Continue?",
              )
            )
              try {
                localStorage.setItem("protocol:pass", e);
                const n = await firebaseReady();
                (stampChanges(), rememberSeen(), await store.set(JSON.stringify(appData)));
                const a = await packRecord(appData, e);
                ((a.updatedAt = Date.now()),
                  await n.fs.setDoc(n.fs.doc(n.db, "logs", syncUser().uid), a),
                  (syncState = { status: "ok", msg: "", at: Date.now() }),
                  showSyncStatus(),
                  toast("Cloud copy replaced."));
              } catch (e) {
                ((syncState = { status: "error", msg: e.message || String(e), at: syncState.at }),
                  showSyncStatus(),
                  toast(e.message || "Could not replace it."));
              }
          } else
            toast(
              "This device has no data to put in the cloud. Use a device that has your log, or add your compounds first.",
            );
        else toast("Sign in first.");
      }),
    setTimeout(showSyncStatus, 0),
    a
  );
}
let reconnectTries = 0;
async function syncReconnect() {
  if (!SYNC_HERE) return;
  const e = appData.settings && appData.settings.sync;
  if (e && e.enabled && syncConfigText())
    try {
      const t = await firebaseReady();
      if (
        (t._watching ||
          ((t._watching = !0),
          t.auth.onAuthStateChanged(t.authI, (e) => {
            e ? ((reconnectTries = 0), showSyncStatus(), syncNow(!0)) : showSyncStatus();
          })),
        await restoreSession())
      )
        return ((reconnectTries = 0), showSyncStatus(), void syncNow(!0));
      showSyncStatus();
    } catch (e) {
      reconnectTries < 5
        ? (reconnectTries++, setTimeout(syncReconnect, 2e3 * reconnectTries))
        : ((syncState = { status: "error", msg: e.message || "Could not reconnect.", at: syncState.at }), showSyncStatus());
    }
}
function libraryView() {
  const e = htmlEl('<div class="stack"></div>');
  if (
    (e.appendChild(
      htmlEl(
        `<div class="head"><div><h1>Library</h1>\n    <p>Half-lives are reported figures used to draw the decay curves. Blank means no dependable human number, so no curve is drawn. Edit any of yours to override.</p>\n    <p id="sch-note">${esc(scheduleSummary())}</p></div>\n    <div class="libctl"><span class="tiny muted">Schedule</span>\n      <div class="seg" id="sch-seg" role="group" aria-label="Schedule source">\n        <button data-schsrc="qr" aria-pressed="${!ui.schedAlt}">Quick Reference</button>\n        <button data-schsrc="alt" aria-pressed="${!!ui.schedAlt}">Alternative</button></div>\n      <button class="btn ghost" data-newcomp="1">Add a compound</button></div></div>`,
      ),
    ),
    e.querySelectorAll("#sch-seg button").forEach((t) =>
      t.addEventListener("click", () => {
        ((ui.schedAlt = "alt" === t.dataset.schsrc),
          e
            .querySelectorAll("#sch-seg button")
            .forEach((e) =>
              e.setAttribute("aria-pressed", String(("alt" === e.dataset.schsrc) === ui.schedAlt)),
            ),
          e.querySelectorAll("td[data-schn]").forEach((e) => {
            e.innerHTML = scheduleCell(e.dataset.schn);
          }),
          (e.querySelector("#sch-note").textContent = scheduleSummary()));
      }),
    ),
    appData.compounds.length)
  ) {
    const t = htmlEl(
        '<div class="panel"><h2>Yours</h2><div style="overflow:auto"><table class="libtbl"><thead><tr>\n      <th>Compound</th><th>Dose</th><th>JIBH</th><th>Schedule</th><th class="num">Half-life</th><th>Units</th><th>Route</th><th class="num">On hand</th><th class="num">Shots</th><th>Notes</th><th></th></tr></thead>\n      <tbody id="tb"></tbody></table></div></div>',
      ),
      n = t.querySelector("#tb");
    for (const e of sortCompounds()) {
      const t = appData.logs.filter((t) => t.compoundId === e.id && "taken" === t.status).length;
      n.appendChild(
        htmlEl(
          `<tr>\n        <td class="libname"><div class="libnm"><span class="chipsq" style="background:${e.color}"></span><span>${compoundNameCell(e.name)}</span></div></td>\n        <td>${doseCell(e.name)}</td>\n        <td>${jibhCell(e.name)}</td>\n        ${scheduleTd(e.name)}\n        <td class="num">${halfLifeOf(e) ? esc(fmt(halfLifeOf(e), 1)) + " h" : "—"}</td>\n        <td>${esc(massUnit(e))}</td>\n        <td>${esc(e.route || "—")}</td>\n        <td class="num">${esc(fmtAmount(stockMg(e.id), e))}</td>\n        <td class="num">${t}</td>\n        <td class="tiny">${esc(e.notes || "")}</td>\n        <td class="num"><button class="btn ghost sm" data-editcomp="${e.id}">Edit</button></td></tr>`,
        ),
      );
    }
    e.appendChild(t);
  }
  const t = htmlEl(
      '<div class="panel"><h2>Reference half-lives</h2><div style="overflow:auto"><table class="libtbl"><thead><tr>\n    <th>Compound</th><th>Dose</th><th>JIBH</th><th>Schedule</th><th class="num">Reported half-life</th><th>Units</th><th>Usual route</th><th></th></tr></thead><tbody id="rb"></tbody></table></div></div>',
    ),
    n = t.querySelector("#rb");
  for (const [e, t, a, s] of COMPOUND_LIST) {
    const o = findCompound(e);
    n.appendChild(
      htmlEl(
        `<tr><td class="libname">${compoundNameCell(e)}</td><td>${doseCell(e)}</td><td>${jibhCell(e)}</td>${scheduleTd(e)}<td class="num">${t ? esc(fmt(t, 1)) + " h" : "—"}</td><td>${"iu" === s ? "IU" : "mg"}</td><td>${esc(a)}</td>\n      <td class="num">${o ? '<span class="pill done">in yours</span>' : `<button class="btn ghost sm" data-addlib="${esc(e)}">Add</button>`}</td></tr>`,
      ),
    );
  }
  return (e.appendChild(t), e);
}