# 第三章浏览器验收驱动

`ch3-browser-ui.mjs` 导出 `driver(page, options)` 和 `completeChapter(page, options)`，在已建立的 ego-browser Chromium task space 中运行。传入合法登录后的 Page、`width`、`height` 和运行环境的绝对 `artifactDir`；仓库本身不绑定本机路径。首通从七幕的序幕或前测开始，教师重复验收先通过终幕的两次“另开预览卷”操作重开预览。

驱动使用 CDP 真实鼠标、键盘与文字输入，不注入作答或完成状态；`Runtime.evaluate` 仅用于读取界面、定位元素与检查保存结果。使用 CDP 是因为高层浏览器封装会恢复原生窗口视口，且 iframe 长页自动滚动不稳定。每张截图等候相关浮层转场完成，并记录真实 `innerWidth/innerHeight`。

验证刻意选择不受支持的初答与宣传判断，检查仍可继续、没有过程参考、刷新恢复、浮层实际打开和原位恢复、禁字法器封条、千字结论、提交快照原答、章末参考、回首页重入及下一章导航。跨首页刷新封禁、SVG 实际下载、学生顺序路径和未登录守卫另以同一 Chromium 实际界面验收；范围和结果见 `REPORT.md`。JSON 结果中的 `referenceShown` 是截图时当前折签的可见状态，最终激活“个人成果”时为 false；`referenceReleased: true` 表示呈卷后曾明确验证参考折签开放。
