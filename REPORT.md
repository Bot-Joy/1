# 卷三《智行合一·照妖辨伪》六幕单屏极简重构验收报告（v4）

2026-12-13。在原工作区分支 `mai773769770-tech/ch3-game-and-design-specs` 围绕试玩痛点完成根因排查与全面减法重构：升级至 **6 幕严格单向推进（6 颗进境玉珠、`schemaVersion: 4`）**，根治旧存档残留导致的跳过开场/全章展露问题；重构每一幕为 **1500×863 与 1305×863 桌面单屏收尽** 布局（序幕去冗余方框、一幕单卡逐题作答与原地验明结果签、二幕直达聚焦双栏照妖并去重定影文案、三幕真正横向三层辐射状思维导图 + 右侧紧凑拼装面板、四幕独立单屏个人总结与 20% 自评呈卷、终幕宣纸长卷同步辐射图谱）。未修改 8899 主线服务，未执行 `git push` / `merge` / `publish`。

## 可玩预览入口（8903 端口运行中）

1. 教师独立登录：[http://127.0.0.1:8903/platform-v2/teacher-login.html](http://127.0.0.1:8903/platform-v2/teacher-login.html)（演示账号 `T202601 / shuyuan2026`）。
2. 卷三隔离预览直达：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3)（独立 `preview:` 存档，已预清理为序幕全新初始态；底栏右侧随时可点「重开本关」二次确认重走）。
3. 卷一回归与六境总图：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher)。
4. 正常学生登录：[http://127.0.0.1:8903/platform-v2/student-login.html](http://127.0.0.1:8903/platform-v2/student-login.html)。

## 根因排查与核心改动清单

| 问题 / 模块 | 根因与改动内容 |
| --- | --- |
| 旧存档跳关与流程感缺失 | 旧版 `schemaVersion: 3` 残留存档（含已呈卷状态）会直接恢复至终幕或解锁全部顶栏玉珠，且一幕四题平铺、二幕先展示 2×2 卡片列表。现升级至 `schemaVersion: 4`（遇旧存档干净重置为第 0 幕 `reached: 0`）、严格单幕渲染 DOM、顶部 6 颗玉珠严格单向解锁，并在底栏右侧提供「重开本关」 |
| `platform-v2/ch3-zhixing.js`、`data.js`、`student.html` | 同步 `schemaVersion: 4`、6 幕文案与版本防缓存参数（`?v=7` / `?v=4`）；为第 3 幕（知识图谱）与第 4 幕（总结自评）补充专属老猴子上下文快捷问题与引导回应 |
| 第 0 幕 `序 · 雨夜受命` | 删除开场左侧「宣称话术 / 雨夜实景」两个冗余文字框，恢复电影感深墨负空间 + 两行导语 +「展开审计令 →」+ 右侧雨夜施工实景与青铜鉴；双木轴《审计令》精简为四步路线并保证单屏收尽 |
| 第 1 幕 `一 · 门槛资质` | 删除顶部长说明与 2×2 四题摊开，改为居中单张宣纸试笺**严格一题一题递进**（`第 1 题 / 共 4 题` + 4 枚进度圆点 + 主题小签 + 3 个大选项 + 上/下一题，第 4 题「封存初答 · 验明权限 →」），交卷后原地平滑切换为「验明结果签」（绝不显示单题对错） |
| 第 2 幕 `二 · 宣传语追问` | 取消 2×2 总览页，直达聚焦双栏舞台：顶条 4 枚紧凑宣发签条；左栏（47%）青铜鉴真实 `clip-path` 拖拽透视 + 单行操作（定影后直接切换底片视图与「翻回看宣传语」互切，彻底删除底下重复打印的底片文字框）；右栏（53%）三阶追问每次仅聚焦当前一阶，三阶 4 枚印章单行 4 列排布，结案自动递进下一条 |
| 第 3 幕 `三 · 拼知识图谱` | 彻底替换 4 个巨型方盒，改为左 72% **横向三层辐射状思维导图**（中心主题金框 → 左 2 右 2 紧凑分支胶囊 → 动态 SVG 贝塞尔细曲线连接紧凑双行叶节点，完整展示标题+印章+`×` 且悬停浮层看完整底片/追问）+ 右 28% 紧凑拼装面板（待拼卡、`+ 添加个人节点`、底部常驻「下载图谱 SVG」与「图谱已成 · 前往自评呈卷 →」） |
| 第 4 幕 `四 · 自评呈卷` | 独立单屏专属画面：左 52% 实时高清辐射图谱 SVG 预览 + 四条盖印一览 +「返回微调图谱 / 下载图谱 SVG」；右 48% 暗漆金墨呈卷案台一屏尽览 `1 · 个人核查结论`、`2 · 自评与反思（自评 20% · 随呈卷锁定 + 3 项自评勾选维度 + 反思）`、`钤印正式呈卷 →` 朱砂印主按钮 |
| 第 5 幕 `终 · 辨伪归真` | 保持 `.msCanvas` 宣纸长卷 + 深玉鎏金「根器 · 鼻嗅爱」徽章 + 三页签（同步新版辐射脑图 SVG 与自评勾选留痕）+ 启程卷四入口 |
| `tests/ch3-v4-qa.mjs`、`docs/design/chapter-three.md` | 新建六幕双路径 + 单屏几何硬约束 + 四视口 + 卷一回归全自动真实 Chromium 验收驱动并同步设计规范 |

## 实机 Chromium 验收结果（`docs/design/evidence/ch3-v4/qa-result.json`）

全部 **33 次跨视口与关键状态审计 100% 通过**（零横向溢出、零断图、零 `打坐静思中/禁字诀` 残留、零 `C07` 内部编号）：

1. **单屏完整度硬指标（`1500×863` 与 `1305×863`，iframe 视口高 `803px`）**：
   - 第 0 幕开场与审计令、第 1 幕逐题卡与验明结果签、第 2 幕双栏照妖与三阶盖印、第 3 幕辐射思维导图与右侧面板、第 4 幕图谱预览与自评呈卷——**全部满足 `stageScrollH <= 803`（零垂直溢出），且全部主按钮均位于底栏上方（`visibleAboveFooter: true`）且与右下悬浮老猴子零遮挡（`overlapsFab: false`）**！
2. **旧存档重置与单向流程验证**：
   - 预写入旧版 `schemaVersion: 3` 已呈卷存档后进入，100% 干净重置为 `schemaVersion: 4`、第 0 幕 `序 · 雨夜受命`（`reached: 0`）、顶栏精确 6 颗玉珠且第 1–5 颗全部 `disabled`。
3. **路径 A（门槛未过 0/4）+ 底栏「重开本关」+ 路径 B（门槛通过 4/4）**：
   - 路径 A 逐题选错 → 原地显示「未达启封门槛」、不判单题对错、双入口 AI 保持锁定，仍可独立完成 4 条宣传语追问、辐射脑图拼装、独立自评呈卷并解锁卷四；
   - 点击底栏右侧「重开本关」二次确认 → 干净归零回到序幕；
   - 路径 B 答对 4/4 → 双入口老猴子启封同步（防剧透拒绝泄露印章、行囊法器与右侧抽屉配额 `1/12 → 2/12` 同步）；二幕真 CDP 鼠标拖拽青铜鉴实时更新 `clip-path`（`circle(47px at 447px 204px)` → `circle(47px at 224px 195px)`）、定影与翻回宣传语切换正常且零重复文字；三幕拖拽+点选挂卡+新增个人节点「雨夜施工反射率补查」实时绘出 9 条 SVG 贝塞尔连线并导出 [personal-knowledge-graph.svg](docs/design/evidence/ch3-v4/personal-knowledge-graph.svg)；四幕刷新恢复完整保留图谱、自评勾选与结论，钤朱砂印呈卷进入终幕并跳转卷四。
4. **四视口（`1920`、`1500`、`1305`、`340`）与卷一实机回归**：
   - 全部视口零横溢零断图；卷一验证任务书、`noAiLock` 禁字诀（「打坐 · 禁字诀」与印标「禁」）、`1500/340` 零溢出且 `localStorage` 字节级零改动（`ch1StorageUnchanged: true`）。

## 关键实机截图与导出图谱（`docs/design/evidence/ch3-v4/`）

- 序幕极简开场与审计令：[1500-00-opening.png](docs/design/evidence/ch3-v4/1500-00-opening.png) · [1305-00-opening.png](docs/design/evidence/ch3-v4/1305-00-opening.png) · [1500-00-mission-scroll.png](docs/design/evidence/ch3-v4/1500-00-mission-scroll.png)
- 一幕单卡逐题与原地结果签：[1500-01-threshold-q1.png](docs/design/evidence/ch3-v4/1500-01-threshold-q1.png) · [1500-01-threshold-fail.png](docs/design/evidence/ch3-v4/1500-01-threshold-fail.png) · [1500-01-threshold-pass.png](docs/design/evidence/ch3-v4/1500-01-threshold-pass.png) · [1500-ai-floating-drawer.png](docs/design/evidence/ch3-v4/1500-ai-floating-drawer.png) · [1500-ai-pack-faqi.png](docs/design/evidence/ch3-v4/1500-ai-pack-faqi.png)
- 二幕直达双栏照妖与三阶盖印：[1500-02-mirror-xray-live.png](docs/design/evidence/ch3-v4/1500-02-mirror-xray-live.png) · [1500-02-claim-step1.png](docs/design/evidence/ch3-v4/1500-02-claim-step1.png) · [1500-02-claim-step3-seal.png](docs/design/evidence/ch3-v4/1500-02-claim-step3-seal.png) · [1305-02-claim-step3-seal.png](docs/design/evidence/ch3-v4/1305-02-claim-step3-seal.png)
- 三幕辐射状思维导图与导出 SVG：[1500-03-radial-mindmap.png](docs/design/evidence/ch3-v4/1500-03-radial-mindmap.png) · [1305-03-radial-mindmap.png](docs/design/evidence/ch3-v4/1305-03-radial-mindmap.png) · [1920-03-radial-mindmap.png](docs/design/evidence/ch3-v4/1920-03-radial-mindmap.png) · [personal-knowledge-graph.svg](docs/design/evidence/ch3-v4/personal-knowledge-graph.svg)
- 四幕独立单屏自评呈卷：[1500-04-self-eval-submit.png](docs/design/evidence/ch3-v4/1500-04-self-eval-submit.png) · [1305-04-self-eval-submit.png](docs/design/evidence/ch3-v4/1305-04-self-eval-submit.png)
- 五幕宣纸终幕三签：[1500-05-end-compare.png](docs/design/evidence/ch3-v4/1500-05-end-compare.png) · [1500-05-end-graph.png](docs/design/evidence/ch3-v4/1500-05-end-graph.png) · [1500-05-end-trace.png](docs/design/evidence/ch3-v4/1500-05-end-trace.png)
- 340px 窄屏与卷一回归：[340-00-opening.png](docs/design/evidence/ch3-v4/340-00-opening.png) · [340-01-threshold-q1.png](docs/design/evidence/ch3-v4/340-01-threshold-q1.png) · [340-02-claim-step3-seal.png](docs/design/evidence/ch3-v4/340-02-claim-step3-seal.png) · [340-03-radial-mindmap.png](docs/design/evidence/ch3-v4/340-03-radial-mindmap.png) · [340-04-self-eval-submit.png](docs/design/evidence/ch3-v4/340-04-self-eval-submit.png) · [1500-ch1-regression.png](docs/design/evidence/ch3-v4/1500-ch1-regression.png)（完整数据见 [qa-result.json](docs/design/evidence/ch3-v4/qa-result.json)）。
