"""Produce the customer-aligned rubric document before enabling the project module."""
import json
from pathlib import Path
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/assessment-revision'
OUT.mkdir(parents=True, exist_ok=True)
VERSION = 'customer-20261221-v3'
DIMS = [('knowledge','知识掌握',25),('engineering','工程能力',30),('digital','数字素养',25),('values','价值认同',20)]
ROLES = [('ai','AI评',40),('teacher','教师评',30),('industry','行业评',15),('self','自评',15)]

def item(title, maximum, dim, criterion, evidence):
    return dict(title=title, max=maximum, dimension=dim, criterion=criterion, evidence=evidence)

W='work'; P='process'
chapters = [
dict(id=1,title='五洲观澜',weight=15,flow='译云与归一 → 独立打坐与封签 → 个人散云拼图 → 报告与自评反思 → 呈卷',items=[
item('数据翻译与指标提炼',12,'knowledge','数字、年份、术语与原报告逐项核对，保留核对痕迹；只粘贴译文无核对不得满分。','原报告页码及译云核对记录'),
item('统计口径统一',12,'knowledge','正确换算每10万人死亡率，说明统计范围、时间窗和分母；不混用绝对数与相对率。','归一记录及换算过程'),
item('中国数据对比与趋势归因',12,'engineering','补充有出处的中国对照，说明可比性与趋势；缺少可比数据时列明缺项，不编造。','国内外对比图及分析原文'),
item('分析报告与图表',12,'engineering','保留客户提出的2000字及图文要求作为作品质量观察点；以报告正文和原图核对，不按文件名推断达标，也不新增上传字数硬门槛。','报告正文及图题单位来源'),
item('个人表达与回应质询',12,'values','能解释数据选择、分析局限和生命安全意义；接受书面回应或教师记录，缺答辩证据待评。','报告反思或教师答辩记录'),
item('独立打坐判断',12,'digital','本人写出国家特点、成因与最高风险国家预判并封签；评价依据质量和先后顺序，不以满5分钟给分，不凭文风认定AI代写。','封签原答及前后时间记录'),
item('门槛资质',10,'knowledge','五题每题2分；采用最近一次完整正式作答记录，未作答待评，答错为该题0分；3/5仅控制AI启用。','五题完整原答与题目版本'),
item('AI协作与来源核查',8,'digital','使用AI时声明用途并核对输出；未使用AI但独立完成、来源清楚同样可得满分，不按调用次数加减分。','AI使用或未使用声明及核查证据'),
item('个人拼图与多国比较',10,'engineering','本人完成散云拼图与跨国对照，说明关键差异和证据边界；取消组内贡献及全班协作计分。','个人拼图存档与对照说明')]),
dict(id=2,title='守望归途',weight=15,flow='四类线索 → 五方兼听 → 无AI独立首判 → 三维人因分析 → PPT与讲解成果',items=[
item('案例事实与五方证据链',12,'engineering','五方视角完整，时间、地点、环境与材料一致；区分可核事实、口述与待核事项。','线索决策和五方关联记录'),
item('生理心理行为分析',14,'knowledge','分别分析驾驶员、骑乘者与行人的生理、心理和行为因素，以材料支撑，观察与假设分开。','三类人员综合分析或矩阵'),
item('人车路管改善对策',14,'engineering','措施回应证据与事故机理，说明实施对象、主体、可行性与复核方式。','PPT对策及讲解'),
item('PPT结构与图表',10,'engineering','保留15页作为作品质量参考，重点核对结构、图表与来源；不以页数替代内容质量或新增关卡锁。','实际PPT页内容'),
item('成果讲解与表达',10,'values','按项目现有音频讲解提交，也接受课程允许的MP4录屏；表达清晰，能解释关键判断，不强制新增视频专用任务。','音频或视频实际内容与教师记录'),
item('独立首判与依据',14,'digital','在无AI环节独立记录责任假设与依据；强调待核边界，不要求在证据不足时认定主责。','独立首判原答及封签'),
item('门槛资质',10,'knowledge','五题每题2分，最近一次完整正式作答；未答待评，3/5控制AI，不替代专业质量评价。','完整小测及版本'),
item('个人兼听拼图完整性',10,'engineering','本人对五方线索交叉核对，形成经过链和待核链；不将单方叙述直接写成因果定论。','关联线索及经过链待核链'),
item('审慎归责与工程伦理',6,'values','对证据不足和责任边界有明确说明，对道路使用者保持审慎；取消同伴协作评分。','本人首判反思及资料引用')]),
dict(id=3,title='智行合一',weight=15,flow='ADAS门槛 → 独立调研与导图制作 → 思维导图及引用材料 → 个人呈卷与回顾',items=[
item('ADAS组成与功能综述',14,'knowledge','感知、决策、执行分层清楚，主要模块和辅助驾驶边界正确。','思维导图及说明'),
item('车企技术动态比较',12,'knowledge','比较国内主流车企路线，注明资料日期和出处；信息过时需说明适用范围。','导图对照分支及引用'),
item('单一功能原理与算法',16,'engineering','选定功能说明原理、核心算法、技术路线及工况边界，避免空泛罗列。','功能深描分支与资料'),
item('导图结构与引用',10,'digital','导图层次完整，细节图与网址、报告、文献可追溯；不要求系统自动识图或判断图片语义。','原导图和参考资料'),
item('前沿拓展与个人解释',8,'engineering','结合课堂开展调研并回应质询；书面解释或答辩记录均可，缺证据待评。','反思与教师观察记录'),
item('门槛资质',10,'knowledge','现行五题每题2分；最近一次完整正式作答。无打坐任务，不套用其他卷的静思计分。','ADAS五题原答'),
item('依据边界来源辨析',12,'digital','在导图、调研说明或参考材料中核查宣传依据、适用边界与来源；不要求已取消的三阶独立操作页面。','导图或说明中的三类核查'),
item('证据组织与结构关联',8,'engineering','将宣传核查、功能原理与证据来源组织成完整导图分支；不按旧照妖镜游戏命中率计分。','本人导图及来源索引'),
item('科技伦理与驾驶责任',10,'values','区分驾驶辅助与自动驾驶，说明驾驶人责任及误导性宣传风险；需观点原文佐证。','个人伦理分析与引用')]),
dict(id=4,title='把脉通衢',weight=15,flow='规范完整阅读 → 资质测试 → 交叉口选点与标准清单 → 综合隐患及机理分析 → 整改处方与图文报告',items=[
item('交叉口位置与规范依据',10,'knowledge','明确重庆主城区信号交叉口及方向，核对标准名称、编号、版本和适用条件。','位置记录与标准清单'),
item('综合安全隐患梳理',14,'engineering','在同一综合分析中覆盖类型、交角、标志标线、渠化、控制、视距与照明；缺少现场数据须注明待核。','综合分析与调查资料'),
item('隐患知识规范关联',14,'knowledge','每项重点隐患对应课程知识与可核条款；允许在综合文本和报告中表达，不恢复三栏强制界面。','条款引用及原文定位'),
item('事故诱发机理解释',12,'engineering','解释隐患、交通冲突和事故风险之间的链条，区分实测与推断。','分析原文与佐证'),
item('图文报告与整改处方',10,'engineering','报告图文清楚，措施回指隐患、实施主体及复核办法；沿用现项目无字数要求。','报告原文和处方'),
item('门槛资质',10,'knowledge','五题每题2分，采用最近一次完整正式作答；答错计对应题0分。','五题完整正式作答'),
item('规范完整阅读',2,'knowledge','完整阅读《公路项目安全性评价规范》（JTG B05—2015）并在平台确认；累计有效阅读不足5分钟或未确认，本项记0分，扣除2分。','阅读版本、累计有效时长、完成确认'),
item('个人独立诊断',12,'digital','以本人选点和调查证据形成判断；不按小组不可互换、同伴评分或文本雷同直接扣分。','本人选点调查与分析版本'),
item('分析到处方的过程完整性',10,'engineering','位置、标准、综合分析与处方相互对应，能够追溯修正；不恢复图钉或望闻问切切换。','现行表单与过程快照'),
item('规范查证诚信',6,'values','条文有真实出处、版本与适用条件；AI辅助需核对，未获原文应标待核，不编造条号。','规范定位及AI使用说明')]),
dict(id=5,title='鉴往知来',weight=20,flow='案前预判 → 21表验图绘卷 → 线索串联 → 表13拨雾 → 定案复盘',items=[
item('四项指标与21表分类',14,'knowledge','理解事故次数、死亡、受伤、直接财损及单位，区分快报全项、总量子集与各维度。','原表核验及分类说明'),
item('Excel制表绘图',12,'digital','本人制作并上传图表，图题、轴、单位和来源规范；不把合计与下级重复绘入，不以程序图冒称Excel。','本人图表作品及原表定位'),
item('跨表证据与相关分析',14,'engineering','串联不同维度并说明统计总体、范围和限制；边际表不能证明个案重合或因果。','案板连线及独立推论'),
item('规律机理与改善建议',12,'engineering','结合数据与课堂提出有边界的规律解释、调查计划和改善措施，不强求不受证据支持的因果结论。','定案反思与建议'),
item('数据陷阱识别',8,'knowledge','核对快报全项、百分数换算和子集分母，小计不重复相加；以原表格证据评分。','验卷原答及修正'),
item('独立预判与假设驱动',14,'digital','先独立记录主因假设并封存再验图，复盘与原判对照；不按用满5分钟或AI调用多少评分。','初判封存与复盘时间顺序'),
item('门槛资质',10,'knowledge','五题每题2分，采用最近一次完整正式记录；未答待评，答错计对应题0分。','门槛题原答与版本'),
item('跨表推理与同比反算',8,'engineering','保留独立推理及表13四指标2024基数验算；核对正负号、分母和0.5%相对误差边界。','表13输入与核验及推论'),
item('过程与来源留痕',8,'digital','预判、验卷、图表、串联、验算和复盘可查；缺采集或无法读取的证据待评，不自动满分。','完整个人卷宗')]),
dict(id=6,title='审患护安',weight=20,flow='独立审计令 → 无AI首判 → 本人四色取证 → 学习通查规 → 三方听证 → 四档裁决 → 30秒肃穆与独立结语',items=[
item('独立身份与审计背景',10,'knowledge','明确第三方身份、华村立交背景、阶段与审计范围，区别I匝道事故线索和F匝道教学情境。','审计令与背景个人分析'),
item('四色取证与风险清单',14,'engineering','本人核对全部四色资料，列出位置、问题、风险依据与初步措施；缺失报告和设计说明明确待核。','四色取证及随关原答'),
item('规范引用与听证质证',12,'knowledge','核对规范原文、版本、条号和适用条件；学习通本人完成确认不等于已核实原文。','外部查证摘录与个人听证回应'),
item('四档裁决与边界辨析',12,'engineering','以证据说明A/B/C/D选择，识别护栏等设施的适用条件；不预设唯一档位，不把角色脚本当事实。','裁决原文与证据索引'),
item('三类整改与智慧设施',12,'engineering','三项措施对应不同典型问题，说明工程或管理方案、智慧设施适用性、责任与复核；不强行堆砌设备。','三项整改与决策依据'),
item('无AI独立首判',12,'digital','本人独立写出优先排查对象、依据和待核资料并封签；不要求与参考结论一致才给分。','首判原答与封签'),
item('个人四色取证完整性',8,'engineering','由本人查完四色材料并保留引用和核对记录；取消分色分工、组间轮值和搭便车计分。','四色材料引用与核对记录'),
item('门槛资质',10,'knowledge','五题每题2分；将原8分修正为10分，取证项10分调为8分，使本板块保持40分。','五题原答及版本'),
item('生命判决书与职业责任',10,'values','完成30秒肃穆后独立结语，结合本人裁决说明生命至上与零死亡愿景；依据原文，不按套话检测推定AI代写。','肃穆完成与个人生命判决书')])]
for ch in chapters:
    for i,it in enumerate(ch['items']):
        it['id']=f'c{ch["id"]}-{i+1:02}'
        it['block']='work' if i<5 else 'process'
    assert sum(x['max'] for x in ch['items'][:5])==60
    assert sum(x['max'] for x in ch['items'][5:])==40
