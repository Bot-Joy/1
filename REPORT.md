# 卷三《智行合一·照妖辨伪》「三阶追问即照妖」升级验收报告（v5）

2026-12-13。在原工作区分支 `mai773769770-tech/ch3-game-and-design-specs` 精准落实试玩交互定案：**彻底移除实体拖拽青铜镜道具与多余按钮，将二幕重塑为「以三阶追问为鉴，逐问散雾显影三层底片」**，完整保留已通过验收的六幕单屏极简架构（一幕逐题、双入口老猴子 AI、三幕辐射脑图、四幕独立自评呈卷、终幕长卷、`1500×863` / `1305×863` 单屏零滚动）。未修改 8899 主线服务，未执行 `git push` / `merge` / `publish`。

## 可玩预览入口（8903 端口运行中）

1. 教师独立登录：[http://127.0.0.1:8903/platform-v2/teacher-login.html](http://127.0.0.1:8903/platform-v2/teacher-login.html)（演示账号 `T202601 / shuyuan2026`）。
2. 卷三隔离预览直达：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3)（独立 `preview:` 存档，已预清理为序幕全新初始态；底栏右侧随时可点「重开本关」二次确认重走）。
3. 卷一回归与六境总图：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher)。
4. 正常学生登录：[http://127.0.0.1:8903/platform-v2/student-login.html](http://127.0.0.1:8903/platform-v2/student-login.html)。

## v5 手术式升级清单

| 模块 / 文件 | 改动内容 |
| --- | --- |
| 资产与道具清理 | 彻底移除序幕前景与二幕拖拽的 `bronze-mirror.png` 贴图、`clip-path` 拖拽透视逻辑、`拖镜照影` 角标、`移镜照影` / `定影显证` / `翻回看宣传语` 按钮，并删除全仓不再引用的 `platform-v2/ch3-zhixing/assets/bronze-mirror.png` |
| `platform-v2/ch3-zhixing/content.js` | 升级至 `demo-v5-2026-12-13`；为四条宣传语拆解 3 层客观、无剧透显影线索（`第一层 · 依据照见`、`第二层 · 边界照见`、`第三层 · 来源与核验要点`），同步更新自评勾选文案 |
| `platform-v2/ch3-zhixing/play.js` & `style.css` | 二幕左栏（47%）重塑为「宣传语 × 三层照妖显影牌」（上部常驻宣传语，下部三层显影匣随右侧三阶追问 1:1 实时联动散雾显影）；右栏（53%）三阶追问宣纸卡主按钮升级为 `追问显影 · 进二阶 →` / `追问显影 · 进三阶 →` / `盖印结案 · 下一条 →`，已完成的阶可随时点回查看修改且不影响已显影层；输入三阶出处简记时就地平滑显影第三层且不丢输入框焦点 |
| 状态与全文文案同步 | 升级草稿至 `schemaVersion: 5`（旧版 v1–v4 自动干净重置回序幕），防缓存参数同步升至 `?v=8` / `?v=5`；全面更新序幕导语、审计令、门槛结果签、老猴子回复、`platform-v2/data.js`、`docs/design/chapter-three.md` 与 `REPORT.md`，统一表述为「以三阶追问为鉴，层层照出宣传背后的真实边界」，零残留「拖镜」「定影」「青铜鉴」字样 |
| `tests/ch3-v5-qa.mjs` | 新建 v5 全自动实机 Chromium 验收脚本：校验零 `bronze-mirror` DOM 与零旧文案残留、逐层显影 `0 → 1 → 2 → 3` 与刷新精确恢复、双路径（0/4 & 4/4 双入口老猴子同步）、辐射脑图、自评呈卷、解锁卷四、四视口单屏硬约束及卷一零改动回归 |

## 实机 Chromium 验收结果（`docs/design/evidence/ch3-v5/qa-result.json`）

全部 **23 次跨视口与关键状态审计 100% 通过**（零横向溢出、零断图、零 `bronze-mirror` DOM、零「拖镜/定影/青铜鉴」残留、零 `打坐静思中/禁字诀`、零 `C07` 内部编号）：

1. **二幕三层递进显影闭环验证（`progressive3LayerRevealVerified`）**：
   - 初始态三层全暗雾封缄（`revealedLevel: 0`）；
   - 完成一阶追依据并点击 `追问显影 · 进二阶 →` → 仅第 1 层显影（`revealedLevel: 1`，2/3 层仍暗雾封缄），回看一阶不影响已显影层；
   - 完成二阶追边界并点击 `追问显影 · 进三阶 →` → 第 1、2 层显影（`revealedLevel: 2`，第 3 层待三阶来源核验）；
   - 三阶填写出处简记后第 3 层就地平滑显影（`revealedLevel: 3`），三层底片全程零印章名称剧透；刷新页面后精确恢复 `revealedLevel: 3`、追问原答与所选印章；盖印结案后自动切至第 2 条初始封缄态。
2. **单屏零滚动硬指标（`1500×863` 与 `1305×863`，iframe 视口高 `803px`）**：
   - 第 0 幕开场与审计令、第 1 幕逐题与结果签、第 2 幕初始封缄/一阶显影/二阶显影/三阶全显影盖印（1500 与 1305 均精确 `stageScrollH === 803`）、第 3 幕辐射脑图、第 4 幕自评呈卷——全部主按钮位于底栏上方（`visibleAboveFooter: true`）且与右下老猴子零重叠（`overlapsFab: false`）。
3. **旧档兼容、双路径与卷一回归**：
   - 预注入旧版 `schemaVersion: 4` 呈卷存档后进入，100% 干净重置为 `schemaVersion: 5` 第 0 幕；
   - 路径 A（0/4 未达门槛，双入口 AI 锁定仍独立通关解锁卷四）→ 底栏「重开本关」→ 路径 B（4/4 达标，双入口老猴子防剧透且同步配额 `1/12 → 2/12`，四条三阶追问 → 辐射脑图 9 连线 → 自评呈卷 → 终幕对照 → 解锁并进入卷四）；
   - `1920×863` 与 `340×863` 零横溢零断图；卷一实机回归通过且 `localStorage` 字节级零改动（`ch1StorageUnchanged: true`）。

## 关键实机截图（`docs/design/evidence/ch3-v5/`）

- 序幕去镜极简开场与审计令：[1500-00-opening.png](docs/design/evidence/ch3-v5/1500-00-opening.png) · [1305-00-opening.png](docs/design/evidence/ch3-v5/1305-00-opening.png) · [1500-00-mission-scroll.png](docs/design/evidence/ch3-v5/1500-00-mission-scroll.png)
- 二幕三阶追问逐层显影全过程：
  - 初始三层全封缄：[1500-02-initial-sealed.png](docs/design/evidence/ch3-v5/1500-02-initial-sealed.png)
  - 一阶后显影第一层（依据照见）：[1500-02-after-step1-layer1.png](docs/design/evidence/ch3-v5/1500-02-after-step1-layer1.png)
  - 二阶后显影两层（依据 + 边界）：[1500-02-after-step2-layer2.png](docs/design/evidence/ch3-v5/1500-02-after-step2-layer2.png)
  - 三阶全显影 + 盖印态（1500 / 1305 / 1920 / 340）：[1500-02-step3-all-revealed-seal.png](docs/design/evidence/ch3-v5/1500-02-step3-all-revealed-seal.png) · [1305-02-step3-all-revealed-seal.png](docs/design/evidence/ch3-v5/1305-02-step3-all-revealed-seal.png) · [1920-02-step3-all-revealed-seal.png](docs/design/evidence/ch3-v5/1920-02-step3-all-revealed-seal.png) · [340-02-step3-all-revealed-seal.png](docs/design/evidence/ch3-v5/340-02-step3-all-revealed-seal.png)
- 三幕辐射脑图、四幕独立自评呈卷与五幕终幕对照：[1500-03-radial-mindmap.png](docs/design/evidence/ch3-v5/1500-03-radial-mindmap.png) · [1500-04-self-eval-submit.png](docs/design/evidence/ch3-v5/1500-04-self-eval-submit.png) · [1500-05-end-compare.png](docs/design/evidence/ch3-v5/1500-05-end-compare.png)（完整数据见 [qa-result.json](docs/design/evidence/ch3-v5/qa-result.json)）。
