"""Checks for the b113 fixes. Run after `node build.mjs`:

    python3 tools/test-b113.py

Made-up data and a made-up cloud copy; nothing leaves the machine. DIST=/some/dist runs it on another build.
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.environ.get("DIST", os.path.join(ROOT, "dist"))
fails = []


def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (("  " + str(extra)[:300]) if not ok else ""))
    if not ok:
        fails.append(name)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


SETUP = """()=>{
  const T=todayIso();
  appData=emptyData();
  appData.compounds=[{id:'h',name:'HGH / Somatropin',base:'iu',route:'SubQ',color:'#27567F'},{id:'r',name:'Retatrutide',route:'SubQ',color:'#2C6349'},{id:'m',name:'MOTS-c',route:'SubQ',color:'#A8690F'},{id:'x',name:'KPV',route:'SubQ',color:'#A8690F'},{id:'t',name:'Testosterone',route:'SubQ',color:'#A8690F'}];
  window.P=(id,c,o)=>Object.assign({id,compoundId:c,dose:1,unit:'mg',route:'SubQ',sched:'daily',days:[1,3,5],startDate:addDays(T,-60),active:true,phases:[],time:'05:30'},o||{});
  window.took=(p,c,n,o)=>{for(let i=1;i<=n;i++)appData.logs.push(Object.assign({id:p+i+((o||{}).slot||''),protocolId:p,compoundId:c,date:addDays(T,-i),at:new Date(Date.now()-i*864e5).toISOString(),status:'taken',doseMg:1},o||{}))};
  window.show=(t,x)=>{ui.tab=t;Object.assign(ui,x||{});redrawPage()};
  window.txt=(e)=>(e?e.textContent:'').replace(/\\s+/g,' ').trim();
  window.calls=0; window.confirm=()=>{window.calls++;return true};
}"""
# a pretend Firebase that keeps one record in window.cloud
CLOUD = """()=>{window.cloud=null;localStorage.setItem('protocol:pass','longpassphrase');
  appData.settings.sync={enabled:true,config:'x',email:'e@e',auto:false};
  fb={instance:1,_ready:true,_watching:true,persisted:true,authI:{currentUser:{uid:'u',email:'e@e'}},auth:{},db:1,fs:{doc:()=>1,setDoc:async(o,r)=>{window.cloud=r},runTransaction:async(d,f)=>f({get:async()=>({exists:()=>!!window.cloud,data:()=>window.cloud}),set:(o,r)=>{window.cloud=r}})}};
  rememberSeen();}"""

with sync_playwright() as pw:
    br = pw.chromium.launch()

    def page(variant, clock=None):
        pg = br.new_page(viewport={"width": 390, "height": 844}, timezone_id="America/New_York", locale="en-US")
        pg.errs = []
        pg.on("pageerror", lambda e: pg.errs.append(str(e)))
        pg.route("**/*", lambda r: r.continue_() if "localhost" in r.request.url else r.abort())
        if clock:
            pg.clock.install(time=clock)
        pg.goto(urls[variant])
        pg.wait_for_timeout(200)
        pg.evaluate(SETUP)
        return pg

    def t(name, body, ok, variant="personal", clock=None, cloud=False):
        """body: JavaScript, or a function of the page. ok: a test of what it gives back."""
        pg = page(variant, clock)
        try:
            if cloud:
                pg.evaluate(CLOUD)
            out = body(pg) if callable(body) else pg.evaluate(body)
            good = bool(ok(out))
        except Exception as e:
            out, good = "stopped: " + str(e).split("\n")[0], False
        check(variant[0].upper() + " " + name, good and not pg.errs, [out, pg.errs])
        pg.close()

    urls = {}
    for v, host in [("personal", "rickspeptidetracker.localhost"), ("community", "localhost")]:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=os.path.join(DIST, v)))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        urls[v] = f"http://{host}:{srv.server_port}/"

    for v in ["personal", "community"]:
        # ---- a new day
        def newday(pg):
            pg.evaluate("()=>{appData.protocols=[P('p','h',{unit:'iu'})];quickLog('p','taken');show('today')}")
            a = pg.evaluate("()=>[txt(qs('.head p')),txt(qs('.nx-name'))]")
            pg.clock.fast_forward(10 * 3600 * 1000)
            pg.clock.run_for(31000)
            return a + pg.evaluate("()=>[txt(qs('.head p')),txt(qs('.nx-name'))]")
        t("Today moves on to the new day when left open", newday,
          lambda o: o == ["Thursday, December 31", "Today’s shot is done", "Friday, January 1", "HGH / Somatropin"], v, "2026-12-31T20:00:00-05:00")

        def typing(pg):
            pg.evaluate("()=>{appData.protocols=[P('p','r')];show('log')}")
            pg.fill("#lg-n", "left arm")
            pg.clock.fast_forward(10 * 3600 * 1000)
            pg.clock.run_for(31000)
            kept = pg.input_value("#lg-n")
            pg.evaluate("()=>document.activeElement.blur()")
            pg.clock.run_for(31000)
            return [kept, pg.input_value("#lg-n"), pg.input_value("#lg-when")[:10]]
        t("a note being typed at midnight is kept, and an untouched time moves on", typing,
          lambda o: o == ["left arm", "left arm", "2027-01-01"], v, "2026-12-31T20:00:00-05:00")

        # ---- schedule
        t("Coming up lists the next days with five shots due today",
          "()=>{for(const c of ['h','r','m','x','t'])appData.protocols.push(P('p'+c,c));show('today');return [...document.querySelectorAll('#nu .lmeta')].map(txt).filter(x=>/Tomorrow/.test(x)).length}", lambda o: o == 5, v)
        t("pausing keeps the days before, and resuming leaves the paused days out",
          """()=>{const T=todayIso(),p=P('p','r');appData.protocols=[p];took('p','r',29);const before=adherence(30);
            appData.logs=appData.logs.filter(l=>l.date<addDays(T,-10));p.active=false;markPause(p,true);p.pausedFrom=addDays(T,-10);const during=adherence(30);
            p.active=true;markPause(p,false);const after=adherence(30);
            return {before,during,after,mid:slotStatus('p',addDays(T,-5),''),today:isDue(p,T),pauses:p.pauses.length,left:'pausedFrom' in p}}""",
          lambda o: o["before"]["pct"] == 100 and o["during"] == {"sched": 19, "taken": 19, "pct": 100} and o["after"] == o["during"] and o["mid"] is None and o["today"] and o["pauses"] == 1 and not o["left"], v)
        t("the Pause and Resume buttons use it; a pause from before b113 starts after the last shot",
          """()=>{const T=todayIso();const p=P('p','r',{active:false});appData.protocols=[p];took('p','r',29);appData.logs=appData.logs.filter(l=>l.date<addDays(T,-10));show('protocols');
            document.querySelector('[data-pauseproto]').click();const a=JSON.stringify(p.pauses),b=adherence(30);document.querySelector('[data-pauseproto]').click();const c=p.pausedFrom;document.querySelector('[data-pauseproto]').click();
            return {a:a===JSON.stringify([{from:addDays(T,-10),to:addDays(T,-1)}]),b,c:c===T,n:p.pauses.length}}""",
          lambda o: o["a"] and o["b"]["pct"] == 100 and o["c"] and o["n"] == 1, v)
        t("going from AM + PM to once a day keeps the old days as they were",
          """()=>{const T=todayIso(),old=P('p','h',{split:true,unit:'iu'}),out={};took('p','h',19,{slot:'am'});took('p','h',19,{slot:'pm'});
            for(const d of ['',addDays(T,-5)]){const n=Object.assign({},old,{split:false,splitFrom:'',schedFrom:d});keepPatternHistory(old,n);appData.protocols=[n];out[d?'dated':'plain']=[adherence(20).sched,doseSlots(n,addDays(T,-10)).length,doseSlots(n,T).length,scheduleKnown(n,addDays(T,-10))]}
            return out}""",
          lambda o: o["plain"] == [38, 2, 1, True] and o["dated"][1:] == [2, 1, True] and o["dated"][0] == 33, v)

        def gap(pg):
            pg.evaluate("""()=>{const T=todayIso();appData.protocols=[P('p','h',{unit:'iu',schedFrom:addDays(T,-5),schedHist:[]})];took('p','h',19,{slot:'am'});took('p','h',12,{slot:'pm'});protocolForm('p')}""")
            a = pg.evaluate("()=>adherence(20).sched")
            pg.click('#p-gap [data-gap="split"]')
            pg.click("#p-save")
            return [a] + pg.evaluate("()=>{const T=todayIso(),p=appData.protocols[0];return [adherence(20).sched,doseSlots(p,addDays(T,-10)).length,doseSlots(p,addDays(T,-15)).length,patternGap(p)]}")
        t("days with no saved schedule can be filled in on the protocol", gap, lambda o: o == [5, 26, 2, 1, ""], v)
        t("shots from before the saved schedule are not called unscheduled",
          "()=>{const T=todayIso();appData.protocols=[P('p','h',{schedFrom:addDays(T,-5),schedHist:[]})];took('p','h',10);show('history',{histView:'calendar',calDay:addDays(T,-8)});return txt(qs('#dd'))}",
          lambda o: "from before the saved schedule" in o and "paused" not in o, v)
        t("today's shots don't count as missed until tomorrow",
          "()=>{appData.protocols=[P('p','r',{startDate:addDays(todayIso(),-4)})];took('p','r',4);return adherence(30)}", lambda o: o == {"sched": 4, "taken": 4, "pct": 100}, v)
        t("Next shot moves on once today's is logged",
          "()=>{appData.protocols=[P('p','r')];quickLog('p','taken');return txt(protocolsView().querySelector('.panel'))}", lambda o: "Next shotTomorrow" in o, v)

        # ---- stock
        t("how long stock lasts: daily, resting weeks, near its end, ended",
          """()=>{const T=todayIso(),f=(o,mg)=>{appData.protocols=[P('p','r',o)];appData.batches=[{id:'b',compoundId:'r',vialMg:10,sealed:(mg||200)/10,openMg:0,status:'sealed'}];saveCount++;return daysLeft('r')};
            const mwf={sched:'weekdays',days:[1,3,5]};
            return {daily:f({}),rest:f({startDate:T,cycling:true,cycleOnN:8,cycleOnUnit:'weeks',cycleOffN:4,cycleOffUnit:'weeks'}),ends:f({startDate:addDays(T,-39),weeks:6}),
              mots:f(Object.assign({startDate:addDays(T,-29),weeks:6,cycling:true,cycleOnN:6,cycleOnUnit:'weeks',cycleOffN:4,cycleOffUnit:'weeks',dose:10},mwf),470),ended:f({startDate:addDays(T,-100),weeks:6}),years:f({},5000)}}""",
          lambda o: o["daily"] == 200 and o["rest"] == 200 + 3 * 28 and o["ends"] == 200 and 105 <= o["mots"] <= 113 and o["ended"] is None and 4990 <= o["years"] <= 5010, v)
        t("a dose the last vial can't cover: a warning, the right stock, and undo puts back what was taken",
          """()=>{appData.protocols=[P('p','r',{dose:3})];appData.batches=[{id:'a',compoundId:'r',vialMg:10,sealed:0,openMg:0.5,bacMl:'2',status:'open'},{id:'b',compoundId:'r',vialMg:10,sealed:5,openMg:0,status:'sealed'}];
            show('today');const w=document.querySelectorAll('.shortwarn').length,say=txt(qs('.shortwarn')),msg=quickLog('p','taken'),after=stockMg('r');deleteLog(logFor('p',todayIso()).id);return {w,say,msg,after,back:stockMg('r')}}""",
          lambda o: o["w"] == 2 and "0.5 mg (10 units)" in o["say"].replace("500 mcg", "0.5 mg") and "did not come off stock" in o["msg"] and o["after"] == 50 and o["back"] == 50.5, v)
        t("supplies go down with every shot and come back on undo",
          "()=>{appData.protocols=[P('p','r')];appData.supplies=[{id:'s',name:'S',count:100,each:1,per:'shot'}];const c=()=>appData.supplies[0].count,o=[];quickLog('p','taken');o.push(c());deleteLog(logFor('p',todayIso()).id);o.push(c());logOnDate('p',todayIso(),'taken');o.push(c());return o}",
          lambda o: o == [99, 100, 99], v)

        # ---- logging
        def compound(pg):
            pg.evaluate("()=>{appData.protocols=[P('p1','h',{unit:'iu'}),P('p2','r',{dose:2})];show('log',{logDraft:newLogDraft('p1')})}")
            pg.select_option("#lg-c", "r")
            pg.click("#lg-save")
            pg.evaluate("()=>{show('log',{logDraft:newLogDraft('p1')})}")
            pg.select_option("#lg-c", "x")
            pg.fill("#lg-d", "4")
            pg.click("#lg-save")
            return pg.evaluate("()=>[appData.logs.map(l=>[l.protocolId,l.compoundId,l.doseMg]),!!logFor('p1',todayIso())]")
        t("picking another compound moves off the first protocol", compound, lambda o: o == [[["p2", "r", 2], ["", "x", 4]], False], v)
        t("Log a shot starts on one that is still due",
          "()=>{appData.protocols=[P('p1','h'),P('p2','r')];quickLog('p1','taken');return newLogDraft().protocolId}", lambda o: o == "p2", v)

        def blanks(pg):
            pg.evaluate("()=>{appData.protocols=[P('p1','r')];show('log',{logDraft:newLogDraft('p1')})}")
            pg.click("#lg-mode [data-mode=volume]")
            pg.fill("#lg-d", "20")
            pg.click("#lg-save")
            a = pg.evaluate("()=>[appData.logs.length,txt(qs('#toast'))]")
            pg.evaluate("()=>{show('log',{logDraft:newLogDraft('p1')})}")
            pg.fill("#lg-when", "")
            pg.dispatch_event("#lg-when", "change")
            pg.click("#lg-save")
            return a + pg.evaluate("()=>[appData.logs.length,txt(qs('#toast'))]")
        t("no 0 mg shot without a vial, and an empty date says so", blanks, lambda o: o[0] == 0 and "vial" in o[1] and o[2] == 0 and "when" in o[3], v)
        t("logging further down Today stays there",
          "()=>{for(let i=0;i<14;i++)appData.protocols.push(P('p'+i,'r'));show('today');window.scrollTo(0,900);document.querySelectorAll('.logbtn')[10].click();return [appData.logs.length,scrollY]}",
          lambda o: o[0] == 1 and o[1] > 700, v)
        t("the suggested site is never the shoulder blades",
          "()=>{const f=SITES.filter(s=>s[5].includes('SubQ')&&s[2]==='front');appData.logs=f.map((s,i)=>({id:'l'+i,compoundId:'r',date:addDays(todayIso(),-i-1),status:'taken',site:s[0]}));return longestRested('SubQ')}",
          lambda o: o and o not in ("bul", "bur"), v)

        # ---- history
        t("a second shot on one day shows in the calendar and can be cleared",
          "()=>{const T=todayIso();appData.protocols=[P('p','r')];for(const i of[1,2])appData.logs.push({id:'l'+i,protocolId:'p',compoundId:'r',date:T,at:new Date().toISOString(),status:'taken',doseMg:i,units:i});show('history',{histView:'calendar',calDay:T});const a=txt(qs('#dd')),n=document.querySelectorAll('#dd [data-clear]').length;[...document.querySelectorAll('#dd [data-clear]')].pop().click();return [a,n,appData.logs.length,calls]}",
          lambda o: "second log that day" in o[0] and o[1] == 2 and o[2] == 1 and o[3] == 1, v)
        t("an off-schedule shot says so and has Clear",
          "()=>{const T=todayIso();appData.protocols=[P('p','r',{sched:'weekdays',days:[(parseDate(T).getDay()+1)%7]})];appData.logs=[{id:'a',protocolId:'p',compoundId:'r',date:T,status:'taken',doseMg:1}];show('history',{histView:'calendar',calDay:T});return [txt(qs('#dd')),document.querySelectorAll('#dd [data-clear]').length]}",
          lambda o: "not scheduled that day" in o[0] and o[1] == 1, v)
        t("the list asks before deleting a shot, shows 50 at a time, and skipped isn't red",
          """()=>{took('p','r',130);appData.logs.push({id:'s',compoundId:'r',date:todayIso(),at:new Date().toISOString(),status:'skipped'});show('history',{histView:'list'});
            const rows=()=>document.querySelectorAll('#tb tr').length,o=[rows(),document.querySelector('#tb .pill').className.trim()];qs('#hist-more').click();o.push(rows());window.confirm=()=>{calls++;return false};document.querySelectorAll('#tb [data-clear]')[3].click();return o.concat(calls,appData.logs.length)}""",
          lambda o: o == [50, "pill", 100, 1, 131], v)

        # ---- labels, tools, exports
        t("labels: route wording, and strengths are not rounded",
          """()=>{const f=(c,x)=>{const b=Object.assign({id:'a',compoundId:c,vialMg:'2.5',bacMl:'2',sealed:1},x||{});appData.batches=[b];const l=labelFields(b);return [l.strength,l.between]};appData.protocols=[P('p','t',{route:'IM'})];
            const o=[f('t'),f('r'),f('t',{label:{between:'For subcutaneous use'}}),f('t',{label:{between:''}})];appData.settings.labelDefaults.between='Mine';return o.concat([f('t')])}""",
          lambda o: o == [["2.5MG/2ML", "For intramuscular use"], ["2.5MG/2ML", "For subcutaneous use"], ["2.5MG/2ML", "For intramuscular use"], ["2.5MG/2ML", ""], ["2.5MG/2ML", "Mine"]], v)
        t("IU vials say IU on Labels, in Tools and in the stock form",
          "()=>{appData.batches=[{id:'a',compoundId:'h',vialMg:42,vialUnit:'iu',bacMl:'2.1',openMg:20,sealed:1,status:'open'}];const o=[txt(labelsView().querySelector('#lb-pick')),txt(toolsView().querySelector('#a-from'))];batchForm('a');return o.concat(txt(qs('label[for=b-openmg]')))}",
          lambda o: "42 IU" in o[0] and "42 IU" in o[1] and "(IU)" in o[2], v)
        t("the calculators use today's phase and the protocol's own schedule",
          """()=>{const T=todayIso();appData.protocols=[P('p','r',{sched:'weekdays',days:[3],dose:2,escalate:true,phases:[{dose:2,unit:'mg',dur:1,durUnit:'weeks'},{dose:5,unit:'mg',dur:0}]}),P('q','m',{dose:10})];appData.batches=[{id:'a',compoundId:'r',vialMg:20,bacMl:'2',sealed:9,openMg:20,status:'open'},{id:'b',compoundId:'m',vialMg:10,bacMl:'1',sealed:9,openMg:10,status:'open'}];show('tools');
            return new Promise(ok=>setTimeout(()=>{const go=(s,x)=>{s.value=x;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))},o={f:qs('#c-f').selectedOptions[0].text,same:txt(qs('#c-out')).includes(fmtDuration(daysLeft('r'))+' left')};go(qs('#a-from'),'a');o.d=qs('#a-dose').value;go(qs('#c-c'),'m');o.m=[qs('#c-d').value,qs('#c-f').selectedOptions[0].text,txt(qs('#c-out .big-read'))];ok(o)},50))}""",
          lambda o: "Wed" in o["f"] and o["same"] and o["d"] == "5" and o["m"][0] == "10" and "Every day" in o["m"][1] and o["m"][2].startswith("10 days"), v)
        t("the shot export has local dates and the right unit",
          "()=>{let s='';const B=Blob;window.Blob=function(a,o){s=a[0];return new B(a,o)};appData.logs=[{id:'a',compoundId:'h',date:'2026-12-30',at:new Date('2026-12-30T21:00:00').toISOString(),status:'taken',doseMg:1,units:5,notes:'say \"hi\"'}];exportCsv();return s.split('\\n')}",
          lambda o: o[0].startswith('"date","time","dose_slot","compound","dose","dose_unit"') and o[1].startswith('"2026-12-30","21:00","","HGH / Somatropin","1","IU"') and '"say ""hi"""' in o[1], v)

        # ---- labs
        t("a result in another unit gets its own test, and old results keep theirs",
          """()=>{appData.labTests=[{id:'lab-g',name:'Glucose, Fasting',group:'S',unit:'mmol/L',range:'3.6-6.0',lo:3.6,hi:6,order:1},{id:'lab-f',name:'Ferritin',group:'S',unit:'ug/L',range:'30-400',lo:30,hi:400,order:2},{id:'lab-w',name:'WBC',group:'S',unit:'x10 9/L',range:'4-11',lo:4,hi:11,order:3}];appData.labDraws=[{id:'d1',date:'2026-06-29',results:{'lab-g':'5.1','lab-f':'90','lab-w':'5'}}];
            const j={tests:[{id:'lab-g',name:'Glucose, Fasting',unit:'mg/dL',range:'70-99',lo:70,hi:99},{id:'lab-f',name:'Ferritin',unit:'ng/mL',range:'38-380',lo:38,hi:380},{id:'lab-w',name:'WBC',unit:'K/uL',range:'3.8-10.8',lo:3.8,hi:10.8}],draws:[{date:'2027-01-10',results:{'lab-g':'92','lab-f':'95','lab-w':'5.5'}}]};
            labApply(j);const say=txt(qs('#modal'));closeForm();labApply(j);
            return {say,tests:appData.labTests.map(x=>[x.name,x.unit,x.lo]),old:labStatus(appData.labTests[0],'5.1'),nw:appData.labDraws[1].results,alt:labAltVal(appData.labTests[3],'92')}}""",
          lambda o: "Glucose, Fasting (mg/dL)" in o["say"] and len(o["tests"]) == 4 and o["tests"][0] == ["Glucose, Fasting", "mmol/L", 3.6] and o["tests"][1][1] == "ng/mL" and o["tests"][2][1] == "K/uL" and o["old"] == "ok" and o["nw"] == {"lab-g-mg-dl": "92", "lab-f": "95", "lab-w": "5.5"} and o["alt"] == "5.11 mmol/L", v)
        t("a thousands comma is read", "()=>[labNum('1,024').n,labStatus({lo:264,hi:916},'1,024'),labNumOrNull('1,500'),labNum('4.9/88').n,labNum('<0.1').n]", lambda o: o == [1024, "hi", 1500, 4.9, 0.1], v)

        # ---- sync
        def settings(pg):
            pg.evaluate("()=>show('settings')")
            pg.click('#s-clock [data-c="24"]')
            pg.evaluate("()=>syncNow(true)")
            pg.click('#s-clock [data-c="12"]')
            a = pg.evaluate("()=>appData.settings.clock")
            pg.evaluate("()=>syncNow(true)")
            pg.fill("#s-name", "Sam")
            pg.select_option("#s-barrel", "50")
            return [a] + pg.evaluate("()=>[appData.settings.name,appData.settings.barrel,syncState.status]")
        t("settings changed after a sync are saved", settings, lambda o: o == ["12", "Sam", 50, "ok"], v, cloud=True)
        t("a backup loaded with sync on stays after the next sync",
          """async()=>{const ago=Date.now()-9e8,txt=JSON.stringify({compounds:[{id:'r',name:'Retatrutide',_m:ago}],protocols:[P('p','r',{dose:2,_m:ago})],logs:[{id:'k',compoundId:'r',date:todayIso(),status:'taken',doseMg:2,_m:ago}],batches:[],settings:{clock:'24',sync:{enabled:false}}});
            appData.protocols=[P('p','r',{dose:9})];appData.logs=[{id:'bad',compoundId:'r',date:todayIso(),status:'taken',doseMg:9}];stampChanges();await syncNow(true);
            importBackup({target:{files:[new File([txt],'b.json',{type:'application/json'})],value:''}});await new Promise(r=>setTimeout(r,900));await syncNow(true);await syncNow(true);
            return [appData.protocols[0].dose,appData.logs.map(l=>l.id),appData.settings.clock,appData.settings.sync.enabled,syncState.status]}""",
          lambda o: o == [2, ["k"], "24", True, "ok"], v, cloud=True)
        t("with sync off a backup loads as it is, so newer cloud data still wins later",
          """async()=>{appData.settings.sync.enabled=false;const txt=JSON.stringify({compounds:[{id:'r',name:'R',_m:1000}],logs:[],settings:{}});importBackup({target:{files:[new File([txt],'b.json')],value:''}});await new Promise(r=>setTimeout(r,900));return appData.compounds[0]._m}""",
          lambda o: o == 1000, v, cloud=True)
        t("a wrong passphrase doesn't replace the saved one, a right one does",
          """async()=>{await syncNow(true);show('settings');const go=async p=>{qs('#sy-ph').value=p;qs('#sy-go').click();await new Promise(r=>setTimeout(r,900));return [localStorage.getItem('protocol:pass'),syncState.status]};const a=await go('wrongone1');window.cloud=null;const b=await go('newsecret1');return [a,b,syncState.msg]}""",
          lambda o: o[0] == ["longpassphrase", "error"] and o[1] == ["newsecret1", "ok"], v, cloud=True)
        t("coming back online sends what was logged offline",
          "async()=>{let n=0;const rt=fb.fs.runTransaction;fb.fs.runTransaction=async()=>{throw new Error('offline')};await syncNow(true);fb.fs.runTransaction=async(...x)=>{n++;return rt(...x)};window.dispatchEvent(new Event('online'));await new Promise(r=>setTimeout(r,900));return [n,syncState.status]}",
          lambda o: o == [1, "ok"], v, cloud=True)

    # ---- personal only: workouts and Insights
    W = "()=>{window.wk=(ex)=>{appData.workouts=[{id:'w1',title:'Push',start:'2026-12-20T06:00',end:'2026-12-20T07:00',ex:ex.map(x=>({n:x[0],rest:60,sets:x[1].map(w=>({w,r:10}))}))}]};window.go=()=>{woStart('Push',woAsHints(appData.workouts[0].ex));return [...document.querySelectorAll('.wo-setrow b')].map(txt)};ui.tab='workouts'}"

    def w(js):
        return lambda pg: (pg.evaluate(W), pg.evaluate(js))[1]

    for name, sets, want in [
        ("110, 110, 120 starts at 120", [110, 110, 120], ["120 × 10", "120 × 10", "120 × 10"]),
        ("a climb stays a climb", [280, 300, 340, 380], ["280 × 10", "300 × 10", "340 × 10", "380 × 10"]),
        ("a lighter last set stays", [90, 90, 50], ["90 × 10", "90 × 10", "50 × 10"]),
        ("one rise from the first set stays", [100, 105, 105], ["100 × 10", "105 × 10", "105 × 10"]),
    ]:
        t("next workout: " + name, w("()=>{wk([['Chest Press (Machine)',%s]]);return go()}" % sets), lambda o, want=want: o == want)
    t("the heavier start is saved when the set is finished without typing, and explained",
      w("()=>{wk([['Chest Press (Machine)',[110,110,120]]]);go();const a=txt(qs('.wo-last'));qs('.wo-card [data-a=tick]').click();return [a,woLive().ex[0].sets[0].w]}"),
      lambda o: "110 × 10" in o[0] and "went up to 120" in o[0] and o[1] == 120)

    def deleted(pg):
        pg.evaluate(W)
        pg.evaluate("()=>{appData.workouts=[{id:'w1',title:'A',start:'2026-12-20T06:00',end:'2026-12-20T07:00',ex:[{n:'Chest Press (Machine)',rest:60,sets:[{w:100,r:10},{w:100,r:9},{w:100,r:8}]}]}];woEditWorkout(appData.workouts[0])}")
        pg.fill('[data-x="0"] [data-s="0"] [data-k="w"]', "105")
        pg.click('[data-x="0"] [data-s="0"] [data-a="delset"]')
        return pg.evaluate("()=>ui.woEdit.ex[0].sets")
    t("removing a set doesn't move its typed weight to the next", deleted, lambda o: o == [{"w": 100, "r": 9}, {"w": 100, "r": 8}])

    def removed(pg):
        pg.evaluate(W)
        pg.evaluate("()=>{wk([['Chest Press (Machine)',[110]],['Lat Pulldown (Cable)',[100]]]);go()}")
        pg.fill("#wf-0-0-w", "150")
        pg.click(".wo-more")
        pg.click("#modal [data-m=del]")
        return pg.evaluate("()=>woLive().ex.map(x=>[x.n,x.sets[0].w==null])")
    t("removing an exercise doesn't move its typed weight to the next", removed, lambda o: o == [["Lat Pulldown (Cable)", True]])

    def heart(pg):
        pg.evaluate(W)
        pg.evaluate("()=>{wk([['Chest Press (Machine)',[110,110]]]);go()}")
        up, dn = '[data-f="h"][data-by="1"]', '[data-f="h"][data-by="-1"]'
        pg.click(up)
        a = pg.input_value("#wf-0-0-h")
        pg.click(up)
        pg.click(dn)
        pg.click(dn)
        b = pg.evaluate("()=>woLive().ex[0].sets[0].h")
        pg.click(".wo-card [data-a=tick]")
        pg.click(up)
        c = pg.evaluate("()=>woLive().ex[0].sets[1].h")
        pg.fill("#wf-0-1-h", "0")
        return [a, b, c, pg.evaluate("()=>'h' in woLive().ex[0].sets[1]")]
    t("heart rate buttons start from a real number and never save 0", heart, lambda o: o == ["120", 119, 120, False])

    def heartedit(pg):
        pg.evaluate(W)
        pg.evaluate("()=>{wk([['Chest Press (Machine)',[110,110]]]);woEditWorkout(appData.workouts[0])}")
        pg.click('[data-a="hr"]')
        pg.fill('[data-s="1"] [data-k="h"]', "133")
        wide = pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth")
        pg.click('[data-a="finish"]')
        return pg.evaluate("()=>{let s='';const B=Blob;window.Blob=function(a,o){s=a[0];return new B(a,o)};woCsv();return [appData.workouts[0].ex[0].sets.map(x=>x.h||0),s.trim().split('\\n').map(x=>x.split(',').pop())]}") + [wide]
    t("heart rate can be added to a past workout and is in the export", heartedit, lambda o: o == [[0, 133], ['"heart_rate_bpm"', '""', '"133"'], True])
    t("Insights doesn't flag shots from before the saved schedule",
      "()=>{const T=todayIso();appData.protocols=[P('p','h',{schedFrom:addDays(T,-5),schedHist:[]}),P('q','r',{active:false}),P('z','m',{sched:'weekdays',days:[(parseDate(T).getDay()+1)%7]})];took('p','h',12);took('q','r',12);appData.logs.push({id:'o',protocolId:'z',compoundId:'m',date:T,status:'taken',doseMg:1});return insStats(addDays(T,-13),T).rows.map(r=>[r.pid,r.extra])}",
      lambda o: sorted(o) == [["p", 0], ["q", 0], ["z", 1]])
    br.close()

print("\n" + ("FAILED: " + ", ".join(fails) if fails else "ALL PASSED"))
sys.exit(1 if fails else 0)
