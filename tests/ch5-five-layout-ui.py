"""Read-only original scroll photographs and geometry audit in the actual completed trial."""
import json,os,re,shutil,subprocess,sys,time
from pathlib import Path
PAGE=sys.argv[1];OUT=Path(__file__).resolve().parents[1]/'docs/design/chapter-five/five-step-2026-12-14/evidence';CLI=os.environ.get('ORCA_CLI_COMMAND','orca');lines=[];results=[]
def call(*args):
 global lines
 p=subprocess.run([CLI,*args,'--page',PAGE,'--json'],capture_output=True,text=True);v=json.loads(p.stdout);assert v.get('ok'),v;r=v['result'];x=r.get('effects',{}).get('page',{})
 if isinstance(x,dict) and x.get('lines'):lines=x['lines'] if x.get('full') else lines+x['lines']
 if r.get('snapshot'):lines=r['snapshot'].splitlines()
 return r
def read(x):return json.loads(call('eval','--expression','JSON.stringify('+x+')')['result'])
def key(label,prefix=False):
 rows=[x for x in lines if 'button "'+label+('' if prefix else '"') in x]
 if not rows:call('snapshot','--interactive');rows=[x for x in lines if 'button "'+label+('' if prefix else '"') in x]
 ref='@'+re.search(r'ref=(e\d+)',rows[-1]).group(1);call('focus','--element',ref);call('keypress','--key','Enter')
def shot(name):shutil.copyfile(call('screenshot')['path'],OUT/(name+'.png'))
call('snapshot','--interactive');raw=read('localStorage.getItem(DaoanCh5.storageKey())');assert read('!!DaoanCh5.getState().submission')
for width,height in [(1305,863),(897,771)]:
 call('viewport','--width',str(width),'--height',str(height))
 for n in range(1,22):
  ident=str(n).zfill(2);key(ident+' ',True)
  a=read('(()=>{let d=document.querySelector("iframe").contentDocument,w=d.defaultView,r=d.querySelector("dialog").getBoundingClientRect(),t=d.querySelector("table").getBoundingClientRect();return {dialog:{x:r.x,y:r.y,w:r.width,h:r.height},viewport:{w:w.innerWidth,h:w.innerHeight},tableWidth:t.width,overflow:d.documentElement.scrollWidth>w.innerWidth,headers:[...d.querySelectorAll("thead th")].map(e=>e.innerText),font:getComputedStyle(d.querySelector("td")).fontSize,top:d.querySelector("dialog").scrollTop,readonly:[...d.querySelectorAll("dialog input,dialog select,dialog textarea")].filter(e=>!e.disabled&&!e.readOnly).length}})()')
  assert not a['overflow'] and a['dialog']['x']>=0 and a['dialog']['y']>=0 and a['readonly']==0,a
  assert a['tableWidth']<=a['dialog']['w'] and a['top']==0,a
  shot(f'original-{ident}-{width}');results.append({'table':ident,'width':width,**a});key('合卷 · 图鉴')
  print('PASS original layout',ident,width,flush=True)
call('viewport','--width','390','--height','844','--mobile')
for ident in ['03','07','13']:
 key(ident+' ',True);shot('original-'+ident+'-390');assert not read('(()=>{let d=document.querySelector("iframe").contentDocument;return d.documentElement.scrollWidth>d.defaultView.innerWidth})()');key('合卷 · 图鉴')
assert read('localStorage.getItem(DaoanCh5.storageKey())')==raw
(OUT/'original-layout-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print('PASS all 21 originals at both widths, narrow 03/07/13, completed record unchanged.',flush=True)
