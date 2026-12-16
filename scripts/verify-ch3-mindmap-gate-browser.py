#!/usr/bin/env python3
"""Comprehensive Orca built-in browser E2E & visual QA for Chapter 3 (智行合一):
1. Home -> Chapter 3 序·任务书 (Project 3 ADAS mindmap requirements & 3 assessment points, uncollapsed)
2. 一·资质门槛 (5 real questions from gate-quiz-bank.js ch3, zero spoiler, dual buttons on wrong submit)
3. Bypass -> 二·思维导图呈卷 + 3-end copper lock + backend gateLocked=true 403 + real PNG main/detail upload + lightbox + references + reflection + reload persistence
4. Copper-locked Monkey -> retest -> pass 5/5 -> instant 3-end unlock -> return to upload with 100% data preserved -> live DeepSeek ADAS reply & quick prompts hidden
5. Seal submit -> 终·回顾长卷 (sealed mindmap preview, detail maps, references, locked 20% self-eval, 5 authoritative quiz explanations, Chapter 4 unlocked)
6. Legacy v5 save compat + Chapter 1 spot-check + 0 JS errors + 0 overflow across 1305x863, 1500x863, 390x844 + 0 key leaks + 8906 HTTP 200
"""
import argparse
import json
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

SK_KEY_RE = re.compile(r"(?<![A-Za-z0-9_-])sk-[A-Za-z0-9_-]{8,}")
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-three/mindmap-upload-gate-2026-12-16"
ORCA_BIN = "/Applications/Orca.app/Contents/Resources/bin/orca"
BASE_URL = "http://127.0.0.1:8906"


def http_json(method, path, body=None, headers=None, timeout=45):
    hdrs = dict(headers or {})
    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE_URL + path, data=data, method=method, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, dict(resp.headers), resp.read()
    except urllib.error.HTTPError as exc:
        return exc.code, dict(exc.headers), exc.read()


