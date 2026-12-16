"""Trusted Orca browser inputs; eval only reads state. No completion-state injection."""
import sys, json, subprocess, re, time, shutil, os
from pathlib import Path
PAGE=sys.argv[1]; PHASE=sys.argv[2]
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/design/evidence/ch5'
ORCA=os.environ.get('ORCA_CLI_COMMAND','orca')
LOG=ROOT/'docs/design/chapter-five/six-stage-browser-actions.jsonl'
def call(*args,raw=False):
 p=subprocess.run([ORCA,*args,'--page',PAGE]+([] if raw else ['--json']),capture_output=True,text=True)
 if p.returncode: raise RuntimeError(p.stdout+p.stderr)
 if raw:return p.stdout
 r=json.loads(p.stdout)
 if not r.get('ok'):raise RuntimeError(r)
 return r['result']
def snap():return call('snapshot','--interactive',raw=True)
CACHE=None
def ref(label,kind):
 global CACHE
 if PHASE in ['identity','exhaustion']:
  if CACHE is None:CACHE=snap()
  text=CACHE
 else:text=snap()
 lines=[x for x in text.splitlines() if kind in x and ('"'+label+'"' in x)]
 if len(lines)!=1:raise RuntimeError(str((label,kind,lines)))
 if 'disabled' in lines[0] or 'readonly' in lines[0]:raise RuntimeError('Locked '+lines[0])
 return '@'+re.search(r'ref=(e\d+)',lines[0]).group(1)
def log(action,label):
 with LOG.open('a') as f:f.write(json.dumps({'at':time.time(),'phase':PHASE,'action':action,'label':label},ensure_ascii=False)+'\n')
def button(label):
 global CACHE
 call('focus','--element',ref(label,'button'));call('keypress','--key','Enter');CACHE=None;log('button',label)
def fill(label,value):call('fill','--element',ref(label,'spinbutton' if label.startswith(('事故起数 ·','死亡人数 ·','受伤人数 ·','直接财产损失 ·','数值 ·','2024基数 ·','引用数值','核对点')) else 'textbox'),'--value',str(value));log('fill',label)
def select(label,value):call('select','--element',ref(label,'combobox'),'--value',str(value));log('select',label)
def check(label):call('check','--element',ref(label,'checkbox'));log('check',label)
def read(expr):return json.loads(call('eval','--expression','JSON.stringify('+expr+')')['result'])
def shot(name):
 call('viewport','--width','1500','--height','863')
 p=call('screenshot')['path'];shutil.copyfile(p,OUT/(name+'.png'));log('screenshot',name)
def state():return read('DaoanCh5.getState()')
def upload(label,path):
 call('upload','--element',ref(label,'button' if label=='fake' else 'input'),'--files',str(path))
def file_ref(index):
 text=snap()
 lines=[x for x in text.splitlines() if 'button "选择文件"' in x]
 return '@'+re.search(r'ref=(e\d+)',lines[index]).group(1)
def raw_upload(index,path):
 call('upload','--element',file_ref(index),'--files',str(path));log('upload',str(path))
if PHASE in ['identity','exhaustion']:
 if PHASE=='exhaustion':
  assert read('DaoanCh5.ai.getState().unlocked') is False
  button('展开勘数委托书 →');button('领命 · 独立落笔 →')
  fill('预判主因','重试耗尽分支：独立预判保留。');fill('目前依据','本地教学自测，不使用既有用户进度。')
  button('核对原文并封存 →');button('确认封存原文 · 开卷验图 →')
 assert read('DaoanCh5.ai.getState().unlocked') is True
 button('集中核验21图（首次＋两次重试）')
 assert not state()['rounds'].get('identity')
 for n in range(1,22):
  subset=n in [2,4,5,18,19,20,21];flash=n in [6,8,9,15]
  kind='无误' if n==13 else ['无误','百分数换算','统计口径混用','子集冒充总体'][(n-1)%4]
  basis={'无误':'A','百分数换算':'C','统计口径混用':'D','子集冒充总体':'B'}[kind]
  select('统计口径','快报' if flash or (PHASE=='exhaustion' and n in [1,3]) else '全项')
  select('总体范围','子集' if subset else '总量')
  select('待审记录有无问题','false' if kind=='无误' else 'true')
  select('记录类型',kind);select('原表依据位置',basis)
  if n==1:fill('自写依据说明（留档，不按关键词判分）','依据A出处、B范围，原表与批注一致。');shot('six-02-identity-1500')
  button('保留草稿 · 下一图 →' if n<21 else '已填写 · 回到集中核验')
  print('identity draft',n,flush=True)
 button('集中核验21图（首次＋两次重试）')
 a=state();assert len(a['rounds']['identity']['accepted'])==21
 if PHASE=='exhaustion':
  assert not a['rounds']['identity']['accepted']['01']['passed']
  button('集中核验21图（首次＋两次重试）');button('集中核验21图（首次＋两次重试）')
  a=state();assert len(a['rounds']['identity']['attempts'])==3
  assert a['rounds']['identity']['accepted']['02']['passed']
  assert 'disabled' in [x for x in snap().splitlines() if 'button "集中核验21图' in x][0]
  button('记录留档 · 进入四项辨读 →');assert state()['step']==2
  shot('six-exhausted-blocked')
 else:
  assert all(v['passed'] for v in a['rounds']['identity']['accepted'].values())
  assert all(x['passed'] for x in a['rounds']['identity']['accepted'].values())
  shot('six-02-all-qualified');button('记录留档 · 进入四项辨读 →')
