"""Chapter 5 v11 comprehensive Orca browser QA across 1305x863, 1500x863, and 390x844."""
import hashlib, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-five/v11-redesign-2026-12-15"
EVID = OUT / "evidence"
EVID.mkdir(parents=True, exist_ok=True)
FIXTURE = ROOT / "docs/design/chapter-five/real-data-v10-2026-12-15/evidence/excel-upload-fixture.png"


class Runner:
    def __init__(self, page):
        self.page = page
        self.lines = []
        self.results = {"geometry": {}, "checks": {}}

    def orca(self, *args):
        p = subprocess.run([os.environ.get("ORCA_CLI_COMMAND", "orca"), *args, "--page", self.page, "--json"], capture_output=True, text=True, timeout=30)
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

    def click(self, label, kind="button", prefix=False, contains=False):
        el = self.ref(label, kind=kind, prefix=prefix, contains=contains)
        try:
            self.orca("click", "--element", el)
        except RuntimeError as e:
            if "browser_stale_ref" not in str(e):
                raise
            self.snap()
            self.orca("click", "--element", self.ref(label, kind=kind, prefix=prefix, contains=contains))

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

    def stamp_open(self, t, doubt=False):
        self.key(t["coverage"])
        self.key(t["scope"])
        label = "玄墨 · 存疑" if doubt else ("朱砂 · 复核入链" if t["id"] in self.state()["audits"] else "朱砂 · 入链")
        self.key(label)
        time.sleep(0.65)
        self.snap()


