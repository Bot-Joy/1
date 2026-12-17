"""An ordinary fresh trial: inputs only, no teacher sample or storage progress injection."""
import runpy,sys,time,json,hashlib
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name('ch5-repair-browser.py')));B=M['Browser'](sys.argv[1],'ordinary');OUT=M['OUT']
B.viewport();before=B.old_storage();assert B.state()['schemaVersion']==4 and not B.state().get('initialSeal');assert not B.read('DaoanCh5.isDemo()')
assert not B.dom('!!d.defaultView.JW5Data')
B.call('check','--element',B.ref('疲劳驾驶','checkbox'));B.call('click','--element',B.ref('单起死亡人数（人/起）','radio'));B.fill('简述判断依据','我猜疲劳驾驶可能使单起事故后果较重，先按单起死亡人数判断；之后需要对应表内材料核对。')
prediction=B.state()['prediction'];B.shot('01-new-paper-card');B.call('reload');B.snap();B.viewport();assert B.state()['prediction']==prediction
B.key('朱砂封存 · 开卷验图 →');B.shot('02-attaching-seal');time.sleep(1.45);B.wait_step(2)
serial=B.dom('d.querySelector(".atlas-progress").innerText');assert '0/21' in serial
B.key('01 ',prefix=True);assert '原卷口径' not in B.dom('d.querySelector(".data-scroll").innerText');B.key('朱砂 · 入链');assert not B.state()['audits']
assert '统计口径' in B.dom('d.querySelector("#stampFeedback").innerText');assert not any(w in B.dom('d.querySelector("#stampFeedback").innerText') for w in ['正确','错误'])
B.shot('03-missing-picks-no-answer');B.key('玄墨 · 存疑');assert B.state()['audits']['01']['status']=='待核验' and not B.state()['audits']['01']['checked'];B.shot('04-blank-doubt-pending')
B.key('下一原卷 →');B.key('合卷 · 图鉴');B.key('找到下一幅待核验');assert '事故主要原因' in B.dom('d.querySelector(".data-scroll h2").innerText')
records=[]
for n in range(1,22):
 ident=str(n).zfill(2)
 if n>1:B.key(ident+' ',prefix=True)
 records.append({'id':ident,'visibleJudgment':B.judge()})
 if ident in ['02','03','13']:B.key('玄墨 · 存疑')
 else:B.key('朱砂 · '+('复核入链' if B.state()['audits'].get(ident,{}).get('checked') else '入链'))
 a=B.state()['audits'][ident];assert a['checked'] and a['status']==('存疑' if ident in ['02','03','13'] else '入链')
 if ident=='01':
  B.shot('05-local-audit-and-ink-impression');assert '入链' in B.dom('d.querySelector(".ink-impression").innerText')
  B.call('select','--element',B.ref('绘图指标','combobox'),'--value','deaths');B.key('发光符印 · 一键绘卷');assert B.state()['charts']['01']['metric']=='deaths';B.shot('06-in-scroll-drawing')
 if ident=='13':
  assert not any(x in B.dom('d.querySelector(".marginal-note p").innerText') for x in ['900','1000','2024']);B.shot('07-independent-table13-annotation')
 B.key('合卷 · 图鉴');print('PASS actual judged scroll',ident,flush=True)
assert len(B.state()['audits'])==21
B.key('携证据 · 前往线索白板 →');B.wait_step(3)
assert '正面相撞200起致22死' in B.dom('d.querySelector(".case-numbers").innerText')
assert not any(x in B.dom('d.querySelector("main").innerText') for x in ['主因 ↔','事故形态 ↔','可查事故形态与道路类型'])
B.shot('08-case-first-no-pair-hint');B.key('同为货车，是同一群人吗？');B.select_evidence('21');B.key('查原卷21');B.shot('09-quick-original-from-board');B.key('复核完毕 · 返回原处')
B.drag('[data-node="17"]','[data-node="21"]','10-unbroken-live-wire')
assert len(B.state()['links'])==1 and B.state()['audits']['03']['status']=='存疑'
assert '36人' in B.dom('d.querySelector(".board-result").innerText') and '25人' in B.dom('d.querySelector(".board-result").innerText')
assert B.dom('d.querySelector(".board-result").getBoundingClientRect().bottom<=d.defaultView.innerHeight+1')
B.shot('11-immediate-comparison-other-case');B.fill('我的独立推理','不同主体的边际统计不能当作同一群人的配对记录。数字可比较，但应先问分母和登记主体，还要个案记录支持推断。')
B.key('频数与后果，是否同向？');old_links=B.state()['links'];B.key('复核原卷03');B.judge();B.key('朱砂 · 复核入链');B.key('复核完毕 · 返回原处');assert B.state()['links']==old_links
B.select_evidence('01');B.key('原卷 03',prefix=True);B.key('原卷 01',prefix=True);assert len(B.state()['links'])==2
B.key('留存推理 · 前往残卷拨雾 →');B.wait_step(4);assert B.dom('[...d.querySelectorAll("[data-yoy]")].every(e=>e.disabled)');B.shot('12-table13-only-action-locked')
preserved={'links':B.state()['links'],'charts':B.state()['charts'],'reasoning':B.state()['reasoning']}
B.key('复核原卷13');B.judge();B.key('朱砂 · 复核入链');B.key('复核完毕 · 返回原处')
assert {k:B.state()[k] for k in preserved}==preserved
B.fill('2024直接财产损失','1');B.verify('loss');assert B.state()['mistakes']['loss']==1 and '基期＝' not in B.dom('d.querySelector("main").innerText');B.shot('13-first-error')
B.verify('loss');assert B.state()['mistakes']['loss']==2 and '基期＝' in B.dom('d.querySelector("main").innerText');B.shot('14-second-error-formula')
for metric,label,value in [('accidents','事故起数','100'),('deaths','死亡人数','20'),('injuries','受伤人数','100'),('loss','直接财产损失','100')]:
 B.fill('2024'+label,value);B.verify(metric);assert B.state()['yoy'][metric]['ok']
