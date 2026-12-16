#!/usr/bin/env python3
"""Comprehensive Orca built-in browser E2E & visual QA for:
1) Security redline: .gitignore ignores .env.local, zero 'sk-' in platform-v2/ JS/HTML/CSS,
   /.env.local blocked over HTTP (404), /api/ai/status exposes no key.
2) Chapter 1 Act 1 (一·译云) full-width PDF (#navpanes=0&view=FitH, no #page=) with ultra-compact 1-row header (>=90% height for PDF).
3) Global unified Old Monkey chat drawer (460-500px full-height slide-out) & topbar/pack workbench:
   - Real DeepSeek API proxy (/api/ai/invoke -> provider: "deepseek")
   - Clean Markdown rendering (zero raw '**' symbols)
   - Quick prompts appear ONLY on empty welcome state and disappear immediately (count === 0) once chat begins.
4) Meditation (打坐禁字诀) dual lock: backend POST /api/ai/invoke noAiActive:true -> HTTP 403 + all 3 UI surfaces sealed.
5) 3 viewports (1305x863, 1500x863, 390x844), zero horizontal overflow, zero console/page errors.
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
OUT = ROOT / "docs/design/chapter-one/pdf-chat-deepseek-2026-12-16"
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
            raw = resp.read()
            return resp.status, dict(resp.headers), raw
    except urllib.error.HTTPError as exc:
        return exc.code, dict(exc.headers), exc.read()


def run_security_and_api_checks():
    results = {}

    # 1. .gitignore contains .env.local & git check-ignore confirms
    gitignore_text = (ROOT / ".gitignore").read_text(encoding="utf-8")
    assert ".env.local" in gitignore_text, ".gitignore must list .env.local"
    ign = subprocess.run(["git", "check-ignore", "-v", ".env.local"], cwd=ROOT, capture_output=True, text=True)
    assert ign.returncode == 0, f"git check-ignore failed: {ign.stderr}"
    ls_tracked = subprocess.run(["git", "ls-files", ".env.local"], cwd=ROOT, capture_output=True, text=True)
    assert ls_tracked.stdout.strip() == "", ".env.local must NOT be tracked by git"
    results["gitignoreHasEnvLocal"] = True
    results["gitCheckIgnorePassed"] = True
    results["envLocalUntracked"] = True

    # 2. Zero API keys ('sk-...') in all platform-v2/ JS/HTML/CSS files
    hits = []
    for ext in ("*.js", "*.html", "*.css"):
        for fp in (ROOT / "platform-v2").rglob(ext):
            txt = fp.read_text(encoding="utf-8", errors="ignore")
            if SK_KEY_RE.search(txt):
                hits.append(str(fp.relative_to(ROOT)))
    assert len(hits) == 0, f"Found API key pattern 'sk-...' in frontend files: {hits}"
    results["frontendSkLeakCount"] = 0

    # 3. HTTP /.env.local blocked (404)
    st_env, _, _ = http_json("GET", "/.env.local")
    assert st_env == 404, f"Expected 404 for /.env.local, got {st_env}"
    results["httpEnvLocalStatus"] = st_env

    # 4. GET /api/ai/status configured & zero key leak
    st_status, _, raw_status = http_json("GET", "/api/ai/status")
    txt_status = raw_status.decode("utf-8", errors="replace")
    assert st_status == 200, (st_status, txt_status)
    assert "sk-" not in txt_status.lower(), "Key leaked in /api/ai/status!"
    status_obj = json.loads(txt_status)
    assert status_obj.get("configured") is True and status_obj.get("provider") == "deepseek", status_obj
    results["apiStatus"] = status_obj

    # 5. PDF Range request support (206 Partial Content + application/pdf)
    st_pdf, hdr_pdf, raw_pdf = http_json(
        "GET",
        "/platform-v2/assets/ch1-reports/de/de-1970-2022.pdf",
        headers={"Range": "bytes=0-1023"},
    )
    assert st_pdf == 206 and hdr_pdf.get("Content-Type") == "application/pdf" and len(raw_pdf) == 1024, (st_pdf, hdr_pdf)
    results["pdfRangeStatus"] = st_pdf
    results["pdfMime"] = hdr_pdf.get("Content-Type")

    # 6. Hard 403 lock on POST /api/ai/invoke when noAiActive === true
    st_403, _, raw_403 = http_json("POST", "/api/ai/invoke", {"message": "帮我翻译", "noAiActive": True})
    obj_403 = json.loads(raw_403.decode("utf-8"))
    assert st_403 == 403 and obj_403.get("error") == "NO_AI_LOCKED", (st_403, obj_403)
    results["noAiApiLock"] = {"httpStatus": st_403, **obj_403}

    return results


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--page", required=True)
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    report = {
        "securityAndApi": run_security_and_api_checks(),
        "screenshots": [],
        "checks": {},
        "viewports": [],
    }
    print("  [ok] security & API checks passed")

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

    def shot(name, delay=0.55):
        time.sleep(delay)
        target = OUT / f"{name}.png"
        shutil.copyfile(call("screenshot")["path"], target)
        report["screenshots"].append(target.name)
        print(f"  [shot] {target.name}")
        return target.name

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
        raise TimeoutError(f"Timed out waiting for DeepSeek reply (expected >= {expected_min_msgs} msgs)")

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

    call("capture", "start")
    set_vp(1305, 863)
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(1.0)

    # Login if redirected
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
    cur_url = ev("JSON.stringify(location.href)")
    assert "student.html" in cur_url, f"Expected student.html, got {cur_url}"

    # Reset Ch1 & Monkey chat state for clean walkthrough
    legacy_key = ev("JSON.stringify(DaoanCh1.storageKey())")
    ev(f"""(()=>{{
        localStorage.removeItem({json.dumps(legacy_key)});
        localStorage.removeItem('daoan.monkey.agent.v1:' + encodeURIComponent(__DAOAN_AUTH__.studentSession.account));
        return 'cleared';
    }})()""")
    call("goto", "--url", f"{BASE_URL}/platform-v2/student.html")
    time.sleep(1.0)
    set_vp(1305, 863)

    # ===== 1. Topbar 「法器 · 老猴子」 Empty Welcome State + Real DeepSeek Translation =====
    ev('(()=>{ document.querySelector(\'.nav-tab[data-tab="faqi"]\').click(); return "ok"; })()')
    time.sleep(0.7)

    faqi_empty = ev("""JSON.stringify((()=>{
        const st = DaoanMonkeyAgent.getState();
        const wb = document.querySelector('.faqi-chat-workbench')?.getBoundingClientRect();
        const stage = document.querySelector('.faqi-stage')?.getBoundingClientRect();
        return {
            view: state.view,
            configured: st.serviceStatus?.configured,
            online: st.serviceStatus?.online,
            statusBadgeText: document.querySelector('.faqi-conn-badge')?.textContent?.trim() || '',
            quickCount: document.querySelectorAll('[data-faqi-quick]').length,
            quickInsideLog: !!document.querySelector('#faqiChatLog [data-quick-prompts-box]'),
            wbRatio: (wb && stage) ? Number((wb.width / stage.width).toFixed(3)) : 0,
            wbHeight: wb ? Math.round(wb.height) : 0
        };
    })())""")
    assert faqi_empty["view"] == "faqi" and faqi_empty["online"] is True, faqi_empty
    assert "DeepSeek 实时已连通" in faqi_empty["statusBadgeText"], faqi_empty
    assert faqi_empty["quickCount"] == 4 and faqi_empty["quickInsideLog"] is True, faqi_empty
    assert faqi_empty["wbRatio"] >= 0.62, faqi_empty
    report["checks"]["topbarFaqiEmpty"] = faqi_empty
    check_overflow("faqi-empty-1305", 1305, 863, check_frame=False)
    shot("01-faqi-empty-welcome-1305")

    # Send a real English original report translation prompt
    t_send_1 = time.time()
    ev("""(()=>{
        const inp = document.querySelector('#faqiChatInput');
        inp.value = '请帮我翻译这段英文事故报告原句并拆解术语：Road fatalities (killed within 30 days) per 100 000 inhabitants; 2023 H1 provisional figures cannot be compared directly with full-year totals.';
        document.querySelector('#faqiChatForm').requestSubmit();
        return 'submitted';
    })()""")
    time.sleep(0.25)

    # Assert quick prompts IMMEDIATELY disappear while thinking!
    during_pending = ev("""JSON.stringify({
        quickCount: document.querySelectorAll('[data-faqi-quick]').length,
        quickBoxCount: document.querySelectorAll('[data-quick-prompts-box]').length,
        hasThinkingBubble: !!document.querySelector('#faqiThinkingMsg')
    })""")
    assert during_pending["quickCount"] == 0 and during_pending["quickBoxCount"] == 0, during_pending

    reply_1 = wait_monkey_reply(2, timeout_sec=45)
    t_elapsed_1 = round((time.time() - t_send_1) * 1000)
    faqi_after = ev("""JSON.stringify((()=>{
        const last = DaoanMonkeyAgent.getState().messages.at(-1);
        const bodyEl = Array.from(document.querySelectorAll('#faqiChatLog .faqi-msg.is-assistant .faqi-msg-body')).at(-1);
        const footRect = document.querySelector('.faqi-api-foot')?.getBoundingClientRect();
        return {
            msgCount: DaoanMonkeyAgent.getState().messages.length,
            provider: last?.provider,
            model: last?.model,
            latencyMs: last?.latencyMs,
            replyLen: (last?.text || '').length,
            renderedText: bodyEl?.textContent || '',
            hasRawDoubleAsterisk: (bodyEl?.textContent || '').includes('**'),
            footInViewport: !!(footRect && footRect.bottom <= window.innerHeight + 2),
            footBottom: footRect ? Math.round(footRect.bottom) : 0,
            quickCountAfter: document.querySelectorAll('[data-faqi-quick]').length,
            quickBoxCountAfter: document.querySelectorAll('[data-quick-prompts-box]').length,
            hasClearBtn: !!document.querySelector('#faqiClearBtn')
        };
    })())""")
    assert faqi_after["provider"] == "deepseek", faqi_after
    assert faqi_after["replyLen"] >= 30, faqi_after
    assert faqi_after["hasRawDoubleAsterisk"] is False, faqi_after
    assert faqi_after["footInViewport"] is True, faqi_after
    assert faqi_after["quickCountAfter"] == 0 and faqi_after["quickBoxCountAfter"] == 0, faqi_after
    assert faqi_after["hasClearBtn"] is True, faqi_after
    assert "sk-" not in faqi_after["renderedText"].lower()
    report["checks"]["topbarDeepSeekTranslation"] = {
        "provider": faqi_after["provider"],
        "model": faqi_after["model"],
        "latencyMs": faqi_after["latencyMs"],
        "e2eElapsedMs": t_elapsed_1,
        "replyLen": faqi_after["replyLen"],
        "hasRawDoubleAsterisk": faqi_after["hasRawDoubleAsterisk"],
        "footInViewport": faqi_after["footInViewport"],
        "footBottom": faqi_after["footBottom"],
        "quickCountDuringPending": during_pending["quickCount"],
        "quickCountAfter": faqi_after["quickCountAfter"],
    }
    print("  [ok] topbar DeepSeek real translation:", report["checks"]["topbarDeepSeekTranslation"])
    check_overflow("faqi-deepseek-1305", 1305, 863, check_frame=False)
    shot("02-faqi-deepseek-reply-1305")

    set_vp(1500, 863)
    check_overflow("faqi-deepseek-1500", 1500, 863, check_frame=False)
    shot("03-faqi-deepseek-reply-1500")
    set_vp(1305, 863)

    # Clear conversation -> verify quick prompts return on empty state!
    ev("(()=>{ document.querySelector('#faqiClearBtn').click(); return 'cleared'; })()")
    time.sleep(0.35)
    after_clear = ev("JSON.stringify({msgs: DaoanMonkeyAgent.getState().messages.length, quickCount: document.querySelectorAll('[data-faqi-quick]').length})")
    assert after_clear["msgs"] == 0 and after_clear["quickCount"] == 4, after_clear
    report["checks"]["clearRestoresQuickPrompts"] = after_clear
    print("  [ok] clear restores quick prompts:", after_clear)

    # ===== 2. Chapter 1 Act 1 (一·译云) — Full-width PDF + Compact Header =====
    ev("(()=>{ openProject(1); return 'ok'; })()")
    time.sleep(1.2)
    frame_ev("""(()=>{
        s.id = 'de';
        resetProof('de');
        jump('proof', null, false);
        return 'ok';
    })()""")
    time.sleep(1.4)

    de_pdf = frame_ev("""(()=>{
        const wb = document.querySelector('.pdfWorkbench')?.getBoundingClientRect();
        const hd = document.querySelector('.pdfWorkbenchHead')?.getBoundingClientRect();
        const stage = document.querySelector('#pdfReaderStage')?.getBoundingClientRect();
        const frame = document.querySelector('#fullPdfFrame');
        const fullBtn = document.querySelector('.pdfActionBtn.isPrimary');
        const dlBtn = document.querySelector('.pdfActionBtn[download]');
        return {
            iframeSrc: frame?.getAttribute('src') || '',
            endsWithFitH: (frame?.getAttribute('src') || '').endsWith('#navpanes=0&view=FitH'),
            hasPageHash: (frame?.getAttribute('src') || '').includes('#page='),
            fullBtnHref: fullBtn?.getAttribute('href') || '',
            dlBtnHref: dlBtn?.getAttribute('href') || '',
            tabCount: document.querySelectorAll('.pdfFileTab').length,
            redundantInfoRowCount: document.querySelectorAll('.pdfInfoTipRow, .pdfActiveFileMeta, .pdfGentleTip').length,
            headHeight: hd ? Math.round(hd.height) : 0,
            wbHeight: wb ? Math.round(wb.height) : 0,
            pdfHeight: stage ? Math.round(stage.height) : 0,
            pdfHeightRatio: (wb && stage) ? Number((stage.height / wb.height).toFixed(3)) : 0,
            wbWidthRatio: wb ? Number((wb.width / window.innerWidth).toFixed(3)) : 0
        };
    })()""")
    assert de_pdf["endsWithFitH"] is True and de_pdf["hasPageHash"] is False, de_pdf
    assert de_pdf["redundantInfoRowCount"] == 0, de_pdf
    assert de_pdf["headHeight"] <= 56, de_pdf
    assert de_pdf["pdfHeightRatio"] >= 0.90, de_pdf
    assert de_pdf["fullBtnHref"].endswith("#navpanes=0&view=FitH"), de_pdf
    assert not de_pdf["dlBtnHref"].includes("#") if hasattr(str, "includes") else ("#" not in de_pdf["dlBtnHref"]), de_pdf
    report["checks"]["ch1PdfFullWidth1305"] = de_pdf
    print("  [ok] ch1PdfFullWidth1305:", de_pdf)
    check_overflow("ch1-proof-de-1305", 1305, 863, check_frame=True)
    shot("04-ch1-proof-de-fullwidth-1305", delay=0.9)

    set_vp(1500, 863)
    time.sleep(0.8)
    check_overflow("ch1-proof-de-1500", 1500, 863, check_frame=True)
    shot("05-ch1-proof-de-fullwidth-1500", delay=0.9)
    set_vp(1305, 863)

    # Switch to ITF 2023 -> verify #navpanes=0&view=FitH preserved
    frame_ev('(()=>{ document.querySelector(\'[data-a="pickDoc-itf-2023"]\').click(); return "ok"; })()')
    time.sleep(1.3)
    itf_src = frame_ev("document.querySelector('#fullPdfFrame')?.getAttribute('src') || ''")
    assert itf_src.endswith("itf-2023.pdf#navpanes=0&view=FitH") and "#page=" not in itf_src, itf_src
    report["checks"]["itf2023ViewerSrc"] = itf_src
    shot("06-ch1-proof-de-itf2023-1305", delay=0.9)

    # Switch back to de-1970-2022
    frame_ev('(()=>{ document.querySelector(\'[data-a="pickDoc-de-1970-2022"]\').click(); return "ok"; })()')
    time.sleep(1.0)

    # ===== 3. Chapter 1 Right-Side Full-Height Old Monkey Drawer + Quick Prompt Click -> DeepSeek =====
    frame_ev("(()=>{ document.querySelector('#monkeyFloatBtn').click(); return 'opened'; })()")
    time.sleep(0.45)

    drawer_empty = frame_ev("""(()=>{
        const dr = document.querySelector('#monkeyFloatDrawer')?.getBoundingClientRect();
        const bd = document.querySelector('#monkeyFloatBackdrop')?.getBoundingClientRect();
        return {
            open: !!dr,
            hasBackdrop: !!(bd && bd.width > 0 && bd.height > 0),
            width: dr ? Math.round(dr.width) : 0,
            height: dr ? Math.round(dr.height) : 0,
            heightRatio: dr ? Number((dr.height / window.innerHeight).toFixed(3)) : 0,
            connText: document.querySelector('.mfConnDot')?.textContent?.trim() || '',
            quickCount: document.querySelectorAll('[data-mf-quick]').length,
            quickInsideLog: !!document.querySelector('#mfLog [data-quick-prompts-box]')
        };
    })()""")
    assert drawer_empty["open"] and drawer_empty["hasBackdrop"], drawer_empty
    assert 460 <= drawer_empty["width"] <= 500, drawer_empty
    assert drawer_empty["heightRatio"] >= 0.85, drawer_empty
    assert "DeepSeek 实时已连通" in drawer_empty["connText"], drawer_empty
    assert drawer_empty["quickCount"] == 4 and drawer_empty["quickInsideLog"] is True, drawer_empty
    report["checks"]["ch1DrawerWelcome1305"] = drawer_empty
    print("  [ok] ch1DrawerWelcome1305:", drawer_empty)
    shot("07-ch1-monkey-drawer-welcome-1305", delay=0.5)

    # Click quick prompt #1 ("30天死亡口径和每10万人死亡率怎么理解？") -> assert immediate hide + DeepSeek reply!
    t_send_2 = time.time()
    frame_ev('(()=>{ document.querySelector(\'[data-mf-quick="1"]\').click(); return "clicked"; })()')
    time.sleep(0.25)
    drawer_pending = frame_ev("""({
        quickCount: document.querySelectorAll('[data-mf-quick]').length,
        quickBoxCount: document.querySelectorAll('[data-quick-prompts-box]').length,
        hasThinking: !!document.querySelector('#mfThinkingMsg')
    })""")
    assert drawer_pending["quickCount"] == 0 and drawer_pending["quickBoxCount"] == 0, drawer_pending

    wait_monkey_reply(2, timeout_sec=45)
    t_elapsed_2 = round((time.time() - t_send_2) * 1000)

    # Send a second message: English/German sentence translation right inside the Ch1 drawer
    t_send_3 = time.time()
    frame_ev("""(()=>{
        const inp = document.querySelector('#mfInput');
        inp.value = '请翻译这段德英原件句子：2.788 Getötete on rural roads (Außerorts); serious injuries are defined as hospitalised for at least 24 hours.';
        document.querySelector('#mfForm').requestSubmit();
        return 'submitted';
    })()""")
    time.sleep(0.25)
    wait_monkey_reply(4, timeout_sec=45)
    t_elapsed_3 = round((time.time() - t_send_3) * 1000)

    drawer_after = frame_ev("""(()=>{
        const msgs = document.querySelectorAll('#mfLog .mfMsg');
        const assistantTexts = Array.from(document.querySelectorAll('#mfLog .mfMsg.isAssistant .mfMsgBody')).map(el => el.textContent || '');
        return {
            domMsgCount: msgs.length,
            quickCountAfter: document.querySelectorAll('[data-mf-quick]').length,
            quickBoxCountAfter: document.querySelectorAll('[data-quick-prompts-box]').length,
            hasClearBtn: !!document.querySelector('#mfClearBtn'),
            hasRawDoubleAsterisk: assistantTexts.some(t => t.includes('**')),
            lastAssistantPreview: (assistantTexts.at(-1) || '').slice(0, 120)
        };
    })()""")
    host_after = ev("""JSON.stringify((()=>{
        const ms = DaoanMonkeyAgent.getState().messages;
        return {
            totalMsgs: ms.length,
            providers: ms.filter(m => m.role === 'assistant').map(m => m.provider),
            latencies: ms.filter(m => m.role === 'assistant').map(m => m.latencyMs)
        };
    })())""")
    assert drawer_after["domMsgCount"] == 4, drawer_after
    assert drawer_after["quickCountAfter"] == 0 and drawer_after["quickBoxCountAfter"] == 0, drawer_after
    assert drawer_after["hasRawDoubleAsterisk"] is False, drawer_after
    assert host_after["providers"] == ["deepseek", "deepseek"], host_after
    report["checks"]["ch1DrawerDeepSeekChat"] = {
        **drawer_after,
        "quickCountDuringPending": drawer_pending["quickCount"],
        "providers": host_after["providers"],
        "latenciesMs": host_after["latencies"],
        "e2eQuickMs": t_elapsed_2,
        "e2eTranslateMs": t_elapsed_3,
    }
    print("  [ok] ch1DrawerDeepSeekChat:", {k: v for k, v in report["checks"]["ch1DrawerDeepSeekChat"].items() if k != "lastAssistantPreview"})
    shot("08-ch1-monkey-drawer-deepseek-1305", delay=0.5)

    set_vp(1500, 863)
    check_overflow("ch1-monkey-drawer-1500", 1500, 863, check_frame=True)
    shot("09-ch1-monkey-drawer-deepseek-1500", delay=0.5)
    set_vp(1305, 863)

    # Test backdrop click closes drawer, re-open & Esc closes drawer
    frame_ev("(()=>{ document.querySelector('#monkeyFloatBackdrop').click(); return 'closed'; })()")
    time.sleep(0.3)
    assert frame_ev("!document.querySelector('#monkeyFloatDrawer')"), "Backdrop click must close drawer"
    frame_ev("(()=>{ document.querySelector('#monkeyFloatBtn').click(); return 'reopened'; })()")
    time.sleep(0.3)
    frame_ev("(()=>{ document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); return 'esc'; })()")
    time.sleep(0.3)
    assert frame_ev("!document.querySelector('#monkeyFloatDrawer')"), "Esc must close drawer"

    # ===== 4. Pack 「法器 · 老猴子」 Drawer Sync & Spacious Width =====
    ev("(()=>{ DaoanChapterPack.openTool('faqi'); return 'ok'; })()")
    time.sleep(0.55)
    pack_faqi = ev("""JSON.stringify((()=>{
        const wb = document.querySelector('.dcp-drawer-body .faqi-chat-workbench')?.getBoundingClientRect();
        const stg = document.querySelector('.dcp-drawer-body .faqi-stage')?.getBoundingClientRect();
        return {
            activeTool: DaoanChapterPack.getState().activeTool,
            msgCount: document.querySelectorAll('.dcp-drawer-body .faqi-msg').length,
            quickCount: document.querySelectorAll('.dcp-drawer-body [data-faqi-quick]').length,
            wbRatio: (wb && stg) ? Number((wb.width / stg.width).toFixed(3)) : 0,
            wbWidth: wb ? Math.round(wb.width) : 0,
            wbHeight: wb ? Math.round(wb.height) : 0,
            hasRawDoubleAsterisk: Array.from(document.querySelectorAll('.dcp-drawer-body .faqi-msg-body')).some(el => (el.textContent || '').includes('**'))
        };
    })())""")
    assert pack_faqi["activeTool"] == "faqi" and pack_faqi["msgCount"] == 4 and pack_faqi["quickCount"] == 0, pack_faqi
    assert pack_faqi["wbRatio"] >= 0.62 and not pack_faqi["hasRawDoubleAsterisk"], pack_faqi
    report["checks"]["packFaqiSpaciousSync"] = pack_faqi
    print("  [ok] packFaqiSpaciousSync:", pack_faqi)
    shot("10-ch1-pack-faqi-synced-1305", delay=0.5)
    ev("(()=>{ DaoanChapterPack.closeTool(); return 'ok'; })()")
    time.sleep(0.4)

    # ===== 5. Meditation No-AI Lock (禁字诀) across all 3 UI surfaces + Backend 403 =====
    frame_ev("""(()=>{
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-pnote="trendStart"]', '2013年 3,339人');
        setVal('[data-pnote="trendEnd"]', '2022年 2,788人');
        document.querySelector('[data-a="trendDir-down"]').click();
        setVal('[data-pnote="scopeNote"]', 'BASt/ITF 30日死亡口径，留意德语千分位小数点');
        setVal('[data-pnote="featuresNote"]', '城外普通公路致死占比高，高龄行人突出');
        document.querySelector('#stoneSealBtn').click();
        return 'stamped';
    })()""")
    time.sleep(0.35)
    frame_ev("(()=>{ jump('sit', null, false); return 'ok'; })()")
    time.sleep(0.5)
    frame_ev('(()=>{ document.querySelector(\'[data-a="light"]\').click(); return "lit"; })()')
    time.sleep(0.5)

    med_lock = ev("""JSON.stringify({
        noAiActive: state.noAiActive,
        topbarSealed: document.querySelector('.nav-tab[data-tab="faqi"]').classList.contains('is-noai-sealed'),
        packFaqiSealed: document.querySelector('.dcp-tool[data-tool="faqi"]').classList.contains('is-sealed'),
        packOpenAttempt: DaoanChapterPack.openTool('faqi'),
        agentSendBlocked: DaoanMonkeyAgent.send('试图绕过打坐禁字诀').blocked,
        frameMonkeyHidden: document.getElementById('guanlanStage').contentDocument.querySelector('#monkeyFloatRoot').hidden,
        frameMonkeyBtnCount: document.getElementById('guanlanStage').contentDocument.querySelectorAll('#monkeyFloatBtn').length
    })""")
    assert med_lock["noAiActive"] is True and med_lock["topbarSealed"] and med_lock["packFaqiSealed"], med_lock
    assert med_lock["packOpenAttempt"] is False and med_lock["agentSendBlocked"] is True, med_lock
    assert med_lock["frameMonkeyHidden"] and med_lock["frameMonkeyBtnCount"] == 0, med_lock
    report["checks"]["meditationTripleLock"] = med_lock
    print("  [ok] meditationTripleLock:", med_lock)
    shot("11-ch1-meditation-noai-locked-1305", delay=0.5)

    # Seal meditation so mobile checks can inspect both Faqi and Ch1 Proof + Drawer
    frame_ev("""(()=>{
        s.skip = true;
        s.started = Date.now() - 310000;
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-note="what"]', '德国近十年道路死亡人数整体下行。');
        setVal('[data-note="why"]', '严格法规与基础设施安全改造共同作用。');
        document.querySelector('[data-a="predict-europe"]').click();
        setVal('[data-note="reason"]', '北欧及西欧国家每十万人死亡率全球领先。');
        redraw();
        document.querySelector('#sealSitBtn').click();
        return 'sealed';
    })()""")
    time.sleep(0.6)

    # ===== 6. Mobile 390x844 Viewport Checks =====
    set_vp(390, 844)
    ev("(()=>{ openView('home'); openView('faqi'); return 'ok'; })()")
    time.sleep(0.6)
    check_overflow("faqi-mobile-390", 390, 844, check_frame=False)
    shot("12-faqi-mobile-390", delay=0.5)

    ev("(()=>{ openProject(1); return 'ok'; })()")
    time.sleep(0.7)
    frame_ev("(()=>{ s.id = 'de'; resetProof('de'); jump('proof', null, false); return 'ok'; })()")
    time.sleep(1.1)
    check_overflow("ch1-proof-de-mobile-390", 390, 844, check_frame=True)
    shot("13-ch1-proof-de-mobile-390", delay=0.7)

    frame_ev("(()=>{ document.querySelector('#monkeyFloatBtn').click(); return 'opened'; })()")
    time.sleep(0.5)
    check_overflow("ch1-monkey-drawer-mobile-390", 390, 844, check_frame=True)
    shot("14-ch1-monkey-drawer-mobile-390", delay=0.5)

    # Restore desktop viewport & stop capture
    set_vp(1305, 863)
    cap = call("capture", "stop")
    console_errors = [
        e for e in (cap.get("console") or [])
        if str(e.get("level", "")).lower() in ("error", "severe")
    ]
    page_errors = cap.get("errors") or cap.get("pageErrors") or []
    report["checks"]["consoleErrorCount"] = len(console_errors)
    report["checks"]["pageErrorCount"] = len(page_errors)
    report["checks"]["consoleErrors"] = console_errors[:10]
    report["checks"]["pageErrors"] = page_errors[:10]

    out_json = json.dumps(report, ensure_ascii=False, indent=2)
    assert not SK_KEY_RE.search(out_json), "Key leak detected in verification JSON!"
    (OUT / "verification.json").write_text(out_json, encoding="utf-8")
    print(json.dumps({
        "ok": True,
        "screenshots": len(report["screenshots"]),
        "consoleErrorCount": len(console_errors),
        "pageErrorCount": len(page_errors),
        "out": str(OUT),
    }, ensure_ascii=False, indent=2))
    assert len(console_errors) == 0, f"Console errors found: {console_errors}"
    assert len(page_errors) == 0, f"Page errors found: {page_errors}"


if __name__ == "__main__":
    main()
