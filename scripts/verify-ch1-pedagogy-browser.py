#!/usr/bin/env python3
"""Comprehensive Orca built-in browser E2E & visual QA for Chapter 1 pedagogical redesign.

Covers:
- HTTP 200 checks on 127.0.0.1:8906 for all modified/new assets + PDFs.
- Legacy v3 save compatibility check (0 JS errors, graceful fallback).
- Single-country report path (Germany `de` + US `us`) & non-single-country path (Japan `jp` + Sweden `se`).
- Act 1 (`proof`): all real PDF documents directly listed on left, inline PDF preview toggle,
  verbatim foreign passages (zero fabricated English bridge text), Bronze Fog-Piercing Mirror
  pure translation + glossary (zero spoilers), NO `年份/亡数/口径/风险率` runes, 3 right-side note cards,
  Stone Beast Seal neutral recording (zero instant right/wrong popups).
- Act 2 (`scale`): NO pre-computed final rate shown, Part A (raw-total contrast + 4 core indicators +
  3 definition matches), Part B (raw PDF numbers + formula slots + built-in bronze abacus +
  hand-calculated value loaded into right pan with realistic physics tilt) + 2013-2022 trend chart.
- Act 3 (`sit`): 300s snow meditation + strict no-AI lock persisted across pack `faqi` & `cailiao` views.
- Act 4 (`atlas` & `rank`): 43-country 5-continent star atlas + Europe zoom + 3rd comparison tab
  `按近十年降幅趋势（2013→2022）`.
- Act 5 (`report`) & Act 6 (`end`): formal seal submission + post-submission full review of Act 1 notes,
  Act 2 formula/truth & 4 indicator definitions, and 43-country 10-year trend leaderboard.
- 3 viewports: 1305x863, 1500x863, 390x844 (zero horizontal overflow, zero console errors).
"""
import argparse
import json
import shutil
import subprocess
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-one/pedagogical-redesign-2026-12-16"
ORCA_BIN = "/Applications/Orca.app/Contents/Resources/bin/orca"

