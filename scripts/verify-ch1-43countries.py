#!/usr/bin/env python3
"""Deterministic truth check + Orca built-in browser E2E verification for Chapter 1 (43 real countries)."""
import argparse
import json
import re
import shutil
import subprocess
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/design/chapter-one/real-43countries-2026-12-15"
ARCHIVES_JSON = ROOT / "platform-v2/assets/ch1-reports/country-archives.json"

FORBIDDEN_DEMO_PATTERNS = [
    (r"60,000", "fabricated China 60,000"),
    (r"\b4\.29\b", "fabricated China 4.29"),
    (r"168,490", "fabricated India 168,490"),
    (r"33,890", "fabricated Brazil 33,890"),
    (r"\b15\.66\b", "fabricated Brazil 15.66"),
    (r"\b11\.79\b", "fabricated India 11.79"),
    (r"关内练习仍为\s*2023\s*年演示数据", "legacy demo disclaimer"),
    (r"演示数据\s*·\s*非真实官方统计", "legacy demo badge"),
]

CHECK_FILES = [
    "platform-v2/ch1-guanlan/index.html",
    "platform-v2/ch1-guanlan/data.js",
    "platform-v2/ch1-guanlan/real-archives.js",
    "platform-v2/ch1-guanlan/reports.js",
    "platform-v2/ch1-guanlan/play.js",
    "platform-v2/ch1-wuzhou.js",
    "platform-v2/ch1-country-archives.js",
    "platform-v2/ch1-reports.js",
]


