"""Real Orca inputs on an ordinary new trial; eval is read-only DOM/storage evidence."""
import json, os, re, shutil, subprocess, sys, time
from pathlib import Path
PAGE=sys.argv[1];ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/design/chapter-five/five-step-2026-12-14/evidence';OUT.mkdir(parents=True,exist_ok=True)
CLI=os.environ.get('ORCA_CLI_COMMAND','orca');finish='--finish' in sys.argv;resume='--resume' in sys.argv or finish;log=json.loads((OUT/'browser-actions.json').read_text()) if resume else [];results={};lines=[]
def call(*args,page=PAGE):
 global lines
 p=subprocess.run([CLI,*args,'--page',page,'--json'],text=True,capture_output=True)
 v=json.loads(p.stdout)
 if p.returncode or not v.get('ok'):raise RuntimeError(v)
 r=v['result'];effects=r.get('effects',{});new=effects.get('page',{})
 if isinstance(new,dict) and new.get('lines'):
  if new.get('full'):lines=new['lines']
  else:lines+=new['lines']
 if r.get('snapshot'):lines=r['snapshot'].splitlines()
 log.append({'args':args,'page':page,'at':time.time(),'effects':effects})
 (OUT/'browser-actions.json').write_text(json.dumps(log,ensure_ascii=False,indent=2))
 return r
def read(x,page=PAGE):return json.loads(call('eval','--expression','JSON.stringify('+x+')',page=page)['result'])
def snap():return call('snapshot','--interactive')
def ref(label,kind='button',prefix=False):
 rows=[x for x in lines if kind+' "'+label+('' if prefix else '"') in x and '[disabled' not in x]
 if not rows:snap();rows=[x for x in lines if kind+' "'+label+('' if prefix else '"') in x and '[disabled' not in x]
 assert rows,(label,lines)
 return '@'+re.search(r'ref=(e\d+)',rows[-1]).group(1)
def click(label,prefix=False):
 call('focus','--element',ref(label,prefix=prefix));return call('keypress','--key','Enter')
def fill(label,value):return call('fill','--element',ref(label,'textbox'),'--value',value)
def shot(name):
 r=call('screenshot');shutil.copyfile(r['path'],OUT/(name+'.png'))
def state():return read('DaoanCh5.getState()')
F='document.querySelector("#jianwangStage").contentDocument'
def dom(x):return read('(()=>{const d='+F+';return '+x+'})()')
def viewport(w,h):call('viewport','--width',str(w),'--height',str(h))
def normal_storage():return read('Object.fromEntries(Object.keys(localStorage).filter(k=>/^daoan\\.jianwang\\.(platform\\.v[12]|teacher-demo\\.v1):/.test(k)).map(k=>[k,localStorage.getItem(k)]))')
def pick_audit():
 meta=dom('({coverage:d.querySelector(".paper-meta strong").textContent,note:d.querySelector(".marginal-note p").textContent})')
 coverage='快报' if '快报' in meta['coverage'] else '全项';scope='子集' if '子集' in meta['coverage'] else '总量'
 note=meta['note'];kind='百分数误读' if '即 ' in note else '混用快报全项' if '同比上升' in note else '子集冒充总体' if '所以' in note else '无误'
 for label in [coverage,scope,kind]:click(label)
 return {'coverage':coverage,'scope':scope,'kind':kind,'note':note}
def real_drag():
 # Real trusted pointer down/move/up, not two selects or synthetic DOM events.
 coords=dom('(()=>{let p=parent.document.querySelector("#jianwangStage").getBoundingClientRect();return ["03","10"].map(id=>{let e=d.querySelector("[data-node=\\\""+id+"\\\"]"),r=e.getBoundingClientRect();return {x:r.x+r.width/2+p.x,y:r.y+r.height/2+p.y}})})()')
 assert all(65<p['y']<863 for p in coords),coords
 a,b=coords;call('mouse','move','--x',str(a['x']),'--y',str(a['y']));call('mouse','down','--x',str(a['x']),'--y',str(a['y']))
 for t in [.25,.5,.75,1]:call('mouse','move','--x',str(a['x']+(b['x']-a['x'])*t),'--y',str(a['y']+(b['y']-a['y'])*t))
 shot('05-live-drag');call('mouse','up','--x',str(b['x']),'--y',str(b['y']));assert len(state()['links'])==1
 shot('06-valid-chain');results['realDrag']=coords
 click('撤销最后一条');assert not state()['links']

