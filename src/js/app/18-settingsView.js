
function settingsView() {
  const e = htmlEl('<div class="stack"></div>'),
    n = appData.settings;
  (e.appendChild(
    htmlEl(
      `<div class="head"><div><h1>Settings</h1>\n    <p>Saved on this device${"app" === store.kind ? " through Claude" : ""}. Export a backup before you switch device or clear your browser.</p>${appKindLine()}</div></div>`,
    ),
  ),
    e.appendChild(
      htmlEl(
        `<div class="panel"><h2>Version</h2><div class="pbody">\n    <div class="big-read" style="font-size:22px">${esc(BUILD_STAMP)}</div>\n    <p class="tiny muted" style="margin:6px 0 0">Latest change: ${esc(BUILD_NOTE)}.</p>\n    <p class="tiny muted" style="margin:6px 0 0">Compare this against the build number I give you when I hand over a file.\n      If it is older after deploying, the page came from cache — close the app fully and reopen it, or press Ctrl+Shift+R on the PC.</p>\n    <p class="tiny muted" style="margin:10px 0 0">&copy; 2026 Korah Peptides. All rights reserved. This app, its code and its compiled reference tables are protected by copyright. Copying, republishing or reselling them without written permission is not allowed.</p>\n  </div></div>`,
      ),
    ));
  const a = htmlEl(
    `<div class="panel"><h2>Weight tracking</h2><div class="pbody">\n    <p class="tiny muted" style="margin:0 0 10px">Off by default. Turning it on adds a Weight page and a place to log blood pressure, pulse and fasting glucose alongside it.</p>\n    <label class="check" style="margin:0"><input type="checkbox" id="s-wt" ${n.trackWeight ? "checked" : ""}><span>Track my weight</span></label></div></div>`,
  );
  (a.querySelector("#s-wt").addEventListener("change", (e) => {
    ((n.trackWeight = e.target.checked), saveData(), redrawPage());
  }),
    COMMUNITY || e.appendChild(shotPanel()),
    e.appendChild(a));
  const r = htmlEl('<div class="grid2"></div>'),
    c = htmlEl(
      `<div class="panel"><h2>Appearance and units</h2><div class="pbody">\n    <div class="field"><label>Theme</label><div class="seg" id="s-theme">\n      ${[
        ["dark", "Korah Color Punch"],
        ["paper", "Light"],
      ]
        .map(([e, t]) => `<button data-t="${e}" aria-pressed="${isLightTheme() === ("paper" === e)}">${t}</button>`)
        .join(
          "",
        )}</div></div>\n    <div class="field"><label>Clock</label><div class="seg" id="s-clock">\n      ${[
        ["12", "12-hour"],
        ["24", "24-hour"],
      ]
        .map(([e, t]) => `<button data-c="${e}" aria-pressed="${n.clock === e}">${t}</button>`)
        .join(
          "",
        )}</div>\n      <span class="hint">Times read as ${clockTime(new Date())} right now.</span></div>\n    <div class="field"><label for="s-barrel">Syringe you normally use</label><select id="s-barrel">\n      <option value="100"${100 == n.barrel ? " selected" : ""}>1 mL (100 units)</option>\n      <option value="50"${50 == n.barrel ? " selected" : ""}>0.5 mL (50 units)</option>\n      <option value="30"${30 == n.barrel ? " selected" : ""}>0.3 mL (30 units)</option></select></div>\n    <div class="field"><label for="s-name">Name on the Today page</label><input id="s-name" value="${esc(n.name)}" placeholder="Optional"></div>\n  </div></div>`,
    );
  (c.querySelectorAll("#s-theme button").forEach((e) =>
    e.addEventListener("click", () => {
      ((n.theme = e.dataset.t), saveData(), applyTheme(), redrawPage());
    }),
  ),
    c.querySelectorAll("#s-clock button").forEach((e) =>
      e.addEventListener("click", () => {
        ((n.clock = e.dataset.c), saveData(), redrawPage());
      }),
    ),
    c.querySelector("#s-barrel").addEventListener("change", (e) => {
      ((n.barrel = +e.target.value), saveData());
    }),
    c.querySelector("#s-name").addEventListener("input", (e) => {
      ((n.name = e.target.value), saveData());
    }));
  const u = htmlEl(
    `<div class="panel"><h2>Supply you keep on hand</h2><div class="pbody">\n    <p class="tiny muted" style="margin:0 0 10px">The stock bar is full at this level and starts falling below it. Set it to what you actually like to have in the cupboard.</p>\n    <div class="field"><label for="s-td">Days</label><input id="s-td" type="number" min="7" max="730" step="1" value="${esc(n.targetDays)}">\n      <span class="hint">${fmt(toNum(n.targetDays) / 30.44, 1)} months. Between 7 and 730 days.</span></div>\n    <div class="field"><label for="s-md">Days a mixed vial is good for</label><input id="s-md" type="number" min="0" max="365" step="1" value="${esc(toNum(n.mixedDays))}">\n      <span class="hint">Counted from the day you mixed it. Today and Stock warn you ${LIFE_WARN.open} days before. 0 turns it off. A compound can have its own number: Library, then Edit.</span></div></div></div>`,
  );
  (u.querySelector("#s-td").addEventListener("change", (e) => {
    ((n.targetDays = Math.max(7, Math.min(730, toNum(e.target.value) || 90))), saveData(), redrawPage(), toast("Target saved."));
  }),
    u.querySelector("#s-md").addEventListener("change", (e) => {
      ((n.mixedDays = Math.max(0, Math.min(365, Math.round(toNum(e.target.value))))), saveData(), redrawPage(2), toast("Saved."));
    }),
    r.appendChild(c),
    r.appendChild(u),
    e.appendChild(r));
  const p = htmlEl(
    '<div class="panel"><h2>Backup</h2><div class="pbody">\n    <p class="tiny muted" style="margin:0 0 12px">Export writes one file holding every compound, protocol, batch, shot and reading. Import reads one back and replaces what is here now.</p>\n    <div class="row"><button class="btn" id="d-exp">Export a backup</button>\n      <button class="btn ghost" id="d-csv">Export shots as CSV</button>\n      <button class="btn ghost" id="d-imp">Import a backup</button>\n      <input type="file" id="d-file" accept="application/json" hidden>\n      <button class="btn ghost" id="d-sites">Clear injection sites</button>\n      <button class="btn danger" id="d-wipe">Erase everything</button></div></div></div>',
  );
  return (
    p.querySelector("#d-exp").addEventListener("click", () => {
      (download(
        `protocol-backup-${todayIso()}.json`,
        new Blob([JSON.stringify(appData, null, 2)], { type: "application/json" }),
      ),
        toast("Backup downloaded."));
    }),
    p.querySelector("#d-csv").addEventListener("click", exportCsv),
    p.querySelector("#d-sites").addEventListener("click", () => {
      const e = appData.logs.filter((e) => e.site);
      e.length
        ? confirm(
            `Remove the injection site from ${e.length} logged shot${1 === e.length ? "" : "s"}? The shots themselves stay. Every site goes back to rested.`,
          ) &&
          (e.forEach((e) => {
            e.site = "";
          }),
          saveData(),
          redrawPage(),
          toast("Injection sites cleared."))
        : toast("No logged shots have a site on them.");
    }),
    p.querySelector("#d-imp").addEventListener("click", () => p.querySelector("#d-file").click()),
    p.querySelector("#d-file").addEventListener("change", importBackup),
    p.querySelector("#d-wipe").addEventListener("click", async () => {
      confirm(
        "Erase everything? A copy is kept under Daily copies on this device first, but export too if you want one elsewhere.",
      ) &&
        (await snapBefore("before Erase everything")) &&
        ((appData = emptyData()), saveData(), redrawPage(), toast("Everything erased."));
    }),
    e.appendChild(p),
    e.appendChild(snapPanel()),
    SYNC_HERE && e.appendChild(syncPanel()),
    e.appendChild(
      htmlEl(
        `<p class="tiny muted" style="margin:0">Storage in use: ${"app" === store.kind ? "Claude’s artifact storage" : "browser" === store.kind ? "this browser on this device" : "memory only — nothing will survive a reload, so export before you close"}.</p>`,
      ),
    ),
    e
  );
}
function instructionsView() {
  const e = htmlEl('<div class="stack howto-wrap"></div>');
  return (
    e.appendChild(
      htmlEl(
        `<div class="head"><div><h1>Instructions</h1>\n    <p>${SHARED_SYNC ? "Using more than one device? Start with the sync box below. Then set the app up in this order: add your stock first, then set up your protocols." : "Set the app up in this order: add your stock first, then set up your protocols."}</p></div></div>`,
      ),
    ),
    SHARED_SYNC &&
      e.appendChild(
        htmlEl(
          '<div class="panel howto"><h2><span class="hdrwrap"><span class="pill">Optional</span>Sync your phone and computer</span>\n      <button class="btn sm" data-go="settings">Go to Settings</button></h2><div class="pbody">\n    <p class="muted">Sync keeps your phone and your computer showing the same log. It is free. You need an email address, a password, and a passphrase that scrambles your log before it leaves your device, so nobody else can read it.</p>\n    <p><b>1. On the device that already has your data (do this one first)</b></p>\n    <ol>\n      <li>Tap <b>Settings</b> (on a phone, tap <b>More</b> first) and scroll down to <b>Sync between devices</b>.</li>\n      <li>Tick <b>Turn sync on</b>. More boxes appear underneath.</li>\n      <li>Type your <b>Email</b> and choose a <b>Password</b> (6 characters or more). Leave <b>Stay signed in on this device</b> ticked unless this is a shared or borrowed device.</li>\n      <li>Choose a <b>Passphrase</b> (8 characters or more) and type it again under <b>Repeat passphrase</b>. <b>Write it down somewhere safe.</b> Nobody can recover it for you.</li>\n      <li>Tap <b>Create account</b>. When the tag at the top of the panel says <b>Signed in as</b> and your email, you are set up.</li>\n    </ol>\n    <p><b>2. On your other device (phone or computer)</b></p>\n    <ol>\n      <li>Open this same site address. On a phone, first add it to your home screen so it opens like an app. <b>iPhone:</b> open it in Safari and tap the Share button (if you don\u2019t see it, tap the three dots, then <b>Share</b>). Tap <b>Add to Home Screen</b>, leave <b>Open as Web App</b> on if it shows, and tap <b>Add</b>. <b>Android:</b> in Chrome tap the menu (three dots), then <b>Install app</b> or <b>Add to Home screen</b>. Then open it from the new icon on your home screen.</li>\n      <li>Tap <b>Settings</b> (on a phone, tap <b>More</b> first), scroll to <b>Sync between devices</b> and tick <b>Turn sync on</b>.</li>\n      <li>Type the same email, the same password and the same passphrase.</li>\n      <li>Tap <b>Sign in</b>. Do not tap Create account. Your compounds, stock, protocols and shots appear within a few seconds.</li>\n    </ol>\n    <div class="note warn"><span>⚠</span><span><b>iPhone:</b> Safari and the home-screen app keep separate data. If you have been logging in Safari, set up sync there first (step 1), then sign in from the home-screen app (step 2). If you are starting fresh, do everything inside the home-screen app.</span></div>\n    <p><b>After that</b></p>\n    <ul>\n      <li>Changes sync on their own a few seconds after you save them, and again whenever you reopen the app. Tap <b>Sync now</b> in the same panel to do it straight away.</li>\n      <li>Log on either device. If both changed the same thing, the newer edit wins.</li>\n      <li>If you had already entered things on the second device before signing in, both sets are combined and you may see doubles. Delete the extras.</li>\n      <li>Sync is not a backup. A deletion syncs too, so keep using <b>Export a backup</b> now and then.</li>\n    </ul>\n    <p><b>If something goes wrong</b></p>\n    <ul>\n      <li><b>&ldquo;That passphrase does not open this log&rdquo;:</b> the passphrase must match exactly on every device, capital letters included.</li>\n      <li><b>Forgot your password:</b> type your email and tap <b>Forgot password</b>. A reset link arrives by email. Check your spam or junk folder if you do not see it. It does not change your passphrase.</li>\n      <li><b>Change your email:</b> while signed in, type the new email in the <b>Email</b> box and your current password in the <b>Password</b> box, then tap <b>Change email</b>. Tap the link that arrives at the new address. Then sign in with the new email on each device. Your password, passphrase and data stay the same.</li>\n      <li><b>Lost your passphrase:</b> on a device that still has your data, type a new passphrase in the <b>Passphrase</b> box, then tap <b>Replace the cloud copy with this device</b> at the bottom of the sync panel. The old synced copy is deleted for good. Then use the new passphrase on your other devices.</li>\n      <li><b>Shared or borrowed device:</b> untick <b>Stay signed in on this device</b>, and tap <b>Sign out</b> when you are done. Sign out also forgets the passphrase on that device.</li>\n    </ul>\n  </div></div>',
        ),
      ),
    e.appendChild(
      htmlEl(
        '<div class="panel howto"><h2><span class="hdrwrap"><span class="pill">Step 1</span>Add your stock</span>\n      <button class="btn sm" data-go="stock">Go to Stock</button></h2><div class="pbody">\n    <ol>\n      <li>Tap <b>Stock</b>, then <b>Add stock</b>.</li>\n      <li><b>Compound</b>: type the name or pick it from the list. Anything not on the list is added as your own.</li>\n      <li><b>Strength per vial</b>: the amount printed on the vial label, before it is mixed. Choose IU instead of mg for anything labelled in IU.</li>\n      <li><b>Sealed vials</b>: how many vials you have in this batch, counting any you have already opened.</li>\n      <li>Already have a mixed vial in use? Tick <b>I have a vial already open</b>. One vial moves from Sealed to the open vial. Then fill in how much is left in it, the water you mixed it with (mL) and the date you mixed it.</li>\n      <li>Another strength of the same compound? Tap <b>+ Add another strength</b>.</li>\n      <li>Source, lot, use-by date and a CoA link are optional, under <b>Batch details</b>.</li>\n      <li>Tap <b>Add to stock</b>. Repeat for each compound.</li>\n    </ol>\n    <p class="tiny muted">Optional: on the same page, <b>Add solution</b> under Solutions tracks your bacteriostatic water, so it counts down as you mix vials.</p>\n  </div></div>',
      ),
    ),
    e.appendChild(
      htmlEl(
        `<div class="panel howto"><h2><span class="hdrwrap"><span class="pill">Step 2</span>Set up your protocols</span>\n      <button class="btn sm" data-go="protocols">Go to Protocols</button></h2><div class="pbody">\n    <p class="muted">A protocol is one compound, one dose and one schedule.</p>\n    <ol>\n      <li>Tap <b>Protocols</b>${COMMUNITY ? "" : " (on a phone, tap <b>More</b> first)"}, then <b>New protocol</b>.</li>\n      <li><b>Compound</b>: pick one you added to stock in Step 1.</li>\n      <li><b>Dose</b>: the amount per shot and its unit (mcg, mg or IU). Choose the route (SubQ, IM and so on). Time of day is optional and puts your list on Today in order.</li>\n      <li><b>Doses per day</b>: leave it on Once, or choose <b>Split AM + PM</b> for a morning and an evening shot. Each one is the full amount you typed, not half.</li>\n      <li><b>Pre-filled pen</b>: tick this for pens that come ready to inject (Mounjaro, Ozempic and the like). There is nothing to mix or draw, so you can skip the next step.</li>\n      <li><b>Vial mix</b>: enter the bacteriostatic water in the vial (mL). The line underneath shows how many units to draw on the syringe for your dose. This box stays greyed out until the compound is in stock.</li>\n      <li><b>Schedule</b>: choose how often (every day, certain days, every N days, or days on and off), the start date, and the length in weeks if it has an end.</li>\n      <li>The switches for Blend (several peptides in one vial), Phases (change the dose or schedule partway through, for example daily for 5 weeks then Mon, Wed and Fri) and On/off cycling are optional.</li>\n      <li>Tap <b>Add protocol</b>. Repeat for each compound.</li>\n    </ol>\n  </div></div>`,
      ),
    ),
    e.appendChild(
      htmlEl(
        '<div class="panel howto"><h2>Why stock comes first</h2><div class="pbody">\n    <p>The draw (how many units to pull on the syringe) is worked out from the vial strength and the water in it, and the stock countdown needs vials to count. A protocol with no vial in stock shows no draw until you add one.</p>\n  </div></div>',
      ),
    ),
    e.appendChild(
      htmlEl(
        '<div class="panel howto"><h2>Log your shots</h2><div class="pbody">\n    <p>Once both steps are done, <b>Today</b> shows your next shot on top and the rest of the day underneath.</p>\n    <ul>\n      <li><b>Took it:</b> tap <b>Log shot</b>, or the circle beside any shot in the schedule. The dose comes off your open vial.</li>\n      <li><b>Want to record the site, time or a note?</b> Tap <b>Add a site, time or note first</b>.</li>\n      <li><b>Not taking it on purpose:</b> tap <b>Skip</b>. It is not counted as missed and nothing comes off your stock.</li>\n      <li><b>Tapped by mistake:</b> tap the green tick, or <b>Skipped</b>, to undo it.</li>\n    </ul>\n  </div></div>',
      ),
    ),
    COMMUNITY || e.appendChild(shotHowTo()),
    e.appendChild(
      htmlEl(
        '<div class="panel howto"><h2>See what is working</h2><div class="pbody">\n    <ul>\n      <li><b>What is in your system:</b> each compound on Today has a curve. Solid is what you have taken, dashed is what is coming if you follow your protocol. Tap one to see its high and low points and when it levels off.</li>\n      <li><b>How you feel:</b> tap a number from 1 to 5 for each question in <b>Check-in</b> on Today. Tap it again to clear it. <b>Charts</b> opens the whole history, where you can fill in a past day, add a note or change the questions.</li>\n      <li><b>What changed when:</b> charts for weight, blood pressure, pulse, glucose, labs and check-in carry a numbered mark for each time you started, stopped or changed a dose. Pick one compound above the chart to see only its marks.</li>\n      <li><b>Mixed vials:</b> Today and Stock warn you when an open vial is near or past its use-by date. The usual number of days is in <b>Settings</b>, under <b>Supply you keep on hand</b>. A compound can have its own number in <b>Library</b>.</li>\n    </ul>\n  </div></div>',
      ),
    ),
    COMMUNITY || e.appendChild(woHowTo()),
    e.appendChild(
      htmlEl(
        '<div class="panel howto"><h2><span class="hdrwrap"><span class="pill">Optional</span>Your bloodwork</span>\n      <button class="btn sm" data-labhelp="1">Show me how</button></h2><div class="pbody">\n    <p>The <b>Labs</b> page (on a phone, tap <b>More</b> first) keeps every blood test in one place, flags results outside the lab\u2019s range and charts each test over time, with your start and stop dates from the shot log marked on it.</p>\n    <p>You don\u2019t have to type it all in. An AI chat app such as Claude, ChatGPT or Gemini can read your lab reports and give you text to paste into the Labs page. <b>Show me how</b> walks you through it.</p>\n  </div></div>',
      ),
    ),
    e.appendChild(
      htmlEl(
        `<div class="panel howto"><h2><span class="hdrwrap">Back up your data</span>\n      <button class="btn sm" data-go="settings">Go to Settings</button></h2><div class="pbody">\n    <p class="muted">Your data is saved on this device${SYNC_HERE ? ", and copied to your sync account if you turn sync on" : " only"}. A backup is one file you can keep elsewhere and load back in.</p>\n    <ol>\n      <li>Tap <b>Settings</b> (on a phone, tap <b>More</b> first) and scroll down to the <b>Backup</b> panel.</li>\n      <li>Tap <b>Export a backup</b>. Your browser downloads one file named <span class="mono">protocol-backup-</span> followed by today&rsquo;s date, ending in <span class="mono">.json</span>. It holds every compound, protocol, batch, shot, reading, check-in and lab result${COMMUNITY ? "" : ", your workouts and routines"}, plus your settings.</li>\n      <li>Find the file where your browser saves downloads (usually the Downloads folder) and copy it somewhere that is not this device, such as a cloud drive, or email it to yourself.</li>\n    </ol>\n    <p><b>Do this before</b> you switch device, clear your browser data, or tap Erase everything.</p>\n    <p><b>To restore:</b> open <b>Settings</b> the same way, tap <b>Import a backup</b> and pick the <span class="mono">.json</span> file. It replaces everything currently in the app, so only do it when you want what is in the file to win.</p>\n    <p class="tiny muted"><b>Export shots as CSV</b>, in the same panel, makes a shot list for a spreadsheet. It is not a backup and cannot be imported back.</p>\n  </div></div>`,
      ),
    ),
    e
  );
}
function download(e, t) {
  const n = document.createElement("a");
  ((n.href = URL.createObjectURL(t)),
    (n.download = e),
    document.body.appendChild(n),
    n.click(),
    n.remove(),
    setTimeout(() => URL.revokeObjectURL(n.href), 2e3));
}
function exportCsv() {
  const e = [
    // b113: local date and time, and the unit next to the amount (HGH is in IU, not mg)
    [
      "date",
      "time",
      "dose_slot",
      "compound",
      "dose",
      "dose_unit",
      "units",
      "purge_units",
      "site",
      "vial_strength",
      "water_ml",
      "lot",
      "status",
      "notes",
    ],
  ];
  for (const t of appData.logs.slice().sort((e, t) => ((e.at || e.date) < (t.at || t.date) ? -1 : 1))) {
    const n = compoundById(t.compoundId),
      a = batchById(t.batchId);
    e.push([
      t.date,
      t.at ? localDateTime(new Date(t.at)).slice(11) : "",
      slotLabel(t.slot),
      n ? n.name : "",
      t.doseMg,
      massUnit(n),
      t.units,
      t.purgeUnits || 0,
      t.site ? siteLabel(t) : "",
      t.vialMg || (a ? a.vialMg : ""),
      t.bacMl || "",
      a ? a.lot : "",
      t.status,
      t.notes || "",
    ]);
  }
  (download(
    `shot-log-${todayIso()}.csv`,
    new Blob([e.map((e) => e.map((e) => `"${String(null == e ? "" : e).replace(/"/g, '""')}"`).join(",")).join("\n")], {
      type: "text/csv",
    }),
  ),
    toast("CSV downloaded."));
}
function importBackup(e) {
  const t = e.target.files[0];
  if (!t) return;
  const n = new FileReader();
  ((n.onload = async () => {
    try {
      const e = JSON.parse(n.result);
      if (!e || !Array.isArray(e.compounds)) throw 0;
      if (!(await snapBefore("before importing a backup"))) return;
      // b113: with sync on, the file has to win over the cloud copy, or the next sync puts the old data back.
      // With sync off it is loaded as it is, so signing in later still keeps whatever is newer.
      (SYNC_HERE && syncSettings().enabled
        ? restoreData(e)
        : ((appData = Object.assign(emptyData(), e)),
          (appData.settings = Object.assign(emptyData().settings, e.settings || {})),
          rememberSeen(),
          saveData()),
        applyTheme(),
        redrawPage(),
        toast("Backup restored."));
    } catch (e) {
      toast("That file is not a backup from this app.");
    }
  }),
    n.readAsText(t),
    (e.target.value = ""));
}