# 第五关自由案板与勘数算盘 v9 验收

2026-12-15；工作区 `ch5-jianwang-playable`。只修改第五关模块、学生入口中第五关脚本版本引用、第五关专属测试及本目录设计/证据。未 commit、push、发布，原 `five-step-fixes-2026-12-14/` 等历史证据完整保留，沿用已有 8905 本地静态服务。

## 试玩入口

- [v9 普通规则新卷](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=canvas-v9-fresh&v=9)：无 demo，不注入样例，按正常五步完成；沿用本机已登录教师备课权限进入。
- [v9 教师五步直达与结局预演](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=canvas-v9-demo&demo=panel&v=9)。
- [本次实际普通首通卷](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=canvas-v9-ordinary-final&v=9)。
- [本次实际全存疑自救卷](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=canvas-v9-doubt-final&v=9)。

普通学生仍受既有登录、卷四解锁条件约束；备课权限没有改变普通新卷的任务、判读或通关条件。当前宿主、iframe 与第五关资源均采用 `v=9&build=20261215-final`，资源和两类入口 HTTP 200，详见 [http.json](evidence/http.json)。

## 实现与证据

| 项目 | 已实现行为 | 关键截图 |
| --- | --- | --- |
| 一案一画布 | 四案状态、顶部紧凑导引、独立坐标/连线/推论、原卷与本人绘卷线索匣、灰锁复核 | [四卡分叉 1305](evidence/01-four-card-branch-1305.png)、[顺滑下一案](evidence/04-next-case-preserved.png) |
| 自由取证与牵线 | 点击/拖入、多卡自由摆位、边界保护、微偏移、整理、撤回、锚点拖线、点选/键盘牵线、按本案撤销与拆线 | [四卡自由案板](evidence/01-four-card-branch-1305.png)、[移动端可见案板](evidence/27-final-mobile-canvas-visible.png) |
| 对勘与存疑 | 线中对勘只并置原始行、年份、口径、总体与分母，学生自己推论；撤资格卡/关联线转灰虚线，原稿保留，复核恢复 | [原数并置](evidence/02-comparison-data-only.png)、[一卡三线隔离](evidence/03-doubt-isolates-card-and-three-wires.png) |
| 算盘双形态 | 第三/四步右上角入口，默认悬浮可拖动、右侧并排抽屉、390 底部抽屉；开关/×/Esc，表达式与历史保留 | [浮窗移位](evidence/05-floating-calculator-moved.png)、[1500 并排抽屉](evidence/06-table13-side-drawer-1500.png)、[390 最终按键布局](evidence/26-final-mobile-keypad-and-resize.png) |
| 数字引用与回填 | 引用只加原始数字；学生独立按键列式；回填当前格/下一未散雾格，仍需主动验算；窄屏回填后收起算盘以看清格子 | [独立列式与回填](evidence/07-reference-own-formula-and-fill.png)、[390 回填后](evidence/28-final-mobile-fill-closes-drawer.png) |
| 原残卷规则 | 初始 2024 基数遮蔽，首错正负号、二错公式，四项散雾，80/100/120 刻度与四指标背离折线图保留 | [1305 完整趋势](evidence/31-complete-trend-1305.png)、[1500 完整趋势](evidence/32-complete-trend-1500.png) |
| 最终有效投影 | 学生自由连线无参考结论反馈，呈卷重新过滤失效材料/图/线与各案材料快照；完整草稿仍保留 | [真实呈卷过滤](evidence/30-final-submission-filters-withdrawn-source.png) |

具体交互及存储说明见 [DESIGN.md](DESIGN.md)。原生高字重标题、黑漆金墨、全局顶栏、无过程积分、教学示例与本地绘图标识均保留；第一步无算盘入口，也不预加载原卷数据。

## 实测记录

浏览器使用 Orca 内置浏览器的原生点击、焦点/键盘和鼠标指针输入。测试 eval 只读 DOM、几何、存档，不调用规则函数授予进度，不写 localStorage 注入资格。截图与完整动作日志保存在 `evidence/`。视口变化后等待布局稳定；截图或抽屉重建使浏览器 ref 失效时，测试重新读取控件再操作。