if not finish:
 snap();viewport(1500,863);before=normal_storage()
 if not resume:
  assert state()['schemaVersion']==3 and not state().get('initialSeal')
  assert not dom('!!d.defaultView.JW5Data')
  assert read('state.noAiActive')
  assert not dom('d.defaultView.performance.getEntriesByType("resource").some(r=>r.name.includes("five-data"))')
  call('check','--element',ref('超速','checkbox'));fill('简述判断依据','我猜超速更容易造成严重事故；以死亡人数/事故起数为角度，先留自己的判断。')
  call('click','--element',ref('致死风险（死亡/起）','radio'))
  prediction=state()['prediction'];call('reload');snap();assert state()['prediction']==prediction
  shot('01-prediction-preserved');click('朱砂封存 · 开卷验图 →')
  time.sleep(.8);snap();assert state()['step']==2 and state()['initialSeal']['answers']==prediction
  assert not read('state.noAiActive');shot('02-gallery-1500')
 else:
  prediction=state()['initialSeal']['answers']
  if dom('d.querySelector("#chartDialog").open'):click('合卷 · 图鉴')
 results['earlySeal']=True;results['tables']=[]
 for n in range(1,22):
  ident=str(n).zfill(2)
  if resume and ident in state()['audits']:continue
  click(ident+' ',prefix=True)
  assert dom('d.querySelector("#chartDialog").open')
  picks=pick_audit()
  viewport(1305 if n%2 else 897,863 if n%2 else 771)
  # Read each opened original, not a populated demo. Save a visible table photograph.
  call('focus','--element',ref('合卷 · 图鉴'));shot('table-'+ident)
  if ident in ['02','03','13']:click('玄墨 · 存疑')
  else:click('朱砂 · 入链')
  assert state()['audits'][ident]['status']==('存疑' if ident in ['02','03','13'] else '入链'),(ident,picks)
  if ident=='01':
   call('select','--element',ref('绘图指标','combobox'),'--value','deaths')
   call('select','--element',ref('图形','combobox'),'--value','pie')
   click('发光符印 · 一键绘卷');assert state()['charts']['01']['type']=='pie';shot('03-in-scroll-pie')
   call('select','--element',ref('图形','combobox'),'--value','bar');click('替换重画 · 携至白板');assert state()['charts']['01']['type']=='bar'
  if ident=='13':assert '2024' not in dom('d.querySelector(".data-table-wrap").innerText')
  results['tables'].append({'id':ident,'visiblePicks':picks,'status':state()['audits'][ident]['status']})
  click('合卷 · 图鉴')
  print('PASS actual table',ident,flush=True)
 assert len(state()['audits'])==21
 viewport(1305,863);click('携证据 · 前往线索白板 →');assert state()['step']==3
 fill('我的独立推理','我的草稿先留在白板。不同维度的边际表不能证明同一事故的因果关系。')
 click('留存推理 · 前往残卷拨雾 →');assert state()['step']==3
 assert '缺证' in dom('d.querySelector("main").innerText');shot('04-missing-core-evidence')
 click('回原卷03复核');assert dom('d.querySelectorAll(".clue-highlight").length')==2
 pick_audit();click('朱砂 · 复核入链');click('复核完毕 · 返回原处')
 assert state()['step']==3 and state()['reasoning'].startswith('我的草稿') and state()['charts']['01']['type']=='bar'
 results['reviewReturn3']=True
 real_drag()
