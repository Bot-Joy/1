# 卷五首版偏差返修与复验

完成范围：2026-12-14至15，同一工作区、同一模型，未使用子代理。沿用8905原静态服务，未提交、推送、合并或发布；其他关卡与通用组件未修改。上一轮报告、截图与封卷完整保留，本报告专门说明返修。

## v8入口与存档

- [全新普通规则试玩](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=repair-fresh-final-20261215&v=8)
- [教师五步直达与结局](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=repair-demo-final-20261215&demo=panel&v=8)
- [本轮实际封存的普通卷](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=repair-ordinary-20261214&v=8)
- [上一轮v3封卷只读归档](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=five-final-e2e-20261214&archive=3&v=8)

沿用既有教师会话；普通学生仍受原卷四解锁条件约束。新版普通存档用`platform.v4`，教师演示用独立随机`teacher-demo.v3`；v1/v2/v3旧键不写入。首版代码快照在本章`first-version/`，`archive=3`以只读方式读取旧v3，进入新教师演示再退出可恢复归档入口。未把旧版“空白留疑已验”的记录自动迁移为新版资格。

## 对照修正项

| 首版实际问题 | 实现修正与证据 |
| --- | --- |
| `final-original-units`上方直接显示“原卷口径：全项/总量”，无误批注又抄选项 | 删除答案包。原卷只展示年份、首报/修订发布事实、登记对象、原表数值与脚注；由学生选口径和总体。批注改为本图具体行、分母、人数或单位的核算，正确与错误都可能，题种按存档种子稳定；13只使用独立小样本现期，不再套900/1000。见[缺项引导](evidence/03-missing-picks-no-answer.png)、[本表批注与卷面印](evidence/05-local-audit-and-ink-impression.png)、[独立13批注](evidence/07-independent-table13-annotation.png)。 |
| 21个空白玄墨可直接过关 | 空白玄墨只记“暂留疑·尚未核验”，不计已验。完整口径、总体、批注三项判断后，选错或主动存疑均可计已验，均不授资格；朱砂缺项只提示补项，不做对错反馈。增加待核验筛选和一键找下一项。见[空白留疑](evidence/04-blank-doubt-pending.png)。 |
| 首屏无案情，提前给四组正确搭配，固定03/10缺证 | 四条可选案情先给0.22、200起22死、10起14死、350起55死、250起36死等原始事实与悬念，不列合法组合。核验按当前案情、所选端点、资格、年份、范围和指标进行；错误反馈不报正确搭配。03/10不再是全局锁。见[先给案情](evidence/08-case-first-no-pair-hint.png)、[03仍存疑时用另一条案情连对](evidence/11-immediate-comparison-other-case.png)。 |
| 20多张同质卡跨屏拖线，光线被中间卡遮断 | 案板只有两张可更换证据；居中选择器保留21原卷和全部本人绘卷，可直接查原卷并回原处。连对在同屏结果区立即展开数值、图号、分母、来源。线层不截断，指针事件穿透；进入目标卡时线吸附边缘，避免跨过目标正文。见[白板原卷速查](evidence/09-quick-original-from-board.png)、[真实拖线](evidence/10-unbroken-live-wire.png)、[立即对比](evidence/11-immediate-comparison-other-case.png)。 |
| 撤资格和换指标后，失效图线仍进入对照与提交 | 原稿与历史保留，有效投影动态计算。撤资格使关联图线隔离，换图指标使依赖关系重验；其他有效线不受牵连。提交重新核对原判读、图值、单位、分母、关系与13数值，只复制有效材料，隔离清单单列。见[撤一源留一线](evidence/21-one-withdrawn-one-valid-final.png)、[重画隔离](evidence/22-redraw-isolates-dependent-line.png)、[最终过滤](evidence/25-submission-excludes-stale-evidence.png)。 |
| 回退缺条件，终局无响应 | 定案列明确缺证面板，直达第2/3/4步或对应原卷复核，保留原稿，并可返回定案核查。13撤回资格后禁止验算和趋势引用；恢复资格重新核对既有值，不强迫重抄。见[13终局修复入口](evidence/23-final-explicit-repair-table13.png)、[恢复且未重填](evidence/24-repair-restores-without-retyping.png)。 |
| 进度在底部、题头过高，最后验算看不到X图 | 本章顶部常驻HUD位于通用栏下，不修改通用栏；卷轴顶端同步数量。收紧题头和案板。最后一项正确先散雾再自动定位趋势；末端标签分列并用引线对应，原值格式化和单位齐全。见[实际验算后趋势](evidence/15-x-trend-actually-visible.png)、[1305趋势复核](evidence/33-visible-x-trend-1305.png)。 |
| “死亡/起”可能被误当概率，疲劳预判被硬推 | 统一为“单起死亡人数（人/起）”。终局同屏带出与本人原因相应的合格表内行和分母；图01未单列疲劳，明确资料缺口，不从“其他主因”反推。机动车表02若入链只作子集补证；未入链则明示不可引用。见[疲劳缺口与本人原话](evidence/18-halves-open-and-fatigue-gap.png)。 |
| 黄纸封条只是一块按钮，印章只动画反馈文字 | 开局和终局使用相同卡号、纤维纸感、折缝、朱砂印纹和跨缝封条。封存有贴印，终局真实指针拖动两半跟手，点击亦可分离露原话。印章落在卷面，留下朱砂/玄墨印泥；木印有印柄、木纹和厚度；墨雾通过粒团位移消散。见[贴印](evidence/02-attaching-seal.png)、[封条](evidence/16-same-folded-card-and-cross-seal.png)、[普通卷实际拖撕92px](evidence/17-tear-follows-pointer.png)、[教师跟手露字](evidence/26-following-tear-partial-original.png)、[墨雾消散帧](evidence/32-mist-dispersing.png)。 |

