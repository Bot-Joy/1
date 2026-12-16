"""Timeout, student denial, old archive hashes, final unit contrast and actual calculator."""
import hashlib,json,os,re,shutil,subprocess,sys
from pathlib import Path
CLI=os.environ.get('ORCA_CLI_COMMAND','orca');OUT=Path(__file__).resolve().parents[1]/'docs/design/chapter-five/five-step-2026-12-14/evidence'
timeout,student,legacy,layout=sys.argv[1:];lines=[];results={};actions=[]
def call(page,*args):
 global lines
 p=subprocess.run([CLI,*args,'--page',page,'--json'],capture_output=True,text=True);v=json.loads(p.stdout);assert v.get('ok'),v;r=v['result'];x=r.get('effects',{}).get('page',{})
 if isinstance(x,dict) and x.get('lines'):lines=x['lines'] if x.get('full') else lines+x['lines']
 if r.get('snapshot'):lines=r['snapshot'].splitlines()
 actions.append({'page':page,'args':args,'effects':r.get('effects',{})});return r
def read(page,x):return json.loads(call(page,'eval','--expression','JSON.stringify('+x+')')['result'])
def key(page,label,prefix=False):
 rows=[x for x in lines if '"'+label+('' if prefix else '"') in x and 'ref=' in x];assert rows,label
 ref='@'+re.search(r'ref=(e\d+)',rows[-1]).group(1);call(page,'focus','--element',ref);call(page,'keypress','--key','Enter')
def shot(page,name):shutil.copyfile(call(page,'screenshot')['path'],OUT/(name+'.png'))
results['timeout']=read(timeout,'(()=>{let f=document.querySelector("iframe"),d=f.contentDocument;return {state:DaoanCh5.getState(),clock:d.querySelector("#clock").innerText,hint:d.querySelector("#timeoutHint").innerText,ai:DaoanCh5.ai.getState().unlocked,dataRequested:f.contentWindow.performance.getEntriesByType("resource").some(x=>x.name.includes("five-data"))}})()')
assert not results['timeout']['state'].get('initialSeal') and not results['timeout']['ai'] and not results['timeout']['dataRequested']
assert '00:00' in results['timeout']['clock'] and results['timeout']['state']['prediction']['text'].startswith('香尽后仍可')
shot(timeout,'timeout-preserved-final')
results['student']=read(student,'({mode:__DAOAN_AUTH__.mode,demo:DaoanCh5.isDemo(),frame:!!document.querySelector("#jianwangStage"),keys:Object.keys(localStorage).filter(k=>k.includes("jianwang"))})')
assert results['student']=={'mode':'student','demo':False,'frame':False,'keys':[]};shot(student,'student-parameters-denied')
old=read(legacy,'Object.fromEntries(Object.keys(localStorage).filter(k=>/^daoan\\.jianwang\\.platform\\.v[12]:/.test(k)).map(k=>[k,localStorage.getItem(k)]))')
hashes={k:hashlib.sha256(v.encode()).hexdigest() for k,v in old.items()};baseline=json.loads((OUT/'demo-results.json').read_text())['exitAndOldArchivesUnchanged'];assert hashes==baseline
results['legacyHashes']=hashes;results['legacySubmission']=read(legacy,'!!DaoanCh5.getState().submission');assert results['legacySubmission'];shot(legacy,'legacy-readonly')
call(layout,'snapshot','--interactive');key(layout,'2 验图绘卷');call(layout,'snapshot','--interactive');call(layout,'viewport','--width','1500','--height','863')
assert read(layout,'[...document.querySelector("iframe").contentDocument.querySelectorAll(".wood-totem img")].every(i=>i.complete&&i.naturalWidth)');shot(layout,'final-gallery-1500')
key(layout,'01 ',True);shot(layout,'final-original-units');results['unitsColor']=read(layout,'(()=>{let d=document.querySelector("iframe").contentDocument;return d.defaultView.getComputedStyle(d.querySelector("th small")).color})()');assert results['unitsColor']=='rgb(105, 85, 58)'
call(layout,'viewport','--width','390','--height','844','--mobile');shot(layout,'final-narrow-table');key(layout,'合卷 · 图鉴')
call(layout,'snapshot','--interactive');key(layout,'4 残卷拨雾');call(layout,'snapshot','--interactive');
last=[x for x in lines if 'button "验算"' in x][-1];call(layout,'focus','--element','@'+re.search(r'ref=(e\d+)',last).group(1));call(layout,'keypress','--key','Tab');call(layout,'keypress','--key','Space');call(layout,'snapshot','--interactive')
row=[x for x in lines if 'textbox "计算器算式"' in x][-1];ref='@'+re.search(r'ref=(e\d+)',row).group(1)
call(layout,'fill','--element',ref,'--value','80÷(1－20÷100)');key(layout,'＝');assert read(layout,'document.querySelector("iframe").contentDocument.querySelector("#calculatorResult").innerText')=='100';shot(layout,'final-mini-calculator')
results['calculatorActualInputAndOutput']={'input':'80÷(1－20÷100)','output':'100'}
call(legacy,'reload');call(legacy,'snapshot','--interactive');key(legacy,'教师演示');call(legacy,'snapshot','--interactive')
assert read(legacy,'DaoanCh5.isDemo()&&DaoanCh5.getState().schemaVersion===3&&DaoanCh5.storageKey().startsWith("daoan.jianwang.teacher-demo.v2:")')
key(legacy,'退出演示');call(legacy,'snapshot','--interactive');assert read(legacy,'!!DaoanCh5.getState().submission&&!DaoanCh5.isDemo()&&new URLSearchParams(location.search).get("legacy")==="1"')
assert read(legacy,'localStorage.getItem(DaoanCh5.storageKey())')==old[read(legacy,'DaoanCh5.storageKey()')]
results['legacyDemoOpenedNewFiveAndReturnedUnchanged']=True;shot(legacy,'legacy-return-from-new-five-demo')
(OUT/'extra-browser-actions.json').write_text(json.dumps(actions,ensure_ascii=False,indent=2));(OUT/'extra-browser-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print('PASS timeout after refresh, genuine student denial, all 10 old hashes, final unit contrast, narrow cue, actual calculator 100.')
