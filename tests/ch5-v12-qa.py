"""Chapter 5 v12 comprehensive Orca browser QA across 1305x863, 1500x863, and 390x844."""
import hashlib, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-five/v12-polish-2026-12-15"
EVID = OUT / "evidence"
EVID.mkdir(parents=True, exist_ok=True)
FIXTURE = ROOT / "docs/design/chapter-five/real-data-v10-2026-12-15/evidence/excel-upload-fixture.png"


class Runner:
    def __init__(self, page):
        self.page = page
        self.lines = []
        self.results = {"geometry": {}, "checks": {}}

    def orca(self, *args):
        p = subprocess.run(
            [os.environ.get("ORCA_CLI_COMMAND", "/Applications/Orca.app/Contents/Resources/bin/orca"), *args, "--page", self.page, "--json"],
            capture_output=True, text=True, timeout=30
        )
        v = json.loads(p.stdout)
        if not v.get("ok"):
            raise RuntimeError(f"orca {args} failed: {v}")
        r = v["result"]
        eff_page = r.get("effects", {}).get("page", {})
        if isinstance(eff_page, dict) and eff_page.get("lines"):
            self.lines = eff_page["lines"] if eff_page.get("full") else self.lines + eff_page["lines"]
        if r.get("snapshot"):
            self.lines = r["snapshot"].splitlines()
        return r

    def goto(self, url, w=1305, h=863):
        self.orca("goto", "--url", url)
        self.orca("wait", "--load", "load")
        time.sleep(0.55)
        self.viewport(w, h)

    def viewport(self, w=1305, h=863):
        args = ["viewport", "--width", str(w), "--height", str(h), "--scale", "1"]
        if w < 500:
            args.append("--mobile")
        self.orca(*args)
        time.sleep(0.35)
        self.snap()

    def snap(self):
        return self.orca("snapshot", "--interactive")

    def read(self, expr):
        return json.loads(self.orca("eval", "--expression", f"JSON.stringify({expr})")["result"])

    def dom(self, expr):
        return self.read(f"(()=>{{let d=document.querySelector('#jianwangStage').contentDocument;return {expr}}})()")

    def state(self):
        return self.read("DaoanCh5.getState()")

    def ref(self, label, kind="button", prefix=False, contains=False):
        q = '' if prefix else '"'
        def find():
            if contains:
                return [x for x in self.lines if f'{kind} "' in x and label in x and "[disabled" not in x]
            return [x for x in self.lines if f'{kind} "{label}{q}' in x and "[disabled" not in x]
        rows = find()
        if not rows:
            self.snap()
            rows = find()
        assert rows, f"Missing {kind} {label!r}"
        return "@" + re.search(r"ref=(e\d+)", rows[-1]).group(1)

    def key(self, label, prefix=False, contains=False):
        el = self.ref(label, prefix=prefix, contains=contains)
        try:
            self.orca("focus", "--element", el)
        except RuntimeError as e:
            if "browser_stale_ref" not in str(e):
                raise
            self.snap()
            self.orca("focus", "--element", self.ref(label, prefix=prefix, contains=contains))
        self.orca("keypress", "--key", "Enter")

    def fill(self, label, val):
        el = self.ref(label, kind="textbox")
        try:
            self.orca("fill", "--element", el, "--value", val)
        except RuntimeError as e:
            if "browser_stale_ref" not in str(e):
                raise
            self.snap()
            self.orca("fill", "--element", self.ref(label, kind="textbox"), "--value", val)

    def audit(self, name):
        g = self.read("""(()=>{
          const f=document.querySelector('#jianwangStage'),d=f.contentDocument,w=f.contentWindow;
          const main=d.querySelector('main'),hud=d.querySelector('.atlas-progress');
          const r=n=>{const b=n.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),right:Math.round(b.right),bottom:Math.round(b.bottom)}};
          const hudR=hud?r(hud):null, mainR=main?r(main):null;
          const rt=d.querySelector('#chartDialog[open] .real-table');
          const cards=[...d.querySelectorAll('.canvas-card')].map(n=>({key:n.dataset.card,body:r(n.querySelector('.card-data')),footer:r(n.querySelector('footer'))}));
          const broken=[...d.images].filter(i=>i.offsetParent!==null&&(!i.complete||!i.naturalWidth)).map(i=>i.src);
          return {
            viewport:{w:innerWidth,h:innerHeight},
            hostOverflow:document.documentElement.scrollWidth>innerWidth+1,
            stageOverflow:d.documentElement.scrollWidth>w.innerWidth+1,
            hudBottom:hudR?.bottom,
            mainTop:mainR?.y,
            hudClear:hudR&&mainR?mainR.y>=hudR.bottom-1:true,
            tableHorizOverflow:rt?rt.scrollWidth>rt.clientWidth+2:null,
            tableScrollW:rt?.scrollWidth||null,
            tableClientW:rt?.clientWidth||null,
            cardOverlap:cards.some(c=>c.body.bottom>c.footer.y+1),
            broken
          };
        })()""")
        assert not g["hostOverflow"], f"{name} hostOverflow: {g}"
        assert not g["stageOverflow"], f"{name} stageOverflow: {g}"
        assert g["hudClear"], f"{name} hud overlaps main: {g}"
        assert not g["cardOverlap"], f"{name} card body overlaps footer: {g}"
        assert not g["broken"], f"{name} broken images: {g}"
        self.results["geometry"][name] = g
        p = self.orca("screenshot")["path"]
        shutil.copyfile(p, EVID / f"{name}.png")
        print(f"SHOT {name} | vw={g['viewport']['w']}x{g['viewport']['h']} | tableOverflow={g['tableHorizOverflow']}", flush=True)
        return g

    def old_storage_hashes(self):
        raw = self.read("Object.fromEntries(Object.keys(localStorage).filter(k=>/^daoan\\.jianwang\\./.test(k)&&!/^daoan\\.jianwang\\.(platform\\.v5|teacher-demo\\.v3):/.test(k)).sort().map(k=>[k,localStorage.getItem(k)]))")
        return {k: hashlib.sha256(v.encode("utf-8")).hexdigest() for k, v in raw.items()}

    def wait_step(self, n):
        for _ in range(25):
            if self.state().get("step") == n:
                time.sleep(0.45)
                self.snap()
                return
            time.sleep(0.15)
        raise AssertionError(f"Did not reach step {n}; got {self.state().get('step')}")

    def stamp_open(self, t, advance_next=True):
        self.key(t["coverage"])
        self.key(t["scope"])
        self.key("确认验卷 · 盖朱砂印")
        time.sleep(0.35)
        self.snap()
        if advance_next and t["id"] != "21":
            self.key("下一未验卷 →", contains=True)
            time.sleep(0.28)
            self.snap()


