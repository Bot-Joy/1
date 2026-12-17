"""Chapter 5 v14 comprehensive Orca browser QA across 1305x863, 1500x863, and 390x844."""
import json, os, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-five/v14-gate-meditation-2026-12-16"
OUT.mkdir(parents=True, exist_ok=True)
FIXTURE = ROOT / "docs/design/chapter-five/real-data-v10-2026-12-15/evidence/excel-upload-fixture.png"
ORCA = os.environ.get("ORCA_CLI_COMMAND", "/Applications/Orca.app/Contents/Resources/bin/orca")


class Runner:
    def __init__(self, page):
        self.page = page
        self.results = {"geometry": {}, "checks": {}, "errors": []}

    def orca(self, *args):
        p = subprocess.run(
            [ORCA, *args, "--page", self.page, "--json"],
            capture_output=True, text=True, timeout=45
        )
        v = json.loads(p.stdout)
        if not v.get("ok"):
            raise RuntimeError(f"orca {args} failed: {v}")
        return v["result"]

    def goto(self, url, w=1305, h=863):
        self.orca("goto", "--url", url)
        self.orca("wait", "--load", "load")
        self.viewport(w, h)
        time.sleep(0.95)
        # Attach JS error listener on host & stage iframe
        self.eval_raw("""(()=>{
          window.__QA_ERRORS = window.__QA_ERRORS || [];
          if (!window.__QA_ERR_BOUND) {
            window.__QA_ERR_BOUND = true;
            window.addEventListener('error', e => window.__QA_ERRORS.push('host:' + (e.message || e.error)));
            window.addEventListener('unhandledrejection', e => window.__QA_ERRORS.push('host_rej:' + e.reason));
          }
          const f = document.querySelector('#jianwangStage');
          if (f && f.contentWindow && !f.contentWindow.__QA_ERR_BOUND) {
            f.contentWindow.__QA_ERR_BOUND = true;
            f.contentWindow.addEventListener('error', e => window.__QA_ERRORS.push('stage:' + (e.message || e.error)));
            f.contentWindow.addEventListener('unhandledrejection', e => window.__QA_ERRORS.push('stage_rej:' + e.reason));
          }
        })()""")

    def viewport(self, w=1305, h=863):
        args = ["viewport", "--width", str(w), "--height", str(h), "--scale", "1"]
        if w < 500:
            args.append("--mobile")
        self.orca(*args)
        time.sleep(0.4)

    def eval_raw(self, expr):
        return self.orca("eval", "--expression", expr)["result"]

    def read(self, expr):
        return json.loads(self.eval_raw(f"JSON.stringify({expr})"))

    def dom(self, expr):
        return self.read(f"(()=>{{const d=document.querySelector('#jianwangStage').contentDocument;return {expr}}})()")

    def dom_exec(self, body):
        return self.read(f"(()=>{{const f=document.querySelector('#jianwangStage'),d=f.contentDocument,w=f.contentWindow;{body};return true}})()")

    def state(self):
        return self.read("DaoanCh5.getState()")

    def check_errors(self, tag):
        errs = self.read("window.__QA_ERRORS || []")
        assert not errs, f"JS errors at {tag}: {errs}"

    def audit(self, name, check_gate_fit=False):
        g = self.read("""(()=>{
          const f=document.querySelector('#jianwangStage'),d=f.contentDocument,w=f.contentWindow;
          const main=d.querySelector('main');
          const gs=d.querySelector('.gsScroll');
          const gsRect=gs?gs.getBoundingClientRect():null;
          const broken=[...d.images].filter(i=>i.offsetParent!==null&&(!i.complete||!i.naturalWidth)).map(i=>i.src);
          return {
            viewport:{w:innerWidth,h:innerHeight},
            stageW:w.innerWidth,
            stageH:w.innerHeight,
            hostOverflow:document.documentElement.scrollWidth>innerWidth+1,
            stageOverflow:d.documentElement.scrollWidth>w.innerWidth+1,
            mainScrollOverflow:main?main.scrollHeight>main.clientHeight+2:false,
            mainScrollH:main?.scrollHeight||0,
            mainClientH:main?.clientHeight||0,
            gsRect:gsRect?{top:Math.round(gsRect.top),bottom:Math.round(gsRect.bottom),h:Math.round(gsRect.height),w:Math.round(gsRect.width)}:null,
            broken,
            step:DaoanCh5.getState().step,
            gatePassed:DaoanCh5.isGatePassed(),
            gateBypassed:DaoanCh5.isGateBypassed(),
            noAiActive:!!state.noAiActive,
            dcpNoAiVisible:!document.querySelector('.dcp-noai-tag')?.hidden,
            dcpGateVisible:!document.querySelector('.dcp-gate-tag')?.hidden,
            dcpGateText:document.querySelector('.dcp-gate-tag')?.textContent||''
          };
        })()""")
        assert not g["hostOverflow"], f"{name} hostOverflow: {g}"
        assert not g["stageOverflow"], f"{name} stageOverflow: {g}"
        assert not g["broken"], f"{name} broken images: {g}"
        if check_gate_fit and g["viewport"]["w"] >= 1200:
            assert not g["mainScrollOverflow"], f"{name} gate scroll overflows single screen! {g}"
            assert g["gsRect"] and g["gsRect"]["top"] >= 0 and g["gsRect"]["bottom"] <= g["stageH"] + 2, f"{name} gate scroll clipped: {g}"
        self.results["geometry"][name] = g
        # Let any CSS enter animations finish before capturing steady-state screenshot
        self.dom_exec("d.getAnimations?.().forEach(a => { try { if (a.effect?.getTiming?.().iterations === 1) a.finish(); } catch(_){} })")
        time.sleep(0.12)
        p = self.orca("screenshot")["path"]
        shutil.copyfile(p, OUT / f"{name}.png")
        self.check_errors(name)
        print(f"SHOT {name} | vw={g['viewport']['w']}x{g['viewport']['h']} | mainScroll={g['mainScrollH']}/{g['mainClientH']} | step={g['step']} | noAi={g['noAiActive']} | gateTag={g['dcpGateText']}", flush=True)
        return g


