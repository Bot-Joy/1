#!/usr/bin/env python3
"""Acceptance through Orca's built-in browser; preserves the account's old save."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import time

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/design/chapter-one/country-archives'
parser=argparse.ArgumentParser();parser.add_argument('--page',required=True);args=parser.parse_args()
results={}
def call(*cmd):
    p=subprocess.run(['orca',*cmd,'--page',args.page,'--json'],capture_output=True,text=True,check=True)
    r=json.loads(p.stdout);assert r['ok'],r;return r['result']
def ev(js):
    r=call('eval','--expression',js)['result'];return json.loads(r) if isinstance(r,str) else r
def shot(name):
    time.sleep(.4);target=OUT/(name+'.png');shutil.copyfile(call('screenshot')['path'],target);return target.name
def library(cid='de'):
    ev(f"DaoanChapterPack.closeTool();state.selectedMatId='CH1-REPORTS';DaoanCh1Reports.selectCountry('{cid}');openView('cailiao');true")
def select(name,value):
    return ev(f"(()=>{{const s=document.querySelector('[name={name}]');s.value='{value}';s.dispatchEvent(new Event('change'));return true}})()")
def measure():
    return ev("JSON.stringify({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,libraryWidth:document.querySelector('.ch1r').scrollWidth,libraryClient:document.querySelector('.ch1r').clientWidth})")
OUT.mkdir(parents=True,exist_ok=True)
call('capture','start');call('reload')
results['syntax']=ev("(async()=>{const files=['ch1-country-archives-data.js','ch1-country-archives.js','ch1-reports.js'];for(const f of files)new Function(await(await fetch(f)).text());window.__archiveErrors=[];addEventListener('error',e=>__archiveErrors.push(e.message));addEventListener('unhandledrejection',e=>__archiveErrors.push(String(e.reason)));return JSON.stringify({passed:true,files})})()")
results['stats']=ev('JSON.stringify(DAOAN_CH1_ARCHIVES.stats)')
results['viewports']=[]
for w,h in [(1305,863),(1500,863),(390,844)]:
    call('viewport','--width',str(w),'--height',str(h),*(['--mobile'] if w==390 else []));library('de')
    m=measure();assert m['width']==w and m['height']==h and m['scrollWidth']==w and m['libraryWidth']==m['libraryClient'],m
    if w==390:ev("document.querySelector('.ch1r-content').scrollIntoView({block:'start'});true")
    m['screenshot']=shot(f'archive-de-{w}x{h}');results['viewports'].append(m)
call('viewport','--width','1500','--height','863')
results['countries']=[]
for cid,y in [('de',2022),('dk',2016),('uk',2022),('us',2022),('fr',2015),('jp',2022),('se',2022),('au',2022),('kr',2022),('nz',2022),('no',2022),('nl',2022),('es',2022),('it',2022),('ca',2022)]:
    library(cid);select('year',y)
    r=ev("JSON.stringify({country:document.querySelector('[data-archive-country]').dataset.archiveCountry,year:Number(document.querySelector('[data-archive-year]').dataset.archiveYear),rows:document.querySelectorAll('[data-archive-year]').length,metrics:document.querySelector('.ch1a-metrics').innerText,links:[...document.querySelectorAll('.ch1a-body a[target=_blank]')].map(a=>a.getAttribute('href')),scrollWidth:document.documentElement.scrollWidth,width:innerWidth})")
    assert r['country']==cid and r['year']==y and r['rows']==1 and r['scrollWidth']==r['width'] and r['links'],r
    assert all('#page=' in l and l.startswith('assets/ch1-reports/') for l in r['links'])
    if cid in ['dk','uk','us','fr','jp','se']:r['screenshot']=shot(f'archive-{cid}-{y}-1500x863')
    results['countries'].append(r)
results['unavailable']=[]
for cid in ['br','in','cn']:
    library(cid);r=ev("JSON.stringify({country:document.querySelector('[name=country]').value,entries:document.querySelectorAll('[data-archive-year]').length,note:document.querySelector('.ch1r-count').innerText,index:document.querySelector('.ch1a-index')?.innerText.slice(0,180)})")
    assert r['country']==cid and r['entries']==0;r['screenshot']=shot('archive-boundary-'+cid);results['unavailable'].append(r)
library('de');select('year',2023)
results['partial2023']=ev("JSON.stringify({text:document.querySelector('.ch1a-metrics').innerText,notes:document.querySelector('.ch1a-body').innerText.includes('上半年暂定，非全年')})")
assert '1264' in results['partial2023']['text'] and results['partial2023']['notes']
library('dk');select('year',2021)
results['who2021']=ev("JSON.stringify({hasWHO:document.querySelector('.ch1a-body').innerText.includes('WHO 2023'),downloadLinks:document.querySelectorAll('a[download]').length})")
assert results['who2021']['hasWHO'] and results['who2021']['downloadLinks']
results['whoScreenshot']=shot('archive-denmark-who-2021')
library('jp');ev("document.querySelector('[data-originals]').click();true")
results['originals']=ev("JSON.stringify({rows:document.querySelectorAll('.ch1r-row').length,download:document.querySelectorAll('.ch1r-row a[download]').length})")
assert results['originals']=={'rows':12,'download':12}
# All seven scenes retain their existing state model; use a v3 save fixture.
ev("openProject(1);true");time.sleep(.7)
ev("window.__archiveOriginalSave=localStorage.getItem(DaoanCh1.storageKey());true")
try:
    ev("(()=>{const fixture={v:3,scene:'proof',id:'de',proof:{},notes:{analysis:'旧档原答保留'},legacyExtra:'retain-me',weighings:[],cleared:[],aiUsage:{firefly:[]}};localStorage.setItem(DaoanCh1.storageKey(),JSON.stringify(fixture));guanlanStage.contentWindow.location.reload();return true})()")
    time.sleep(.8)
    results['oldSave']=ev("JSON.stringify((()=>{const f=guanlanStage,raw=localStorage.getItem(DaoanCh1.storageKey()),node=f.contentDocument.querySelector('.proofDesk');DaoanCh1.openReports('jp');const during={country:document.querySelector('[name=country]').value,tool:DaoanChapterPack.getState().activeTool,view:state.view};DaoanChapterPack.closeTool();return {...during,frameSame:f===guanlanStage,nodeSame:node===f.contentDocument.querySelector('.proofDesk'),rawSame:raw===localStorage.getItem(DaoanCh1.storageKey()),analysis:f.contentWindow.GuanlanStage.snapshot().notes.analysis,legacy:f.contentWindow.GuanlanStage.snapshot().legacyExtra,steps:document.querySelectorAll('[data-step]').length}})())")
    assert results['oldSave']=={'country':'jp','tool':'cailiao','view':'project','frameSame':True,'nodeSame':True,'rawSame':True,'analysis':'旧档原答保留','legacy':'retain-me','steps':7},results['oldSave']
    results['pack']=[]
    for w,h in [(1305,863),(1500,863),(390,844)]:
        call('viewport','--width',str(w),'--height',str(h),*(['--mobile'] if w==390 else []));ev("DaoanCh1.openReports('jp');true")
        m=measure();assert m['scrollWidth']==w and m['libraryWidth']==m['libraryClient'],m
        if w==390:ev("document.querySelector('.ch1r-content').scrollIntoView({block:'start'});true")
        m['screenshot']=shot(f'archive-pack-jp-{w}x{h}');results['pack'].append(m);ev('DaoanChapterPack.closeTool();true')
    call('viewport','--width','1305','--height','863')
    ev("(()=>{const fixture=guanlanStage.contentWindow.GuanlanStage.snapshot();fixture.scene='sit';fixture.started=Date.now()-60000;fixture.sealed=null;fixture.skip=false;localStorage.setItem(DaoanCh1.storageKey(),JSON.stringify(fixture));guanlanStage.contentWindow.location.reload();return true})()")
    time.sleep(.8);ev("DaoanCh1.openReports('dk');true")
    results['meditationLock']=ev("JSON.stringify({locked:state.noAiActive,packLocked:DaoanChapterPack.getState().noAiLock,frameInert:guanlanStage.inert,scene:guanlanStage.contentWindow.GuanlanStage.snapshot().scene,aiOpen:DaoanChapterPack.openTool('faqi'),tool:DaoanChapterPack.getState().activeTool})")
    assert results['meditationLock']=={'locked':True,'packLocked':True,'frameInert':True,'scene':'sit','aiOpen':False,'tool':'cailiao'},results['meditationLock']
    results['lockScreenshot']=shot('archive-meditation-ai-lock')
finally:
    ev("DaoanChapterPack.closeTool();if(window.__archiveOriginalSave===null)localStorage.removeItem(DaoanCh1.storageKey());else localStorage.setItem(DaoanCh1.storageKey(),window.__archiveOriginalSave);guanlanStage.contentWindow.location.reload();true")
results['errors']=ev('JSON.stringify(window.__archiveErrors)');assert not results['errors'],results['errors']
results['console']=call('console','--limit','200')
results['allPassed']=True
(OUT/'browser-verification.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'allPassed':True,'stats':results['stats'],'viewports':results['viewports'],'oldSave':results['oldSave'],'meditationLock':results['meditationLock'],'errors':results['errors'],'console':results['console']},ensure_ascii=False,indent=2))
