"""Targeted chart-layout browser check; no gameplay or saved-answer mutation."""
import os,sys,subprocess,json,re,shutil,hashlib
from pathlib import Path
CLI=os.environ.get('ORCA_CLI_COMMAND','orca');PAGE=sys.argv[1];ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/design/evidence/ch5'
def call(page,*args,raw=False):
 p=subprocess.run([CLI,*args,'--page',page]+([]if raw else['--json']),capture_output=True,text=True)
 if p.returncode:raise RuntimeError(p.stdout+p.stderr)
 if raw:return p.stdout
 r=json.loads(p.stdout);assert r['ok'],r;return r['result']
def read(page,expr):return json.loads(call(page,'eval','--expression','JSON.stringify('+expr+')')['result'])
def ref(label,kind):
 lines=[x for x in call(PAGE,'snapshot','--interactive',raw=True).splitlines()if kind+' "'+label+'"' in x]
 assert len(lines)==1,(label,lines)
 return '@'+re.search(r'ref=(e\d+)',lines[0]).group(1)
def button(label):call(PAGE,'focus','--element',ref(label,'button'));call(PAGE,'keypress','--key','Enter')
def viewport(page,width):call(page,'viewport','--width',str(width),'--height','863')
def shot(name,width):
 viewport(PAGE,width);call(PAGE,'mouse','move','--x','20','--y','180');shutil.copyfile(call(PAGE,'screenshot')['path'],OUT/(name+'-'+str(width)+'.png'))
# Existing sealed browser-local inquiry only. Compare the persisted bytes throughout.
before=read(PAGE,'JSON.stringify(DaoanCh5.getState())')
call(PAGE,'reload')
audit={}
for table,page in [('03',sys.argv[2]),('01',sys.argv[3])]:
 for width in [1500,1305]:
  viewport(page,width)
  data=read(page,'(()=>{const root=document.documentElement,v=root.viewBox.baseVal;const box=e=>{const b=e.getBBox();return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.x+b.width,bottom:b.y+b.height}};return{width:innerWidth,viewBox:{width:v.width,height:v.height},panels:[...document.querySelectorAll("[data-jianwang-panel]")].map(p=>({metric:p.dataset.jianwangPanel,title:box(p.querySelector("[data-role=panel-title]")),values:[...p.querySelectorAll("[data-role=value]")].map(box),bars:[...p.querySelectorAll("[data-role=bar]")].map(box)})),texts:[...document.querySelectorAll("text")].map(box)}})()')
  assert len(data['panels'])==4
  for p in data['panels']:
   for value,bar in zip(p['values'],p['bars']):
    assert value['y']-p['title']['bottom']>=12,(table,width,p)
    assert bar['y']-value['bottom']>=6,(table,width,p)
  assert all(t['x']>=0 and t['y']>=0 and t['right']<=data['viewBox']['width'] and t['bottom']<=data['viewBox']['height'] for t in data['texts'])
  audit['geometry-'+table+'-'+str(width)]=data
 for width in [1500,1305]:
  call(PAGE,'select','--element',ref('只读切换已有图表','combobox'),'--value','0'if table=='03'else'1')
  button('只读回顾');shot('layout-fix-review-'+table,width)
  button('放大封存作品');shot('layout-fix-zoom-top-'+table,width)
  call(PAGE,'keypress','--key','PageDown');shot('layout-fix-zoom-bottom-'+table,width)
  button('合卷')
after=read(PAGE,'JSON.stringify(DaoanCh5.getState())');assert before==after
audit['persistedStateUnchanged']=True;audit['sha256']=hashlib.sha256(after.encode()).hexdigest()
(ROOT/'docs/design/chapter-five/chart-layout-fix-audits.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2))
button('导出个人调查卷 HTML')
print('PASS: both sources, four panels, 1500/1305, actual SVG text bounds clear of titles/bars/boundaries, review/zoom, unchanged sealed state.')