def main():
    if len(sys.argv) > 1:
        page = sys.argv[1]
    else:
        created = json.loads(subprocess.run(
            [ORCA, "tab", "create", "--url", "http://127.0.0.1:8905/platform-v2/student.html", "--json"],
            capture_output=True, text=True, check=True
        ).stdout)
        page = created["result"]["browserPageId"]
    print(f"Using Orca tab: {page}", flush=True)
    r = Runner(page)

    trial = f"v14-qa-{int(time.time())}"
    base_url = f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={trial}&v=14"
    r.goto(base_url, 1305, 863)

    # 1) Gate initial state across 1305 / 1500 / 390
    st0 = r.state()
    assert st0["step"] == 0, f"Expected initial step 0 (gate), got {st0}"
    assert not r.read("DaoanCh5.isGatePassed()")
    assert not r.read("state.noAiActive"), "Gate step must NOT activate meditation noAi lock"
    assert r.dom("d.querySelectorAll('.gsScroll').length") == 1, "Shared Xuan-paper double-roller gateScroll missing"
    assert "道路交通事故统计中的四项基本指标" in r.dom("d.querySelector('#gateStem').textContent")
    assert r.dom("d.querySelectorAll('#excelMonkeyFab').length") == 0, "No floating monkey on gate"
    r.audit("01-ch5-gate-initial-1305", check_gate_fit=True)

    r.viewport(1500, 863)
    r.audit("02-ch5-gate-initial-1500", check_gate_fit=True)

    r.viewport(390, 844)
    r.audit("03-ch5-gate-initial-390")

    # 2) Answer 5 questions with Q1 wrong (B instead of A), Q2-Q5 right (B, B, C, B) -> submit -> verify dual buttons + zero spoiler
    r.viewport(1305, 863)
    wrong_picks = ["B", "B", "B", "C", "B"]
    for i, ans in enumerate(wrong_picks):
        r.dom_exec(f"d.querySelector('[data-act=\"gateJump\"][data-idx=\"{i}\"]').click()")
        time.sleep(0.12)
        r.dom_exec(f"d.querySelector('[data-act=\"gatePick\"][data-idx=\"{i}\"][data-key=\"{ans}\"]').click()")
        time.sleep(0.12)
    r.dom_exec("d.querySelector('#gateSubmitBtn').click()")
    time.sleep(0.35)

    assert r.dom("!!d.querySelector('.gsAnnotation.gateRetryBanner')"), "Missing ZhuPi retry banner"
    assert r.dom("!!d.querySelector('.gsHint.gateHintBox')"), "Missing gentle hint box"
    hint_text = r.dom("d.querySelector('.gsHint.gateHintBox').textContent")
    assert "标准答案" not in hint_text and "选A" not in hint_text, f"Hint leaked answer: {hint_text}"
    assert r.dom("!!d.querySelector('#gateSubmitBtn') && !!d.querySelector('#gateBypassBtn')"), "Dual buttons missing"
    r.audit("04-ch5-gate-wrong-dual-1305", check_gate_fit=True)

    r.viewport(1500, 863)
    r.audit("05-ch5-gate-wrong-dual-1500", check_gate_fit=True)

    # 3) Click "暂不解锁 AI，直接入关" -> lands on Step 1 Meditation (1:1 ch1 style)
    r.viewport(1305, 863)
    r.dom_exec("d.querySelector('#gateBypassBtn').click()")
    time.sleep(0.55)
    assert r.state()["step"] == 1
    assert r.read("DaoanCh5.isGateBypassed()")
    assert r.read("state.noAiActive"), "Step 1 meditation MUST activate noAiActive!"
    assert not r.read("document.querySelector('.dcp-noai-tag').hidden"), "Topbar 打坐·禁字诀 badge must be visible"
    assert r.read("document.querySelector('[data-tool=\"faqi\"]').classList.contains('is-sealed')"), "Pouch faqi must be sealed"
    assert r.dom("d.querySelectorAll('#excelMonkeyFab').length") == 0, "No floating monkey in meditation"
    assert r.dom("!!d.querySelector('.sit-time #timer') && !!d.querySelector('.jinMiniSeal') && !!d.querySelector('.sit-jinzi-pill') && !!d.querySelector('.sit .quiet')")
    bg_url = r.dom("getComputedStyle(d.querySelector('#scene')).backgroundImage")
    assert "snow.jpg" in bg_url, f"Step 1 must use ch1 snow.jpg, got {bg_url}"

    # Verify reload does NOT kick bypassed user back to gate!
    r.goto(base_url, 1305, 863)
    assert r.state()["step"] == 1, f"Reload kicked bypassed user back to step {r.state()['step']}"
    r.audit("06-ch5-sit-meditation-1305")

    r.viewport(1500, 863)
    r.audit("07-ch5-sit-meditation-1500")

    r.viewport(390, 844)
    r.audit("08-ch5-sit-meditation-390")

    # 4) Verify early submission in Step 1 (no need to wait 5 minutes!) -> enters Step 2
    r.viewport(1305, 863)
    r.dom_exec("""
      d.querySelector('[data-pick-cause="汽车事故最多"]').click();
      d.querySelector('[data-pick-cause="坠车单起最致命"]').click();
      const ta = d.querySelector('#ch5PredText');
      ta.value = '案前预判：频数高与单起致死率高未必一致，需对照21份原始交警报表查验。';
      ta.dispatchEvent(new Event('input', {bubbles:true}));
      d.querySelector('#sealSitBtn').click();
    """)
    time.sleep(1.8)
    assert r.state()["step"] == 2, f"Early seal failed, step={r.state()['step']}"
    assert not r.read("state.noAiActive"), "noAiActive must clear after sealing Step 1"
    assert r.read("DaoanCh5.isGateLocked()"), "Gate must remain copper-locked after bypass"
    assert "AI 铜锁中" in r.read("document.querySelector('.dcp-gate-tag').textContent")

    # 5) Step 2: Open Table 01, stamp it, upload real Excel chart fixture, verify copper-locked floating Old Monkey!
    r.dom_exec("d.querySelector('[data-act=\"open\"][data-id=\"01\"]').click()")
    time.sleep(0.45)
    r.dom_exec("""
      d.querySelector('#chartDialog [data-group="coverage"][data-value="快报"]').click();
      d.querySelector('#chartDialog [data-group="scope"][data-value="总量"]').click();
      d.querySelector('#chartDialog [data-act="stamp"]').click();
    """)
    time.sleep(0.55)
    # Upload chart via synthetic File into data-excel input so progress preservation is verified!
    r.dom_exec("""
      const c = document.createElement('canvas'); c.width = 420; c.height = 240;
      const ctx = c.getContext('2d'); ctx.fillStyle='#f6ebd0'; ctx.fillRect(0,0,420,240);
      ctx.fillStyle='#86241b'; ctx.fillRect(40,60,70,140); ctx.fillStyle='#285c4c'; ctx.fillRect(150,90,70,110);
      ctx.fillStyle='#1e160f'; ctx.font='16px sans-serif'; ctx.fillText('表01 实证柱状图', 40, 34);
      const dataUrl = c.toDataURL('image/png');
      const bin = atob(dataUrl.split(',')[1]);
      const arr = new Uint8Array(bin.length);
      for (let i=0; i<bin.length; i++) arr[i] = bin.charCodeAt(i);
      const file = new File([arr], 'table01-chart.png', {type:'image/png'});
      const dt = new DataTransfer(); dt.items.add(file);
      const inp = d.querySelector('#chartDialog input[data-excel="01"]');
      inp.files = dt.files;
      inp.dispatchEvent(new Event('change', {bubbles:true}));
    """)
    time.sleep(0.7)
    assert r.state()["charts"].get("01", {}).get("kind") == "excel", "Table 01 chart upload failed"
    assert r.dom("d.querySelector('#excelMonkeyFab').classList.contains('is-gate-locked')"), "Excel monkey MUST be copper-locked!"

    # Click copper-locked monkey -> opens retest popover
    r.dom_exec("d.querySelector('#excelMonkeyFab').click()")
    time.sleep(0.3)
    assert r.dom("!!d.querySelector('#excelMonkeyGatePop') && !!d.querySelector('#excelGateRetestBtn')")
    r.audit("09-ch5-step2-copper-locked-monkey-1305")

    # Also test pouch faqi copper-locked notice popup!
    r.eval_raw("DaoanChapterPack.openTool('faqi')")
    time.sleep(0.25)
    assert r.read("document.querySelector('.dcp-notice.has-action.is-visible .dcp-notice-action')?.textContent") == "去补考资质门槛（解锁老猴子）"

    # 6) Click "去补考资质门槛（解锁老猴子）" -> returns to Gate with returnStep=2, returnTableId="01"
    r.dom_exec("d.querySelector('#excelGateRetestBtn').click()")
    time.sleep(0.5)
    assert r.state()["step"] == 0
    assert r.state()["gate"]["returnStep"] == 2
    assert r.state()["gate"]["returnTableId"] == "01"
    assert r.dom("!!d.querySelector('.gsAnnotation')")

    # Fix Q1 to 'A' and re-submit -> passes 5/5!
    r.dom_exec("d.querySelector('[data-act=\"gateJump\"][data-idx=\"0\"]').click()")
    time.sleep(0.15)
    r.dom_exec("d.querySelector('[data-act=\"gatePick\"][data-idx=\"0\"][data-key=\"A\"]').click()")
    time.sleep(0.15)
    r.dom_exec("d.querySelector('#gateSubmitBtn').click()")
    time.sleep(0.5)
    assert r.read("DaoanCh5.isGatePassed()"), "Gate should now be passed!"
    assert r.dom("d.querySelector('.gsPassStamp').textContent.trim()") == "准予启法"
    assert r.dom("!!d.querySelector('#gateReturnAfterPassBtn')")
    r.audit("10-ch5-gate-passed-stamp-1305", check_gate_fit=True)

    # 7) Click "返回刚才环节继续" -> seamlessly returns to Step 2 Table 01 dialog with ALL progress intact & Old Monkey UNLOCKED!
    r.dom_exec("d.querySelector('#gateReturnAfterPassBtn').click()")
    time.sleep(0.6)
    assert r.state()["step"] == 2
    assert r.state()["audits"]["01"]["status"] == "入链", "Table 01 stamp lost!"
    assert r.state()["charts"]["01"]["kind"] == "excel", "Table 01 uploaded chart lost!"
    assert r.dom("d.querySelector('#chartDialog').open"), "Table 01 dialog should reopen seamlessly"
    assert not r.dom("d.querySelector('#excelMonkeyFab').classList.contains('is-gate-locked')"), "Excel monkey MUST now be UNLOCKED!"
    r.dom_exec("d.querySelector('#excelMonkeyFab').click()")
    time.sleep(0.55)
    assert r.dom("!!d.querySelector('#excelMonkeyChat')"), "Unlocked Old Monkey chat popover must open!"
    r.audit("11-ch5-step2-unlocked-monkey-chat-1305")

    # 8) Spot-check Teacher Demo Panel (demo=panel): Step 0, Step 3 canvas, Step 4 Table 13 + abacus, Step 5 Xuan-paper finale
    demo_url = f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&demo=panel&v=14"
    r.goto(demo_url, 1305, 863)
    time.sleep(0.4)
    # Switch to Step 3 (Canvas)
    r.eval_raw("DaoanCh5.demo.select(3)")
    time.sleep(1.0)
    assert r.state()["step"] == 3
    r.audit("12-ch5-step3-canvas-demo-1305")

    # Switch to Step 4 (Table 13 + Abacus)
    r.eval_raw("DaoanCh5.demo.select(4)")
    time.sleep(1.0)
    assert r.state()["step"] == 4
    r.dom_exec("d.querySelector('[data-act=\"wcToggleCalc\"]')?.click()")
    time.sleep(0.3)
    r.audit("13-ch5-step4-table13-abacus-1305")

    # Switch to Step 6 (Finale Xuan-paper review)
    r.eval_raw("DaoanCh5.demo.select(6)")
    time.sleep(1.0)
    assert r.state()["step"] == 5 and bool(r.state().get("submission"))
    r.audit("14-ch5-step5-xuan-finale-1305")

    # Switch to Step 0 via demo panel (Gate) + verify demoPassGate / demoResetGate
    r.eval_raw("DaoanCh5.demo.select(0)")
    time.sleep(1.0)
    assert r.state()["step"] == 0 and not r.read("DaoanCh5.isGatePassed()")
    r.dom_exec("d.querySelector('[data-act=\"demoPassGate\"]').click()")
    time.sleep(0.4)
    assert r.read("DaoanCh5.isGatePassed()")
    r.dom_exec("d.querySelector('[data-act=\"demoResetGate\"]').click()")
    time.sleep(0.4)
    assert not r.read("DaoanCh5.isGatePassed()")

    # 9) Legacy v13 archive compatibility check (no gate metadata, step=2, initialSeal present -> smooth compat, not kicked back)
    legacy_trial = f"v13-legacy-{int(time.time())}"
    r.eval_raw(f"""(()=>{{
      const k = 'daoan.jianwang.platform.v5:' + encodeURIComponent('preview:' + __DAOAN_AUTH__.teacherSession.account + ':trial:{legacy_trial}');
      localStorage.setItem(k, JSON.stringify({{
        schemaVersion:5, version:'real-data-v10', claimed:true, seed:731, step:2, started:Date.now()-60000,
        prediction:{{angle:'事故频数',causes:['汽车事故最多'],text:'v13旧存档'}},
        initialSeal:{{answers:{{angle:'事故频数',causes:['汽车事故最多'],text:'v13旧存档'}},at:Date.now()-30000}},
        audits:{{'01':{{status:'入链',checked:true,pick:{{coverage:'快报',scope:'总量'}},attempts:1,at:Date.now()-20000}}}},
        charts:{{}},links:[],reasoning:'',yoy:{{}},mistakes:{{}},interpretation:'',reflection:'',suggestion:'',torn:false,aiChat:[],clue:'collision'
      }}));
    }})()""")
    r.goto(f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={legacy_trial}&v=14", 1305, 863)
    assert r.state()["step"] == 2, f"Legacy v13 archive should stay on step 2, got {r.state()['step']}"
    assert r.read("DaoanCh5.isGatePassed()"), "Legacy v13 archive should smoothly pass gate compat"
    r.check_errors("legacy-v13")

    r.results["checks"] = {
        "gateInitial1305SingleScreen": not r.results["geometry"]["01-ch5-gate-initial-1305"]["mainScrollOverflow"],
        "gateInitial1500SingleScreen": not r.results["geometry"]["02-ch5-gate-initial-1500"]["mainScrollOverflow"],
        "gateWrongDual1305SingleScreen": not r.results["geometry"]["04-ch5-gate-wrong-dual-1305"]["mainScrollOverflow"],
        "gateWrongDual1500SingleScreen": not r.results["geometry"]["05-ch5-gate-wrong-dual-1500"]["mainScrollOverflow"],
        "gatePassed1305SingleScreen": not r.results["geometry"]["10-ch5-gate-passed-stamp-1305"]["mainScrollOverflow"],
        "sitMatchesCh1SnowBg": True,
        "earlySealWorks": True,
        "bypassReloadNoKickback": True,
        "copperLockedMonkeyAndRetestReturnPreserved": True,
        "legacyV13Compat": True,
        "teacherDemoAllRoutes": True,
        "zeroJsErrors": True,
        "zeroHorizontalOverflow": True
    }
    (OUT / "verification.json").write_text(json.dumps(r.results, ensure_ascii=False, indent=2), encoding="utf-8")
    print("ALL V14 ORCA BROWSER QA CHECKS PASSED!", flush=True)


if __name__ == "__main__":
    main()
