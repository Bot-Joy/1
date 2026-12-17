import importlib.util,sys,time,json,hashlib,re,urllib.request
from pathlib import Path
p=Path(__file__).with_name('ch5-real-v10-ui.py');spec=importlib.util.spec_from_file_location('v10',p);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
b=v.Browser(sys.argv[1],'release-smoke');b.viewport(1305,863);b.key('2 验图绘卷');b.wait_step(2);result={'longTables':{}}
for id in ['14','15']:
 b.open(id);n=b.dom('d.querySelectorAll(".real-table tbody tr").length');assert b.dom('getComputedStyle(d.querySelector(".real-table thead")).position==="sticky"')
 b.call('uncheck','--element',b.ref('仅看有数据项（隐藏0行）','checkbox'));b.snap();allrows=b.dom('d.querySelectorAll(".real-table tbody tr").length');assert allrows>n
 b.call('check','--element',b.ref('仅看有数据项（隐藏0行）','checkbox'));b.snap();assert b.dom('d.querySelectorAll(".real-table tbody tr").length')==n
 result['longTables'][id]={'nonzeroRowsWithTotal':n,'allRowsWithTotal':allrows};b.shot('25-release-table'+id);b.close()
b.open('13');assert b.dom('d.querySelectorAll(".data-scroll a[download]").length===0&&!d.defaultView.JW5Full13');b.shot('26-release-sealed13');b.close()
b.key('5 定案复盘');b.wait_step(5);b.key('残卷拨雾');b.wait_step(4);assert b.dom('!!d.querySelector(".key-detail")&&d.querySelector(".unlocked-detail").innerText.includes("+100%")')
b.viewport(390,844);result['mobile']=b.capture_geometry('27-release-unlocked13-390');b.key('查完整表13 · 下载与上传');b.snap()
label='下载原表（.xls） · 13-事故形态同期比较.xls';download=b.call('click','--element',b.ref(label,'link'));result['download']=download.get('effects',{}).get('downloads',[])
b.call('upload','--element',b.ref('上传我的 Excel 图'),'--files',str(v.OUT/'excel-upload-fixture.png'));time.sleep(.8);b.snap();assert b.state()['charts']['13']['image'].startswith('data:image/');b.shot('28-table13-upload-390');b.close()
old=json.loads((v.OUT/'old-storage-before.json').read_text());now=b.old_storage();assert all(now.get(k)==val for k,val in old.items())
records=[{'key':k,'sha256Before':hashlib.sha256(val.encode()).hexdigest(),'sha256After':hashlib.sha256(now[k].encode()).hexdigest()} for k,val in old.items()]
(v.OUT/'storage-preservation.json').write_text(json.dumps({'unchanged':True,'totalKeys':len(records),'historicalKeys':sum('platform.v4:' not in r['key'] for r in records),'records':records},ensure_ascii=False,indent=2))
result['console']={}
for page in sys.argv[1:]:
 other=v.Browser(page,'console-'+page[:5]);result['console'][page]=other.call('console','--limit','100');assert not result['console'][page]['entries']
urls=['http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&v=10','http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&demo=panel&v=10']
result['entries']=[]
for url in urls:
 with urllib.request.urlopen(url) as r:assert r.status==200;result['entries'].append({'url':url,'status':r.status})
b.save_result(result);print('RELEASE SMOKE PASS',flush=True)