schema=dict(version=VERSION,weights=dict((r,w) for r,_,w in ROLES),dimensions=[dict(id=k,label=l,weight=w) for k,l,w in DIMS],chapters=chapters)
(OUT/'assessment-rubric.json').write_text(json.dumps(schema,ensure_ascii=False,indent=2),encoding='utf-8')

doc=Document()
sec=doc.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7)
sec.top_margin=Cm(1.8);sec.bottom_margin=Cm(1.7);sec.left_margin=Cm(2);sec.right_margin=Cm(2)
for name in ['Normal','Title','Heading 1','Heading 2','Heading 3']:
    style=doc.styles[name];style.font.name='宋体';style.font.color.rgb=RGBColor(0,0,0)
    style.element.get_or_add_rPr().append(OxmlElement('w:rFonts'))
    style.element.rPr.rFonts.set(qn('w:eastAsia'),'宋体')
doc.styles['Normal'].font.size=Pt(10.5)
doc.styles['Normal'].paragraph_format.line_spacing=1.2
doc.styles['Normal'].paragraph_format.space_after=Pt(7)
doc.styles['Title'].font.size=Pt(23)
doc.styles['Heading 1'].font.size=Pt(16)
doc.styles['Heading 2'].font.size=Pt(12)
for n in ['Heading 1','Heading 2']:doc.styles[n].paragraph_format.space_before=Pt(12)

