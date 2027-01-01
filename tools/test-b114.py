"""Checks for b114: shot reminders, use-by warnings, marks on charts, level curves and the daily check-in.
Run after `node build.mjs`:

    python3 tools/test-b114.py

Made-up data and a made-up reminder service; nothing leaves the machine. DIST=/some/dist runs it on another build.
"""
import functools, http.server, json, math, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.environ.get("DIST", os.path.join(ROOT, "dist"))
fails = []


def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (("  " + str(extra)[:500]) if not ok else ""))
    if not ok:
        fails.append(name)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


SETUP = """()=>{
  const T=todayIso();
  appData=emptyData();
  appData.compounds=[{id:'r',name:'Retatrutide',halfLife:144,tPeak:24,route:'SubQ',color:'#2C6349'},{id:'b',name:'BPC-157',halfLife:4,tPeak:0.5,route:'SubQ',color:'#A8690F'},{id:'t',name:'Testosterone',halfLife:192,route:'SubQ',color:'#A8690F'}];
  window.T=T; window.D=(n)=>addDays(T,n); window.wd=(n)=>(parseDate(T).getDay()+n+700)%7;
  window.P=(id,c,o)=>Object.assign({id,compoundId:c,dose:1,unit:'mg',route:'SubQ',sched:'daily',days:[],startDate:D(-200),active:true,phases:[],time:'08:00'},o||{});
  let k=0; window.took=(c,d,mg,o)=>appData.logs.push(Object.assign({id:'g'+k++,protocolId:'',compoundId:c,date:d,at:new Date(d+'T08:00').toISOString(),status:'taken',doseMg:mg},o||{}));
  window.V=(id,c,o)=>Object.assign({id,compoundId:c,vialMg:10,sealed:1,startVials:2,openMg:4,bacMl:2,reconDate:D(-10),expiry:'',status:'open',vendor:'',lot:'',coa:'',notes:''},o||{});
  window.show=(t,x)=>{ui.tab=t;Object.assign(ui,x||{});redrawPage()};
  window.txt=(e)=>(e?e.textContent:'').replace(/\\s+/g,' ').trim();
  window.ev=()=>doseEvents().map(e=>[e.name.slice(0,3),e.kind,daysBetween(T,e.date),e.from,e.to]);
}"""
# reminders on, with a pretend reminder service: window.posts holds what was sent
ALERTS = """()=>{window.posts=[];window.answer=200;const f=window.fetch;
  window.fetch=async(u,o)=>{if(!String(u).includes('rest/shots'))return f(u,o);window.posts.push(JSON.parse(o.body));return new Response('{}',{status:window.answer})};
  localStorage.setItem('shots:dev','dphone');localStorage.setItem('shots:sub',JSON.stringify({endpoint:'https://web.push.apple.com/x',keys:{p256dh:'a',auth:'b'}}));
  window.last=()=>window.posts[window.posts.length-1];}"""
NOON = "2027-01-06T12:00:00-07:00"

