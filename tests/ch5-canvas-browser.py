"""Trusted Orca browser inputs; JS evaluations only read DOM, geometry and storage."""
import os,json,re,subprocess,shutil,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/design/chapter-five/canvas-calc-2026-12-15/evidence';OUT.mkdir(parents=True,exist_ok=True)
class Browser:
 def __init__(self,page,name):self.page=page;self.name=name;self.lines=[];self.actions=[];self.snap()
 def call(self,*args):
  p=subprocess.run([os.environ.get('ORCA_CLI_COMMAND','orca'),*args,'--page',self.page,'--json'],capture_output=True,text=True,timeout=25)
  v=json.loads(p.stdout)
  if not v.get('ok'):raise RuntimeError(v)
  r=v['result'];x=r.get('effects',{}).get('page',{})
  if isinstance(x,dict) and x.get('lines'):self.lines=x['lines'] if x.get('full') else self.lines+x['lines']
  if r.get('snapshot'):self.lines=r['snapshot'].splitlines()
  self.actions.append({'args':args,'at':time.time(),'effects':r.get('effects',{})})
  (OUT/(self.name+'-actions.json')).write_text(json.dumps(self.actions,ensure_ascii=False,indent=2));return r
 def read(self,x):return json.loads(self.call('eval','--expression','JSON.stringify('+x+')')['result'])
 def dom(self,x):return self.read('(()=>{let d=document.querySelector("#jianwangStage").contentDocument;return '+x+'})()')
 def state(self):return self.read('DaoanCh5.getState()')
 def snap(self):return self.call('snapshot','--interactive')
 def ref(self,label,kind='button',prefix=False):
  rows=[x for x in self.lines if kind+' "'+label+('' if prefix else '"') in x and '[disabled' not in x]
  if not rows:self.snap();rows=[x for x in self.lines if kind+' "'+label+('' if prefix else '"') in x and '[disabled' not in x]
  assert rows,label
  return '@'+re.search(r'ref=(e\d+)',rows[-1]).group(1)
 def key(self,label,prefix=False):
  try:self.call('focus','--element',self.ref(label,prefix=prefix))
  except RuntimeError as exc:
   if 'browser_stale_ref' not in str(exc):raise
   self.snap();self.call('focus','--element',self.ref(label,prefix=prefix))
  self.call('keypress','--key','Enter')
 def fill(self,label,value):
  try:self.call('fill','--element',self.ref(label,'textbox'),'--value',value)
  except RuntimeError as exc:
   if 'browser_stale_ref' not in str(exc):raise
   self.snap();self.call('fill','--element',self.ref(label,'textbox'),'--value',value)
 def shot(self,name):
  try:shutil.copyfile(self.call('screenshot')['path'],OUT/(name+'.png'))
  except (RuntimeError,subprocess.TimeoutExpired) as exc:
   self.actions.append({'captureUnavailable':name,'reason':str(exc)});(OUT/(self.name+'-actions.json')).write_text(json.dumps(self.actions,ensure_ascii=False,indent=2))
 def viewport(self,w=1305,h=863):
  self.call('viewport','--width',str(w),'--height',str(h),*(['--mobile'] if w<500 else []));time.sleep(.3);self.snap()
 def wait_step(self,n):
  for _ in range(15):
   if self.state().get('step')==n and self.dom('!!d.querySelector("main h1")'):time.sleep(.45);self.snap();return
   time.sleep(.15)
  raise AssertionError('stage failed to render '+str(n))
 def judge(self):
  d=self.dom('({meta:d.querySelector(".paper-meta").innerText,scope:d.querySelector(".scope-facts").innerText,note:d.querySelector(".marginal-note p").innerText})')
  assert '原卷口径' not in d['meta']
  coverage='快报' if '首报' in d['meta'] else '全项';scope='子集' if '登记对象仅为' in d['scope'] else '总量';note=d['note']
  kind='百分数误读' if '即' in note else '混用指标分母' if '除以本表事故' in note else '混用指标单位' if '二者合计' in note else '混用快报全项' if '同比上升' in note else '子集冒充总体' if '因此' in note else '无误'
  for label in [coverage,scope,kind]:self.key(label)
  return {'coverage':coverage,'scope':scope,'kind':kind,**d}
 def point(self,selector):return self.dom('(()=>{let e=d.querySelector('+json.dumps(selector)+'),r=e.getBoundingClientRect(),p=parent.document.querySelector("#jianwangStage").getBoundingClientRect();return {x:r.x+r.width/2+p.x,y:r.y+r.height/2+p.y}})()')
 def mouse(self,kind,p):return self.call('mouse',kind,'--x',str(p['x']),'--y',str(p['y']))
 def drag(self,a,b,shot=None):
  p=self.point(a);q=self.point(b);assert 60<p['y']<820 and 60<q['y']<820,(p,q)
  before=len(self.state()['links']);self.mouse('move',p);self.mouse('down',p)
  for t in [.2,.4,.65,1]:self.mouse('move',{'x':p['x']+(q['x']-p['x'])*t,'y':p['y']+(q['y']-p['y'])*t})
  if shot:self.shot(shot)
  self.mouse('up',q)
  if len(self.state()['links'])==before:
   # A screenshot can disturb native pointer capture in this engine. Retry genuine input.
   self.key('取消选取');p=self.point(a);q=self.point(b);self.mouse('down',p)
   for t in [.2,.4,.65,1]:self.mouse('move',{'x':p['x']+(q['x']-p['x'])*t,'y':p['y']+(q['y']-p['y'])*t})
   self.mouse('up',q)
  assert len(self.state()['links'])>before
 def select_evidence(self,ident,slot=1):
  self.key('从全部原卷与绘卷选择' if slot==1 and self.dom('!!d.querySelector(".empty-slot")') else '更换右证据' if slot else '更换左证据')
  self.key(ident+' ',prefix=True)
 def verify(self,metric):
  # Native keyboard activation works even on a horizontally scrolled narrow table.
  labels={'accidents':'事故起数','deaths':'死亡人数','injuries':'受伤人数','loss':'直接财产损失'}
  self.call('focus','--element',self.ref('2024'+labels[metric],'textbox'));self.call('keypress','--key','Tab');self.call('keypress','--key','Enter');time.sleep(.55);self.snap()
 def audit(self):return self.read('(()=>{let f=document.querySelector("#jianwangStage"),d=f.contentDocument,w=f.contentWindow,p=d.querySelector(".atlas-progress").getBoundingClientRect(),tools=d.querySelector(".teacher-tools")?.getBoundingClientRect(),h=d.querySelector(".scene-heading")?.getBoundingClientRect();return {width:innerWidth,height:innerHeight,hostOverflow:document.documentElement.scrollWidth>innerWidth+1,stageOverflow:d.documentElement.scrollWidth>w.innerWidth+1,progress:{top:p.top,bottom:p.bottom},toolsOverlap:!!tools&&tools.top<p.bottom-1&&tools.bottom>p.top+1,headingOverlap:!!h&&h.top<p.bottom-1&&h.bottom>p.top+1,broken:[...d.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)}})()')
 def old_storage(self):return self.read('Object.fromEntries(Object.keys(localStorage).filter(k=>/^daoan\\.jianwang\\.(platform\\.v[123]|teacher-demo\\.v[12]):/.test(k)).map(k=>[k,localStorage.getItem(k)]))')
 def save_result(self,data): (OUT/(self.name+'-results.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2))
