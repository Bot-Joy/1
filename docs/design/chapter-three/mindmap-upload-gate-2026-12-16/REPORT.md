# 卷三《智行合一》重构与三视口实测验收报告（2026-12-16）

## 1. 重构目标与完成情况

严格按照《项目123任务要求.docx》之「项目3」官方要求与全平台个人独立完成口径，砍除旧版「宣传语三阶追问」与「辐射状拼知识图谱」，将卷三《智行合一》重构为极简清爽的四幕直通流程（零打坐 / 零禁字诀）：

| 幕次 | 场景标识 | 实现要点 | 验收结果 |
| :--- | :--- | :--- | :--- |
| **序 · 任务书** | `intro` | 一屏高对比仿古宣纸卷（双木轴 + 深墨排版），完整无折叠展示项目 3 主题、具体要求、作业形式与 3 条考核要点，底部单主钮进入资质门槛 | 通过（1305 / 1500 / 390 三视口 0 溢出） |
| **一 · 资质门槛** | `gate` | 直接读取全站 `platform-v2/gate-quiz-bank.js` 关卡三 5 道真实 ADAS 真题（绝不硬编码旧题）；逐题单卡作答、零泄题、错题仅给温和方向提示；首试未全对同时展示「重新作答 · 解锁老猴子」与「暂不解锁 AI，直接进入上传页」双钮；支持任意节点随时补考（记忆 `returnScene`）并无缝归位 | 通过（0 剧透、双钮同屏可见、补考 5/5 全对即时解锁三端老猴子） |
| **二 · 思维导图呈卷** | `upload` | 顶部常驻高对比宣纸任务要求与 3 条考核要点（无折叠）；左侧为必传整体思维导图（支持拖拽/点击 `.png/.jpg/.jpeg/.webp/.pdf/.xmind/.mm`、≤20MB、缩略预览与弹层放大审看）、选传多文件各部分细节图（缩略网格 + 单张移除）、必填参考资料来源（结构化逐条添加 + 批量粘贴 + 可选参考文件附件）；右侧为自评反思笺（交卷锁定 20% · 成绩待评）、实时提交清单自检与落印呈卷按钮；右下角接入全局 `monkey-agent.js` 480px 滑出抽屉（卷三 ADAS 上下文与空态常用语） | 通过（上传/预览/弹层放大/刷新留存/三端同步与真实 DeepSeek 回复全过） |
| **终 · 回顾长卷** | `end` | 高对比深墨宣纸长卷，完整呈现已封存整体思维导图预览、局部细节图、参考资料清单、已锁定自评反思（20%，双师 60% / AI 20% 成绩待评）、关卡三 5 道真实门槛题权威解析复盘，并解锁「卷四 · 把脉通衢」 | 通过（5 题权威解析完整展示、卷四即时解锁） |

## 2. 改动文件清单

- [platform-v2/ch3-zhixing/index.html](../../../../platform-v2/ch3-zhixing/index.html)：四幕舞台壳层、浮层老猴子/大图灯箱/教师演示工具容器与缓存版本升级（`?v=10`）。
- [platform-v2/ch3-zhixing/content.js](../../../../platform-v2/ch3-zhixing/content.js)：项目 3 官方任务主题、具体要求、作业形式、3 条考核要点、文件白名单与卷三 ADAS 快捷提问配置（零旧题硬编码）。
- [platform-v2/ch3-zhixing/play.js](../../../../platform-v2/ch3-zhixing/play.js)：`schemaVersion: 6` 四幕状态机、旧版 v1–v5 存档平滑兼容、关卡三 5 题门槛与双路径补考归位、拖拽/点击上传与压缩持久化、大图灯箱、参考资料与自评实时存档、全局 `DaoanMonkeyAgent` 三端互通、教师演示工具。
- [platform-v2/ch3-zhixing/style.css](../../../../platform-v2/ch3-zhixing/style.css)：暗漆金墨 + 暖宣白/深墨高对比样式（正文 ≥14px、行高 1.65–1.75、零圆红点、480px 老猴子抽屉与 1500/1305/390 全断点零横向溢出）。
- [platform-v2/ch3-zhixing.js](../../../../platform-v2/ch3-zhixing.js)：卷三宿主适配器，对齐卷一门锁协议（`isGateLocked / isGateBypassed / openGateRetest / syncGateLock / openTools`），同步解锁卷四。
- [platform-v2/monkey-agent.js](../../../../platform-v2/monkey-agent.js)：扩展按当前章节（卷一 / 卷三）切换铜锁裁决、锁定提示、章节专属开场常用语与离线降级回复。
- [platform-v2/student.html](../../../../platform-v2/student.html)：顶栏「法器」与法器工作台接入卷三 5 题铜锁与补考入口、移除旧版卷三对法器/装备/材料/影神图的静态劫持、接入卷三演示工具与入口跳转参数、升级脚本缓存号。
- [platform-v2/data.js](../../../../platform-v2/data.js)：更新卷三首页主题、任务说明与任务书材料口径为项目 3 ADAS 思维导图（个人独立完成）。
- [scripts/verify-ch3-mindmap-gate-browser.py](../../../../scripts/verify-ch3-mindmap-gate-browser.py)：Orca 内置浏览器全链路与三视口自动化验收脚本。

> 严格遵守边界：未改动 `platform-v2/ch1-guanlan/` 与第五关，未触碰/重启 8906 运行中的 `dev-server.py`，未执行 `git commit / push`，未暴露 `.env.local` 密钥。

## 3. 安全、接口与自动化断言汇总

数据源自同目录 [qa-results.json](./qa-results.json)：

