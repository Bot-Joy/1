import importlib.util,sys,json,urllib.request
from pathlib import Path
p=Path(__file__).with_name('ch5-real-v10-ui.py');spec=importlib.util.spec_from_file_location('v10',p);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
b=v.Browser(sys.argv[1],'review-fixes');b.viewport(1305,863);result={}
b.key('2 验图绘卷');b.wait_step(2)
for id in ['13','06']:
 b.open(id);info=b.dom('({summary:d.querySelector(".scope-facts").innerText,header:d.querySelector(".paper-meta").innerText,top:d.querySelector(".data-scroll").innerText.split("我判断的统计口径")[0],downloads:d.querySelectorAll(".data-scroll a[download]").length})')
 assert info['summary'].startswith('四指标合计：') and '总量' not in info['top'] and '子集' not in info['top'];assert '2025年1月至2025年12月' in info['header']
 if id=='13':assert info['downloads']==0 and '313433' not in info['top'];b.shot('26-release-sealed13')
 result[id]=info;b.close()
b.key('5 定案复盘');b.wait_step(5);b.key('残卷拨雾');b.wait_step(4);b.verify('loss');b.shot('30-release-trend-1305')
svg=b.dom('({labels:[...d.querySelectorAll(".x-chart svg text[x=\\"340\\"]")].map(n=>n.textContent),leaders:[...d.querySelectorAll(".x-chart svg path")].map(n=>n.getAttribute("d")).filter(x=>x.startsWith("M300 ")),scripts:[...d.scripts].filter(n=>n.src).map(n=>n.src),frame:parent.document.querySelector("#jianwangStage").src})')
assert svg['labels']==['受伤人数 +20.1%','事故次数 +14.62%','死亡人数 +8.7%','财产损失 -36.68%']
assert all('20261215-real-v10-review-fixes' in u for u in svg['scripts']);assert '20261215-real-v10-review-fixes' in svg['frame']
result['trend']=svg;result['console']=b.call('console','--limit','100');assert not result['console']['entries']
url='http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&v=10&build=review-fixes'
with urllib.request.urlopen(url) as r:assert r.status==200;result['httpStatus']=r.status
b.save_result(result);print('REVIEW FIXES PASS')