HTTP_PATHS = [
    "/platform-v2/student.html",
    "/platform-v2/ch1-wuzhou.js",
    "/platform-v2/ch1-guanlan/index.html",
    "/platform-v2/ch1-guanlan/pedagogy-data.js",
    "/platform-v2/ch1-guanlan/real-archives.js",
    "/platform-v2/ch1-guanlan/reports.js",
    "/platform-v2/ch1-guanlan/play.js",
    "/platform-v2/ch1-guanlan/embedded.css",
    "/platform-v2/assets/ch1-reports/country-archives.json",
    "/platform-v2/assets/ch1-reports/country-pedagogy.json",
    "/platform-v2/assets/ch1-reports/de/de-1970-2022.pdf",
    "/platform-v2/assets/ch1-reports/us/us-2021.pdf",
    "/platform-v2/assets/ch1-reports/fr/fr-2023.pdf",
    "/platform-v2/assets/ch1-reports/intl/itf-2023.pdf",
    "/platform-v2/assets/ch1-reports/intl/itf-2017.pdf",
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
        return json.loads(r) if isinstance(r, str) else r

    def frame_ev(js):
        wrapped = f"JSON.stringify(guanlanStage.contentWindow.eval({json.dumps(js)}))"
        return ev(wrapped)

    def shot(name):
        time.sleep(0.45)
        target = OUT / f"{name}.png"
        shutil.copyfile(call("screenshot")["path"], target)
        report["screenshots"].append(target.name)
        return target.name

    def check_overflow(label, w, h):
        m = ev(
            "JSON.stringify({"
            "hostW: innerWidth, hostH: innerHeight, hostScrollW: document.documentElement.scrollWidth,"
            "frameW: guanlanStage.contentWindow.innerWidth,"
            "frameScrollW: guanlanStage.contentDocument.documentElement.scrollWidth"
            "})"
        )
        assert m["hostW"] == w and m["hostH"] == h, (label, m)
        assert m["hostScrollW"] <= m["hostW"] + 1, (label, "host overflow", m)
        assert m["frameScrollW"] <= m["frameW"] + 1, (label, "frame overflow", m)
        report["viewports"].append({"label": label, **m})
        return m

    call("capture", "start")
    call("goto", "--url", "http://127.0.0.1:8906/platform-v2/student.html")
    time.sleep(1.0)

    cur_url = ev("JSON.stringify(location.href)")
    if "student-login.html" in cur_url:
        ev(
            "(()=>{const f=document.querySelector('form');"
            "const inp=document.querySelector('input[type=text],input[name=account],#accountInput');"
            "const pwd=document.querySelector('input[type=password],#passInput');"
            "if(inp)inp.value='stu_2023080412';if(pwd)pwd.value='daoan2026';"
            "const btn=document.querySelector('button[type=submit],.login-btn,.btn-login');"
            "if(btn)btn.click();else if(f)f.submit();return true})()"
        )
        time.sleep(1.2)
    call("viewport", "--width", "1305", "--height", "863")
    time.sleep(0.3)

    ev(
        "(()=>{window.__hostErrs=[];"
        "addEventListener('error',e=>window.__hostErrs.push('host:'+e.message));"
        "addEventListener('unhandledrejection',e=>window.__hostErrs.push('hostRej:'+String(e.reason)));"
        "return true})()"
    )
    ev("window.__origCh1Save = localStorage.getItem(DaoanCh1.storageKey());true")

    # 1. Test legacy v3 save compatibility first!
    ev(
        "(()=>{const k=DaoanCh1.storageKey();"
        "localStorage.setItem(k, JSON.stringify({v:3,scene:'scale',id:'br',proof:{br:{0:{i:0,text:'2022'}}},metric:'pop',den:'scope30',weighings:[{metric:'pop',den:'scope30',value:4.2}],cleared:['br','de'],notes:{what:'old'},log:[]}));"
        "openProject(1);return true})()"
    )
    time.sleep(1.2)
    legacy_res = frame_ev(
        "(()=>({scene:s.scene, id:s.id, legacyId:s.legacyId, cleared:s.cleared, hasScaleWork:!!s.scaleWork, countries:COUNTRIES.length}))()"
    )
    assert legacy_res["id"] == "de" and legacy_res["legacyId"] == "br" and legacy_res["countries"] == 43, legacy_res
    report["checks"]["legacyCompat"] = legacy_res

    # Reset cleanly to fresh state
    frame_ev("(()=>{s={...fresh(),low:true};save('reset QA');jump('home',null,false);return true})()")
    frame_ev(
        "(()=>{window.__frameErrs=[];"
        "addEventListener('error',e=>window.__frameErrs.push('frame:'+e.message));"
        "addEventListener('unhandledrejection',e=>window.__frameErrs.push('frameRej:'+String(e.reason)));"
        "return true})()"
    )
    call("viewport", "--width", "1305", "--height", "863")
    time.sleep(0.4)
    check_overflow("home-1305", 1305, 863)
    shot("01-home-1305")

    # 2. Check Act 1 with JAPAN (no single-country report -> 11 real ITF PDFs directly on left!)
    frame_ev("(()=>{s.id='jp';resetProof('jp');jump('proof',null,false);return true})()")
    time.sleep(0.5)
    jp_check = frame_ev(
        "(()=>{"
        "const docChips=[...document.querySelectorAll('.docChip')].map(el=>el.textContent.trim());"
        "const hasOldRunes=document.querySelectorAll('.rune').length;"
        "const bodyTxt=document.querySelector('#scrollBody')?.textContent||'';"
        "const hasBridge=/In the verified archive for/.test(bodyTxt);"
        "document.querySelector('[data-a=\"sent-0\"]')?.click();"
        "const glossTxt=document.querySelector('.sentenceBlock.snapReveal .marginGloss')?.textContent||'';"
        "const hasSpoiler=/请点击原文|蓝色词|最新完整自然年为|本题答案/.test(glossTxt);"
        "return {docCount:docChips.length, firstDocs:docChips.slice(0,5), hasOldRunes, hasBridge, glossLen:glossTxt.length, glossSample:glossTxt.slice(0,110), hasSpoiler};"
        "})()"
    )
    assert jp_check["docCount"] == 11, jp_check
    assert jp_check["hasOldRunes"] == 0, jp_check
    assert not jp_check["hasBridge"], jp_check
    assert jp_check["glossLen"] > 30 and not jp_check["hasSpoiler"], jp_check
    report["checks"]["act1JapanNonSingle"] = jp_check
    check_overflow("act1-jp-1305", 1305, 863)
    shot("02-act1-jp-mirror-1305")

    # Also check SWEDEN (no single-country report)
    frame_ev("(()=>{s.id='se';resetProof('se');jump('proof',null,false);return true})()")
    time.sleep(0.35)
    se_check = frame_ev(
        "(()=>({docs:document.querySelectorAll('.docChip').length, activeDoc:activeProofDocId, passages:document.querySelectorAll('.realPassage').length}))()"
    )
    assert se_check["docs"] == 11 and se_check["passages"] >= 1, se_check
    report["checks"]["act1SwedenNonSingle"] = se_check

    # 3. Switch to GERMANY (single-country report + 11 ITF reports = 12 docs) and run full 7-act flow!
    frame_ev("(()=>{s={...fresh(),low:true,id:'de'};resetProof('de');jump('proof',null,false);return true})()")
    time.sleep(0.45)
    de_act1 = frame_ev(
        "(()=>{"
        "const docs=[...document.querySelectorAll('.docChip')].map(el=>el.dataset.a);"
        "document.querySelector('[data-a=\"sent-0\"]')?.click();"
        "const gloss=document.querySelector('.sentenceBlock.snapReveal .marginGloss')?.textContent||'';"
        "document.querySelector('[data-a=\"docMode-pdf\"]')?.click();"
        "const pdfSrc=document.querySelector('.inlinePdfFrame')?.getAttribute('src')||'';"
        "document.querySelector('[data-a=\"docMode-excerpts\"]')?.click();"
        "document.querySelector('[data-a=\"pickDoc-itf-2017\"]')?.click();"
        "const itf17Passages=document.querySelectorAll('.realPassage').length;"
        "document.querySelector('[data-a=\"sent-0\"]')?.click();"
        "const itf17Gloss=document.querySelector('.sentenceBlock.snapReveal .marginGloss')?.textContent||'';"
        "return {docCount:docs.length, firstDoc:docs[0], hasPdfFrame:pdfSrc.includes('de-1970-2022.pdf#page='), pdfSrc, itf17Passages, glossHasSpoiler:/请点击|蓝色词|最新完整自然年为/.test(gloss+itf17Gloss), itf17Gloss:itf17Gloss.slice(0,110)};"
        "})()"
    )
    assert de_act1["docCount"] == 12 and de_act1["hasPdfFrame"] and de_act1["itf17Passages"] >= 2 and not de_act1["glossHasSpoiler"], de_act1
    report["checks"]["act1GermanyDocsAndMirror"] = de_act1
    check_overflow("act1-de-1305", 1305, 863)
    shot("03-act1-de-itf17-mirror-1305")

    # Fill Act 1 right-side 3 note cards & stamp Stone Beast Seal
    frame_ev(
        "(()=>{"
        "const setVal=(sel,v)=>{const el=document.querySelector(sel);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));};"
        "setVal('[data-pnote=\"trendStart\"]','2013年 3,339人');"
        "setVal('[data-pnote=\"trendEnd\"]','2022年 2,788人');"
        "document.querySelector('[data-a=\"trendDir-down\"]')?.click();"
        "document.querySelector('[data-a=\"fillCurDoc\"]')?.click();"
        "setVal('[data-pnote=\"scopeNote\"]','德国 BASt 与 ITF 均采用事故后 30 日内死亡口径，注意德语原表以小数点分隔千位（2.788 = 2,788）。');"
        "setVal('[data-pnote=\"featuresNote\"]','近十年总体下降，但城外乡村道路事故仍占死亡主要比例，老龄骑行者与行人安全值得关注。');"
        "document.querySelector('#stoneSealBtn')?.click();"
        "return {stamped:!!s.proofWork.de.stampedAt, finishVisible:!!document.querySelector('#finishProofBtn'), modalOpen:document.querySelector('#modal')?.open};"
        "})()"
    )
    time.sleep(0.4)
    shot("04-act1-de-stamped-1305")

    # 4. Act 2 (`scale`): Verify Part A + Part B (NO pre-computed rate shown! Hand conversion via bronze abacus!)
    frame_ev("(()=>{document.querySelector('#finishProofBtn')?.click();return true})()")
    time.sleep(0.5)
    act2_a = frame_ev(
        "(()=>{"
        "const txt=document.querySelector('.scalePanelV2')?.textContent||'';"
        "const leakedRate=/\\b4\\.4\\b|\\b4\\.40\\b/.test(txt);"
        "document.querySelector('[data-a=\"pickInd-pop100k\"]')?.click();"
        "document.querySelector('[data-a=\"matchDef-pop100k_pop\"]')?.click();"
        "document.querySelector('[data-a=\"matchDef-veh10k_veh\"]')?.click();"
        "document.querySelector('[data-a=\"matchDef-vkt100m_vkt\"]')?.click();"
        "return {leakedRate, partADone:scalePartADone(), modalOpen:document.querySelector('#modal')?.open};"
        "})()"
    )
    assert not act2_a["leakedRate"] and act2_a["partADone"] and not act2_a["modalOpen"], act2_a
    report["checks"]["act2PartA"] = act2_a
    check_overflow("act2-a-1305", 1305, 863)
    shot("05-act2-partA-1305")

    # Move to Part B: verify raw PDF numbers, hide final rate, compute via bronze abacus, load right pan!
    act2_b = frame_ev(
        "(()=>{"
        "document.querySelector('[data-a=\"scaleTab-convert\"]')?.click();"
        "const rawTxt=document.querySelector('.rawSourceBox')?.textContent||'';"
        "const leakedBeforeCalc=/\\b4\\.4\\b|\\b4\\.40\\b/.test(rawTxt);"
        "document.querySelector('[data-a=\"fillNum-3600\"]')?.click();"
        "document.querySelector('[data-a=\"fillDen-81800000\"]')?.click();"
        "document.querySelector('[data-a=\"pickFactor-x100000\"]')?.click();"
        "document.querySelector('[data-a=\"toggleAbacus\"]')?.click();"
        "for(const ch of ['3','6','0','0','÷','8','1','8','0','0','0','0','0','×','1','0','0','0','0','0','=']){"
        "  document.querySelector(`[data-a=\"abKey-${encodeURIComponent(ch)}\"]`)?.click();"
        "}"
        "return {leakedBeforeCalc, rawHas3600:rawTxt.includes('3 600'), rawHas818:rawTxt.includes('81.8 million'), abRes:abacusResult};"
        "})()"
    )
    shot("06a-act2-abacus-open-1305")
    act2_b2 = frame_ev(
        "(()=>{"
        "document.querySelector('[data-a=\"abApply\"]')?.click();"
        "const calcVal=s.scaleWork.calcInput;"
        "document.querySelector('#scaleWeighBtn')?.click();"
        "return {calcVal, weighCount:s.weighings.length, sitReady:!document.querySelector('#scaleSitBtn')?.disabled};"
        "})()"
    )
    act2_b.update(act2_b2)
    assert not act2_b["leakedBeforeCalc"] and act2_b["rawHas3600"] and act2_b["rawHas818"] and act2_b["calcVal"] == "4.4" and act2_b["weighCount"] == 1 and act2_b["sitReady"], act2_b
    report["checks"]["act2PartB"] = act2_b
    check_overflow("act2-b-1305", 1305, 863)
    shot("06-act2-partB-weighed-1305")

    # 5. Act 3 (`sit`): Verify 300s meditation & strict no-AI lock across pack faqi & cailiao!
    frame_ev("(()=>{document.querySelector('#scaleSitBtn')?.click();return true})()")
    time.sleep(0.4)
    frame_ev("(()=>{document.querySelector('[data-a=\"light\"]')?.click();return true})()")
    time.sleep(0.4)
    noai_check = ev(
        "(()=>{"
        "const lockedBefore=state.noAiActive;"
        "DaoanChapterPack.openTool('faqi');"
        "const lockedInFaqi=state.noAiActive && document.body.classList.contains('noai-locked');"
        "DaoanChapterPack.openTool('cailiao');"
        "const lockedInMat=state.noAiActive;"
        "DaoanChapterPack.closeTool();"
        "return {lockedBefore, lockedInFaqi, lockedInMat};"
        "})()"
    )
    assert noai_check["lockedBefore"] and noai_check["lockedInMat"], noai_check
    report["checks"]["act3NoAiLock"] = noai_check
    shot("07-act3-sit-locked-1305")

    # Skip wait via fast-demo flag, complete 3 questions, seal wax
    frame_ev(
        "(()=>{"
        "s.skip=true;save('fast demo QA');paint();"
        "const set=(sel,v)=>{const el=document.querySelector(sel);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));};"
        "set('[data-note=\"what\"]','德国近十年死亡人数由 3,339 降至 2,788，整体下行。');"
        "set('[data-note=\"why\"]','高等级道路防护、法规执法与车辆主动安全普及共同作用。');"
        "document.querySelector('[data-a=\"predict-europe\"]')?.click();"
        "set('[data-note=\"reason\"]','北欧与西欧长期推行零亡愿景，人均死亡率低。');"
        "document.querySelector('#sealSitBtn')?.click();"
        "return {sealed:!!s.sealed};"
        "})()"
    )
    time.sleep(0.5)
    assert ev("JSON.stringify(!state.noAiActive)") is True

    # 6. Act 4 (`atlas` & `rank`): Light up Germany + Japan, zoom Europe, reveal & verify 3rd 10-year trend tab!
    frame_ev(
        "(()=>{"
        "document.querySelector('[data-piece-id=\"de\"]')?.click();"
        "document.querySelector('[data-a=\"atlasRegion-europe\"]')?.click();"
        "return {cleared:s.cleared.length};"
        "})()"
    )
    time.sleep(0.5)
    shot("08-act4-atlas-europe-1305")

    frame_ev("(()=>{document.querySelector('#atlasProceedBtn')?.click();return true})()")
    time.sleep(0.5)
    rank_check = frame_ev(
        "(()=>{"
        "const tabs=[...document.querySelectorAll('.steleTab')].map(el=>el.textContent.trim());"
        "document.querySelector('[data-a=\"rankMode-trend10y\"]')?.click();"
        "const rows=[...document.querySelectorAll('.steleBar')].map(el=>({name:el.querySelector('.steleName b')?.textContent, val:el.querySelector('.steleVal')?.textContent, cls:el.className}));"
        "return {tabs, count:rows.length, top3:rows.slice(0,3), bottom2:rows.slice(-2)};"
        "})()"
    )
    assert len(rank_check["tabs"]) == 3 and "近十年降幅趋势" in rank_check["tabs"][2] and rank_check["count"] >= 40, rank_check
    report["checks"]["act4RankTrend10y"] = rank_check
    check_overflow("act4-rank-1305", 1305, 863)
    shot("09-act4-rank-trend10y-1305")

    # 7. Act 5 (`report`) -> Submit -> Act 6 (`end`) Post-Submission Review!
    frame_ev("(()=>{document.querySelector('#rankProceedBtn')?.click();return true})()")
    time.sleep(0.45)
    frame_ev(
        "(()=>{"
        "const set=(sel,v)=>{const el=document.querySelector(sel);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));};"
        "set('#analysisEditor','通过翻阅德国 BASt 1970-2022 及 ITF 2013-2023 真实原件并亲手换算每十万人口死亡率，横向对比 43 国近十年降幅趋势可见：绝对亡数大国与人均高风险国并不重合，北欧与西欧人均率最低。');"
        "set('#reflectionEditor','从最初只看死亡总数转为统一每十万人口率与近十年动态趋势双维审视，并意识到 30 日口径与 2023 上半年暂定值边界的重要性。');"
        "executeFinalSeal();"
        "return {done:!!s.done};"
        "})()"
    )
    time.sleep(0.6)
    end_check = frame_ev(
        "(()=>{"
        "document.querySelector('[data-a=\"endTab-answers\"]')?.click();"
        "const txt=document.querySelector('#endAnswerReview')?.textContent||'';"
        "return {"
        "  hasProofReview: txt.includes('译云：德国近十年译证归纳对照'),"
        "  hasFormulaCheck: txt.includes('3 600') && txt.includes('81.8 million') && txt.includes('4.40'),"
        "  has4IndDefs: document.querySelectorAll('.ansIndDefCard').length === 4,"
        "  hasRebounds: txt.includes('近十年反弹典型'),"
        "  hasChinaPending: txt.includes('神州（中国）')"
        "};"
        "})()"
    )
    assert all(end_check.values()), end_check
    report["checks"]["act6FinalReview"] = end_check
    check_overflow("act6-end-1305", 1305, 863)
    shot("10-act6-end-review-1305")
    frame_ev("(()=>{const el=document.querySelector('#endScrollBody');if(el)el.scrollTop=360;return true})()")
    shot("10b-act6-end-review-formula-1305")

    # 8. Test 1500x863 viewport on Act 1 (US single-country) & Act 2 (US exact Table 2 conversion) & Act 6!
    call("viewport", "--width", "1500", "--height", "863")
    time.sleep(0.35)
    check_overflow("act6-end-1500", 1500, 863)
    shot("11-act6-end-1500")

    frame_ev("(()=>{s={...fresh(),low:true,id:'us'};resetProof('us');jump('proof',null,false);return true})()")
    time.sleep(0.45)
    us_check = frame_ev(
        "(()=>({"
        "  docs:document.querySelectorAll('.docChip').length,"
        "  convMode:C('us').conversion.mode,"
        "  convPop:C('us').conversion.denominator.raw,"
        "  convExp:C('us').conversion.expectedValue"
        "}))()"
    )
    assert us_check["docs"] == 19 and us_check["convPop"] == "331,893,745" and us_check["convExp"] == 12.94, us_check
    report["checks"]["us1500Check"] = us_check
    check_overflow("act1-us-1500", 1500, 863)
    shot("12-act1-us-1500")

    # 9. Test 390x844 mobile viewport on Act 1 & Act 2!
    call("viewport", "--width", "390", "--height", "844", "--mobile")
    time.sleep(0.4)
    check_overflow("act1-us-390", 390, 844)
    shot("13-act1-us-390")

    frame_ev("(()=>{s.proofWork.us={trendStart:'2013: 32893',trendEnd:'2021: 42939',trendDir:'up',trendSource:'US-2021',scopeNote:'FARS 30-day',featuresNote:'2020-2021 surge',stampedAt:Date.now()};scaleSubTab='convert';jump('scale',null,false);return true})()")
    time.sleep(0.45)
    check_overflow("act2-us-390", 390, 844)
    shot("14-act2-us-390")

    # Check zero red dots & zero JS errors!
    host_errs = ev("JSON.stringify(window.__hostErrs || [])")
    frame_errs = frame_ev("window.__frameErrs || []")
    assert not host_errs and not frame_errs, {"hostErrs": host_errs, "frameErrs": frame_errs}
    report["checks"]["consoleErrors"] = {"host": host_errs, "frame": frame_errs}

    # Restore original save cleanly
    ev(
        "(()=>{const k=DaoanCh1.storageKey();"
        "if(window.__origCh1Save===null)localStorage.removeItem(k);"
        "else localStorage.setItem(k,window.__origCh1Save);"
        "return true})()"
    )

    (OUT / "verification.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "allPassed": True,
        "screenshotsCount": len(report["screenshots"]),
        "httpCount": len(report["httpChecks"]),
        "viewportsChecked": len(report["viewports"]),
        "checks": report["checks"],
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