| 检查项 | 实测结果 |
| :--- | :--- |
| `GET /platform-v2/student.html`（起止双检） | HTTP `200` |
| `GET /.env.local` | HTTP `404`（敏感文件禁止对外访问） |
| 前端代码 `sk-` 密钥扫描（`platform-v2/**`） | `0` 处命中 |
| `GET /api/ai/status` | HTTP `200`，`configured: true`，`provider: deepseek` |
| `POST /api/ai/invoke`（`gateLocked: true`） | HTTP `403`，`error: "GATE_LOCKED"` |
| 三端老猴子铜锁（跳过门槛后） | 顶栏 `.nav-tab[data-tab="faqi"].is-gate-locked = true`；行囊 `openTool('faqi') = false`；关内 `#monkeyFloatBtn.isGateLocked = true` |
| 刷新持久化（跳过门槛后上传导图/细节图/参考资料/自评） | 刷新直留 `upload` 不拦回门槛，整体导图、2 张细节图、2 条结构化 + 批量参考资料、134 字自评 100% 保留 |
| 补考 5 题全对即时解锁 & 无缝归位 | 三端锁态瞬时变 `false`，返回上传页全部上传与填写数据 100% 保留 |
| 真实 DeepSeek ADAS 对话与常用语隐藏 | `provider: "deepseek"`、`latencyMs: 3680`，回复聚焦 ADAS 感知—决策—执行三层架构，发问后 `[data-quick-prompts-box]` 立即隐藏；行囊法器同步可见 2 条消息 |
| 落印呈卷与卷四解锁 | 封存导图预览可见、5 道真题权威解析完整展示、`ch3Status: "completed"`、`ch4Status: "unlocked"` |
| 旧版 v5 存档兼容 | `schemaVersion: 5` 平滑迁移至 `6`，旧反思文本保留且 0 报错 |
| 卷一抽检（`openProject(1, 'brief')`） | 正常加载《五洲观澜》首页，不受卷三改动影响 |
| 控制台 JS 报错 | `0` 条错误 |
| 三视口横向溢出检测（11 组全场景） | 全部 `hostScrollW === hostW` 且 `frameScrollW === frameW`（0 溢出） |

## 4. 逐张截图肉眼审看与打磨记录

首轮实测后逐张肉眼审看发现 5 处细节并已当场修补复测：
1. `01-intro-mission-1305.png`：取消首屏延迟淡入，确保进入卷三瞬间宣纸任务书内容即刻清晰呈现；
2. `04-gate-wrong-dual-buttons-1305.png`：紧凑化门槛卡片留白并去除与页内红框重复的浮层 toast，使 5 题进度条、错题温和提示与下方双路径按钮完整落在 1305×863 一屏内且零遮挡；
3. `03/05/11/18`（390×844 移动端）：隐藏窄屏冗余自动存档字样并锁定按钮不折行，底栏恢复单行利落排版；
4. `06-topbar-faqi-copper-locked-1305.png`：顶栏「法器」左侧「可助之域」按卷三上下文动态切换为 ADAS 智驾调研与思维导图查证说明；
5. `09-upload-workbench-1305.png`：参考资料区「网址或页码备注」独立拉宽至整行主宽，并增加页面底部呼吸空间避让右下角悬浮老猴子。

### 关键实测截图索引（均已肉眼逐张复核）

- 序 · 任务书：[01-intro-mission-1305.png](./01-intro-mission-1305.png) ｜ [02-intro-mission-1500.png](./02-intro-mission-1500.png) ｜ [03-intro-mission-390.png](./03-intro-mission-390.png)
- 一 · 资质门槛（首试答错双按钮零泄题）：[04-gate-wrong-dual-buttons-1305.png](./04-gate-wrong-dual-buttons-1305.png) ｜ [05-gate-wrong-390.png](./05-gate-wrong-390.png)
- 三端铜锁（顶栏法器 + 关内铜锁老猴子）：[06-topbar-faqi-copper-locked-1305.png](./06-topbar-faqi-copper-locked-1305.png) ｜ [07-upload-monkey-copper-popover-1305.png](./07-upload-monkey-copper-popover-1305.png)
- 二 · 思维导图呈卷（大图灯箱 + 三视口工作台）：[08-upload-lightbox-preview-1305.png](./08-upload-lightbox-preview-1305.png) ｜ [09-upload-workbench-1305.png](./09-upload-workbench-1305.png) ｜ [10-upload-workbench-1500.png](./10-upload-workbench-1500.png) ｜ [11-upload-workbench-390.png](./11-upload-workbench-390.png)
- 补考通过解锁 & 真实 DeepSeek ADAS 对话：[12-gate-passed-unlocked-1305.png](./12-gate-passed-unlocked-1305.png) ｜ [13-monkey-drawer-empty-adas-1305.png](./13-monkey-drawer-empty-adas-1305.png) ｜ [14-monkey-drawer-deepseek-reply-1305.png](./14-monkey-drawer-deepseek-reply-1305.png)
- 终 · 回顾长卷（封存导图 + 5 题权威解析 + 三视口）：[15-review-scroll-top-1305.png](./15-review-scroll-top-1305.png) ｜ [16-review-scroll-quiz-explanations-1305.png](./16-review-scroll-quiz-explanations-1305.png) ｜ [17-review-scroll-1500.png](./17-review-scroll-1500.png) ｜ [18-review-scroll-390.png](./18-review-scroll-390.png)
- 卷一不受影响抽检：[19-ch1-spotcheck-1305.png](./19-ch1-spotcheck-1305.png)
