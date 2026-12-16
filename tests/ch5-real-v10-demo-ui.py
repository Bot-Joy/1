import importlib.util,sys,time,json
from pathlib import Path
p=Path(__file__).with_name('ch5-real-v10-ui.py');spec=importlib.util.spec_from_file_location('v10',p);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
b=v.Browser(sys.argv[1],'demo');results={}
b.viewport(1500,863);b.key('3 线索串联');b.wait_step(3);assert b.state()['charts']['12']['demo'];results['1500']=b.capture_geometry('04-demo-canvas-1500')
b.key('勘数算盘');b.snap();assert b.dom('!!d.querySelector("#countingPanel.floating")');b.key('切换右侧抽屉');b.snap();assert b.dom('!!d.querySelector("#countingPanel.drawer")');b.shot('05-calculator-drawer-1500');b.key('收起勘数算盘')
b.key('4 残卷拨雾');b.wait_step(4)
for width,height in [(1305,863),(1500,863),(390,844)]:
 b.viewport(width,height);results[str(width)+'-mist']=b.capture_geometry('06-mist-'+str(width))
 b.key('勘数算盘');b.snap();assert b.dom('!!d.querySelector("#countingPanel")');b.shot('07-calculator-'+str(width));b.key('收起勘数算盘')
b.key('5 定案复盘');b.wait_step(5);assert b.state()['yoy']['loss']['ok'];assert b.dom('d.querySelector(".x-chart")===null') # sealed prediction until torn
b.key('撕开封条');time.sleep(.7);b.snap();b.shot('08-final-reveal-390');assert b.dom('!!d.querySelector(".excel-figure")&&!!d.querySelector(".x-chart")')
b.key('结局预览');time.sleep(.7);b.snap();assert b.state()['submission'];b.shot('09-reference-390')
b.viewport(1500,863);b.shot('10-reference-1500');b.save_result(results);print('DEMO PASS',flush=True)
