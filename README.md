# Korah Logs

The peptide tracker (personal build "rpt" at rickspeptidetracker.rdguindon.workers.dev, community build "cpt" at peptide-tracker.rdguindon.workers.dev, also reachable at app.korahpeptides.com while that domain exists) and the `protocol-ai` Worker behind its Insights tab.

## How it works

- **`src/`** is the readable code. It is the only thing anyone edits.
  - `src/page.html` is the page shell. `<!-- @css:NAME -->` and `<!-- @js:NAME -->` mark where `src/css/NAME.css` and the NAME script go. A script is either `src/js/NAME.js` or, if the folder `src/js/NAME/` exists, every `.js` file in it joined in file-name order.
  - `src/js/app/` is the main app, `src/js/labs/` the Labs tab, `src/js/insights/` the Insights tab, `src/js/snapshots.js` the daily copies. The app was recovered from the scrambled b67 file; since b81 every top-level name is readable (map of old to new names below, for reading old notes and commits).
  - **Small pieces (b93).** app, labs and insights used to be single files of 60–320 KB. Some AI tools can only save small files and once replaced all of app.js with a one-line placeholder (b92). They are now split into numbered pieces of about 20 KB or less, cut only between top-level functions; joined in order they are exactly the old files, and the build output is byte-for-byte the same. `app/03` has grown to about 26 KB. Two pieces are larger because they are one block each: `app/09-protocolForm.js` (35 KB, the protocol form) and `app/05-bodyMapPicture.js` (27 KB, mostly the body-map picture data, which nobody needs to edit).
  - **Editing with an AI tool:** change only the piece you need, and save the whole piece back. Never save a file you could not read in full. Don't rename or renumber pieces; to add code, add it to an existing piece or add a new piece with a number that puts it in the right place.
- **Safety lock (b93).** `build.mjs` checks the code before building, against `tools/code-guard.json`, and stops if a piece is missing, nearly empty or much smaller than before, holds placeholder text an AI writes instead of code (`RESTORE_IN_PROGRESS`, `// ...`, `rest of file`), if any top-level function has disappeared, or if the code no longer parses. Cloudflare runs the build before every deploy, so a stopped build publishes nothing and the working version stays live. The reason is shown in Cloudflare under Workers & Pages → the Worker → Deployments → the failed build's log. Deleting or renaming functions, or removing a lot of code, on purpose: update `tools/code-guard.json` in the same change (its `_how` line explains each part).
- **`build.mjs`** makes `dist/personal/index.html` and `dist/community/index.html`. It scrambles the code and keeps the `/*! © Korah Peptides */` notices. It also bundles third-party libraries marked `<!-- @lib:NAME -->` (the label QR library, from `node_modules`) and writes `sw.js` next to each page from `src/sw.js`.
- **`src/sw.js`** is the offline copy (b77). The page is fetched fresh whenever there is a connection and kept in a cache; with no connection (or no answer in 6 s) the cached copy opens. Firebase code and fonts are cached on first load. Sync, Insights and analytics are not touched.
- **One source, two builds.** `COMMUNITY` is `false` in the personal build and `true` in the community build. Code behind the other value is dropped. In `page.html`, `<!-- @personal -->…<!-- @end -->` appears only in the personal file and `<!-- @community -->…<!-- @end -->` only in the community file.
  - **The community build has no:** shot reminders; label QR code, lot line or CoA link field (`Pn`, the label drawing, the label form); QR library; label layout editor; Insights (from b80 `insights.js` and `insights.css` are left out of the file entirely, not just hidden).
  - `tools/test.py` checks this boundary on the built files ("separation:" checks). Add a line there for every new personal-only feature.
  - **The community build has:** "Medications at the time" instead of "Statin / ezetimibe"; the Cloudflare Web Analytics tag.
- **`version.json`** holds the build number, date and note shown at the bottom of the side menu and in Settings → Version. Bump it with every change. Personal and community always share a number.
- **Deploys are automatic.** Three Workers are connected to this repo in Cloudflare (Workers Builds). A push to `main` rebuilds and deploys all three:

