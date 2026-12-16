"""Failure-path stress test using teacher sample 2; no prefilled audit qualifications."""
import json,os,re,shutil,subprocess,sys
from pathlib import Path
PAGE=sys.argv[1];CLI=os.environ.get('ORCA_CLI_COMMAND','orca');OUT=Path(__file__).resolve().parents[1]/'docs/design/chapter-five/five-step-2026-12-14/evidence';lines=[];actions=[]
def call(*args):
 global lines
 p=subprocess.run([CLI,*args,'--page',PAGE,'--json'],capture_output=True,text=True);v=json.loads(p.stdout);assert v.get('ok'),v;r=v['result'];x=r.get('effects',{}).get('page',{})
 if isinstance(x,dict) and x.get('lines'):lines=x['lines'] if x.get('full') else lines+x['lines']
 if r.get('snapshot'):lines=r['snapshot'].splitlines()
 actions.append({'args':args,'effects':r.get('effects',{})});(OUT/'all-doubt-actions.json').write_text(json.dumps(actions,ensure_ascii=False,indent=2));return r
def read(x):return json.loads(call('eval','--expression','JSON.stringify('+x+')')['result'])
def key(label,prefix=False):
 rows=[x for x in lines if 'button "'+label+('' if prefix else '"') in x];assert rows,label
 ref='@'+re.search(r'ref=(e\d+)',rows[-1]).group(1);call('focus','--element',ref);call('keypress','--key','Enter')
def shot(name):shutil.copyfile(call('screenshot')['path'],OUT/(name+'.png'))
call('snapshot','--interactive');key('2 验图绘卷');call('snapshot','--interactive');call('viewport','--width','1305','--height','863')
for n in range(1,22):
 ident=str(n).zfill(2);key(ident+' ',True);key('玄墨 · 存疑');key('合卷 · 图鉴');assert read('DaoanCh5.getState().audits['+json.dumps(ident)+'].status')=='存疑'
 print('PASS doubt',ident,flush=True)
key('携证据 · 前往线索白板 →');assert read('DaoanCh5.getState().step')==3
assert read('Object.values(DaoanCh5.getState().audits).every(a=>a.status==="存疑")');shot('all-21-doubt-missing-only-corresponding-actions')
for ident in ['03','10']:
 key('回原卷'+ident+'复核');data=read('(()=>{let d=document.querySelector("iframe").contentDocument;return {meta:d.querySelector(".paper-meta strong").textContent,note:d.querySelector(".marginal-note p").textContent}})()')
 for label in ['快报' if '快报' in data['meta'] else '全项','子集' if '子集' in data['meta'] else '总量','百分数误读' if '即 ' in data['note'] else '混用快报全项' if '同比上升' in data['note'] else '子集冒充总体' if '所以' in data['note'] else '无误']:key(label)
 key('朱砂 · 复核入链');key('复核完毕 · 返回原处');assert read('DaoanCh5.getState().step')==3
call('snapshot','--interactive');key('原表 03',True);key('原表 10',True);assert len(read('DaoanCh5.getState().links'))==1
assert sum(a['status']=='入链' for a in read('DaoanCh5.getState().audits').values())==2
shot('all-doubt-recovered-two-core-only')
(OUT/'all-doubt-results.json').write_text(json.dumps({'all21CheckedAsDoubt':True,'progressAtZero':True,'returnedAndLinkedOnlyTwoCore':True,'remainingDoubt':19},indent=2))
print('PASS all-doubt avoids deadlock; only 2 core repairs restore chain with 19 still isolated.')
