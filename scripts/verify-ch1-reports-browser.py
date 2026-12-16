#!/usr/bin/env python3
"""Orca embedded-browser acceptance; uses an isolated localhost:8906 demo session."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/design/chapter-one/real-reports-2026-12-15'
parser = argparse.ArgumentParser()
parser.add_argument('--page', required=True)
args = parser.parse_args()
results = {}

def orca(*cmd):
    run = subprocess.run(['orca', *cmd, '--page', args.page, '--json'], text=True, capture_output=True, check=True)
    data = json.loads(run.stdout)
    assert data['ok'], data
    return data['result']

def ev(js):
    result = orca('eval', '--expression', js)['result']
    return json.loads(result) if isinstance(result, str) else result

def capture(name):
    time.sleep(.7)
    shot = orca('screenshot')['path']
    target = OUT / f'{name}.png'
    shutil.copyfile(shot, target)
    return target.name

def measure():
    return ev('JSON.stringify({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,rows:document.querySelectorAll(".ch1r-row").length})')

def library():
    ev("state.selectedMatId='CH1-REPORTS'; DaoanCh1Reports.selectCountry(); openView('cailiao'); true")

OUT.mkdir(parents=True, exist_ok=True)
orca('reload')
orca('capture', 'start')
time.sleep(.5)
results['syntax'] = ev("(async()=>{const files=['ch1-reports-data.js','ch1-reports.js','ch1-wuzhou.js','ch1-guanlan/play.js','ch1-guanlan/bridge.js']; for(const f of files) new Function(await (await fetch(f)).text()); return JSON.stringify({passed:true,files})})()")
library()
results['groups'] = ev("""JSON.stringify([...document.querySelectorAll('[data-group]')].map(b=>{b.click(); return {group:b.dataset.group,count:document.querySelectorAll('.ch1r-row').length,pressed:b.getAttribute('aria-pressed')}}))""")
assert [r['count'] for r in results['groups']] == [46, 1, 7, 7, 9, 10, 12]
ev("document.querySelector('[data-group=all]').click(); true")
results['links'] = ev("JSON.stringify({preview:[...document.querySelectorAll('.ch1r-actions a[target=_blank]')].length,download:[...document.querySelectorAll('.ch1r-actions a[download]')].length,unsafe:[...document.querySelectorAll('.ch1r-actions a')].filter(a=>!a.href.startsWith(location.origin+'/platform-v2/assets/ch1-reports/')).length})")
assert results['links'] == {'preview':46,'download':46,'unsafe':0}
results['filters'] = ev("""JSON.stringify((()=>{const q=document.querySelector('.ch1r input'),y=document.querySelector('[name=year]'),o=document.querySelector('[name=order]'); const out={}; document.querySelector('[data-group=intl]').click(); y.value='2023';y.dispatchEvent(new Event('change'));out.year2023=document.querySelectorAll('.ch1r-row').length;q.value='WHO';q.dispatchEvent(new Event('input'));out.who=document.querySelectorAll('.ch1r-row').length;q.value='不存在的报告';q.dispatchEvent(new Event('input'));out.empty=document.querySelector('.ch1r-empty')!==null;document.querySelector('.ch1r-reset').click();const order=document.querySelector('[name=order]');order.value='asc';order.dispatchEvent(new Event('change'));out.firstAscending=document.querySelector('.ch1r-year').firstChild.textContent;order.value='desc';order.dispatchEvent(new Event('change'));out.firstDescending=document.querySelector('.ch1r-year').firstChild.textContent;return out})())""")
assert results['filters'] == {'year2023':2,'who':1,'empty':True,'firstAscending':'2013','firstDescending':'2023'}
results['libraryViewports'] = []
for width, height in [(1305,863),(1500,863),(390,844)]:
    orca('viewport','--width',str(width),'--height',str(height), *(['--mobile'] if width==390 else []))
    library()
    m = measure()
    assert m['width']==width and m['height']==height and m['scrollWidth']==width, m
    m['screenshot']=capture(f'library-{width}x{height}')
    results['libraryViewports'].append(m)
orca('viewport','--width','1500','--height','863')
ev("document.querySelector('[data-group=fr]').click();const q=document.querySelector('.ch1r input');q.value='2021';q.dispatchEvent(new Event('input'));true")
results['largeFileScreenshot'] = capture('library-france-2021-search-1500x863')
ev("openProject(1);true")
time.sleep(1)
results['chapterViewports']=[]
for width,height in [(1305,863),(1500,863),(390,844)]:
    orca('viewport','--width',str(width),'--height',str(height), *(['--mobile'] if width==390 else []))
    m=ev('JSON.stringify({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,frameWidth:guanlanStage.contentDocument.documentElement.scrollWidth,frameViewport:guanlanStage.contentWindow.innerWidth,sourceLinks:guanlanStage.contentDocument.querySelectorAll("[data-report-country]").length})')
    assert m['scrollWidth']==width and m['frameWidth']==m['frameViewport'],m
    m['screenshot']=capture(f'chapter-intro-{width}x{height}')
    results['chapterViewports'].append(m)
orca('viewport','--width','1305','--height','863')
results['introBridge'] = ev("JSON.stringify((()=>{const f=guanlanStage;window.__ch1FrameBefore=f;const raw=localStorage.getItem(DaoanCh1.storageKey());f.contentDocument.querySelector('[data-report-country]').click();const during={rows:document.querySelectorAll('.ch1r-row').length,view:state.view,tool:DaoanChapterPack.getState().activeTool,inert:f.inert}; DaoanChapterPack.closeTool();return {...during,frameSame:f===guanlanStage,rawSame:raw===localStorage.getItem(DaoanCh1.storageKey()),scene:f.contentWindow.GuanlanStage.snapshot().scene}})())")
assert results['introBridge']=={'rows':46,'view':'project','tool':'cailiao','inert':True,'frameSame':True,'rawSame':True,'scene':'home'}
ev("DaoanCh1.openReports('us');true")
results['packScreenshot']=capture('chapter-pack-us-reports-1305x863')
ev("DaoanChapterPack.closeTool();window.__ch1OriginalSave=localStorage.getItem(DaoanCh1.storageKey());true")
# Old v3 save fields remain untouched; source reading only uses transient filters.
try:
    results['oldArchive'] = ev("JSON.stringify((()=>{const key=DaoanCh1.storageKey();const fixture={v:3,scene:'proof',id:'de',proof:{},aiUsage:{firefly:[]},notes:{analysis:'旧档正文 · 原答保留'},legacyExtra:'retain-me',weighings:[],cleared:[]};localStorage.setItem(key,JSON.stringify(fixture));guanlanStage.contentWindow.location.reload();return {fixture:true}})())")
    time.sleep(.8)
    results['oldArchive'] = ev("JSON.stringify((()=>{const f=guanlanStage,doc=f.contentDocument,raw=localStorage.getItem(DaoanCh1.storageKey());const before=f.contentWindow.GuanlanStage.snapshot();const sameNode=doc.querySelector('.proofDesk');doc.querySelector('[data-report-country]').click();const rows=document.querySelectorAll('.ch1r-row').length;DaoanChapterPack.closeTool();return {scene:before.scene,id:before.id,analysis:before.notes.analysis,legacyExtra:before.legacyExtra,rows,frameSame:f===guanlanStage,nodeSame:sameNode===f.contentDocument.querySelector('.proofDesk'),rawSame:raw===localStorage.getItem(DaoanCh1.storageKey()),migratedMonkey:Array.isArray(before.aiUsage.monkey)}})())")
    assert results['oldArchive']['rows']==1 and results['oldArchive']['nodeSame'] and results['oldArchive']['rawSame']
    results['proofScreenshot']=capture('chapter-proof-germany-1305x863')
    # A running meditation remains paused by the existing pack; AI remains sealed.
    ev("const fixture=guanlanStage.contentWindow.GuanlanStage.snapshot();fixture.scene='sit';fixture.started=Date.now()-60000;fixture.sealed=null;fixture.skip=false;localStorage.setItem(DaoanCh1.storageKey(),JSON.stringify(fixture));guanlanStage.contentWindow.location.reload();true")
    time.sleep(.8)
    results['meditationLock'] = ev("JSON.stringify((()=>{DaoanCh1.openReports('de');return {locked:state.noAiActive,packLocked:DaoanChapterPack.getState().noAiLock,frameInert:guanlanStage.inert,paused:guanlanStage.contentDocument.documentElement.classList.contains('pack-paused'),aiOpen:DaoanChapterPack.openTool('faqi'),tool:DaoanChapterPack.getState().activeTool}})())")
    assert results['meditationLock']=={'locked':True,'packLocked':True,'frameInert':True,'paused':True,'aiOpen':False,'tool':'cailiao'}
    ev("DaoanChapterPack.closeTool();true")
    results['lockScreenshot']=capture('chapter-meditation-ai-lock-1305x863')
finally:
    ev("DaoanChapterPack.closeTool();if(window.__ch1OriginalSave===null)localStorage.removeItem(DaoanCh1.storageKey());else localStorage.setItem(DaoanCh1.storageKey(),window.__ch1OriginalSave);guanlanStage.contentWindow.location.reload();true")
time.sleep(.8)
ev("DaoanCh1.openReports();true")
results['console'] = orca('console','--limit','200')
results['allPassed']=True
(OUT/'browser-verification.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'passed':True,'groups':results['groups'],'libraryViewports':results['libraryViewports'],'chapterViewports':results['chapterViewports'],'oldArchive':results['oldArchive'],'meditationLock':results['meditationLock'],'console':results['console']},ensure_ascii=False,indent=2))