| Worker | Address | Build command | Deploy command |
|---|---|---|---|
| `rickspeptidetracker` | rickspeptidetracker.rdguindon.workers.dev | `npm run build` | `npx wrangler deploy --config wrangler.personal.jsonc` |
| `peptide-tracker` | peptide-tracker.rdguindon.workers.dev (+ app.korahpeptides.com, attached in the dashboard) | `npm run build` | `npx wrangler deploy --config wrangler.community.jsonc` |
| `protocol-ai` | protocol-ai.rdguindon.workers.dev | (none) | `npx wrangler deploy --config wrangler.ai.jsonc` |

- **Kept independent of korahpeptides.com.** The wrangler files set no custom domains, so deploys never depend on that domain. Don't add korahpeptides.com routes back to them.
- **`protocol-ai` only answers the personal app** (b80): a browser request from any other site is refused before anything is sent to Anthropic.
- **Firebase rules** are in `firebase/firestore.rules`. They are not deployed by a push: paste them into each Firebase project (Firestore Database → Rules → Publish) whenever they change.
- **`protocol-ai` secrets** live in Cloudflare under Settings → Runtime → Variables and Secrets: `APP_KEY` (matches the access key typed into Insights) and `ANTHROPIC_API_KEY`. It only forwards the fields the app uses. It accepts `claude-haiku-5-5` (the default) or `claude-sonnet-5-5`, and caps the reply length.

## Before every push

```
npm ci
npm test        # builds both files, runs tools/test.py on both (headless) and tools/test-worker.mjs
```

`tools/test.py` needs Python Playwright with Chromium (`pip install playwright && python3 -m playwright install chromium`). It uses fake data and a fake AI service.

## Insights: who decides what

- **The app decides** the flags (`insProtoFlags`, `insLabFlags`, `insHomeFlags`), their order and ids (`insSortFlags`), the rating (`insProtoRating`, `insLabRating`) and each compound's stage (`insStage`). The same data always gives the same flags and rating.
- **Routine flags carry fixed wording** (`note`): missed and extra doses, logging gaps, compounds not on a protocol. They are never sent to the AI.
- **The AI only writes:** an explanation for each remaining flag (`flag_notes`, matched by id), the headline, summary, overlaps, lab notes, recommendations, and compound write-ups.
- **Compound write-ups are saved and reused.** They live in `appData.insGuides`, keyed by compound, dose, route, blend and stage, and are synced. The AI is asked only for ones not saved yet (`compound_guides_needed`). Each report keeps its own copy (`rep.guides`), so old reports don't change. Settings in Insights has a button to clear them.
- Requests go out with `temperature: 0`. If the service refuses that setting, the app retries without it.

## Rules (carried over from the old build log)

