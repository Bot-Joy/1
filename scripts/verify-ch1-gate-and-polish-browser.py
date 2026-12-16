#!/usr/bin/env python3
"""Comprehensive Orca built-in browser E2E & visual QA for:
1) Verbatim 6x5=30 real Gate Capability Quiz bank vs source .docx.
2) Backend security & hard 403 locks (gateLocked:true -> 403, noAiActive:true -> 403, zero sk- leaks).
3) Ch1 Approach A Gate Quiz (before Draw/Proof):
   - Pre-gate: Topbar Faqi, Chapter Pack Faqi, Ch1 Floating Old Monkey all locked (zero red dots).
   - Wrong answer retry: answer 1 wrong -> gentle non-spoiler hint & retry banner -> fix & pass -> instant triple-end unlock + real DeepSeek chat reply!
4) Ch1 Streamlined Act 2 (二·归一): no duplicate indicator quiz / no subtabs; contrast bar + raw PDF conversion + 2.5D bronze scale tilt + 10-year trend chart on one screen.
5) Ch1 Upgraded Act 5 (五·个人呈卷): Word/PDF upload hero + 1-click export materials (.md) + optional summary + 20% reflection seal -> End scroll review.
6) Legacy save compatibility + 3 viewports (1305x863, 1500x863, 390x844), zero overflow, zero JS console errors.
"""
import argparse
import json
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

SK_KEY_RE = re.compile(r"(?<![A-Za-z0-9_-])sk-[A-Za-z0-9_-]{8,}")

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-one/gate-and-polish-2026-12-16"
ORCA_BIN = "/Applications/Orca.app/Contents/Resources/bin/orca"
BASE_URL = "http://127.0.0.1:8906"
SOURCE_DOCX = Path(
    "/Users/pm/Library/Containers/com.tencent.xinWeChat/Data/Documents/"
    "xwechat_files/wxid_gqlvfbq0k9kx21_1074/temp/drag/门槛能力测试题(1).docx"
)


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


def verify_quiz_bank_verbatim():
    bank = json.loads((ROOT / "platform-v2/assets/gate-quiz-bank.json").read_text(encoding="utf-8"))
    assert bank["chapterCount"] == 6 and bank["totalQuestions"] == 30, bank

    with zipfile.ZipFile(SOURCE_DOCX) as zf:
        root = ET.fromstring(zf.read("word/document.xml"))
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    src_lines = [
        "".join(t.text for t in p.findall(".//w:t", ns) if t.text).strip()
        for p in root.findall(".//w:p", ns)
    ]
    src_lines = [x for x in src_lines if x]

    reconstructed = [bank["title"]]
    for ch in bank["chapters"]:
        assert len(ch["questions"]) == 5
        reconstructed.append(f"{ch['label']}：{ch['title']}")
        for q in ch["questions"]:
            assert [o["key"] for o in q["options"]] == ["A", "B", "C", "D"]
            assert q["answer"] in ("A", "B", "C", "D")
            assert q["explanation"].strip()
            assert q["hint"].strip()
            reconstructed.append(q["rawStem"])
            for o in q["options"]:
                reconstructed.append(o["raw"])
            reconstructed.append(f"答案：{q['answer']}")
            reconstructed.append(q["rawExplanation"])

    assert reconstructed == src_lines, "Verbatim mismatch between bank JSON and source .docx!"
    return {
        "chapterCount": bank["chapterCount"],
        "totalQuestions": bank["totalQuestions"],
        "verbatimParagraphCount": len(src_lines),
        "verbatimMatched": True,
        "ch1Answers": [q["answer"] for q in bank["chapters"][0]["questions"]],
    }


