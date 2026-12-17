"""V9 trusted native browser input. Eval reads only DOM/state/geometry."""
import runpy,sys,time,json,hashlib
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name('ch5-canvas-browser.py')));B=M['Browser'](sys.argv[1],sys.argv[2] if len(sys.argv)>2 else 'canvas-teacher');old=B.old_storage();results={}
def key(x):B.key(x,prefix=True)
def add(k):key('朱砂 '+('绘卷' if k.startswith('chart:') else '原卷')+' '+k.replace('chart:','')+' ·')
def case(x):key(x)
def select(k):key('选中'+('绘卷' if k.startswith('chart:') else '原卷')+' '+k.replace('chart:','')+' ·')
def anchor(k):return B.ref('从'+('绘卷' if k.startswith('chart:') else '原卷')+' '+k.replace('chart:','')+' ·',prefix=True)
def link(a,b,drag=False):
 if not drag:select(a);select(b);return
 B.call('focus','--element',anchor(a));p=B.point('[data-anchor="'+a+'"]');q=B.point('[data-card="'+b+'"] .card-select');before=len(B.state()['links']);B.mouse('move',p);B.mouse('down',p)
 for t in [.25,.5,.75,1]:B.mouse('move',{'x':p['x']+(q['x']-p['x'])*t,'y':p['y']+(q['y']-p['y'])*t})
 B.mouse('up',q);assert len(B.state()['links'])==before+1

def move(selector,dx,dy):
 p=B.point(selector);q={'x':p['x']+dx,'y':p['y']+dy};B.mouse('move',p);B.mouse('down',p)
 for t in [.25,.5,.75,1]:B.mouse('move',{'x':p['x']+dx*t,'y':p['y']+dy*t})
 B.mouse('up',q)