1. Any new data list must be added to both `emptyData()` (empty state) and `SYNC_LISTS` (sync list), or the next sync wipes it.
2. `redrawPage()` redraws the page and scrolls to the top. `redrawPage(1)` keeps the scroll position and skips the redraw while a box is being typed in. Anything that runs on its own (not from a tap) uses `redrawPage(1)`. `redrawPage(2)` (b113) is for a tap that should stay in place: it keeps the scroll position and always redraws. `newDay()` redraws when the date has changed since the last draw (`drawnDay`).
3. Never put lab results or any personal data in the code. The page is public.
4. Never spread a large array into a function call (`fn(...big)`, `Math.max.apply(null, big)`). It broke sync at b58.
5. A protocol can have two doses a day. Loop over `doseSlots(p)` and pass the slot to `logFor()` / `slotStatus()`.
6. A phase can have its own schedule. Use `scheduleOn(p, date)` or `isDue(p, date)`, never `p.sched` directly. `phaseOn(p, date)` gives the phase in force.
7. Tapping the dark area round a form must not close it.
9. Sync record format (b77): JSON, gzip-compressed (`z: 1`), then encrypted when there is a passphrase. Records without `z` (before b77) still read. A record over 1,000 KB is refused with a message (Firestore holds at most 1 MB per record). An older copy of the app can't read a `z` record: it shows a sync error and writes nothing, so reload it.
10. Settings sync one by one (b77): `stampChanges()` stamps each changed setting in `appData.settings._mk`, `mergeSettings()` merges per setting. The last-seen values live in `seenSettings`, never in `seenItems` (unknown keys in `seenItems` are treated as deleted items).
11. Insights keeps the newest 10 reports of each kind (`INS_KEEP`).
12. A background redraw (`redrawPage(1)`) keeps typed-but-unsaved boxes (`findUnsaved`/`restoreUnsaved`) and is skipped when a sync brought nothing new (`contentSignature`). Boxes are drawn with `value="…"` from saved data so this works; a box filled by code after drawing is left alone.
13. The sign-in password is never stored. Firebase keeps the session; `restoreSession()` waits for it to restore.
14. Level estimate (b78): each dose is absorbed over its time to peak, then cleared by its half-life (`fractionInBody`, `absorbRate`). Time to peak comes from the compound's own setting (`tPeak`), then published figures (`PEAK_TIMES`), then a rough figure by route (`roughPeakTime`). Add to `PEAK_TIMES` only with a human source, noted in the entry. Doses are cached per compound in `doseList()`; the cache rebuilds after every `saveData()` (`saveCount`), so anything that changes logs or compounds must go through `saveData()`.
15. A sync passphrase (8+ characters) is required on both builds (b78). A personal cloud copy stored before b78 without one is read, then uploaded encrypted.
16. Daily copies (b79, `src/js/snapshots.js`): one per day on this device (IndexedDB, last 14) plus one before a restore, import or Erase everything (last 5). Never synced. Restoring stamps restored items as new so they win the next sync.
17. Sync runs inside a Firestore transaction (b79), so two devices syncing at once both keep their changes. Deletion markers are dropped after 90 days (`DEL_KEEP_DAYS`).
18. Never declare a top-level function name twice, in one file or across files (they share one namespace and the later one silently wins: b78 broke the protocol draft this way). `build.mjs` refuses to build if it happens.
19. Personal and Community look different on purpose (b79): amber vs blue stripe and badge, page title, and a line in Settings and the sync box. `APP_KIND` / `APP_OTHER`.
20. Schedule history (b82): `isDue()` uses `patternFor(p, date)`. Changing a protocol's days or pattern (not the phase layout) sets `schedFrom` to today and saves the old pattern in `schedHist`, so past days keep it. Days before `schedFrom` with no saved pattern are not due. The form shows it as "Pattern in use since". Since b113 the saved pattern includes `split`/`splitFrom`, so ask `doseSlots(p, date)` for past days; switching AM + PM off counts as a change; `patternGap(p)` is the stretch with no saved pattern and `fillPatternGap()` fills it; `scheduleKnown(p, date)` is false on such days, and shots there must not be called off schedule.
21. Password boxes (b83): every `input[type=password]` gets a show/hide eye button automatically (`addPasswordEyes`, `wrapPasswordBox`). New password boxes need nothing extra. A redraw puts them back to hidden. On the empty passphrase box the eye fills in the one saved on this device (`savedSecretFor`, b84); the sign-in password is never saved, so it has nothing to show.
22. Sign-in form (b85): email and password are inside `<form id="sy-form">` (passphrase boxes stay outside it, so password managers don't save the passphrase as the password). Sign in / Create account submit the form; the submit is cancelled and runs the sign-in. This lets iCloud Keychain / Google Password Manager save and fill the password while the app still never stores it.
23. Skipped doses (b86): a log `status` can be `"taken"`, `"missed"` or `"skipped"` (left out on purpose, from the Skip button on Today or Skipped in the calendar). Skipped doses use no stock, are left out of adherence and Insights missed-dose flags, and show grey/dashed. Anything new that counts missed doses must leave skipped ones out.
24. Protocol batch pin (b97): `protocol.batchId` is optional. Always get a protocol's batch with `protocolBatch(p)`, never `currentBatch(p.compoundId)`: no pin gives the old rule; a pinned batch with stock is used; a finished pin moves to a live batch of the same compound and same `vialMg`/`vialUnit`, never another strength (then `null`, `pinFinished(p)` is true and `PIN_DONE` is shown). The protocol's water box edits the chosen batch's `bacMl`. Logs keep their own `batchId` and units.
25. Lab units (b99, `src/js/labs/00-labUnits.js`): stored lab values and ranges are always as printed, and status colours use them. The other country's unit is display-only (`labAltVal`, `labAltRange`), from the fixed table `LAB_CONV`, matched by the test's `key` (set by the AI, checked against `LAB_CONV_KEYS`) or by name, and only when the unit exactly matches one side (`labConv`). Never let the AI convert. Add a test to `LAB_CONV` only with a fixed, published factor; leave out tests whose factor varies by lab (insulin) or can't be converted (Lp(a)). `LAB_AI_PROMPT` reads `LAB_CONV_KEYS` when the page loads, so `00-labUnits.js` must stay ahead of `03-LAB_AI_PROMPT.js`.
26. Lab undo (b100, `src/js/labs/05-labUndo.js`): `labApply()` must call `labUndoSave()` before it changes anything and `labUndoDone()` after it saves. The copy lives in localStorage `labs:undo` (device only, never synced, one import deep). Undo restores `labTests`/`labDraws` whole and removes only the `metrics` ids the import added. Delete all lab data takes `snapBefore()` first and leaves `metrics` alone.
27. Workouts (b101, `src/js/workouts/`, personal only): lists `workouts`, `woRoutines`, `woExercises` are synced and point at exercises **by name**, so renaming one must rename it everywhere (`woOwnForm`). The workout in progress is never in `appData`; it is in localStorage `workouts:live` until Finish. The rest timer stores an end time, not a countdown. Imported workouts have fixed ids (`hv-…`) so a second import adds nothing. Plate calculator (b102): `settings.woPlates` is the plates the gym has, `settings.woBars` the bar weight by exercise name.
28. Workout on the lock screen (b109, `src/js/workouts/10-woLock.js`): a notification, because iOS gives Live Activities to App Store apps only. The page puts it up on `visibilitychange`; the tap is handled in `src/sw.js`. The page can't change it while the phone is locked.
29. Rest alert (b110, `src/js/workouts/11-woAlert.js`, `worker-rest/index.js`): the `rickspeptidetracker` Worker holds one timer per phone in a Durable Object (`RestTimers`) and sends a Web Push when it is due. Its signing key is made on first use and kept in that Durable Object: deleting the class or its storage breaks every phone's subscription until the alert is turned on again. Every push must show a notification, or iOS withdraws the permission.
30. Pauses (b113): `pausedFrom` is the first day of the current pause, `pauses` the finished ones (`[{from, to}]`). Always change `active` together with `markPause(p, wasActive)`. `isDue()` handles both.
31. How long stock lasts (b113): `daysLeft()` walks the schedule with `runOutDays()`; `dueAhead()` carries a protocol on past its end date. The result is cached until the next `saveData()`.
32. Settings object (b113): a sync merges into the settings object already in use (`adoptSettings`), because open pages hold on to it. Never replace `appData.settings` with a new object outside a full redraw.
33. Anything that replaces the data wholesale while sync is on goes through `restoreData()` (snapshots.js), which stamps it as new so it wins the next sync.
34. A log's `short` is the part of its dose the vial couldn't cover, and `sup` says it used supplies. `deleteLog()` needs both to put back the right amount.
35. The workout editor saves each box as it is typed, so `findUnsaved()` skips `.wo-edit`.
36. Lab units on import (b113): `labUnitsDiffer()` compares what units measure; a test in another kind of unit becomes its own test, never an overwrite.
8. Sync switches on only at `my.korahpeptides.com` or a `rickspeptidetracker.*` address (`OWN_SYNC_SITE`). The community build has its own shared Firebase (`COMMUNITY_FIREBASE`, `SHARED_SYNC`).

## Rules for AI editors

1. Never commit a placeholder, a stub, or a partial file. Every commit contains every changed file complete and working. If you cannot write a whole file in one save, STOP and say so. Do not empty it first.
2. Before committing, compare each changed file's size to the old one. If any file got more than 5% smaller and you did not deliberately remove that code, STOP. Something is wrong.
3. Run npm ci && npm test before every push to main. If you cannot run the tests yourself, do NOT push to main: push to a branch named grok-bNN and open a pull request, so the tests can be run before it is merged.
4. Add features by adding code. Never retype or "clean up" code you were not asked to change.
5. Every build gets a version.json bump and a CHANGELOG.md entry in plain English.
6. One build at a time: finish, test and document it before starting the next.
7. If your tool can only save a file by retyping its whole text, do not edit files over about 10 KB. Say so instead (b95/b96: retyped files came back cut short or altered).

## Main names in the app (`src/js/app/`)

| Name | What it is |
|---|---|
| `appData` | all the user's data (saved to the device, synced) |
| `ui` | screen state (current tab, selections) |
| `saveData()` | save `appData` (and schedule a sync) |
| `emptyData()` | empty data |
| `redrawPage()` | redraw the current page |
| `esc()` / `htmlEl()` / `qs()` | escape text for HTML / HTML string to element / `document.querySelector` |
| `openForm(title, body, foot)` / `closeForm()` | open / close a form |
| `PAGES` / `navTabs()` | tab name to page function / side-menu tabs |
| `compoundById()` / `protocolById()` / `batchById()` | look up by id |
| `doseOn(p, date)` / `isDue(p, date)` / `scheduleOn(p, date)` / `phaseOn(p, date)` | dose, due, schedule and phase on a date |
| `labelFields(batch)` / `drawLabel()` | vial label fields / label drawing (CoA, lot and QR are personal-only) |
| `SYNC_LISTS` / `mergeData()` / `packRecord()` | sync lists / merge / compress and encrypt |
| `halfLifeOf(c)` / `levelAt(id, ms)` / `timeToPeak(c, route)` | level estimate |

### Old short names (before b81)

Old notes, commits and the build log use the scrambled names. `tools/rename-map.json` lists every one with its new name. The common ones: `d` appData, `r` ui, `s()` saveData, `l()` emptyData, `Ht` esc, `Vt`/`Rt` openForm/closeForm, `te()` todayIso, `ne()` addDays, `Ce`/`Le`/`qe` compoundById/protocolById/batchById, `Ye` isDue, `EF` scheduleOn, `PI` phaseOn, `SL` doseSlots, `st` logFor, `lt` slotStatus, `Pn` labelFields, `Ha` PAGES, `u` COMPOUND_LIST.

The full history up to b67 is in the Korah Peptides project doc `claude/tracker-build-log.md`. From b68 on, the history is this repo's commit log.
31. Dose events (b114, `src/js/app/21-chartMarks.js`): `doseEvents()` works out starts, stops and dose changes from the shot log. A change counts only when every dosing day in the next 7 days has the new amount. `labEvents()` is the same list without changes, and is what Insights gets, so keep its shape (`date`, `kind`, `name`). `ui.markCid` is the compound picked on every chart.
32. Level curve (b114, `src/js/app/22-levelCurve.js`): `plannedDoses()` is the future in the same form as `doseList()`. A shot with no time uses `shotClock()`, the same as shot reminders.
33. Mixed vials (b114, `src/js/app/23-vialLife.js`): `vialLife(b)` gives the use-by date: `reconDate` + `mixedDaysFor(compound)`, or the typed `expiry` if that is earlier. Only a vial with water in it (`bacMl`) ages. `batch.lifeOk` holds the use-by date the person chose to ignore, so the next vial warns again.
34. Check-in (b114, `src/js/app/24-checkIn.js`): `checkins`, one record a day with the id `ck-<date>` so devices share it. `settings.ckItems` is the questions once edited, `null` for the first five. Scores are stored by the question's key `k`; never reuse a key. Insights gets averages worked out by the app (`ckForInsights`), never the daily scores.
35. Shot reminders (b114, `src/js/alerts/`, personal only; `/rest/shots` in `worker-rest/index.js`; `push` in `src/sw.js`): the Worker holds times and shot ids (`protocolId|date|slot`) only. Names and doses stay in the device's cache `kl-shots`, where `sw.js` looks them up. Never send them to the Worker. Each device is a record in `alerts` (synced) with its push subscription, time zone and name (`shotKind()`, b115; missing until a device from b114 is next opened). `shotSoon(true)` runs after every save; other devices' lists are sent only after a sync has gone through since. Workouts and shots share one push subscription per device, so turning one off must not unsubscribe while the other is on.
