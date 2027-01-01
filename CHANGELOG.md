# Changelog

## b115 — 2027-01-01
Shot reminders (personal tracker only): Settings now lists which devices have reminders on, by name, and shows whether this one does. The buttons name the device too ("Send a test to this iPhone"), and a test sent from a computer says it doesn't go to the phone instead of asking you to lock it. The messages for blocked notifications now fit the device. A device turned on before this build gets its name the next time the tracker is opened on it.

## b114 — 2027-01-01
Five additions. No saved data is changed or removed.

**Shot reminders (personal tracker only).** Settings → Shot reminders sends a notification when a shot is due, even with the phone locked. Shots due at the same time come as one. Anything logged or skipped is left out, and with sync on a shot logged on the computer takes the reminder off the phone. Optional: a second reminder after 30, 60 or 120 minutes, and keeping the compound and dose off the lock screen. The reminder service is given times and shot ids only; names and doses never leave the device. Reminders are set two weeks ahead each time the app opens.

**Mixed vials.** Stock shows how long ago each open vial was mixed and its use-by date. Today and Stock warn from five days before, and the next-shot card and log screen say when a vial is past its date. The usual number of days is in Settings (28 to start with); a compound can have its own in Library, and 0 means no limit. A use-by date typed on the batch counts too, whichever is earlier. **Keep using it** hides the warning on Today until the next vial.

**Marks on charts.** The weight, blood pressure, pulse, glucose, body fat and waist charts show a numbered mark for each time a compound was started, stopped or changed in dose, with a list underneath. Lab charts now mark dose changes as well. Pick one compound to see only its marks and how the readings moved since it was started. The small charts on the Weight page now fill their height instead of starting at zero.

**Level curves.** Each compound on Today has a curve in place of the bar: the last two weeks, and the next two if the protocol is followed (three days each way for anything that clears within a day). Tap one for its next low and high points, when it levels off, and up to 12 weeks each way.

**Check-in.** Five questions on Today, scored 1 to 5 with a tap: energy, sleep, appetite, nausea and joint pain. The Check-in page under More has a chart for each, past days, notes, and a form to change the questions. Insights gets the averages, including two weeks before and after each dose change.

Also: an open stock entry no longer makes the page scroll sideways on a phone.

## b113 — 2026-12-31
A round of fixes after a line-by-line check. No saved data is changed or removed.

**Today.** Left open overnight, the app now moves on to the new day by itself. Coming up always lists the next days, however many shots are due today. Today's shots only count as missed once the day is over. Logging from further down the page no longer jumps to the top. The suggested site is never the shoulder blades. When the open vial holds less than the dose, Today and the log screen say so, and only what was in the vial comes off stock.

**Protocols and adherence.** Pausing keeps the days before it, and resuming no longer marks the paused days as missed. For a protocol that was paused before this build, the pause is counted from the day after its last logged shot. Going from AM + PM to once a day keeps the earlier days as they were. If a protocol has early days with no saved schedule, Edit now offers to fill them in. Next shot moves on once today's is logged. Insights no longer flags shots from days whose schedule isn't known.

**Logging.** Picking another compound on the log screen moves to that compound's own protocol, or a one-off. The + button starts on a shot that is still due. An empty date, or a volume with no mixed vial, now gives a message.

**History.** A second shot of one protocol on the same day shows in the calendar. Shots off schedule say why and can be cleared. Deleting a taken shot asks first. Skipped shots are grey in the list, and the list loads 50 at a time.

**Stock.** How long stock lasts follows the schedule day by day, so rest weeks, phases and end dates count. For a protocol that is about to end, it shows how long the stock lasts if you carry on. Supplies go down for shots marked in the calendar and come back on undo.