- [教师路线结果](evidence/canvas-teacher-results.json) / [动作日志](evidence/canvas-teacher-actions.json)：1305×863、1500×863、390×844 均检查五步与结局预览；四卡三线分叉、拖动坐标、案情切换保留、对勘、撤资格与恢复、撤销/拆线、卡角撤回、拖入和拖出、下一案；第三步浮窗拖动、Esc/触发开关和历史；第四步贴靠抽屉、引用 105 与 5、学生手动列式、结果 100 回填并主动验算；首错/二错、四指标散雾。三尺寸宿主与舞台无横向溢出、无断图，HUD 不遮标题/教师操作，console 无错误，35 个旧键字节未变。
- [普通首通结果](evidence/ordinary-results.json) / [动作日志](evidence/ordinary-actions.json)：从空白普通规则卷预判封存，逐一读取并完成全部 21 表三项判读，02 保持存疑；01 卷内绘图并上板；四案分别多卡串联、独立推论与顺滑下一案，算盘历史跨第三/四步保留；四项验算、趋势解读、撕封复盘、正式呈卷及刷新只读。
- [全存疑完整自救结果](evidence/all-doubt-results.json) / [动作日志](evidence/all-doubt-actions.json)：普通新卷独立判读 21 表后全部盖玄墨，以灰锁进入原卷；只恢复货车案两份材料即可成链，03/10 不构成全局死锁；13 对应验算独立隔离，恢复 13 后完成四项拨雾、复盘与正式呈卷，其余 18 表仍存疑。
- [最终构建补验](evidence/final-build-results.json) / [动作日志](evidence/final-build-actions.json)：卡片方向键移位、卡片 Enter 两端牵线、直接点卡面、原生点击单线删除、浮窗拖至边界、打开时切 390 自动底部适配、移动回填关闭底栏、验算后自动回填下一未散雾格；保留一条失效分支并正式呈卷，确认 03 图、卡与线被过滤，原稿仍在。

散雾后保留原有描线动画，另补拍动画完成后的两种桌面完整趋势，见 [完整趋势结果](evidence/trend-complete-results.json)。汇总校验见 [acceptance.json](evidence/acceptance.json)，共 29 张截图；报告中的本地链接均已检查存在。

## 自动化

```sh
ELECTRON_RUN_AS_NODE=1 /Applications/Orca.app/Contents/MacOS/Orca tests/ch5-canvas-calc.mjs
ELECTRON_RUN_AS_NODE=1 /Applications/Orca.app/Contents/MacOS/Orca tests/ch5-five-repair.mjs
ELECTRON_RUN_AS_NODE=1 /Applications/Orca.app/Contents/MacOS/Orca tests/ch5-five-host.mjs
python3 tests/ch5-canvas-calc-ui.py <教师演示 page>
python3 tests/ch5-canvas-route-ui.py <普通新卷 page> ordinary
python3 tests/ch5-canvas-route-ui.py <另一普通新卷 page> all-doubt
python3 tests/ch5-canvas-final-ui.py <另一教师演示 page>
python3 tests/ch5-canvas-trend-ui.py <已呈卷 page>
git diff --check
```

规则覆盖 v8 双卡稿的加法迁移、四卡分叉、各案持久化、撤资格与恢复、最终各案投影过滤；既有 13 组返修规则和宿主 v4 隔离、v2/v3 归档拒写、教师样例隔离、学生权限与卷一锁兼容也保留。

## 已知边界

真实 AI、真实后端与正式原表尚未接入，继续显示“教学示例·待替换”和“本地绘图·未连接真实AI”；正式评价仍待配置。390 验证为浏览器视口/移动模式，并非手机实机与系统软键盘验证；四则运算遵循学生自己列式，不替代统计推断。移动表格与原图保留容器内部横向滚动，底部算盘打开时有意占据下方阅读区域，可关闭或回填后自动收起。
