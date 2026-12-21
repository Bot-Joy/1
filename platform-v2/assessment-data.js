(function(g){g.DAOAN_ASSESSMENT={
  "version": "customer-20261221-v3",
  "weights": {
    "ai": 40,
    "teacher": 30,
    "industry": 15,
    "self": 15
  },
  "dimensions": [
    {
      "id": "knowledge",
      "label": "知识掌握",
      "weight": 25
    },
    {
      "id": "engineering",
      "label": "工程能力",
      "weight": 30
    },
    {
      "id": "digital",
      "label": "数字素养",
      "weight": 25
    },
    {
      "id": "values",
      "label": "价值认同",
      "weight": 20
    }
  ],
  "chapters": [
    {
      "id": 1,
      "title": "五洲观澜",
      "weight": 15,
      "flow": "译云与归一 → 独立打坐与封签 → 个人散云拼图 → 报告与自评反思 → 呈卷",
      "items": [
        {
          "title": "数据翻译与指标提炼",
          "max": 12,
          "dimension": "knowledge",
          "criterion": "数字、年份、术语与原报告逐项核对，保留核对痕迹；只粘贴译文无核对不得满分。",
          "evidence": "原报告页码及译云核对记录",
          "id": "c1-01",
          "block": "work"
        },
        {
          "title": "统计口径统一",
          "max": 12,
          "dimension": "knowledge",
          "criterion": "正确换算每10万人死亡率，说明统计范围、时间窗和分母；不混用绝对数与相对率。",
          "evidence": "归一记录及换算过程",
          "id": "c1-02",
          "block": "work"
        },
        {
          "title": "中国数据对比与趋势归因",
          "max": 12,
          "dimension": "engineering",
          "criterion": "补充有出处的中国对照，说明可比性与趋势；缺少可比数据时列明缺项，不编造。",
          "evidence": "国内外对比图及分析原文",
          "id": "c1-03",
          "block": "work"
        },
        {
          "title": "分析报告与图表",
          "max": 12,
          "dimension": "engineering",
          "criterion": "保留客户提出的2000字及图文要求作为作品质量观察点；以报告正文和原图核对，不按文件名推断达标，也不新增上传字数硬门槛。",
          "evidence": "报告正文及图题单位来源",
          "id": "c1-04",
          "block": "work"
        },
        {
          "title": "个人表达与回应质询",
          "max": 12,
          "dimension": "values",
          "criterion": "能解释数据选择、分析局限和生命安全意义；接受书面回应或教师记录，缺答辩证据待评。",
          "evidence": "报告反思或教师答辩记录",
          "id": "c1-05",
          "block": "work"
        },
        {
          "title": "独立打坐判断",
          "max": 12,
          "dimension": "digital",
          "criterion": "本人写出国家特点、成因与最高风险国家预判并封签；评价依据质量和先后顺序，不以满5分钟给分，不凭文风认定AI代写。",
          "evidence": "封签原答及前后时间记录",
          "id": "c1-06",
          "block": "process"
        },
        {
          "title": "门槛资质",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "五题每题2分；采用最近一次完整正式作答记录，未作答待评，答错为该题0分；3/5仅控制AI启用。",
          "evidence": "五题完整原答与题目版本",
          "id": "c1-07",
          "block": "process"
        },
        {
          "title": "AI协作与来源核查",
          "max": 8,
          "dimension": "digital",
          "criterion": "使用AI时声明用途并核对输出；未使用AI但独立完成、来源清楚同样可得满分，不按调用次数加减分。",
          "evidence": "AI使用或未使用声明及核查证据",
          "id": "c1-08",
          "block": "process"
        },
        {
          "title": "个人拼图与多国比较",
          "max": 10,
          "dimension": "engineering",
          "criterion": "本人完成散云拼图与跨国对照，说明关键差异和证据边界；取消组内贡献及全班协作计分。",
          "evidence": "个人拼图存档与对照说明",
          "id": "c1-09",
          "block": "process"
        }
      ]
    },
    {
      "id": 2,
      "title": "守望归途",
      "weight": 15,
      "flow": "四类线索 → 五方兼听 → 无AI独立首判 → 三维人因分析 → PPT与讲解成果",
      "items": [
        {
          "title": "案例事实与五方证据链",
          "max": 12,
          "dimension": "engineering",
          "criterion": "五方视角完整，时间、地点、环境与材料一致；区分可核事实、口述与待核事项。",
          "evidence": "线索决策和五方关联记录",
          "id": "c2-01",
          "block": "work"
        },
        {
          "title": "生理心理行为分析",
          "max": 14,
          "dimension": "knowledge",
          "criterion": "分别分析驾驶员、骑乘者与行人的生理、心理和行为因素，以材料支撑，观察与假设分开。",
          "evidence": "三类人员综合分析或矩阵",
          "id": "c2-02",
          "block": "work"
        },
        {
          "title": "人车路管改善对策",
          "max": 14,
          "dimension": "engineering",
          "criterion": "措施回应证据与事故机理，说明实施对象、主体、可行性与复核方式。",
          "evidence": "PPT对策及讲解",
          "id": "c2-03",
          "block": "work"
        },
        {
          "title": "PPT结构与图表",
          "max": 10,
          "dimension": "engineering",
          "criterion": "保留15页作为作品质量参考，重点核对结构、图表与来源；不以页数替代内容质量或新增关卡锁。",
          "evidence": "实际PPT页内容",
          "id": "c2-04",
          "block": "work"
        },
        {
          "title": "成果讲解与表达",
          "max": 10,
          "dimension": "values",
          "criterion": "按项目现有音频讲解提交，也接受课程允许的MP4录屏；表达清晰，能解释关键判断，不强制新增视频专用任务。",
          "evidence": "音频或视频实际内容与教师记录",
          "id": "c2-05",
          "block": "work"
        },
        {
          "title": "独立首判与依据",
          "max": 14,
          "dimension": "digital",
          "criterion": "在无AI环节独立记录责任假设与依据；强调待核边界，不要求在证据不足时认定主责。",
          "evidence": "独立首判原答及封签",
          "id": "c2-06",
          "block": "process"
        },
        {
          "title": "门槛资质",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "五题每题2分，最近一次完整正式作答；未答待评，3/5控制AI，不替代专业质量评价。",
          "evidence": "完整小测及版本",
          "id": "c2-07",
          "block": "process"
        },
        {
          "title": "个人兼听拼图完整性",
          "max": 10,
          "dimension": "engineering",
          "criterion": "本人对五方线索交叉核对，形成经过链和待核链；不将单方叙述直接写成因果定论。",
          "evidence": "关联线索及经过链待核链",
          "id": "c2-08",
          "block": "process"
        },
        {
          "title": "审慎归责与工程伦理",
          "max": 6,
          "dimension": "values",
          "criterion": "对证据不足和责任边界有明确说明，对道路使用者保持审慎；取消同伴协作评分。",
          "evidence": "本人首判反思及资料引用",
          "id": "c2-09",
          "block": "process"
        }
      ]
    },
    {
      "id": 3,
      "title": "智行合一",
      "weight": 15,
      "flow": "ADAS门槛 → 独立调研与导图制作 → 思维导图及引用材料 → 个人呈卷与回顾",
      "items": [
        {
          "title": "ADAS组成与功能综述",
          "max": 14,
          "dimension": "knowledge",
          "criterion": "感知、决策、执行分层清楚，主要模块和辅助驾驶边界正确。",
          "evidence": "思维导图及说明",
          "id": "c3-01",
          "block": "work"
        },
        {
          "title": "车企技术动态比较",
          "max": 12,
          "dimension": "knowledge",
          "criterion": "比较国内主流车企路线，注明资料日期和出处；信息过时需说明适用范围。",
          "evidence": "导图对照分支及引用",
          "id": "c3-02",
          "block": "work"
        },
        {
          "title": "单一功能原理与算法",
          "max": 16,
          "dimension": "engineering",
          "criterion": "选定功能说明原理、核心算法、技术路线及工况边界，避免空泛罗列。",
          "evidence": "功能深描分支与资料",
          "id": "c3-03",
          "block": "work"
        },
        {
          "title": "导图结构与引用",
          "max": 10,
          "dimension": "digital",
          "criterion": "导图层次完整，细节图与网址、报告、文献可追溯；不要求系统自动识图或判断图片语义。",
          "evidence": "原导图和参考资料",
          "id": "c3-04",
          "block": "work"
        },
        {
          "title": "前沿拓展与个人解释",
          "max": 8,
          "dimension": "engineering",
          "criterion": "结合课堂开展调研并回应质询；书面解释或答辩记录均可，缺证据待评。",
          "evidence": "反思与教师观察记录",
          "id": "c3-05",
          "block": "work"
        },
        {
          "title": "门槛资质",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "现行五题每题2分；最近一次完整正式作答。无打坐任务，不套用其他卷的静思计分。",
          "evidence": "ADAS五题原答",
          "id": "c3-06",
          "block": "process"
        },
        {
          "title": "依据边界来源辨析",
          "max": 12,
          "dimension": "digital",
          "criterion": "在导图、调研说明或参考材料中核查宣传依据、适用边界与来源；不要求已取消的三阶独立操作页面。",
          "evidence": "导图或说明中的三类核查",
          "id": "c3-07",
          "block": "process"
        },
        {
          "title": "证据组织与结构关联",
          "max": 8,
          "dimension": "engineering",
          "criterion": "将宣传核查、功能原理与证据来源组织成完整导图分支；不按旧照妖镜游戏命中率计分。",
          "evidence": "本人导图及来源索引",
          "id": "c3-08",
          "block": "process"
        },
        {
          "title": "科技伦理与驾驶责任",
          "max": 10,
          "dimension": "values",
          "criterion": "区分驾驶辅助与自动驾驶，说明驾驶人责任及误导性宣传风险；需观点原文佐证。",
          "evidence": "个人伦理分析与引用",
          "id": "c3-09",
          "block": "process"
        }
      ]
    },
    {
      "id": 4,
      "title": "把脉通衢",
      "weight": 15,
      "flow": "规范完整阅读 → 资质测试 → 交叉口选点与标准清单 → 综合隐患及机理分析 → 整改处方与图文报告",
      "items": [
        {
          "title": "交叉口位置与规范依据",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "明确重庆主城区信号交叉口及方向，核对标准名称、编号、版本和适用条件。",
          "evidence": "位置记录与标准清单",
          "id": "c4-01",
          "block": "work"
        },
        {
          "title": "综合安全隐患梳理",
          "max": 14,
          "dimension": "engineering",
          "criterion": "在同一综合分析中覆盖类型、交角、标志标线、渠化、控制、视距与照明；缺少现场数据须注明待核。",
          "evidence": "综合分析与调查资料",
          "id": "c4-02",
          "block": "work"
        },
        {
          "title": "隐患知识规范关联",
          "max": 14,
          "dimension": "knowledge",
          "criterion": "每项重点隐患对应课程知识与可核条款；允许在综合文本和报告中表达，不恢复三栏强制界面。",
          "evidence": "条款引用及原文定位",
          "id": "c4-03",
          "block": "work"
        },
        {
          "title": "事故诱发机理解释",
          "max": 12,
          "dimension": "engineering",
          "criterion": "解释隐患、交通冲突和事故风险之间的链条，区分实测与推断。",
          "evidence": "分析原文与佐证",
          "id": "c4-04",
          "block": "work"
        },
        {
          "title": "图文报告与整改处方",
          "max": 10,
          "dimension": "engineering",
          "criterion": "报告图文清楚，措施回指隐患、实施主体及复核办法；沿用现项目无字数要求。",
          "evidence": "报告原文和处方",
          "id": "c4-05",
          "block": "work"
        },
        {
          "title": "门槛资质",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "五题每题2分，采用最近一次完整正式作答；答错计对应题0分。",
          "evidence": "五题完整正式作答",
          "id": "c4-06",
          "block": "process"
        },
        {
          "title": "规范完整阅读",
          "max": 2,
          "dimension": "knowledge",
          "criterion": "完整阅读《公路项目安全性评价规范》（JTG B05—2015）并在平台确认；累计有效阅读不足5分钟或未确认，本项记0分，扣除2分。",
          "evidence": "阅读版本、累计有效时长、完成确认",
          "id": "c4-07",
          "block": "process"
        },
        {
          "title": "个人独立诊断",
          "max": 12,
          "dimension": "digital",
          "criterion": "以本人选点和调查证据形成判断；不按小组不可互换、同伴评分或文本雷同直接扣分。",
          "evidence": "本人选点调查与分析版本",
          "id": "c4-08",
          "block": "process"
        },
        {
          "title": "分析到处方的过程完整性",
          "max": 10,
          "dimension": "engineering",
          "criterion": "位置、标准、综合分析与处方相互对应，能够追溯修正；不恢复图钉或望闻问切切换。",
          "evidence": "现行表单与过程快照",
          "id": "c4-09",
          "block": "process"
        },
        {
          "title": "规范查证诚信",
          "max": 6,
          "dimension": "values",
          "criterion": "条文有真实出处、版本与适用条件；AI辅助需核对，未获原文应标待核，不编造条号。",
          "evidence": "规范定位及AI使用说明",
          "id": "c4-10",
          "block": "process"
        }
      ]
    },
    {
      "id": 5,
      "title": "鉴往知来",
      "weight": 20,
      "flow": "案前预判 → 21表验图绘卷 → 线索串联 → 表13拨雾 → 定案复盘",
      "items": [
        {
          "title": "四项指标与21表分类",
          "max": 14,
          "dimension": "knowledge",
          "criterion": "理解事故次数、死亡、受伤、直接财损及单位，区分快报全项、总量子集与各维度。",
          "evidence": "原表核验及分类说明",
          "id": "c5-01",
          "block": "work"
        },
        {
          "title": "Excel制表绘图",
          "max": 12,
          "dimension": "digital",
          "criterion": "本人制作并上传图表，图题、轴、单位和来源规范；不把合计与下级重复绘入，不以程序图冒称Excel。",
          "evidence": "本人图表作品及原表定位",
          "id": "c5-02",
          "block": "work"
        },
        {
          "title": "跨表证据与相关分析",
          "max": 14,
          "dimension": "engineering",
          "criterion": "串联不同维度并说明统计总体、范围和限制；边际表不能证明个案重合或因果。",
          "evidence": "案板连线及独立推论",
          "id": "c5-03",
          "block": "work"
        },
        {
          "title": "规律机理与改善建议",
          "max": 12,
          "dimension": "engineering",
          "criterion": "结合数据与课堂提出有边界的规律解释、调查计划和改善措施，不强求不受证据支持的因果结论。",
          "evidence": "定案反思与建议",
          "id": "c5-04",
          "block": "work"
        },
        {
          "title": "数据陷阱识别",
          "max": 8,
          "dimension": "knowledge",
          "criterion": "核对快报全项、百分数换算和子集分母，小计不重复相加；以原表格证据评分。",
          "evidence": "验卷原答及修正",
          "id": "c5-05",
          "block": "work"
        },
        {
          "title": "独立预判与假设驱动",
          "max": 14,
          "dimension": "digital",
          "criterion": "先独立记录主因假设并封存再验图，复盘与原判对照；不按用满5分钟或AI调用多少评分。",
          "evidence": "初判封存与复盘时间顺序",
          "id": "c5-06",
          "block": "process"
        },
        {
          "title": "门槛资质",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "五题每题2分，采用最近一次完整正式记录；未答待评，答错计对应题0分。",
          "evidence": "门槛题原答与版本",
          "id": "c5-07",
          "block": "process"
        },
        {
          "title": "跨表推理与同比反算",
          "max": 8,
          "dimension": "engineering",
          "criterion": "保留独立推理及表13四指标2024基数验算；核对正负号、分母和0.5%相对误差边界。",
          "evidence": "表13输入与核验及推论",
          "id": "c5-08",
          "block": "process"
        },
        {
          "title": "过程与来源留痕",
          "max": 8,
          "dimension": "digital",
          "criterion": "预判、验卷、图表、串联、验算和复盘可查；缺采集或无法读取的证据待评，不自动满分。",
          "evidence": "完整个人卷宗",
          "id": "c5-09",
          "block": "process"
        }
      ]
    },
    {
      "id": 6,
      "title": "审患护安",
      "weight": 20,
      "flow": "独立审计令 → 无AI首判 → 本人四色取证 → 学习通查规 → 三方听证 → 四档裁决 → 30秒肃穆与独立结语",
      "items": [
        {
          "title": "独立身份与审计背景",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "明确第三方身份、华村立交背景、阶段与审计范围，区别I匝道事故线索和F匝道教学情境。",
          "evidence": "审计令与背景个人分析",
          "id": "c6-01",
          "block": "work"
        },
        {
          "title": "四色取证与风险清单",
          "max": 14,
          "dimension": "engineering",
          "criterion": "本人核对全部四色资料，列出位置、问题、风险依据与初步措施；缺失报告和设计说明明确待核。",
          "evidence": "四色取证及随关原答",
          "id": "c6-02",
          "block": "work"
        },
        {
          "title": "规范引用与听证质证",
          "max": 12,
          "dimension": "knowledge",
          "criterion": "核对规范原文、版本、条号和适用条件；学习通本人完成确认不等于已核实原文。",
          "evidence": "外部查证摘录与个人听证回应",
          "id": "c6-03",
          "block": "work"
        },
        {
          "title": "四档裁决与边界辨析",
          "max": 12,
          "dimension": "engineering",
          "criterion": "以证据说明A/B/C/D选择，识别护栏等设施的适用条件；不预设唯一档位，不把角色脚本当事实。",
          "evidence": "裁决原文与证据索引",
          "id": "c6-04",
          "block": "work"
        },
        {
          "title": "三类整改与智慧设施",
          "max": 12,
          "dimension": "engineering",
          "criterion": "三项措施对应不同典型问题，说明工程或管理方案、智慧设施适用性、责任与复核；不强行堆砌设备。",
          "evidence": "三项整改与决策依据",
          "id": "c6-05",
          "block": "work"
        },
        {
          "title": "无AI独立首判",
          "max": 12,
          "dimension": "digital",
          "criterion": "本人独立写出优先排查对象、依据和待核资料并封签；不要求与参考结论一致才给分。",
          "evidence": "首判原答与封签",
          "id": "c6-06",
          "block": "process"
        },
        {
          "title": "个人四色取证完整性",
          "max": 8,
          "dimension": "engineering",
          "criterion": "由本人查完四色材料并保留引用和核对记录；取消分色分工、组间轮值和搭便车计分。",
          "evidence": "四色材料引用与核对记录",
          "id": "c6-07",
          "block": "process"
        },
        {
          "title": "门槛资质",
          "max": 10,
          "dimension": "knowledge",
          "criterion": "五题每题2分；将原8分修正为10分，取证项10分调为8分，使本板块保持40分。",
          "evidence": "五题原答及版本",
          "id": "c6-08",
          "block": "process"
        },
        {
          "title": "生命判决书与职业责任",
          "max": 10,
          "dimension": "values",
          "criterion": "完成30秒肃穆后独立结语，结合本人裁决说明生命至上与零死亡愿景；依据原文，不按套话检测推定AI代写。",
          "evidence": "肃穆完成与个人生命判决书",
          "id": "c6-09",
          "block": "process"
        }
      ]
    }
  ]
};})(typeof window==='undefined'?globalThis:window);