**Labels, Tools and exports.** The line between the bars follows the route (IM, oral and so on) unless you saved your own wording. Strengths such as 2.5 mg are no longer rounded. IU vials say IU. The draw and mixing calculators start from today's phase, and the runway simulator from the protocol's own schedule. The shot export has the local date and time, and a dose_unit column: `dose_mg` is now `dose`, `vial_mg` is `vial_strength`, and `datetime` is `date` and `time`.

**Sync and backup.** Importing a backup with sync on now sticks; before, the next sync put the newer cloud copy back. Settings changed just after a sync are saved. A wrong passphrase no longer replaces the saved one. Shots logged offline are sent as soon as the connection is back.

**Labs.** A result that arrives in another kind of unit (mg/dL for a test kept in mmol/L) becomes its own test, and the earlier results keep their unit and range. Numbers with a comma, such as 1,024, are read correctly.

**Workouts (personal tracker only).** If the weight stayed the same and then went up last time (110, 110, 120), the next workout starts at the heavier one. A weight that climbs from the first set (280, 300, 340) stays as it was. Removing a set or an exercise no longer moves a weight you typed to the next one. Heart rate starts from the last one you noted (120 if there is none), never saves 0, can be added to a past workout, and is in the spreadsheet.

## b112 — 2026-12-31
Workouts: **time and heart rate.** A timed set (Sled Push (Duration), planks, cardio) has a **Start timer** button under its time. Tap it when you start, **Stop timer** when you finish, and the stopped time goes into the set. It keeps counting if the phone locks or the app closes, and finishing the set stops it too. Every set also has a **Heart rate** box with minus and plus, and the set rows show it as "bpm". Both are saved with the workout and are optional. Personal tracker only.

## b111 — 2026-12-27
Workouts: **minutes.** If a routine was opened more than 30 minutes before the first finished set, the clock and the date start from that set. If a workout is left open for more than 30 minutes after the last set, the minutes stop at that set. If it still comes to over 4 hours, Finish shows when it was opened and asks for the real start and minutes. **Name.** The name is no longer a box you can change by accident: Finish shows it with a Rename button, and no box is selected when the form opens. The name at the top of a workout is plain text too. Personal tracker only.

## b110 — 2026-12-27
Workouts: a **Rest is over** alert that reaches a locked phone, with the next set on it; tapping it opens the workout. If the lock screen display was already on, tap **Turn on rest alert** at the bottom of a workout once. Changing or skipping the rest moves or cancels the alert, and none is sent when the app is open. It needs a connection when the rest starts. The personal tracker's Worker now has a small piece of code (`worker-rest/`) that holds the timer and sends the alert. No saved data changes. Personal tracker only.

## b109 — 2026-12-27
Workouts: a workout in progress can show on the lock screen. Tap **Show on lock screen** at the bottom of a workout once and allow notifications. From then on, locking the phone or leaving the app during a workout puts up a notification with the next set, when the rest ends and when you started; tapping it opens the workout. It goes away when you come back or finish. It is a notification, not a ticking card: iOS keeps those for App Store apps. The choice is kept per device. No saved data changes. Personal tracker only.

## b108 — 2026-12-27
Labs → Table now shows the newest draw in the first column, next to the test names, and older draws to the right, matching the bloodwork spreadsheet. The Draws list was already newest first. No saved data changes.

## b107 — 2026-12-26
Instructions page brought up to date with the b106 menu: Settings, Labs (and Protocols in the personal tracker) are under More on a phone. New "Log your shots" section covers Log shot, the circles, Skip and undo. Added Split AM + PM, Pre-filled pen, the three-dot Share button in Safari on iOS 26, and labs in the list of what a backup holds. The personal tracker also gets a Workouts section. No saved data changes.

