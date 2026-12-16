import importlib.util,sys,time,json,re
from pathlib import Path
p=Path(__file__).with_name('ch5-real-v10-ui.py');spec=importlib.util.spec_from_file_location('v10',p);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
b=v.Browser(sys.argv[1],'ordinary-finish');b.viewport();results={}
if b.state()['step']==2:
 b.open('12');b.fill('图题','本人Excel · 事故形态次数');b.fill('简短备注','2025年快报149起，测试上传本地PNG文件。')
 b.call('focus','--element',b.ref('上传我的 Excel 图'));b.call('keypress','--key','Shift+Tab');b.call('keypress','--key','Enter');b.snap();assert b.dom('d.querySelector(".excel-coach").open');b.shot('11-excel-coach')
 b.call('upload','--element',b.ref('上传我的 Excel 图'),'--files',str(v.OUT/'excel-upload-fixture.png'));time.sleep(1);b.snap();assert b.state()['charts']['12']['image'].startswith('data:image/');assert len(b.state()['charts']['12']['image'])<=100000
 assert b.dom('d.querySelector(".excel-figure img").naturalWidth>0');b.shot('12-uploaded-thumbnail');b.key('看大图 原卷12');b.snap();assert b.dom('d.querySelector("#excelLightbox").open');b.shot('13-upload-lightbox');b.key('合卷 · 返回');b.close()
 b.key('携证据 · 前往线索白板 →');b.wait_step(3);
b.key('本人Excel图');b.snap()
chest=b.dom('[...d.querySelectorAll("[data-chest]")].map(n=>({key:n.dataset.chest,label:n.innerText}))');assert len(chest)==1 and chest[0]['key']=='chart:12'
b.mouse('click',b.point('[data-chest="chart:12"]'));b.snap();b.key('道路设施');b.snap();road=b.dom('[...d.querySelectorAll("[data-chest]")].find(n=>n.dataset.chest==="05").innerText');b.key(road.replace('\n',' '));b.snap()
b.key('从本人Excel图 12 · 事故形态牵线');b.key('从原卷 05 · 道路线形牵线');b.snap();assert len(b.state()['links'])==1
b.fill('本案独立推论','两卷分属快报与全项，先说明范围；事故形态的频数与单起后果不一致，需进一步核查线形与设施的个案记录。')
b.key('对勘本人Excel图 12 · 事故形态与原卷 05 · 道路线形');b.snap();assert b.dom('!!d.querySelector(".cross-compare .excel-figure img")&&d.querySelectorAll(".cross-compare .raw-values").length>0')
b.shot('14-image-table-compare');b.key('收起');results['1305']=b.capture_geometry('15-student-canvas-1305')
for width,height in [(1500,863),(390,844)]:
 b.viewport(width,height);results[str(width)]=b.capture_geometry('16-student-canvas-'+str(width))
 b.call('scroll','--direction','down','--amount','200');results[str(width)+'-scroll']=b.capture_geometry('17-sticky-scroll-'+str(width))
b.viewport();b.key('留存并下一案');b.snap();assert b.state()['clue']=='fall';b.key('一 · 频数与致死背离',True);assert len(b.state()['caseBoards']['collision']['cards'])==2
# Revoke source through original review, verify grey isolation, then restore it.
b.key('查原卷');b.snap();opened=b.dom('d.querySelector(".data-scroll").dataset.id');t=b.read('document.querySelector("#jianwangStage").contentWindow.JW5Data.table('+json.dumps(opened)+')')
b.key('玄墨 · 存疑');b.close();assert b.dom('d.querySelectorAll(".isolated-card").length>0');b.shot('18-grey-isolation')
b.key('查原卷');b.stamp(t);b.close();assert b.dom('d.querySelectorAll(".isolated-card").length===0')
b.key('前往残卷拨雾 →');b.wait_step(4)
for metric,value,rate in [('accidents',149,14.62),('deaths',50,8.7),('injuries',239,20.1),('loss',541090,-36.68)]:
 # Bring a genuine number into the calculator using the inline reference button.
 b.key('带入'+str(value)+'到算盘');b.snap();assert str(value) in b.state()['counting']['text']
 b.fill('计算器算式',str(value)+'/(1+('+str(rate)+')/100)');b.call('keypress','--key','Enter');b.snap();b.key('填入当前选中格');b.key('收起勘数算盘');b.verify(metric)
assert all(x['ok'] for x in b.state()['yoy'].values());assert b.dom('!!d.querySelector(".x-chart")&&!!d.querySelector(".unlocked13 a[download]")')
assert b.dom('d.querySelector(".unlocked13").innerText.includes("坠车")&&d.querySelector(".unlocked13").innerText.includes("100%")')
b.shot('19-real-trend-unlocked');b.fill('我对背离趋势与机理的解读','事故、死亡、受伤上升而财损下降，需分别核查统计对象与后果，不能由财损下降推出伤亡改善。')
b.key('携残卷 · 前往定案复盘 →');b.wait_step(5);b.key('撕开封条');time.sleep(.8);b.snap();assert b.dom('!!d.querySelector(".excel-figure")&&!!d.querySelector(".x-chart")');assert not b.dom('d.body.innerText.includes("真实规律 · 呈卷后参考复盘")')
b.fill('我的规律与预判复盘','原来频数高并不等于单起后果最重，我的汽车高发预判要与车型原卷重新核对。');b.fill('我的具体改善建议','对高后果事故补充路段与车辆个案交叉记录，再核查隔离和路侧防护，按同期暴露量跟踪整改。');b.shot('20-pre-submission-review')
b.key('定案封存 · 鉴往知来 →');b.snap();assert b.state()['submission'];assert b.dom('d.body.innerText.includes("真实规律 · 呈卷后参考复盘")');b.shot('21-ordinary-submitted')
old=json.loads((v.OUT/'old-storage-before.json').read_text());now=b.old_storage();assert all(now.get(k)==val for k,val in old.items());results['oldKeysUnchanged']=len(old)
results['submission']={'links':len(b.state()['submission']['links']),'charts':len(b.state()['submission']['charts'])};results['console']=b.call('console','--limit','100');b.save_result(results);print('ORDINARY PASS',flush=True)
