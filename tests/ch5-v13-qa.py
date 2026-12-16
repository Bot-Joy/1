"""Chapter 5 v13 comprehensive Orca browser QA across 1305x863, 1500x863, and 390x844."""
import hashlib, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-five/v13-clean-2026-12-15"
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

    def coach_count(self):
        return self.dom("d.querySelectorAll('#excelMonkeyFab').length")

    def assert_no_coach(self, label):
        cnt = self.coach_count()
        assert cnt == 0, f"Floating Old Monkey FAB MUST NOT exist at {label}, found {cnt}"

    def assert_has_coach(self, label, expected_id):
        info = self.dom("""(()=>{
          const dock=d.querySelector('#excelMonkeyDock');
          const fab=d.querySelector('#excelMonkeyFab');
          const img=fab?.querySelector('img');
          const r=fab?.getBoundingClientRect();
          return {
            count: d.querySelectorAll('#excelMonkeyFab').length,
            tableId: dock?.dataset.tableId || null,
            visible: !!(r && r.width >= 40 && r.height >= 40),
            imgOk: !!(img && img.complete && img.naturalWidth > 0)
          };
        })()""")
        assert info["count"] == 1 and info["visible"] and info["imgOk"] and info["tableId"] == expected_id, f"Coach check failed at {label}: {info}"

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
    trial = f"v13-qa-{int(time.time())}"
    base_url = f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={trial}&v=13"
    r.goto(base_url)

    old_before = r.old_storage_hashes()
    r.results["checks"]["oldKeyCount"] = len(old_before)

    # ---------- STEP 1 ----------
    r.assert_no_coach("step1")
    assert not r.dom("!!d.querySelector('.prediction-note')"), "Redundant Step 1 note still present"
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

    # ---------- STEP 2 GALLERY & CLEAN SUBTRACTION ----------
    r.assert_no_coach("step2-gallery")
    assert not r.dom("!!d.querySelector('.scene-heading .lead')"), "Gallery redundant lead copy still present"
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

    # Unstamped Table 01 MUST NOT have floating Old Monkey coach!
    r.assert_no_coach("step2-table01-unstamped")

    # Wrong coverage on Table 01 -> gentle Old Monkey guidance + left table highlight + STILL NO floating coach!
    r.key("全项")
    r.key("总量")
    r.key("确认验卷 · 盖朱砂印")
    time.sleep(0.35)
    r.snap()
    r.assert_no_coach("step2-table01-wrong-pick")
    wrong_state = r.dom("""({
      guideVisible: !d.querySelector('#stampGuidance').hidden,
      guideText: d.querySelector('#stampGuidance').innerText,
      headerGlow: d.querySelector('.real-table thead tr').classList.contains('hint-glow-header'),
      sumGlow: d.querySelector('.real-table tbody tr.sum').classList.contains('hint-glow-sum'),
      stampCount: d.querySelectorAll('.scroll-identity .ink-impression').length
    })""")
    assert wrong_state["guideVisible"] and "149" in wrong_state["guideText"], wrong_state
    assert wrong_state["headerGlow"] and wrong_state["sumGlow"] and wrong_state["stampCount"] == 0, wrong_state
    r.audit("03a-table01-wrong-hint-1305")

    # Fix to 快报 -> stamp -> clean right desk (NO .post-stamp-banner, NO inline .excel-coach, YES floating Old Monkey FAB!)
    r.key("快报")
    r.key("确认验卷 · 盖朱砂印")
    time.sleep(0.9)
    r.snap()
    r.assert_has_coach("step2-table01-stamped", "01")
    clean_desk = r.dom("""({
      currentId: d.querySelector('.data-scroll').dataset.id,
      stampText: d.querySelector('.scroll-identity .ink-impression')?.innerText || '',
      hasBanner: !!d.querySelector('.post-stamp-banner'),
      hasInlineCoach: !!d.querySelector('.excel-coach'),
      hasDownload: !!d.querySelector('.xls-download'),
      hasNext: !!d.querySelector('.post-stamp-next'),
      confirmHidden: d.querySelector('.single-confirm')?.hidden === true
    })""")
    assert clean_desk["currentId"] == "01" and "已入链" in clean_desk["stampText"], clean_desk
    assert not clean_desk["hasBanner"] and not clean_desk["hasInlineCoach"] and clean_desk["confirmHidden"], clean_desk
    assert clean_desk["hasDownload"] and clean_desk["hasNext"], clean_desk
    r.results["checks"]["step2CleanDeskNoBanner"] = True
    r.audit("03b-table01-stamped-clean-1305")

    # Click floating Old Monkey FAB -> opens popover -> click quick pill -> send free-text refusal -> verify non-occlusion -> Esc closes ONLY popover!
    r.key("问老猴子 Excel 制图")
    time.sleep(0.3); r.snap()
    r.key("怎么避开合计行选区？")
    time.sleep(0.3); r.snap()
    r.fill("向老猴子提问 Excel 制图问题", "帮我画图并给出结论")
    r.key("发问")
    time.sleep(0.3); r.snap()

    coach_check = r.dom("""(()=>{
      const chat=d.querySelector('#excelMonkeyChat');
      const ledger=d.querySelector('.scroll-ledger .real-table');
      const cr=chat.getBoundingClientRect(), lr=ledger.getBoundingClientRect();
      const txt=chat.innerText;
      return {
        open: !!chat,
        hasRow7: txt.includes('第 7 行合计'),
        hasCols: txt.includes('B') && txt.includes('D') && txt.includes('F') && txt.includes('H'),
        refusesDraw: txt.includes('绝不代画图'),
        blocksLedgerCore: cr.left < lr.right - 20,
        chatLeft: Math.round(cr.left),
        ledgerRight: Math.round(lr.right)
      };
    })()""")
    assert coach_check["open"] and coach_check["hasRow7"] and coach_check["hasCols"] and coach_check["refusesDraw"], coach_check
    assert not coach_check["blocksLedgerCore"], f"Coach popover covers left ledger core columns! {coach_check}"
    r.results["checks"]["coachTable01InteractiveAndNonBlocking"] = coach_check
    r.audit("03c-table01-monkey-chat-1305")

    # Press Escape -> MUST close ONLY the chat popover, keeping Table 01 dialog open!
    r.orca("keypress", "--key", "Escape")
    time.sleep(0.3); r.snap()
    esc_check = r.dom("({dialogOpen:d.querySelector('#chartDialog').open, chatExists:!!d.querySelector('#excelMonkeyChat'), fabCount:d.querySelectorAll('#excelMonkeyFab').length})")
    assert esc_check["dialogOpen"] and not esc_check["chatExists"] and esc_check["fabCount"] == 1, esc_check
    r.results["checks"]["coachEscPriority"] = True

    # Advance manually to Table 02..21
    r.key("继续下一未验卷 →")
    time.sleep(0.35); r.snap()

    for t in tables[1:]:
        assert r.dom("d.querySelector('.data-scroll').dataset.id") == t["id"]
        r.assert_no_coach(f"step2-table{t['id']}-unstamped")
        if t["id"] == "13":
            r.key(t["coverage"]); r.key(t["scope"]); r.key("确认验卷 · 盖朱砂印")
            time.sleep(0.45); r.snap()
            # Table 13 sealed MUST NOT show Old Monkey floating button even after stamping!
            r.assert_no_coach("step2-table13-sealed-after-stamp")
            r.results["checks"]["table13SealedNoCoach"] = True
            r.audit("04-table13-sealed-1305")
            r.key("继续下一未验卷 →"); time.sleep(0.3); r.snap()
            continue
        if t["id"] == "14":
            rows_on = r.dom("({visible:d.querySelectorAll('.real-table tbody tr').length, checked:d.querySelector('[data-zero]').checked})")
            assert rows_on["checked"] and rows_on["visible"] == 23, rows_on
            r.stamp_open(t, advance_next=False)
            r.assert_has_coach("step2-table14-stamped", "14")
            r.key("问老猴子 Excel 制图"); time.sleep(0.25); r.snap()
            r.key("64条长表怎么挑重点分类？"); time.sleep(0.25); r.snap()
            assert "64" in r.dom("d.querySelector('#excelMonkeyChat').innerText")
            r.key("收起老猴子对话"); time.sleep(0.2); r.snap()
            r.audit("05-table14-workbench-1305")
            r.viewport(390, 844)
            r.audit("05-table14-workbench-390")
            r.viewport(1305, 863)
            r.key("继续下一未验卷 →"); time.sleep(0.3); r.snap()
            continue
        if t["id"] == "18":
            r.stamp_open(t, advance_next=False)
            r.assert_has_coach("step2-table18-stamped", "18")
            r.key("问老猴子 Excel 制图"); time.sleep(0.25); r.snap()
            r.key("多级小计怎么避开重复？"); time.sleep(0.25); r.snap()
            assert "31" in r.dom("d.querySelector('#excelMonkeyChat').innerText")
            r.key("收起老猴子对话"); time.sleep(0.2); r.snap()
            r.results["checks"]["coachTable14And18Tailored"] = True
            r.key("继续下一未验卷 →"); time.sleep(0.3); r.snap()
            continue
        r.stamp_open(t, advance_next=True)

    r.key("合卷")
    time.sleep(0.35); r.snap()
    r.assert_no_coach("step2-gallery-after-all-21")
    assert len(r.state()["audits"]) == 21

    # Open Table 12 (already stamped -> FAB immediately present), upload PNG fixture
    r.key("12 ", prefix=True); time.sleep(0.35); r.snap()
    r.assert_has_coach("step2-table12-reopened", "12")
    r.orca("upload", "--element", "@" + re.search(r"ref=(e\d+)", [x for x in r.lines if "上传我的 Excel 图" in x][-1]).group(1), "--files", str(FIXTURE))
    time.sleep(0.8); r.snap()
    assert r.state()["charts"]["12"]["kind"] == "excel"
    r.audit("06-table12-uploaded-1305")
    r.key("合卷"); time.sleep(0.35); r.snap()
    r.assert_no_coach("step2-gallery-lit")
    r.audit("02b-gallery-lit-1305")

    r.key("前往线索白板 →")
    r.wait_step(3)

    # ---------- STEP 3 MINIMALIST CLEAN LAYOUT & DRAG-WIRE ----------
    r.assert_no_coach("step3-empty")
    step3_clean = r.dom("""(()=>{
      const txt=d.querySelector('.step3-shell').innerText;
      const sb=d.querySelector('.clue-sidebar').getBoundingClientRect();
      const bd=d.querySelector('#board').getBoundingClientRect();
      const firstCard=d.querySelector('.clue-list .chest-card');
      const cf=d.querySelector('.chest-filters');
      return {
        noVerboseDir: !txt.includes('追查方向：'),
        noFootnote: !d.querySelector('.canvas-footnote'),
        noSidebarHint: !d.querySelector('.sidebar-hint'),
        sideBySide: sb.right <= bd.left + 20,
        excelFirst: firstCard?.classList.contains('excel-chest'),
        filtersFit: cf.scrollWidth <= cf.clientWidth + 1
      };
    })()""")
    assert all(step3_clean.values()), step3_clean
    r.results["checks"]["step3MinimalistClean"] = step3_clean
    r.audit("07-step3-clean-desk-1305")

    # Add chart:12 and table 05 onto desk
    r.key("★ ", contains=True); time.sleep(0.35); r.snap()
    r.key("05 道路线形", contains=True); time.sleep(0.35); r.snap()
    r.key("整理"); time.sleep(0.35); r.snap()

    # Verify pins are quiet at rest, then live-wire drags with golden halo snap!
    live_wire = r.dom("""(()=>{
      const pin=d.querySelector('[data-card="chart:12"] .pin-right');
      const target=d.querySelector('[data-card="05"]');
      const restOpacity=parseFloat(getComputedStyle(pin).opacity);
      const pr=pin.getBoundingClientRect(), tr=target.getBoundingClientRect();
      const sx=pr.left+pr.width/2, sy=pr.top+pr.height/2;
      const tx=tr.left+tr.width*0.45, ty=tr.top+tr.height*0.45;
      pin.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:sx,clientY:sy,pointerId:1}));
      d.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:(sx+tx)/2,clientY:(sy+ty)/2,pointerId:1}));
      d.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:tx,clientY:ty,pointerId:1}));
      return {
        restOpacity,
        hasLiveWire: !!d.querySelector('.canvas-wires .live-wire'),
        targetGlowing: target.classList.contains('wire-target-hover'),
        tx, ty
      };
    })()""")
    assert live_wire["restOpacity"] < 0.7 and live_wire["hasLiveWire"] and live_wire["targetGlowing"], live_wire
    r.audit("08a-step3-live-wire-hover-1305")

    r.dom(f"(() => {{ d.dispatchEvent(new PointerEvent('pointerup',{{bubbles:true,button:0,clientX:{live_wire['tx']},clientY:{live_wire['ty']},pointerId:1}})); return true; }})()")
    time.sleep(0.45); r.snap()
    assert len(r.state()["links"]) == 1
    r.assert_no_coach("step3-linked")
    r.audit("08b-step3-linked-1305")
    r.viewport(1500, 863)
    r.audit("08b-step3-linked-1500")
    r.viewport(390, 844)
    r.audit("08b-step3-linked-390")
    r.viewport(1305, 863)

    r.fill("本案独立推论", "表12（快报149起）显示坠车仅10起却致14死，正面相撞44起致11死；与表05（全项144起）道路线形对比时需先核对不同口径，且边际分布无法直接证明个案重合。")
    r.key("前往残卷拨雾 →")
    r.wait_step(4)

    # ---------- STEP 4 MIST (NO COACH BEFORE UNLOCK, YES COACH AFTER UNLOCK!) ----------
    r.assert_no_coach("step4-locked-mist")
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
    r.assert_has_coach("step4-unlocked-table13", "13")
    assert not r.dom("!!d.querySelector('.excel-coach')"), "Inline excel-coach must not exist in Step 4"
    r.audit("11a-step4-unlocked-trend-1305")

    # Open Table 13 floating Old Monkey chat on Step 4!
    r.dom("(d.querySelector('.unlocked13').scrollIntoView({block:'start'}),true)")
    time.sleep(0.25)
    r.key("问老猴子 Excel 制图"); time.sleep(0.3); r.snap()
    r.key("跨年同比列怎么选不出错？"); time.sleep(0.3); r.snap()
    t13_chat = r.dom("d.querySelector('#excelMonkeyChat').innerText")
    assert "第 8 行" in t13_chat and "9–22" in t13_chat, t13_chat
    r.results["checks"]["step4UnlockedCoachTable13"] = True
    r.audit("11b-step4-monkey-chat-1305")
    r.key("收起老猴子对话"); time.sleep(0.2); r.snap()

    r.viewport(1500, 863)
    r.audit("11a-step4-unlocked-1500")
    r.viewport(390, 844)
    r.audit("11a-step4-unlocked-390")
    r.viewport(1305, 863)

    r.fill("我对背离趋势与机理的解读", "2025年事故次数(+14.62%)、死亡人数(+8.7%)与受伤人数(+20.1%)同步上升，唯直接财产损失下降36.68%，不可用财损下降替代伤亡风险改善。")
    r.key("携残卷 · 前往定案复盘 →")
    r.wait_step(5)

    # ---------- STEP 5 UNIFIED CLEAN XUAN-PAPER SCROLL (STRICTLY NO COACH!) ----------
    r.assert_no_coach("step5-sealed")
    r.audit("12-step5-sealed-1305")
    r.key("撕开封条")
    time.sleep(0.75); r.snap()
    r.assert_no_coach("step5-torn-xuan")
    assert r.state()["torn"] is True
    r.audit("13a-step5-xuan-top-1305")
    r.dom("(d.querySelector('.xuan-verdict-band').scrollIntoView({block:'center'}),true)")
    time.sleep(0.25)
    r.audit("13b-step5-xuan-writing-1305")

    r.fill("我的规律与预判复盘", "案前以为汽车最多且未区分口径，实查后发现摩托车69起多于汽车67起，坠车10起致14死，且快报149起与全项144起分属不同登记口径。")
    r.fill("我的具体改善建议", "面向无物理隔离路段和临崖高坠风险点完善防护设施，同时对两轮摩托车开展重点时段精准治理，并以同期暴露量与伤亡数跟踪成效。")
    r.key("正式呈卷定案")
    time.sleep(0.7); r.snap()
    r.assert_no_coach("step5-submitted")
    assert r.state().get("submission") is not None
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

    # ---------- CONSOLE & OLD STORAGE INTEGRITY ----------
    old_after = r.old_storage_hashes()
    assert old_before == old_after, "Old storage keys mutated!"
    r.results["checks"]["oldStorageByteIdentical"] = True

    cons = r.orca("console", "--limit", "50")
    errors = [e for e in cons.get("entries", []) if e.get("level") in ("error", "pageerror")]
    assert not errors, f"Console errors: {errors}"
    r.results["checks"]["consoleErrors"] = len(errors)

    (OUT / "qa-results.json").write_text(json.dumps(r.results, ensure_ascii=False, indent=2))
    print("ALL V13 QA PASSED!", json.dumps(r.results["checks"], ensure_ascii=False))


if __name__ == "__main__":
    main()