## b106 — 2026-12-26
A sleeker look for both trackers, same Color Punch colours. Fewer outlines, larger lettering (Geist), more space. **Menu:** on a phone there are five buttons: Today, Workouts (Protocols in the community tracker), History, Stock and More; every other page is under More. The computer menu still lists everything. **Today:** the earliest dose not logged yet is on top with a syringe filled to the line; the schedule below runs in time order, tap a circle to log and tap it again to undo. **History:** each day is a ring that fills as that day's shots are logged. Doses skipped on purpose are not counted. **Stock:** whatever runs out first is on top; tap a compound for its vials. **Workouts:** Progress opens first. During a workout one set fills the screen, with minus and plus buttons, and it moves on by itself when you finish a set. Tap any set or exercise to jump to it. Saved data is unchanged.

## b105 — 2026-12-26
Both trackers now use the Korah Color Punch colours: charcoal #161E29, blue #4FAEF7, gold #EAAD3C, white #F6F8FC and dark blue lines #1D4A78 (`src/css/korah.css`). Buttons and the open tab are blue; today and items due are gold, and so is the week you tap in Progress (personal only). Red, amber and green keep their meaning in Labs. Compound colours show a brighter match so they stand out on charcoal; the saved colour doesn't change. Settings → Theme now offers Korah Color Punch (the default, whatever the phone is set to) and Light, a light version of the same colours. The strip at the top is gold in the personal tracker and blue in the community one. Community members who had chosen Light keep a light page.

## b104 — 2026-12-26
Workouts: two new pages. **Progress** has a bar for each week showing duration, volume or reps over the last 3 months, the last year or all time; tap a bar to see that week. **Calendar** marks each training day with the workout's name; tap a day to open it. A Year view shows the whole year as dots. Both show your week streak, rest days since the last workout and total workouts. Weeks run Sunday to Saturday. Personal tracker only.

## b103 — 2026-12-26
Workouts: Sled Push now has a weight box, next to distance and time. Fill in whichever you use; any one of them is enough to tick a set. "Weight, distance and time" can also be chosen for your own exercises. If past sled sets have the weight saved as a distance, tap the exercise name: a button there moves it to the weight on every past set, after keeping a safety copy.

Back Extension (Hyperextension) now has a weight box too. Past sets that say something like 1530 reps can be split into 15 reps and 30 lbs the same way, from a button when you tap the exercise name. Personal tracker only.

## b102 — 2026-12-26
Workouts: plate calculator. Tap a weight box and a "Plates for set N" button appears under it, or use the Plates button at the top of the exercise. It draws one side of the bar, lists the plates for each side (fewest plates possible), and can put the weight into the set. Choose which plates your gym has and what the bar or sled weighs; the bar is remembered for each exercise. Barbell exercises start with a 45 lb bar, machines with none. If a weight can't be made with your plates, it shows the closest one below. Dumbbell, cable, band and bodyweight exercises don't show it. Personal tracker only.

## b101 — 2026-12-26
New Workouts tab, in the personal tracker only.

**Routines.** Build a routine from your exercises, sets and rest times, then tap Start. **Logging.** Each set shows what you did last time and suggests those numbers in grey; tap the tick to accept them, or type over them first. Ticking a set starts the rest timer, which stays on screen on every tab. Tap a set's number to mark it as warm-up, drop set or failure. Exercises can be added, swapped, moved or removed mid-workout. The workout in progress is kept on this device, so closing the app doesn't lose it; it joins your history (and syncs) when you tap Finish.

**History.** Every past workout, which can be edited, repeated, saved as a routine or deleted. **Exercises.** About 120 common ones plus your own, with every past session of each.

**Import from Hevy.** Reads Hevy's workout_data.csv and measurement_data.csv. It can make routines from your latest sessions. Importing the same file twice adds nothing twice. A safety copy goes to Settings → Daily copies first.

## b100 — 2026-12-19
Labs can now take back an import and can be wiped clean.

**Undo last import.** Just before an import changes anything, the app keeps a copy of your labs on this device. Afterwards an "Undo last import" button sits at the bottom of the Labs page (with the time of the import), and the "things to check" box after an import has an "Undo this import" button too. Undo puts your labs back exactly as they were: tests, draws and results the import added are removed, values it overwrote go back to what they were, and home readings it added to the Weight page are removed. If you edited your labs after the import, it warns that those edits are undone as well. Only the most recent import can be undone, the button only shows on the device that did the import, and it disappears once used. The removal syncs to your other devices like any other change.