B.viewport();key('3 线索串联');B.wait_step(3);assert B.dom('!!d.querySelector(".free-canvas")');assert not B.dom('!!d.querySelector(".case-file")')
case('频数与后果，是否同向？');add('01');add('03');add('10');add('14');key('一键整理');assert len(B.state()['caseBoards']['collision']['cards'])==4
B.call('focus','--element',anchor('01'));before=B.state()['caseBoards']['collision']['cards'][0].copy();move('[data-card="01"] .card-handle',85,35);after=B.state()['caseBoards']['collision']['cards'][0];assert before['x']!=after['x'] and before['y']!=after['y'];results['dragCoordinate']={'before':before,'after':after}
link('01','03',True);link('03','10');link('03','14');assert len([l for l in B.state()['links'] if l['clue']=='collision'])==3
B.shot('01-four-card-branch-1305');key('对勘原卷 01 ·');assert '分母' in B.dom('d.querySelector(".cross-compare").innerText');assert '答对' not in B.dom('d.querySelector("main").innerText');B.shot('02-comparison-data-only');key('收起')
B.fill('本案独立推论','这是本人第一案推论：应分别比较构成与每起后果，边际统计不能直接配对。');before=B.state()['caseBoards']['collision'];case('死亡构成，从道路再看一层');assert len(B.state()['caseBoards']['road']['cards'])==0;case('频数与后果，是否同向？');assert B.state()['caseBoards']['collision']==before
# Revoke an on-board source using its original, without deleting raw coordinates/links.
key('查案情原卷');key('玄墨 · 存疑');key('复核完毕 · 返回原处');time.sleep(.2);assert B.dom('d.querySelectorAll(".isolated-card").length')==1;assert B.dom('d.querySelectorAll(".isolated-wire").length')==3;B.shot('03-doubt-isolates-card-and-three-wires')
key('查案情原卷');B.judge();key('朱砂 · 复核入链');key('复核完毕 · 返回原处');time.sleep(.2);assert B.dom('d.querySelectorAll(".isolated-wire").length')==0
# Undo, individual line removal, card corner withdrawal, chest drag and redraw.
key('撤销最后一条线');assert len(B.state()['links'])==2
key('对勘原卷 01 ·');key('拆除此线');assert len(B.state()['links'])==1
key('撤回原卷 14 ·');assert len(B.state()['caseBoards']['collision']['cards'])==3
B.call('focus','--element',B.ref('朱砂 原卷 14 ·',prefix=True));p=B.point('[data-chest="14"]');q=B.point('#board');B.mouse('move',p);B.mouse('down',p)
for t in [.25,.5,.75,1]:B.mouse('move',{'x':p['x']+(q['x']-p['x'])*t,'y':p['y']+(q['y']-p['y'])*t})
B.mouse('up',q);assert len(B.state()['caseBoards']['collision']['cards'])==4
# Drag out returns a card to its chest.
B.call('focus','--element',anchor('14'));p=B.point('[data-card="14"] .card-handle');r=B.dom('(()=>{let r=d.querySelector("#board").getBoundingClientRect(),p=parent.document.querySelector("#jianwangStage").getBoundingClientRect();return {x:r.left+p.x-10,y:r.top+p.y+30}})()');B.mouse('down',p);B.mouse('move',r);B.mouse('up',r);assert len(B.state()['caseBoards']['collision']['cards'])==3
B.fill('本案独立推论','第一案独立推论保留，先核对年份与分母再比较。');key('留存并下一案');assert B.state()['clue']=='fall';B.shot('04-next-case-preserved')
key('勘数算盘');assert B.dom('d.querySelector("#countingPanel").classList.contains("floating")');move('.counting-handle strong',-220,95);r=B.dom('(()=>{let r=d.querySelector("#countingPanel").getBoundingClientRect();return {x:r.x,y:r.y}})()');assert r['x']>0 and r['y']>100;B.fill('计算器算式','14÷10');B.call('keypress','--key','Enter');assert B.dom('d.querySelector("#calculatorResult").textContent')=='1.4';B.shot('05-floating-calculator-moved');B.call('keypress','--key','Escape');assert not B.dom('!!d.querySelector("#countingPanel")');key('勘数算盘');assert B.dom('d.querySelector(".calculation-history").innerText').find('14÷10')>=0;key('勘数算盘');assert not B.dom('!!d.querySelector("#countingPanel")')
# Step 4 keeps the same calculator history, references only raw numbers.
key('4 残卷拨雾');B.wait_step(4);assert not B.dom('!!d.querySelector("details.calculator")');key('勘数算盘');key('切换右侧抽屉');assert B.dom('d.body.classList.contains("counting-drawer")');B.viewport(1500,863);B.shot('06-table13-side-drawer-1500');key('清空');key('带入105到算盘');assert B.dom('d.querySelector("#calculatorInput").value')=='105';key('÷');key('(');key('1');key('＋');key('带入同比5到算盘');key('÷');key('1');key('0');key('0');key(')');key('＝');assert B.dom('d.querySelector("#calculatorResult").textContent')=='100';key('填入当前选中格');assert B.state()['yoy']['accidents']['value']=='100';B.verify('accidents');assert B.state()['yoy']['accidents']['ok'];B.shot('07-reference-own-formula-and-fill')
B.fill('2024直接财产损失','1');B.verify('loss');assert B.state()['mistakes']['loss']==1 and '基期＝' not in B.dom('d.querySelector("main").innerText');B.verify('loss');assert B.state()['mistakes']['loss']==2 and '基期＝' in B.dom('d.querySelector("main").innerText')
for metric,label,value in [('deaths','死亡人数','20'),('injuries','受伤人数','100'),('loss','直接财产损失','100')]:B.fill('2024'+label,value);B.verify(metric)
assert B.dom('d.querySelectorAll(".trend-line").length')==4;key('收起勘数算盘');time.sleep(1.6);B.shot('08-mist-cleared-visible-trend-1500')
# Keyboard operation and all five teacher samples across requested viewports.
for w,h in [(1305,863),(1500,863),(390,844)]:
 B.viewport(w,h);key('3 线索串联');B.wait_step(3);key('频数与后果，是否同向？');add('01');add('03');link('01','03');key('一键整理');key('勘数算盘');assert B.dom('d.querySelector("#countingPanel").getBoundingClientRect().right<=d.defaultView.innerWidth+1');B.shot('09-canvas-calculator-'+str(w));key('收起勘数算盘');results[str(w)+'-canvas']=B.audit();assert not B.audit()['stageOverflow'] and not B.audit()['hostOverflow']
 key('4 残卷拨雾');B.wait_step(4);key('带入105到算盘');B.shot('10-table-calculator-'+str(w));assert B.dom('d.querySelector("#countingPanel").getBoundingClientRect().right<=d.defaultView.innerWidth+1');key('收起勘数算盘');results[str(w)+'-mist']=B.audit();assert not B.audit()['stageOverflow']
 for n in [1,2,5]:
  key(str(n)+' ');B.wait_step(n);assert not B.dom('!!d.querySelector(".counting-trigger")');results[str(w)+'-step'+str(n)]=B.audit();assert not B.audit()['stageOverflow']
 key('结局预览');B.wait_step(5);assert B.state().get('submission');assert B.dom('d.querySelectorAll("input,textarea,select").length')==0
assert old==B.old_storage();results['oldKeysCount']=len(old);results['oldKeysUnchanged']={k:hashlib.sha256(v.encode()).hexdigest() for k,v in old.items()};results['console']=B.call('console');B.save_result(results)
print('PASS v9 canvas/calculator teacher browser route and responsive coverage.',flush=True)
