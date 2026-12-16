# 第五关 v10 · 真实数据与本地 Excel 流程验收

日期：2026-12-15。工作区：ch5-jianwang-playable。版本引用：v=10，缓存构建 20261215-real-v10-review-fixes。本地 8905 服务已确认运行；没有提交、推送或发布。

## 交付范围

仅改动第五关模块、第五关脚本版本引用及第五关测试/设计文档。其他关卡与平台公共顶栏未改动。工作区开始时已有未提交的 v9 实现与历史证据，本次没有重置或清理这些内容。

- 21 份原始 BIFF .xls 已完整复制到 [assets/xls](../../../../platform-v2/ch5-jianwang/assets/xls/)，文件名保留，全部 HTTP 200。
- [parse-xls.py](../../../../platform-v2/ch5-jianwang/parse-xls.py) 用 xlrd 精确解析；保存全部原始单元格、表头、合并单元格、统计期、真实 Excel 行列位置、各项百分比、合计与分层/小计。反复生成的内容哈希相同。
- [manifest.json](../../../../platform-v2/ch5-jianwang/assets/xls/manifest.json) 列出 21 份文件 SHA-256、合计、明细数和合计行号；[data-validation.json](data-validation.json) 证明复制文件与桌面原文件字节相同、每个原始单元格与解析结果一致。
- 当前课堂数据统一为 2025年1月至2025年12月真实交警报表，财产损失单位为元。历史教学版仍保留在归档中。

| 真实口径 | 表号 | 次数 / 死亡 / 受伤 / 财损（元） |
|---|---|---|
| 快报 · 全区总量 | 1、2、8、12、13、14 | 149 / 50 / 239 / 541090 |
| 全项 · 全区总量 | 3、4、5、7、9、10、11、15、18、20、21 | 144 / 50 / 232 / 539488 |
| 全项 · 国省道子集 | 6 | 32 / 6 / 47 / 95120 |
| 全项 · 机动车子集 | 16、19 | 143 / 49 / 232 / 538988 |
| 全项 · 持证有驾龄子集 | 17 | 107 / 39 / 175 / 473485 |

实际原表合计在第7行，表13在第8行。表14/15的数据区到第71行，包含64条明细及小计；表18数据区到第38行，包含31条分层记录。教官使用这些真实行号，避免把“第71行”误写为“71条分类”。

## 五步体验

1. 案前预判围绕车型、隔离比例、最致命形态与财损/伤亡走势。封存后才加载真实数据。
2. 21 卷按时序、道路、形态原因、人车伤亡分组，仅判断统计口径和统计范围。删除随机假批注陷阱；连续盖印后自动到下一未验卷，另有上一卷与下一未验卷。长表表头吸顶，默认隐藏四指标均为零的行，可切换查看全表。
3. 网页不再替学生画柱/线/饼图。入链卷提供原始 .xls 下载、针对真实行列的离线 Excel 操作教官、本地图片上传。支持点击或拖放 PNG/JPG/WebP；最长1200像素、压缩目标约100KB以内，图题、备注、真实缩略图、看大图、替换和删除。本人图卡置顶，可分组筛选、拖上画布、摆位、牵线，并与对方原表关键数据并置。
4. 四案自由切换、独立保存画布与推论；至少一案有有效链及推论可去第四步。普通流程要求21卷完成两项判读且至少上传1张有效图；存疑材料保留，可复核恢复。教师第三步起自动带“教师演示样例图”，写入独立演示命名空间。
5. 顶部进度条有独立算盘槽位，内容滚动区从条下方开始并裁切，滚动内容不能覆盖 HUD。保留可拖悬浮窗、桌面并排抽屉、390底部抽屉、跨第三/四步历史与结果回填。画布卡片使用独立正文和底部操作栏，点击可置顶。
6. 第五步撕封后同屏展陈预判、本人图、有效证据链和真实背离图；正式呈卷后才展示参考规律。失效存疑链不进入提交；原始草稿仍保留。

## 表13防剧透与反算

第二步仅提供2025现期与同比百分比，绝对增减和2024基数以浓墨封雾；没有下载链接。初始 real-data.js 不含表13原始单元格、绝对增减或基数，完整表13模块在四项反算通过后才加载。

149、50、239、541090 与 +14.62%、+8.70%、+20.10%、-36.68% 可逐个引用到算盘。相对误差容差 ±0.5%；首次错提示正负号，第二次显公式。全散雾后立即开放完整明细、原表下载与 Excel 上传，高亮坠车10起14死、死亡同比+100%。

图表用2024=100作各指标独立归一，有60/80/100/120刻度和两年X轴，明确显示三项上升而财损下降。精确2024基数由原表“现期－绝对增减”生成，为130、46、199、854523；原表同比已四舍五入，按百分比反算会产生小量舍入差，属于允许容差。390下使用逐项反算卡，趋势原值表四列完整显示。