def main():
    page = sys.argv[1]
    r = Runner(page)
    trial = f"v12-qa-{int(time.time())}"
    base_url = f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={trial}&v=12"
    r.goto(base_url)

    old_before = r.old_storage_hashes()
    r.results["checks"]["oldKeyCount"] = len(old_before)

    # ---------- STEP 1 ----------
    r.audit("01-step1-1305")
    r.viewport(1500, 863)
    r.audit("01-step1-1500")
    r.viewport(390, 844)
    r.audit("01-step1-390")
    r.viewport(1305, 863)

    r.orca("check", "--element", r.ref("汽车事故最多", kind="checkbox"))
    r.orca("check", "--element", r.ref("坠车单起最致命", kind="checkbox"))
    r.fill("简述判断依据", "先凭经验直觉判断汽车事故多、坠车后果重，再逐一核查交警21表口径与单位。")
    r.key("朱砂封存 · 开卷验图 →")
    r.wait_step(2)

    # ---------- STEP 2 GALLERY & V12 INSPECTION FLOW ----------
    hud_text = r.dom("d.querySelector('.hud-stat').innerText")
    assert "已验 0/21" in hud_text and "已传 Excel 图 0 张" in hud_text and "存疑" not in hud_text, hud_text
    r.results["checks"]["hudCleaned"] = hud_text

    r.audit("02-gallery-1305")
    r.viewport(1500, 863)
    r.audit("02-gallery-1500")
    r.viewport(390, 844)
    r.audit("02-gallery-390")
    r.viewport(1305, 863)

    tables = r.read("document.querySelector('#jianwangStage').contentWindow.JW5Data.tables.map(t=>({id:t.id,coverage:t.coverage,scope:t.scope}))")
    assert len(tables) == 21
    r.key("01 ", prefix=True)
    time.sleep(0.35)
    r.snap()

    # Verify NO doubt button exists, only single confirm button
    assert not r.dom("d.querySelector('.data-scroll').innerText.includes('玄墨 · 存疑')")
    assert r.dom("d.querySelector('.data-scroll').innerText.includes('确认验卷 · 盖朱砂印')")
    r.results["checks"]["singleConfirmButton"] = True

    # Test wrong coverage on Table 01 -> gentle Old Monkey guidance + left table highlight + NO stamp!
    r.key("全项")
    r.key("总量")
    r.key("确认验卷 · 盖朱砂印")
    time.sleep(0.35)
    r.snap()
    wrong_state = r.dom("""({
      guideVisible: !d.querySelector('#stampGuidance').hidden,
      guideText: d.querySelector('#stampGuidance').innerText,
      headerGlow: d.querySelector('.real-table thead tr').classList.contains('hint-glow-header'),
      sumGlow: d.querySelector('.real-table tbody tr.sum').classList.contains('hint-glow-sum'),
      stampCount: d.querySelectorAll('.scroll-identity .ink-impression').length
    })""")
    assert wrong_state["guideVisible"] and "149" in wrong_state["guideText"], wrong_state
    assert wrong_state["headerGlow"] and wrong_state["sumGlow"] and wrong_state["stampCount"] == 0, wrong_state
    r.results["checks"]["wrongCoverageGentleGuide"] = True
    r.audit("03a-table01-wrong-hint-1305")

    # Fix to 快报 -> confirm -> MUST STAY on Table 01 (NO auto-jump!) and highlight Excel 3-step + next button
    r.key("快报")
    r.key("确认验卷 · 盖朱砂印")
    time.sleep(0.95)
    r.snap()
    stay_state = r.dom("""({
      currentId: d.querySelector('.data-scroll').dataset.id,
      stampText: d.querySelector('.scroll-identity .ink-impression')?.innerText || '',
      hasBanner: !!d.querySelector('.post-stamp-banner'),
      hasNextBtn: !!d.querySelector('.post-stamp-next'),
      hasDownload: !!d.querySelector('.xls-download')
    })""")
    assert stay_state["currentId"] == "01", f"Auto-jumped away from 01! {stay_state}"
    assert "已入链" in stay_state["stampText"] and stay_state["hasBanner"] and stay_state["hasNextBtn"] and stay_state["hasDownload"], stay_state
    r.results["checks"]["stayAfterStampNoAutoJump"] = True
    r.audit("03b-table01-stamped-stay-1305")

    # Advance manually to Table 02 and iterate through all remaining tables
    r.key("继续下一未验卷 →")
    time.sleep(0.35)
    r.snap()

    for t in tables[1:]:
        assert r.dom("d.querySelector('.data-scroll').dataset.id") == t["id"]
        if t["id"] == "13":
            sealed = r.dom("""({
              meta: d.querySelector('.scroll-top-meta').innerText,
              text: d.querySelector('.data-scroll').innerText,
              downloads: d.querySelectorAll('.data-scroll a[download]').length,
              full: !!d.defaultView.JW5Full13
            })""")
            assert sealed["downloads"] == 0 and not sealed["full"]
            assert "-313433" not in sealed["text"] and "854,523" not in sealed["text"]
            assert "总量" not in sealed["meta"] and "子集" not in sealed["meta"]
            r.results["checks"]["table13Sealed"] = True
            r.key(t["coverage"]); r.key(t["scope"]); r.key("确认验卷 · 盖朱砂印")
            time.sleep(0.45); r.snap()
            assert r.dom("d.querySelector('.data-scroll').dataset.id") == "13"
            assert "第四步" in r.dom("d.querySelector('#chartArea').innerText")
            r.audit("04-table13-sealed-1305")
            r.key("继续下一未验卷 →"); time.sleep(0.3); r.snap()
            continue
        if t["id"] == "14":
            rows_on = r.dom("({visible:d.querySelectorAll('.real-table tbody tr').length, checked:d.querySelector('[data-zero]').checked})")
            assert rows_on["checked"] and rows_on["visible"] == 23, rows_on
            g14 = r.audit("05-table14-workbench-1305")
            assert g14["tableHorizOverflow"] is False, g14
            r.viewport(1500, 863)
            g14_1500 = r.audit("05-table14-workbench-1500")
            assert g14_1500["tableHorizOverflow"] is False, g14_1500
            r.viewport(390, 844)
            r.audit("05-table14-workbench-390")
            r.viewport(1305, 863)
            r.orca("click", "--element", r.ref("仅看有数据项（隐藏0行）", kind="checkbox"))
            time.sleep(0.35)
            assert r.dom("d.querySelectorAll('.real-table tbody tr').length") == 65
            r.snap()
            r.orca("click", "--element", r.ref("仅看有数据项（隐藏0行）", kind="checkbox"))
            time.sleep(0.35)
            assert r.dom("d.querySelectorAll('.real-table tbody tr').length") == 23
            r.results["checks"]["table14ZeroToggle"] = {"nonzero": 23, "all": 65}
            r.snap()
        if t["id"] == "17":
            # Test wrong scope guidance on subset Table 17 (107 vs 144)
            r.key("全项"); r.key("总量"); r.key("确认验卷 · 盖朱砂印")
            time.sleep(0.35); r.snap()
            g17 = r.dom("({vis:!d.querySelector('#stampGuidance').hidden,txt:d.querySelector('#stampGuidance').innerText,sumGlow:d.querySelector('.real-table tbody tr.sum').classList.contains('hint-glow-sum')})")
            assert g17["vis"] and "107" in g17["txt"] and g17["sumGlow"], g17
            r.results["checks"]["wrongScopeGentleGuide17"] = True
            r.audit("03c-table17-scope-hint-1305")
        r.stamp_open(t, advance_next=True)

    r.key("合卷 · 图鉴")
    time.sleep(0.35); r.snap()
    assert len(r.state()["audits"]) == 21
    # Pure A upload gate still blocks advancing before uploading 1 Excel chart
    r.key("携证据 · 前往线索白板 →")
    time.sleep(0.3)
    assert r.state()["step"] == 2
    r.results["checks"]["uploadGateBlocked"] = True

    # Open Table 12, expand Excel coach, upload PNG fixture
    r.key("12 ", prefix=True); time.sleep(0.35); r.snap()
    r.dom("(d.querySelector('.excel-coach').open=true,true)")
    time.sleep(0.2)
    r.orca("upload", "--element", "@" + re.search(r"ref=(e\d+)", [x for x in r.lines if "上传我的 Excel 图" in x][-1]).group(1), "--files", str(FIXTURE))
    time.sleep(0.8); r.snap()
    assert r.state()["charts"]["12"]["kind"] == "excel"
    r.dom("(d.querySelector('#chartArea').scrollIntoView({block:'end'}),true)")
    time.sleep(0.2)
    r.audit("06-table12-uploaded-1305")
    r.key("合卷 · 图鉴"); time.sleep(0.35); r.snap()
    hud_after = r.dom("d.querySelector('.hud-stat').innerText")
    assert "已验 21/21" in hud_after and "已传 Excel 图 1 张" in hud_after, hud_after
    r.audit("02b-gallery-lit-1305")

    r.key("携证据 · 前往线索白板 →")
    r.wait_step(3)

    # ---------- STEP 3 SPLIT DESK + DIRECT DRAG-WIRE ----------
    split_check = r.dom("""(()=>{
      const sb=d.querySelector('.clue-sidebar').getBoundingClientRect();
      const bd=d.querySelector('#board').getBoundingClientRect();
      const firstCard=d.querySelector('.clue-list .chest-card');
      return {sbW:Math.round(sb.width),sbH:Math.round(sb.height),bdLeft:Math.round(bd.left),sideBySide:sb.right<=bd.left+20,excelFirst:firstCard?.classList.contains('excel-chest')};
    })()""")
    assert split_check["sideBySide"] and split_check["excelFirst"] and split_check["sbW"] >= 240, split_check
    r.results["checks"]["step3SplitSidebarAndExcelTop"] = split_check
    r.audit("07-step3-split-desk-1305")

    # Add chart:12 and table 05 onto desk
    r.key("本人Excel图", contains=True); time.sleep(0.35); r.snap()
    r.key("原卷 05", contains=True); time.sleep(0.35); r.snap()
    # Arrange cleanly so both cards are side-by-side with clear space between
    r.key("一键整理"); time.sleep(0.35); r.snap()

    # Test real pointer drag-to-wire from chart:12 right pin -> hover over 05 (capture live wire + gold target glow!) -> pointerup to snap!
    live_wire = r.dom("""(()=>{
      const pin=d.querySelector('[data-card="chart:12"] .pin-right');
      const target=d.querySelector('[data-card="05"]');
      const pr=pin.getBoundingClientRect(), tr=target.getBoundingClientRect();
      const sx=pr.left+pr.width/2, sy=pr.top+pr.height/2;
      const tx=tr.left+tr.width*0.45, ty=tr.top+tr.height*0.45;
      pin.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:sx,clientY:sy,pointerId:1}));
      d.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:(sx+tx)/2,clientY:(sy+ty)/2,pointerId:1}));
      d.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:tx,clientY:ty,pointerId:1}));
      return {
        hasLiveWire: !!d.querySelector('.canvas-wires .live-wire'),
        targetGlowing: target.classList.contains('wire-target-hover'),
        tx, ty
      };
    })()""")
    assert live_wire["hasLiveWire"] and live_wire["targetGlowing"], live_wire
    r.audit("08a-step3-live-wire-hover-1305")

    # Release pointer over card 05 -> snaps into connected wire with midpoint seal!
    r.dom(f"(() => {{ d.dispatchEvent(new PointerEvent('pointerup',{{bubbles:true,button:0,clientX:{live_wire['tx']},clientY:{live_wire['ty']},pointerId:1}})); return true; }})()")
    time.sleep(0.45); r.snap()
    assert len(r.state()["links"]) == 1
    r.results["checks"]["dragWireWholeCardSnap"] = True

    r.audit("08b-step3-linked-1305")
    r.viewport(1500, 863)
    r.audit("08b-step3-linked-1500")
    # Open comparison seal + abacus drawer on 1500
    r.key("对勘本人Excel图 12", contains=True); time.sleep(0.35); r.snap()
    r.key("勘数算盘"); time.sleep(0.3); r.snap()
    r.key("切换右侧抽屉"); time.sleep(0.3); r.snap()
    r.audit("09-step3-compare-abacus-1500")
    r.key("切回悬浮算盘"); time.sleep(0.25); r.snap()
    r.key("收起勘数算盘"); time.sleep(0.25); r.snap()
    r.key("收起"); time.sleep(0.25); r.snap()

    r.viewport(390, 844)
    r.audit("08b-step3-linked-390")
    r.viewport(1305, 863)

    r.fill("本案独立推论", "表12（快报149起）显示坠车仅10起却致14死，正面相撞44起致11死；与表05（全项144起）道路线形对比时需先核对不同口径，且边际分布无法直接证明个案重合。")
    r.key("前往残卷拨雾 →")
    r.wait_step(4)

    # ---------- STEP 4 MIST & TABLE 13 ----------
    r.audit("10-step4-mist-1305")
    r.viewport(390, 844)
    r.audit("10-step4-mist-390")
    r.viewport(1305, 863)

    for label, val in [("2024事故次数", "130"), ("2024死亡人数", "46"), ("2024受伤人数", "199"), ("2024直接财产损失", "854523")]:
        r.fill(label, val)
        r.orca("focus", "--element", r.ref(label, kind="textbox"))
        r.orca("keypress", "--key", "Tab")
        r.orca("keypress", "--key", "Enter")
        time.sleep(0.6)
        r.snap()

    assert r.dom("!!d.defaultView.JW5Full13")
    r.results["checks"]["table13Unlocked"] = True
    r.audit("11-step4-unlocked-trend-1305")
    r.viewport(1500, 863)
    r.audit("11-step4-unlocked-trend-1500")
    r.viewport(390, 844)
    r.audit("11-step4-unlocked-trend-390")
    r.viewport(1305, 863)

    r.fill("我对背离趋势与机理的解读", "2025年事故次数(+14.62%)、死亡人数(+8.7%)与受伤人数(+20.1%)同步上升，唯直接财产损失下降36.68%，不可用财损下降替代伤亡风险改善。")
    r.key("携残卷 · 前往定案复盘 →")
    r.wait_step(5)

    # ---------- STEP 5 UNIFIED XUAN-PAPER SCROLL ----------
    r.audit("12-step5-sealed-1305")
    r.key("撕开封条")
    time.sleep(0.75); r.snap()
    assert r.state()["torn"] is True
    assert r.dom("!!d.querySelector('.final-xuan-paper') && !!d.querySelector('.final-xuan-paper .x-chart.on-paper')")
    r.results["checks"]["unifiedXuanPaperTorn"] = True
    r.audit("13a-step5-xuan-top-1305")
    r.dom("(d.querySelector('.xuan-verdict-band').scrollIntoView({block:'center'}),true)")
    time.sleep(0.25)
    r.audit("13b-step5-xuan-writing-1305")

    r.fill("我的规律与预判复盘", "案前以为汽车最多且未区分口径，实查后发现摩托车69起多于汽车67起，坠车10起致14死，且快报149起与全项144起分属不同登记口径。")
    r.fill("我的具体改善建议", "面向无物理隔离路段和临崖高坠风险点完善防护设施，同时对两轮摩托车开展重点时段精准治理，并以同期暴露量与伤亡数跟踪成效。")
    r.key("正式呈卷定案")
    time.sleep(0.7); r.snap()
    assert r.state().get("submission") is not None
    assert r.dom("!!d.querySelector('.final-xuan-paper.is-submitted .final-vermilion-chop') && !!d.querySelector('.final-xuan-paper .xuan-reference-band')")
    r.results["checks"]["unifiedXuanPaperSubmitted"] = True
    r.audit("14a-step5-submitted-top-1305")
    r.dom("(d.querySelector('.xuan-reference-band').scrollIntoView({block:'end'}),true)")
    time.sleep(0.25)
    r.audit("14b-step5-submitted-bottom-1305")

    r.viewport(1500, 863)
    r.dom("(d.querySelector('main').scrollTop=0,true)")
    time.sleep(0.2)
    r.audit("14a-step5-submitted-1500")
    r.viewport(390, 844)
    r.dom("(d.querySelector('main').scrollTop=0,true)")
    time.sleep(0.2)
    r.audit("14a-step5-submitted-390")
    r.viewport(1305, 863)

    # ---------- TEACHER DEMO CAPSULE 6 ROUTES ----------
    r.goto(f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={trial}-demo&demo=panel&v=12")
    r.dom("(d.querySelector('.teacher-capsule').open=true,true)")
    time.sleep(0.25)
    r.audit("15-teacher-capsule-1305")
    for step_idx in [2, 3, 4, 5, 6]:
        r.read(f"DaoanCh5.demo.select({step_idx})")
        time.sleep(0.75)
        st = r.state()
        assert st["step"] == min(step_idx, 5)
        if step_idx == 6:
            assert st.get("submission") is not None
    r.results["checks"]["teacherSixRoutes"] = True

    # ---------- LEGACY DOUBT SAVE COMPATIBILITY ----------
    legacy_trial = f"{trial}-legacy-doubt"
    r.goto(f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={legacy_trial}&v=12")
    r.read("""(()=>{
      const k=DaoanCh5.storageKey();
      const st={schemaVersion:5,version:'real-data-v10',claimed:true,seed:101,step:2,started:Date.now()-10000,
        prediction:{angle:'事故频数',causes:['汽车事故最多'],text:'旧存疑兼容测试'},
        initialSeal:{answers:{angle:'事故频数',causes:['汽车事故最多'],text:'旧存疑兼容测试'},at:Date.now()-5000},
        audits:{'01':{status:'存疑',checked:true,pick:{coverage:'全项',scope:'总量'},attempts:1,at:Date.now()-2000}},
        charts:{},links:[],reasoning:'',yoy:{},mistakes:{},interpretation:'',reflection:'',suggestion:'',torn:false,aiChat:[],clue:'collision'};
      localStorage.setItem(k, JSON.stringify(st));
      return true;
    })()""")
    r.orca("reload"); r.orca("wait", "--load", "load"); time.sleep(0.5); r.snap()
    assert r.dom("d.querySelectorAll('.atlas-card.is-doubt').length") == 1
    r.key("01 ", prefix=True); time.sleep(0.35); r.snap()
    r.key("快报"); r.key("总量"); r.key("确认验卷 · 盖朱砂印"); time.sleep(0.45); r.snap()
    assert r.state()["audits"]["01"]["status"] == "入链"
    r.results["checks"]["legacyDoubtCompatUpgrade"] = True

    # ---------- CONSOLE & OLD STORAGE INTEGRITY ----------
    old_after = r.old_storage_hashes()
    assert old_before == old_after, "Old storage keys mutated!"
    r.results["checks"]["oldStorageByteIdentical"] = True

    cons = r.orca("console", "--limit", "50")
    errors = [e for e in cons.get("entries", []) if e.get("level") in ("error", "pageerror")]
    assert not errors, f"Console errors: {errors}"
    r.results["checks"]["consoleErrors"] = len(errors)

    (OUT / "qa-results.json").write_text(json.dumps(r.results, ensure_ascii=False, indent=2))
    print("ALL V12 QA PASSED!", json.dumps(r.results["checks"], ensure_ascii=False))


if __name__ == "__main__":
    main()
