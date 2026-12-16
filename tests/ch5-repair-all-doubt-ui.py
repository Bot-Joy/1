"""Every original is independently judged before all-doubt recovery; no blank bypass."""
import runpy,sys,hashlib
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name('ch5-repair-browser.py')));B=M['Browser'](sys.argv[1],'all-doubt');B.viewport();old=B.old_storage();B.key('2 验图绘卷');B.wait_step(2)
judgments=[]
for n in range(1,22):
 ident=str(n).zfill(2);B.key(ident+' ',prefix=True);judgments.append({'id':ident,'visible':B.judge()});B.key('玄墨 · 存疑');assert B.state()['audits'][ident]['checked'];B.key('合卷 · 图鉴');print('PASS actual judged doubt',ident,flush=True)
assert all(a['checked'] and a['status']=='存疑' for a in B.state()['audits'].values());B.shot('39-all-judged-doubt-zero-lit')
B.key('携证据 · 前往线索白板 →');B.wait_step(3);B.key('同为货车，是同一群人吗？');B.select_evidence('21');B.shot('40-selected-case-missing-sources')
for ident in ['17','21']:
 B.key('复核原卷'+ident);B.judge();B.key('朱砂 · 复核入链');B.key('复核完毕 · 返回原处')
B.key('原卷 17',prefix=True);B.key('原卷 21',prefix=True);assert len(B.state()['links'])==1
assert sum(a['status']=='入链' for a in B.state()['audits'].values())==2 and B.state()['audits']['03']['status']=='存疑' and B.state()['audits']['10']['status']=='存疑'
B.fill('我的独立推理','这两份材料按不同主体登记，只能比较边际数；还需同一事故的个案记录，不能把相同起数当成同一批人。');B.shot('41-two-other-sources-recover-with-19-doubt')
B.key('留存推理 · 前往残卷拨雾 →');B.wait_step(4);assert B.dom('[...d.querySelectorAll("[data-yoy]")].every(e=>e.disabled)');B.shot('42-only-table13-checking-locked')
assert B.old_storage()==old
B.save_result({'all21IndependentlyJudged':True,'judgments':judgments,'allDoubtPassedCheckGate':True,'recoveredWithout03Or10':True,'qualifiedSources':['17','21'],'remainingDoubt':19,'table13OnlyCorrespondingActionLocked':True,'oldKeysUnchanged':{k:hashlib.sha256(v.encode()).hexdigest() for k,v in old.items()}})
print('PASS all 21 complete doubts, arbitrary selected-case recovery, 19 remaining doubts and table13-only lock.',flush=True)
