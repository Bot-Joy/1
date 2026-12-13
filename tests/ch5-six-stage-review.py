"""Read-only views at two real viewport widths; compare persisted state byte for byte."""
import sys,json,subprocess,shutil,hashlib,time,os
from pathlib import Path
PAGE=sys.argv[1];ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/design/evidence/ch5';CLI=os.environ.get('ORCA_CLI_COMMAND','orca')
def c(*a,raw=False):
 r=subprocess.run([CLI,*a,'--page',PAGE]+([]if raw else['--json']),capture_output=True,text=True)
 if r.returncode:raise RuntimeError(r.stdout+r.stderr)
 if raw:return r.stdout
 v=json.loads(r.stdout);assert v['ok'],v;return v['result']
def read(expr):return json.loads(c('eval','--expression','JSON.stringify('+expr+')')['result'])
def button(label):
 t=c('snapshot','--interactive',raw=True)
 import re
 lines=[l for l in t.splitlines()if 'button "'+label+'"' in l]
 assert len(lines)==1,(label,lines)
 ref='@'+re.search(r'ref=(e\d+)',lines[0]).group(1)
 c('focus','--element',ref);c('keypress','--key','Enter')
def snap(name,width):
 c('viewport','--width',str(width),'--height','863')
 audit=read('(()=>{const f=document.querySelector("#jianwangStage"),d=f.contentDocument,w=f.contentWindow;return {width:innerWidth,height:innerHeight,frameWidth:w.innerWidth,stage:d.body.dataset.step,hostOverflow:document.documentElement.scrollWidth>innerWidth+1,stageOverflow:d.documentElement.scrollWidth>w.innerWidth+1,broken:[...d.images].filter(i=>i.getClientRects().length&&(!i.complete||!i.naturalWidth)).map(i=>i.src),editable:[...d.querySelectorAll("input:not([type=file]),textarea")].filter(i=>!i.disabled&&!i.readOnly).map(i=>i.getAttribute("aria-label")),ai:DaoanCh5.ai.getState().unlocked,referenceVisible:d.querySelector("main").innerText.includes("相对误差＝")}})()')
 p=c('screenshot')['path'];shutil.copyfile(p,OUT/(name+'-'+str(width)+'.png'))
 assert not audit['hostOverflow'] and not audit['stageOverflow'] and not audit['broken'],audit
 return audit
c('reload');time.sleep(.4)
before=read('JSON.stringify(DaoanCh5.getState())')
result={}
for label,name in [('验明身份','identity'),('四项辨读与Excel','charts'),('跨表串联与表13','chain'),('学生定案建议','decision'),('初判对照与呈卷','reflection'),('只读回顾','review')]:
 button(label)
 for width in [1500,1305]:result[name+'-'+str(width)]=snap('six-final-'+name,width)
 if label=='四项辨读与Excel':
  button('独立辨数');result['readonly-raw']=snap('six-final-readonly-raw',1305)
  button('比例与分母');result['readonly-derived']=snap('six-final-readonly-derived',1305)
  button('Excel双图与人工核对');button('作品2 · 合格')
 if label=='跨表串联与表13':
  button('表13 · 独立小样本');result['readonly-yoy']=snap('six-final-yoy',1305)
after=read('JSON.stringify(DaoanCh5.getState())');assert before==after
result['persistedStateUnchanged']=True
result['stateSha256']=hashlib.sha256(before.encode()).hexdigest()
result['oldV1']=read('(()=>{const x=JSON.parse(localStorage.getItem("daoan.jianwang.platform.v1:preview%3AT202601"));return{revision:x.revision,initialSealAt:x.initialSeal.at,submissionAt:x.submission.at}})()')
(ROOT/'docs/design/chapter-five/six-stage-viewport-audits.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print('PASS: 1500/1305, read-only sub-tabs, no overflow/broken images, persisted state unchanged')
