#!/usr/bin/env python3
"""Comprehensive Orca built-in browser E2E & visual QA for Chapter 1:
- Gate bypass dual-path + returnScene retest + 3-end copper lock + real DeepSeek unlock
- Prominent 5000-word final assignment requirements in Mission Scroll & Act 5 Report Upload
- Zero China/神州待定 placeholders anywhere in Chapter 1 (pure 43 attachment countries)
- Full 10-page readability & layout verification across 1305x863, 1500x863, 390x844
- Reload persistence, legacy save compat, meditation 403, console 0 errors, 8906 HTTP 200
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
OUT = ROOT / "docs/design/chapter-one/gate-bypass-2026-12-16"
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
    assert st_status == 200 and status_obj.get("configured") is True
    res["apiStatus"] = status_obj

    st_gate, _, raw_gate = http_json("POST", "/api/ai/invoke", {"message": "测试门槛锁定", "gateLocked": True})
    obj_gate = json.loads(raw_gate.decode("utf-8"))
    assert st_gate == 403 and obj_gate.get("error") == "GATE_LOCKED", (st_gate, obj_gate)
    res["gateLockedApi403"] = {"httpStatus": st_gate, **obj_gate}

    st_noai, _, raw_noai = http_json("POST", "/api/ai/invoke", {"message": "测试打坐锁定", "noAiActive": True})
    obj_noai = json.loads(raw_noai.decode("utf-8"))
    assert st_noai == 403 and obj_noai.get("error") == "NO_AI_LOCKED", (st_noai, obj_noai)
    res["noAiApi403"] = {"httpStatus": st_noai, **obj_noai}
    return res


def assert_no_china_placeholder(text, where):
    for bad in ("神州", "国内对照待定", "中国暂待定", "待补国内官方原表"):
        assert bad not in text, f"Found banned placeholder '{bad}' in {where}: {text[:300]}"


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

    def frame_ev(js):
        wrapped = f"JSON.stringify(document.getElementById('guanlanStage').contentWindow.eval({json.dumps(js)}))"
        return ev(wrapped)

    def set_vp(w, h, mobile=False):
        cmd = ["viewport", "--width", str(w), "--height", str(h)]
        if mobile:
            cmd.append("--mobile")
        call(*cmd)
        time.sleep(0.4)

    def shot(name, delay=0.45):
        time.sleep(delay)
        target = OUT / f"{name}.png"
        shutil.copyfile(call("screenshot")["path"], target)
        report["screenshots"].append(target.name)
        print(f"  [shot] {target.name}")
        return target.name

    def check_overflow(label, w, h, check_frame=True):
        if check_frame:
            m = ev(
                "JSON.stringify({"
                "hostW: innerWidth, hostH: innerHeight, hostScrollW: document.documentElement.scrollWidth,"
                "frameW: guanlanStage.contentWindow.innerWidth,"
                "frameScrollW: guanlanStage.contentDocument.documentElement.scrollWidth"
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

    def wait_frame_ready(timeout_sec=15):
        deadline = time.time() + timeout_sec
        while time.time() < deadline:
            ok = ev(
                "JSON.stringify(!!(document.getElementById('guanlanStage') && "
                "document.getElementById('guanlanStage').contentWindow && "
                "document.getElementById('guanlanStage').contentWindow.GuanlanStage))"
            )
            if ok is True:
                return
            time.sleep(0.25)
        raise TimeoutError("Timed out waiting for guanlanStage iframe")

    def wait_monkey_reply(expected_min_msgs, timeout_sec=45):
        deadline = time.time() + timeout_sec
        while time.time() < deadline:
            st = ev(
                "JSON.stringify({isPending: DaoanMonkeyAgent.getState().isPending, "
                "count: DaoanMonkeyAgent.getState().messages.length, "
                "last: DaoanMonkeyAgent.getState().messages.at(-1) || null})"
            )
            if (not st["isPending"]) and st["count"] >= expected_min_msgs and st["last"] and st["last"].get("role") == "assistant":
                return st
            time.sleep(0.45)
        raise TimeoutError("Timed out waiting for DeepSeek reply")

    call("capture", "start")
    set_vp(1305, 863)
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(0.9)

    cur_url = ev("JSON.stringify(location.href)")
    if "student-login.html" in str(cur_url):
        ev(
            "(()=>{localStorage.setItem('daoan_student_session', JSON.stringify({"
            "account:'20240108', name:'林致远', className:'交通工程 2024-1 班', rank:'猴子猴孙（二阶）', loginAt: Date.now()"
            "})); location.replace('student.html');})()"
        )
        time.sleep(1.0)

    # Clean start
    ev("(()=>{localStorage.removeItem(DaoanCh1.storageKey()); DaoanMonkeyAgent.clear(); location.reload();})()")
    time.sleep(1.0)
    set_vp(1305, 863)

    # Open Chapter 1 Mission Scroll (序·任务书)
    ev("openProject(1, 'brief')")
    wait_frame_ready()
    time.sleep(0.85)

    mission_text = frame_ev("document.body.innerText")
    assert "5000 字" in mission_text and "图文并茂" in mission_text and "可以借助 AI" in mission_text, mission_text[:400]
    assert "中国（国内）的交通事故数据请自行检索权威资料" in mission_text, mission_text[:400]
    assert_no_china_placeholder(mission_text, "mission_scroll")
    report["checks"]["missionScrollBrief"] = {"has5000Words": True, "hasDomesticHint": True, "zeroChinaPlaceholder": True}
    check_overflow("mission-1305", 1305, 863, check_frame=True)
    shot("01-mission-scroll-5000words-1305")

    set_vp(1500, 863)
    check_overflow("mission-1500", 1500, 863, check_frame=True)
    shot("18-mission-scroll-1500")

    set_vp(390, 844, mobile=True)
    check_overflow("mission-390", 390, 844, check_frame=True)
    shot("20-mission-scroll-390")
    set_vp(1305, 863)

    # Enter Gate Quiz
    frame_ev("document.querySelector('#acceptOrderBtn').click(); true")
    time.sleep(0.75)

    ch1_answers = ev("JSON.stringify(DAOAN_GATE_QUIZ_BANK.getChapter(1).questions.map(q=>q.answer))")
    assert len(ch1_answers) == 5
    wrong_q2 = "A" if ch1_answers[1] != "A" else "C"

    for i, ans in enumerate(ch1_answers):
        pick = wrong_q2 if i == 1 else ans
        frame_ev(f"document.querySelector('[data-a=\"gateJump-{i}\"]').click(); true")
        time.sleep(0.08)
        frame_ev(f"document.querySelector('[data-a=\"gatePick-{i}_{pick}\"]').click(); true")
        time.sleep(0.08)

    # Submit first attempt (Q2 wrong)
    frame_ev("document.querySelector('#gateSubmitBtn').click(); true")
    time.sleep(0.5)

    fail_state = frame_ev(
        "(()=>{"
        "const card = document.querySelector('.gateCard');"
        "const txt = card ? card.innerText : '';"
        "const retryBtn = document.querySelector('#gateSubmitBtn');"
        "const bypassBtn = document.querySelector('#gateBypassBtn');"
        "const hintBox = document.querySelector('.gateHintBox');"
        "const r1 = retryBtn ? retryBtn.getBoundingClientRect() : null;"
        "const r2 = bypassBtn ? bypassBtn.getBoundingClientRect() : null;"
        "const snap = GuanlanStage.snapshot();"
        "return {"
        "  scene: snap.scene,"
        "  gateAttempted: snap.gateAttempted,"
        "  gateBypassed: snap.gateBypassed,"
        "  gatePassed: snap.gatePassed,"
        "  wrongIndices: snap.gate.wrongIndices,"
        "  hasHint: !!hintBox,"
        "  retryText: retryBtn ? retryBtn.innerText.trim() : '',"
        "  bypassText: bypassBtn ? bypassBtn.innerText.trim() : '',"
        "  retryInView: !!(r1 && r1.top >= 0 && r1.bottom <= innerHeight + 2),"
        "  bypassInView: !!(r2 && r2.top >= 0 && r2.bottom <= innerHeight + 2),"
        "  hasNoSpoilerAns: !txt.includes('标准答案') && !txt.includes('答案：') && !txt.includes('解析：')"
        "};"
        "})()"
    )
    assert fail_state["scene"] == "gate" and fail_state["gateAttempted"] is True and fail_state["gateBypassed"] is False and fail_state["gatePassed"] is False, fail_state
    assert fail_state["hasHint"] is True and fail_state["hasNoSpoilerAns"] is True, fail_state
    assert "重新作答 · 解锁老猴子" in fail_state["retryText"] and "暂不解锁 AI，直接入关" in fail_state["bypassText"], fail_state
    assert fail_state["retryInView"] is True and fail_state["bypassInView"] is True, fail_state
    report["checks"]["firstFailDualPath"] = fail_state
    check_overflow("gate-fail-1305", 1305, 863, check_frame=True)
    shot("02-gate-fail-dual-buttons-1305")

    set_vp(1500, 863)
    check_overflow("gate-fail-1500", 1500, 863, check_frame=True)
    shot("03-gate-fail-dual-buttons-1500")

    set_vp(390, 844, mobile=True)
    check_overflow("gate-fail-390", 390, 844, check_frame=True)
    shot("04-gate-fail-dual-buttons-390")
    set_vp(1305, 863)

    # Click '暂不解锁 AI，直接入关' -> Draw
    frame_ev("document.querySelector('#gateBypassBtn').click(); true")
    time.sleep(0.8)
    after_bypass = frame_ev(
        "(()=>{const sn=GuanlanStage.snapshot(); return {scene:sn.scene, gateAttempted:sn.gateAttempted, gateBypassed:sn.gateBypassed, gatePassed:sn.gatePassed};})()"
    )
    host_after_bypass = ev("JSON.stringify({isGateLocked: DaoanCh1.isGateLocked(), isGateBypassed: DaoanCh1.isGateBypassed(), isGatePassed: DaoanCh1.isGatePassed(), monkeyLocked: DaoanMonkeyAgent.isGateLocked()})")
    assert after_bypass["scene"] == "draw" and after_bypass["gateBypassed"] is True and after_bypass["gatePassed"] is False, after_bypass
    assert host_after_bypass["isGateLocked"] is True and host_after_bypass["monkeyLocked"] is True, host_after_bypass
    report["checks"]["afterBypassState"] = {**after_bypass, **host_after_bypass}
    shot("05-bypass-draw-locked-1305")

    # Pick Germany & enter Act 1 (一·译云)
    frame_ev("document.querySelector('[data-a=\"togglePicker\"]').click(); true")
    time.sleep(0.35)
    frame_ev("document.querySelector('[data-a=\"pickCountry-de\"]').click(); true")
    time.sleep(1.3)
    frame_ev("document.querySelector('[data-a=\"read\"]').click(); true")
    time.sleep(0.9)

    # Verify chapter-pack Faqi locked & popup retest button
    in_proof_lock = ev(
        "JSON.stringify({"
        "isGateLocked: DaoanCh1.isGateLocked(),"
        "isGateBypassed: DaoanCh1.isGateBypassed(),"
        "isGatePassed: DaoanCh1.isGatePassed(),"
        "monkeyGateLocked: DaoanMonkeyAgent.isGateLocked(),"
        "packGateLocked: DaoanChapterPack.getState().gateLocked,"
        "packOpenFaqiResult: DaoanChapterPack.openTool('faqi')"
        "})"
    )
    assert in_proof_lock["isGateLocked"] is True and in_proof_lock["packOpenFaqiResult"] is False, in_proof_lock
    pack_notice = ev(
        "JSON.stringify({"
        "visible: document.querySelector('.dcp-notice')?.classList.contains('is-visible'),"
        "hasAction: document.querySelector('.dcp-notice')?.classList.contains('has-action'),"
        "btnText: document.querySelector('.dcp-notice-action')?.innerText?.trim() || ''"
        "})"
    )
    assert pack_notice["visible"] is True and "去补考资质门槛（解锁老猴子）" in pack_notice["btnText"], pack_notice
    report["checks"]["inProofLockedAndPackPopup"] = {**in_proof_lock, "packNotice": pack_notice}
    shot("06-proof-pack-faqi-locked-popup-1305")
    ev("document.querySelector('.dcp-notice-close')?.click()")
    time.sleep(0.2)

    # Enter student notes in Act 1
    NOTE_START = "2013年 3,339人"
    NOTE_END = "2022年 2,788人"
    NOTE_SCOPE = "德国 BASt 采用事故后 30 日内死亡口径（Getötete），2023 上半年为暂定值。"
    NOTE_FEAT = "城外普通公路（Außerorts）致死占比最高，高龄骑行与行人风险突出。"
    frame_ev(
        f"(()=>{{const set=(k,v)=>{{const el=document.querySelector('[data-pnote=\"'+k+'\"]'); el.value=v; el.dispatchEvent(new Event('input',{{bubbles:true}}));}};"
        f"set('trendStart',{json.dumps(NOTE_START)});"
        f"set('trendEnd',{json.dumps(NOTE_END)});"
        f"document.querySelector('[data-a=\"trendDir-down\"]').click();"
        f"set('scopeNote',{json.dumps(NOTE_SCOPE)});"
        f"set('featuresNote',{json.dumps(NOTE_FEAT)});"
        f"return true;}})()"
    )
    time.sleep(0.3)
    frame_ev("document.querySelector('#monkeyFloatBtn').click(); true")
    time.sleep(0.35)
    monkey_pop = frame_ev(
        "(()=>({"
        "isLockedClass: document.querySelector('#monkeyFloatBtn')?.classList.contains('isGateLocked'),"
        "popOpen: !!document.querySelector('#monkeyGatePopover'),"
        "btnText: document.querySelector('#mgpRetestBtn')?.innerText?.trim() || ''"
        "}))()"
    )
    assert monkey_pop["isLockedClass"] is True and "去补考资质门槛（解锁老猴子）" in monkey_pop["btnText"], monkey_pop
    report["checks"]["monkeyLockedPopover"] = monkey_pop
    check_overflow("proof-notes-monkey-locked-1305", 1305, 863, check_frame=True)
    shot("07-proof-notes-and-locked-monkey-1305")

    # Topbar Faqi locked view (return to Home first, then open topbar Faqi)
    ev("openView('home'); openView('faqi')")
    time.sleep(0.45)
    topbar_faqi = ev(
        "JSON.stringify({"
        "navLocked: document.querySelector('.nav-tab[data-tab=\"faqi\"]')?.classList.contains('is-gate-locked'),"
        "btnText: document.querySelector('#faqiGateRetestBtn')?.innerText?.trim() || ''"
        "})"
    )
    assert topbar_faqi["navLocked"] is True and "去补考资质门槛（解锁老猴子）" in topbar_faqi["btnText"], topbar_faqi
    report["checks"]["topbarFaqiLocked"] = topbar_faqi
    shot("08-topbar-faqi-locked-retest-1305")

    # Reload persistence while bypassed -> MUST stay in Act 1 with notes & AI locked
    call("reload")
    time.sleep(1.0)
    set_vp(1305, 863)
    ev("openProject(1, 'brief')")
    wait_frame_ready()
    time.sleep(0.75)
    after_reload = frame_ev(
        "(()=>{"
        "const sn = GuanlanStage.snapshot(); const pw = sn.proofWork?.de || {};"
        "return {scene:sn.scene, id:sn.id, gateBypassed:sn.gateBypassed, gatePassed:sn.gatePassed, trendStart:pw.trendStart, scopeNote:pw.scopeNote, featuresNote:pw.featuresNote, monkeyLocked:GuanlanMonkey.isGateLocked()};"
        "})()"
    )
    assert after_reload["scene"] == "proof" and after_reload["id"] == "de" and after_reload["gateBypassed"] is True and after_reload["gatePassed"] is False and after_reload["monkeyLocked"] is True, after_reload
    assert after_reload["trendStart"] == NOTE_START and after_reload["scopeNote"] == NOTE_SCOPE and after_reload["featuresNote"] == NOTE_FEAT, after_reload
    report["checks"]["reloadPersistenceWhileBypassed"] = after_reload

    # Click locked monkey -> click retest button -> fail mid-chapter -> verify dual buttons ('重新作答' + '返回刚才环节继续')
    frame_ev("document.querySelector('#monkeyFloatBtn').click(); true")
    time.sleep(0.3)
    frame_ev("document.querySelector('#mgpRetestBtn').click(); true")
    time.sleep(0.75)
    wrong_q2_alt = "C" if ch1_answers[1] != "C" else "D"
    frame_ev("document.querySelector('[data-a=\"gateJump-1\"]').click(); true")
    time.sleep(0.15)
    frame_ev(f"document.querySelector('[data-a=\"gatePick-1_{wrong_q2_alt}\"]').click(); true")
    time.sleep(0.15)
    frame_ev("document.querySelector('#gateSubmitBtn').click(); true")
    time.sleep(0.45)

    retest_fail = frame_ev(
        "(()=>{const sn=GuanlanStage.snapshot(); return {scene:sn.scene, returnScene:sn.gate.returnScene, id:sn.id, retryText:document.querySelector('#gateSubmitBtn')?.innerText?.trim()||'', returnText:document.querySelector('#gateReturnPrevBtn')?.innerText?.trim()||''};})()"
    )
    assert retest_fail["scene"] == "gate" and retest_fail["returnScene"] == "proof" and retest_fail["id"] == "de", retest_fail
    assert "重新作答" in retest_fail["retryText"] and "返回刚才环节继续" in retest_fail["returnText"], retest_fail
    report["checks"]["midChapterRetestFail"] = retest_fail
    shot("09-retest-midchapter-fail-1305")

    # Return to proof, then re-enter gate via topbar jade bead!
    frame_ev("document.querySelector('#gateReturnPrevBtn').click(); true")
    time.sleep(0.7)
    assert frame_ev("GuanlanStage.snapshot().scene") == "proof"
    ev("document.querySelector('.dcp-jade-node[data-step=\"gate\"]').click()")
    time.sleep(0.75)
    assert frame_ev("GuanlanStage.snapshot().scene") == "gate"
    assert frame_ev("GuanlanStage.snapshot().gate.returnScene") == "proof"

    # Now answer Q2 correctly -> 5/5 PASS -> instant unlock!
    frame_ev("document.querySelector('[data-a=\"gateJump-1\"]').click(); true")
    time.sleep(0.15)
    frame_ev(f"document.querySelector('[data-a=\"gatePick-1_{ch1_answers[1]}\"]').click(); true")
    time.sleep(0.15)
    frame_ev("document.querySelector('#gateSubmitBtn').click(); true")
    time.sleep(0.6)

    retest_pass = frame_ev(
        "(()=>{const sn=GuanlanStage.snapshot(); return {gatePassed:sn.gatePassed, gateBypassed:sn.gateBypassed, returnScene:sn.gate.returnScene, returnBtnText:document.querySelector('#gateReturnAfterPassBtn')?.innerText?.trim()||'', monkeyLocked:GuanlanMonkey.isGateLocked()};})()"
    )
    host_unlocked = ev("JSON.stringify({isGateLocked:DaoanCh1.isGateLocked(), packGateLocked:DaoanChapterPack.getState().gateLocked, monkeyLocked:DaoanMonkeyAgent.isGateLocked()})")
    assert retest_pass["gatePassed"] is True and retest_pass["monkeyLocked"] is False and "返回刚才环节继续" in retest_pass["returnBtnText"], retest_pass
    assert host_unlocked["isGateLocked"] is False and host_unlocked["packGateLocked"] is False and host_unlocked["monkeyLocked"] is False, host_unlocked
    report["checks"]["retestPassUnlocked"] = {**retest_pass, **host_unlocked}
    shot("10-retest-passed-return-cta-1305")

    # Return to Act 1 (proof) -> verify notes & country 100% preserved -> test real DeepSeek reply!
    frame_ev("document.querySelector('#gateReturnAfterPassBtn').click(); true")
    time.sleep(0.8)
    returned_proof = frame_ev(
        "(()=>{const sn=GuanlanStage.snapshot(); const pw=sn.proofWork?.de||{}; return {scene:sn.scene, id:sn.id, trendStart:pw.trendStart, trendEnd:pw.trendEnd, trendDir:pw.trendDir, scopeNote:pw.scopeNote, featuresNote:pw.featuresNote, monkeyLocked:GuanlanMonkey.isGateLocked()};})()"
    )
    assert returned_proof["scene"] == "proof" and returned_proof["id"] == "de" and returned_proof["trendStart"] == NOTE_START and returned_proof["scopeNote"] == NOTE_SCOPE and returned_proof["featuresNote"] == NOTE_FEAT and returned_proof["monkeyLocked"] is False, returned_proof
    report["checks"]["returnedToProofWithNotesIntact"] = returned_proof

    frame_ev("document.querySelector('#monkeyFloatBtn').click(); true")
    time.sleep(0.35)
    frame_ev(
        "(()=>{const inp=document.querySelector('#mfInput'); inp.value='请简短解释德国年报里 Getötete 与 Verunglückte 的核心区别（80字内）。'; document.querySelector('#mfForm').requestSubmit(); return true;})()"
    )
    reply_state = wait_monkey_reply(2, timeout_sec=45)
    assert reply_state["last"]["provider"] == "deepseek", reply_state
    drawer_text = frame_ev("document.querySelector('#mfLog')?.innerText || ''")
    assert "**" not in drawer_text
    report["checks"]["realDeepSeekAfterUnlock"] = {
        "provider": reply_state["last"]["provider"],
        "model": reply_state["last"].get("model"),
        "latencyMs": reply_state["last"].get("latencyMs"),
        "zeroRawAsterisks": True,
    }
    shot("11-proof-preserved-deepseek-1305")
    frame_ev("GuanlanMonkey.close(); true")
    time.sleep(0.25)

    # Stamp Proof -> Act 2 (二·归一)
    frame_ev("document.querySelector('#stoneSealBtn').click(); true")
    time.sleep(0.55)
    frame_ev("document.querySelector('#finishProofBtn').click(); true")
    time.sleep(0.8)
    assert frame_ev("GuanlanStage.snapshot().scene") == "scale"
    frame_ev(
        "(()=>{"
        "const set=(sel,v)=>{const el=document.querySelector(sel); if(el){el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));}};"
        "set('[data-snote=\"numInput\"]','3600'); set('[data-snote=\"denInput\"]','81800000'); set('#scaleCalcInput','4.40');"
        "document.querySelector('[data-a=\"pickFactor-x100000\"]')?.click();"
        "document.querySelector('#scaleWeighBtn').click();"
        "return true;"
        "})()"
    )
    time.sleep(0.6)
    sit_btn_rect = frame_ev("document.querySelector('#scaleSitBtn').getBoundingClientRect()")
    assert sit_btn_rect["bottom"] <= 863, sit_btn_rect
    check_overflow("scale-1305", 1305, 863, check_frame=True)
    shot("12-scale-readable-1305")

    # Act 3 (三·打坐五分) -> start meditation -> verify noAiActive & 403 -> quick-skip wait & seal
    frame_ev("document.querySelector('#scaleSitBtn').click(); true")
    time.sleep(0.75)
    frame_ev("document.querySelector('[data-a=\"light\"]').click(); true")
    time.sleep(0.55)
    med_check = ev(
        "JSON.stringify({"
        "noAiActive: state.noAiActive,"
        "monkeyNoAiLocked: DaoanMonkeyAgent.isNoAiLocked(),"
        "packNoAiLock: DaoanChapterPack.getState().noAiLock,"
        "packFaqiDuringSit: DaoanChapterPack.openTool('faqi'),"
        "monkeyRootHidden: document.getElementById('guanlanStage').contentDocument.getElementById('monkeyFloatRoot').hidden"
        "})"
    )
    assert med_check["noAiActive"] is True and med_check["packFaqiDuringSit"] is False and med_check["monkeyRootHidden"] is True, med_check
    report["checks"]["meditationHardIsolation"] = med_check
    shot("13-sit-meditation-1305")

    # Skip 300s timer via demo tool, fill 3 reflection Qs, seal meditation
    frame_ev(
        "(()=>{"
        "const set=(k,v)=>{const el=document.querySelector('[data-note=\"'+k+'\"]'); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};"
        "set('what','德国近十年交通事故死亡人数从2013年3339人降至2022年2788人，整体呈持续下降趋势。');"
        "set('why','严格限速执法、车辆被动与主动安全提升及城外道路防护改善共同作用。');"
        "document.querySelector('[data-a=\"predict-europe\"]').click();"
        "set('reason','北欧及西欧国家长期推行零死亡愿景，每十万人口死亡率处于全球最低梯队。');"
        "return true;"
        "})()"
    )
    time.sleep(0.25)
    ev("DaoanCh1.openTools()")
    time.sleep(0.35)
    frame_ev("document.querySelector('[data-a=\"skip\"]').click(); true")
    time.sleep(0.45)
    frame_ev("document.querySelector('#sealSitBtn').click(); true")
    time.sleep(0.95)

    # Act 4 (四·五洲星图) -> sealSit automatically transitions to atlas! Verify ZERO China placeholders!
    if frame_ev("GuanlanStage.snapshot().scene") != "atlas":
        frame_ev("document.querySelector('#toAtlasBtn')?.click(); true")
        time.sleep(0.85)
    atlas_check = frame_ev(
        "(()=>({"
        "scene: GuanlanStage.snapshot().scene,"
        "chinaSlotCount: document.querySelectorAll('.chinaSlot, .chinaTile, [data-slot=\"cn\"]').length,"
        "pieceCount: document.querySelectorAll('.pieceCard').length,"
        "bodyText: document.body.innerText"
        "}))()"
    )
    assert atlas_check["scene"] == "atlas" and atlas_check["chinaSlotCount"] == 0 and atlas_check["pieceCount"] == 43, {k: v for k, v in atlas_check.items() if k != "bodyText"}
    assert_no_china_placeholder(atlas_check["bodyText"], "atlas")
    report["checks"]["atlasPure43Countries"] = {"chinaSlotCount": 0, "pieceCount": 43}
    # Light up Germany so we can inspect and proceed to rank
    frame_ev("document.querySelector('[data-piece-id=\"de\"]').click(); true")
    time.sleep(0.65)
    check_overflow("atlas-1305", 1305, 863, check_frame=True)
    shot("14-atlas-43countries-no-china-1305")

    # Act 4b (四·破漆揭榜) -> verify ZERO China box!
    frame_ev("document.querySelector('#atlasProceedBtn').click(); true")
    time.sleep(0.8)
    rank_check = frame_ev(
        "(()=>({scene:GuanlanStage.snapshot().scene, chinaBoxCount:document.querySelectorAll('.chinaSteleBox').length, bodyText:document.body.innerText}))()"
    )
    assert rank_check["scene"] == "rank" and rank_check["chinaBoxCount"] == 0, rank_check["chinaBoxCount"]
    assert_no_china_placeholder(rank_check["bodyText"], "rank")
    report["checks"]["rankPure43Countries"] = {"chinaBoxCount": 0}
    check_overflow("rank-1305", 1305, 863, check_frame=True)
    shot("15-rank-43countries-no-china-1305")

    # Act 5 (五·个人呈卷) -> verify full 5000-word requirement ABOVE upload hero!
    frame_ev("document.querySelector('#rankProceedBtn').click(); true")
    time.sleep(0.85)
    report_check = frame_ev(
        "(()=>{"
        "const brief = document.querySelector('.assignmentBriefBox.is-report');"
        "const drop = document.querySelector('#reportDropzone');"
        "const rB = brief ? brief.getBoundingClientRect() : null;"
        "const rD = drop ? drop.getBoundingClientRect() : null;"
        "const txt = document.body.innerText;"
        "return {"
        "  scene: GuanlanStage.snapshot().scene,"
        "  hasBrief: !!brief,"
        "  briefAboveUpload: !!(rB && rD && rB.bottom <= rD.top + 4),"
        "  has5000Words: txt.includes('5000 字') && txt.includes('图文并茂') && txt.includes('可以借助 AI'),"
        "  hasDomesticHint: txt.includes('中国（国内）的交通事故数据请自行检索权威资料'),"
        "  bodyText: txt"
        "};"
        "})()"
    )
    assert report_check["scene"] == "report" and report_check["hasBrief"] is True and report_check["briefAboveUpload"] is True, {k: v for k, v in report_check.items() if k != "bodyText"}
    assert report_check["has5000Words"] is True and report_check["hasDomesticHint"] is True, {k: v for k, v in report_check.items() if k != "bodyText"}
    assert_no_china_placeholder(report_check["bodyText"], "report")
    report["checks"]["reportViewBriefAboveUpload"] = {k: v for k, v in report_check.items() if k != "bodyText"}
    check_overflow("report-1305", 1305, 863, check_frame=True)
    shot("16-report-5000words-and-upload-1305")

    set_vp(1500, 863)
    check_overflow("report-1500", 1500, 863, check_frame=True)
    shot("19-report-5000words-1500")

    set_vp(390, 844, mobile=True)
    check_overflow("report-390", 390, 844, check_frame=True)
    shot("21-report-5000words-390")
    set_vp(1305, 863)

    # Fill summary & reflection and submit -> Act 6 (终·回顾长卷)
    frame_ev(
        "(()=>{"
        "const set=(k,v)=>{const el=document.querySelector('[data-note=\"'+k+'\"]'); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};"
        "set('analysis','基于附件 46 份真实国际年报对比 43 国近十年道路交通安全趋势：北欧及西欧国家每十万人口死亡率普遍低于 3 人，显著优于绝对亡数高的大体量国家。');"
        "set('reflection','通过亲手换算每十万人死亡率与阅读德语/英语原件，我深刻认识到跨国安全比较必须统一统计口径与分母。');"
        "return true;"
        "})()"
    )
    time.sleep(0.3)
    frame_ev("document.querySelector('#submitReportBtn').click(); true")
    time.sleep(0.35)
    frame_ev("document.querySelector('[data-a=\"confirm\"]').click(); true")
    time.sleep(0.95)
    # Switch to '43国实证复盘' tab
    frame_ev("document.querySelector('[data-a=\"endTab-answers\"]').click(); true")
    time.sleep(0.45)
    end_text = frame_ev("document.body.innerText")
    assert_no_china_placeholder(end_text, "end_review")
    report["checks"]["endReviewZeroChinaPlaceholder"] = True
    check_overflow("end-1305", 1305, 863, check_frame=True)
    shot("17-end-review-readable-1305")

    # Legacy save compatibility check (no `gate` field, scene: 'proof', id: 'de')
    ev(
        "(()=>{"
        "localStorage.setItem(DaoanCh1.storageKey(), JSON.stringify({v:3, scene:'proof', id:'de', proof:{}, weighings:[], cleared:[], notes:{}, log:[]}));"
        "location.reload();"
        "})()"
    )
    time.sleep(1.0)
    set_vp(1305, 863)
    ev("openProject(1, 'brief')")
    wait_frame_ready()
    time.sleep(0.6)
    legacy_res = frame_ev(
        "(()=>{const sn=GuanlanStage.snapshot(); return {scene:sn.scene, id:sn.id, legacyCompat:!!sn.gate.legacyCompat, gatePassed:sn.gatePassed, monkeyLocked:GuanlanMonkey.isGateLocked()};})()"
    )
    assert legacy_res["scene"] == "proof" and legacy_res["id"] == "de" and legacy_res["legacyCompat"] is True and legacy_res["gatePassed"] is True and legacy_res["monkeyLocked"] is False, legacy_res
    report["checks"]["legacySaveCompat"] = legacy_res

    # Console error check
    console_out = call("console", "--limit", "100")
    entries = console_out.get("entries", console_out if isinstance(console_out, list) else [])
    errors = [e for e in entries if isinstance(e, dict) and e.get("level") in ("error", "pageerror")]
    report["checks"]["consoleErrorCount"] = len(errors)
    report["checks"]["consoleErrors"] = errors
    assert len(errors) == 0, f"Console errors found: {errors}"

    st_final, _, _ = http_json("GET", "/platform-v2/student.html")
    assert st_final == 200
    report["checks"]["finalServer8906HttpStatus"] = st_final

    # Clean test state
    ev("localStorage.removeItem(DaoanCh1.storageKey()); DaoanMonkeyAgent.clear();")

    (OUT / "verification.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("  [ALL PASS] verification.json written with", len(report["screenshots"]), "screenshots")


if __name__ == "__main__":
    main()
