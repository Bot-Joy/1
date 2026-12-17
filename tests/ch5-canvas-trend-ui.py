"""Capture the submitted v9 trend after its inherited trace animation completes."""
import runpy,sys,time
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name('ch5-canvas-browser.py')));B=M['Browser'](sys.argv[1],'trend-complete');results={}
assert B.state().get('submission')
for w,h,n in [(1305,863,'31-complete-trend-1305'),(1500,863,'32-complete-trend-1500')]:
 B.viewport(w,h);B.call('exec','--command','scrollintoview '+B.ref('残卷解读','heading'));time.sleep(1.6);B.mouse('click',B.point('.x-chart figcaption'))
 for _ in range(100):
  r=B.dom('(()=>{let r=d.querySelector(".x-chart svg").getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:d.defaultView.innerHeight}})()')
  if r['top']>=60 and r['bottom']<=r['height']-10:break
  B.call('keypress','--key','ArrowDown' if r['bottom']>r['height']-10 else 'ArrowUp');time.sleep(.2)
 else:raise AssertionError(r)
 B.shot(n);results[str(w)]=B.audit();assert not B.audit()['stageOverflow'];assert B.dom('d.querySelectorAll(".trend-line").length')==4;assert B.dom('[...d.querySelectorAll(".trend-line")].every(e=>d.defaultView.getComputedStyle(e).strokeDashoffset==="0px")')
results['console']=B.call('console');assert not results['console']['entries'];B.save_result(results);print('PASS complete 1305 and 1500 trend figures after animation.',flush=True)
