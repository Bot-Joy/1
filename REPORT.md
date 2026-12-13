# 卷三《智行合一·照妖辨伪》五幕重构与双入口老猴子 AI 验收报告

2026-12-13。在原工作区分支 `mai773769770-tech/ch3-game-and-design-specs` 完成卷三《智行合一·照妖辨伪》按最终拍板方案的彻底重构：取消打坐与禁字诀、改为 **5 幕结构（5 颗进境玉珠）**、实现 **ADAS 门槛资质控双入口老猴子 AI（行囊「法器」+ 舞台右侧悬浮老猴子抽屉实时共享对话）**、**宣传语与三阶追问合二为一（青铜照妖鉴实时 `clip-path` 透视显影 + 实体盖印）** 及 **轻量拼装式可视化知识图谱与真正可视化图谱 SVG 导出**。未修改 8899 主线服务，未执行 `git push` / `merge` / `publish`。

## 可玩预览入口（8903 端口运行中）

1. 教师独立登录：[http://127.0.0.1:8903/platform-v2/teacher-login.html](http://127.0.0.1:8903/platform-v2/teacher-login.html)（演示账号 `T202601 / shuyuan2026`）。
2. 卷三隔离预览直达：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3)（独立 `preview:` 存档，不碰学生进度；终幕双击「另开预览卷」可重玩体验双路径）。
3. 卷一回归与六境总图：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher)。
4. 正常学生登录：[http://127.0.0.1:8903/platform-v2/student-login.html](http://127.0.0.1:8903/platform-v2/student-login.html)。

## 核心改动清单

| 文件 | 改动内容 |
| --- | --- |
| `platform-v2/chapter-pack.js`、`chapter-pack.css` | 新增通用 `gateLocked`（门槛锁法器，印标「锁」+ 提示「须通过 ADAS 门槛资质后启封」），与卷一 `noAiLock`（打坐·禁字诀，印标「禁」）完全隔离；新增行囊「法器」交互式老猴子对话容器样式并修复移动端抽屉关闭态视口偏移 |
| `platform-v2/data.js`、`student.html` | 更新卷三 `requiredMeditations: 0`、五幕文案与首页脚标；将卷三 `faqi` 工具接入同步老猴子对话并妥善归还清理钩子 |
| `platform-v2/ch3-zhixing.js` | 重构卷三宿主桥接与共享 `DaoanCh3.ai` 会话总线（教学演示离线模拟网关 + 预留 DeepSeek 代理接口），实现行囊「法器」与右侧悬浮老猴子抽屉的会话、配额与场景/宣传语上下文实时双向同步 |
| `platform-v2/ch3-zhixing/content.js`、`play.js`、`style.css`、`index.html` | 全新五幕引擎（`schemaVersion: 3` 平滑兼容旧版草稿）：序幕实景冲突 + 共享双木轴《审计令》→ 一幕 4 题 ADAS 门槛资质（不判单题对错、不剧透）→ 二幕 4 条宣传语总览 + 聚焦工作台（青铜照妖鉴实时 `clip-path: circle(R at X Y)` 指针拖拽/触控透视显影 + 定影显证 + 一/二/三阶追问与 4 枚实体盖印）→ 三幕暗漆金线可视化知识图谱（拖拽/点选挂卡、实时 SVG 贝塞尔连线、手动添加补充节点、导出真正可视化图谱 SVG、朱砂印呈卷）→ 终幕 `.msCanvas` 宣纸三签回顾（原答对照 + 封存图谱 + 三主体待评态留痕 + 解锁卷四）与右侧悬浮老猴子 AI 抽屉 |
| `platform-v2/ch3-zhixing/assets/` | 保留 `rain-road.png`、`rain-desk.png`、`bronze-mirror.png`、`cinnabar-seal.png`；复用 `ch1-guanlan/assets/old-monkey-avatar.jpg` 与 `assets/root_03_nose.png`；清理已零引用的 `rain-quiet.png` 与 `evidence-scroll.png` |
| `tests/ch3-v3-qa.mjs`、`docs/design/chapter-three.md`、`docs/design/chapter-guide.md` | 新增双路径 + 四视口 + 卷一回归全自动真实 Chromium 验收脚本并同步设计规范文档 |

## 实机 Chromium 验收结果（`docs/design/evidence/ch3-v3/qa-result.json`）

全部 29 次跨视口与关键状态审计 **100% 通过**（零横向溢出、零断图、零 `打坐静思中/禁字诀` 残留、零 `C07` 内部编号）：

1. **路径 A（门槛未过 · `1500×863`）**：
   - 序幕验证顶栏精确 5 颗玉珠、行囊「法器」与悬浮老猴子双锁且均提示「须通过 ADAS 门槛资质后启封」；
   - 一幕刻意全错提交（0/4）→ 验证不判单题对错、不泄露参考答案、提示「未达启封门槛」且两处 AI 入口继续锁定；
   - 不依赖 AI 完整跑通二幕 4 条宣传语追问盖印、三幕拼知识图谱与呈卷、终幕展开原答对照并解锁卷四。
2. **路径 B（门槛通过 · 双入口 AI 同步 + 真指针照妖 + 可视化知识图谱 + 刷新恢复）**：
   - 一幕答对 4/4 通过门槛 → 行囊「法器」与右侧悬浮老猴子头像同步启封；
   - 右侧老猴子抽屉发问试探「直接要标准答案与印章」→ 老猴子拒绝剧透、未出现任何标准印章名；切至顶栏行囊「法器」确认同一会话与配额（`1/12`）即时同步，并在行囊「法器」发第 2 轮提问，验证双入口配额同步至 `2/12`；
   - 二幕点开「暴雨夜 AEB 宣称」，真实 CDP 鼠标指针拖拽青铜照妖鉴触发 `#xrayReveal` 实时 `clip-path` 变化（`circle(50px at 457px 155px)` → `circle(50px at 279px 150px)`），同屏拉起右侧老猴子确认感知当前宣传语并互动；完成全部 4 条三阶追问盖印并刷新恢复通过；
   - 三幕验证 HTML5 拖拽挂卡 + 点选挂卡 + 手动新增自定义节点「雨夜施工反射率补查」，实测画布实时绘出 9 条 SVG 贝塞尔连线；真实下载导出可视化知识图谱 [personal-knowledge-graph.svg](docs/design/evidence/ch3-v3/personal-knowledge-graph.svg)（含中心主题、4 分支贝塞尔曲线与全部已挂/补充节点，无 `C07`）；刷新恢复后钤印呈卷，终幕展开发布后原答对照并跳转卷四。
3. **四视口检查（`1920`、`1500`、`1305`、`340`）**：
   - 5 幕全视口严格校验 `hostInnerWidth <= width` 且零横溢、零断图；`340` 窄屏实测宣传语总览、照妖工作台、拉起全宽右侧老猴子抽屉、知识图谱与终幕长卷均清晰顺畅。
4. **卷一（`五洲观澜`）实机回归**：
   - 真实打开卷一验证共享双木轴任务书、随身行囊、`noAiLock` 禁字诀（「打坐 · 禁字诀」与印标「禁」）、`1500`/`340` 零溢出零断图，且 `localStorage` 前后字节级完全一致（`ch1StorageUnchanged: true`）。

## 关键实机截图与导出图谱（`docs/design/evidence/ch3-v3/`）

- 序幕与门槛锁态：[1500-00-opening.png](docs/design/evidence/ch3-v3/1500-00-opening.png) · [1500-00-mission-scroll.png](docs/design/evidence/ch3-v3/1500-00-mission-scroll.png) · [1500-00-gate-locked.png](docs/design/evidence/ch3-v3/1500-00-gate-locked.png)
- 门槛未过 vs 通过：[1500-01-threshold-fail.png](docs/design/evidence/ch3-v3/1500-01-threshold-fail.png) · [1500-01-threshold-pass.png](docs/design/evidence/ch3-v3/1500-01-threshold-pass.png)
- 双入口老猴子 AI 同步：[1500-ai-floating-drawer.png](docs/design/evidence/ch3-v3/1500-ai-floating-drawer.png) · [1500-ai-pack-faqi.png](docs/design/evidence/ch3-v3/1500-ai-pack-faqi.png) · [1500-02-claim-with-monkey.png](docs/design/evidence/ch3-v3/1500-02-claim-with-monkey.png)
- 宣传语照妖透视与三阶追问盖印：[1500-02-claims-overview.png](docs/design/evidence/ch3-v3/1500-02-claims-overview.png) · [1500-02-mirror-xray-live.png](docs/design/evidence/ch3-v3/1500-02-mirror-xray-live.png) · [1500-02-claim-step1-pinned.png](docs/design/evidence/ch3-v3/1500-02-claim-step1-pinned.png) · [1500-02-claim-step3-seal.png](docs/design/evidence/ch3-v3/1500-02-claim-step3-seal.png)
- 可视化知识图谱拼装与呈卷：[1500-03-knowledge-graph.png](docs/design/evidence/ch3-v3/1500-03-knowledge-graph.png) · [1500-03-knowledge-graph-submit.png](docs/design/evidence/ch3-v3/1500-03-knowledge-graph-submit.png) · [personal-knowledge-graph.svg](docs/design/evidence/ch3-v3/personal-knowledge-graph.svg)
- 终幕宣纸回顾三签：[1500-04-end-compare.png](docs/design/evidence/ch3-v3/1500-04-end-compare.png) · [1500-04-end-graph.png](docs/design/evidence/ch3-v3/1500-04-end-graph.png) · [1500-04-end-trace.png](docs/design/evidence/ch3-v3/1500-04-end-trace.png)
- 340px 窄屏关键态：[340-00-opening.png](docs/design/evidence/ch3-v3/340-00-opening.png) · [340-01-threshold.png](docs/design/evidence/ch3-v3/340-01-threshold.png) · [340-02-claims-overview.png](docs/design/evidence/ch3-v3/340-02-claims-overview.png) · [340-02-claim-workbench.png](docs/design/evidence/ch3-v3/340-02-claim-workbench.png) · [340-02-monkey-drawer.png](docs/design/evidence/ch3-v3/340-02-monkey-drawer.png) · [340-03-knowledge-graph.png](docs/design/evidence/ch3-v3/340-03-knowledge-graph.png) · [340-04-end-compare.png](docs/design/evidence/ch3-v3/340-04-end-compare.png)
- 卷一回归与多视口抽证：[1500-ch1-regression.png](docs/design/evidence/ch3-v3/1500-ch1-regression.png)（同目录另存 `1920-*` 与 `1305-*` 完整五幕截图及 [qa-result.json](docs/design/evidence/ch3-v3/qa-result.json)）。
