"""Teacher direct scenes, viewports, isolation, reset and legacy protection via trusted inputs."""
import json,os,re,shutil,subprocess,sys,time,hashlib
from pathlib import Path
PAGE=sys.argv[1];ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/design/chapter-five/five-step-2026-12-14/evidence';OUT.mkdir(exist_ok=True)
CLI=os.environ.get('ORCA_CLI_COMMAND','orca');lines=[];log=[];results={}
def call(*args,page=PAGE):
 global lines
 p=subprocess.run([CLI,*args,'--page',page,'--json'],capture_output=True,text=True);v=json.loads(p.stdout)
 assert not p.returncode and v.get('ok'),v
 r=v['result'];x=r.get('effects',{}).get('page',{})
 if isinstance(x,dict) and x.get('lines'):lines=x['lines'] if x.get('full') else lines+x['lines']
 if r.get('snapshot'):lines=r['snapshot'].splitlines()
 log.append({'args':args,'page':page,'effects':r.get('effects',{})});(OUT/'demo-actions.json').write_text(json.dumps(log,ensure_ascii=False,indent=2));return r
def read(x,page=PAGE):return json.loads(call('eval','--expression','JSON.stringify('+x+')',page=page)['result'])
def ref(label,kind='button'):
 rows=[x for x in lines if kind+' "'+label+'"' in x]
 if not rows:call('snapshot','--interactive');rows=[x for x in lines if kind+' "'+label+'"' in x]
 assert rows,label
 return '@'+re.search('ref=(e\\d+)',rows[-1]).group(1)
def click(label):
 call('focus','--element',ref(label));return call('keypress','--key','Enter')
def shot(name):shutil.copyfile(call('screenshot')['path'],OUT/(name+'.png'))
def storage():return read('Object.fromEntries(Object.keys(localStorage).filter(k=>/^daoan\\.jianwang\\.platform\\.v[12]:/.test(k)).map(k=>[k,localStorage.getItem(k)]))')
def state():return read('DaoanCh5.getState()')
def audit():return read('(()=>{let f=document.querySelector("iframe"),d=f.contentDocument,w=f.contentWindow;return {width:innerWidth,height:innerHeight,step:DaoanCh5.getState().step,hostOverflow:document.documentElement.scrollWidth>innerWidth,stageOverflow:d.documentElement.scrollWidth>w.innerWidth,broken:[...d.images].filter(x=>!x.complete||!x.naturalWidth).map(x=>x.src),points:/积分|倒扣|重试次数|score|highest/.test(d.querySelector("main").innerText),readOnly:!!DaoanCh5.getState().submission,mainHeight:d.querySelector("main").offsetHeight}})()')
call('snapshot','--interactive');before=storage();key=read('DaoanCh5.storageKey()');assert '.teacher-demo.v2:' in key
names=['1 案前预判','2 验图绘卷','3 线索串联','4 残卷拨雾','5 定案复盘','结局预览']
for i,name in enumerate(names,1):
 click(name);time.sleep(.25);call('snapshot','--interactive');assert state()['step']==min(i,5)
 assert bool(state().get('submission'))==(i==6)
 for width,height in [(1500,863),(1305,863),(897,771),(390,844)]:
  call('viewport','--width',str(width),'--height',str(height),*(['--mobile'] if width==390 else []));a=audit()
  assert not a['hostOverflow'] and not a['stageOverflow'] and not a['broken'] and not a['points'],a
  results[f'demo{i}-{width}']=a;shot(f'demo{i}-{width}x{height}')
 print('PASS direct scene and 4 sizes',i,flush=True)
click('4 残卷拨雾');time.sleep(.2);call('snapshot','--interactive');call('fill','--element',ref('2024事故起数','textbox'),'--value','999');assert state()['yoy']['accidents']['value']=='999'
click('重置演示');time.sleep(.2);assert state()['yoy']=={};assert read('DaoanCh5.storageKey()')==key
results['resetCurrentSampleOnly']=True
snapshot=read('localStorage.getItem(DaoanCh5.storageKey())')
r=subprocess.run([CLI,'tab','create','--url','http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&demo=panel&trial=five-second-demo&v=7','--json'],capture_output=True,text=True);p2=json.loads(r.stdout)['result']['browserPageId']
call('snapshot','--interactive',page=p2);key2=read('DaoanCh5.storageKey()',page=p2);assert key2!=key
assert read('localStorage.getItem('+json.dumps(key)+')',page=p2)==snapshot
results['separateDemoKeys']=[key,key2]
call('snapshot','--interactive');click('退出演示');time.sleep(.2);call('snapshot','--interactive');assert not read('DaoanCh5.isDemo()');assert '.platform.v3:' in read('DaoanCh5.storageKey()');assert storage()==before
results['exitAndOldArchivesUnchanged']={k:hashlib.sha256(v.encode()).hexdigest() for k,v in before.items()}
shot('demo-exit-normal')
(OUT/'demo-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print('PASS 5 direct teacher steps, ending, reset, isolated concurrent samples and legacy bytes.',flush=True)