## 实测结果

全部通过，浏览器输入使用 Orca 原生点击、键盘、文件上传与拖拽；JavaScript评估只读取 DOM、状态和几何。

| 验收项 | 结果与证据 |
|---|---|
| 21表逐个精确核对、原件哈希、确定性重生成 | [data-validation.json](data-validation.json)、[asset-http.json](evidence/asset-http.json) |
| 连刷21卷、第二步13封雾、14/15默认零行过滤 | [ordinary-actions.json](evidence/ordinary-actions.json)、[封雾截图](evidence/26-release-sealed13.png) |
| 零行开关与吸顶表头 | 表14含合计23行↔65行；表15含合计24行↔65行；[release-smoke-results.json](evidence/release-smoke-results.json) |
| Excel教官、本地PNG压缩上传、真实缩略图/大图、至少1图门槛 | [教官](evidence/11-excel-coach.png)、[大图](evidence/13-upload-lightbox.png)、[ordinary-finish-results.json](evidence/ordinary-finish-results.json) |
| 图卡筛选、画布、原表并置、灰态隔离恢复 | [并置](evidence/14-image-table-compare.png)、[隔离](evidence/18-grey-isolation.png) |
| 原生拖入、卡片移位、锚点拖线、多卡 | [native-drag-results.json](evidence/native-drag-results.json)、[截图](evidence/24-multicard-drag-wires.png) |
| 1305×863、1500×863、390×844，无横向溢出、HUD可见区域零重叠、卡片正文与操作栏不重叠 | [demo-results.json](evidence/demo-results.json)、[ordinary-finish-results.json](evidence/ordinary-finish-results.json) |
| 算盘带数、四项独立反算、完整表13当场解锁 | [ordinary-finish-actions.json](evidence/ordinary-finish-actions.json)、[真实趋势](evidence/30-release-trend-1305.png) |
| 表13真实下载与上传 | 触发真实下载文件名“13-事故形态同期比较.xls”，上传真实PNG成为图13卡；[release-smoke-results.json](evidence/release-smoke-results.json) |
| 普通新卷完整首通 | 提交1张本人图、1条有效链；[提交截图](evidence/21-ordinary-submitted.png) |
| 21卷全存疑自救 | 复核必要3卷后保留18卷存疑，最终提交1张有效图、1条有效链；[all-doubt-results.json](evidence/all-doubt-results.json) |
| 教师五步直达及结局预览 | [demo-results.json](evidence/demo-results.json)、[参考复盘](evidence/10-reference-1500.png) |
| 全部入口、21资产HTTP200，四个测试页面控制台无报错 | [release-smoke-results.json](evidence/release-smoke-results.json) |
| 35旧存档键及额外4个v9键字节未变 | 39个键前后SHA-256一致；[storage-preservation.json](evidence/storage-preservation.json) |

测试过程中发现并修复了旧 CSS 缓存、HUD 下滚动内容覆盖、390 反算表横向找操作、趋势原值表被最小宽度裁切，以及零行开关重绘时原生点击导致误合卷的问题。最终 smoke 在 release3 缓存标识上复测。

自动化单测完整输出见 [unit-results.json](unit-results.json)。

## 复验命令

需要 Node 与 Python 的 xlrd==2.0.2。解析器运行时依赖 xlrd，不作为浏览器依赖。

```sh
node tests/ch5-real-v10.mjs
node tests/ch5-five-host.mjs
node tests/ch5-five-repair.mjs
node tests/ch5-canvas-calc.mjs
python3 tests/ch5-real-v10-data.py
```

浏览器脚本在 tests/ch5-real-v10-{ui,finish-ui,doubt-ui,demo-ui,drag-ui,smoke-ui}.py，传入 Orca browserPageId。普通新卷依次运行 ui、finish-ui；其他脚本各用独立教师预览标签页。演示脚本覆盖三视口；旧 first-version 的 ch5-five-step.mjs 13组历史规则也仍通过。

## 保存与边界

v10 使用 schemaVersion 5 和 daoan.jianwang.platform.v5 新卷键；v9 的 v4、历史 v1/v2/v3 与旧演示键均未回写。five-step-fixes-2026-12-14/、canvas-calc-2026-12-15/ 未清理或改写。

预览入口：[普通新卷](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=v10-review&v=10)、[教师演示](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=v10-demo-review&demo=panel&v=10)。首通实测使用本地教师预览身份下的普通流程，未绕过平台认证；真实学生账号沿用平台现有认证。

Excel教官仍为离线规则，待接真实后端；图表由学生在本地Excel制作。本地预览与本浏览器存档的诚实说明保留，没有远端发布。

## 目视复核后两处修复

范围摘要去泄题与趋势标签零交叉已完成，补拍原26/30两张截图；见 [定点复核记录](REVIEW-FIXES.md)。本轮仅复跑相关单测与定点浏览器检查。