def run_security_and_api_checks():
    results = {}
    gitignore_text = (ROOT / ".gitignore").read_text(encoding="utf-8")
    assert ".env.local" in gitignore_text
    ign = subprocess.run(["git", "check-ignore", "-v", ".env.local"], cwd=ROOT, capture_output=True, text=True)
    assert ign.returncode == 0
    ls_tracked = subprocess.run(["git", "ls-files", ".env.local"], cwd=ROOT, capture_output=True, text=True)
    assert ls_tracked.stdout.strip() == ""
    results["envLocalIgnoredAndUntracked"] = True

    hits = []
    for ext in ("*.js", "*.html", "*.css", "*.json"):
        for fp in (ROOT / "platform-v2").rglob(ext):
            if SK_KEY_RE.search(fp.read_text(encoding="utf-8", errors="ignore")):
                hits.append(str(fp.relative_to(ROOT)))
    assert len(hits) == 0, f"sk- leak found: {hits}"
    results["frontendSkLeakCount"] = 0

    st_env, _, _ = http_json("GET", "/.env.local")
    assert st_env == 404
    results["httpEnvLocalStatus"] = st_env

    st_status, _, raw_status = http_json("GET", "/api/ai/status")
    txt_status = raw_status.decode("utf-8", errors="replace")
    assert st_status == 200 and "sk-" not in txt_status.lower()
    status_obj = json.loads(txt_status)
    assert status_obj.get("configured") is True and status_obj.get("provider") == "deepseek"
    results["apiStatus"] = status_obj

    st_gate, _, raw_gate = http_json("POST", "/api/ai/invoke", {"message": "测试门槛锁定", "gateLocked": True})
    obj_gate = json.loads(raw_gate.decode("utf-8"))
    assert st_gate == 403 and obj_gate.get("error") == "GATE_LOCKED", (st_gate, obj_gate)
    results["gateLockedApi403"] = {"httpStatus": st_gate, **obj_gate}

    st_noai, _, raw_noai = http_json("POST", "/api/ai/invoke", {"message": "测试打坐锁定", "noAiActive": True})
    obj_noai = json.loads(raw_noai.decode("utf-8"))
    assert st_noai == 403 and obj_noai.get("error") == "NO_AI_LOCKED", (st_noai, obj_noai)
    results["noAiApi403"] = {"httpStatus": st_noai, **obj_noai}

    st_pdf, hdr_pdf, raw_pdf = http_json(
        "GET", "/platform-v2/assets/ch1-reports/de/de-1970-2022.pdf", headers={"Range": "bytes=0-1023"}
    )
    assert st_pdf == 206 and hdr_pdf.get("Content-Type") == "application/pdf" and len(raw_pdf) == 1024
    results["pdfRange206"] = True
    return results


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--page", required=True)
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    report = {
        "quizBankVerbatim": verify_quiz_bank_verbatim(),
        "securityAndApi": run_security_and_api_checks(),
        "screenshots": [],
        "checks": {},
        "viewports": [],
    }
    print("  [ok] quiz bank 30/30 verbatim + security & API 403 checks passed")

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

    def set_vp(w, h):
        call("viewport", "--width", str(w), "--height", str(h))
        time.sleep(0.35)

    def shot(name, delay=0.5):
        time.sleep(delay)
        target = OUT / f"{name}.png"
        shutil.copyfile(call("screenshot")["path"], target)
        report["screenshots"].append(target.name)
        print(f"  [shot] {target.name}")
        return target.name

    def check_overflow(label, w, h, check_frame=False):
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
    time.sleep(1.0)

    cur_url = ev("JSON.stringify(location.href)")
    if "student-login.html" in cur_url:
        ev(
            "(()=>{const f=document.querySelector('form');"
            "const inp=document.querySelector('input[type=text],input[name=account],#accountInput');"
            "const pwd=document.querySelector('input[type=password],#passInput');"
            "if(inp) inp.value='20240101';"
            "if(pwd) pwd.value='daoan2026';"
            "if(f) f.requestSubmit(); return 'submitted';})()"
        )
        time.sleep(1.2)
    assert "student.html" in ev("JSON.stringify(location.href)")

    # Clean state for brand-new student experience
    ch1_key = ev("JSON.stringify(DaoanCh1.storageKey())")
    ev(f"""(()=>{{
        localStorage.removeItem({json.dumps(ch1_key)});
        localStorage.removeItem('daoan.monkey.agent.v1:' + encodeURIComponent(__DAOAN_AUTH__.studentSession.account));
        return 'cleared';
    }})()""")
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(1.0)
    set_vp(1305, 863)

    # ===== 1. Pre-Gate Lock across Topbar Faqi, Chapter Pack Faqi, and Ch1 Floating Old Monkey =====
    ev('(()=>{ document.querySelector(\'.nav-tab[data-tab="faqi"]\').click(); return "ok"; })()')
    time.sleep(0.5)
    topbar_locked = ev("""JSON.stringify({
        isGateLocked: DaoanCh1.isGateLocked(),
        agentGateLocked: DaoanMonkeyAgent.getState().gateLocked,
        agentSendBlocked: DaoanMonkeyAgent.send('未过门槛测试').blocked,
        stampText: document.querySelector('.faqi-sealed-stamp')?.textContent?.trim() || '',
        hasChatInput: !!document.querySelector('#faqiChatInput'),
        navHasLockStrip: !document.querySelector('.nav-tab[data-tab="faqi"] .nav-seal-strip')?.hidden,
        navStripText: document.querySelector('.nav-tab[data-tab="faqi"] .nav-seal-strip')?.textContent?.trim() || ''
    })""")
    assert topbar_locked["isGateLocked"] is True
    assert topbar_locked["agentGateLocked"] is True
    assert topbar_locked["agentSendBlocked"] is True
    assert "资质未启" in topbar_locked["stampText"]
    assert topbar_locked["hasChatInput"] is False
    report["checks"]["preGateTopbarLocked"] = topbar_locked
    check_overflow("topbar-faqi-locked-1305", 1305, 863, check_frame=False)
    shot("01-topbar-faqi-gate-locked-1305")

    # Click button inside Topbar Faqi to jump directly to Ch1 Gate Quiz!
    ev('(()=>{ document.querySelector(".faqi-sealed-stage .brush-ink-btn").click(); return "ok"; })()')
    time.sleep(1.2)

    pack_and_monkey_locked = ev("""JSON.stringify((()=>{
        const packSt = DaoanChapterPack.getState();
        const openRes = DaoanChapterPack.openTool('faqi');
        const tagText = document.querySelector('.dcp-gate-tag')?.textContent?.trim() || '';
        const tagVisible = !document.querySelector('.dcp-gate-tag')?.hidden;
        const fWin = guanlanStage.contentWindow;
        const fDoc = guanlanStage.contentDocument;
        fDoc.querySelector('#monkeyFloatBtn')?.click();
        return {
            packGateLocked: packSt.gateLocked,
            packOpenFaqiRes: openRes,
            packGateTagText: tagText,
            packGateTagVisible: tagVisible,
            ch1Scene: fWin.GuanlanStage.snapshot().scene,
            monkeyGateLocked: fWin.GuanlanMonkey.isGateLocked(),
            hasGatePop: !!fDoc.querySelector('#monkeyGatePopover'),
            hasNoSpoilerAns: !fDoc.body.innerText.includes('答案：B') && !fDoc.body.innerText.includes('解析：'),
            questionStem1: fDoc.querySelector('#gateStem')?.textContent?.trim() || ''
        };
    })())""")
    assert pack_and_monkey_locked["packGateLocked"] is True
    assert pack_and_monkey_locked["packOpenFaqiRes"] is False
    assert pack_and_monkey_locked["packGateTagVisible"] is True
    assert pack_and_monkey_locked["ch1Scene"] == "gate"
    assert pack_and_monkey_locked["monkeyGateLocked"] is True
    assert pack_and_monkey_locked["hasGatePop"] is True
    assert pack_and_monkey_locked["hasNoSpoilerAns"] is True
    report["checks"]["preGatePackAndMonkeyLocked"] = pack_and_monkey_locked
    check_overflow("gate-initial-1305", 1305, 863, check_frame=True)
    shot("02-gate-quiz-initial-and-locked-monkey-1305")

    # Close popover before answering
    frame_ev("document.querySelector('#mgpCloseBtn')?.click(); true")
    time.sleep(0.25)

    # ===== 2. Gate Quiz: Deliberately answer Q2 WRONG (A instead of B) -> Verify Retry & Gentle Hint =====
    # Correct answers for Ch1: Q1=B, Q2=B, Q3=B, Q4=C, Q5=D
    wrong_plan = [(0, "B"), (1, "A"), (2, "B"), (3, "C"), (4, "D")]
    for idx, opt in wrong_plan:
        frame_ev(f"document.querySelector('[data-a=\"gateJump-{idx}\"]').click(); true")
        time.sleep(0.12)
        frame_ev(f"document.querySelector('[data-a=\"gatePick-{idx}_{opt}\"]').click(); true")
        time.sleep(0.12)
    frame_ev("document.querySelector('#gateSubmitBtn').click(); true")
    time.sleep(0.45)

    wrong_state = frame_ev("""(()=>{
        const snap = GuanlanStage.snapshot();
        return {
            passed: snap.gate.passed,
            attempts: snap.gate.attempts,
            wrongIndices: snap.gate.wrongIndices,
            hasRetryBanner: !!document.querySelector('.gateRetryBanner'),
            retryText: document.querySelector('.gateRetryTitle')?.textContent?.trim() || '',
            hintText: document.querySelector('.gateHintBox')?.textContent?.trim() || '',
            currentStem: document.querySelector('#gateStem')?.textContent?.trim() || '',
            stillLocked: GuanlanMonkey.isGateLocked(),
            noScorePunishment: !document.body.innerText.includes('80分') && !document.body.innerText.includes('不及格')
        };
    })()""")
    assert wrong_state["passed"] is False
    assert wrong_state["wrongIndices"] == [1], wrong_state
    assert wrong_state["hasRetryBanner"] is True
    assert "方向提示" in wrong_state["hintText"] and "B." not in wrong_state["hintText"]
    assert wrong_state["stillLocked"] is True
    assert wrong_state["noScorePunishment"] is True
    report["checks"]["gateWrongRetry"] = wrong_state
    shot("03-gate-quiz-wrong-retry-hint-1305")

    # ===== 3. Fix Q2 to B -> Re-submit -> Pass -> Instant Triple-End Unlock + Real DeepSeek Chat =====
    frame_ev("document.querySelector('[data-a=\"gatePick-1_B\"]').click(); true")
    time.sleep(0.18)
    frame_ev("document.querySelector('#gateSubmitBtn').click(); true")
    time.sleep(0.6)

    pass_state = ev("""JSON.stringify((()=>{
        const fWin = guanlanStage.contentWindow;
        const fDoc = guanlanStage.contentDocument;
        return {
            ch1GatePassed: DaoanCh1.isGatePassed(),
            ch1GateLocked: DaoanCh1.isGateLocked(),
            packGateLocked: DaoanChapterPack.getState().gateLocked,
            agentGateLocked: DaoanMonkeyAgent.getState().gateLocked,
            monkeyGateLocked: fWin.GuanlanMonkey.isGateLocked(),
            heading: fDoc.querySelector('.gateHeading')?.textContent?.trim() || '',
            hasReviewToggle: !!fDoc.querySelector('[data-a="toggleGateReview"]'),
            hasToDrawBtn: !!fDoc.querySelector('#gateToDrawBtn')
        };
    })())""")
    assert pass_state["ch1GatePassed"] is True
    assert pass_state["ch1GateLocked"] is False
    assert pass_state["packGateLocked"] is False
    assert pass_state["agentGateLocked"] is False
    assert pass_state["monkeyGateLocked"] is False
    assert "老猴子法器已启" in pass_state["heading"]
    report["checks"]["gatePassedTripleUnlock"] = pass_state
    shot("04-gate-quiz-passed-unlocked-1305")

    # Open Old Monkey drawer right from Gate Passed screen and send a REAL DeepSeek message!
    frame_ev("document.querySelector('[data-a=\"gateOpenMonkey\"]').click(); true")
    time.sleep(0.4)
    t0 = time.time()
    frame_ev("""(()=>{
        const inp = document.querySelector('#mfInput');
        inp.value = '请用两句话说明为什么跨国对比道路交通安全要看每10万人死亡率而不是只看死亡总人数？';
        document.querySelector('#mfForm').requestSubmit();
        return true;
    })()""")
    reply_st = wait_monkey_reply(2, timeout_sec=45)
    t_ms = round((time.time() - t0) * 1000)
    monkey_real = ev("""JSON.stringify((()=>{
        const st = DaoanMonkeyAgent.getState();
        const last = st.messages.at(-1);
        const fDoc = guanlanStage.contentDocument;
        const body = Array.from(fDoc.querySelectorAll('#mfLog .mfMsg.isAssistant .mfMsgBody')).at(-1);
        return {
            provider: last?.provider,
            model: last?.model,
            replyLen: last?.text?.length || 0,
            rawAsterisksInDom: (body?.textContent || '').includes('**'),
            quickCountAfterChat: fDoc.querySelectorAll('[data-mf-quick]').length,
            drawerWidth: Math.round(fDoc.querySelector('#monkeyFloatDrawer')?.getBoundingClientRect().width || 0)
        };
    })())""")
    monkey_real["elapsedMs"] = t_ms
    assert monkey_real["provider"] == "deepseek", monkey_real
    assert monkey_real["replyLen"] >= 30 and monkey_real["rawAsterisksInDom"] is False
    assert monkey_real["quickCountAfterChat"] == 0
    assert 440 <= monkey_real["drawerWidth"] <= 510
    report["checks"]["realDeepSeekAfterUnlock"] = monkey_real
    shot("05-monkey-unlocked-real-deepseek-1305")

    # Close monkey drawer
    frame_ev("GuanlanMonkey.close(); true")
    time.sleep(0.3)

    # ===== 4. Proceed to Draw (Germany) -> Act 1 Full-Width PDF Proof -> Act 2 Streamlined Scale =====
    frame_ev("document.querySelector('#gateToDrawBtn').click(); true")
    time.sleep(0.6)
    # Pick Germany via picker so it is deterministic
    frame_ev("document.querySelector('[data-a=\"togglePicker\"]').click(); true")
    time.sleep(0.25)
    frame_ev("document.querySelector('[data-a=\"pickCountry-de\"]').click(); true")
    time.sleep(1.4)
    frame_ev("document.querySelector('[data-a=\"read\"]').click(); true")
    time.sleep(0.9)

    proof_check = frame_ev("""(()=>{
        const ifr = document.querySelector('#fullPdfFrame');
        const src = ifr ? ifr.getAttribute('src') : '';
        return {
            scene: GuanlanStage.snapshot().scene,
            pdfSrc: src,
            hasFitH: src.includes('#navpanes=0&view=FitH')
        };
    })()""")
    assert proof_check["scene"] == "proof" and proof_check["hasFitH"] is True, proof_check
    report["checks"]["proofFullPdfPreserved"] = proof_check

    # Fill 3 proof notes & stamp -> go to Scale
    frame_ev("""(()=>{
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-pnote="trendStart"]', '2013年 3,339人');
        setVal('[data-pnote="trendEnd"]', '2022年 2,788人');
        setVal('[data-pnote="trendSource"]', 'Traffic and Accidents Data Summary 1970-2022.pdf');
        document.querySelector('[data-a="trendDir-down"]').click();
        setVal('[data-pnote="scopeNote"]', '事故后30日内死亡口径（Getötete），注意德国以小数点作千位分隔如 2.788。');
        setVal('[data-pnote="featuresNote"]', '城外普通公路死亡占比最高，小客车乘员与高龄弱势群体防护为重点。');
        return true;
    })()""")
    time.sleep(0.3)
    frame_ev("document.querySelector('[data-a=\"stampProof\"]').click(); true")
    time.sleep(0.5)
    frame_ev("document.querySelector('[data-a=\"finishProof\"]').click(); true")
    time.sleep(0.8)

    # Verify Streamlined Act 2 (二·归一)
    scale_pre = frame_ev("""(()=>{
        const h2 = document.querySelector('.scaleHeader h2')?.textContent?.trim() || '';
        return {
            scene: GuanlanStage.snapshot().scene,
            title: h2,
            subTabCount: document.querySelectorAll('.scaleSubTab').length,
            indicatorCardCount: document.querySelectorAll('.indicatorCard').length,
            defMatchRowCount: document.querySelectorAll('.defMatchRow').length,
            contrastText: document.querySelector('.contrastHookBar')?.textContent?.trim() || '',
            hasTrendChart: !!document.querySelector('.trendCard svg.trendSvg'),
            hasRawChips: document.querySelectorAll('.rawMetricChip').length
        };
    })()""")
    assert scale_pre["scene"] == "scale"
    assert "换算统一尺子" in scale_pre["title"]
    assert scale_pre["subTabCount"] == 0
    assert scale_pre["indicatorCardCount"] == 0
    assert scale_pre["defMatchRowCount"] == 0
    assert "2,788" in scale_pre["contrastText"] and "挪威" in scale_pre["contrastText"]
    assert scale_pre["hasTrendChart"] is True and scale_pre["hasRawChips"] == 2

    # Perform hand conversion + tilt 2.5D bronze scale!
    frame_ev("""(()=>{
        document.querySelector('[data-a="fillNum-3600"]').click();
        document.querySelector('[data-a="fillDen-81800000"]').click();
        document.querySelector('[data-a="pickFactor-x100000"]').click();
        const inp = document.querySelector('#scaleCalcInput');
        inp.value = '4.40';
        inp.dispatchEvent(new Event('input', {bubbles:true}));
        return true;
    })()""")
    time.sleep(0.25)
    frame_ev("document.querySelector('#scaleWeighBtn').click(); true")
    time.sleep(0.75)

    scale_post = frame_ev("""(()=>{
        const snap = GuanlanStage.snapshot();
        const btn = document.querySelector('#scaleSitBtn');
        const r = btn ? btn.getBoundingClientRect() : null;
        return {
            weighingsCount: snap.weighings.length,
            lastCalcValue: snap.weighings.at(-1)?.calcValue,
            bannerText: document.querySelector('.scaleWeighedBanner')?.textContent?.trim() || '',
            sitBtnArmed: !btn?.disabled,
            sitBtnBottom: r ? Math.round(r.bottom) : 0,
            frameInnerH: innerHeight,
            sitBtnFullyInView: !!(r && r.bottom <= innerHeight - 20),
            noModalOpen: !document.querySelector('#modal')?.open
        };
    })()""")
    assert scale_post["weighingsCount"] >= 1 and scale_post["lastCalcValue"] == 4.4
    assert scale_post["sitBtnArmed"] is True and scale_post["noModalOpen"] is True
    assert scale_post["sitBtnFullyInView"] is True, scale_post
    report["checks"]["scaleSlimAndWeighed"] = {**scale_pre, **scale_post}
    check_overflow("scale-slim-1305", 1305, 863, check_frame=True)
    shot("06-scale-slim-weighed-1305")

    # ===== 5. Act 3 Sit (verify meditation lock) -> Act 4 Atlas -> Act 5 Upgraded Report =====
    frame_ev("document.querySelector('#scaleSitBtn').click(); true")
    time.sleep(0.6)
    frame_ev("document.querySelector('[data-a=\"light\"]').click(); true")
    time.sleep(0.6)
    med_lock_ok = ev("JSON.stringify({noAiActive: state.noAiActive, packLocked: DaoanChapterPack.getState().noAiLock, monkeyHidden: guanlanStage.contentDocument.querySelector('#monkeyFloatRoot').hidden})")
    assert med_lock_ok["noAiActive"] is True and med_lock_ok["packLocked"] is True and med_lock_ok["monkeyHidden"] is True
    report["checks"]["meditationLockPreserved"] = med_lock_ok

    # Skip 300s wait via demo tool, fill 3 sit notes + prediction, seal sit
    ev("DaoanCh1.openTools(); 'ok'")
    time.sleep(0.3)
    frame_ev("document.querySelector('[data-a=\"skip\"]').click(); true")
    time.sleep(0.45)
    frame_ev("""(()=>{
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-note="what"]', '德国近十年整体下降明显，但城外普通公路与弱势道路使用者仍是致死重点。');
        setVal('[data-note="why"]', '城外公路无中央隔离且车速偏高，人口老龄化导致高龄行人骑行者脆弱性上升。');
        document.querySelector('[data-a="predict-europe"]').click();
        setVal('[data-note="reason"]', '北欧与西欧长期推行零死亡愿景，每10万人死亡率通常处于全球最低梯队。');
        return true;
    })()""")
    time.sleep(0.25)
    frame_ev("document.querySelector('[data-a=\"sealSit\"]').click(); true")
    time.sleep(0.8)

    # Act 4 Atlas: lock Germany + Norway, then reveal and go to Report
    frame_ev("document.querySelector('[data-a=\"piece-de\"]').click(); true")
    time.sleep(0.85)
    frame_ev("document.querySelector('[data-a=\"piece-no\"]')?.click(); true")
    time.sleep(0.35)
    frame_ev("document.querySelector('[data-a=\"embedCountry-no\"]')?.click(); true")
    time.sleep(0.85)
    frame_ev("document.querySelector('[data-a=\"reveal\"]').click(); true")
    time.sleep(0.85)
    frame_ev("document.querySelector('[data-a=\"report\"]').click(); true")
    time.sleep(0.75)

    # Verify Act 5 Upgraded Report: 1-click export materials (.md) + real PDF file upload + 20% reflection -> submit!
    frame_ev("document.querySelector('#exportMaterialBtn').click(); true")
    time.sleep(0.35)
    md_preview = frame_ev("buildMaterialMarkdown()")
    assert "译云" in md_preview and "归一" in md_preview and "4.40" in md_preview and "德国" in md_preview and "挪威" in md_preview, md_preview[:300]

    # Attach a real PDF File object onto #file input via DataTransfer to exercise exact handleReportFile pipeline
    pdf_sample_bytes = list((ROOT / "platform-v2/assets/ch1-reports/de/de-1970-2022.pdf").read_bytes()[:4096])
    frame_ev(f"""(()=>{{
        const bytes = new Uint8Array({json.dumps(pdf_sample_bytes)});
        const file = new File([bytes], '德国与多国道路交通安全专题报告.pdf', {{ type: 'application/pdf' }});
        const dt = new DataTransfer();
        dt.items.add(file);
        const inp = document.querySelector('#file');
        inp.files = dt.files;
        inp.dispatchEvent(new Event('change', {{ bubbles: true }}));
        return true;
    }})()""")
    time.sleep(0.6)

    # Fill 20% reflection ONLY (leaving optional summary empty) to verify uploading report alone enables submission!
    frame_ev("""(()=>{
        const refl = document.querySelector('#reflectionEditor');
        refl.value = '通过本次43国真实原典研读与每10万人死亡率亲手换算，我深刻理解了绝对亡数与相对风险率的本质差异，后续撰写专题报告时将严格注明30日口径与23H1暂定边界。';
        refl.dispatchEvent(new Event('input', {bubbles:true}));
        return true;
    })()""")
    time.sleep(0.35)

    report_state = frame_ev("""(()=>{
        return {
            scene: GuanlanStage.snapshot().scene,
            hasUploadHero: !!document.querySelector('.reportUploadHero.hasFile'),
            uploadedFileName: document.querySelector('.reportFileTitle')?.textContent?.trim() || '',
            formatBadge: document.querySelector('.reportFileBadge')?.textContent?.trim() || '',
            reqCount: document.querySelectorAll('.reportReqList li').length,
            hasExportBtn: !!document.querySelector('#exportMaterialBtn'),
            exportToast: document.querySelector('.reportExportToast')?.textContent?.trim() || '',
            canSubmitWithoutSummary: !document.querySelector('#submitReportBtn')?.disabled && document.querySelector('#submitReportBtn')?.classList.contains('armed')
        };
    })()""")
    assert report_state["hasUploadHero"] is True
    assert report_state["uploadedFileName"] == "德国与多国道路交通安全专题报告.pdf"
    assert report_state["formatBadge"] == "PDF"
    assert report_state["reqCount"] == 4
    assert report_state["canSubmitWithoutSummary"] is True
    report["checks"]["reportUploadAndExport"] = {**report_state, "mdLength": len(md_preview)}
    check_overflow("report-upload-1305", 1305, 863, check_frame=True)
    shot("07-report-upload-hero-and-export-1305")

    # Submit & Seal -> End Scroll
    frame_ev("document.querySelector('#submitReportBtn').click(); true")
    time.sleep(0.3)
    frame_ev("document.querySelector('[data-a=\"confirm\"]').click(); true")
    time.sleep(0.9)

    # Switch to 43-country review tab
    frame_ev("document.querySelector('[data-a=\"endTab-answers\"]').click(); true")
    time.sleep(0.45)
    end_review = frame_ev("""(()=>{
        const txt = document.querySelector('#endAnswerReview')?.textContent || '';
        return {
            scene: GuanlanStage.snapshot().scene,
            hasFormulaVerify: txt.includes('亲手换算核对') && txt.includes('4.40'),
            has43TopList: txt.includes('每十万人口死亡率 · 低值标杆') && txt.includes('近十年完整年降幅')
        };
    })()""")
    assert end_review["scene"] == "end" and end_review["hasFormulaVerify"] and end_review["has43TopList"], end_review
    report["checks"]["endReviewVerified"] = end_review
    shot("08-end-review-43countries-1305")

    # Switch to Sealed Report tab
    frame_ev("document.querySelector('[data-a=\"endTab-report\"]').click(); true")
    time.sleep(0.4)
    end_sealed = frame_ev("""(()=>{
        return {
            hasFileBanner: !!document.querySelector('.endFileBanner'),
            fileBannerText: document.querySelector('.endFileBanner')?.textContent?.trim() || '',
            hasLockedBadge: !!document.querySelector('.endLockedBadge')
        };
    })()""")
    assert end_sealed["hasFileBanner"] and "德国与多国道路交通安全专题报告.pdf" in end_sealed["fileBannerText"]
    report["checks"]["endSealedReportVerified"] = end_sealed
    shot("09-end-sealed-report-1305")

    # ===== 6. Legacy Save Compatibility Test =====
    ev(f"""(()=>{{
        const legacy = {{
            v: 3, scene: 'proof', id: 'de',
            proof: {{}}, proofWork: {{}}, weighings: [],
            notes: {{}}, cleared: [], log: []
        }};
        localStorage.setItem({json.dumps(ch1_key)}, JSON.stringify(legacy));
        return 'saved-legacy';
    }})()""")
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(0.9)
    ev("openProject(1, 'brief'); 'ok'")
    time.sleep(1.1)
    legacy_res = ev("""JSON.stringify({
        isGateLocked: DaoanCh1.isGateLocked(),
        scene: guanlanStage.contentWindow.GuanlanStage.snapshot().scene,
        legacyCompat: guanlanStage.contentWindow.GuanlanStage.snapshot().gate?.legacyCompat === true
    })""")
    assert legacy_res["isGateLocked"] is False and legacy_res["scene"] == "proof" and legacy_res["legacyCompat"] is True, legacy_res
    report["checks"]["legacySaveCompat"] = legacy_res

    # ===== 7. Multi-Viewport Checks (1500x863 & 390x844) on Gate, Scale, and Report =====
    # Reset to clean Gate for 1500x863 & 390x844
    ev(f"localStorage.removeItem({json.dumps(ch1_key)}); 'cleared'")
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(0.9)
    set_vp(1500, 863)
    ev("openProject(1, 'gate'); 'ok'")
    time.sleep(1.1)
    check_overflow("gate-1500", 1500, 863, check_frame=True)
    shot("10-gate-quiz-1500")

    # Pass via Teacher Demo Bypass tool & check Scale & Report at 1500x863
    ev("DaoanCh1.openTools(); 'ok'")
    time.sleep(0.25)
    frame_ev("document.querySelector('[data-a=\"demoPassGate\"]').click(); true")
    time.sleep(0.5)
    demo_bypass_ok = ev("JSON.stringify({isGateLocked: DaoanCh1.isGateLocked(), demoBypass: guanlanStage.contentWindow.GuanlanStage.snapshot().gate?.demoBypass})")
    assert demo_bypass_ok["isGateLocked"] is False and demo_bypass_ok["demoBypass"] is True
    report["checks"]["teacherDemoBypass"] = demo_bypass_ok

    # Switch to Germany & jump to Scale at 1500x863
    ev(f"""(()=>{{
        const st = JSON.parse(localStorage.getItem({json.dumps(ch1_key)}) || '{{}}');
        st.id = 'de'; st.scene = 'scale';
        st.proofWork = {{ de: {{ trendStart: '3,339', trendEnd: '2,788', trendDir: 'down', scopeNote: '30d', featuresNote: 'rural', stampedAt: Date.now() }} }};
        localStorage.setItem({json.dumps(ch1_key)}, JSON.stringify(st));
        return 'ok';
    }})()""")
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(0.9)
    set_vp(1500, 863)
    ev("openProject(1, 'normalize'); 'ok'")
    time.sleep(1.1)
    check_overflow("scale-1500", 1500, 863, check_frame=True)
    shot("11-scale-slim-1500")

    # Mobile 390x844 checks (Gate, Scale, Report)
    ev(f"localStorage.removeItem({json.dumps(ch1_key)}); 'cleared'")
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(0.9)
    set_vp(390, 844)
    ev("openProject(1, 'gate'); 'ok'")
    time.sleep(1.1)
    check_overflow("gate-390", 390, 844, check_frame=True)
    shot("12-gate-quiz-390")

    ev(f"""(()=>{{
        const st = {{
            v: 3, scene: 'report', id: 'de',
            gate: {{ passed: true, passedAt: Date.now(), answers: {{}}, wrongIndices: [], attempts: 1 }},
            proofWork: {{ de: {{ trendStart: '3,339', trendEnd: '2,788', trendDir: 'down', scopeNote: '30d', featuresNote: 'rural', stampedAt: Date.now() }} }},
            scaleWork: {{ selectedMetric: 'pop100k', numInput: '3600', denInput: '81800000', factorInput: 'x100000', calcInput: '4.40', weighedAt: Date.now() }},
            weighings: [{{ mode: 'hand_conversion_v3', calcInput: '4.40', calcValue: 4.4, summary: '统一尺子 · 4.40 人 / 10 万人' }}],
            started: Date.now() - 400000, skip: true, sealed: Date.now(), prediction: 'europe',
            notes: {{ what: '下降', why: '治理', reason: '欧洲低', analysis: '', reflection: '' }},
            cleared: ['de', 'no'], revealed: true, china: false, file: null, done: null, log: []
        }};
        localStorage.setItem({json.dumps(ch1_key)}, JSON.stringify(st));
        return 'ok';
    }})()""")
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(0.9)
    set_vp(390, 844)
    ev("openProject(1, 'submit'); 'ok'")
    time.sleep(1.1)
    check_overflow("report-390", 390, 844, check_frame=True)
    shot("13-report-upload-390")

    # Console error check
    cons = call("console", "--limit", "100")
    entries = cons.get("entries") or cons.get("messages") or []
    js_errors = [
        e for e in entries
        if str(e.get("level") or e.get("type") or "").lower() in ("error", "pageerror")
        and "favicon" not in str(e).lower()
    ]
    report["checks"]["consoleErrorCount"] = len(js_errors)
    report["checks"]["consoleErrors"] = js_errors
    assert len(js_errors) == 0, f"Console errors found: {js_errors}"

    (OUT / "verification.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[verify-ch1-gate-and-polish] ALL PASSED! Screenshots={len(report['screenshots'])}, Viewports={len(report['viewports'])}")


if __name__ == "__main__":
    main()
