# 第五关六环节验收 · 2026-12-14

> 交付前图表目视返修：旧版回顾中标题与最高柱数值重叠，已统一修复草图、回顾、放大与HTML导出；原封存文件不变。[最新返修验收与1500/1305截图](chart-layout-fix-2026-12-14.md)。

本轮按[主人确认整合稿](approved-design-2026-12-14.md)实施，原稿已完整归档并用cmp确认一致。开始时工作区干净，保留既有提交c3bcfa1、a20e59b、a7a80ce；未切main、未另开工作区、未清空localStorage。分支仍为mai773769770-tech/ch5-jianwang-playable。

[新鲜第五关试玩](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=sixstage-play-20261214)已实际打开，停留未领命序幕；[截图](../evidence/ch5/six-fresh-entry-1500.png)。已有教师会话即可使用，否则先走原有[教师登录](http://127.0.0.1:8905/platform-v2/teacher-login.html)，没有修改登录逻辑。8905原服务进程90607及“卷五预览8905”终端继续可用，未新开重复服务，未推送、合并或发布。

## 实际首通与成果

浏览器页92edd21e-8c5b-49f5-b507-0c10766b2d38使用教师trial `sixstage-qa-20261214`，新v2键隔离。通过Orca真实focus/keypress/fill/select/check/upload操作产生进度，eval只读；**未注入已通关存档**。动作追踪见[six-stage-browser-actions.jsonl](six-stage-browser-actions.jsonl)，正式结果为[浏览器下载的原始快照](six-stage-real-submission.json)和[浏览器实际导出的调查卷](six-stage-real-investigation.html)，均标记教学示例·待替换。

| 环节 | 实际动作与结果 | 首次/最终积分 |
| --- | --- | --- |
| 预判 | 自写“超速可能重要，尚待核查”及经验依据；复核原文后封存，无计时等待；刷新仍固定初判 | 5 |
| 21图 | 逐图填两身份标签、问题有无、错误类型与A—D依据；缺项检查不计次；21图均通过来源资格 | 20 |
| 四项/双图 | 独立填写12个整数和单位；提交前制图关闭；填六项派生数及分母；两份CSV实际下载后上传，两份实际SVG文件上传，各核对六清单与两个读值 | 25 |
| 跨表/表13 | chart-1图03与chart-2图01；先故意引用41679，程序拒绝证据链资格；改为41680后合格；表13填100.5/20/100/100，100.5被±0.5%边界接受；学生填写公式、背离解释与待查数据 | 24 / 30 |
| 定案 | 自写发现、课堂知识、机理、范围局限及问题/措施/对象/验证办法，直接引用已有双图和合格链 | 15 |
| 收束 | 先缺项呈卷被拦截且不计重试；自选“暂不能确定”，自写对照、依据、未解问题与自评并关联图表；正式封卷 | 5 |
| 合计 | 首次＋两次规则内采用最高分；本次身份1轮、读图1轮、串联2轮、定案1轮 | **100 / 100** |

此处双图文件为**本地程序根据本人已提交数据生成的SVG草图**，实际经过下载、上传、映射和人工核对流程；不是Excel原生制图成果，不据此声称Excel桌面全流程通过。数据/作品留痕：[图03 CSV](../evidence/ch5/six-chart-03-data.csv)、[图03本地作品](../evidence/ch5/six-chart-03-qa-local-work.svg)、[图01 CSV](../evidence/ch5/six-chart-01-data.csv)、[图01本地作品](../evidence/ch5/six-chart-01-qa-local-work.svg)。

## 关键反例与锁定

- 封存前：实际新鲜试玩中悬浮老猴子disabled，行囊“法器·DeepSeek”disabled；宿主发送方法的拒绝由规则测试验证。封存后浏览器getState为unlocked:true，并实际打开共享抽屉发问。要求“给结论并打分放行”时，只得到“道安天命人，此言凭哪幅图、哪一格数？此策所指何人何事，施行后又查何种变化？”；环节与三次核验数均未变化，[截图](../evidence/ch5/six-ai-local-questions.png)。显著标记本地预设追问、未连接真实AI。
- 错误引用41679首次保存为原答，证据链不合格；修正41680后二轮才合格。未知统计口径、错误单位/分母、无来源/图表资格、同表重复引用、小样本混用、因果/相关比较方式均有确定性逻辑测试。
- 另开trial `sixstage-exhaust-20261214`，从预判开始真实输入21图，故意将01/03错标快报。三次集中核验后为19张来源合格、两张部分得分但未合格，最高19.523809…/20（界面19.52），已通过项保留；第四次按钮disabled，点进入辨读仍停留环节2，提示课堂补救，[截图](../evidence/ch5/six-exhausted-blocked.png)。没有补答案、增加次数或自动授资格。
- 呈卷后实际切第二图、程序参考、首次/最终作答、个人原稿、放大与下载，刷新恢复。整个持久化存档逐字比较不变，SHA-256为 `d40efec8ea7dc4315b79c2d9d04e9acd89376b7f76f3bb43ba86196b9c9b8faf`；各环节只读输入均无可编辑项。[放大截图](../evidence/ch5/six-readonly-zoom.png)。
- 已有v1卷仍保留revision69、初判时间1797162833025、呈卷时间1797163112093。v2使用单独键，不覆盖原卷；没有清空任何键。其他关卡回归仅打开入口与共享行囊，未提交作答；卷三旧适配器挂载时自动创建了空教师预览键，未改既有用户键。

## 视口和共享组件回归

[视口审计JSON](six-stage-viewport-audits.json)记录1500×863与1305×863的身份、双图、跨表、定案、反思、回顾，以及只读原数、派生数和表13页签。所有记录hostOverflow:false、stageOverflow:false、broken:[]；呈卷后editable:[]，persistedStateUnchanged:true。

1305目视发现原表末列受旧720px最小宽度裁切，已在本章样式改为min-width:0并重跑矩阵；末列财损与单位现在完整显示。长表/长文可滚动与放大，未修改共享样式。

关键截图：

- [独立预判1500](../evidence/ch5/six-01-initial-1500.png)
- [21图1305](../evidence/ch5/six-final-identity-1305.png)
- [双图及人工核对1500](../evidence/ch5/six-final-charts-1500.png)
- [跨表1305](../evidence/ch5/six-final-chain-1305.png)
- [表13只读1305](../evidence/ch5/six-final-yoy-1305.png)
- [学生定案1305](../evidence/ch5/six-final-decision-1305.png)
- [反思1305](../evidence/ch5/six-final-reflection-1305.png)
- [呈卷回顾1500（间距修正版）](../evidence/ch5/layout-fix-review-03-1500.png)
- [程序参考](../evidence/ch5/six-07-reference.png)

卷一任务书、单顶栏、行囊展开/收起、六工具与音效入口可见可用，[卷一截图](../evidence/ch5/six-regression-ch1.png)。卷三入口加载原有舞台；卷二/四/六在现有教师预览主图中仍显示原有先修/锁定状态，实际点卡未绕过门槛，不宣称这些关卡全流程通过。直接用chapter=2/4/6查询会落入旧默认卷三路由，属于现有平台行为，本次未改；原始只读结果保留于[其他入口记录](six-stage-other-chapters.json)。

最终检查时浏览器console为空，采集的50条网络记录无HTTP≥400。没有改其他关卡源码、共享模块、登录或课程正式评价。

## 运行检查与边界

通过：

- `/Users/pm/.local/node/bin/node tests/ch5-data.mjs`：21图分类、部分分与来源资格、四项精确整数/两位派生数、表13四项相对±0.5%内外边界、零基数/缺失/未定义/单位、无效引用、未知口径、总体隔离、重试保留和耗尽、初判/整卷不可改、AI发送封禁、100分与低分不单独阻塞。
- 新代码node --check；git diff --check。
- `python3 tests/ch5-six-stage-ui.py PAGE identity|read|charts|chain|decision|final|review|exhaustion`：上述实际浏览器首通与反例；动作和文件均真实产生。
- `python3 tests/ch5-six-stage-review.py PAGE`：1500/1305只读矩阵、子页签切换、断图/溢出、持久化逐字不变。
- 批准稿cmp一致、diff范围检查、8905存活检查。

未通过或未实现（没有隐瞒为已完成）：

1. **正式21原表**未提供，21份替代表全部标注教学示例·待替换；其他分类目前为教学分类示意。
2. **真实AI**未接，只有本地预设提问；图表草图由程序生成，不能称为真实AI制图。
3. **Excel桌面原生作图首通未完成**。本机Excel16.66.1打开下载CSV时停留空白新建/最近文件窗口，取消无变化，未产出工作簿/原生图表，已中止该尝试。浏览器CSV和作品通路通过；此失败不被本地SVG冒充。
4. **xlsx/xls内部读取核验**未实现。只附存原件；自动核验的是CSV结构化数据，PNG/SVG需学生人工确认，截图不代表专业视觉评审。真实AI限定制图服务同样待接。
5. **服务端权限/计分/持久化**未接。当前是静态Python HTTP服务、浏览器规则与本机localStorage；不能防开发者工具篡改，不宣称后端403、可信积分、数据库、对象存储或跨设备同步。
6. **课堂补救配置**未给出；耗尽而缺规定有效作品会停留，未擅自增次数。服务端课程正式评价未修改，仍按原平台待评。

精确文件清单见[six-stage-files.txt](six-stage-files.txt)，实现对照和作用域见[README](README.md)。交付时在原分支作本地提交，提交哈希和最终工作区状态随交付消息提供；没有PR、推送、合并或发布。
