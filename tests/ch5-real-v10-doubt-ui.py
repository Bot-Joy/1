import importlib.util,sys,time,json
from pathlib import Path
p=Path(__file__).with_name('ch5-real-v10-ui.py');spec=importlib.util.spec_from_file_location('v10',p);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
b=v.Browser(sys.argv[1],'all-doubt');b.viewport();tables=b.read('document.querySelector("#jianwangStage").contentWindow.JW5Data.tables.map(t=>({id:t.id,coverage:t.coverage,scope:t.scope}))')
if b.state()['step']<3:
 b.call('check','--element',b.ref('汽车事故最多','checkbox'));b.fill('简述判断依据','全存疑自救测试：先保留判断，之后逐卷复核。');b.key('朱砂封存 · 开卷验图 →');b.wait_step(2)
 b.open('01')
 for i,t in enumerate(tables):
  b.stamp(t,True)
  if i<20:b.key('下一未验卷 →');b.snap()
 b.close();assert all(a['status']=='存疑' for a in b.state()['audits'].values());b.shot('22-all-doubt')
 b.key('携证据 · 前往线索白板 →');assert b.state()['step']==2
 b.open('12');b.stamp(tables[11]);b.call('upload','--element',b.ref('上传我的 Excel 图'),'--files',str(v.OUT/'excel-upload-fixture.png'));time.sleep(1);b.snap();b.close();b.key('携证据 · 前往线索白板 →');b.wait_step(3)
if b.dom('d.querySelector("#chartDialog").open'):b.close()
b.key('本人Excel图');b.snap();b.key('朱砂 Excel图缩略图 本人Excel图 12 · 事故形态');b.snap();b.key('道路设施');b.snap();b.key('▧ 灰锁 原卷 05 · 道路线形');b.snap();b.stamp(tables[4]);b.close();b.key('朱砂 原卷 05 · 道路线形');b.snap();b.key('从本人Excel图 12 · 事故形态牵线');b.key('从原卷 05 · 道路线形牵线');b.fill('本案独立推论','存疑原稿均保留，复核两份来源后恢复证据链；不同口径先核对，不推断个案重合。');b.key('前往残卷拨雾 →');b.wait_step(4);b.key('复核原卷13');b.stamp(tables[12]);b.close()
for metric,label,value in [('accidents','事故次数',130),('deaths','死亡人数',46),('injuries','受伤人数',199),('loss','直接财产损失',854523)]:
 b.fill('2024'+label,str(value));b.verify(metric)
b.fill('我对背离趋势与机理的解读','三项上升、财损下降，需要不同维度继续核查。');b.key('携残卷 · 前往定案复盘 →');b.wait_step(5);b.key('撕开封条');time.sleep(.7);b.snap();b.fill('我的规律与预判复盘','先保留存疑，再用范围与口径逐项复核。');b.fill('我的具体改善建议','补充高后果事故的交叉记录和暴露量。');b.key('定案封存 · 鉴往知来 →');assert b.state()['submission'];assert sum(a['status']=='存疑' for a in b.state()['audits'].values())==18;b.shot('23-doubt-self-rescue-submitted');b.save_result({'submitted':True,'remainingDoubt':18,'validCharts':len(b.state()['submission']['charts']),'validLinks':len(b.state()['submission']['links']),'console':b.call('console','--limit','100')});print('ALL DOUBT PASS',flush=True)