def p(text,style=None):return doc.add_paragraph(text,style)
def h(text):doc.add_heading(text,1)
def table(head,rows,widths):
    t=doc.add_table(rows=1,cols=len(head));t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
    for i,w in enumerate(widths):t.columns[i].width=Cm(w)
    for cell,text in zip(t.rows[0].cells,head):cell.text=text
    rep=OxmlElement('w:tblHeader');t.rows[0]._tr.get_or_add_trPr().append(rep)
    for row in rows:
        for cell,text in zip(t.add_row().cells,row):cell.text=str(text)
    borders=OxmlElement('w:tblBorders')
    for edge in ['top','left','bottom','right','insideH','insideV']:
        b=OxmlElement('w:'+edge);b.set(qn('w:val'),'single');b.set(qn('w:sz'),'4');b.set(qn('w:color'),'D9D9D9');borders.append(b)
    t._tbl.tblPr.append(borders)
    for ri,row in enumerate(t.rows):
        trPr=row._tr.get_or_add_trPr();trPr.append(OxmlElement('w:cantSplit'))
        for ci,cell in enumerate(row.cells):
            cell.width=Cm(widths[ci]);cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
            tcPr=cell._tc.get_or_add_tcPr();mar=OxmlElement('w:tcMar')
            for side in ['top','bottom','left','right']:
                el=OxmlElement('w:'+side);el.set(qn('w:w'),'80');el.set(qn('w:type'),'dxa');mar.append(el)
            tcPr.append(mar)
            shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'D9E5EF' if ri==0 else ('F5F7F9' if ri%2==0 else 'FFFFFF'));tcPr.append(shade)
            for para in cell.paragraphs:
                para.paragraph_format.space_after=Pt(3);para.paragraph_format.space_before=Pt(2);para.paragraph_format.line_spacing=1.08
                if ci==1 and len(head)==4:para.alignment=WD_ALIGN_PARAGRAPH.CENTER
                for run in para.runs:run.font.size=Pt(9.3);run.bold=ri==0
    p('')
    return t
