#!/usr/bin/env python3
"""Comprehensive Orca built-in browser E2E & visual QA for:
1) Chapter 1 Act 1 (一·译云) Full-PDF wide workbench (62-66% left full PDF + 34-38% right 3-item notes, zero excerpts, zero bronze mirror).
2) Global unified 「法器 = 老猴子 (DeepSeek Chat Agent)」 across topbar #view-faqi, pack drawer, and Chapter 1 bottom-right floating Old Monkey avatar/drawer with real-time sync and strict Act 3 meditation (noAiActive) lock.
3) 3 viewports (1305x863, 1500x863, 390x844), zero horizontal overflow, zero console errors, legacy v3 save compatibility.
"""
import argparse
import json
import shutil
import subprocess
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-one/fullpdf-monkey-agent-2026-12-16"
ORCA_BIN = "/Applications/Orca.app/Contents/Resources/bin/orca"

HTTP_PATHS = [
    "/platform-v2/student.html",
    "/platform-v2/monkey-agent.js",
    "/platform-v2/data.js",
    "/platform-v2/chapter-pack.js",
    "/platform-v2/ch1-wuzhou.js",
    "/platform-v2/ch1-guanlan/index.html",
    "/platform-v2/ch1-guanlan/real-archives.js",
    "/platform-v2/ch1-guanlan/reports.js",
    "/platform-v2/ch1-guanlan/play.js",
    "/platform-v2/ch1-guanlan/embedded.css",
    "/platform-v2/ch1-guanlan/bridge.js",
    "/platform-v2/ch1-guanlan/assets/old-monkey-avatar.jpg",
    "/platform-v2/assets/ch1-reports/de/de-1970-2022.pdf",
    "/platform-v2/assets/ch1-reports/uk/uk-2016.pdf",
    "/platform-v2/assets/ch1-reports/us/us-2019.pdf",
    "/platform-v2/assets/ch1-reports/fr/fr-2021.pdf",
    "/platform-v2/assets/ch1-reports/intl/itf-2023.pdf",
    "/platform-v2/assets/ch1-reports/intl/itf-2017.pdf",
    "/platform-v2/assets/ch1-reports/intl/who-2023.pdf",
]


