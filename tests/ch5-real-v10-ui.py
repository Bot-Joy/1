"""Real trusted Orca browser inputs; eval reads state/DOM/geometry only."""
import importlib.util,json,sys,time,urllib.request,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('base',ROOT/'tests/ch5-canvas-browser.py');base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
OUT=ROOT/'docs/design/chapter-five/real-data-v10-2026-12-15/evidence';OUT.mkdir(parents=True,exist_ok=True);base.OUT=OUT
class Browser(base.Browser):
 def viewport(self,w=1305,h=863):
  self.call('viewport','--width',str(w),'--height',str(h),'--scale','1',*(['--mobile'] if w<500 else []));time.sleep(.3);self.snap()
 def old_storage(self):return self.read('Object.fromEntries(Object.keys(localStorage).filter(k=>/^daoan\\.jianwang\\./.test(k)&&!/^daoan\\.jianwang\\.(platform\\.v5|teacher-demo\\.v3):/.test(k)).map(k=>[k,localStorage.getItem(k)]))')
 def geometry(self):return self.dom("""(()=>{const w=d.defaultView,r=n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}},trigger=d.querySelector('.counting-trigger'),tr=trigger&&r(trigger),overlap=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;return {width:w.innerWidth,overflow:d.documentElement.scrollWidth>w.innerWidth+1,trigger:tr,overlaps:tr?[...d.querySelectorAll('button,.case-guide,.canvas-empty,#lineStatus')].filter(n=>n!==trigger&&!n.closest('.atlas-progress')&&!n.closest('#countingPanel')).map(n=>({text:n.innerText,r:r(n)})).filter(n=>n.r.height&&n.r.bottom>d.querySelector('main').getBoundingClientRect().top&&n.r.y<d.querySelector('main').getBoundingClientRect().bottom).map(n=>({...n,r:{...n.r,y:Math.max(n.r.y,d.querySelector('main').getBoundingClientRect().top)}})).filter(n=>overlap(tr,n.r)):[],cards:[...d.querySelectorAll('.canvas-card')].map(n=>({key:n.dataset.card,card:r(n),body:r(n.querySelector('.card-data')),footer:r(n.querySelector('footer'))}))}})()""")
 def verify(self,metric):
  labels={'accidents':'事故次数','deaths':'死亡人数','injuries':'受伤人数','loss':'直接财产损失'}
  self.call('focus','--element',self.ref('2024'+labels[metric],'textbox'));self.call('keypress','--key','Tab');self.call('keypress','--key','Enter');time.sleep(.65);self.snap()
 def stamp(self,t,doubt=False):
  self.key(t['coverage']);self.key(t['scope']);self.key('玄墨 · 存疑' if doubt else ('朱砂 · 复核入链' if t['id'] in self.state()['audits'] else '朱砂 · 入链'))
  time.sleep(.7);self.snap()
 def close(self):self.key('合卷 · 返回原处' if any('合卷 · 返回原处' in x for x in self.lines) else '合卷 · 图鉴');self.snap()
 def open(self,id):self.key(id+' ',True);self.snap()
 def capture_geometry(self,name):
  g=self.geometry();assert not g['overflow'],g;assert not g['overlaps'],g
  for c in g['cards']:assert c['body']['bottom']<=c['footer']['y']+1,c
  self.shot(name);return g
def originals():
 manifest=json.loads((ROOT/'platform-v2/ch5-jianwang/assets/xls/manifest.json').read_text());results=[]
 for t in manifest:
  url='http://127.0.0.1:8905/platform-v2/ch5-jianwang/assets/xls/'+urllib.parse.quote(t['filename'])
  with urllib.request.urlopen(url) as r:content=r.read();assert r.status==200;assert hashlib.sha256(content).hexdigest()==t['sha256']
  results.append({'id':t['id'],'status':200,'bytes':len(content),'sha256':t['sha256']})
 (OUT/'asset-http.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));return manifest
if __name__=='__main__':
 b=Browser(sys.argv[1],'ordinary');old=b.old_storage();(OUT/'old-storage-before.json').write_text(json.dumps(old,ensure_ascii=False))
 originals();b.viewport()
 if b.state()['step']==1:
  b.call('check','--element',b.ref('汽车事故最多','checkbox'));b.fill('简述判断依据','先凭直觉预测车型与后果，再查真实口径和单位。');b.key('朱砂封存 · 开卷验图 →');b.wait_step(2)
 b.capture_geometry('01-gallery-1305');tables=b.read('document.querySelector("#jianwangStage").contentWindow.JW5Data.tables.map(t=>({id:t.id,coverage:t.coverage,scope:t.scope}))')
 b.open('01')
 for t in tables:
  assert b.dom('d.querySelector(".data-scroll").dataset.id')==t['id']
  if t['id']=='13':
   sealed=b.dom('({text:d.querySelector(".data-scroll").innerText,downloads:d.querySelectorAll(".data-scroll a[download]").length,full:!!d.defaultView.JW5Full13})')
   assert sealed['downloads']==0 and not sealed['full'] and '-313433' not in sealed['text'] and '854,523' not in sealed['text'];b.shot('02-table13-sealed')
  if t['id'] in ['14','15']:
   rows=b.dom('({visible:d.querySelectorAll(".real-table tbody tr").length,checked:d.querySelector("[data-zero]").checked})');assert rows['checked'] and rows['visible']<72
   b.shot('03-table'+t['id']+'-nonzero')
  b.stamp(t)
 b.close();assert len(b.state()['audits'])==21
 b.key('携证据 · 前往线索白板 →');assert b.state()['step']==2
 b.open('12');b.snap();b.save_result({'stage':'audited','oldKeyCount':len(old),'geometry':b.geometry()})
 print('AUDITED',len(old),flush=True)
