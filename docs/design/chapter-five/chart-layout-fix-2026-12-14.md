# 第五关图表间距返修 · 2026-12-14

基于7334072，修复协调者指出的真实目视缺陷：旧草图最高柱标签基线为“分图标题＋5px”，41680与3004覆盖对应指标标题。此问题同样影响其余指标及同源SVG在回顾、放大和HTML导出中的呈现。

## 实际修改

- 新增第五关专用 `platform-v2/ch5-jianwang/charts.js`，统一生成本章程序草图。每个分图分开标题区、数值区、绘图区与对象标签区；分图步长220，标题至绘图区顶部52，数值标签距柱顶12，横向以柱中心对齐，保留画布边距。
- `play.js` 的草图下载调用同一生成器，作品预览、只读回顾、两种放大及HTML导出调用同一显示入口。没有修改数据、资格、分值、重试、锁定、其他关卡或共享模块。
- `index.html` 加载本章绘图模块并更新本章脚本缓存版本。
- 为旧封存卷兼容：只对**逐字匹配原程序SVG**或新版程序SVG的作品，使用同一数据按布局v2显示；显示处明确标注。原始SVG、SHA-256与封存JSON保持不变，外部上传的PNG和独立SVG不重绘。HTML导出采用修正布局，JSON继续忠实保留原始封存文件。

## 复核结果

- `node tests/ch5-chart-layout.mjs`：旧版/新版程序SVG识别、数值逐项保留、独立SVG/PNG原样显示、输入对象及快照不变。
- `python3 tests/ch5-chart-layout-ui.py PAGE SVG03_PAGE SVG01_PAGE`：真实浏览器检查两份图、四项分图、1500/1305宽度；使用实际SVG文字getBBox检验标题/数值/柱体间距及所有文字不越过画布，最小标题间隔18个SVG单位。回顾、放大顶部和底部均真实操作截图。
- 从浏览器实际下载修后HTML，并运行 `node tests/ch5-chart-layout.mjs docs/design/chapter-five/chart-layout-fixed-investigation.html`，验证其中两份图与共用生成器输出完全一致。
- `node tests/ch5-data.mjs`、两份JS语法检查、git diff --check通过。按任务要求未重跑未受影响的21图首通。
- 完整封存存档逐字相同，SHA-256仍为 `d40efec8ea7dc4315b79c2d9d04e9acd89376b7f76f3bb43ba86196b9c9b8faf`；既有浏览器本地六环节走通与100分过程记录保留。

[边界审计JSON](chart-layout-fix-audits.json)｜[修后HTML实际导出](chart-layout-fixed-investigation.html)｜[本次精确改动清单](chart-layout-fix-files.txt)

| 场景 | 1500 | 1305 |
| --- | --- | --- |
| 图03回顾 | [截图](../evidence/ch5/layout-fix-review-03-1500.png) | [截图](../evidence/ch5/layout-fix-review-03-1305.png) |
| 图03放大上半部 | [截图](../evidence/ch5/layout-fix-zoom-top-03-1500.png) | [截图](../evidence/ch5/layout-fix-zoom-top-03-1305.png) |
| 图03放大下半部 | [截图](../evidence/ch5/layout-fix-zoom-bottom-03-1500.png) | [截图](../evidence/ch5/layout-fix-zoom-bottom-03-1305.png) |
| 图01回顾 | [截图](../evidence/ch5/layout-fix-review-01-1500.png) | [截图](../evidence/ch5/layout-fix-review-01-1305.png) |
| 图01放大上半部 | [截图](../evidence/ch5/layout-fix-zoom-top-01-1500.png) | [截图](../evidence/ch5/layout-fix-zoom-top-01-1305.png) |
| 图01放大下半部 | [截图](../evidence/ch5/layout-fix-zoom-bottom-01-1500.png) | [截图](../evidence/ch5/layout-fix-zoom-bottom-01-1305.png) |

## 入口与遗留项

[新鲜试玩入口](http://127.0.0.1:8905/platform-v2/student.html?preview=teacher&chapter=5&trial=sixstage-play-20261214)，8905服务保持运行。已有封存验收卷同样无需改存档即可显示修正版布局。

本轮仅完成图表呈现返修。原有披露全部保留：真实AI未接入，只有本地预设追问；原生Excel桌面制图未验证；xlsx内部解析、正式原表及服务端权限/持久化未实现。可以称“浏览器本地六环节走通”，不能称真实AI或Excel桌面完整流程通过。无推送、合并或发布，本地新提交及工作区状态见交付消息。
