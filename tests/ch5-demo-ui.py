"""Orca real browser inputs; eval only reads DOM/storage. Never seeds browser progress."""
import sys,json,subprocess,re,time,shutil,os,hashlib
from pathlib import Path
PAGE=sys.argv[1]; ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/design/chapter-five/demo-no-points-2026-12-14/evidence'
OUT.mkdir(parents=True,exist_ok=True)
CLI=os.environ.get('ORCA_CLI_COMMAND','orca'); actions=[];results={}
def call(*args,raw=False,page=PAGE):
 p=subprocess.run([CLI,*args,'--page',page]+([]if raw else['--json']),capture_output=True,text=True)
 if p.returncode:raise RuntimeError(p.stdout+p.stderr)
 if raw:return p.stdout
 v=json.loads(p.stdout)
 assert v.get('ok'),v
 actions.append({'command':args,'page':page,'at':time.time(),'effects':v['result'].get('effects',{})})
 (OUT/'browser-actions.json').write_text(json.dumps(actions,ensure_ascii=False,indent=2))
 return v['result']
def read(expr,page=PAGE):return json.loads(call('eval','--expression','JSON.stringify('+expr+')',page=page)['result'])
def ref(label,kind='button'):
 rows=[s for s in call('snapshot','--interactive',raw=True).splitlines() if kind+' "'+label+'"' in s]
 assert rows,(label,rows)
 return '@'+re.search(r'ref=(e\d+)',rows[0]).group(1)
def button(label):
 call('focus','--element',ref(label));return call('keypress','--key','Enter')
def state():return read('DaoanCh5.getState()')
def storage():return read('Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("daoan.jianwang.platform.")).map(k=>[k,localStorage.getItem(k)]))')
def shot(name):
 p=call('screenshot')['path'];shutil.copyfile(p,OUT/(name+'.png'))
def direct(step):
 label=['打坐预判','身份核验','读图与Excel','串联与表13','定案建议','反思呈卷','查看最终回顾'][step-1]
 call('click','--element',ref(label))
 if state()['step']!=step:button(label)
 assert state()['step']==step,(step,state()['step'])
def audit():
 return read('''(()=>{const f=document.querySelector('#jianwangStage'),d=f.contentDocument,w=f.contentWindow,btn=d.querySelector('[data-action=demoNext]'),r=btn?.getBoundingClientRect();return {width:innerWidth,height:innerHeight,stage:d.body.dataset.step,hostOverflow:document.documentElement.scrollWidth>innerWidth+1,stageOverflow:d.documentElement.scrollWidth>w.innerWidth+1,editable:[...d.querySelectorAll('input:not([type=file]),textarea,select')].filter(e=>!e.disabled&&!e.readOnly).length,broken:[...d.images].filter(e=>!e.complete||!e.naturalWidth).map(e=>e.src),pointsVisible:/过程积分|部分得分|最高.{0,12}分|计分|\\"score\\"|\\"highest\\"/.test(d.querySelector('main').innerText),demoControlsSafe:!!r&&r.top>=0&&r.bottom<=w.innerHeight-40,ai:DaoanCh5.ai.getState().unlocked,namespace:DaoanCh5.storageKey()}})()''')
before=storage()
for n in range(1,7):
 direct(n)
 for width,height in [(1305,863),(897,771)]:
  call('viewport','--width',str(width),'--height',str(height))
  a=audit();assert not a['hostOverflow'] and not a['stageOverflow'] and not a['broken'] and not a['pointsVisible'] and a['demoControlsSafe'],a
  assert a['editable']>0,a
  results[f'stage{n}-{width}']=a;shot(f'stage{n}-{width}x{height}')
 print('PASS direct demo',n,flush=True)
# Independent initial seal and AI transition, preserving an actual edited sample.
direct(1);call('fill','--element',ref('预判主因','textbox'),'--value','教师演示样例：浏览器实际改写的初判。')
button('演示下一步');assert '核对待封存原文' in read('document.querySelector("iframe").contentDocument.querySelector("main").innerText')
shot('initial-next-confirmation-897x771')
seal=read('(()=>{const d=document.querySelector("iframe").contentDocument,r=d.querySelector("[data-action=seal]").getBoundingClientRect();return {bottom:r.bottom,height:d.defaultView.innerHeight,hit:d.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.tagName}})()')
assert seal['bottom']<seal['height']-40 and seal['hit']=='BUTTON',seal
button('确认封存原文 · 开卷验图 →');assert state()['step']==2 and state()['initialSeal']['answers']['claim'].endswith('实际改写的初判。');assert read('DaoanCh5.ai.getState().unlocked')
# Reject an incorrect identity without unlocking the source, then accept the corrected retry.
call('select','--element',ref('统计口径','combobox'),'--value','快报')
button('集中核验21图（首次＋两次重试）');a=state();assert not a['rounds']['identity']['accepted']['01']['passed'];assert len(a['rounds']['identity']['attempts'])==1
shot('wrong-identity-rejected')
call('select','--element',ref('统计口径','combobox'),'--value','全项');button('集中核验21图（首次＋两次重试）');assert state()['rounds']['identity']['accepted']['01']['passed']
button('演示下一步');assert state()['step']==3 and len(state()['charts'])==2
# View preloaded works without a single download/upload; wrong numeric read is rejected.
button('Excel双图与人工核对');shot('preloaded-program-works')
button('独立辨数');call('fill','--element',ref('事故起数 · side','spinbutton'),'--value','1')
button('集中核验辨读与双图');assert not state()['readQualified'];assert not state()['rounds']['read']['accepted']['raw-accidents']['pass']
results['wrongReadRejected']=True;shot('wrong-read-rejected')
oldkey=read('DaoanCh5.storageKey()');button('重置演示');assert read('DaoanCh5.storageKey()')==oldkey;assert not state()['rounds'].get('read');assert state()['reading']['side-accidents']=='41680'
# Real manual confirmation and seal followed by read-only review and an actual HTML download.
direct(6);button('正式呈卷并封存 →');assert not state().get('submission')
call('check','--element',ref('已核对成果清单，确认按本人原文原图呈卷','checkbox'));button('正式呈卷并封存 →');assert state()['step']==7 and state()['submission'];assert 'score' not in state()['submission'];assert read('[...document.querySelector("iframe").contentDocument.querySelectorAll("[data-path], [data-decision-ref]")].filter(e=>!e.disabled&&!e.readOnly).length')==0
shot('submitted-review-897x771')
button('首次／最终作答');assert not audit()['pointsVisible'];shot('attempts-no-game-points')
r=button('导出个人调查卷 HTML');results['htmlDownload']=r.get('effects',{}).get('downloads',[])
for width,height in [(1305,863),(897,771)]:
 direct(7);call('viewport','--width',str(width),'--height',str(height));results[f'review-{width}']=audit();shot(f'review-{width}x{height}')
assert storage()==before,'Normal teacher/student archives changed during demo'
results['archivesUnchangedDuringDemo']={k:hashlib.sha256(v.encode()).hexdigest() for k,v in before.items()}
demoKey=read('DaoanCh5.storageKey()');button('退出演示');assert not read('DaoanCh5.isDemo()');assert read('DaoanCh5.storageKey()')!=demoKey
results['exitReturnedToOrdinary']=True;shot('ordinary-entry-after-exit')
button('教师演示');assert read('DaoanCh5.isDemo()');assert read('DaoanCh5.storageKey()')!=demoKey
results['reenterUsesNewNamespace']=True
(OUT/'browser-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print('PASS: six direct demos at both viewports, actual edit/reject/retry/next/reset/confirm/seal/export/exit, ordinary archives unchanged.',flush=True)
