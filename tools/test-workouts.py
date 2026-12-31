"""Headless checks for the Workouts tab (personal build). Run after `node build.mjs`. Uses made-up workouts.

    python3 tools/test-workouts.py [real-hevy-export.csv]     # the optional file is only read, never stored
"""
import csv, os, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []
def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (f"  {extra}" if not ok else ""))
    ok or fails.append(name)

H = '"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_lbs","reps","distance_miles","duration_seconds","rpe"\n'
def row(t, st, en, ex, i, w="", r="", d="", s="", note="", ty="normal"):
    return f'"{t}","{st}","{en}","","{ex}",,"{note}",{i},"{ty}",{w},{r},{d},{s},\n'
A, A2 = ("4 Nov 2026, 06:05", "4 Nov 2026, 07:10"), ("11 Nov 2026, 18:00", "11 Nov 2026, 18:45")
TXT = H + "".join([
    row("Pull", *A2, "Face Pull", 0, 25, 15), row("Pull", *A2, "Face Pull", 1, 27.5, 12, note='Elbows ""high"", slow'), row("Pull", *A2, "My Odd Shoulder Thing", 0, 10, 20, ty="warmup"),
    row("Pull", *A2, "Dead Hang", 0, s=45),
    row("Push", *A, "Back Extension (Hyperextension)", 0, r=1530), row("Push", *A, "Sled Push", 0, d=180, s=65), row("Pull", *A, "Face Pull", 0, 20, 15)])