**Delete all lab data.** A red button at the bottom of Labs deletes every test and draw, with their results, notes and targets. You have to type DELETE to switch it on. A safety copy goes to Settings → Daily copies first. Shots, protocols, stock and the Weight page are not touched. With sync on, the deletion reaches the synced copy too.

## b99 — 2026-12-19
Labs now shows each result in both Canadian and US units. The number the lab printed is still the one stored and the one used for the red/amber/green colours. The other unit is worked out by the app, never by the AI, and shown underneath in small grey type: on the By test list, in the Table (value and range), on each test's page (a new "US units" or "Canadian units" box with the converted range, plus the converted value next to each result) and in the chart's tap-for-detail. A "Canadian + US units" box on the Labs page turns it off and on. It is on by default, and the choice syncs.

About 35 common tests are covered: glucose, the cholesterol panel, triglycerides, ApoB/ApoA1, creatinine, urea, uric acid, bilirubin, calcium, magnesium, phosphate, albumin, protein, hemoglobin, MCHC, hematocrit, iron, TIBC, vitamin D, B12, folate, total and free testosterone, estradiol, progesterone, DHEA-S, cortisol, free T4, free T3, IGF-1 (when printed in nmol/L), zinc, and HbA1c (% to mmol/mol by formula). Tests that read the same number in both countries (ALT, AST, eGFR, TSH, ferritin, sodium and so on) get no second number. Lp(a) is never converted because nmol/L and mg/dL measure different things, and insulin is left out because labs use different factors. A conversion only shows when the test is recognised and its unit exactly matches one side, so an unusual unit shows only what the lab printed. Tests already typed in with both units ("mmol/L – mg/dL") are left as they are.

The copied AI instructions have a new rule 16: the AI tags each test with a standard key (for example testosterone_total) so the app knows which test it is, whatever the lab calls it. The AI is told not to convert anything. Results imported before this build are matched by test name. The CSV download still holds the values as printed.

## b98 — 2026-12-19
Labs: "Import file" is now "Import AI file (.json)". Tapping it first shows a short explanation: the button only takes the .json file an AI app makes, lab reports (PDF, Excel, Word, photos) look greyed out in the file window and that is normal, and the easy way in is an AI app plus Paste from AI. From there, "Show me how" opens the guide and "Choose my .json file" opens the file window. If a lab report is picked anyway, a plain message says what to do instead of a confusing error. The guide now says near the top that reports don't go straight in, and spells out how to download and import a .json file, or ask the AI for text instead.

## b97 — 2026-12-14
Protocols can now be set to draw from one batch. In the protocol form, Vial mix has a new "Draws from" list: leave it on "Whichever vial is open" for the old behaviour, or pick a batch (each shows its strength, what's open, sealed vials and lot). The units on Today, the protocol preview and the default vial on the log screen all follow that batch, and the water box edits that batch's water. On the log screen, each vial in "Comes off this vial" now shows its strength, sealed count and lot, and the units change as soon as you pick a different one. When the chosen batch runs out, the app moves to another batch of the same strength. If there isn't one, it never switches to a different strength: Today and the log screen say "Pinned batch is finished, pick a vial." and the one-tap Log button records the dose without touching stock. Shots already logged keep the batch and units they were logged with.

## b96 — 2026-12-14
Put the protocol form, log screen and compound files back exactly as they were in b94. This brings back the dose-change tool, phase templates and the "Picked up where you left off" notice that b95 lost. The batch pin from b95 is removed for now and will come back as its own tested build.

## b95 — 2026-12-14
Batch pin added so a protocol can select which vial batch to draw from. The protocol form lost its dose-change tools, phase templates and the "Picked up where you left off" draft notice.
