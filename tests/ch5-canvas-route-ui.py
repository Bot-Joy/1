"""A fresh ordinary full route or all-21-doubt full recovery through native Orca input."""
import runpy,sys,time,json,hashlib
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name('ch5-canvas-browser.py')));mode=sys.argv[2];B=M['Browser'](sys.argv[1],mode);old=B.old_storage();records=[]
def key(x):B.key(x,prefix=True)
def add(n,locked=False):key(('▧ 灰锁' if locked else '朱砂')+' 原卷 '+n+' ·')
def connect(a,b):key('选中原卷 '+a+' ·');key('选中原卷 '+b+' ·')
B.viewport();assert not B.state().get('initialSeal');assert not B.read('DaoanCh5.isDemo()');assert not B.dom('!!d.defaultView.JW5Data');assert not B.dom('!!d.querySelector(".counting-trigger")')
B.call('check','--element',B.ref('疲劳驾驶','checkbox'));B.fill('简述判断依据','我猜疲劳驾驶可能使单起事故后果较重，需要查分母与事故分类。');prediction=B.state()['prediction'];key('朱砂封存 · 开卷验图 →');time.sleep(1.5);B.wait_step(2)
for n in range(1,22):
 ident=str(n).zfill(2);key(ident+' ');records.append({'id':ident,'judgment':B.judge()});key('玄墨 · 存疑' if mode=='all-doubt' or ident=='02' else '朱砂 · 入链')
 if mode!='all-doubt' and ident=='01':
  B.call('select','--element',B.ref('绘图指标','combobox'),'--value','deaths');key('发光符印 · 一键绘卷')
 key('合卷 · 图鉴');print('PASS',mode,'judged',ident,flush=True)
key('携证据 · 前往线索白板 →');B.wait_step(3)
if mode=='all-doubt':
 assert B.dom('d.querySelectorAll(".chest-card.locked").length')==21;B.shot('20-all-doubt-locked-chest');key('同为货车，是同一群人吗？')
 for ident in ['17','21']:
  add(ident,True);B.judge();key('朱砂 · 复核入链');key('复核完毕 · 返回原处');add(ident)
 connect('17','21');B.fill('本案独立推论','这两份材料来自不同登记主体，只能先比较边际分布，不能直接认定同一群人。');B.shot('21-two-source-recovery-19-doubt');key('前往残卷拨雾 →');B.wait_step(4);assert B.dom('[...d.querySelectorAll("[data-yoy]")].every(e=>e.disabled)');B.shot('22-table13-isolated-only');key('复核原卷13');B.judge();key('朱砂 · 复核入链');key('复核完毕 · 返回原处')
else:
 for title,a,b in [('频数与后果，是否同向？','01','03'),('少见的坠车，为何值得追查？','03','10'),('死亡构成，从道路再看一层','10','14'),('同为货车，是同一群人吗？','17','21')]:
  key(title);add(a);add(b);connect(a,b)
  if a=='01':
   key('朱砂 绘卷 01 ·');key('选中绘卷 01 ·');key('选中原卷 03 ·');key('勘数算盘');B.fill('计算器算式','30÷150');B.call('keypress','--key','Enter');key('收起勘数算盘')
  B.fill('本案独立推论',title+'：我把原始数字与口径并置核对；两张边际表不能证明同一事故中的关联。');key('留存并下一案')
 B.wait_step(4);assert B.state()['counting']['history'][0]['text']=='30÷150';assert len(B.state()['caseBoards'])==4;B.shot('23-ordinary-four-cases-completed')
for metric,label,value in [('accidents','事故起数','100'),('deaths','死亡人数','20'),('injuries','受伤人数','100'),('loss','直接财产损失','100')]:B.fill('2024'+label,value);B.verify(metric)
assert B.dom('d.querySelectorAll(".trend-line").length')==4;time.sleep(1.6);B.shot('24-'+mode+'-cleared-trend');B.fill('我对背离趋势与机理的解读','财损下降与死伤上升方向背离，需要事故严重度、价格口径和同期暴露量等补充资料。');key('携残卷 · 前往定案复盘 →');B.wait_step(5);key('撕开封条');time.sleep(.65);assert B.state()['torn'];assert prediction['text'] in B.dom('d.querySelector(".original-writing").innerText')
B.fill('我的规律与预判复盘','疲劳驾驶没有在全体原因表中单列，原先猜测不能从其他主因硬推；应保留资料缺口，比较频数和单起后果。');B.fill('我的具体改善建议','补收个案交叉记录和同期车流，对已确认的高后果路段检查路侧防护，整改前后按相同口径比较。');key('定案封存 · 鉴往知来 →');assert B.state().get('submission');assert not B.dom('!!d.querySelector(".counting-trigger")');B.shot('25-'+mode+'-completed');raw=B.read('localStorage.getItem(DaoanCh5.storageKey())');B.call('reload');B.snap();assert B.read('localStorage.getItem(DaoanCh5.storageKey())')==raw;assert B.dom('d.querySelectorAll("input,textarea,select").length')==0;assert B.old_storage()==old
B.save_result({'mode':mode,'completed':True,'judgments':records,'final':B.state(),'oldKeysCount':len(old),'oldKeysUnchanged':{k:hashlib.sha256(v.encode()).hexdigest() for k,v in old.items()},'audit':B.audit(),'console':B.call('console')});print('PASS full v9 route',mode,flush=True)