def run_http_checks():
    out = []
    for p in HTTP_PATHS:
        req = urllib.request.Request("http://127.0.0.1:8906" + p, method="HEAD")
        with urllib.request.urlopen(req, timeout=5) as resp:
            out.append({"path": p, "status": resp.status})
            assert resp.status == 200, f"HTTP {resp.status} for {p}"
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--page", required=True)
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    report = {
        "httpChecks": run_http_checks(),
        "screenshots": [],
        "checks": {},
        "viewports": [],
    }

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

    call("capture", "start")
    set_vp(1305, 863)
    call("goto", "--url", "http://127.0.0.1:8906/platform-v2/student.html")
    time.sleep(1.0)

    # Login if redirected to student-login.html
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

    # 1. Legacy v3 save compatibility check (old country 'br' + old mirror/firefly aiUsage)
    legacy_key = ev("JSON.stringify(DaoanCh1.storageKey())")
    ev(f"""(()=>{{
        localStorage.setItem({json.dumps(legacy_key)}, JSON.stringify({{
            v: 3, scene: 'proof', id: 'br', proof: {{}}, aiUsage: {{ mirror: [{{id:'br',line:0}}], firefly: [{{q:'old'}}] }},
            weighings: [], cleared: ['br'], notes: {{}}, log: []
        }}));
        localStorage.removeItem('daoan.monkey.agent.v1:' + encodeURIComponent(__DAOAN_AUTH__.studentSession.account));
        return 'seeded';
    }})()""")
    call("goto", "--url", "http://127.0.0.1:8906/platform-v2/student.html")
    time.sleep(0.9)
    ev("(()=>{ openProject(1); return 'ok'; })()")
    time.sleep(1.2)
    legacy_res = frame_ev("({scene: s.scene, id: s.id, legacyId: s.legacyId, hasDocs: Array.isArray(s.aiUsage.docs), mirrorKept: s.aiUsage.mirror.length})")
    assert legacy_res["id"] != "br" and legacy_res["legacyId"] == "br", legacy_res
    assert legacy_res["hasDocs"] is True and legacy_res["mirrorKept"] == 1, legacy_res
    report["checks"]["legacyV3Compat"] = legacy_res
    print("  [ok] legacy v3 compat:", legacy_res)

    # Clear storage for clean walkthrough
    ev(f"""(()=>{{
        localStorage.removeItem({json.dumps(legacy_key)});
        localStorage.removeItem('daoan.monkey.agent.v1:' + encodeURIComponent(__DAOAN_AUTH__.studentSession.account));
        return 'cleared';
    }})()""")
    call("goto", "--url", "http://127.0.0.1:8906/platform-v2/student.html")
    time.sleep(0.9)
    set_vp(1305, 863)

    # 2. Topbar 「法器」 -> Old Monkey DeepSeek Chat Workbench (1305x863 & 1500x863)
    ev("(()=>{ document.querySelector('.nav-tab[data-tab=\"faqi\"]').click(); return 'clicked'; })()")
    time.sleep(0.5)
    faqi_init = ev("""JSON.stringify({
        view: state.view,
        hasForm: !!document.querySelector('#faqiChatForm'),
        hasInput: !!document.querySelector('#faqiChatInput'),
        quickCount: document.querySelectorAll('[data-faqi-quick]').length,
        hasAvatar: !!document.querySelector('.faqi-monkey-medallion img'),
        hasOldMirrorImg: !!document.querySelector('.faqi-mirror-img')
    })""")
    assert faqi_init["view"] == "faqi" and faqi_init["hasForm"] and faqi_init["quickCount"] == 4 and faqi_init["hasAvatar"] and not faqi_init["hasOldMirrorImg"], faqi_init

    # Click quick prompt #1 (30天死亡口径和每10万人死亡率怎么理解？)
    ev("(()=>{ document.querySelector('[data-faqi-quick=\"1\"]').click(); return 'ok'; })()")
    time.sleep(0.35)
    # Type & submit foreign translation sentence
    ev("""(()=>{
        const inp = document.querySelector('#faqiChatInput');
        inp.value = 'Road fatalities (killed within 30 days) per 100 000 inhabitants; 2.788 Getötete, 2023 H1 provisional.';
        document.querySelector('#faqiChatForm').requestSubmit();
        return 'ok';
    })()""")
    time.sleep(0.45)
    faqi_chat = ev("""JSON.stringify({
        msgCount: DaoanMonkeyAgent.getState().messages.length,
        lastReply: DaoanMonkeyAgent.getState().messages.at(-1)?.text || '',
        logTop: state.aiLogs[0]?.note || '',
        logTool: state.aiLogs[0]?.tool || ''
    })""")
    assert faqi_chat["msgCount"] == 4, faqi_chat
    assert "30 天死亡统计口径" in faqi_chat["lastReply"] and "千分位" in faqi_chat["lastReply"] and "暂定" in faqi_chat["lastReply"], faqi_chat
    assert "老猴子" in faqi_chat["logTool"], faqi_chat
    report["checks"]["topbarFaqiChat"] = {
        "msgCount": faqi_chat["msgCount"],
        "logTop": faqi_chat["logTop"],
        "quickCount": faqi_init["quickCount"],
    }
    check_overflow("faqi-topbar-1305", 1305, 863, check_frame=False)
    shot("01-faqi-topbar-1305")

    set_vp(1500, 863)
    check_overflow("faqi-topbar-1500", 1500, 863, check_frame=False)
    shot("02-faqi-topbar-1500")
    set_vp(1305, 863)

    # 3. Enter Chapter 1 -> Verify single-country doc counts across de/dk/uk/us/fr & jp
    ev("(()=>{ openProject(1); return 'ok'; })()")
    time.sleep(1.2)
    doc_counts = frame_ev("""({
        totalCountries: COUNTRIES.length,
        de: C('de').documents.length,
        deFirst: C('de').documents[0]?.sourceId,
        deHasPageHash: C('de').documents.some(d => String(d.fullHref || '').includes('#page=')),
        dk: C('dk').documents.length,
        uk: C('uk').documents.length,
        us: C('us').documents.length,
        fr: C('fr').documents.length,
        jp: C('jp').documents.length,
        jpFirst: C('jp').documents[0]?.sourceId,
        se: C('se').documents.length,
        au: C('au').documents.length,
        za: C('za').documents.length
    })""")
    assert doc_counts["totalCountries"] == 43, doc_counts
    assert doc_counts["de"] == 12 and doc_counts["deFirst"] == "de-1970-2022" and not doc_counts["deHasPageHash"], doc_counts
    assert doc_counts["dk"] == 19 and doc_counts["uk"] == 18 and doc_counts["us"] == 20 and doc_counts["fr"] == 21, doc_counts
    assert doc_counts["jp"] == 11 and doc_counts["jpFirst"] == "itf-2023", doc_counts
    report["checks"]["countryDocCounts"] = doc_counts
    print("  [ok] countryDocCounts:", doc_counts)

    # 4. Act 1 (一·译云) — Germany (12 full PDFs)
    frame_ev("""(()=>{
        s.id = 'de';
        resetProof('de');
        jump('proof', null, false);
        return 'ok';
    })()""")
    time.sleep(1.2)

    de_proof = frame_ev("""(()=>{
        const wb = document.querySelector('.pdfWorkbench')?.getBoundingClientRect();
        const side = document.querySelector('.proofSideFullPdf')?.getBoundingClientRect();
        const frame = document.querySelector('#fullPdfFrame');
        const fab = document.querySelector('#monkeyFloatBtn')?.getBoundingClientRect();
        const seal = document.querySelector('#stoneSealBtn')?.getBoundingClientRect();
        return {
            tabCount: document.querySelectorAll('.pdfFileTab').length,
            firstTab: document.querySelector('.pdfFileTab')?.textContent?.trim(),
            secondTab: document.querySelectorAll('.pdfFileTab')[1]?.textContent?.trim(),
            iframeSrc: frame?.getAttribute('src') || '',
            hasPageHash: (frame?.getAttribute('src') || '').includes('#page='),
            hasMirrorLens: !!document.querySelector('#mirrorLens'),
            hasSentenceBlock: !!document.querySelector('.sentenceBlock'),
            hasDeskToolsBar: !!document.querySelector('.deskToolsBar'),
            hasFullscreenLink: !!document.querySelector('.pdfActionBtn.isPrimary'),
            hasDownloadLink: !!document.querySelector('.pdfActionBtn[download]'),
            gentleTip: document.querySelector('.pdfGentleTip')?.textContent?.trim() || '',
            wbRatio: wb ? Number((wb.width / window.innerWidth).toFixed(3)) : 0,
            wbHeight: wb ? Math.round(wb.height) : 0,
            sideWidth: side ? Math.round(side.width) : 0,
            fabVisible: !!(fab && fab.width >= 44 && fab.height >= 44),
            sealAndFabOverlap: !!(fab && seal && !(seal.right < fab.left || seal.left > fab.right || seal.bottom < fab.top || seal.top > fab.bottom))
        };
    })()""")
    assert de_proof["tabCount"] == 12, de_proof
    assert not de_proof["hasPageHash"], de_proof
    assert not de_proof["hasMirrorLens"] and not de_proof["hasSentenceBlock"] and not de_proof["hasDeskToolsBar"], de_proof
    assert de_proof["hasFullscreenLink"] and de_proof["hasDownloadLink"], de_proof
    assert "Germany" in de_proof["gentleTip"] and "老猴子" in de_proof["gentleTip"], de_proof
    assert 0.62 <= de_proof["wbRatio"] <= 0.66, de_proof
    assert de_proof["fabVisible"] and not de_proof["sealAndFabOverlap"], de_proof
    report["checks"]["deProof1305"] = de_proof
    print("  [ok] deProof1305:", de_proof)
    check_overflow("ch1-proof-de-1305", 1305, 863, check_frame=True)
    shot("03-ch1-proof-de-1305", delay=0.8)

    # 1500x863 check for Germany proof
    set_vp(1500, 863)
    time.sleep(0.8)
    check_overflow("ch1-proof-de-1500", 1500, 863, check_frame=True)
    shot("04-ch1-proof-de-1500", delay=0.8)
    set_vp(1305, 863)

    # Switch PDF tab to ITF 2023 and verify clean full PDF src
    frame_ev("(()=>{ document.querySelector('[data-a=\"pickDoc-itf-2023\"]').click(); return 'ok'; })()")
    time.sleep(1.0)
    de_itf = frame_ev("({src: document.querySelector('#fullPdfFrame')?.getAttribute('src'), active: document.querySelector('.pdfFileTab.active')?.textContent?.trim()})")
    assert de_itf["src"].endswith("itf-2023.pdf") and "#page=" not in de_itf["src"], de_itf
    shot("05-ch1-proof-de-itf2023-1305", delay=0.8)

    # Switch back to de-1970-2022 & test floating Old Monkey drawer!
    frame_ev("(()=>{ document.querySelector('[data-a=\"pickDoc-de-1970-2022\"]').click(); return 'ok'; })()")
    time.sleep(0.8)
    frame_ev("(()=>{ document.querySelector('#monkeyFloatBtn').click(); return 'ok'; })()")
    time.sleep(0.45)

    drawer_check = frame_ev("""(()=>{
        const dr = document.querySelector('#monkeyFloatDrawer')?.getBoundingClientRect();
        const wb = document.querySelector('.pdfWorkbench')?.getBoundingClientRect();
        const msgs = document.querySelectorAll('.mfMsg').length;
        return {
            open: !!dr,
            syncedMsgsFromTopbar: msgs,
            drawerLeft: dr ? Math.round(dr.left) : 0,
            pdfRight: wb ? Math.round(wb.right) : 0,
            doesNotObscurePdf: !!(dr && wb && dr.left >= wb.right - 2)
        };
    })()""")
    assert drawer_check["open"] and drawer_check["syncedMsgsFromTopbar"] == 4 and drawer_check["doesNotObscurePdf"], drawer_check

    # Send a message inside Ch1 floating Old Monkey drawer -> verify sync back to host DaoanMonkeyAgent
    frame_ev("(()=>{ document.querySelector('[data-mf-quick=\"2\"]').click(); return 'ok'; })()")
    time.sleep(0.45)
    sync_back = ev("""JSON.stringify({
        totalMsgs: DaoanMonkeyAgent.getState().messages.length,
        lastReply: DaoanMonkeyAgent.getState().messages.at(-1)?.text || ''
    })""")
    assert sync_back["totalMsgs"] == 6 and "Germany" in sync_back["lastReply"], sync_back
    report["checks"]["floatingMonkeySync"] = {**drawer_check, "afterFloatSendMsgs": sync_back["totalMsgs"]}
    print("  [ok] floatingMonkeySync:", report["checks"]["floatingMonkeySync"])
    shot("06-ch1-proof-de-monkey-drawer-1305", delay=0.5)

    # Press Escape -> floating Old Monkey closes cleanly
    frame_ev("(()=>{ document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); return 'ok'; })()")
    time.sleep(0.3)
    assert frame_ev("!document.querySelector('#monkeyFloatDrawer')"), "Drawer should close on Esc"

    # Fill 3 right-side notes on Germany, verify fillCurDoc adds clean filename (no #page=), stamp neutrally
    frame_ev("""(()=>{
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-pnote="trendStart"]', '2013年 3,339人');
        setVal('[data-pnote="trendEnd"]', '2022年 2,788人');
        document.querySelector('[data-a="trendDir-down"]').click();
        document.querySelector('[data-a="fillCurDoc"]').click();
        setVal('[data-pnote="scopeNote"]', '30日死亡口径，留意德语千分位小数点（2.788 = 2,788）');
        setVal('[data-pnote="featuresNote"]', '城外普通公路致死占比高，高龄行人及骑行者安全突出');
        return 'filled';
    })()""")
    time.sleep(0.35)
    fill_check = frame_ev("""({
        sourceVal: document.querySelector('[data-pnote="trendSource"]')?.value || '',
        sealEnabled: !document.querySelector('#stoneSealBtn')?.disabled
    })""")
    assert "Traffic and Accidents Data Summary 1970-2022.pdf" in fill_check["sourceVal"] and "p." not in fill_check["sourceVal"], fill_check
    assert fill_check["sealEnabled"], fill_check
    frame_ev("(()=>{ document.querySelector('#stoneSealBtn').click(); return 'stamped'; })()")
    time.sleep(0.45)
    assert frame_ev("!!document.querySelector('#finishProofBtn')"), "Finish proof button should appear after stamping"

    # 5. Act 1 (一·译云) — Japan (11 ITF full PDFs, 2013-2023)
    frame_ev("""(()=>{
        s.id = 'jp';
        resetProof('jp');
        jump('proof', null, false);
        return 'ok';
    })()""")
    time.sleep(1.1)
    jp_proof = frame_ev("""({
        tabCount: document.querySelectorAll('.pdfFileTab').length,
        tabs: Array.from(document.querySelectorAll('.pdfFileTab')).map(b => b.textContent.trim()),
        iframeSrc: document.querySelector('#fullPdfFrame')?.getAttribute('src') || '',
        tip: document.querySelector('.pdfGentleTip')?.textContent?.trim() || '',
        fabVisible: !!document.querySelector('#monkeyFloatBtn')
    })""")
    assert jp_proof["tabCount"] == 11 and jp_proof["tabs"][0] == "ITF 2023" and jp_proof["tabs"][-1] == "ITF 2013", jp_proof
    assert "#page=" not in jp_proof["iframeSrc"] and "Japan" in jp_proof["tip"] and jp_proof["fabVisible"], jp_proof
    frame_ev("(()=>{ document.querySelector('[data-a=\"pickDoc-itf-2017\"]').click(); return 'ok'; })()")
    time.sleep(0.9)
    assert frame_ev("document.querySelector('#fullPdfFrame').getAttribute('src').endsWith('itf-2017.pdf')"), "Japan ITF 2017 failed"
    report["checks"]["jpProof1305"] = {"tabCount": jp_proof["tabCount"], "first": jp_proof["tabs"][0], "last": jp_proof["tabs"][-1]}
    shot("07-ch1-proof-jp-1305", delay=0.7)

    # Complete Japan proof -> proceed to Act 2 (二·归一)
    frame_ev("""(()=>{
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-pnote="trendStart"]', '2013年 5,165人');
        setVal('[data-pnote="trendEnd"]', '2022年 3,215人');
        document.querySelector('[data-a="trendDir-down"]').click();
        setVal('[data-pnote="scopeNote"]', 'ITF 30日死亡口径，区别于警察厅24小时口径');
        setVal('[data-pnote="featuresNote"]', '老龄化显著，65岁以上高龄行人与骑行者占比高');
        document.querySelector('#stoneSealBtn').click();
        return 'ok';
    })()""")
    time.sleep(0.35)
    frame_ev("(()=>{ document.querySelector('#finishProofBtn').click(); return 'ok'; })()")
    time.sleep(0.8)
    scale_check = frame_ev("({scene: s.scene, fabVisible: !!document.querySelector('#monkeyFloatBtn'), hasScaleTabs: document.querySelectorAll('.scaleSubTab').length})")
    assert scale_check["scene"] == "scale" and scale_check["fabVisible"] and scale_check["hasScaleTabs"] == 2, scale_check
    shot("08-ch1-scale-1305", delay=0.5)

    # Complete Act 2 Part A & Part B -> proceed to Act 3 (三·打坐五分)
    frame_ev("""(()=>{
        document.querySelector('[data-a="pickInd-pop100k"]').click();
        document.querySelector('[data-a="matchDef-pop100k_pop"]').click();
        document.querySelector('[data-a="matchDef-veh10k_veh"]').click();
        document.querySelector('[data-a="matchDef-vkt100m_vkt"]').click();
        document.querySelector('[data-a="scaleTab-convert"]').click();
        return 'ok';
    })()""")
    time.sleep(0.35)
    frame_ev("""(()=>{
        const c = own();
        const conv = c.conversion;
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-snote="numInput"]', String(conv.numerator.value));
        setVal('[data-snote="denInput"]', String(conv.denominator.value));
        document.querySelector('.factorBtn')?.click();
        setVal('[data-snote="calcInput"]', String(conv.expected ?? 2.57));
        document.querySelector('#scaleWeighBtn').click();
        return 'ok';
    })()""")
    time.sleep(0.5)
    frame_ev("(()=>{ jump('sit', null, false); return 'ok'; })()")
    time.sleep(0.5)

    # Start 300s Meditation (点炉入定) -> verify STRICT DOUBLE NO-AI LOCK!
    frame_ev("(()=>{ document.querySelector('[data-a=\"light\"]').click(); return 'ok'; })()")
    time.sleep(0.5)
    lock_check = ev("""JSON.stringify({
        noAiActive: state.noAiActive,
        noAiMode: state.noAiMode,
        topbarSealed: document.querySelector('.nav-tab[data-tab=\"faqi\"]').classList.contains('is-noai-sealed'),
        topbarAriaDisabled: document.querySelector('.nav-tab[data-tab=\"faqi\"]').getAttribute('aria-disabled'),
        topbarSealStripVisible: !document.querySelector('.nav-tab[data-tab=\"faqi\"] .nav-seal-strip').hidden,
        packFaqiSealed: document.querySelector('.dcp-tool[data-tool=\"faqi\"]').classList.contains('is-sealed'),
        packOpenFaqiAttempt: DaoanChapterPack.openTool('faqi'),
        agentSendBlocked: DaoanMonkeyAgent.send('想绕过禁字诀').blocked,
        frameMonkeyHidden: document.getElementById('guanlanStage').contentDocument.querySelector('#monkeyFloatRoot').hidden,
        frameMonkeyBtnCount: document.getElementById('guanlanStage').contentDocument.querySelectorAll('#monkeyFloatBtn').length,
        frameMonkeyDrawerCount: document.getElementById('guanlanStage').contentDocument.querySelectorAll('#monkeyFloatDrawer').length
    })""")
    assert lock_check["noAiActive"] is True, lock_check
    assert lock_check["topbarSealed"] and lock_check["topbarAriaDisabled"] == "true" and lock_check["topbarSealStripVisible"], lock_check
    assert lock_check["packFaqiSealed"] and lock_check["packOpenFaqiAttempt"] is False, lock_check
    assert lock_check["agentSendBlocked"] is True, lock_check
    assert lock_check["frameMonkeyHidden"] and lock_check["frameMonkeyBtnCount"] == 0 and lock_check["frameMonkeyDrawerCount"] == 0, lock_check
    report["checks"]["meditationNoAiLock"] = lock_check
    print("  [ok] meditationNoAiLock:", lock_check)
    shot("09-ch1-sit-noai-locked-1305", delay=0.5)

    # Open Chapter Pack curtain during meditation to visually confirm cinnabar sealed Faqi!
    ev("(()=>{ DaoanChapterPack.setCurtain(true); return 'ok'; })()")
    time.sleep(0.45)
    shot("10-ch1-sit-pack-sealed-1305", delay=0.4)
    ev("(()=>{ DaoanChapterPack.setCurtain(false); return 'ok'; })()")
    time.sleep(0.3)

    # Return to homepage during meditation -> verify topbar Faqi is cinnabar-sealed & clicking it does NOT open #view-faqi!
    ev("(()=>{ openView('home'); return 'ok'; })()")
    time.sleep(0.5)
    topbar_block = ev("""JSON.stringify((()=>{
        document.querySelector('.nav-tab[data-tab="faqi"]').click();
        return {
            viewAfterClick: state.view,
            topbarSealed: document.querySelector('.nav-tab[data-tab="faqi"]').classList.contains('is-noai-sealed'),
            noAiRibbonVisible: document.getElementById('noaiRibbon').classList.contains('show')
        };
    })())""")
    assert topbar_block["viewAfterClick"] == "home" and topbar_block["topbarSealed"] and topbar_block["noAiRibbonVisible"], topbar_block
    shot("11-home-topbar-faqi-sealed-1305", delay=0.45)

    # Return to Chapter 1 meditation, skip wait (demo), fill 3 questions & seal!
    ev("(()=>{ openProject(1, 'meditate'); return 'ok'; })()")
    time.sleep(0.6)
    frame_ev("""(()=>{
        s.skip = true;
        s.started = Date.now() - 310000;
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-note="what"]', '日本近十年道路死亡人数持续下降，高龄行人占比突出。');
        setVal('[data-note="why"]', '严格执法、道路安全改造与高龄人口结构叠加影响。');
        document.querySelector('[data-a="predict-europe"]').click();
        setVal('[data-note="reason"]', '北欧及西欧多国推行零死亡愿景，每十万人死亡率居全球最低梯队。');
        redraw();
        document.querySelector('#sealSitBtn').click();
        return 'sealed';
    })()""")
    time.sleep(0.6)
    post_seal = ev("""JSON.stringify({
        noAiActive: state.noAiActive,
        topbarSealed: document.querySelector('.nav-tab[data-tab="faqi"]').classList.contains('is-noai-sealed'),
        frameMonkeyRestored: !!document.getElementById('guanlanStage').contentDocument.querySelector('#monkeyFloatBtn')
    })""")
    assert post_seal["noAiActive"] is False and not post_seal["topbarSealed"] and post_seal["frameMonkeyRestored"], post_seal
    report["checks"]["postSealRestored"] = post_seal
    print("  [ok] postSealRestored:", post_seal)

    # 7. Act 4 (43-country Atlas & Rank) + Pack Faqi Drawer Sync + Act 5 (Report) + Act 6 (End Review)
    frame_ev("(()=>{ if (s.scene !== 'atlas') document.querySelector('#toAtlasBtn')?.click(); return s.scene; })()")
    time.sleep(0.9)
    frame_ev("(()=>{ document.querySelector('[data-a=\"atlasReg-europe\"]')?.click(); return s.scene; })()")
    time.sleep(0.5)
    shot("12-ch1-atlas-1305", delay=0.5)

    # Open Pack Faqi drawer inside Chapter 1 -> verify live Old Monkey chat synced with earlier 6 messages!
    ev("(()=>{ DaoanChapterPack.openTool('faqi'); return 'ok'; })()")
    time.sleep(0.55)
    pack_faqi_check = ev("""JSON.stringify({
        activeTool: DaoanChapterPack.getState().activeTool,
        hasForm: !!document.querySelector('.dcp-drawer-body #faqiChatForm'),
        msgCount: document.querySelectorAll('.dcp-drawer-body .faqi-msg').length
    })""")
    assert pack_faqi_check["activeTool"] == "faqi" and pack_faqi_check["hasForm"] and pack_faqi_check["msgCount"] == 6, pack_faqi_check
    report["checks"]["packFaqiSynced"] = pack_faqi_check
    shot("15-ch1-pack-faqi-drawer-1305", delay=0.45)
    ev("(()=>{ DaoanChapterPack.closeTool(); return 'ok'; })()")
    time.sleep(0.4)

    # Embed Japan in atlas -> reveal rank -> go to report -> submit -> end review
    frame_ev("""(()=>{
        if (!s.cleared.includes('jp')) s.cleared.push('jp');
        s.revealed = true;
        s.china = true;
        jump('report', null, false);
        return 'ok';
    })()""")
    time.sleep(0.6)
    shot("13-ch1-report-1305", delay=0.45)

    frame_ev("""(()=>{
        const setVal = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); };
        setVal('[data-note="analysis"]', '经查阅日本 2013-2023 年 ITF 完整原版报告并换算每十万人死亡率，日本近十年死亡人数稳步下行，高龄行人防护为核心挑战；跨国对比显示北欧国家单位人口死亡率最低。');
        setVal('[data-note="reflection"]', '独立研读完整原版 PDF 并借助老猴子释义专业术语，深刻体会到统一分母与30日统计口径的重要性。');
        executeFinalSeal();
        return 'done';
    })()""")
    time.sleep(0.8)
    end_check = frame_ev("""({
        scene: s.scene,
        done: !!s.done,
        hasOldMirrorText: document.body.innerText.includes('透雾镜'),
        fabVisible: !!document.querySelector('#monkeyFloatBtn')
    })""")
    assert end_check["scene"] == "end" and end_check["done"] and not end_check["hasOldMirrorText"], end_check
    report["checks"]["endReviewClean"] = end_check
    shot("14-ch1-end-review-1305", delay=0.5)

    # 8. Mobile 390x844 Viewport Checks (Topbar Faqi + Ch1 Proof Germany + Ch1 Floating Monkey Drawer)
    set_vp(390, 844)
    ev("(()=>{ openView('home'); openView('faqi'); return 'ok'; })()")
    time.sleep(0.6)
    check_overflow("faqi-mobile-390", 390, 844, check_frame=False)
    shot("16-faqi-mobile-390", delay=0.5)

    ev("(()=>{ openProject(1); return 'ok'; })()")
    time.sleep(0.7)
    frame_ev("(()=>{ s.done = null; s.id = 'de'; resetProof('de'); jump('proof', null, false); return 'ok'; })()")
    time.sleep(1.0)
    check_overflow("ch1-proof-de-mobile-390", 390, 844, check_frame=True)
    shot("17-ch1-proof-de-mobile-390", delay=0.6)

    frame_ev("(()=>{ document.querySelector('#monkeyFloatBtn').click(); return 'ok'; })()")
    time.sleep(0.5)
    check_overflow("ch1-monkey-drawer-mobile-390", 390, 844, check_frame=True)
    shot("18-ch1-monkey-drawer-mobile-390", delay=0.5)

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

    (OUT / "verification.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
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