def page():doc.add_page_break()

doc.add_heading('道安天命人六关学生评分量表',0)
p('四维四方数字画像 项目适配修订版')
p('版本 2026年12月20日  适用对象 个人独立闯关课程')
p('本文件规定六关个人成果评价、过程证据核验和数字画像生成办法。采用AI评40%、教师评30%、行业评15%、自评15%，取消同伴互评。六关内容指标、作品与过程两类观察点、关卡权重和发展性反馈沿用客户框架，并与现行项目交互和资料边界衔接。')
h('一 评价主体与计分口径')
table(['评价主体','权重','计分依据与职责'],[(l,f'{w}%',{'ai':'对过程与人机边界40分指标按证据评分，归一到100分；缺证据待评。','teacher':'对作品质量60分逐项评分，归一到100分，提供专业反馈。','industry':'对同一作品60分量表独立评价工程适用性，不覆盖教师记录。','self':'对作品60分逐项自评并写依据和反思，首次正式提交后锁定。'}[r]) for r,l,w in ROLES],[2.6,1.5,12.9])
p('单关总评＝AI主体分×40%＋教师主体分×30%＋行业主体分×15%＋自评主体分×15%。四方均以百分制参与加权，任一方缺项时单关总评保持待评，不将缺项记0分，也不按已完成主体重新分配权重。')
p('每关指标仍合计100分，其中作品60分由教师、行业导师、本人分别独立评，过程40分由AI依据可核证据评。作品主体分＝本主体作品实得分÷60×100；AI主体分＝过程实得分÷40×100。60与40是量表板块分值，40/30/15/15是主体合成权重，不重复相乘。')
p('六关总评＝卷一×15%＋卷二×15%＋卷三×15%＋卷四×15%＋卷五×20%＋卷六×20%；六关未齐时显示已评覆盖率及待评卷次，不按剩余卷次重算。计算保留原精度，最终展示四舍五入至1位小数。')

