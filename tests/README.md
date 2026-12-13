# 第三章浏览器验收驱动

`ch3-browser-ui.mjs` 导出 `driver(page, options)` 和 `completeChapter(page, options)`，在已建立的 ego-browser Chromium task space 中运行。传入合法登录后的 Page、`width`、`height` 和运行环境的绝对 `artifactDir`；仓库本身不绑定本机路径。首通从七幕的序幕或前测开始，教师重复验收先通过终幕的两次“另开预览卷”操作重开预览。

驱动使用 CDP 真实鼠标、键盘与文字输入，不注入作答或完成状态；`Runtime.evaluate` 仅用于读取界面、定位元素与检查保存结果。使用 CDP 是因为高层浏览器封装会恢复原生窗口视口，且 iframe 长页自动滚动不稳定。当前截图同时等待打开与关闭的壳层/遮幕透明度稳定，打开时还检查位移与正文；旧版只等打开、漏等关闭而截到空壳的原因与更正见 `docs/design/materials-review.md`。

`ch3-materials-ui.mjs` 的 `verifyMaterials(page, options)` 专门通过真实卷签、青铜鉴与滚轮核验三份原文、独立阅读器滚动、典籍库可见段落、双层滚动/草稿恢复、刷新和首页重入；要求隔离教师预览，不写入正常学生进度。滚轮停止后才记录冻结基线，截图使用同一套打开/关闭稳定等待。

雨夜重做专项驱动：
- `rain-rework-ui.mjs`：在 `1500×863` 执行卷三七幕真实点击/输入首通（含审计令展开、刷新恢复、行囊冻结、禁字诀跨刷新封禁、长结论、导图 SVG 下载、正式呈卷、参考延迟揭示与卷四解锁），并在每个关键节点切换 `1500/1920/1305/340` 采集截图与溢出/断图审计（输出至 `docs/design/evidence/rain-rework/`）。
- `rain-prop-input.mjs`：通过 CDP 真实鼠标拖拽青铜鉴至左侧原卷完成命中照见，并在 `340×863` 开启触控模拟验证窄屏触控照见。
- `ch1-visual-baseline.mjs`：真实采集卷一共享任务书并拦截持久化，以内存视觉夹具采集卷一其余 6 幕对照图，结束后校验 `localStorage` 零改动。

验证刻意选择不受支持的初答与宣传判断，检查仍可继续、没有过程参考、刷新恢复、浮层实际打开和原位恢复、禁字法器封条、千字结论、提交快照原答、章末参考、回首页重入及下一章导航。跨首页刷新封禁、SVG 实际下载、学生顺序路径和未登录守卫另以同一 Chromium 实际界面验收；范围和结果见 `REPORT.md`。JSON 结果中的 `referenceShown` 是截图时当前折签的可见状态，最终激活“个人成果”时为 false；`referenceReleased: true` 表示呈卷后曾明确验证参考折签开放。
