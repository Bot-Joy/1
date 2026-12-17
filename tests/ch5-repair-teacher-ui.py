"""Teacher direct scenes, real UI rollback and final evidence projection."""
import runpy,sys,time,hashlib
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name('ch5-repair-browser.py')));B=M['Browser'](sys.argv[1],'teacher');before=B.old_storage();results={}
names=['1 案前预判','2 验图绘卷','3 线索串联','4 残卷拨雾','5 定案复盘','结局预览']
for i,name in enumerate(names,1):
 B.key(name);B.wait_step(min(i,5));assert bool(B.state().get('submission'))==(i==6)
 for w,h in [(1305,863),(1500,863),(390,844)]:
  B.viewport(w,h);a=B.audit();assert not a['hostOverflow'] and not a['stageOverflow'] and not a['toolsOverlap'] and not a['headingOverlap'] and not a['broken'],a
  B.shot('teacher-'+str(i)+'-'+str(w));results[f'stage{i}-{w}']=a
 print('PASS teacher direct',i,flush=True)
B.viewport();B.key('5 定案复盘');B.wait_step(5)
# Click and native drag both operate the paper, rather than a label-only button.
B.key('撕开封条');time.sleep(.65);assert B.state()['torn'];B.shot('20-click-tear-reveals-original')
B.fill('我的规律与预判复盘','教师回退验证原稿：保留我的文字，资格变化应只改变有效材料。');B.fill('我的具体改善建议','教师回退验证建议：按同期暴露量补证，再审查措施效果。')
# Existing fall chain is retained; add an unrelated valid transport line.
B.key('线索串联');assert B.state()['step']==3
B.key('同为货车，是同一群人吗？');B.select_evidence('21');B.key('原卷 17',prefix=True);B.key('原卷 21',prefix=True);assert len(B.state()['links'])==2
B.key('少见的坠车，为何值得追查？');B.key('查案情原卷');old_chart=B.state()['charts']['03'];B.key('玄墨 · 存疑');B.key('复核完毕 · 返回原处')
assert B.state()['charts']['03']==old_chart and B.state()['audits']['03']['status']=='存疑';B.key('定案复盘')
assert '旧线1条' in B.dom('d.querySelector(".draft-warning").innerText')
assert '36人' in B.dom('d.querySelector(".evidence-comparison").innerText')
assert '坠车10起致14死' not in B.dom('d.querySelector(".evidence-comparison").innerText');B.shot('21-one-withdrawn-one-valid-final')
original_reason=B.state()['reasoning'];B.key('回白板复核隔离材料');B.key('复核原卷03');B.judge();B.key('朱砂 · 复核入链');B.key('复核完毕 · 返回原处')
assert B.state()['reasoning']==original_reason
# Replace the dependent line with an actual drawn endpoint, then change that metric.
B.select_evidence('绘卷03',0);B.select_evidence('10');B.key('本人绘卷 03',prefix=True);B.key('原卷 10',prefix=True)
assert any(l['a']=='chart:03' for l in B.state()['links'])
B.key('查原卷03');B.call('select','--element',B.ref('绘图指标','combobox'),'--value','loss');B.key('替换重画 · 携至白板');B.key('复核完毕 · 返回原处');B.key('返回定案 · 核查修复结果')
assert B.state()['step']==5 and '旧线1条' in B.dom('d.querySelector(".draft-warning").innerText');B.shot('22-redraw-isolates-dependent-line')
# Withdraw essential table13 after all four correct calculations; final must point to repair.
yoy=B.state()['yoy'];interpret=B.state()['interpretation'];B.key('验图绘卷');B.key('13 ',prefix=True);B.key('玄墨 · 存疑');B.key('合卷 · 图鉴');B.key('定案复盘');B.key('定案封存 · 鉴往知来 →')
assert not B.state().get('submission') and B.state()['yoy']==yoy and B.state()['interpretation']==interpret
assert '表13资格已撤回' in B.dom('d.querySelector(".repair-panel").innerText');B.shot('23-final-explicit-repair-table13')
B.key('复核原卷13');B.judge();B.key('朱砂 · 复核入链');B.key('复核完毕 · 返回原处');assert not B.dom('!!d.querySelector(".repair-panel")')
assert B.state()['yoy']==yoy and B.state()['interpretation']==interpret;B.shot('24-repair-restores-without-retyping')
# Remove source03 once more; an unrelated line remains sufficient. Both stale chart and line excluded.
B.key('回白板复核隔离材料');B.key('查案情原卷');B.key('玄墨 · 存疑');B.key('复核完毕 · 返回原处');B.key('返回定案 · 核查修复结果');B.key('定案封存 · 鉴往知来 →')
s=B.state();assert s['submission'] and len(s['submission']['links'])==1 and s['submission']['links'][0]['clue']=='transport'
assert '03' not in s['submission']['charts'] and '03' in s['submission']['isolated']['charts'];assert len(s['submission']['isolated']['links'])==1 and len(s['links'])==2
assert s['submission']['reasoning']==original_reason;B.shot('25-submission-excludes-stale-evidence')
B.key('4 残卷拨雾');B.wait_step(4);key=B.read('DaoanCh5.storageKey()');B.fill('2024事故起数','999');B.key('重置演示');B.wait_step(4);assert B.state()['yoy']=={} and B.read('DaoanCh5.storageKey()')==key
B.key('5 定案复盘');B.wait_step(5)
p=B.point('.tear-handle');q={'x':p['x']+90,'y':p['y']};B.mouse('down',p)
for t in [.3,.6,1]:B.mouse('move',{'x':p['x']+90*t,'y':p['y']})
assert B.dom('d.querySelector("#sealCard").classList.contains("is-tearing")');assert float(B.dom('d.querySelector("#sealCard").style.getPropertyValue("--tear-reveal")'))>.8
B.shot('26-following-tear-partial-original');B.mouse('up',q);time.sleep(.65);assert B.state()['torn'];B.shot('27-open-paper-two-halves')
demo_key=B.read('DaoanCh5.storageKey()');B.key('退出演示');B.wait_step(1);assert not B.read('DaoanCh5.isDemo()') and B.read('DaoanCh5.storageKey()')!=demo_key
assert B.old_storage()==before
results.update({'actualTwoLinesRevokeRestoreRedraw':True,'table13FinalRepair':True,'submissionFiltered':s['submission'],'rawLinksPreserved':s['links'],'oldKeysUnchanged':{k:hashlib.sha256(v.encode()).hexdigest() for k,v in before.items()},'resetAndExit':True,'clickAndDragTear':True})
B.save_result(results);print('PASS teacher 5 steps, ending, rollback/repair, strict final projection, reset/exit and old storage byte protection.',flush=True)