elif PHASE=='read':
 button('Excel双图与人工核对')
 assert '本题尚未提交独立读数' in call('snapshot',raw=True)
 button('返回独立辨数')
 values={'side':[41680,3004,60000,20000],'fall':[410,394,600,800],'speed':[3140,569,5000,3000]}
 labels=['事故起数','死亡人数','受伤人数','直接财产损失']
 for row,vals in values.items():
  for label,value in zip(labels,vals):fill(label+' · '+row,value)
 for label,unit in zip(labels,['起','人','人','万元']):select(label+'读数单位',unit)
 shot('six-03-independent-readings')
 button('提交本题独立读数 · 开放制图辅助')
 tasks=[('侧面碰撞事故占比',41.68,'%','100000起'),('侧面碰撞死亡占比',30.04,'%','10000人'),('坠车事故占比',.41,'%','100000起'),('坠车单起死亡人数',.96,'人/起','410起'),('超速事故占比（0.0314换算）',3.14,'%','100000起'),('超速死亡占比（0.0569换算）',5.69,'%','10000人')]
 for label,value,unit,den in tasks:fill('数值 · '+label,value);select('单位 · '+label,unit);select('分母 · '+label,den)
 shot('six-03-derived')
 button('Excel双图与人工核对')
elif PHASE=='charts':
 for index,table,title,purpose,point0,point1 in [
  (0,'03','形态分类四项指标分图','在独立坐标上比较侧面碰撞与坠车四项数量，不把单位混在同一纵轴。',41680,3004),
  (1,'01','超速原因四项指标分图','四项数量分别成图，保留单位，不把原因与形态分类相加。',3140,569)]:
  button('作品'+str(index+1))
  select('图表原表来源',table);fill('学生图题',title);fill('比较目的（自己填写）',purpose)
  button('下载本人读数 CSV')
  csv=max(Path('/Users/pm/Downloads').glob('图'+table+'-教学示例·待替换-本人读数*.csv'),key=lambda p:p.stat().st_mtime)
  target=OUT/('six-chart-'+table+'-data.csv');shutil.copyfile(csv,target)
  call('upload','--element',ref('导入实际绘图数据 CSV','button'),'--files',str(target));log('upload-csv',str(target))
  button('下载程序制图草图 SVG')
  svg=max(Path('/Users/pm/Downloads').glob('学生参数草图-教学示例·待替换*.svg'),key=lambda p:p.stat().st_mtime)
  work=OUT/('six-chart-'+table+'-qa-local-work.svg');shutil.copyfile(svg,work)
  call('upload','--element',ref('导入实际图表作品 PNG/SVG','button'),'--files',str(work));log('upload-artifact',str(work))
  for label in ['数据范围与Excel范围一致','标题与比较目的对应','坐标及不同量纲分图','图例与对象对应','单位与分母清楚','至少两点回到原表逐格核对']:check(label)
  select('核对点1','0');fill('核对点1人工读值',point0);select('核对点2','1');fill('核对点2人工读值',point1)
  shot('six-03-work-'+table)
 button('集中核验辨读与双图')
 a=state();assert a['readQualified'];assert all(v['pass'] for v in a['rounds']['read']['accepted'].values());assert all(c['qualified'] for c in a['charts'])
 shot('six-03-two-qualified')
 button('作品入卷 · 进入串联 →')