with sync_playwright() as pw:
    br = pw.chromium.launch(channel="chromium")  # the small headless browser blocks notifications

    def page(variant="personal", clock=None, zone="America/Phoenix", width=390, ua=None):
        cx = br.new_context(**({"user_agent": ua} if ua else {}), viewport={"width": width, "height": 844}, timezone_id=zone, locale="en-US", permissions=["notifications"], service_workers="block")
        pg = cx.new_page()
        pg.errs = []
        pg.on("pageerror", lambda e: pg.errs.append(str(e)))
        pg.route("**/*", lambda r: r.continue_() if "localhost" in r.request.url else r.abort())
        if clock:
            pg.clock.install(time=clock)
        pg.goto(urls[variant])
        pg.wait_for_timeout(150)
        pg.evaluate(SETUP)
        return pg

    def t(name, body, ok, variant="personal", clock=None, **kw):
        pg = page(variant, clock, **kw)
        try:
            out = body(pg) if callable(body) else pg.evaluate(body)
            good = bool(ok(out))
        except Exception as e:
            out, good = "stopped: " + str(e).split("\n")[0], False
        check(variant[0].upper() + " " + name, good and not pg.errs, [out, pg.errs])
        pg.context.close()

    urls = {}
    for v, host in [("personal", "rickspeptidetracker.localhost"), ("community", "localhost")]:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=os.path.join(DIST, v)))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        urls[v] = f"http://{host}:{srv.server_port}/"

    for v in ["personal", "community"]:
        # ---- marks: when something was started, stopped or changed
        t("weekly step-ups are each marked, with the amounts",
          "()=>{[1,1,2,2,3,4].forEach((m,i)=>took('r',D(-36+7*i),m));appData.protocols=[P('p','r',{dose:4,sched:'weekdays',days:[wd(-1)]})];return ev()}",
          lambda o: o == [["Ret", "start", -36, "", "1 mg"], ["Ret", "change", -22, "1 mg", "2 mg"], ["Ret", "change", -8, "2 mg", "3 mg"], ["Ret", "change", -1, "3 mg", "4 mg"]], v)
        t("a part dose, a missed PM shot and alternating days leave no mark",
          """()=>{for(let i=-30;i<0;i++){took('b',D(i),i===-12?.4:1);took('r',D(i),i%2?1:2);took('t',D(i),5,{slot:'am'});i%9&&took('t',D(i),5,{slot:'pm'})}return ev()}""",
          lambda o: sorted(x[:3] for x in o) == [["BPC", "start", -30], ["Ret", "start", -30], ["Tes", "start", -30]], v)
        t("a new amount logged only today is marked when it is what the protocol says, not otherwise",
          "()=>{for(let i=-20;i<0;i++){took('b',D(i),1);took('t',D(i),1)}took('b',T,2);took('t',T,2);appData.protocols=[P('p','b',{dose:2}),P('q','t',{dose:1})];return ev().filter(x=>x[1]==='change')}",
          lambda o: o == [["BPC", "change", 0, "1 mg", "2 mg"]], v)
        t("a gap of over 21 days is a stop and a new start",
          "()=>{for(let i=-90;i<-60;i++)took('b',D(i),1);for(let i=-30;i<-25;i++)took('b',D(i),2);return ev()}",
          lambda o: [x[1:3] for x in o] == [["start", -90], ["stop", -61], ["start", -30], ["stop", -26]], v)
        t("what Insights is told about starts and stops is unchanged",
          "()=>{for(let i=-20;i<0;i++)took('b',D(i),i<-9?1:2);return [labEvents(),doseEvents().length]}",
          lambda o: [sorted(e) for e in o[0]] == [["date", "kind", "name"]] and o[1] == 2, v)
        WEIGHT = "appData.settings.trackWeight=true;for(let i=-40;i<=0;i+=5)appData.metrics.push({id:'m'+i,date:D(i),weight:String(200+i/2),sbp:'120',dbp:'80',hr:'60',glucose:'5',bf:'',waist:'',notes:''});for(let i=-30;i<0;i++)took('b',D(i),i<-9?1:2);took('r',D(-20),1);took('r',D(-13),1);took('r',D(-6),1);"
        t("weight, blood pressure, pulse and glucose charts carry the marks",
          "()=>{" + WEIGHT + "show('weight');return [...document.querySelectorAll('.metric-card')].map(c=>c.querySelectorAll('.cmark').length)}", lambda o: o == [3, 3, 3, 3, 3], v)
        t("picking one compound shows only its marks and what moved since it was started",
          "()=>{" + WEIGHT + """show('weight');const s=document.querySelector('.markpick select');s.value='b';s.dispatchEvent(new Event('change'));
            const small=document.querySelector('.metric-card').querySelectorAll('.cmark').length;document.querySelector('.metric-card').click();const f=document.querySelector('.mfull');
            return [small,f.querySelectorAll('.cmark').length,[...f.querySelectorAll('.lab-evlist li')].map(txt).length,txt(f.querySelector('.mfull-since'))]}""",
          lambda o: o[:3] == [2, 2, 2] and "185 to 200 lb (+15)" in o[3], v)
        t("the chart, its dates and the list of marks all fit on a phone",
          "()=>{" + WEIGHT + "show('weight',{markCid:''});document.querySelector('.metric-card').click();const h=document.querySelector('.mfull-chart').getBoundingClientRect(),s=document.querySelector('.mfull-chart svg').getBoundingClientRect(),f=document.querySelector('.mfull').getBoundingClientRect();return [s.bottom<=h.bottom+1,h.height>=200,f.bottom<=innerHeight+1]}",
          lambda o: o == [True, True, True], v)
        t("lab charts mark dose changes too, and the results table ignores the picker",
          """()=>{for(let i=-60;i<0;i++)took('b',D(i),i<-30?1:2);appData.labTests=[{id:'x',name:'IGF-1',unit:'nmol/L',range:'7 - 28',lo:7,hi:28}];appData.labDraws=[-70,-10].map((i,n)=>({id:'d'+n,date:D(i),results:{x:String(15+n)}}));
            show('labs',{labTest:'x'});const a=[...document.querySelectorAll('.lab-evlist li')].map(txt),b=document.querySelectorAll('.cmark').length;const s=document.querySelector('.markpick select');s.value='none';s.dispatchEvent(new Event('change'));
            return [a,b,document.querySelectorAll('.cmark').length,txt(document.querySelector('.lab-res tbody tr .lab-chc'))]}""",
          lambda o: len(o[0]) == 2 and o[0][1].startswith("Changed BPC-157, 1 mg to 2 mg") and o[1] == 2 and o[2] == 0 and "Started BPC-157" in o[3] and "Changed BPC-157" in o[3], v)

        # ---- level curve
        def steady(pg):
            o = pg.evaluate("""()=>{for(let i=70;i>=1;i--)took('r',D(-7*i),2);took('r',T,2);appData.protocols=[P('p','r',{dose:2,sched:'weekdays',days:[wd(0)]})];appData.logs.forEach(g=>g.protocolId='p');
              const f=levelFacts('r');return {low:f.low.v,high:f.high.v,lowIn:(f.low.t-new Date(T+'T08:00').getTime())/864e5,highAfter:(f.high.t-f.low.t)/36e5,settle:f.settle,now:f.now,at:levelAt('r',Date.now())}}""")
            ke = math.log(2) / 144  # the same answer worked out here from first principles: weekly shots, long settled
            lo, hi = 1e-6, 100
            for _ in range(200):
                ka = math.sqrt(lo * hi)
                lo, hi = (ka, hi) if math.log(ka / ke) / (ka - ke) > 24 else (lo, ka)
            amt = lambda h: 2 * ka / (ka - ke) * sum(math.exp(-ke * (h + 168 * n)) - math.exp(-ka * (h + 168 * n)) for n in range(60))
            return o, amt(168) , max(amt(x / 4) for x in range(1, 400))
        t("the high and low points match the same sum worked out separately", steady,
          lambda o: abs(o[0]["low"] / o[1] - 1) < 0.002 and abs(o[0]["high"] / o[2] - 1) < 0.002 and abs(o[0]["lowIn"] - 7) < 1e-6 and 10 < o[0]["highAfter"] < 25
          and o[0]["settle"].startswith("Level since") and abs(o[0]["now"] - o[0]["at"]) < 1e-5, v, NOON)
        t("ahead of now it follows phases, rest weeks, pauses, end dates and skips",
          """()=>{const n=(p)=>{appData.protocols=[p];return plannedDoses(p.compoundId,Date.now()+14*864e5).map(x=>x[1])};
            const phases=n(P('p','b',{startDate:T,escalate:true,phases:[{dose:1,unit:'mg',dur:1,durUnit:'weeks'},{dose:2,unit:'mg',dur:'',durUnit:'weeks'}]}));
            const rest=n(P('p','b',{startDate:T,cycling:true,cycleOnN:5,cycleOnUnit:'days',cycleOffN:30,cycleOffUnit:'days'}));
            const paused=n(P('p','b',{active:false})),ends=n(P('p','b',{startDate:D(-4),weeks:1})),split=n(P('p','b',{split:true,time2:'20:00'}));
            appData.logs=[{id:'s',protocolId:'p',compoundId:'b',date:T,status:'skipped',doseMg:0}];const skipped=n(P('p','b'));
            return [phases.filter(x=>x===1).length,phases.filter(x=>x===2).length,rest.length,paused.length,ends.length,split.length,skipped.length]}""",
          lambda o: o == [7, 8, 5, 0, 3, 29, 14], v, NOON)
        t("Today draws a curve for each compound, and tapping one opens it",
          "()=>{took('r',D(-3),2);took('b',D(-1),1);appData.protocols=[P('p','r',{sched:'weekdays',days:[wd(-3)]}),P('q','b')];show('today');const n=document.querySelectorAll('.lvmini').length;document.querySelector('[data-level=r]').click();const f=document.querySelector('.mfull');const a=f.querySelector('.seg [aria-pressed=true]').textContent;f.querySelectorAll('.seg button')[3].click();return [n,a,f.querySelector('.seg [aria-pressed=true]').textContent,txt(f.querySelector('.mfull-foot')),f.querySelectorAll('path').length]}",
          lambda o: o[0] == 2 and o[1] == "2 weeks" and o[2] == "12 weeks" and "Lowest before your next shot" in o[3] and "Still building" in o[3] and o[4] == 3, v, NOON)
        t("a shot that is overdue is not given a made-up time",
          "()=>{took('b',D(-1),1);appData.protocols=[P('q','b')];openLevelFull('b');return txt(document.querySelector('.mfull-foot'))}", lambda o: "Now: your next shot is due" in o, v, NOON)
        t("something that clears between shots says so, and nothing coming up is plain",
          "()=>{took('b',D(-1),1);appData.protocols=[P('q','b')];const a=levelFacts('b').settle;appData.protocols=[];const b=levelFacts('b');return [a,b.low]}", lambda o: "does not build up" in o[0] and o[1] is None, v, NOON)

        # ---- mixed vials
        t("a mixed vial warns five days before, then counts the days past",
          "()=>[-10,-22,-23,-28,-29].map(d=>{const l=vialLife(V('v','b',{reconDate:D(d)}));return [l.state,l.left,lifeTag(l)]})",
          lambda o: o == [["", 18, "Use within 18 days"], ["", 6, "Use within 6 days"], ["due", 5, "Use within 5 days"], ["due", 0, "Use by today"], ["late", -1, "1 day past use-by"]], v)
        t("the earlier of a typed use-by date and the days since mixing counts",
          "()=>[vialLife(V('v','b',{expiry:D(3)})).left,vialLife(V('v','b',{expiry:D(300)})).left,vialLife(V('v','b',{openMg:0,reconDate:'',expiry:D(20)})).state,vialLife(V('v','b',{openMg:0,reconDate:'',expiry:''})).state,vialLife(V('v','b',{bacMl:'',reconDate:D(-90)})).state]",
          lambda o: o == [3, 18, "due", "", ""], v)
        t("a compound's own number of days wins, 0 means no limit, and Settings changes the usual number",
          "()=>{const b=compoundById('b'),l=()=>vialLife(V('v','b',{reconDate:D(-30)})).left;const a=l();b.mixedDays='60';const c=l();b.mixedDays='0';const d=l();delete b.mixedDays;show('settings');const s=document.querySelector('#s-md');s.value='40';s.dispatchEvent(new Event('change'));const e=l();appData.settings.mixedDays=0;return [a,c,d,e,l()]}",
          lambda o: o == [-2, 30, None, 10, None], v)
        t("the number of days is saved on the compound form",
          "()=>{compoundForm('b');qs('#c-md').value='21';qs('#c-save').click();const a=compoundById('b').mixedDays;compoundForm('b');const shown=qs('#c-md').value;qs('#c-md').value='';qs('#c-save').click();return [a,shown,mixedDaysFor(compoundById('b'))]}", lambda o: o == ["21", "21", 28], v)
        t("Today lists the vial, Keep using it hides it, and the next vial warns again",
          """()=>{appData.protocols=[P('p','b')];appData.batches=[V('v','b',{reconDate:D(-31)})];show('today');const a=txt(document.querySelector('.lifebox')),w=txt(document.querySelector('.latewarn'));
            document.querySelector('[data-keep]').click();const b=!document.querySelector('.lifebox')&&!document.querySelector('.latewarn');show('stock');const s=txt(document.querySelector('.stk .pill.late'));
            openNewVial(appData.batches[0]);appData.batches[0].reconDate=D(-27);show('today');return [a,w,b,s,txt(document.querySelector('.lifebox .pill'))]}""",
          lambda o: "3 days past use-by" in o[0] and "mixed 31 days ago" in o[0] and "3 days past" in o[1] and o[2] and o[3] == "3 days past use-by" and o[4] == "Use within 1 day", v)
        t("the log screen warns about a vial past its date",
          "()=>{appData.protocols=[P('p','b')];appData.batches=[V('v','b',{reconDate:D(-31)})];show('log',{logDraft:newLogDraft('p')});return txt(document.querySelector('#lg-nvbox .latewarn'))}", lambda o: "3 days past its use-by date" in o, v)
        t("a vial of something you have paused is left off Today",
          "()=>{appData.protocols=[P('p','b',{active:false}),P('q','r')];appData.batches=[V('v','b',{reconDate:D(-31)})];show('today');return !document.querySelector('.lifebox')}", lambda o: o, v)

        # ---- check-in
        def taps(pg):
            pg.evaluate("()=>{appData.protocols=[P('p','b')];show('today')}")
            for i, n in enumerate([4, 3, 2, 1]):
                pg.click(f".ckrow:nth-child({i + 1}) [data-v='{n}']")
            a = pg.evaluate("()=>[JSON.stringify(appData.checkins[0].s),!!document.querySelector('.ckdone')]")
            pg.click(".ckrow:nth-child(1) [data-v='4']")
            b = pg.evaluate("()=>'energy' in appData.checkins[0].s")
            pg.click(".ckrow:nth-child(1) [data-v='5']")
            pg.click(".ckrow:nth-child(5) [data-v='2']")
            c = pg.evaluate("()=>txt(document.querySelector('.ckdone p'))")
            pg.click(".ckdone button")
            return a + [b, c, pg.evaluate("()=>document.querySelectorAll('.ckrow').length")]
        t("a tap saves, a second tap clears, and a finished day folds to one line", taps,
          lambda o: o == ['{"energy":4,"sleep":3,"appetite":2,"nausea":1}', False, False, "Energy 5Sleep 3Appetite 2Nausea 1Joint pain 2", 5], v)
        t("clearing the last score removes the day; a note alone keeps it",
          "()=>{ckSave(T,r=>r.s.energy=3);ckSave(T,r=>delete r.s.energy);const a=appData.checkins.length;ckSave(T,r=>r.note='x');return [a,appData.checkins.length]}", lambda o: o == [0, 1], v)

        def past(pg):
            pg.evaluate("()=>show('checkin')")
            pg.fill("#ck-date", pg.evaluate("()=>D(-2)"))
            pg.dispatch_event("#ck-date", "change")
            pg.click(".ckrow:nth-child(2) [data-v='5']")
            pg.fill("#ck-note", "slept well")
            pg.dispatch_event("#ck-note", "change")
            return pg.evaluate("()=>appData.checkins.map(x=>[daysBetween(T,x.date),x.s.sleep,x.note])")
        t("a past day can be filled in with a note", past, lambda o: o == [[-2, 5, "slept well"]], v)

        def questions(pg):
            pg.evaluate("()=>{ckSave(D(-1),r=>r.s.nausea=4);show('checkin');ckItemsForm()}")
            pg.click("[data-rm='3']")
            pg.click("#ck-add")
            pg.fill(".ckedit:last-child .ce-n", "Food noise")
            pg.click("#ck-save")
            a = pg.evaluate("()=>[ckItems().map(x=>x.n),ckScore(D(-1),'nausea')]")
            pg.evaluate("()=>ckItemsForm()")
            pg.click("#ck-reset")
            pg.uncheck("#ck-on")
            pg.click("#ck-save")
            return a + pg.evaluate("()=>{appData.protocols=[P('p','b')];show('today');return [appData.settings.ckItems,!document.querySelector('.ckbox')]}")
        t("questions can be added, removed and reset, old scores stay, and Today can leave it out", questions,
          lambda o: o == [["Energy", "Sleep", "Appetite", "Joint pain", "Food noise"], 4, None, True], v)
        t("the chart compares two weeks each side of the last change",
          "()=>{for(let i=-40;i<0;i++){took('b',D(i),i<-10?1:2);ckSave(D(i),r=>r.s.energy=i<-10?2:4)}ui.markCid='b';openSeriesFull('Energy','of 5',ckSeries('energy'),[1,5],true);return txt(document.querySelector('.mfull-since'))}",
          lambda o: o.startswith("Averaged 2 in the two weeks before you changed BPC-157 to 2 mg") and "and 4 in the two weeks after" in o, v)
        t("two devices scoring the same day end with one record, and both lists sync",
          "()=>{const a=emptyData(),b=emptyData();a.checkins=[{id:'ck-'+T,date:T,s:{energy:2},_m:1}];b.checkins=[{id:'ck-'+T,date:T,s:{energy:4},_m:2}];const m=mergeData(a,b);return [m.checkins.length,m.checkins[0].s.energy,['checkins','alerts'].every(k=>SYNC_LISTS.includes(k)&&Array.isArray(emptyData()[k]))]}", lambda o: o == [1, 4, True], v)
        t("data saved before this build opens, with the new settings filled in",
          """()=>{const old=emptyData();old.compounds=appData.compounds;delete old.checkins;delete old.alerts;for(const k of ['mixedDays','checkin','ckItems','shotTime','shotAgain','shotNames'])delete old.settings[k];
            const d=Object.assign(emptyData(),JSON.parse(JSON.stringify(old)));d.settings=Object.assign(emptyData().settings,old.settings);appData=d;appData.protocols=[P('p','b')];for(const x of ['today','stock','checkin','settings','more'])show(x);return [d.checkins.length,d.settings.mixedDays,d.settings.shotTime]}""",
          lambda o: o == [0, 28, "09:00"], v)

        # ---- every page fits a small phone, in both looks
        t("no page scrolls sideways on a small phone",
          """()=>{appData.settings.trackWeight=true;appData.protocols=[P('p','b',{split:true}),P('q','r')];appData.batches=[V('v','b',{reconDate:D(-31),vendor:'Some vendor',lot:'AB-1234'}),V('w','r')];ui.stk={b:true,r:true};
            for(let i=-30;i<0;i++){took('b',D(i),1);ckSave(D(i),r=>{for(const it of ckItems())r.s[it.k]=3})}appData.metrics=[-9,-1].map(i=>({id:'m'+i,date:D(i),weight:'200',sbp:'120',dbp:'80',hr:'60',glucose:'5'}));
            const bad=[];for(const th of ['dark','paper']){appData.settings.theme=th;applyTheme();for(const x of ['today','stock','checkin','weight','settings','more','library','log']){show(x);document.documentElement.scrollWidth>innerWidth+1&&bad.push(x+' '+th)}}return bad}""",
          lambda o: o == [], v, width=360)

    # ---- shot reminders (personal only)
    t("one reminder for each time, with everything due then, leaving out what is logged",
      """()=>{appData.protocols=[P('p','b',{split:true,time:'13:00',time2:''}),P('q','r',{time:'13:00'}),P('z','t',{time:''})];appData.logs=[{id:'x',protocolId:'q',compoundId:'r',date:D(1),status:'skipped'}];
        const {list,lines}=shotPlan(shotZone()),h=(x)=>{const d=new Date(x[0]);return [daysBetween(T,isoDate(d)),d.getHours(),x[1].map(k=>k.split('|')[0]+k.split('|')[2]).join()]};
        return {first:list.slice(0,6).map(h),n:list.length,end:h(list[list.length-1]),line:lines['q|'+T+'|']}}""",
      lambda o: o["first"] == [[0, 13, "pam,q"], [0, 20, "ppm"], [1, 9, "z"], [1, 13, "pam"], [1, 20, "ppm"], [2, 9, "z"]] and o["end"] == [15, 9, ""] and o["line"] == ["Retatrutide", "1 mg"], clock=NOON)
    t("a second reminder comes later and is marked as one",
      "()=>{appData.settings.shotAgain=60;appData.protocols=[P('p','b',{time:'11:30'})];return shotPlan(shotZone()).list.slice(0,3).map(x=>[new Date(x[0]).getHours()+':'+new Date(x[0]).getMinutes(),x[2]||0])}",
      lambda o: o == [["12:30", 1], ["11:30", 0], ["12:30", 1]], clock=NOON)
    t("times are worked out in the phone's own time zone, across a clock change",
      "()=>[shotAt('2027-01-06','08:00','America/Phoenix'),shotAt('2027-03-13','08:00','America/Toronto'),shotAt('2027-03-14','08:00','America/Toronto'),shotAt('2027-01-06','08:00','America/New_York')].map(x=>new Date(x).toISOString().slice(5,16))",
      lambda o: o == ["01-06T15:00", "03-13T13:00", "03-14T12:00", "01-06T13:00"], zone="America/New_York")

    def sends(pg):
        pg.evaluate(ALERTS)
        pg.evaluate("()=>{appData.protocols=[P('p','b',{time:'13:00'}),P('q','r',{time:'13:00'})];saveData()}")
        pg.clock.run_for(1500)
        a = pg.evaluate("()=>({n:posts.length,ids:last().list[0][1].length,body:JSON.stringify(posts),rec:appData.alerts.map(x=>[x.id,x.zone])})")
        pg.evaluate("()=>{saveData();redrawPage()}")
        pg.clock.run_for(1500)
        same = pg.evaluate("()=>posts.length")
        pg.evaluate("()=>{quickLog('q','taken');redrawPage(2)}")
        pg.clock.run_for(1500)
        b = pg.evaluate("()=>({n:posts.length,ids:last().list[0][1]})")
        return a, same, b
    t("it is sent once, again after a shot is logged, and never with a name or dose", sends,
      lambda o: o[0]["n"] == 1 and o[0]["ids"] == 2 and "BPC" not in o[0]["body"] and "Reta" not in o[0]["body"] and " mg" not in o[0]["body"] and o[0]["rec"] == [["dphone", "America/Phoenix"]] and o[1] == 1 and o[2]["n"] == 2 and len(o[2]["ids"]) == 1 and o[2]["ids"][0].startswith("p|"), clock=NOON)

    def leaving(pg):
        pg.evaluate(ALERTS)
        pg.evaluate("()=>{appData.protocols=[P('p','b',{time:'13:00'})];shotSoon(true);Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}")
        return pg.evaluate("()=>new Promise(r=>setTimeout(()=>r(posts.length),50))")
    t("leaving the app sends a waiting change straight away", leaving, lambda o: o == 1)

    def computer(pg):
        pg.evaluate(ALERTS)
        pg.evaluate("""()=>{localStorage.removeItem('shots:dev');localStorage.removeItem('shots:sub');appData.alerts=[{id:'dphone',zone:'America/Phoenix',sub:{endpoint:'https://web.push.apple.com/x',keys:{}}}];
          appData.protocols=[P('p','b',{time:'13:00'}),P('q','r',{time:'13:00'})];redrawPage()}""")
        pg.clock.run_for(1500)
        idle = pg.evaluate("()=>posts.length")
        pg.evaluate("()=>quickLog('q','taken')")
        pg.clock.run_for(1500)
        unsynced = pg.evaluate("()=>posts.length")
        pg.evaluate("()=>{syncState={status:'ok',msg:'',at:Date.now()};shotSoon()}")
        pg.clock.run_for(1500)
        return idle, unsynced, pg.evaluate("()=>[posts.length,last().sub.endpoint,last().list[0][1].map(k=>k[0]),new Date(last().list[0][0]).toISOString().slice(11,16)]")
    t("a shot logged on the computer takes the phone's reminder off, once it has synced", computer,
      lambda o: o[0] == 0 and o[1] == 0 and o[2] == [1, "https://web.push.apple.com/x", ["p"], "20:00"], clock=NOON, zone="America/New_York")

    def dropped(pg):
        pg.evaluate(ALERTS)
        pg.evaluate("()=>{window.answer=410;appData.protocols=[P('p','b')];shotSoon(true)}")
        pg.wait_for_timeout(900)
        return pg.evaluate("()=>[!!shotSub(),appData.alerts.length,txt(qs('#toast'))]")
    t("when the phone has turned them off, the app says so", dropped, lambda o: o[0] is False and o[1] == 0 and "Shot reminders were turned off on this" in o[2])

    def off(pg):
        pg.evaluate(ALERTS)
        pg.evaluate("()=>{appData.protocols=[P('p','b')];show('settings')}")
        pg.wait_for_timeout(900)
        on = pg.evaluate("()=>[txt(qs('#shot-on')),txt(qs('#shot-state'))]")
        pg.evaluate("()=>{window.answer=500;}")
        pg.click("#shot-on")
        pg.wait_for_timeout(100)
        kept = pg.evaluate("()=>!!shotSub()")
        pg.evaluate("()=>{window.answer=200;}")
        pg.click("#shot-on")
        pg.wait_for_timeout(300)
        return on, kept, pg.evaluate("()=>[last().list.length,!!shotSub(),appData.alerts.length,txt(qs('#shot-on'))]")
    t("Settings shows the next one; turning off ends them, and says so if it can't", off,
      lambda o: o[0][0].startswith("Turn off on this ") and o[0][1].startswith("Next reminder:") and o[1] and o[2][:3] == [0, False, 0] and o[2][3].startswith("Turn on for this "))
    # b115: each device is named, and a test says where it goes
    UAS = {"iPhone": "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
           "Windows computer": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"}

    def devices(pg):
        pg.evaluate(ALERTS)
        pg.evaluate("""()=>{appData.protocols=[P('p','b')];appData.alerts=[{id:'dphone',zone:shotZone(),sub:JSON.parse(localStorage.getItem('shots:sub'))},{id:'d2',zone:'America/Phoenix',name:'iPad',sub:{endpoint:'https://web.push.apple.com/2'}},{id:'d3',zone:'America/Phoenix',sub:{endpoint:'https://fcm.googleapis.com/3'}}];show('settings')}""")
        pg.wait_for_timeout(900)
        rows = lambda: pg.evaluate("()=>[...document.querySelectorAll('#shot-devs li')].map(x=>[...x.children].map(txt).join(': '))")
        on = rows()
        name = pg.evaluate("()=>appData.alerts[0].name")
        btn = pg.evaluate("()=>txt(qs('#shot-test'))")
        pg.click("#shot-test")
        pg.wait_for_timeout(100)
        said = pg.evaluate("()=>[txt(qs('#toast')),last().list[0][1],last().sub.endpoint]")
        pg.click("#shot-on")
        pg.wait_for_timeout(300)
        return {"on": on, "name": name, "btn": btn, "said": said, "off": rows(), "wide": pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1")}
    for kind, ua in UAS.items():
        t(f"{kind}: Settings lists the devices, and the test names this one", devices,
          lambda o, k=kind: o["on"] == [f"This {k}: On", "Computer or Android device: On", "iPad: On"] and o["name"] == k and o["btn"] == f"Send a test to this {k}"
          and ("Lock your iPhone now" in o["said"][0] if k == "iPhone" else "doesn’t go to your phone" in o["said"][0] and "Lock" not in o["said"][0])
          and o["said"][1:] == [["test"], "https://web.push.apple.com/x"] and o["off"][0] == f"This {k}: Off" and not o["wide"], ua=ua, width=360)
    t("turning the workout alert off leaves shot reminders on",
      "async()=>{let un=0;const R={pushManager:{getSubscription:async()=>({unsubscribe:()=>un++})},getNotifications:async()=>[]};Object.defineProperty(navigator.serviceWorker,'ready',{get:async()=>R});localStorage.setItem('shots:dev','d1');localStorage.setItem('shots:sub','{\"endpoint\":\"x\"}');woPushOff();await new Promise(r=>setTimeout(r,50));const a=un;localStorage.removeItem('shots:dev');woPushOff();await new Promise(r=>setTimeout(r,50));return [a,un]}",
      lambda o: o == [0, 1])
    t("Insights gets the averages, not the daily scores",
      "()=>{for(let i=-40;i<=0;i++){took('b',D(i),i<-10?1:2);ckSave(D(i),r=>r.s.energy=i<-10?2:4)}return ckForInsights(D(-13),T)}",
      lambda o: o["questions"] == [{"question": "Energy", "one_means": "low", "five_means": "high", "average": 3.6, "days_scored": 14, "average_in_the_period_before": 2}] and o["around_changes"][0]["two_weeks_before_and_after"] == [{"question": "Energy", "before": 2, "after": 4}])
    t("Insights is told nothing when nothing was scored", "()=>ckForInsights(D(-13),T)===undefined", lambda o: o)
    t("the community tracker has no shot reminders", "()=>{show('settings');return [typeof window.shotPanel,!!qs('#shot-panel'),/reminder/i.test(txt(qs('#view')))]}", lambda o: o == ["undefined", False, False], "community")
    br.close()

    # ---- what the phone shows: the real sw.js, with a push handed to it by the browser
    br = pw.chromium.launch(channel="chromium")
    cx = br.new_context(timezone_id="America/Phoenix", locale="en-US", permissions=["notifications"])
    pg = cx.new_page()
    pg.route("**/*", lambda r: r.continue_() if "localhost" in r.request.url else r.abort())
    pg.goto(urls["personal"].replace("rickspeptidetracker.localhost", "localhost"))
    pg.evaluate("()=>navigator.serviceWorker.ready.then(()=>1)")
    pg.evaluate(SETUP)
    pg.evaluate("()=>{appData.protocols=[P('p','b',{dose:250,unit:'mcg'}),P('q','r',{dose:2})];appData.batches=[V('v','b')];shotCache(shotPlan(shotZone()).lines)}")
    pg.wait_for_timeout(300)
    cdp = cx.new_cdp_session(pg)
    regs = []
    cdp.on("ServiceWorker.workerRegistrationUpdated", lambda e: regs.extend(e["registrations"]))
    cdp.send("ServiceWorker.enable")
    pg.wait_for_timeout(300)

    def push(m):
        pg.evaluate("()=>navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.forEach(n=>n.close()))")
        cdp.send("ServiceWorker.deliverPushMessage", {"origin": pg.evaluate("()=>location.origin"), "registrationId": regs[-1]["registrationId"], "data": json.dumps(m)})
        pg.wait_for_timeout(300)
        return pg.evaluate("()=>navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>[n.title,n.body,n.data&&n.data.open]))")
    day = pg.evaluate("()=>D(1)")
    one = push({"kind": "shot", "at": 1, "k": [f"p|{day}|"]})
    check("phone: one shot by name, dose and units", one == [["BPC-157 is due", "250 mcg, 5 units", "today"]], one)
    two = push({"kind": "shot", "at": 2, "k": [f"p|{day}|", f"q|{day}|", "gone|x|"]})
    check("phone: several shots in one reminder, with any it doesn't know counted", two == [["3 shots are due", "BPC-157, 250 mcg, 5 units\nRetatrutide, 2 mg\nand 1 more", "today"]], two)
    agn = push({"kind": "shot", "at": 3, "k": [f"q|{day}|"], "again": 1})
    check("phone: the second reminder says it isn't logged", agn == [["Not logged yet: Retatrutide", "2 mg", "today"]], agn)
    unk = push({"kind": "shot", "at": 4, "k": ["zz|x|"]})
    check("phone: an unknown shot still shows something", unk == [["A shot is due", "Tap to open your tracker.", "today"]], unk)
    end = push({"kind": "shot", "at": 5, "k": []})
    check("phone: after two weeks without opening the app it says so", end and end[0][0] == "Open your tracker to keep shot reminders going", end)
    pg.evaluate("()=>{appData.settings.shotNames=false;shotCache(shotPlan(shotZone()).lines)}")
    pg.wait_for_timeout(200)
    hid = push({"kind": "shot", "at": 6, "k": [f"p|{day}|"]})
    check("phone: names can be kept off the lock screen", hid == [["A shot is due", "Tap to open your tracker.", "today"]], hid)
    rest = push({"kind": "rest", "title": "Rest is over", "body": "Next: Face Pull"})
    check("phone: the workout rest alert still works", rest == [["Rest is over", "Next: Face Pull", "workout"]], rest)
    br.close()

print("\n" + ("FAILED: " + ", ".join(fails) if fails else "ALL PASSED"))
sys.exit(1 if fails else 0)