def run_api_and_security_checks():
    res = {}
    st_home, _, _ = http_json("GET", "/platform-v2/student.html")
    assert st_home == 200, st_home
    res["studentHtmlStatus"] = st_home

    st_env, _, _ = http_json("GET", "/.env.local")
    assert st_env == 404, st_env
    res["envLocalStatus"] = st_env

    hits = []
    for ext in ("*.js", "*.html", "*.css", "*.json"):
        for fp in (ROOT / "platform-v2").rglob(ext):
            if SK_KEY_RE.search(fp.read_text(encoding="utf-8", errors="ignore")):
                hits.append(str(fp.relative_to(ROOT)))
    assert not hits, f"sk- leak: {hits}"
    res["frontendSkLeakCount"] = 0

    st_status, _, raw_status = http_json("GET", "/api/ai/status")
    status_obj = json.loads(raw_status.decode("utf-8"))
    assert st_status == 200 and status_obj.get("configured") is True, (st_status, status_obj)
    res["apiStatus"] = status_obj

    st_gate, _, raw_gate = http_json(
        "POST",
        "/api/ai/invoke",
        {"message": "测试卷三门槛铜锁", "gateLocked": True, "context": {"chapterId": 3, "chapterVol": "卷三"}},
    )
    obj_gate = json.loads(raw_gate.decode("utf-8"))
    assert st_gate == 403 and obj_gate.get("error") == "GATE_LOCKED", (st_gate, obj_gate)
    res["gateLockedApi403"] = {"httpStatus": st_gate, **obj_gate}
    return res


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--page", required=True)
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    report = {
        "securityAndApi": run_api_and_security_checks(),
        "screenshots": [],
        "viewports": [],
        "checks": {},
    }
    print("  [ok] API & security checks passed")

    def call(*cmd):
        p = subprocess.run([ORCA_BIN, *cmd, "--page", args.page, "--json"], capture_output=True, text=True, check=True)
        r = json.loads(p.stdout)
        assert r.get("ok"), r
        return r["result"]

    def ev(js):
        r = call("eval", "--expression", js)["result"]
        if isinstance(r, str):
            try:
                return json.loads(r)
            except json.JSONDecodeError:
                return r
        return r

    def frame_ev(js, frame_id="zhixingStage"):
        wrapped = f"JSON.stringify(document.getElementById({json.dumps(frame_id)}).contentWindow.eval({json.dumps(js)}))"
        return ev(wrapped)

    def set_vp(w, h, mobile=False):
        cmd = ["viewport", "--width", str(w), "--height", str(h)]
        if mobile:
            cmd.append("--mobile")
        call(*cmd)
        time.sleep(0.45)

    def shot(name, delay=0.45):
        time.sleep(delay)
        target = OUT / f"{name}.png"
        shutil.copyfile(call("screenshot")["path"], target)
        report["screenshots"].append(target.name)
        print(f"  [shot] {target.name}")
        return target.name

    def check_overflow(label, w, h, frame_id="zhixingStage"):
        if frame_id:
            m = ev(
                "JSON.stringify({"
                "hostW: innerWidth, hostH: innerHeight, hostScrollW: document.documentElement.scrollWidth,"
                f"frameW: document.getElementById({json.dumps(frame_id)}).contentWindow.innerWidth,"
                f"frameScrollW: document.getElementById({json.dumps(frame_id)}).contentDocument.documentElement.scrollWidth"
                "})"
            )
            assert m["hostScrollW"] <= m["hostW"] + 2, (label, "host overflow", m)
            assert m["frameScrollW"] <= m["frameW"] + 2, (label, "frame overflow", m)
        else:
            m = ev("JSON.stringify({hostW: innerWidth, hostH: innerHeight, hostScrollW: document.documentElement.scrollWidth})")
            assert m["hostScrollW"] <= m["hostW"] + 2, (label, "host overflow", m)
        assert m["hostW"] == w and m["hostH"] == h, (label, m)
        report["viewports"].append({"label": label, **m})
        return m

    def wait_frame_ready(frame_id="zhixingStage", global_name="ZhixingStage", timeout_sec=15):
        deadline = time.time() + timeout_sec
        while time.time() < deadline:
            ok = ev(
                f"JSON.stringify(!!(document.getElementById({json.dumps(frame_id)}) && "
                f"document.getElementById({json.dumps(frame_id)}).contentWindow && "
                f"document.getElementById({json.dumps(frame_id)}).contentWindow.{global_name}))"
            )
            if ok is True:
                return
            time.sleep(0.25)
        raise TimeoutError(f"Timed out waiting for {frame_id}/{global_name}")

    def wait_monkey_reply(expected_min_msgs, timeout_sec=50):
        deadline = time.time() + timeout_sec
        while time.time() < deadline:
            st = ev(
                "JSON.stringify({isPending: DaoanMonkeyAgent.getState().isPending, "
                "count: DaoanMonkeyAgent.getState().messages.length, "
                "last: DaoanMonkeyAgent.getState().messages.at(-1) || null})"
            )
            if (not st["isPending"]) and st["count"] >= expected_min_msgs and st["last"] and st["last"].get("role") == "assistant":
                return st
            time.sleep(0.5)
        raise TimeoutError("Timed out waiting for DeepSeek reply")

    call("capture", "start")
    set_vp(1305, 863)
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(1.0)

    cur_url = ev("JSON.stringify(location.href)")
    if "student-login.html" in str(cur_url):
        ev(
            "(()=>{localStorage.setItem('daoan_student_session', JSON.stringify({"
            "account:'20240108', name:'陆青川', className:'交通工程 2023 级 01 班', rank:'猴子猴孙（审计师）', loginAt: Date.now()"
            "})); location.replace('student.html');})()"
        )
        time.sleep(1.1)

    # Clean Chapter 3 & monkey state for fresh run
    ev("(()=>{localStorage.removeItem(DaoanCh3.storageKey()); DaoanMonkeyAgent.clear(); location.replace('student.html');})()")
    time.sleep(1.1)
    set_vp(1305, 863)

    # 1. Student Home -> click Chapter 3 -> 序·任务书
    home_ch3 = ev(
        "(()=>{state.selectedChapterId=3; renderHome(); return {text: document.getElementById('homeHero').innerText, status: getChapter(3).status};})()"
    )
    assert "智行合一" in home_ch3["text"] or "汽车安全保障技术发展趋势" in home_ch3["text"], home_ch3
    assert home_ch3["status"] != "locked", home_ch3
    report["checks"]["homeEntry"] = {"status": home_ch3["status"], "hasProject3Topic": "汽车安全保障技术发展趋势" in home_ch3["text"]}

    ev("openProject(3, 'brief')")
    wait_frame_ready("zhixingStage", "ZhixingStage")
    time.sleep(0.9)

    intro_text = frame_ev("document.body.innerText")
    for must in (
        "汽车安全保障技术发展趋势——最新汽车主动安全技术概述",
        "总结最新电动汽车 ADAS 智驾技术组成及原理",
        "绘制一张思维导图",
        "必须附上参考资料",
        "能够体现学生对最新文献或报告的阅读、提炼观点能力",
        "采用思维导图进行结构化思维能力",
        "紧密围绕课堂内容进行课外拓展深度调研的能力",
    ):
        assert must in intro_text, f"Missing '{must}' in intro: {intro_text[:500]}"
    assert "宣传语" not in intro_text and "辐射" not in intro_text, "Old v5 text leaked into intro!"
    report["checks"]["introScroll"] = {"allProject3SpecPresent": True, "zeroOldCopy": True}
    check_overflow("intro-1305", 1305, 863)
    shot("01-intro-mission-1305")

    set_vp(1500, 863)
    check_overflow("intro-1500", 1500, 863)
    shot("02-intro-mission-1500")

    set_vp(390, 844, mobile=True)
    check_overflow("intro-390", 390, 844)
    shot("03-intro-mission-390")
    set_vp(1305, 863)

    # 2. 一·资质门槛 (5 real ch3 questions, wrong first submit -> dual buttons + zero spoiler)
    frame_ev("document.querySelector('#acceptOrderBtn').click(); true")
    time.sleep(0.55)

    ch3_answers = ev("JSON.stringify(DAOAN_GATE_QUIZ_BANK.getChapter(3).questions.map(q=>q.answer))")
    assert len(ch3_answers) == 5, ch3_answers
    wrong_q2 = "A" if ch3_answers[1] != "A" else "B"

    for i, ans in enumerate(ch3_answers):
        pick = wrong_q2 if i == 1 else ans
        frame_ev(f"document.querySelector('[data-action=\"gateJump\"][data-idx=\"{i}\"]').click(); true")
        time.sleep(0.06)
        frame_ev(f"document.querySelector('[data-action=\"gatePick\"][data-idx=\"{i}\"][data-key=\"{pick}\"]').click(); true")
        time.sleep(0.06)

    frame_ev("document.querySelector('#gateSubmitBtn').click(); true")
    time.sleep(0.5)

    fail_state = frame_ev(
        "(()=>{"
        "const card = document.querySelector('.gate-card');"
        "const txt = card ? card.innerText : '';"
        "const retryBtn = document.querySelector('#gateSubmitBtn');"
        "const bypassBtn = document.querySelector('#gateBypassBtn');"
        "const hintBox = document.querySelector('.gate-hint-box');"
        "const r1 = retryBtn ? retryBtn.getBoundingClientRect() : null;"
        "const r2 = bypassBtn ? bypassBtn.getBoundingClientRect() : null;"
        "const snap = ZhixingStage.snapshot();"
        "return {"
        "  scene: snap.scene,"
        "  questionCount: snap.questionCount,"
        "  gatePassed: snap.gatePassed,"
        "  gateBypassed: snap.gateBypassed,"
        "  wrongIndices: snap.gate.wrongIndices,"
        "  hasHint: !!hintBox,"
        "  retryText: retryBtn ? retryBtn.innerText.trim() : '',"
        "  bypassText: bypassBtn ? bypassBtn.innerText.trim() : '',"
        "  retryInView: !!(r1 && r1.top >= 0 && r1.bottom <= innerHeight + 2),"
        "  bypassInView: !!(r2 && r2.top >= 0 && r2.bottom <= innerHeight + 2),"
        "  zeroSpoiler: !txt.includes('标准答案') && !txt.includes('权威解析') && !txt.includes('答案：')"
        "};"
        "})()"
    )
    assert fail_state["scene"] == "gate" and fail_state["questionCount"] == 5, fail_state
    assert fail_state["gatePassed"] is False and fail_state["wrongIndices"] == [1], fail_state
    assert fail_state["hasHint"] is True and fail_state["zeroSpoiler"] is True, fail_state
    assert "重新作答 · 解锁老猴子" in fail_state["retryText"] and "暂不解锁 AI，直接进入上传页" in fail_state["bypassText"], fail_state
    assert fail_state["retryInView"] is True and fail_state["bypassInView"] is True, fail_state
    report["checks"]["gateWrongDualButtons"] = fail_state
    check_overflow("gate-wrong-1305", 1305, 863)
    shot("04-gate-wrong-dual-buttons-1305")

    set_vp(390, 844, mobile=True)
    check_overflow("gate-wrong-390", 390, 844)
    shot("05-gate-wrong-390")
    set_vp(1305, 863)

    # 3. Bypass to 二·思维导图呈卷 + 3-end copper lock + upload + lightbox + reload persistence
    frame_ev("document.querySelector('#gateBypassBtn').click(); true")
    time.sleep(0.55)

    lock_check = ev(
        "JSON.stringify({"
        "ch3GateLocked: DaoanCh3.isGateLocked(),"
        "ch3GateBypassed: DaoanCh3.isGateBypassed(),"
        "monkeyGateLocked: DaoanMonkeyAgent.isGateLocked(),"
        "packGateLocked: DaoanChapterPack.getState().gateLocked,"
        "packOpenFaqi: DaoanChapterPack.openTool('faqi')"
        "})"
    )
    assert lock_check["ch3GateLocked"] is True and lock_check["ch3GateBypassed"] is True, lock_check
    assert lock_check["monkeyGateLocked"] is True and lock_check["packGateLocked"] is True and lock_check["packOpenFaqi"] is False, lock_check

    # Check topbar faqi copper lock too
    ev("openView('home'); openView('faqi')")
    time.sleep(0.45)
    topbar_faqi = ev(
        "JSON.stringify({"
        "navLocked: document.querySelector('.nav-tab[data-tab=\"faqi\"]')?.classList.contains('is-gate-locked'),"
        "btnText: document.querySelector('#faqiGateRetestBtn')?.innerText?.trim() || ''"
        "})"
    )
    assert topbar_faqi["navLocked"] is True and "去补考资质门槛（解锁老猴子）" in topbar_faqi["btnText"], topbar_faqi
    report["checks"]["threeEndCopperLock"] = {**lock_check, "topbarFaqiLocked": topbar_faqi}
    shot("06-topbar-faqi-copper-locked-1305")

    # Return to Chapter 3 upload workbench
    ev("openProject(3, 'upload')")
    time.sleep(0.55)

    # Verify floating monkey copper lock popover
    frame_ev("document.querySelector('#monkeyFloatBtn').click(); true")
    time.sleep(0.35)
    monkey_pop = frame_ev(
        "(()=>({"
        "btnLocked: document.querySelector('#monkeyFloatBtn')?.classList.contains('isGateLocked'),"
        "hasPopover: !!document.querySelector('#monkeyGatePopover'),"
        "retestText: document.querySelector('#mgpRetestBtn')?.innerText?.trim() || ''"
        "}))()"
    )
    assert monkey_pop["btnLocked"] is True and monkey_pop["hasPopover"] is True and "去补考资质门槛" in monkey_pop["retestText"], monkey_pop
    shot("07-upload-monkey-copper-popover-1305")
    frame_ev("document.querySelector('#mgpCloseBtn').click(); true")
    time.sleep(0.2)

    # Real file upload (overall mindmap PNG + 2 detail PNGs) via DataTransfer -> input change
    upload_ok = frame_ev(
        "(()=>{"
        "function makePngFile(name, title, color) {"
        "  const c = document.createElement('canvas'); c.width = 960; c.height = 540;"
        "  const ctx = c.getContext('2d'); ctx.fillStyle = '#faf5ea'; ctx.fillRect(0,0,960,540);"
        "  ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.strokeRect(20,20,920,500);"
        "  ctx.fillStyle = '#1a120a'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';"
        "  ctx.fillText(title, 480, 120);"
        "  ctx.fillStyle = color; ctx.fillRect(140, 210, 200, 110); ctx.fillRect(380, 210, 200, 110); ctx.fillRect(620, 210, 200, 110);"
        "  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';"
        "  ctx.fillText('感知层传感器', 240, 272); ctx.fillText('决策规划算法', 480, 272); ctx.fillText('线控执行干预', 720, 272);"
        "  const bin = atob(c.toDataURL('image/png').split(',')[1]);"
        "  const arr = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);"
        "  return new File([arr], name, {type: 'image/png'});"
        "}"
        "const dt1 = new DataTransfer(); dt1.items.add(makePngFile('电动汽车ADAS总体思维导图.png', '电动汽车 ADAS 智驾技术组成与车企路线总览', '#8f2c1f'));"
        "const inp1 = document.getElementById('mainMapInput'); inp1.files = dt1.files; inp1.dispatchEvent(new Event('change', {bubbles:true}));"
        "const dt2 = new DataTransfer();"
        "dt2.items.add(makePngFile('细节图1_感知传感器融合.png', '细节图一：毫米波/激光雷达/摄像头感知融合', '#2b5e4f'));"
        "dt2.items.add(makePngFile('细节图2_车企端到端路线对比.png', '细节图二：国内主流车企端到端与VLA技术进程', '#7c561f'));"
        "const inp2 = document.getElementById('detailMapsInput'); inp2.files = dt2.files; inp2.dispatchEvent(new Event('change', {bubbles:true}));"
        "return true;"
        "})()"
    )
    assert upload_ok is True
    time.sleep(0.9)

    # Add 2 structured references + bulk note + reflection
    frame_ev(
        "(()=>{"
        "document.getElementById('refTypeSelect').value='技术白皮书 / 标准';"
        "document.getElementById('refTitleInput').value='GB/T 40429—2021《汽车驾驶自动化分级》与 GB/T 39901—2021 AEBS 性能要求';"
        "document.getElementById('refUrlInput').value='https://openstd.samr.gov.cn';"
        "document.getElementById('addRefBtn').click();"
        "return true;"
        "})()"
    )
    time.sleep(0.25)
    frame_ev(
        "(()=>{"
        "document.getElementById('refTypeSelect').value='国内外报告';"
        "document.getElementById('refTitleInput').value='中国电动汽车百人会《2025—2026 智能网联新能源汽车高阶智驾技术路线演进报告》';"
        "document.getElementById('refUrlInput').value='https://www.chinaev100.com';"
        "document.getElementById('addRefBtn').click();"
        "return true;"
        "})()"
    )
    time.sleep(0.25)
    frame_ev(
        "(()=>{"
        "const bulk = document.getElementById('refBulkTextarea');"
        "bulk.value = '3. IEEE T-ITS 2025 End-to-End Autonomous Driving Survey (https://ieeexplore.ieee.org)';"
        "bulk.dispatchEvent(new Event('input', {bubbles:true}));"
        "const refl = document.getElementById('reflectionInput');"
        "refl.value = '本次独立调研精读了 GB/T 40429—2021、GB/T 39901—2021 及 2025—2026 国内车企智驾报告，系统梳理了 ADAS 感知-决策-执行三层组成、端到端与 VLA 路线演进及 AEB 核心触发原理，通过整体导图加两张细节图完成了结构化呈现。';"
        "refl.dispatchEvent(new Event('input', {bubbles:true}));"
        "return true;"
        "})()"
    )
    time.sleep(0.4)

    upload_state = frame_ev(
        "(()=>{"
        "const img = document.querySelector('.main-thumb-img');"
        "const details = document.querySelectorAll('.detail-card img');"
        "const sn = ZhixingStage.snapshot();"
        "return {"
        "  mainName: sn.mainMap?.name || '',"
        "  mainImgOk: !!(img && img.complete && img.naturalWidth > 0),"
        "  detailCount: sn.detailMaps.length,"
        "  detailImgsOk: details.length === 2 && Array.from(details).every(d => d.complete && d.naturalWidth > 0),"
        "  refCount: sn.references.length,"
        "  bulkLen: sn.referenceText.length,"
        "  reflLen: sn.reflection.length"
        "};"
        "})()"
    )
    assert upload_state["mainImgOk"] is True and upload_state["detailCount"] == 2 and upload_state["detailImgsOk"] is True, upload_state
    assert upload_state["refCount"] == 2 and upload_state["reflLen"] >= 30, upload_state
    report["checks"]["uploadPreview"] = upload_state

    # Test lightbox zoom preview
    frame_ev("document.querySelector('.main-thumb-btn').click(); true")
    time.sleep(0.4)
    lb_ok = frame_ev("!!(document.querySelector('#imgPreviewModal img')?.complete)")
    assert lb_ok is True
    shot("08-upload-lightbox-preview-1305")
    frame_ev("document.querySelector('.lightbox-close').click(); true")
    time.sleep(0.25)

    check_overflow("upload-1305", 1305, 863)
    shot("09-upload-workbench-1305")

    set_vp(1500, 863)
    check_overflow("upload-1500", 1500, 863)
    shot("10-upload-workbench-1500")

    set_vp(390, 844, mobile=True)
    check_overflow("upload-390", 390, 844)
    shot("11-upload-workbench-390")
    set_vp(1305, 863)

    # Reload test: must stay on upload (not kick back to gate) AND preserve all uploads/refs/reflection!
    call("reload")
    time.sleep(1.3)
    set_vp(1305, 863)
    wait_frame_ready("zhixingStage", "ZhixingStage")
    time.sleep(0.5)
    after_reload = frame_ev(
        "(()=>{"
        "const sn = ZhixingStage.snapshot();"
        "return {"
        "  scene: sn.scene,"
        "  gatePassed: sn.gatePassed,"
        "  gateBypassed: sn.gateBypassed,"
        "  mainName: sn.mainMap?.name || '',"
        "  detailCount: sn.detailMaps.length,"
        "  refCount: sn.references.length,"
        "  bulkLen: sn.referenceText.length,"
        "  reflLen: sn.reflection.length,"
        "  monkeyLocked: ZhixingStage.monkey.isGateLocked()"
        "};"
        "})()"
    )
    assert after_reload["scene"] == "upload" and after_reload["gateBypassed"] is True and after_reload["monkeyLocked"] is True, after_reload
    assert after_reload["mainName"] == "电动汽车ADAS总体思维导图.png" and after_reload["detailCount"] == 2 and after_reload["refCount"] == 2, after_reload
    report["checks"]["reloadPersistenceBypassed"] = after_reload

    # 4. Click copper-locked Old Monkey -> retest -> pass all 5 -> unlock 3-end -> return to upload -> live DeepSeek
    frame_ev("document.querySelector('#monkeyFloatBtn').click(); true")
    time.sleep(0.3)
    frame_ev("document.querySelector('#mgpRetestBtn').click(); true")
    time.sleep(0.5)

    retest_snap = frame_ev("ZhixingStage.snapshot()")
    assert retest_snap["scene"] == "gate" and retest_snap["gate"]["returnScene"] == "upload", retest_snap

    # Fix Q2 to right answer and submit
    right_q2 = ch3_answers[1]
    frame_ev(f"document.querySelector('[data-action=\"gateJump\"][data-idx=\"1\"]').click(); true")
    time.sleep(0.1)
    frame_ev(f"document.querySelector('[data-action=\"gatePick\"][data-idx=\"1\"][data-key=\"{right_q2}\"]').click(); true")
    time.sleep(0.1)
    frame_ev("document.querySelector('#gateSubmitBtn').click(); true")
    time.sleep(0.6)

    pass_state = frame_ev(
        "(()=>{"
        "const sn = ZhixingStage.snapshot();"
        "return {"
        "  gatePassed: sn.gatePassed,"
        "  gateBypassed: sn.gateBypassed,"
        "  returnScene: sn.gate.returnScene,"
        "  returnBtnText: document.querySelector('#gateReturnAfterPassBtn')?.innerText?.trim() || '',"
        "  monkeyLocked: ZhixingStage.monkey.isGateLocked()"
        "};"
        "})()"
    )
    host_unlocked = ev(
        "JSON.stringify({"
        "ch3Locked: DaoanCh3.isGateLocked(),"
        "packLocked: DaoanChapterPack.getState().gateLocked,"
        "monkeyLocked: DaoanMonkeyAgent.isGateLocked()"
        "})"
    )
    assert pass_state["gatePassed"] is True and pass_state["monkeyLocked"] is False and "返回上传页继续" in pass_state["returnBtnText"], pass_state
    assert host_unlocked["ch3Locked"] is False and host_unlocked["packLocked"] is False and host_unlocked["monkeyLocked"] is False, host_unlocked
    report["checks"]["gateRetestPassUnlock"] = {**pass_state, **host_unlocked}
    shot("12-gate-passed-unlocked-1305")

    # Click 返回上传页继续 and verify 100% data preserved
    frame_ev("document.querySelector('#gateReturnAfterPassBtn').click(); true")
    time.sleep(0.5)
    after_return = frame_ev(
        "(()=>{"
        "const sn = ZhixingStage.snapshot();"
        "return {scene: sn.scene, mainName: sn.mainMap?.name || '', detailCount: sn.detailMaps.length, refCount: sn.references.length, reflLen: sn.reflection.length, monkeyLocked: ZhixingStage.monkey.isGateLocked()};"
        "})()"
    )
    assert after_return["scene"] == "upload" and after_return["mainName"] == "电动汽车ADAS总体思维导图.png" and after_return["detailCount"] == 2 and after_return["refCount"] == 2 and after_return["monkeyLocked"] is False, after_return
    report["checks"]["returnUploadPreserved"] = after_return

    # Open unlocked floating Old Monkey drawer, inspect empty quick prompts, then ask real DeepSeek ADAS question
    frame_ev("document.querySelector('#monkeyFloatBtn').click(); true")
    time.sleep(0.45)
    empty_drawer = frame_ev(
        "(()=>{"
        "const box = document.querySelector('[data-quick-prompts-box]');"
        "const chips = Array.from(document.querySelectorAll('.mfQuickChip')).map(b=>b.innerText.trim());"
        "return {hasBox: !!box, chips, drawerW: document.querySelector('#monkeyFloatDrawer')?.getBoundingClientRect().width || 0};"
        "})()"
    )
    assert empty_drawer["hasBox"] is True and len(empty_drawer["chips"]) >= 3 and any("ADAS" in c for c in empty_drawer["chips"]), empty_drawer
    assert empty_drawer["drawerW"] >= 440, empty_drawer
    shot("13-monkey-drawer-empty-adas-1305")

    # Click first ADAS quick prompt -> triggers live DeepSeek
    frame_ev("document.querySelector('[data-mf-quick=\"0\"]').click(); true")
    reply_st = wait_monkey_reply(2, timeout_sec=50)
    time.sleep(0.5)
    after_chat = frame_ev(
        "(()=>{"
        "return {"
        "  quickBoxStillPresent: !!document.querySelector('[data-quick-prompts-box]'),"
        "  msgCount: document.querySelectorAll('.mfMsg').length"
        "};"
        "})()"
    )
    assert reply_st["last"].get("provider") == "deepseek", reply_st
    assert after_chat["quickBoxStillPresent"] is False and after_chat["msgCount"] >= 2, after_chat
    report["checks"]["liveDeepSeekAdas"] = {
        "provider": reply_st["last"].get("provider"),
        "model": reply_st["last"].get("model"),
        "latencyMs": reply_st["last"].get("latencyMs"),
        "replyPreview": str(reply_st["last"].get("text", ""))[:160],
        "quickPromptsHiddenAfterChat": True,
    }
    shot("14-monkey-drawer-deepseek-reply-1305")

    # Close drawer, verify Pack Faqi shares the exact same ADAS conversation!
    frame_ev("document.querySelector('#mfCloseBtn').click(); true")
    time.sleep(0.3)
    pack_sync = ev(
        "(()=>{const opened = DaoanChapterPack.openTool('faqi'); const msgs = document.querySelectorAll('#faqiBody .faqi-msg').length; DaoanChapterPack.closeTool({focus:false}); return {opened, msgs};})()"
    )
    assert pack_sync["opened"] is True and pack_sync["msgs"] >= 2, pack_sync
    report["checks"]["packFaqiSync"] = pack_sync

    # 5. Seal submission -> 终·回顾长卷
    frame_ev("document.querySelector('#submitSealBtn').click(); true")
    time.sleep(0.7)

    review_state = frame_ev(
        "(()=>{"
        "const sn = ZhixingStage.snapshot();"
        "const img = document.querySelector('.rv-img-frame img');"
        "const quizItems = document.querySelectorAll('.rv-quiz-item');"
        "const txt = document.body.innerText;"
        "return {"
        "  scene: sn.scene,"
        "  submitted: !!sn.submission,"
        "  mainImgOk: !!(img && img.complete && img.naturalWidth > 0),"
        "  detailCards: document.querySelectorAll('.rv-detail-card').length,"
        "  quizExplanationCount: quizItems.length,"
        "  hasStdAnswer: txt.includes('标准答案：') && txt.includes('权威解析：'),"
        "  hasNextBtn: !!document.querySelector('#nextChapterBtn')"
        "};"
        "})()"
    )
    ch4_status = ev("JSON.stringify({ch3Status: getChapter(3).status, ch4Status: getChapter(4).status})")
    assert review_state["scene"] == "end" and review_state["submitted"] is True and review_state["mainImgOk"] is True, review_state
    assert review_state["detailCards"] == 2 and review_state["quizExplanationCount"] == 5 and review_state["hasStdAnswer"] is True, review_state
    assert ch4_status["ch3Status"] == "completed" and ch4_status["ch4Status"] == "unlocked", ch4_status
    report["checks"]["reviewScrollAndUnlockCh4"] = {**review_state, **ch4_status}

    check_overflow("review-1305", 1305, 863)
    shot("15-review-scroll-top-1305")
    frame_ev("window.scrollTo(0, document.body.scrollHeight); true")
    time.sleep(0.35)
    shot("16-review-scroll-quiz-explanations-1305")
    frame_ev("window.scrollTo(0, 0); true")

    set_vp(1500, 863)
    check_overflow("review-1500", 1500, 863)
    shot("17-review-scroll-1500")

    set_vp(390, 844, mobile=True)
    check_overflow("review-390", 390, 844)
    shot("18-review-scroll-390")
    set_vp(1305, 863)

    # 6a. Legacy v5 save smooth compatibility test
    ev(
        "(()=>{localStorage.setItem(DaoanCh3.storageKey(), JSON.stringify({"
        "schemaVersion: 5, scene: 2, qualPassed: false, reflection: '旧版卷三反思平滑兼容校验'"
        "})); location.replace('student.html?chapter=3');})()"
    )
    time.sleep(1.2)
    set_vp(1305, 863)
    wait_frame_ready("zhixingStage", "ZhixingStage")
    legacy_snap = frame_ev("ZhixingStage.snapshot()")
    assert legacy_snap["schemaVersion"] == 6 and legacy_snap["scene"] == "intro" and legacy_snap["reflection"] == "旧版卷三反思平滑兼容校验", legacy_snap
    report["checks"]["legacyV5Compat"] = {"migratedSchema": legacy_snap["schemaVersion"], "preservedReflection": True}

    # Clean up legacy test save and spot-check Chapter 1 unaffected
    ev("(()=>{localStorage.removeItem(DaoanCh3.storageKey()); openProject(1, 'brief');})()")
    wait_frame_ready("guanlanStage", "GuanlanStage")
    time.sleep(0.7)
    ch1_spot = frame_ev("(()=>({scene: GuanlanStage.snapshot().scene, hasTitle: document.body.innerText.includes('五洲观澜')}))()", frame_id="guanlanStage")
    assert ch1_spot["hasTitle"] is True, ch1_spot
    report["checks"]["chapter1SpotCheck"] = ch1_spot
    shot("19-ch1-spotcheck-1305")

    # Check console errors (0 JS errors)
    cons = call("console", "--limit", "100")
    entries = cons.get("entries") or cons.get("messages") or []
    js_errors = [e for e in entries if str(e.get("level", "")).lower() in ("error", "pageerror") or e.get("type") == "error"]
    report["checks"]["consoleErrorCount"] = len(js_errors)
    report["checks"]["consoleErrors"] = js_errors
    assert len(js_errors) == 0, f"JS console errors found: {js_errors}"

    # Final 8906 health check
    st_final, _, _ = http_json("GET", "/platform-v2/student.html")
    assert st_final == 200
    report["checks"]["final8906HttpStatus"] = st_final

    (OUT / "qa-results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("  [ALL PASSED] Wrote", OUT / "qa-results.json")


if __name__ == "__main__":
    main()
