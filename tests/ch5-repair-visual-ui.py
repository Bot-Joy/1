"""Final visual proof for physical sealing, ink landing, fog and visible trend."""
import runpy,sys,time
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name('ch5-repair-browser.py')));B=M['Browser'](sys.argv[1],'visual');results={}
B.viewport();B.key('1 案前预判');B.wait_step(1)
B.call('check','--element',B.ref('疲劳驾驶','checkbox'));B.fill('简述判断依据','教师视觉验证样例：这是同一张黄纸预判卡，封存后终局再拆。')
card_number=B.dom('d.querySelector(".physical-prediction header b").innerText');B.shot('28-physical-paper-1305')
B.viewport(1500,863);B.shot('29-physical-paper-1500');B.key('朱砂封存 · 开卷验图 →');B.shot('30-visible-attaching-cross-seal');time.sleep(1.4);B.wait_step(2)
B.key('01 ',prefix=True);B.judge();B.key('朱砂 · 入链');time.sleep(.7);assert B.dom('!!d.querySelector(".ink-impression.red-ink")');B.shot('31-impression-on-original-scroll')
assert '原卷口径' not in B.dom('d.querySelector(".data-scroll").innerText');B.key('合卷 · 图鉴')
B.key('4 残卷拨雾');B.wait_step(4);B.viewport()
for metric,label,value in [('accidents','事故起数','100'),('deaths','死亡人数','20'),('injuries','受伤人数','100')]:B.fill('2024'+label,value);B.verify(metric)
B.fill('2024直接财产损失','100');B.call('focus','--element',B.ref('2024直接财产损失','textbox'));B.call('keypress','--key','Tab');B.call('keypress','--key','Enter');B.shot('32-mist-dispersing');time.sleep(.65);B.snap()
assert B.dom('!!d.querySelector(".x-chart")') and not B.dom('d.querySelector("#notice").classList.contains("visible")')
for w,h in [(1305,863),(1500,863),(390,844)]:
 B.viewport(w,h);B.shot('33-visible-x-trend-'+str(w));a=B.audit();assert not a['hostOverflow'] and not a['stageOverflow'] and not a['toolsOverlap'];results['trend-'+str(w)]=a
 assert not B.dom('/\\d+\\.\\d{6}/.test(d.querySelector(".trend-original").innerText)')
# The actual four calculations are not a prefilled ending sample.
results['actualFourCalculations']=B.state()['yoy']
B.viewport();B.key('3 线索串联');B.wait_step(3);B.key('同为货车，是同一群人吗？');B.select_evidence('21');B.drag('[data-node="17"]','[data-node="21"]','34-live-wire-snaps-to-edge');B.shot('35-connection-result-in-view')
assert B.dom('getComputedStyle(d.querySelector(".evidence-wires")).pointerEvents')=='none'
B.key('5 定案复盘');B.wait_step(5);B.shot('36-cross-seam-seal-before-tear')
p=B.point('.tear-handle');B.mouse('down',p)
for dx in [20,48,88]:B.mouse('move',{'x':p['x']+dx,'y':p['y']})
assert B.dom('d.querySelector("#sealCard").classList.contains("is-tearing")');B.shot('37-paper-halves-follow-finger');B.mouse('up',{'x':p['x']+88,'y':p['y']});time.sleep(.7);B.shot('38-exposed-original-after-two-halves')
assert B.state()['torn'];results['sealingCardNumber']=card_number;results['tearFollowedPointer']=True
B.save_result(results);print('PASS final visual actions, paper seal/ink, actual fog/last-calculation trend, edge wire and actual tear.',flush=True)