MEAS = '"date","weight_lbs","fat_percent","neck_in","waist_in"\n"8 May 2026, 00:00",201.5,,,\n'

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    f1, f2 = os.path.join(tmp, "workout_data.csv"), os.path.join(tmp, "measurement_data.csv")
    open(f1, "w").write(TXT); open(f2, "w").write(MEAS)
    br = pw.chromium.launch()
    pg = br.new_page(viewport={"width": 390, "height": 844}, color_scheme="dark")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("file:") else r.abort())
    url = "file://" + os.path.join(ROOT, "dist/personal/index.html")
    J = pg.evaluate
    # b106: the live workout shows one exercise and one set at a time; on(x, s) taps through to it
    def on(x, st):
        if not pg.query_selector(f".wo-now[data-x='{x}']"): pg.click(f"[data-px='{x}']")
        pg.click(f".wo-setrow[data-pick='{st}']")
    pg.goto(url); pg.wait_for_timeout(300)
    pg.click(".navbtn:has-text('Workouts')")
    # import
    pg.set_input_files("#wo-file", [f1, f2]); pg.wait_for_selector("#wi-go")
    check("import offers the run-together reps fix, unticked", J("!document.querySelector('#wi-odd').checked"))
    pg.check("#wi-odd"); pg.click("#wi-go"); pg.wait_for_function("appData.workouts.length")
    check("import: workouts split by start time and title", J("appData.workouts.length") == 3)
    w = J("appData.workouts.find(x=>x.start==='2026-11-11T18:00')")
    check("import: sets, notes, times and set type", w["end"] == "2026-11-11T18:45" and w["ex"][0]["sets"] == [{"w": 25, "r": 15}, {"w": 27.5, "r": 12}] and w["ex"][1]["sets"][0]["t"] == "W" and w["ex"][2]["sets"] == [{"s": 45}], w)
    check("import: 1530 reps read as 15 x 30 lbs", J("appData.workouts.find(x=>x.title==='Push').ex[0].sets[0]") == {"w": 30, "r": 15})
    check("import: weighted version of a reps-only exercise records weight", J("woExercise('Back Extension (Hyperextension)').type") == "wr")
    check("import: unknown exercise added with a guessed muscle", J("woExercise('My Odd Shoulder Thing').muscle") == "Shoulders")
    check("import: routine is the latest session", J("appData.woRoutines.map(r=>[r.name,r.ex.length]).sort()") == [["Pull", 3], ["Push", 2]])
    check("import: body weight added", J("appData.metrics.length===1 && appData.metrics[0].weight") == 201.5)
    pg.set_input_files("#wo-file", [f1, f2]); pg.wait_for_timeout(300)
    check("import: same file again adds nothing", J("appData.workouts.length") == 3 and J("document.querySelector('#scrim').hidden"))
    # live workout
    pg.click(".wo-rcard:has-text('Pull') [data-rstart]")
    r0 = ".wo-ex[data-x='0'] [data-s='0']"
    check("live: last time and suggestion shown", pg.inner_text(r0 + " .wo-prev") == "25 × 15" and pg.get_attribute(r0 + " [data-k=w]", "placeholder") == "25")
    pg.click(r0 + " [data-f=w][data-by='1']"); check("live: plus starts from the suggestion", J("woLive().ex[0].sets[0].w") == 30 and pg.inner_text("[data-pick='0'] b") == "30 × 15")
    pg.click(r0 + " [data-f=w][data-by='-1']")
    pg.click(r0 + " [data-a=tick]")
    check("live: moves on to the next set", pg.query_selector(".wo-ex[data-x='0'] .wo-card[data-s='1']") is not None and pg.inner_text("[data-pick='0'] i") == "Done")
    check("live: menu hidden so the rest timer is at the bottom", not pg.is_visible("#rail"))
    check("live: tick accepts the suggestion", J("woLive().ex[0].sets[0].w===25 && woLive().ex[0].sets[0].r===15 && woLive().ex[0].sets[0].done===1"))
    check("live: rest timer starts and stays on other tabs", pg.is_visible("#wo-rest"))
    pg.click("[data-a=back]"); pg.click(".navbtn:has-text('Stock')"); check("live: rest bar on Stock", pg.is_visible("#wo-rest")); pg.click("#wo-rest [data-r=open]")
    pg.fill(".wo-ex[data-x='0'] [data-s='1'] [data-k=w]", "32,5"); pg.fill(".wo-ex[data-x='0'] [data-s='1'] [data-k=r]", "9")
    pg.click(".wo-ex[data-x='0'] [data-s='1'] [data-a=tick]")
    check("live: typed numbers and a decimal comma", J("woLive().ex[0].sets[1].w") == 32.5)
    check("live: exercise finished, next one opens with its own empty boxes", pg.query_selector(".wo-now[data-x='1']") is not None and pg.input_value(".wo-card [data-k=w]") == "", pg.input_value(".wo-card [data-k=w]"))
    on(2, 0)
    pg.fill(".wo-ex[data-x='2'] [data-s='0'] [data-k=s]", "1:05"); pg.click(".wo-ex[data-x='2'] [data-s='0'] [data-a=tick]")
    check("live: time typed as 1:05", J("woLive().ex[2].sets[0].s") == 65)
    on(0, 0); pg.click(".wo-ex[data-x='0'] [data-a=addset]")
    pg.click("[data-a=addex]"); pg.fill("#wp-q", "leg press mach"); pg.click("#wp-list [data-ex='Leg Press (Machine)']")
    check("live: exercise added", J("woLive().ex.length") == 4)
    pg.click(".wo-ex[data-x='3'] [data-s='0'] [data-a=tick]")
    check("live: an empty set with no history can't be ticked", J("!woLive().ex[3].sets[0].done"))
    pg.wait_for_timeout(400); pg.reload(); pg.wait_for_timeout(400)
    pg.click(".navbtn:has-text('Workouts')"); pg.click("[data-w=resume]"); on(0, 1)
    check("live: survives closing the app", J("woLive().ex[0].sets[1].done") == 1 and pg.input_value(".wo-ex[data-x='0'] [data-s='1'] [data-k=w]") == "32.5")
    J("(()=>{const L=woLive();L.restEnd=Date.now()-1000;woLiveSave(L);woTick()})()")
    check("live: rest ends by itself", not pg.query_selector("#wo-rest") and J("!woLive().restEnd"))
    pg.click("[data-a=finish]"); pg.check("#wf-r"); pg.fill("#wf-n", "<b>good</b>"); pg.click("#wf-save")
    s = J("appData.workouts[appData.workouts.length-1]")
    check("finish: only ticked sets saved", [len(x["sets"]) for x in s["ex"]] == [2, 1] and "done" not in s["ex"][0]["sets"][0] and J("woLive()") is None, s)
    check("finish: note shown as text, not code", "<b>good</b>" in pg.inner_text("#view"))
    check("finish: routine updated when asked", J("appData.woRoutines.find(r=>r.name==='Pull').ex.map(x=>x.sets.length)") == [3, 1, 1, 3])
    # sled push: weight, distance and time
    J("woStart('Sled',[{n:'Sled Push',sets:[{},{}]}])")
    check("sled: weight, distance and time boxes", J("[...document.querySelectorAll('.wo-card[data-s=\"0\"] input')].map(x=>x.dataset.k)") == ["w", "d", "s", "h"])
    check("sled: no plate calculator, fits a phone", not pg.query_selector(".wo-ex [data-a=plates]") and not J("document.documentElement.scrollWidth>innerWidth+1"))
    check("sled: old distance still shown as last time", "180" in pg.inner_text(r0 + " .wo-prev"))
    pg.click("[data-a=open]"); pg.click("#wx-move"); pg.wait_for_function("appData.workouts.some(w=>w.ex.some(x=>x.n==='Sled Push'&&x.sets[0].w===180))")
    check("sled: past distance moved to weight, time kept", J("appData.workouts.find(x=>x.title==='Push').ex[1].sets[0]") == {"w": 180, "s": 65} and J("appData.woRoutines.find(x=>x.name==='Push').ex[1].sets[0]") == {"w": 180, "s": 65})
    check("sled: weight now suggested", pg.get_attribute(r0 + " [data-k=w]", "placeholder") == "180" and pg.get_attribute(r0 + " [data-k=d]", "placeholder") == "0")
    on(0, 1); pg.click(".wo-ex[data-x='0'] [data-a=clock]"); pg.wait_for_timeout(2100); pg.click(".wo-ex[data-x='0'] [data-a=clock]")
    check("sled: stopwatch saves the time", J("woLive().ex[0].sets[1].s") >= 2 and not J("woLive().clock"), J("woLive().ex[0].sets[1]"))
    pg.click("[data-a=clock]"); J("(()=>{const L=woLive();L.clock.t0-=100000;woLiveSave(L)})()")
    pg.screenshot(path="/tmp/timer.png", full_page=True)
    pg.reload(); pg.wait_for_timeout(400); pg.click(".navbtn:has-text('Workouts')"); pg.click("[data-w=resume]")
    check("sled: stopwatch keeps running after the app is closed", J("woClockNow(woLive().clock)") > 101 and pg.inner_text("[data-a=clock]") == "Stop timer")
    pg.click(".wo-card [data-a=step][data-f=s][data-by='1']")
    check("sled: +5 moves a running stopwatch", J("woClockNow(woLive().clock)") > 106)
    pg.fill(".wo-card [data-k=s]", "1:05")
    check("sled: typing a time stops the stopwatch", J("!woLive().clock && woLive().ex[0].sets[1].s") == 65)
    check("heart rate: empty box shows a dash", pg.get_attribute(".wo-card [data-k=h]", "placeholder") == "–")
    pg.fill(".wo-ex[data-x='0'] [data-s='1'] [data-k=h]", "151"); pg.click(".wo-ex[data-x='0'] [data-s='1'] [data-a=step][data-f=h][data-by='1']")
    check("sled: heart rate typed and stepped", J("woLive().ex[0].sets[1].h") == 152)
    pg.fill(".wo-ex[data-x='0'] [data-s='1'] [data-k=w]", "200"); pg.click("[data-a=clock]"); pg.click(".wo-ex[data-x='0'] [data-s='1'] [data-a=tick]")
    check("sled: finishing the set stops the stopwatch, heart rate saved", J("!woLive().clock") and J("woCleanEx(woLive().ex,true)[0].sets[0].h") == 152 and J("woLive().ex[0].sets[1].s") >= 65)
    check("sled: ticks and reads as text", J("woLive().ex[0].sets[1].done") == 1 and J("woSetText({w:200,s:65})") == "200 lbs · 1:05")
    J("(woRestStop(),woLiveSave(null),ui.woOpen=appData.workouts[appData.workouts.length-1].id,redrawPage())")
    # back extension: weight box, and 1530 reps split into 15 x 30
    J("""(()=>{const n='Back Extension (Hyperextension)',o=[{r:1530},{r:1530}];
      appData.workouts.push({id:'bx',title:'Upper',start:'2026-11-20T10:00',end:'2026-11-20T11:00',ex:[{n,sets:o.map(x=>({...x}))}]});
      appData.woRoutines.push({id:'bxr',name:'Upper',order:9,ex:[{n,sets:o.map(x=>({...x}))}]});
      woStart('Upper',woAsHints(appData.woRoutines.find(x=>x.id==='bxr').ex),'bxr')})()""")
    check("back extension: weight and reps boxes", J("[...document.querySelectorAll('.wo-card[data-s=\"0\"] input')].map(x=>x.dataset.k)") == ["w", "r", "h"])
    pg.click("[data-a=open]"); pg.click("#wx-split"); pg.wait_for_function("appData.workouts.find(x=>x.id==='bx').ex[0].sets[1].w===30")
    check("back extension: history and routine split", J("[appData.workouts.find(x=>x.id==='bx').ex[0].sets,appData.woRoutines.find(x=>x.id==='bxr').ex[0].sets]") == [[{"r": 15, "w": 30}] * 2] * 2)
    check("back extension: 30 x 15 now suggested", pg.inner_text(r0 + " .wo-prev") == "30 × 15" and pg.get_attribute(r0 + " [data-k=w]", "placeholder") == "30")
    J("(woLiveSave(null),appData.workouts=appData.workouts.filter(x=>x.id!=='bx'),appData.woRoutines=appData.woRoutines.filter(x=>x.id!=='bxr'),ui.woOpen=appData.workouts[appData.workouts.length-1].id,redrawPage())")
    # plate calculator
    P = lambda t, b, p="[45,35,25,10,5,2.5]": J(f"(()=>{{const x=woLoad({t},{b},{p});return [x.list,x.total,x.exact]}})()")
    check("plates: 270 with no bar", P(270, 0) == [[45, 45, 45], 270, True])
    check("plates: 295 on a 45 bar", P(295, 45) == [[45, 45, 35], 295, True], P(295, 45))
    check("plates: fewest plates, not just biggest first", P(120, 0, "[45,35,25]") == [[35, 25], 120, True], P(120, 0, "[45,35,25]"))
    check("plates: closest below when it can't be made", P(272, 0) == [[45, 45, 45], 270, False])
    check("plates: lighter than the bar", P(30, 45) == [[], 45, False])
    check("plates: no plates chosen", P(100, 45, "[]") == [[], 45, False])
    J("woStart('Legs',[{n:'Hip Thrust (Barbell)',sets:[{hw:225,hr:10},{hw:315,hr:8}]},{n:'Bicep Curl (Dumbbell)',sets:[{hw:20,hr:10}]}])")
    on(1, 0); check("plates: not offered for dumbbells", pg.query_selector(".wo-ex [data-a=plates]") is None)
    on(0, 1); pg.click(".wo-ex [data-a=plates]")
    check("plates: opens for the tapped set with its suggested weight", pg.input_value("#wp-w") == "315" and "3 × 45" in pg.inner_text("#wp-out"), pg.inner_text("#wp-out"))
    pg.click("[data-ps='5']"); check("plates: +5", "3 × 45 + 1 × 2.5" in pg.inner_text("#wp-out"), pg.inner_text("#wp-out"))
    pg.click("[data-pb='0']"); pg.click("[data-pp='2.5']")
    check("plates: bar and plates remembered", J("woBarFor('Hip Thrust (Barbell)')") == 0 and J("woMyPlates().includes(2.5)") is False and J("woBarFor('Bench Press (Barbell)')") == 45)
    check("plates: no sideways scroll", not J("document.documentElement.scrollWidth>innerWidth+1"))
    pg.click("#wp-use"); check("plates: weight goes into that set only", J("[woLive().ex[0].sets[0].w,woLive().ex[0].sets[1].w]") == [None, 320])
    J("(woRestStop(),woLiveSave(null),ui.woOpen=appData.workouts[appData.workouts.length-1].id,redrawPage())")
    # edit, delete, rename
    pg.click("[data-d=edit]"); pg.fill(r0 + " [data-k=r]", "14"); pg.click("[data-a=finish]")
    check("edit: past workout corrected", J(f"appData.workouts.find(x=>x.id==='{s['id']}').ex[0].sets[0].r") == 14)
    J("woOwnForm(woExercise('My Odd Shoulder Thing'))"); pg.fill("#we-n", "Odd Two"); pg.click("#we-save")
    check("rename: history and routines follow", J("!JSON.stringify([appData.workouts,appData.woRoutines]).includes('My Odd')"))
    pg.wait_for_timeout(400)  # let the save (0.2 s after a change) see it first
    J(f"ui.woOpen='{s['id']}';redrawPage()"); pg.click("[data-d=del]"); pg.wait_for_timeout(350)
    check("delete: gone and marked for sync", J("appData.workouts.length") == 3 and J(f"!!appData._del['{s['id']}']"))
    m = J("(()=>{const o=emptyData();o.workouts=[{id:'zz',title:'Other phone',start:'2026-11-20T10:00',end:'2026-11-20T11:00',ex:[],_m:5}];return mergeData(appData,o).workouts.length})()")
    check("sync: workouts from two devices are joined", m == 4)
    for v in ["routines", "progress", "calendar", "history", "exercises"]:
        J(f"ui.woOpen=null;ui.woView='{v}';redrawPage()")
        check(f"{v}: no sideways scroll at 390", not J("document.documentElement.scrollWidth>innerWidth+1"))
    # progress and calendar, with today pinned to Sat 2026-11-28
    J("""(()=>{window.__D=Date;const F=new __D('2026-11-28T12:00').getTime();Date=class extends __D{constructor(...a){a.length?super(...a):super(F)}static now(){return F}};
      window.__k=appData.workouts;const mk=(id,s,m,sets)=>({id,title:id,start:s,end:localDateTime(new __D(new __D(s).getTime()+m*6e4)),ex:[{n:'Face Pull',sets}]});
      appData.workouts=[mk('A','2026-11-22T00:10',60,[{w:10,r:10}]),mk('B','2026-11-26T23:30',90,[{w:5,r:4},{r:1530}]),mk('C','2026-11-26T08:00',30,[{r:6}]),mk('D','2026-11-21T10:00',45,[{w:1,r:1}]),mk('E','2026-11-04T10:00',45,[{w:1,r:1}])];
      ui.woOpen=null;ui.woView='progress';redrawPage()})()""")
    wk = J("woWeeks(12)")
    check("progress: 12 weeks, Sunday to Saturday, midnight finish kept in its week", len(wk) == 12 and wk[-1] == {"week": "2026-11-22", "n": 3, "mins": 180, "vol": 120, "reps": 35, "odd": 1} and wk[-2]["n"] == 1, wk[-2:])
    check("streak and rest days", J("woStreak()") == {"weeks": 2, "rest": 2}, J("woStreak()"))
    pg.click("[data-om=vol]"); check("progress: volume", pg.inner_text(".wo-big") == "120 lbs")
    pg.click("[data-wk='10']"); check("progress: tap a bar", pg.inner_text(".wo-big") == "1 lbs")
    pg.select_option("#wo-range", "0"); check("progress: all time starts at the first week", J("document.querySelectorAll('.wo-chart .b').length") == 4)
    pg.click("[data-wv=calendar]")
    check("calendar: November starts on a Sunday, two on one day", J("document.querySelectorAll('.wo-cal')[0].querySelectorAll('.wo-cd').length") == 30 and pg.inner_text("[data-cd='2026-11-26'] small") == "C +1")
    pg.click("[data-cd='2026-11-26']"); pg.click("[data-od=B]"); check("calendar: opens the workout", pg.inner_text("#view h1") == "B")
    J("ui.woOpen=null;redrawPage()"); pg.click("[data-cv=year]"); check("calendar: year view", J("document.querySelectorAll('.wo-dots [data-on]').length") == 4 and not J("document.documentElement.scrollWidth>innerWidth+1"))
    J("(()=>{Date=__D;appData.workouts=__k;ui.woCal='month';redrawPage()})()")
    # Korah Color Punch colours (b105)
    bg = lambda: J("getComputedStyle(document.body).backgroundColor")
    check("colours: charcoal whatever the phone's setting", bg() == "rgb(22, 30, 41)" and J("(appData.settings.theme='light',applyTheme(),document.documentElement.dataset.theme)") == "dark", bg())
    J("(ui.tab='settings',redrawPage())"); pg.click("#s-theme [data-t=paper]"); check("colours: Light can be chosen", bg() == "rgb(238, 243, 249)", bg())
    pg.click("#s-theme [data-t=dark]"); check("colours: and back", bg() == "rgb(22, 30, 41)")
    J("(()=>{const d=document.createElement('i');d.id='kc';d.setAttribute('style','background:#27567F');document.body.append(d)})()")
    check("colours: dark compound colours brightened on charcoal", J("getComputedStyle(document.querySelector('#kc')).backgroundColor") == "rgb(79, 174, 247)")
    J("(document.querySelector('#kc').remove(),ui.tab='workouts',redrawPage())")
    if len(sys.argv) > 1:
        R = list(csv.DictReader(open(sys.argv[1], encoding="utf-8-sig")))
        J("appData=emptyData();redrawPage()")
        got = pg.evaluate("t=>{const l=woFromHevy(woParseCsv(t)).list;return [l.length,l.reduce((a,w)=>a+woSetCount(w),0),l.reduce((a,w)=>a+woVolume(w),0)]}", open(sys.argv[1], encoding="utf-8").read())
        want = [len({(r["title"], r["start_time"]) for r in R}), len(R), sum(float(r["weight_lbs"] or 0) * float(r["reps"] or 0) for r in R)]
        check(f"real export matches: {want}", got[:2] == want[:2] and abs(got[2] - want[2]) < 0.01, got)
        size = pg.evaluate("async t=>{const l=woFromHevy(woParseCsv(t)).list;return (await gzip(JSON.stringify(l))).length}", open(sys.argv[1], encoding="utf-8").read())
        print("compressed size in the synced copy:", size, "bytes")
    # lock screen (b109): needs a real web address, a service worker and permission
    import functools, http.server, threading
    Hd = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.join(ROOT, "dist/personal")); Hd.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Hd); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    bf = pw.chromium.launch(channel="chromium")  # the full browser: the light headless one has no notifications
    cx = bf.new_context(viewport={"width": 390, "height": 844}); cx.grant_permissions(["notifications"], origin=base)
    cx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    lp = cx.new_page(); lp.on("pageerror", lambda e: errs.append(str(e))); lp.goto(base + "/"); lp.evaluate("navigator.serviceWorker.ready.then(()=>1)")
    NOTES = "navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>[n.title,n.body]))"
    HIDE = "v=>{Object.defineProperty(document,'visibilityState',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"
    lp.evaluate("woStart('Pull',[{n:'Face Pull',note:'',rest:60,sets:[{hw:25,hr:15},{hw:25,hr:15}]}]);ui.tab='workouts';redrawPage()")
    lp.evaluate(HIDE, "hidden"); lp.wait_for_timeout(200); check("lock: nothing shown until it is turned on", lp.evaluate(NOTES) == [])
    lp.evaluate(HIDE, "visible"); lp.click("#wo-lock"); lp.wait_for_timeout(300); check("lock: button turns it on, and offers the rest alert if that failed", lp.inner_text("#wo-lock") == "Turn on rest alert")
    lp.click(".wo-card [data-a=tick]"); lp.evaluate(HIDE, "hidden"); lp.wait_for_timeout(300); nt = lp.evaluate(NOTES)
    check("lock: next set, rest and start time", len(nt) == 1 and nt[0][0] == "Pull" and "Face Pull, set 2 of 2 (25 × 15)" in nt[0][1] and "Rest ends" in nt[0][1] and "Started" in nt[0][1], nt)
    lp.evaluate("ui.tab='stock';redrawPage()")
    cx.service_workers[0].evaluate("async()=>{const n=(await registration.getNotifications())[0];self.dispatchEvent(new NotificationEvent('notificationclick',{notification:n}))}")
    lp.wait_for_timeout(300); check("lock: tapping opens the workout and removes it", lp.query_selector(".wo-now") is not None and lp.evaluate(NOTES) == [])
    lp.evaluate("ui.tab='stock';redrawPage()"); lp.reload(); lp.wait_for_timeout(300); check("lock: opening the app again lands on the workout", lp.query_selector(".wo-now") is not None)
    lp.evaluate("woLiveSave(null)"); lp.goto(base + "/?x#workout"); lp.wait_for_timeout(300); check("lock: old notification after finishing opens Workouts", lp.evaluate("ui.tab==='workouts'&&!ui.woOpen&&!location.hash"))
    lp.evaluate(HIDE, "hidden"); lp.wait_for_timeout(200); check("lock: nothing shown with no workout", lp.evaluate(NOTES) == [])
    # finishing (b111): minutes and name
    lp.evaluate(HIDE, "visible")
    GO = "h=>{woStart('Legs 2',[{n:'Face Pull',note:'',rest:0,sets:[{hw:25,hr:15},{hw:25,hr:15}]}]);const L=woLive();L.t0-=h*36e5;L.start=localDateTime(new Date(L.t0));woLiveSave(L);ui.tab='workouts';redrawPage()}"
    lp.evaluate(GO, 16); lp.click(".wo-card [data-a=tick]")
    check("finish: opened the night before, clock starts at the first set", lp.evaluate("Date.now()-woLive().t0<5000&&woLive().start===localDateTime(new Date(woLive().t0))"))
    check("finish: name at the top can't be typed over", lp.query_selector("#wo-title") is None and "Legs 2" in lp.inner_text(".wo-title"))
    lp.evaluate("(()=>{const L=woLive();L.t0-=5*36e5;L.start=localDateTime(new Date(L.t0));L.last=L.t0+40*6e4;woLiveSave(L)})()"); lp.click("[data-a=finish]")
    check("finish: left open after the last set, minutes stop there", lp.input_value("#wf-m") == "40", lp.input_value("#wf-m"))
    check("finish: no box selected, name shown as text", lp.evaluate("document.activeElement===document.body") and not lp.is_visible("#wf-t") and "Legs 2" in lp.inner_text("#wf-name"))
    lp.click("#wf-ren"); lp.fill("#wf-t", "Legs 3"); lp.click("#wf-save"); check("finish: Rename still works", lp.evaluate("appData.workouts.at(-1).title") == "Legs 3")
    lp.evaluate(GO, 16); lp.evaluate("(()=>{const L=woLive();L.ex[0].sets[0]={w:25,r:15,done:1};woLiveSave(L);redrawPage()})()"); lp.click("[data-a=finish]")
    check("finish: over 4 hours asks for the real time", lp.input_value("#wf-m") == "" and lp.is_visible("#wf-s"))
    if os.environ.get("SHOT"): lp.screenshot(path=os.environ["SHOT"])
    lp.click("#wf-save"); check("finish: and won't save without it", lp.evaluate("!!woLive()"))
    lp.fill("#wf-s", "2026-12-27T10:55"); lp.fill("#wf-m", "50"); lp.click("#wf-save")
    check("finish: saved with the corrected day and length", lp.evaluate("(w=>[w.start,w.end,w.title])(appData.workouts.at(-1))") == ["2026-12-27T10:55", "2026-12-27T11:45", "Legs 2"])
    # rest alert (b110): the Worker and the push service are stood in for; tools/test-rest.mjs checks the Worker
    posts = []
    def rest(r):
        q = r.request
        if q.method == "POST": posts.append((q.url.rsplit("/", 1)[1], q.post_data_json))
        r.fulfill(json={"key": "BKey", "ok": True})
    cx.route("**/rest/*", rest); lp.evaluate(HIDE, "visible")
    lp.evaluate("PushManager.prototype.subscribe=async()=>({endpoint:'https://web.push.apple.com/t',keys:{p256dh:'a',auth:'b'}})")
    lp.evaluate("woStart('Pull',[{n:'Face Pull',note:'',rest:60,sets:[{hw:25,hr:15},{hw:25,hr:15},{hw:25,hr:15}]}]);ui.tab='workouts';redrawPage()"); lp.wait_for_timeout(300)
    lp.click("#wo-lock"); lp.wait_for_timeout(300); check("alert: turned on with one tap", lp.inner_text("#wo-lock") == "Lock screen and rest alert: on", lp.inner_text("#wo-lock"))
    lp.click(".wo-card [data-a=tick]"); lp.wait_for_timeout(200); end = lp.evaluate("woLive().restEnd")
    check("alert: asked for when the rest starts, with the next set", len(posts) == 1 and posts[0][0] == "set" and posts[0][1]["at"] == end and "set 2 of 3 (25 × 15)" in posts[0][1]["body"], posts)
    lp.click("[data-r='15']"); lp.wait_for_timeout(200); check("alert: +15 moves it", posts[-1][0] == "set" and posts[-1][1]["at"] == end + 15000, posts[-1])
    lp.click("[data-r=skip]"); lp.wait_for_timeout(200); check("alert: Skip calls it off", posts[-1][0] == "cancel" and len(posts) == 3, posts)
    lp.evaluate("woRestStart(3)"); lp.wait_for_timeout(300); check("alert: called off in the last seconds with the app open", [x[0] for x in posts[3:]] == ["set", "cancel"], posts[3:])
    lp.evaluate(HIDE, "hidden"); lp.wait_for_timeout(200); check("alert: asked again if locked in those seconds", posts[-1][0] == "set" and len(posts) == 6)
    cd = cx.new_cdp_session(lp); regs = []; cd.on("ServiceWorker.workerRegistrationUpdated", lambda e: regs.extend(e["registrations"])); cd.send("ServiceWorker.enable"); lp.wait_for_timeout(300)
    cd.send("ServiceWorker.deliverPushMessage", {"origin": base, "registrationId": regs[-1]["registrationId"], "data": '{"kind":"rest","title":"Rest is over","body":"Next: Face Pull"}'}); lp.wait_for_timeout(400)
    check("alert: replaces the lock screen note", lp.evaluate(NOTES) == [["Rest is over", "Next: Face Pull"]], lp.evaluate(NOTES))
    bf.close(); srv.shutdown()
    check("no page errors", not errs, errs)
    br.close()
print("\n" + ("ALL PASSED" if not fails else f"{len(fails)} FAILED: " + ", ".join(fails)))
sys.exit(1 if fails else 0)