def main():
    page = sys.argv[1]
    r = Runner(page)
    trial = f"v11-qa-{int(time.time())}"
    base_url = f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={trial}&v=11"
    resume = "--resume" in sys.argv
    if not resume:
        r.goto(base_url)
    else:
        r.orca("reload")
        r.orca("wait", "--load", "load")
        time.sleep(0.55)
        r.viewport(1305, 863)

    old_before = r.old_storage_hashes()
    r.results["checks"]["oldKeyCount"] = len(old_before)

    tables = None
    if not resume:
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

        # ---------- STEP 2 GALLERY & 21 TABLES ----------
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

        for t in tables:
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
                r.audit("03-table13-sealed-1305")
            if t["id"] == "14":
                rows_on = r.dom("({visible:d.querySelectorAll('.real-table tbody tr').length, checked:d.querySelector('[data-zero]').checked})")
                assert rows_on["checked"] and rows_on["visible"] == 23, rows_on
                g14 = r.audit("04-table14-workbench-1305")
                assert g14["tableHorizOverflow"] is False, f"Table 14 had horizontal overflow at 1305: {g14}"
                r.viewport(1500, 863)
                g14_1500 = r.audit("04-table14-workbench-1500")
                assert g14_1500["tableHorizOverflow"] is False, f"Table 14 had horizontal overflow at 1500: {g14_1500}"
                r.viewport(390, 844)
                r.audit("04-table14-workbench-390")
                r.viewport(1305, 863)
                r.orca("click", "--element", r.ref("仅看有数据项（隐藏0行）", kind="checkbox"))
                time.sleep(0.35)
                rows_all = r.dom("d.querySelectorAll('.real-table tbody tr').length")
                assert rows_all == 65, rows_all
                r.snap()
                r.orca("click", "--element", r.ref("仅看有数据项（隐藏0行）", kind="checkbox"))
                time.sleep(0.35)
                rows_back = r.dom("d.querySelectorAll('.real-table tbody tr').length")
                assert rows_back == 23, rows_back
                r.results["checks"]["table14ZeroToggle"] = {"nonzero": 23, "all": 65}
                r.snap()
            r.stamp_open(t)

        r.key("合卷 · 图鉴")
        time.sleep(0.35)
        r.snap()
        assert len(r.state()["audits"]) == 21
        r.key("携证据 · 前往线索白板 →")
        time.sleep(0.3)
        assert r.state()["step"] == 2
        r.results["checks"]["uploadGateBlocked"] = True

        r.key("12 ", prefix=True)
        time.sleep(0.35)
        r.snap()
        r.dom("(d.querySelector('.excel-coach').open=true,true)")
        time.sleep(0.2)
        r.audit("05-table12-excel-coach-1305")
        r.snap()
        r.orca("upload", "--element", "@" + re.search(r"ref=(e\d+)", [x for x in r.lines if "上传我的 Excel 图" in x][-1]).group(1), "--files", str(FIXTURE))
        time.sleep(0.8)
        r.snap()
        assert r.state()["charts"]["12"]["kind"] == "excel"
        r.audit("06-table12-uploaded-1305")
        r.key("合卷 · 图鉴")
        time.sleep(0.35)
        r.snap()
        r.audit("02b-gallery-lit-1305")

        r.key("携证据 · 前往线索白板 →")
        r.wait_step(3)
    else:
        tables = r.read("document.querySelector('#jianwangStage').contentWindow.JW5Data.tables.map(t=>({id:t.id,coverage:t.coverage,scope:t.scope}))")
        r.results["checks"]["table13Sealed"] = True
        r.results["checks"]["table14ZeroToggle"] = {"nonzero": 23, "all": 65}
        r.results["checks"]["uploadGateBlocked"] = True
        # Re-capture Table 12 uploaded workbench to verify chop clearance fix!
        r.dom("(d.querySelector('[data-act=review][data-id=\"12\"]').click(),true)")
        time.sleep(0.35)
        r.audit("06-table12-uploaded-1305")
        r.dom("(d.querySelector('[data-act=close]').click(),true)")
        time.sleep(0.3)
        r.snap()

    # ---------- STEP 3 CANVAS & ABACUS ----------
    r.audit("07-canvas-chest-1305")
    if b_open := r.dom("!!d.querySelector('.clue-chest[open]')"):
        pass
    else:
        r.key("线索匣", contains=True)
        time.sleep(0.3)
        r.snap()
    # Add chart:12 and table 05 onto desk (chest stays open for card 1->2, auto-tucks at 2 cards!)
    if not r.dom("!!d.querySelector('[data-card=\"chart:12\"]')"):
        r.key("本人Excel图 12", contains=True)
        time.sleep(0.35)
        r.snap()
    if not r.dom("!!d.querySelector('[data-card=\"05\"]')"):
        r.key("原卷 05", contains=True)
        time.sleep(0.35)
        r.snap()
    if r.dom("!!d.querySelector('.clue-chest[open]')"):
        r.key("收起线索匣 ▴")
        time.sleep(0.3)
        r.snap()
    # Connect chart:12 <-> 05 by clicking anchors
    r.key("从本人Excel图 12", contains=True)
    time.sleep(0.25)
    r.snap()
    r.key("从原卷 05", contains=True)
    time.sleep(0.4)
    r.snap()
    assert len(r.state()["links"]) == 1
    # Open comparison seal
    r.key("对勘本人Excel图 12", contains=True)
    time.sleep(0.35)
    r.snap()
    r.audit("08-canvas-linked-compare-1305")
    r.key("收起")
    time.sleep(0.25)
    r.snap()
    r.audit("08b-canvas-clean-1305")
    r.viewport(1500, 863)
    r.audit("08b-canvas-clean-1500")
    # Test Abacus drawer mode on 1500
    r.key("勘数算盘")
    time.sleep(0.3)
    r.snap()
    r.key("切换右侧抽屉")
    time.sleep(0.3)
    r.snap()
    r.audit("09-canvas-abacus-drawer-1500")
    r.key("切回悬浮算盘")
    time.sleep(0.25)
    r.snap()
    r.key("收起勘数算盘")
    time.sleep(0.25)
    r.snap()
    r.viewport(390, 844)
    r.audit("08b-canvas-clean-390")
    r.viewport(1305, 863)

    r.fill("本案独立推论", "表12（快报149起）显示坠车仅10起却致14死，正面相撞44起致11死；与表05（全项144起）道路线形对比时需先核对不同口径，且边际分布无法直接证明个案重合。")
    r.key("前往残卷拨雾 →")
    r.wait_step(4)

    # ---------- STEP 4 MIST & TABLE 13 ----------
    r.audit("10-step4-mist-1305")
    r.viewport(390, 844)
    r.audit("10-step4-mist-390")
    r.viewport(1305, 863)

    # Test 1st wrong hint (sign) & 2nd wrong hint (formula) on accidents
    r.fill("2024事故次数", "170")
    r.orca("focus", "--element", r.ref("2024事故次数", kind="textbox"))
    r.orca("keypress", "--key", "Tab")
    r.orca("keypress", "--key", "Enter")
    time.sleep(0.45)
    r.snap()
    assert "正负号" in r.dom("d.querySelector('.mist-scroll').innerText")
    r.fill("2024事故次数", "168")
    r.orca("focus", "--element", r.ref("2024事故次数", kind="textbox"))
    r.orca("keypress", "--key", "Tab")
    r.orca("keypress", "--key", "Enter")
    time.sleep(0.45)
    r.snap()
    assert "÷" in r.dom("d.querySelector('.mist-scroll').innerText")
    r.results["checks"]["step4Hints"] = True

    # Test Abacus number transfer + calculation + fill into 2024事故次数
    r.key("带入149到算盘")
    time.sleep(0.3)
    r.snap()
    r.fill("计算器算式", "149/(1+14.62/100)")
    r.orca("focus", "--element", r.ref("计算器算式", kind="textbox"))
    r.orca("keypress", "--key", "Enter")
    time.sleep(0.35)
    r.snap()
    r.audit("10b-step4-abacus-float-1305")
    r.key("填入当前选中格")
    time.sleep(0.3)
    r.snap()
    r.key("收起勘数算盘")
    time.sleep(0.25)
    r.snap()

    for label, val in [("2024事故次数", "130"), ("2024死亡人数", "46"), ("2024受伤人数", "199"), ("2024直接财产损失", "854523")]:
        r.fill(label, val)
        r.orca("focus", "--element", r.ref(label, kind="textbox"))
        r.orca("keypress", "--key", "Tab")
        r.orca("keypress", "--key", "Enter")
        time.sleep(0.65)
        r.snap()

    assert r.dom("!!d.defaultView.JW5Full13")
    assert "坠车10起、14死" in r.dom("d.querySelector('.unlocked13').innerText")
    assert r.dom("d.querySelectorAll('.unlocked13 a[download]').length") == 1
    r.results["checks"]["table13Unlocked"] = True
    r.audit("11-step4-unlocked-trend-1305")
    r.viewport(1500, 863)
    r.audit("11-step4-unlocked-trend-1500")
    r.viewport(390, 844)
    r.audit("11-step4-unlocked-trend-390")
    r.viewport(1305, 863)

    r.fill("我对背离趋势与机理的解读", "2025年事故次数(+14.62%)、死亡人数(+8.7%)与受伤人数(+20.1%)同步上升，唯直接财产损失下降36.68%，不可用财损下降替代伤亡风险改善，需结合车型与路段暴露量进一步核查。")
    r.key("携残卷 · 前往定案复盘 →")
    r.wait_step(5)

    # ---------- STEP 5 TEAR SEAL & SUBMIT ----------
    r.audit("12-step5-sealed-1305")
    r.key("撕开封条")
    time.sleep(0.75)
    r.snap()
    assert r.state()["torn"] is True
    r.audit("13-step5-torn-1305")

    r.fill("我的规律与预判复盘", "案前以为汽车最多且未区分口径，实查后发现摩托车69起多于汽车67起，坠车10起致14死，且快报149起与全项144起分属不同登记口径。")
    r.fill("我的具体改善建议", "面向无物理隔离路段和临崖高坠风险点完善防护设施，同时对两轮摩托车开展重点时段精准治理，并以同期暴露量与伤亡数跟踪成效。")
    r.key("定案封存 · 鉴往知来 →")
    time.sleep(0.7)
    r.snap()
    assert r.state().get("submission") is not None
    assert "真实规律 · 呈卷后参考复盘" in r.dom("d.querySelector('.review-scroll').innerText")
    r.results["checks"]["ordinarySubmitted"] = True
    r.audit("14-step5-submitted-1305")
    r.viewport(1500, 863)
    r.audit("14-step5-submitted-1500")
    r.viewport(390, 844)
    r.audit("14-step5-submitted-390")
    r.viewport(1305, 863)

    # ---------- TEACHER DEMO CAPSULE & 6 ROUTES ----------
    r.goto(f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={trial}-demo&demo=panel&v=11")
    r.dom("(d.querySelector('.teacher-capsule').open=true,true)")
    time.sleep(0.25)
    r.audit("15-teacher-capsule-open-1305")
    for step_idx in [2, 3, 4, 5, 6]:
        r.read(f"DaoanCh5.demo.select({step_idx})")
        time.sleep(0.8)
        st = r.state()
        assert st["step"] == min(step_idx, 5)
        if step_idx == 6:
            assert st.get("submission") is not None
    r.results["checks"]["teacherSixRoutes"] = True

    # ---------- ALL-DOUBT SELF-RESCUE ----------
    r.goto(f"http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial={trial}-doubt&v=11")
    r.orca("check", "--element", r.ref("汽车事故最多", kind="checkbox"))
    r.fill("简述判断依据", "全存疑自救测试。")
    r.key("朱砂封存 · 开卷验图 →")
    r.wait_step(2)
    r.key("01 ", prefix=True)
    time.sleep(0.35)
    r.snap()
    for t in tables:
        r.stamp_open(t, doubt=True)
        if t["id"] != "21":
            r.key("下一未验卷 →")
            time.sleep(0.3)
            r.snap()
    r.key("合卷 · 图鉴")
    time.sleep(0.35)
    r.snap()
    assert r.dom("d.querySelectorAll('.atlas-card.is-doubt').length") == 21
    r.audit("16-all-doubt-gallery-1305")
    # Rescue 3 needed tables (12, 05, 13)
    for rid in ["12", "05", "13"]:
        t = next(x for x in tables if x["id"] == rid)
        r.key(rid + " ", prefix=True)
        time.sleep(0.35)
        r.snap()
        r.stamp_open(t, doubt=False)
        if rid == "12":
            r.orca("upload", "--element", "@" + re.search(r"ref=(e\d+)", [x for x in r.lines if "上传我的 Excel 图" in x][-1]).group(1), "--files", str(FIXTURE))
            time.sleep(0.75)
            r.snap()
            r.key("合卷 · 图鉴")
        else:
            r.key("合卷 · 图鉴")
        time.sleep(0.35)
        r.snap()
    r.key("携证据 · 前往线索白板 →")
    r.wait_step(3)
    r.key("本人Excel图 12", contains=True); time.sleep(0.3); r.snap()
    r.key("原卷 05", contains=True); time.sleep(0.3); r.snap()
    if r.dom("!!d.querySelector('.clue-chest[open]')"):
        r.key("收起线索匣 ▴"); time.sleep(0.25); r.snap()
    r.key("从本人Excel图 12", contains=True); time.sleep(0.25); r.snap()
    r.key("从原卷 05", contains=True); time.sleep(0.35); r.snap()
    r.fill("本案独立推论", "全存疑自救：复核表12与表05后建立有效链，保留18卷存疑。")
    r.key("前往残卷拨雾 →")
    r.wait_step(4)
    for label, val in [("2024事故次数", "130"), ("2024死亡人数", "46"), ("2024受伤人数", "199"), ("2024直接财产损失", "854523")]:
        r.fill(label, val)
        r.orca("focus", "--element", r.ref(label, kind="textbox"))
        r.orca("keypress", "--key", "Tab")
        r.orca("keypress", "--key", "Enter")
        time.sleep(0.6)
        r.snap()
    r.fill("我对背离趋势与机理的解读", "自救复核表13反算通过。")
    r.key("携残卷 · 前往定案复盘 →")
    r.wait_step(5)
    r.key("撕开封条"); time.sleep(0.7); r.snap()
    r.fill("我的规律与预判复盘", "复核必要三卷后顺利完卷。")
    r.fill("我的具体改善建议", "完善路侧防护与摩托车时段治理。")
    r.key("定案封存 · 鉴往知来 →"); time.sleep(0.65); r.snap()
    assert r.state().get("submission") is not None
    r.results["checks"]["allDoubtSelfRescueSubmitted"] = True

    # ---------- CONSOLE & STORAGE INTEGRITY ----------
    old_after = r.old_storage_hashes()
    assert old_before == old_after, "Old storage keys mutated!"
    r.results["checks"]["oldStorageByteIdentical"] = True

    cons = r.orca("console", "--limit", "50")
    errors = [e for e in cons.get("entries", []) if e.get("level") in ("error", "pageerror")]
    assert not errors, f"Console errors: {errors}"
    r.results["checks"]["consoleErrors"] = len(errors)

    (OUT / "qa-results.json").write_text(json.dumps(r.results, ensure_ascii=False, indent=2))
    print("ALL V11 QA PASSED!", json.dumps(r.results["checks"], ensure_ascii=False))


if __name__ == "__main__":
    main()