page();h('二 评分实施与证据边界')
table(['通用档位','指标得分比例','证据判断'],[['充分达成','100%','要素齐全、依据可复核、解释与边界明确。'],['基本达成','80%','主要要求满足，有少量不影响核心判断的缺项。'],['部分达成','60%','有有效证据，但关键要素或关联解释不足。'],['明显不足','30%','仅有零散成果，关键依据或方法明显不足。'],['证实未达成','0%','已查阅完整成果并确认该项未完成或错误；须写明依据。'],['待评价','不计分','未提供、未采集、无法读取或尚未核验；不可用0分代替。']],[2.5,2.5,12])
p('教师与行业导师可在0至该指标满分内按实际质量细化给分，必须保留证据与理由；AI同样需要逐项证据。门槛五题按每题2分计，不套用通用档位。采用最近一次完整正式作答，演示、跳过与未完成作答不能生成正式分数。')
p('每项证据分为课程原件、个人过程原答、成果作品、AI协作核查记录、真人评语与自评五类。五类证据不再称五元评价主体；评价主体统一为AI、教师、行业导师与本人四方。')
p('打坐完成后允许提前封签，不要求满5分钟；卷三不增设打坐任务。卷四新增《公路项目安全性评价规范》（JTG B05—2015）完整阅读任务：平台累计有效阅读少于5分钟或未确认完整阅读，卷四过程项扣2分；该阅读任务不替代五题门槛资质。卷六30秒肃穆保留。其他停留时长、调用次数、文本相似或AI检测结果只作核查线索，不能单独决定职业素养、违规或真实性得分。未使用AI不扣分，确认违规须保留人工核实证据。')
p('成果提交与关卡解锁、摘箍条件沿用项目现行学习规则；评价异步进行，不退回锁关，不以低分阻断进度。A至E为教学反馈等级，E不自动触发重修。自评可在成果提交后补填，首次正式提交即锁定并绑定成果版本；既有呈卷反思不覆盖。')
table(['等级','分数范围','发展性反馈'],[['A','90≤分数≤100','卓越 继续深化证据与迁移'],['B','80≤分数＜90','优良 巩固关键方法'],['C','70≤分数＜80','合格 补强薄弱环节'],['D','60≤分数＜70','待改进 开展针对性练习'],['E','0≤分数＜60','需支持 教师指导与补充学习']],[1.6,4.2,11.2])

for ch in chapters:
    page();h(f'三 卷{["","一","二","三","四","五","六"][ch["id"]]} {ch["title"]}评分细则')
    p(f'关卡权重 {ch["weight"]}%    作品60分    过程40分')
    p('现行流程 '+ch['flow'])
    table(['板块与指标','满分','评分观察点','证据定位'],[[('作品 ' if it['block']=='work' else '过程 ')+it['title'],it['max'],it['criterion'],it['evidence']] for it in ch['items']],[3.4,1.0,8.5,4.1])
    p('作品由教师、行业导师、本人各自独立评分；过程由AI按证据评价。每项同时映射一个主维度，具体映射见后文。缺项待评，已有历史成果不追溯补算；首次使用本版评价须显式建立新的评价记录。')

