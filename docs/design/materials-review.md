# 卷三材料与浮层证据复核

2026-12-13，接续基线 `a684332`。本次确认是**截图等待条件遗漏关闭退场**；未发现打开典籍库后持续空白、正文载入失败或滚动串位。生产舞台、共享行囊组件和教学包均未修改。本次改动是验收驱动、稳定截图与报告更正。

## 原因与证据更正

原 `ch3-1500-mirror.png` 拍在点击“合卷归关”之后。`chapter-pack.js` 的 `closeTool()` 同步执行：`activeTool = null`、移除打开状态、清空浮层正文并解除舞台冻结；而 `chapter-pack.css` 的壳层/遮幕仍进行约 220ms 淡出与 240ms 位移。

旧 `shot()` 只在 `activeTool` 存在时检查浮层透明度，没有在其为 null 时等关闭完成。于是正文已经清空、壳层还半透明的中间帧被误存成镜台截图。真实界面点击已复现与旧图相同的空壳：关闭刚发生时 `activeTool: null / opacity: 1 / bodyChildren: 0`，退场结束后 `opacity: 0`。原报告“每张正式截图等待转场完成”的说法不准确，现撤回并更正。

- [原错误证据（仅用于定位原因，不作为验收通过证据）](evidence/materials-review-before-close.png)
- [修正后的 1500 镜台：原文与青铜鉴清楚可见](evidence/ch3-1500-mirror.png)
- [实际完全展开的 1500 典籍库索引](evidence/ch3-1500-pack.png)

典籍库当前是**个人教学材料索引**，说明三卷位置、版本和待补资料；完整的三份虚构原文在卷内镜台阅读。此次分别验证了这两处界面，不把短索引当作完整长文阅读器。正式车企宣传、手册、ODD 实测与量表待补的标识保持不变。

修正后的截图驱动同时检查打开与关闭状态：打开时壳层/遮幕透明度均为 1、位移结束且正文有内容；关闭时壳层/遮幕/墨帘透明度均为 0，之后才拍舞台。专项驱动另检查典籍库正文段落实际位于可见视口内。滚轮由真实 CDP 鼠标事件触发，等滚动读数连续稳定后再取冻结基线，避免将合成滚动中的临时帧误当作静止位置。

旧的三种桌面及窄屏镜台图均已替换；同样受退场瞬态影响、未作为报告链接的 `student/ch3-1500-mirror.png` 已撤下，未用教师预览图冒充学生证据。

## 三卷原文、独立滚动与恢复

使用既有隔离教师预览，通过真实点击选择宣传卷、试验卷、手册卷并点击青铜鉴“照卷/再读原卷”。三份材料的原文均完整存在于阅读器；每份都保存可读的页首图，溢出时以真实滚轮独立滚动并拍摄续文。

| 视口 | 原文与独立滚动实测 | 浮层关闭前后：舞台 / 内卷滚动 |
| --- | --- | --- |
| 1500×863 | 三卷可读；宣传卷 393px 高无需内滚；试验卷/手册卷内容 525px、可视 398px，内滚至 127px 时舞台保持 0 | `1196 / 127` → `1196 / 127` |
| 1305×863 | 三卷可读；试验卷/手册卷独立内滚至 127.5px，舞台保持 0 | `1186.5 / 127.5` → `1186.5 / 127.5` |
| 340×863 | 三卷可读；可视 358px，内容分别 456/674/736px；实际内滚 97.5/150/150px，舞台保持 0 | `1819.5 / 300` → `1819.5 / 300` |
| 1920×1080 | 补查原有同类镜台证据；三卷可读，试验卷/手册卷末段可独立内滚 7px | `1129.5 / 7` → `1129.5 / 7` |

从上述较深舞台位置打开典籍库时，其自身 `scrollTop` 都是 0，正文段落完整位于浮层正文视口；舞台 iframe 为 inert。合卷后 iframe 恢复交互，外层舞台位置、内层阅读位置与判断草稿字符串逐项一致，且截图时浮层透明度已为 0，没有空壳覆盖。

刷新后均恢复镜台、已选“试验卷”、已照见的完整原文和原有判断草稿；阅读器从页首开始。回首页再进入同样恢复上述内容。本次没有新增跨刷新滚动位置持久化，不能将此描述为刷新后还原原先内滚像素位置。正常学生存档在这轮教师复核前后保持一致。

## 可直接目视复核的截图

| 内容 | 1500×863 | 1305×863 | 340×863 |
| --- | --- | --- | --- |
| 宣传卷正文 | [宣传卷](evidence/ch3-1500-material-promo.png) | [宣传卷](evidence/ch3-1305-material-promo.png) | [宣传卷](evidence/ch3-340-material-promo.png) |
| 试验卷正文 | [试验卷](evidence/ch3-1500-material-test.png) | [试验卷](evidence/ch3-1305-material-test.png) | [试验卷](evidence/ch3-340-material-test.png) |
| 手册卷正文 | [手册卷](evidence/ch3-1500-material-manual.png) | [手册卷](evidence/ch3-1305-material-manual.png) | [手册卷](evidence/ch3-340-material-manual.png) |
| 独立滚动续文 | [试验卷续文](evidence/ch3-1500-material-test-scroll.png) | [手册卷续文](evidence/ch3-1305-material-manual-scroll.png) | [试验卷续文](evidence/ch3-340-material-test-scroll.png) |
| 典籍库索引正文 | [浮层索引](evidence/ch3-1500-pack.png) | [浮层索引](evidence/ch3-1305-pack.png) | [浮层索引](evidence/ch3-340-pack.png) |
| 青铜鉴实际交互 | [已照卷的青铜鉴](evidence/ch3-1500-mirror.png) | [已照卷的青铜鉴](evidence/ch3-1305-mirror.png) | [器物与“镜中已见”反馈](evidence/ch3-340-mirror.png) |
| 刷新与首页重入 | [重入后正文](evidence/ch3-1500-reading-reentered.png) | [重入后正文](evidence/ch3-1305-reading-reentered.png) | [重入后正文](evidence/ch3-340-reading-reentered.png) |

逐项测量记录：[1500 JSON](evidence/materials-review-1500.json)、[1305 JSON](evidence/materials-review-1305.json)、[340 JSON](evidence/materials-review-340.json)、[1920 JSON](evidence/materials-review-1920.json)。这些是材料专项记录，原七幕完整流程记录仍见根目录报告，不将本次专项复核冒称重新完成所有首通。

另在隔离教师预览回归卷一的共享材料浮层：1500×863 与 340×863 均实际打开有 344 字界面文本的材料模块，合卷后壳层透明度为 0，卷一状态快照逐字一致。见 [回归记录](evidence/materials-review-ch1.json)、[1500 展开](evidence/ch1-1500-materials-open-review.png)、[1500 合卷归关](evidence/ch1-1500-materials-closed-review.png)、[340 展开](evidence/ch1-340-materials-open-review.png)。这是共享浮层开合回归，并非再跑一次卷一全程。

## 交付边界

新增 `tests/ch3-materials-ui.mjs`，修正 `tests/ch3-browser-ui.mjs` 的截图等待，更新文档和证据；未改 `platform-v2/` 生产代码。8903 保留预览继续运行，8899 主线未改；不推送或发布。原规范与正式教学资料待补的边界继续有效。
