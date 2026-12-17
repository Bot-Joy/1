"""Additional real-browser checks against an existing sealed teacher trial and two demos."""
import sys,json,subprocess,re,hashlib,shutil,os
from pathlib import Path
P1,P2,OLD=sys.argv[1:4];ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'docs/design/chapter-five/demo-no-points-2026-12-14/evidence';CLI=os.environ.get('ORCA_CLI_COMMAND','orca');log=[]
def call(page,*args,raw=False):
 r=subprocess.run([CLI,*args,'--page',page]+([]if raw else['--json']),capture_output=True,text=True)
 assert r.returncode==0,r.stdout+r.stderr
 if raw:return r.stdout
 d=json.loads(r.stdout);assert d['ok'],d;log.append({'page':page,'command':args,'effects':d['result'].get('effects',{})});return d['result']
def read(page,expr):return json.loads(call(page,'eval','--expression','JSON.stringify('+expr+')')['result'])
def button(page,label):
 rows=[r for r in call(page,'snapshot','--interactive',raw=True).splitlines()if 'button "'+label+'"' in r];assert rows,label
 ref='@'+re.search(r'ref=(e\d+)',rows[0]).group(1);call(page,'focus','--element',ref);return call(page,'keypress','--key','Enter')
def shot(page,name):shutil.copyfile(call(page,'screenshot')['path'],OUT/(name+'.png'))
key1=read(P1,'DaoanCh5.storageKey()');key2=read(P2,'DaoanCh5.storageKey()');assert key1!=key2
first=read(P1,'localStorage.getItem(DaoanCh5.storageKey())');button(P2,'重置演示');assert read(P1,'localStorage.getItem(DaoanCh5.storageKey())')==first
oldKey=read(OLD,'DaoanCh5.storageKey()');old=read(OLD,'localStorage.getItem(DaoanCh5.storageKey())');assert json.loads(old)['submission']['score']==100
button(OLD,'首次／最终作答');assert not read(OLD,'/过程积分|部分得分|最高.{0,12}分|计分|"score"|"highest"/.test(document.querySelector("iframe").contentDocument.querySelector("main").innerText)')
export=button(OLD,'导出个人调查卷 HTML');assert export['effects']['downloads'];shot(OLD,'legacy-review-without-points')
button(OLD,'教师演示');assert read(OLD,'DaoanCh5.isDemo()');button(OLD,'重置演示');button(OLD,'退出演示');assert read(OLD,'DaoanCh5.storageKey()')==oldKey;assert read(OLD,'localStorage.getItem(DaoanCh5.storageKey())')==old
shot(OLD,'legacy-returned-unchanged')
baseline=json.loads(json.loads(Path('/tmp/ch5-demo-before.json').read_text())['result']['result'])
now=read(P1,'Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("daoan.jianwang.platform.")).map(k=>[k,localStorage.getItem(k)]))')
for k,v in baseline.items():assert now[k]==v,k
summary={'twoDemoKeysDifferent':[key1,key2],'resetOtherTabPreserved':True,'legacyKey':oldKey,'legacyScoreStillArchived':100,'legacyByteHashBeforeAndAfter':hashlib.sha256(old.encode()).hexdigest(),'allOriginalKeysPreserved':{k:hashlib.sha256(v.encode()).hexdigest()for k,v in baseline.items()},'legacyHtmlDownload':export['effects']['downloads']}
(OUT/'compatibility-results.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));(OUT/'compatibility-actions.json').write_text(json.dumps(log,ensure_ascii=False,indent=2))
print('PASS: two simultaneous demos isolated, cross-tab reset safe, legacy score archived but hidden, existing sealed entry/exit byte-identical, all initial archives unchanged.')