独立绘卷的指标改变后，该图可能仍是合规的财损图，但原死亡比较关系会隔离；图的独立合法性与线索适配性分别验证。学生原文保留，不因程序资格变化被重写；界面明确原稿不能替代有效证据。

## 实际验证

### 普通新卷（无演示样例）

[ordinary-results.json](evidence/ordinary-results.json)和[可信输入日志](evidence/ordinary-actions.json)：教师权限仅用于进入关卡，未带`demo`参数、未调用样例器、未写存储注入进度。实际填写疲劳驾驶预判并刷新、提前封存；试空白玄墨与缺项朱砂；21表逐一读事实并作三项判断；01卷内绘图；02/03/13先存疑；从货车案情选择17/21真实拖线并立即见对比；再复核03、追加另一条线；13复核后错两次查看阶梯提示、逐项验算；末项正确自动看见X图；真实拖撕92px，复盘明示疲劳资料缺口；实际提交刷新只读。02仍存疑可通关，35个旧键字节未变。全部21张判读都留下可见来源和选择，不以教师自动填入替代普通首通。

### 教师直达、异常回退与投影

[teacher-results.json](evidence/teacher-results.json)和[操作日志](evidence/teacher-actions.json)：五步与结局分别检查1305×863、1500×863、390×844，舞台/宿主无横溢出、断图，顶部HUD不遮教师工具或初始题头。实操两条有效线，撤03仍留货车线，03图稿不丢；复核恢复；将03端点换为本人绘卷再改财损指标，只隔离依赖线；13全对后再存疑，终局被明确阻止并能直达原卷恢复，数值和解读未重填；最后再撤03，提交只接受货车线，不收03图和旧死亡线，原两条线仍留在草稿。另测点击撕封、拖撕跟手、教师重置及退出，35旧键未变。

### 全存疑后的实际自救

[all-doubt-results.json](evidence/all-doubt-results.json)及[完整操作](evidence/all-doubt-actions.json)：另一独立教师第二步样例从零资格出发，21表全部实际完成三项判读后盖玄墨，已验21、点亮0。自选货车案情和17/21两端后，仅复核这两份原卷即可连线；03/10仍存疑，其他19份仍隔离，仍能推进至残卷。此时只封住13验算，不封其他动作。见[所选端点缺证](evidence/40-selected-case-missing-sources.png)、[两份其他来源恢复](evidence/41-two-other-sources-recover-with-19-doubt.png)、[仅13验算受限](evidence/42-only-table13-checking-locked.png)。这项为故障路径演示，未替代普通首通。

### 规则和兼容结果

已通过13组新规则：空白/完整留疑区分、逐表本地批注稳定、独立13、案情适配、两线撤一、重画指标、失效投影过滤、13撤回与恢复、原稿保留、图值与正确标记再验、误差及阶梯、五步教师样例。宿主测试通过v4隔离、v2/v3归档拒写、演示退出恢复归档、学生参数拒绝、卷一锁保留。旧版规则测试明确转向`first-version`快照，保留历史检查，不把它当新版验收。

```sh
ELECTRON_RUN_AS_NODE=1 /Applications/Orca.app/Contents/MacOS/Orca tests/ch5-five-repair.mjs
ELECTRON_RUN_AS_NODE=1 /Applications/Orca.app/Contents/MacOS/Orca tests/ch5-five-host.mjs
python3 tests/ch5-repair-ordinary-ui.py <新普通卷page>
python3 tests/ch5-repair-teacher-ui.py <独立演示page>
python3 tests/ch5-repair-all-doubt-ui.py <另一独立演示page>
git diff --check
```

浏览器自动化eval只读DOM、几何、存储；进度来自真实按键、选择和指针输入。截图调用会干扰本机原生指针状态，因此不并发操作多个页；单次命令25秒上限，截图失败记录未证，不通过注入资格绕过。

最后以新的独立页补验了吸附边缘走线：[实时线截图](evidence/43-final-edge-snapped-wire.png)、[DOM结果](evidence/final-wire-results.json)、[操作](evidence/final-wire-actions.json)。案板仅两端，线段端点位于两卡之间的72px间隙，SVG `pointer-events:none`，连对结果即时可见；这项已通过，不属于未证项。

## 保全与边界

基线状态、实现原文和旧测试文本在`baseline-status.txt`、`baseline/`、`baseline-hashes.json`、`baseline-tests.json`。上一轮全部证据目录保持不变。实际修改只涉及本章适配器、章内代码/资产、测试、文档，`student.html`只升级第五关脚本引用v7→v8。变更列表见`CHANGESET.json`。

AI仍未接通：本轮`/api/ai/invoke`实测404，见[当前响应头](evidence/ai-current.headers)。页面明确“本地绘图·未连接真实AI”，不发送学生信息、不生成学生结论，不冒称AI成功。正式原表仍缺，全部数据和图持续标“教学示例·待替换”。

真实触摸设备未实测；已有Pointer Events捕获与390移动仿真、真实鼠标拖线/拖撕、键盘替代。窄屏需纵向滚动，表格和趋势图局部横向阅读，未承诺所有步骤全部内容一屏放完。连续录屏未完成；实拍截图与关键帧保留。追加视觉驱动在旧页出现截图超时，且最早把已滚出屏幕的工具条误报遮挡；该判定已修正，未将中断的`visual-ui.py`全套执行报为通过，现有01～33及教师独立截图、DOM断言分开列证。