page();h('四 四维四方数字画像')
table(['维度','画像权重','定义与观察范围'],[[l,str(w)+'%',{'knowledge':'交通安全理论、统计指标、规范及技术边界，取六关标为本维度的指标。','engineering':'证据分析、跨表推论、隐患机理、整改设计与裁决取舍。','digital':'数字工具使用、AI核查、独立预判、来源管理与过程留痕。','values':'审慎归责、驾驶责任、查证诚信、生命至上与职业承诺。'}[k]] for k,l,w in DIMS],[2.5,2,12.5])
p('单项归一得分＝单项实得分÷单项满分×100。同一维度内，按关卡权重×单项满分归一汇总各主体所负责项目；形成该维度的四方分数，再按40/30/15/15合成。每项只归入一个主维度，避免重复计分。')
p('某维度若在某主体负责板块中无对应指标，可在该维度内对实际适用主体按原权重归一，记录适用主体与分母；但凡适用主体有未评指标，该维度保持待评，并显示已评覆盖率。不得把缺少某方评分当作不适用。维度只展示已完整核定的结果，不用部分证据外推全部能力。')
p('画像综合观察指数＝知识掌握×25%＋工程能力×30%＋数字素养×25%＋价值认同×20%。它用于反馈能力结构，与按六关权重计算的课程总评并列呈现，不能互相替代或重复加入课程总评。四维不齐时指数待评。')
table(['卷次','作品指标主维度顺序','过程指标主维度顺序'],[[str(ch['id']),'、'.join(dict((k,l) for k,l,_ in DIMS)[it['dimension']] for it in ch['items'][:5]),'、'.join(dict((k,l) for k,l,_ in DIMS)[it['dimension']] for it in ch['items'][5:])] for ch in chapters],[1.2,8.0,7.8])
p('每维展示得分或待评、适用评价主体、证据编号、评价时间、量表版本和覆盖率。原平台四维能力星盘改用本表四维名称；研学、思辨、心力等游戏修为保持独立，不改名继承旧分。')

page();h('五 成长反馈与实施安排')
table(['成长标签','达成依据','展示限制'],[['见习洞察者','卷一二完成且相应评价完整、四维达到70分。','未评时显示待核，不由完成标记推定能力达标。'],['识因者','卷二人因分析主体合成项目比例达到80%。','依据指标评分，不要求同伴评分。'],['辨伪者','卷三门槛通过，依据边界来源及科技伦理指标达到80%。','用导图和引用记录，不恢复旧三阶闯关。'],['诊断者','卷四综合隐患规范关联和报告指标达到70%。','综合文本有效，不要求旧三栏和图钉。'],['独判者','卷五六独立预判过程项达到80%，证据足以核验本人判断。','不凭模型推断AI代写，缺证据待核。'],['守护者','六关总评≥90且生命判决书指标≥90%，评价完整。','发展性称号，不代替原有自动摘箍条件。']],[2.2,9.3,5.5])
p('画像样例不填入虚构学生成绩。展示样式为“知识掌握 待评；证据 译云核对与ADAS导图；主体 AI、教师、行业、本人；建议 补充规范版本定位”。实际评语必须能回指已评分指标，不能从时长或调用次数直接得出价值判断。')
p('班级画像只统计本班、本量表版本且具有有效证据的个人记录，显示样本量、覆盖率与缺项。共性盲区可包括快报全项混淆、规范依据不足和跨表因果过度推断；不能把模型推测的答案雷同直接列为已确认违规。')
doc.add_heading('实施顺序与版本管理',2)
p('先发布本修订文档，再在平台配置六关量表、四方权重和四维映射。学生查看量表及提交自评；教师和行业导师按本人席位逐项评分；AI使用已采集且可读的过程证据评分，完成后归档并保留来源。')
p('历史成果只读保留，不静默迁移旧20/60/20分数，不给历史试跑班补算正式成绩。需要按本版评价时，由教师显式建立该成果的新评价版本；未配置或未授权的班级继续显示待配置。新评价记录使用本版权重和指标，不覆盖旧评阅。')
p('平台当前为浏览器存档原型：同源保存成果及评阅，同源不同设备不互通；本地与阿里云代理均可提供DeepSeek AI评价，Key仅由服务端保存。未提供附件正文、外部规范原文或现场数据时，不声称AI已阅读和核实。后端正式身份权限、可信日志、统一收件与多用户数据服务仍需后续建设。')
p('修订要点 已取消同伴互评与小组贡献；主体权重按用户确认为40/30/15/15；卷四增加国标规范完整阅读2分任务，累计有效阅读不足5分钟或未确认即扣2分；卷四五题门槛仍为10分，个人独立诊断调整为12分以保持过程板块40分；卷六五题统一10分；四维映射、缺项规则、版本留痕与评分进度分离统一执行。')

doc.core_properties.title='道安天命人六关学生评分量表与四维四方数字画像'
doc.core_properties.subject='项目适配修订版 取消同伴互评'
doc.core_properties.author='道安天命人课程项目'
for node in [doc.styles.element, doc.element]:
    for border in list(node.iter(qn('w:pBdr'))):
        border.getparent().remove(border)
path=ROOT.parent/'道安天命人六关评分量表与四维四方数字画像_项目适配修订版_v3.docx'
doc.save(path)
print(path)