def run_static_checks():
    db = json.loads(ARCHIVES_JSON.read_text(encoding="utf-8"))
    expected_ids = sorted({e["countryId"] for e in db["entries"] if e.get("metrics")})
    assert len(expected_ids) == 43, f"Expected 43 countries with metrics, got {len(expected_ids)}"

    # Forbidden demo numbers/text check
    violations = []
    for rel in CHECK_FILES:
        txt = (ROOT / rel).read_text(encoding="utf-8")
        for pat, desc in FORBIDDEN_DEMO_PATTERNS:
            if re.search(pat, txt):
                violations.append({"file": rel, "pattern": desc})
    assert not violations, f"Found forbidden legacy demo data: {violations}"

    # HTTP 200 checks on local 8906 server
    http_checks = []
    for path in [
        "/platform-v2/student.html",
        "/platform-v2/ch1-guanlan/index.html",
        "/platform-v2/ch1-guanlan/real-archives.js",
        "/platform-v2/assets/ch1-reports/country-archives.json",
        "/platform-v2/assets/ch1-reports/intl/itf-2023.pdf",
        "/platform-v2/assets/ch1-reports/de/de-1970-2022.pdf",
    ]:
        url = "http://127.0.0.1:8906" + path
        req = urllib.request.Request(url, method="HEAD")
        with urllib.request.urlopen(req, timeout=5) as resp:
            http_checks.append({"path": path, "status": resp.status})
            assert resp.status == 200, f"HTTP {resp.status} for {url}"

    return {
        "expectedCountries": len(expected_ids),
        "expectedIds": expected_ids,
        "forbiddenViolations": violations,
        "httpChecks": http_checks,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--page", required=True, help="Orca browser page id")
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    results = {"static": run_static_checks(), "screenshots": []}

    def call(*cmd):
        p = subprocess.run(["orca", *cmd, "--page", args.page, "--json"], capture_output=True, text=True, check=True)
        r = json.loads(p.stdout)
        assert r.get("ok"), r
        return r["result"]

    def ev(js):
        r = call("eval", "--expression", js)["result"]
        return json.loads(r) if isinstance(r, str) else r

    def shot(name):
        time.sleep(0.45)
        target = OUT / f"{name}.png"
        shutil.copyfile(call("screenshot")["path"], target)
        results["screenshots"].append(target.name)
        return target.name

    def frame_ev(js):
        wrapped = f"JSON.stringify(guanlanStage.contentWindow.eval({json.dumps(js)}))"
        return ev(wrapped)

    def check_viewport_overflow(label, w, h):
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
        return m

    call("capture", "start")
    call("goto", "--url", "http://127.0.0.1:8906/platform-v2/student.html")
    time.sleep(1.0)
    call("viewport", "--width", "1305", "--height", "863")

    # Ensure logged in as student demo session if redirected to student-login.html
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

    # Attach global error collectors
    ev(
        "(()=>{window.__ch1Errors=[];"
        "addEventListener('error',e=>window.__ch1Errors.push('host:'+e.message));"
        "addEventListener('unhandledrejection',e=>window.__ch1Errors.push('hostRej:'+String(e.reason)));"
        "return true})()"
    )

    ev("openProject(1);true")
    time.sleep(1.2)

    ev("window.__ch1OrigSave = localStorage.getItem(DaoanCh1.storageKey());true")

    try:
        # Hook iframe error listeners
        frame_ev(
            "(()=>{window.__frameErrors=[];"
            "addEventListener('error',e=>window.__frameErrors.push('frame:'+e.message));"
            "addEventListener('unhandledrejection',e=>window.__frameErrors.push('frameRej:'+String(e.reason)));"
            "return true})()"
        )

        # 1) Verify all 43 countries loaded in COUNTRIES + map coordinates valid + Nigeria clean
        data_audit = frame_ev(
            "(()=>{"
            "const ids=COUNTRIES.map(c=>c.id).sort();"
            "const badCoords=COUNTRIES.filter(c=>!(mx(c)>=10&&mx(c)<=990&&my(c)>=10&&my(c)<=410)).map(c=>c.id);"
            "const badEv=COUNTRIES.filter(c=>!c.deathsEvidence||!c.deathsEvidence.url||!c.deathsEvidence.url.includes('#page=')||!c.deathsEvidence.quote).map(c=>c.id);"
            "const h1Leak=COUNTRIES.filter(c=>c.series.some(p=>p.unit&&p.unit.includes('上半年'))).map(c=>c.id);"
            "const ng=C('ng');"
            "const de=C('de');"
            "const fr=C('fr');"
            "const us=C('us');"
            "return {"
            "count:COUNTRIES.length, ids, regionCounts:GLOBAL_43_STATS.regionCounts,"
            "badCoords, badEv, h1Leak,"
            "ng:{latestYear:ng.latestYear,deaths:ng.deaths,proofCount:ng.proofFields.length,ratePop:ng.ratePop},"
            "de:{latestYear:de.latestYear,deaths:de.deaths,h1:de.h1_2023?.value,proofCount:de.proofFields.length,seriesLen:de.series.length},"
            "fr:{latestYear:fr.latestYear,deaths:fr.deaths,rateMillion:fr.rateMillion?.raw,ratePop:fr.ratePop?.raw},"
            "us:{latestYear:us.latestYear,deaths:us.deaths,ratePop:us.ratePop?.raw,h1:us.h1_2023?.value}"
            "};})()"
        )
        assert data_audit["count"] == 43, data_audit
        assert data_audit["ids"] == results["static"]["expectedIds"], data_audit
        assert data_audit["regionCounts"] == {"all": 43, "europe": 24, "americas": 9, "apac": 7, "africa": 3}, data_audit
        assert not data_audit["badCoords"], data_audit
        assert not data_audit["badEv"], data_audit
        assert not data_audit["h1Leak"], data_audit
        assert data_audit["ng"]["deaths"] == 6092 and data_audit["ng"]["proofCount"] == 3 and data_audit["ng"]["ratePop"] is None, data_audit["ng"]
        assert data_audit["de"]["deaths"] == 2788 and data_audit["de"]["h1"] == 1264, data_audit["de"]
        assert data_audit["us"]["deaths"] == 42795 and data_audit["us"]["h1"] == 19515, data_audit["us"]
        results["dataAudit"] = data_audit

        # 2) Legacy v3 save compatibility (removed Brazil/India + old weighings + extra field)
        ev(
            "(()=>{const fix={v:3,scene:'proof',id:'br',proof:{},weighings:[{metric:'pop',den:'pop',value:15.66}],"
            "cleared:['br','in','de'],prediction:'br',notes:{analysis:'旧档测试保留'},legacyExtra:'keep-ok',aiUsage:{firefly:[]}};"
            "localStorage.setItem(DaoanCh1.storageKey(),JSON.stringify(fix));"
            "guanlanStage.contentWindow.location.reload();return true})()"
        )
        time.sleep(1.0)
        legacy_check = frame_ev(
            "(()=>({id:s.id,legacyId:s.legacyId,cleared:s.cleared,legacyCleared:s.legacyCleared,"
            "origTxt:originalText(),predTxt:predictionLabel(s.prediction),extra:s.legacyExtra,"
            "hasProofDesk:!!document.querySelector('.proofDesk')}))()"
        )
        assert legacy_check["id"] == "de" and legacy_check["legacyId"] == "br", legacy_check
        assert legacy_check["cleared"] == ["de"] and sorted(legacy_check["legacyCleared"]) == ["br", "in"], legacy_check
        assert legacy_check["extra"] == "keep-ok" and legacy_check["hasProofDesk"], legacy_check
        results["legacyCompatibility"] = legacy_check

        # 3) Fresh run from Scene 0 (入章任务书)
        ev("localStorage.removeItem(DaoanCh1.storageKey());guanlanStage.contentWindow.location.reload();true")
        time.sleep(1.0)
        results["scene0_1305"] = check_viewport_overflow("home-1305", 1305, 863)
        shot("01-home-mission-1305x863")

        # Enter Scene 0B (摇签 + 43国五洲自选)
        frame_ev("(()=>{document.querySelector('[data-a=open]').click();return true})()")
        time.sleep(0.9)
        frame_ev("(()=>{document.querySelector('[data-a=togglePicker]').click();return true})()")
        time.sleep(0.3)
        picker_counts = frame_ev(
            "(()=>({single:pickerCountries('single').length,europe:pickerCountries('europe').length,"
            "americas:pickerCountries('americas').length,apac:pickerCountries('apac').length,africa:pickerCountries('africa').length}))()"
        )
        assert picker_counts == {"single": 5, "europe": 24, "americas": 9, "apac": 7, "africa": 3}, picker_counts
        results["pickerCounts"] = picker_counts
        shot("02-draw-picker-1305x863")

        # Spot-check multi-continent countries through Scene 1 (proof) & Scene 2 (scale): us, jp, dk, za, ar, ng, then main run with de
        spot_checks = []
        for test_cid in ["us", "jp", "dk", "za", "ar", "ng"]:
            frame_ev(
                f"(()=>{{s={{...fresh(),id:'{test_cid}',scene:'proof',low:true}};resetProof('{test_cid}');paint();return true}})()"
            )
            time.sleep(0.25)
            p_info = frame_ev(
                "(()=>({id:s.id,runes:document.querySelectorAll('.rune').length,"
                "verbatimBoxes:document.querySelectorAll('.verbatimBox').length,"
                "pdfLinks:[...document.querySelectorAll('a[href*=\"#page=\"]')].length}))()"
            )
            assert p_info["runes"] == (3 if test_cid == "ng" else 4), p_info
            assert p_info["verbatimBoxes"] >= 1 and p_info["pdfLinks"] >= 1, p_info
            frame_ev("(()=>{s.scene='scale';paint();return true})()")
            time.sleep(0.25)
            sc_info = frame_ev(
                "(()=>({trendDots:document.querySelectorAll('.trendDot').length,"
                "hasH1:!!document.querySelector('.trendH1Node'),"
                "citeText:document.querySelector('.trendCiteBar')?.innerText||''}))()"
            )
            assert sc_info["trendDots"] >= 3 and sc_info["citeText"], (test_cid, sc_info)
            spot_checks.append({"id": test_cid, **p_info, **sc_info})
        results["multiContinentSpotChecks"] = spot_checks

        # Main E2E run starting with Germany (de) via picker ceremony
        frame_ev("(()=>{s={...fresh(),scene:'draw',low:true};pickerOpen=true;pickerRegion='single';paint();return true})()")
        time.sleep(0.3)
        frame_ev("(()=>{document.querySelector('[data-a=\"pickCountry-de\"]').click();return true})()")
        time.sleep(0.6)
        shot("03-draw-slip-de-1305x863")

        # Enter Scene 1 (一 · 译云)
        frame_ev("(()=>{document.querySelector('[data-a=read]').click();return true})()")
        time.sleep(0.5)
        # Illuminate paragraph 0 with bronze mirror
        frame_ev("(()=>{document.querySelector('[data-a=\"sent-0\"]').click();return true})()")
        time.sleep(0.35)
        check_viewport_overflow("proof-1305", 1305, 863)
        shot("04-proof-mirror-de-1305x863")

        # Mobile viewport check on Scene 1
        call("viewport", "--width", "390", "--height", "844", "--mobile")
        time.sleep(0.4)
        check_viewport_overflow("proof-390", 390, 844)
        shot("05-proof-de-390x844")
        call("viewport", "--width", "1305", "--height", "863")
        time.sleep(0.35)

        # Stamp all 4 real fields for Germany
        frame_ev(
            "(()=>{"
            "for(let i=0;i<C('de').proofFields.length;i++){"
            "  document.querySelector('[data-a=\"field-'+i+'\"]').click();"
            "  document.querySelector('[data-a=\"frag-'+i+'\"]').click();"
            "  document.querySelector('[data-a=\"stamp\"]').click();"
            "}"
            "return proofComplete('de');})()"
        )
        time.sleep(0.35)
        frame_ev("(()=>{document.querySelector('[data-a=finishProof]').click();return true})()")
        time.sleep(0.5)

        # Scene 2 (二 · 归一): verify trend micro-chart + 2023 H1 separated + balance calibration
        frame_ev("(()=>{document.querySelector('[data-a=\"unit-pop\"]').click();document.querySelector('[data-a=\"den-boundary\"]').click();return true})()")
        time.sleep(0.35)
        check_viewport_overflow("scale-1305", 1305, 863)
        shot("06-scale-trend-de-1305x863")

        call("viewport", "--width", "1500", "--height", "863")
        time.sleep(0.3)
        check_viewport_overflow("scale-1500", 1500, 863)
        shot("07-scale-trend-de-1500x863")
        call("viewport", "--width", "1305", "--height", "863")

        # Enter Scene 3 (三 · 打坐五分) & verify 300s AI lock persists when opening backpack Material Library
        frame_ev("(()=>{document.querySelector('[data-a=sit]').click();return true})()")
        time.sleep(0.4)
        frame_ev("(()=>{document.querySelector('[data-a=light]').click();return true})()")
        time.sleep(0.4)
        ev("DaoanCh1.openReports('de');true")
        time.sleep(0.45)
        med_lock = ev(
            "JSON.stringify({noAi:state.noAiActive,packLock:DaoanChapterPack.getState().noAiLock,"
            "tryFaqi:DaoanChapterPack.openTool('faqi'),activeTool:DaoanChapterPack.getState().activeTool})"
        )
        assert med_lock == {"noAi": True, "packLock": True, "tryFaqi": False, "activeTool": "cailiao"}, med_lock
        results["meditationAiLock"] = med_lock
        shot("08-sit-meditation-lock-pack-1305x863")
        ev("DaoanChapterPack.closeTool();true")
        time.sleep(0.35)

        # Skip timer via demo tool, answer 3 questions & pick Europe plaque, then seal
        frame_ev(
            "(()=>{"
            "s.skip=true;save();paint();"
            "s.notes.what='德国 2013–2022 死亡数总体下降，2022 年为 2,788 人，乡村道路与骑行风险突出。';"
            "s.notes.why='高等级道路防护完善与 30 天标准追踪体系，但 2022 年疫情后出行反弹致小幅回升。';"
            "s.notes.reason='北欧与西欧长期推行零死亡愿景，每十万人口死亡率普遍处于全球低位。';"
            "document.querySelector('[data-a=\"predict-europe\"]').click();"
            "save();paint();"
            "return true})()"
        )
        time.sleep(0.35)
        shot("09-sit-answered-1305x863")
        frame_ev("(()=>{document.querySelector('[data-a=sealSit]').click();return true})()")
        time.sleep(0.55)

        # Scene 4 (四 · 43 国五洲星图!)
        atlas_check = frame_ev(
            "(()=>({"
            "countrySlots:document.querySelectorAll('#atlasMapSvg .mapSlot[data-region]').length,"
            "hasCnSlot:!!document.querySelector('#atlasMapSvg .mapSlot[data-slot=\"cn\"]'),"
            "regionBtns:document.querySelectorAll('.atlasRegionBtn').length,"
            "proceedDisabled:document.querySelector('#atlasProceedBtn').disabled"
            "}))()"
        )
        assert atlas_check == {"countrySlots": 43, "hasCnSlot": True, "regionBtns": 5, "proceedDisabled": True}, atlas_check
        results["atlas43Check"] = atlas_check
        check_viewport_overflow("atlas-1305", 1305, 863)
        shot("10-atlas-43-overview-1305x863")

        # 1500x863 overview + Europe 24-country focus
        call("viewport", "--width", "1500", "--height", "863")
        time.sleep(0.35)
        check_viewport_overflow("atlas-1500", 1500, 863)
        shot("11-atlas-43-overview-1500x863")

        frame_ev("(()=>{document.querySelector('[data-a=\"atlasRegion-europe\"]').click();return true})()")
        time.sleep(0.4)
        eu_zoom = frame_ev(
            "(()=>({zoom:Number(document.querySelector('#atlasMapSvg').dataset.zoom),"
            "isZoomed:document.querySelector('#atlasMapSvg').classList.contains('isZoomed')}))()"
        )
        assert eu_zoom["zoom"] >= 2.5 and eu_zoom["isZoomed"], eu_zoom
        results["europeZoom"] = eu_zoom
        shot("12-atlas-europe-24-1500x863")

        # Inspect US drawer & light Germany (1 country -> unlock reveal!)
        frame_ev("(()=>{document.querySelector('[data-a=\"atlasRegion-all\"]').click();return true})()")
        time.sleep(0.3)
        frame_ev("(()=>{openAtlasDrawer('us');return true})()")
        time.sleep(0.35)
        shot("13-atlas-drawer-us-1500x863")

        # Light Germany (1 country) & verify reveal unlocked immediately
        frame_ev("(()=>{lockCountryPiece('de');return true})()")
        time.sleep(0.45)
        # Also light Japan & South Africa to show multi-continent meridian arcs!
        frame_ev("(()=>{openAtlasDrawer('za');return true})()")
        time.sleep(0.3)
        shot("14-atlas-drawer-za-1500x863")
        frame_ev("(()=>{lockCountryPiece('za');return true})()")
        time.sleep(0.4)

        # Inspect China pending slot
        frame_ev("(()=>{openAtlasDrawer('cn');return true})()")
        time.sleep(0.35)
        cn_text = frame_ev("document.querySelector('.atlasDrawer')?.innerText || ''")
        assert "待定" in cn_text and "60,000" not in cn_text and "4.29" not in cn_text, cn_text
        shot("15-atlas-china-pending-1500x863")

        # Mobile 390x844 on 43-country Atlas
        frame_ev("(()=>{atlasDrawer='';redraw();return true})()")
        call("viewport", "--width", "390", "--height", "844", "--mobile")
        time.sleep(0.4)
        check_viewport_overflow("atlas-390", 390, 844)
        shot("16-atlas-43-390x844")

        # Scene 4B (破漆揭榜 43 国实证对照碑)
        call("viewport", "--width", "1305", "--height", "863")
        time.sleep(0.35)
        frame_ev("(()=>{document.querySelector('[data-a=reveal]').click();return true})()")
        time.sleep(0.55)
        rank_check = frame_ev(
            "(()=>({rateBars:document.querySelectorAll('.steleBar').length,"
            "chinaText:document.querySelector('.chinaSteleBox')?.innerText||''}))()"
        )
        assert rank_check["rateBars"] == 42 and "待定" in rank_check["chinaText"], rank_check
        shot("17-rank-43countries-1305x863")

        # Scene 5 (五 · 个人呈卷)
        frame_ev("(()=>{document.querySelector('[data-a=report]').click();return true})()")
        time.sleep(0.45)
        frame_ev(
            "(()=>{"
            "s.notes.analysis='基于 46 份真实国际原典提取的 43 国近十年数据可见：死亡总量最高为美国（2022年 42,795 人）与墨西哥（15,979 人），而每十万人口死亡率最低标杆集中于欧洲（挪威 2.0、丹麦 2.3、瑞士 2.7、英国 2.8）。跨国比较必须核对 30 日定义、GB/UK 与法国本土边界，且严禁将 ITF 2023 上半年暂定数当全年。国内对照暂保持待定。';"
            "s.notes.reflection='通过亲手核验 PDF 原文摘录与近十年走势，纠正了仅凭总量判断道路风险的直觉偏差，并建立了严守原件口径与零估算的审计习惯。';"
            "save();redraw();return true})()"
        )
        time.sleep(0.35)
        check_viewport_overflow("report-1305", 1305, 863)
        shot("18-report-submit-1305x863")

        # Formal submit -> Scene 6 (终幕 · 43 国实证复盘长卷)
        frame_ev("(()=>{executeFinalSeal();return true})()")
        time.sleep(0.7)
        check_viewport_overflow("end-1305", 1305, 863)
        shot("19-end-summary-1305x863")

        call("viewport", "--width", "1500", "--height", "863")
        frame_ev("(()=>{document.querySelector('[data-a=\"endTab-answers\"]').click();return true})()")
        time.sleep(0.4)
        end_review_check = frame_ev(
            "(()=>({cols:document.querySelectorAll('.globalReviewCol').length,"
            "pdfLinks:document.querySelectorAll('.endAnswerReview a[href*=\"#page=\"]').length,"
            "hasPendingCn:document.querySelector('.ansChinaNote').innerText.includes('待定')}))()"
        )
        assert end_review_check["cols"] == 4 and end_review_check["pdfLinks"] >= 10 and end_review_check["hasPendingCn"], end_review_check
        results["endReviewCheck"] = end_review_check
        check_viewport_overflow("end-review-1500", 1500, 863)
        shot("20-end-43review-1500x863")
        frame_ev("(()=>{const b=document.querySelector('#endScrollBody');if(b)b.scrollTop=b.scrollHeight;return true})()")
        time.sleep(0.35)
        shot("20b-end-43global-1500x863")

        call("viewport", "--width", "390", "--height", "844", "--mobile")
        time.sleep(0.4)
        check_viewport_overflow("end-review-390", 390, 844)
        shot("21-end-43review-390x844")

        # Collect JS errors & console
        host_errs = ev("JSON.stringify(window.__ch1Errors || [])")
        frame_errs = frame_ev("window.__frameErrors || []")
        results["hostErrors"] = host_errs
        results["frameErrors"] = frame_errs
        results["console"] = call("console", "--limit", "100")
        assert not host_errs, host_errs
        assert not frame_errs, frame_errs
        results["allPassed"] = True
    finally:
        call("viewport", "--width", "1305", "--height", "863")
        ev(
            "DaoanChapterPack.closeTool();"
            "if(window.__ch1OrigSave===null)localStorage.removeItem(DaoanCh1.storageKey());"
            "else localStorage.setItem(DaoanCh1.storageKey(),window.__ch1OrigSave);"
            "guanlanStage.contentWindow.location.reload();true"
        )

    (OUT / "verification.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"allPassed": True, "screenshots": len(results["screenshots"]), "dataAudit": results["dataAudit"]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