assert B.dom('!!d.querySelector(".x-chart")');assert B.dom('d.querySelector(".x-chart svg").getBoundingClientRect().top>=48&&d.querySelector(".x-chart svg").getBoundingClientRect().bottom<=d.defaultView.innerHeight')
assert not B.dom('/\\d+\\.\\d{6}/.test(d.querySelector(".trend-original").innerText)')
boxes=B.dom('[...d.querySelectorAll(".x-chart svg text")].filter(e=>/事故起数|死亡人数|受伤人数|直接财产损失/.test(e.textContent)).map(e=>({y:e.getBBox().y,h:e.getBBox().height}))')
assert all(a['y']+a['h']<b['y'] for a,b in zip(boxes,boxes[1:])),boxes
B.shot('15-x-trend-actually-visible');B.fill('我对背离趋势与机理的解读','财损与死伤的同比方向背离；需要更多关于事故严重度、车流暴露量及财产价格的资料，不能仅凭两个年度推断机理。')
B.key('携残卷 · 前往定案复盘 →');B.wait_step(5);B.shot('16-same-folded-card-and-cross-seal')
assert B.dom('d.defaultView.getComputedStyle(d.querySelector(".original-writing")).visibility')=='hidden'
p=B.point('.tear-handle');q={'x':p['x']+92,'y':p['y']};B.mouse('down',p)
for t in [.3,.65,1]:B.mouse('move',{'x':p['x']+(q['x']-p['x'])*t,'y':p['y']})
dx=B.dom('d.querySelector("#sealCard").style.getPropertyValue("--tear-x")');assert float(dx.replace('px',''))>55,dx
B.shot('17-tear-follows-pointer');B.mouse('up',q);time.sleep(.65);assert B.state()['torn'];B.shot('18-halves-open-and-fatigue-gap')
text=B.dom('d.querySelector(".matched-evidence").innerText');assert '图01没有单列' in text and '图02尚未入链' in text and '不能' in text
assert prediction['text'] in B.dom('d.querySelector(".original-writing").innerText')
B.fill('我的规律与预判复盘','初判是疲劳驾驶的单起死亡人数可能更高，但全体主因表没有单列疲劳，机动车资料又尚未获得本卷资格，不能把“其他主因”当成疲劳。我应保留这一资料缺口，再查更细分类与交叉记录。')
B.fill('我的具体改善建议','在有证据确认的路段核查车速与路侧防护；同时补收疲劳驾驶的细分记录和同期车流，整改前后比较同口径事故与伤亡，再判断措施效果。')
B.key('定案封存 · 鉴往知来 →');assert B.state()['submission'] and B.state()['audits']['02']['status']=='存疑'
raw=B.read('localStorage.getItem(DaoanCh5.storageKey())');B.call('reload');B.snap();assert B.read('localStorage.getItem(DaoanCh5.storageKey())')==raw;assert B.dom('d.querySelectorAll("textarea,input,select").length')==0;B.shot('19-refreshed-readonly')
assert B.old_storage()==before
B.save_result({'completed':True,'key':B.read('DaoanCh5.storageKey()'),'judgedScrolls':records,'oldKeysUnchanged':{k:hashlib.sha256(v.encode()).hexdigest() for k,v in before.items()},'final':B.state(),'trendLabels':boxes,'tearDragPx':dx})
print('PASS ordinary fresh revised flow, local judgments, actual compact-board drag, explicit gap, tear and immutable submission.',flush=True)