elif PHASE=='chain':
 for i,(chart,table,row,val) in enumerate([('chart-1','03','side',41680),('chart-2','01','speed',3140)],1):
  select('引用图表'+str(i),chart);select('原表图号'+str(i),table);select('对象行'+str(i),row);select('指标'+str(i),'accidents');fill('引用数值'+str(i),val if i==2 else 41679);select('引用单位'+str(i),'起');select('引用分母'+str(i),'原始数量，无分母');select('引用年份'+str(i),'2025');select('引用版本'+str(i),'six-stage-2026-12-14')
 select('比较方式','并列边际分布')
 for label,value in [('现象','侧面碰撞起数多于坠车，超速原因另有分布。'),('证据（图号、数值等）','图03侧面碰撞41680起、坠车410起；图01超速3140起，均为2025同区域全项。'),('课堂知识与可能机理（学生原文）','依据驾驶行为和冲突严重度概念提出假设；原因与形态可能有关，但边际表不能识别重合个案。'),('待验证数据与检验步骤','需要带事故编号的原因×形态联合记录、交通量和暴露量，以验证是否重合及风险。')]:fill(label,value)
 shot('six-04-chain')
 button('表13 · 独立小样本')
 for label,value,unit in [('事故起数',100.5,'起'),('死亡人数',20,'人'),('受伤人数',100,'人'),('直接财产损失',100,'万元')]:
  fill('2024基数 · '+label,value);select('2024单位 · '+label,unit)
 fill('反算公式与计算过程','基期=现期/(1+同比率)：105/1.05；24/1.20；110/1.10；80/0.80。事故先试容差上边界100.5。')
 select('变化方向','财损降，事故与伤亡升')
 fill('背离原因解释（学生提出）','可能与事故严重程度构成变化、财物计价口径或样本差异有关，目前不能判断其真实原因。')
 fill('还需什么数据验证解释','需要各类严重程度、损失计价口径与完整个案记录。')
 button('集中核验跨表链与表13')
 a=state();assert not a.get('chainQualified');assert a['rounds']['chain']['accepted']['base-accidents']['pass']
 button('跨表四段证据链');fill('引用数值1',41680);button('集中核验跨表链与表13')
 assert state()['chainQualified'];assert all(v['pass'] for v in state()['rounds']['chain']['accepted'].values())
 shot('six-04-qualified-chain');button('串联留档 · 进入定案 →')
elif PHASE=='decision':
 for label,value in [('主要发现','形态分布中的侧面碰撞数量较多；原因分布的超速数量不能直接等同于某一形态。'),('课堂知识','事故频数、严重度与暴露风险必须区分；边际分布不能还原联合分布。'),('可能机理','交通冲突方式和速度可能共同影响伤亡，但本卷仅提出待验证假设。'),('适用范围、局限或待验证项','仅限2025虚构教学区域全项样本，不外推真实年度；无个案配对与暴露量。'),('针对问题','核实交叉口侧向冲突与速度因素。'),('改善措施','在试点交叉口优化冲突点渠化，并记录速度与冲突观测。'),('作用对象','试点交叉口道路使用者与管理者。'),('验证办法','实施前后记录同口径交通量、冲突率及事故形态，设对照点验证。')]:fill(label,value)
 a=state()
 for c in a['charts']:check(c['id']+' / '+c['title'])
 button('程序核验并保存定案稿');assert all(v['pass'] for v in state()['rounds']['decision']['accepted'].values())
 shot('six-05-decision');button('定案稿已存 · 对照初判 →')
elif PHASE=='final':
 button('正式呈卷并封存 →');assert not state().get('submission')
 select('与初判相比','暂不能确定')
 fill('相合或相左之处','初判提出超速可能重要，但数据只能描述边际分布，尚不能据此确认主因。')
 fill('变化或保留的依据','图01超速3140起；图03侧面碰撞41680起。它们分类不同，不能直接判断因果或重合。')
 select('关联关键合格证据','chart-1')
 fill('尚未解决的问题','缺少个案级联合记录和交通暴露量。')
 fill('自评与继续查证的问题','已完成全部核验、双图与跨表链；对因果仍保持谨慎，继续查证个案配对资料。')
 check('已核对成果清单，确认按本人原文原图呈卷')
 shot('six-06-reflection');button('检查完整性');button('正式呈卷并封存 →')
 a=state();assert 'score' not in a['submission'];assert a['step']==7
 assert a['submission']['snapshot']['initialSeal']['answers']['claim']=='我预判超速可能是事故的重要原因，尚待核查。'
 shot('six-07-sealed')
 print('sealed task records without score',flush=True)
elif PHASE=='review':
 before=read('JSON.stringify(DaoanCh5.getState().submission)')
 select('只读切换已有图表','1');shot('six-07-second-chart')
 button('程序口径与计算参考');shot('six-07-reference')
 button('首次／最终作答');shot('six-07-attempts')
 button('个人原稿')
 call('reload');time.sleep(.8)
 after=read('JSON.stringify(DaoanCh5.getState().submission)')
 assert before==after
 assert read('DaoanCh5.ai.getState().unlocked') is False
 button('导出个人调查卷 HTML');button('导出完整快照 JSON')
 print('refresh and switching snapshot immutable; exports clicked',flush=True)
print('PASS',PHASE,flush=True)