else:
 snap();viewport(1305,863);before=normal_storage();prediction=state()['initialSeal']['answers'];results.update({'earlySeal':True,'reviewReturn3':True,'realDrag':True})
 if '--drag-resume' in sys.argv:real_drag()

# Keyboard endpoint alternative.
snap();first=ref('原表 01',prefix=True);call('focus','--element',first);call('keypress','--key','Enter');call('focus','--element',ref('原表 03',prefix=True));call('keypress','--key','Enter');assert len(state()['links'])==1
click('留存推理 · 前往残卷拨雾 →');assert state()['step']==4
assert not dom('d.querySelector(".x-chart")');assert dom('[...d.querySelectorAll("[data-yoy]")].every(e=>e.disabled)')
shot('07-table13-isolated');links=state()['links'];reason=state()['reasoning'];click('回原卷13复核');pick_audit();click('朱砂 · 复核入链');click('复核完毕 · 返回原处')
assert state()['step']==4 and state()['links']==links and state()['reasoning']==reason
results['reviewReturn13']=True
fill('2024直接财产损失','1')
# Pick the metric-specific verify by accessible button refs in row, using observed DOM rectangle.
def verify_metric(metric):
 point=dom('(()=>{let b=d.querySelector("[data-act=verify][data-metric='+metric+']"),r=b.getBoundingClientRect(),p=parent.document.querySelector("iframe").getBoundingClientRect();return {x:r.x+r.width/2+p.x,y:r.y+r.height/2+p.y}})()')
 call('mouse','click','--x',str(point['x']),'--y',str(point['y']))
verify_metric('loss');assert state()['mistakes']['loss']==1
assert '基期＝' not in dom('d.querySelector("main").innerText');shot('08-first-error-sign')
verify_metric('loss');assert state()['mistakes']['loss']==2
assert '基期＝' in dom('d.querySelector("main").innerText');shot('09-second-error-formula')
for metric,label,value in [('accidents','事故起数','100'),('deaths','死亡人数','20'),('injuries','受伤人数','100'),('loss','直接财产损失','100')]:
 fill('2024'+label,value);verify_metric(metric);assert state()['yoy'][metric]['ok']
assert dom('!!d.querySelector(".x-chart")');shot('10-x-trend')
fill('我对背离趋势与机理的解读','财损下降而死伤人数上升，可能与事故严重度和财产价格口径等有关；还需要个案、暴露量与价格资料查证，不能只由两年汇总断定机理。')
click('携残卷 · 前往定案复盘 →');assert state()['step']==5 and not state()['torn'];shot('11-sealed-opening')
click('点击或横向滑动 · 撕开封条');assert state()['torn']
assert prediction['text'] in dom('d.querySelector(".prediction-seal").innerText');shot('12-torn-comparison')
fill('我的规律与预判复盘','原来按致死风险判断，不应把频数最高当作后果最重。超速和事故形态两表可比较构成，却不能证明超速就是某类事故的原因；我的预判仍需交叉资料支持。')
fill('我的具体改善建议','先调查高后果事故路段的防护设施和车速，在核实的重点路段完善限速提示与路侧防护；记录同期车流、事故和伤亡数据，比较整改效果。')
click('定案封存 · 鉴往知来 →');assert state()['submission'];assert state()['audits']['02']['status']=='存疑'
saved=read('localStorage.getItem(DaoanCh5.storageKey())');call('reload');snap();assert read('localStorage.getItem(DaoanCh5.storageKey())')==saved
assert dom('d.querySelectorAll("textarea,input,select").length')==0
shot('13-refresh-readonly');assert normal_storage()==before
results['allAuditRecords']=state()['audits']
results.update({'ordinaryCompleted':True,'normalLegacyArchivesUnchanged':True,'key':read('DaoanCh5.storageKey()'),'final':state()})
(OUT/'browser-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print('PASS ordinary five-step full path with 21 real original audits, drawing, drag, repair, errors, tearing and immutable refresh.',flush=True)
