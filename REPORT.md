# 卷三《智行合一·照妖辨伪》实机重做与统一规范验收报告

2026-12-13。在独立分支 `mai773769770-tech/ch3-game-and-design-specs`（基线 `9a1c596`）已完成卷三《智行合一·照妖辨伪》按定稿卷一（`platform-v2/ch1-guanlan/`）实机标准的七幕重做、6 项雨夜施工情境专属美术新制、共享实体任务书模块抽取、卷一回归验证及四视口真实 Chromium 验收。未修改其他工作区，未执行 `git push`、未合并 `main`、未发布。

## 可玩预览入口

本地预览服务运行在 **8903** 端口（原有 **8899** 主线服务保持未动）：

1. 教师独立登录：[http://127.0.0.1:8903/platform-v2/teacher-login.html](http://127.0.0.1:8903/platform-v2/teacher-login.html)（演示账号 `T202601 / shuyuan2026`）。
2. 卷三隔离预览直达：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3)（无需重玩卷一、卷二；独立 `preview:` 存档，不写入学生进度；终幕连续两次点击「另开预览卷」可仅重置当前教师的卷三预览）。
3. 卷一回归与六境入口：[http://127.0.0.1:8903/platform-v2/student.html?preview=teacher](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher)。
4. 正常学生登录：[http://127.0.0.1:8903/platform-v2/student-login.html](http://127.0.0.1:8903/platform-v2/student-login.html)（保留顺序解锁规则）。

服务停止后可在本分支根目录运行 `python3 -m http.server 8903 --bind 127.0.0.1` 重启。

## 规范边界与文档索引

- 统一入口：[docs/design/README.md](docs/design/README.md)
- 统一制作规范：[docs/design/chapter-guide.md](docs/design/chapter-guide.md) — 已明确写入「**通用模块复用**（单顶栏/行囊、玄石音、双木轴任务书、存档桥接契约） vs **章节专属美术新制**（雨夜实景、透明可交互器物、专属题目与导图）」的边界规则。
- 卷一代码取证基准：[docs/design/chapter-one-baseline.md](docs/design/chapter-one-baseline.md)
- 卷三分幕策划与资产台账：[docs/design/chapter-three.md](docs/design/chapter-three.md)
- 材料与浮层关闭转场专项复核：[docs/design/materials-review.md](docs/design/materials-review.md)

## 逐幕新图与复用模块清单

| 幕 | 卷三新制专属美术（`platform-v2/ch3-zhixing/assets/`） | 复用通用模块 |
| --- | --- | --- |
| 序·雨夜受命（开场 + 审计令） | `rain-road.png`、`bronze-mirror.png` | `platform-v2/ritual-scroll.js/css`（卷一抽取的实体双木轴任务书）、`chapter-pack.js/css`、`sfx.js` |
| 一·问道初答 | `rain-desk.png`、`evidence-scroll.png` | `chapter-pack.js/css`、`sfx.js`、宣纸分签语法 |
| 二·照妖取证 | `rain-desk.png`、`bronze-mirror.png`（真拖拽/触控）、`evidence-scroll.png` | `chapter-pack.js/css`（行囊/典籍库冻结）、`sfx.js`、卷一原卷显文与摘录契约 |
| 三·禁字静思 | `rain-quiet.png`、`cinnabar-seal.png` | `chapter-pack.js/css`（跨刷新禁字封禁与出定清提示）、`sfx.js` |
| 四·三签叩问 | `rain-desk.png`、`evidence-scroll.png` | `chapter-pack.js/css`、`sfx.js`、宣纸问签语法 |
| 五·织卷呈卷 | `rain-desk.png`、`cinnabar-seal.png` | `chapter-pack.js/css`、`sfx.js`、左右宣纸案卷+朱砂印呈卷语法 |
| 终·辨伪归真 | `rain-desk.png`（衬底）；复用基线 `platform-v2/assets/root_03_nose.png`（深玉鎏金徽章） | `ritual-scroll.css`（`.msCanvas` 宣纸长卷）、`chapter-pack.js/css`、`sfx.js` |

### 专属资产来源（2026-12-13）

6 项卷三专属美术均于 2026-12-13 通过 GPT 生图接口按卷一暗漆金墨风格新制，无画面文字、无对错暗示、仓库无密钥：

- 背景 3 张（`1672×941` RGB PNG）：`rain-road.png`（雨夜施工路段与雨亭案台）、`rain-desk.png`（雕花漆案与雨夜施工窗景）、`rain-quiet.png`（收镜香炉与雨夜独思窗景）。
- 独立透明器物 3 件（RGBA 真透明 PNG，经人工逐张与浅/深底叠图核验，无白边/黑底/矩形拼贴痕）：`bronze-mirror.png`（`1199×1312`，青铜照妖鉴）、`evidence-scroll.png`（`1536×1024`，朱绳证据卷轴）、`cinnabar-seal.png`（`1312×1199`，朱砂瑞兽印）。

## 核心代码改动

| 文件 | 改动说明 |
| --- | --- |
| `platform-v2/ritual-scroll.js`、`platform-v2/ritual-scroll.css` | 从卷一原样抽取共享实体双木轴任务书模块，卷一与卷三共用同一木轴、纸面、路线图与展开动效 |
| `platform-v2/ch1-guanlan/index.html`、`play.js`、`scene.css` | 接入共享 `ritual-scroll.js/css`，保持卷一七幕视觉、响应规则与存档逻辑完全一致 |
| `platform-v2/chapter-pack.js` | 解除禁字诀（`setNoAiLock(false)`）时同步清除残留的「打坐静思中 · AI 暂退」底部提示，避免带入下一幕 |
| `platform-v2/ch3-zhixing/index.html`、`content.js`、`play.js`、`style.css` | 接入 6 项雨夜专属美术与共享任务书；重做七幕层级与宣纸/漆案材质；实现青铜鉴真实指针拖拽、原卷命中判定、340 窄屏触控与点击/键盘替代；右侧镜台桌面吸顶防滚动裁切；终幕「鼻嗅爱」深玉徽章高对比呈现；去除面向学生的 `C07` 内部编号与项目交付话术 |
| `platform-v2/ch3-zhixing.js`、`platform-v2/data.js` | 保持既有账号/预览存档桥接与卷四解锁不变，清理学生可见文案中的内部样本编号 |
| `tests/rain-rework-ui.mjs`、`tests/rain-prop-input.mjs`、`tests/ch1-visual-baseline.mjs`、`tests/ch3-browser-ui.mjs` | 四视口实机首通验收、青铜鉴真拖拽与 340 触控实测、卷一视觉基线与零存档污染核验驱动 |

## 卷一 vs 新卷三同视口（1500×863）对照与七幕实机截图

全部新截图位于 `docs/design/evidence/rain-rework/`，已逐张人工复核：

### 卷一与新卷三同视口（1500×863）关键对照

| 环节 | 卷一基准（`ch1-guanlan`） | 新卷三实机（`ch3-zhixing`） |
| --- | --- | --- |
| 实体任务书 | [ch1-1500-00-real-mission.png](docs/design/evidence/rain-rework/ch1-1500-00-real-mission.png)（真实打开） | [1500-00-mission-order.png](docs/design/evidence/rain-rework/1500-00-mission-order.png)（真实点击展开） |
| 原卷取证与器物交互 | [ch1-1500-fixture-proof.png](docs/design/evidence/rain-rework/ch1-1500-fixture-proof.png)（内存视觉夹具） | [1500-02-mirror.png](docs/design/evidence/rain-rework/1500-02-mirror.png) / [1500-mirror-carried.png](docs/design/evidence/rain-rework/1500-mirror-carried.png) / [1500-mirror-drop-revealed.png](docs/design/evidence/rain-rework/1500-mirror-drop-revealed.png)（真实拖拽） |
| 禁字静思 | [ch1-1500-fixture-sit.png](docs/design/evidence/rain-rework/ch1-1500-fixture-sit.png)（内存视觉夹具） | [1500-03-quiet-before.png](docs/design/evidence/rain-rework/1500-03-quiet-before.png) / [1500-03-independent-sealed.png](docs/design/evidence/rain-rework/1500-03-independent-sealed.png) |
| 呈卷钤印 | [ch1-1500-fixture-report.png](docs/design/evidence/rain-rework/ch1-1500-fixture-report.png)（内存视觉夹具） | [1500-05-weave-report.png](docs/design/evidence/rain-rework/1500-05-weave-report.png) |
| 终幕回顾长卷 | [ch1-1500-fixture-end.png](docs/design/evidence/rain-rework/ch1-1500-fixture-end.png)（内存视觉夹具） | [1500-06-review-scroll.png](docs/design/evidence/rain-rework/1500-06-review-scroll.png) / [1500-sealed-personal-work.png](docs/design/evidence/rain-rework/1500-sealed-personal-work.png) |

### 卷三七幕完整实机截图（主视口 `1500×863` 及多视口抽证）

- 序·雨夜受命：[1500-00-rain-opening.png](docs/design/evidence/rain-rework/1500-00-rain-opening.png) · [1500-00-mission-order.png](docs/design/evidence/rain-rework/1500-00-mission-order.png) · [340-00-rain-opening.png](docs/design/evidence/rain-rework/340-00-rain-opening.png) · [340-00-mission-order.png](docs/design/evidence/rain-rework/340-00-mission-order.png)
- 一·问道初答：[1500-01-case-answer.png](docs/design/evidence/rain-rework/1500-01-case-answer.png) · [340-01-case-answer.png](docs/design/evidence/rain-rework/340-01-case-answer.png)
- 二·照妖取证：[1500-02-mirror.png](docs/design/evidence/rain-rework/1500-02-mirror.png) · [1500-mirror-carried.png](docs/design/evidence/rain-rework/1500-mirror-carried.png) · [1500-mirror-drop-revealed.png](docs/design/evidence/rain-rework/1500-mirror-drop-revealed.png) · [1500-material-promo.png](docs/design/evidence/rain-rework/1500-material-promo.png) · [1500-material-test.png](docs/design/evidence/rain-rework/1500-material-test.png) · [1500-material-manual.png](docs/design/evidence/rain-rework/1500-material-manual.png) · [1500-pack-open.png](docs/design/evidence/rain-rework/1500-pack-open.png) · [340-02-mirror.png](docs/design/evidence/rain-rework/340-02-mirror.png) · [340-mirror-touch-revealed.png](docs/design/evidence/rain-rework/340-mirror-touch-revealed.png)
- 三·禁字静思：[1500-03-quiet-before.png](docs/design/evidence/rain-rework/1500-03-quiet-before.png) · [1500-no-ai-seal.png](docs/design/evidence/rain-rework/1500-no-ai-seal.png) · [1500-03-independent-sealed.png](docs/design/evidence/rain-rework/1500-03-independent-sealed.png) · [340-03-quiet-before.png](docs/design/evidence/rain-rework/340-03-quiet-before.png)
- 四·三签叩问：[1500-04-question-slips.png](docs/design/evidence/rain-rework/1500-04-question-slips.png) · [340-04-question-slips.png](docs/design/evidence/rain-rework/340-04-question-slips.png)
- 五·织卷呈卷：[1500-05-weave-report.png](docs/design/evidence/rain-rework/1500-05-weave-report.png) · [1920-05-weave-report.png](docs/design/evidence/rain-rework/1920-05-weave-report.png) · [1305-05-weave-report.png](docs/design/evidence/rain-rework/1305-05-weave-report.png) · [1500-map-preview.png](docs/design/evidence/rain-rework/1500-map-preview.png) · [340-05-weave-report.png](docs/design/evidence/rain-rework/340-05-weave-report.png)
- 终·辨伪归真：[1500-06-review-scroll.png](docs/design/evidence/rain-rework/1500-06-review-scroll.png) · [1500-sealed-personal-work.png](docs/design/evidence/rain-rework/1500-sealed-personal-work.png) · [340-06-review-scroll.png](docs/design/evidence/rain-rework/340-06-review-scroll.png) · 实测导出导图 [personal-map.svg](docs/design/evidence/rain-rework/personal-map.svg)

同批次另留存 `1920-00..06*.png` 与 `1305-00..06*.png` 完整七幕截图及结果 JSON（[flow-result.json](docs/design/evidence/rain-rework/flow-result.json)、[prop-input-result.json](docs/design/evidence/rain-rework/prop-input-result.json)、[ch1-visual-scope.json](docs/design/evidence/rain-rework/ch1-visual-scope.json)）。

## 实际验证范围与边界（如实区分，不夸大）

1. **卷三主流程真实首通（`1500×863`）**：在真实 Chromium（ego-browser）通过 CDP 真实鼠标点击、键盘输入完成从序幕到终幕的全程首通（未注入完成状态）：刻意选择不支持的初答 `['1','0','0']` 与「证据支持」判断仍可正常推进；呈卷前全程 `referenceShown: false`；验证了镜台刷新恢复、随身行囊典籍库打开与 iframe `inert` 原位冻结、禁字诀跨刷新法器封禁与出定清除提示、长结论（30 行重复段落）自动撑高无截断、真实点击下载 [personal-map.svg](docs/design/evidence/rain-rework/personal-map.svg)（无 `C07` 编号）、正式呈卷锁定原答并开放参考对照、返回首页重入恢复终幕以及解锁并跳转卷四。
2. **青铜鉴真实拖拽与 340px 触控实测**：通过 `tests/rain-prop-input.mjs` 实测指针从 `.mirror-object` 拖放至 `.evidence-reader` 命中照见 `宣传卷`（[1500-mirror-carried.png](docs/design/evidence/rain-rework/1500-mirror-carried.png)、[1500-mirror-drop-revealed.png](docs/design/evidence/rain-rework/1500-mirror-drop-revealed.png)），并切换 `340×863` 开启触控模拟实测轻触青铜鉴照见 `试验卷`（[340-mirror-touch-revealed.png](docs/design/evidence/rain-rework/340-mirror-touch-revealed.png)）。
3. **四视口排版与无断图审计（`1500 / 1920 / 1305 / 340`）**：`flow-result.json` 记录了 9 个关键状态 × 4 视口 = 36 次自动化排版审计，全部 `overflow: false`、`stageOverflow: false`、`broken: []`；其中 `1920 / 1305 / 340` 属于随主流程切换视口后的排版/裁切/可读性与截图核验（另含 `340` 镜面真实触控），并非在 `1920 / 1305 / 340` 各独立重跑一遍全流程输入。
4. **卷一（五洲观澜）回归验证**：在 `http://127.0.0.1:8903/platform-v2/student.html?preview=teacher` 真实打开卷一，确认共享 `DaoanRitual.mission` 双木轴任务书渲染完整（`1500` 与 `340` 均无横溢/断图）、随身行囊展开与材料浮层冻结/关闭正常、玄石音开关正常；其余 6 幕对照图（`ch1-1500-fixture-*.png`）通过拦截内存 `persist` 的隔离视觉夹具生成用于同视口构图核验，全过程 `localStorage` 前后字节级完全一致（`CH1_STORAGE_UNCHANGED: true`），未破坏任何既有存档。
5. **既有待补与原型边界**：正式车企宣传/手册/ODD 实测包、ADAS 正式题库、经核验标准原文、正式评分量表、服务端鉴权、跨设备同步、真实 DeepSeek 联网及双师批阅后端仍按总纲保持待配置/待实现状态，未伪造真实分数或上线能力；卷二及卷四至卷六仍为既有通用原型内容。
