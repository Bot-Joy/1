#!/usr/bin/env python3
"""Focused source-link checks in the remaining chapter-one scenes (Orca)."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import time

parser=argparse.ArgumentParser()
parser.add_argument('--page',required=True)
args=parser.parse_args()
out=Path(__file__).resolve().parents[1]/'docs/design/chapter-one/real-reports-2026-12-15'

def call(*cmd):
    p=subprocess.run(['orca',*cmd,'--page',args.page,'--json'],capture_output=True,text=True,check=True)
    r=json.loads(p.stdout)
    assert r['ok'],r
    return r['result']

def ev(js):
    r=call('eval','--expression',js)['result']
    return json.loads(r) if isinstance(r,str) else r

def shot(name):
    time.sleep(.7)
    shutil.copyfile(call('screenshot')['path'],out/(name+'.png'))

ev("(()=>{DaoanChapterPack.closeTool();window.__extraOriginal=localStorage.getItem(DaoanCh1.storageKey());const fixture={v:3,scene:'scale',id:'de',proof:{de:{0:{i:0,text:'2023'},1:{i:1,text:'2839 deaths'},2:{i:2,text:'within 30 days'},3:{i:3,text:'84400000 residents'}}},metric:'pop',den:'pop',weighings:[{metric:'pop',den:'pop',value:3.36,raw:'3.36',result:'3.36',at:Date.now()}],sealed:Date.now(),prediction:'us',notes:{what:'旧答特点',why:'旧答成因',how:'旧答措施',analysis:'既有分析原答'},cleared:['de'],revealed:false,log:[],aiUsage:{mirror:[],monkey:[]}};localStorage.setItem(DaoanCh1.storageKey(),JSON.stringify(fixture));guanlanStage.contentWindow.location.reload();return true})()")
time.sleep(1)
ev("guanlanStage.contentWindow.__acceptanceErrors=[];guanlanStage.contentWindow.addEventListener('error',e=>guanlanStage.contentWindow.__acceptanceErrors.push(e.message));true")
results={}
try:
    call('viewport','--width','1305','--height','863')
    for step in ['scale','atlas','report']:
        ev(f"guanlanStage.contentWindow.GuanlanStage.go('{step}');true")
        time.sleep(1)
        results[step]=ev("JSON.stringify((()=>{const f=guanlanStage,doc=f.contentDocument,link=doc.querySelector('[data-report-country]');const before=JSON.stringify(f.contentWindow.GuanlanStage.snapshot());link.click();const rows=document.querySelectorAll('.ch1r-row').length;DaoanChapterPack.closeTool();return {scene:f.contentWindow.GuanlanStage.snapshot().scene,rows,frameSame:f===guanlanStage,stateSame:before===JSON.stringify(f.contentWindow.GuanlanStage.snapshot()),width:f.contentWindow.innerWidth,scrollWidth:doc.documentElement.scrollWidth}})())")
        assert results[step]['stateSame'] and results[step]['frameSame'] and results[step]['scrollWidth']==results[step]['width'],results[step]
        assert results[step]['scene']==step,results[step]
        shot('chapter-'+step+'-1305x863')
    results['missingCountry']=ev("JSON.stringify((()=>{DaoanCh1.openReports('jp');return {count:document.querySelectorAll('.ch1r-row').length,note:document.querySelector('.ch1r-context').textContent,active:document.querySelector('.ch1r-groups .active').dataset.group}})())")
    assert results['missingCountry']['count']==12 and results['missingCountry']['active']=='intl'
    call('viewport','--width','390','--height','844','--mobile')
    results['mobilePack']=ev("JSON.stringify({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,libraryWidth:document.querySelector('.ch1r').scrollWidth,libraryClient:document.querySelector('.ch1r').clientWidth,drawerWidth:document.querySelector('.dcp-drawer-body').scrollWidth,drawerClient:document.querySelector('.dcp-drawer-body').clientWidth})")
    assert results['mobilePack']['libraryWidth']==results['mobilePack']['libraryClient'],results['mobilePack']
    shot('chapter-pack-international-390x844')
    call('viewport','--width','1305','--height','863')
    ev("DaoanChapterPack.closeTool();guanlanStage.contentWindow.GuanlanStage.go('end');true")
    time.sleep(1)
    results['endBeforeSubmission']=ev("JSON.stringify({done:guanlanStage.contentWindow.GuanlanStage.snapshot().done,hasAnswers:!!guanlanStage.contentDocument.querySelector('.endAnswerSheet'),text:guanlanStage.contentDocument.querySelector('main').innerText.slice(0,300)})")
    assert not results['endBeforeSubmission']['done'] and not results['endBeforeSubmission']['hasAnswers']
    results['steps']=ev("JSON.stringify([...document.querySelectorAll('[data-step]')].map(e=>e.dataset.step))")
    assert len(results['steps'])==7
    results['frameErrors']=ev('JSON.stringify(guanlanStage.contentWindow.__acceptanceErrors)')
    assert not results['frameErrors'],results['frameErrors']
finally:
    ev("(()=>{DaoanChapterPack.closeTool();if(window.__extraOriginal===null)localStorage.removeItem(DaoanCh1.storageKey());else localStorage.setItem(DaoanCh1.storageKey(),window.__extraOriginal);guanlanStage.contentWindow.location.reload();return true})()")
time.sleep(.8)
ev('DaoanCh1.openReports();true')
results['console']=call('console','--limit','100')
results['allPassed']=True
(out/'scene-verification.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(results,ensure_ascii=False,indent=2))
