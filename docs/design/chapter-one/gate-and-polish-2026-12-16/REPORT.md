# 卷一收口升级实测验收报告（全六章 30 题门槛真题 + 做法 A 解锁 AI + 归一瘦身 + 呈卷升级）

- **工作树**：`ch1-real-reports`
- **日期**：2026-12-16
- **本地服务**：`http://127.0.0.1:8906`（`scripts/dev-server.py`，DeepSeek 实时安全代理在线，新增 `gateLocked` 403 硬拦截）
- **结构化验证证据**：`docs/design/chapter-one/gate-and-polish-2026-12-16/verification.json`
- **自动化验证脚本**：`scripts/verify-ch1-gate-and-polish-browser.py`

---

## 一、全六章 30 道真实「资质门槛能力测试题」精确入库

- **确定性解析脚本**：`scripts/build-gate-quiz-bank.py`
- **全站共享题库产出**：
  - `platform-v2/gate-quiz-bank.js`（挂载 `window.DAOAN_GATE_QUIZ_BANK`）
  - `platform-v2/assets/gate-quiz-bank.json`
- **逐字核验结果**：
  - 源文档 `门槛能力测试题(1).docx` 共 **217 条非空段落**（1 标题 + 6 关标题 + 30 题 × 7 要素），全部消费且 100% 逐字往返比对通过（`verbatimMatched: true`）。
  - 全 **6 关 × 5 题 = 30 道单选题**，每题均含完整题干、A/B/C/D 四选项、标准答案、原解析，并补充温和无剧透的错题重审方向提示（`hint`）。
  - **零泄题 / 零剧透校验**：未过关前页面 DOM 与提示中绝不出现标准答案字母或原解析文本；仅在学生全对通过后提供可折叠的「查看 5 题原解析复盘」。

---

## 二、卷一落地「做法 A：入关先过 5 题资质门槛解锁 AI（答错可重来）」

1. **流程与体验**：
   - 在卷一《五洲观澜》**「序 · 任务书」之后、「序 · 摇签 / 一 · 译云」之前**接入专属关卡 **「序 · 资质门槛（五题启法 · 唤醒老猴子）」**。
   - 沿用全站《黑神话》暗漆金墨质感、逐题单卡作答、无圆红点、零过程积分惩罚。
   - **答错可随时重来**：故意将第 2 题选错（选 A）递签后，系统不卡死、不打冷冰冰的分数，清楚标出「尚有 1 题需再细审（第 2 题）」，自动跳至错题并给出温和无剧透方向提示；重选 B 再次递签后立即点亮 **「资质已核 · 老猴子法器已启」** 仪式卡并顺滑进入摇签。
2. **三端「法器 ＝ 老猴子（DeepSeek）」+ 服务端硬联动**：
   - **未过门槛前**：
     - 顶栏「法器」导航显示青铜 `锁` 标识，打开工作台呈现「资质未启 · 需过 5 题门槛」锁定态与一键跳去卷一 5 题门槛按钮（`01-topbar-faqi-gate-locked-1305.png`）；
     - 随身行囊「法器 · 老猴子」同步锁定（`DaoanChapterPack.openTool('faqi') === false`），顶栏展示 `资质未启 · 需过 5 题门槛` 徽标；
     - 卷一右下角老猴子头像呈现暗漆铜锁待唤醒态（无红点），点击展开温和浮卡并可一键跳转门槛题（`02-gate-quiz-initial-and-locked-monkey-1305.png`）；
     - 服务端 `POST /api/ai/invoke` 传入 `gateLocked: true` 严格返回 **HTTP 403 `GATE_LOCKED`**；打坐禁字诀 `noAiActive: true` 仍严格返回 **HTTP 403 `NO_AI_LOCKED`**。
   - **通过 5 题门槛后**：三端瞬间同步解锁，当场在 480px 宽敞老猴子抽屉中实发真实 DeepSeek 对话成功（`provider: "deepseek"`，零裸 `**` 符号，开场常用语自动消失，`05-monkey-unlocked-real-deepseek-1305.png`）。
   - **教师/演示快捷通道 & 旧存档平滑兼容**：
     - 演示工具中保留「教师/演示快捷 · 直接通过 5 题资质门槛」开关，方便课堂演示；
     - 注入无 `gate` 字段的旧版已推进存档（`scene: "proof", id: "de"`）后平滑兼容（`legacyCompat: true, isGateLocked: false`），不踢回老用户且 0 JS 报错。

---

## 三、卷一「二 · 归一」清爽瘦身（直击“换算统一尺子”）

- **彻底砍掉重复考题**：移除与门槛第 2 题重复的「环节壹：四大指标选择题 + 三行分母定义连线匹配」及两步子页签（`subTabCount === 0`, `indicatorCardCount === 0`, `defMatchRowCount === 0`）。
- **一屏完整舒适布局**（`06-scale-slim-weighed-1305.png`, `11-scale-slim-1500.png`）：
  - 主标题直白明确：**「换算统一尺子（每 10 万人死亡率）」**；
  - 顶部一句话点明原始亡数反差（如 `德国（2022）2,788 人 vs 挪威（2022）116 人`）；
  - 左侧 2.5D 青铜天平保留原始亡数左盘与「统一尺子 · 每10万人率」玉砝码，亲手换算装入右盘称衡后产生真实物理倾斜，过程严禁弹窗判对错；
  - 右侧下方同步展示 2013–2022 近十年完整年走势微图（保留 `23H1` 暂定值虚线区隔），称衡后主行动钮「携尺入定 · 前往听雪打坐 →」在 `1305×863` 一屏全显不裁切（`sitBtnFullyInView: true`）。

---

## 四、卷一「五 · 个人呈卷」升级为「上传完整项目专题报告（Word / PDF）」主交付区

- **左卷主交付区升级**（`07-report-upload-hero-and-export-1305.png`, `13-report-upload-390.png`）：
  - **视觉主角**：支持点击选择与拖拽上传 `.docx / .doc / .pdf`（最大 20 MB，1.5 MiB 内持久化，大文件自动会话级 Blob 兜底不爆 `localStorage`），展示格式徽标（`PDF` / `DOCX`）、文件名、大小、下载/更换/移除操作，并清晰列出 4 项作业核心要求清单（近十年现状趋势 / 国内外与多国事故率对比 / 事故特点总结 / 图文并茂 · ≥5000 字）。
  - **一键导出本关整理素材（`.md`）**：自动汇总译云近十年笔记、原件年度表、归一换算算式、打坐静思记录与 43 国五洲星图已点亮探索国家真实数据（实测导出 2,113 字符完整 Markdown 草稿）。
  - **轻量可折叠摘要 + 顺滑呈卷**：保留选填「报告核心摘要」，实测上传真实 `.pdf` 专题报告 + 填写右侧自评 20% 反思笺（摘要留白）即可直接钤印呈卷，并在终幕「43 国实证复盘」与「封存报告」中完整回显（`08-end-review-43countries-1305.png`, `09-end-sealed-report-1305.png`）。

---

## 五、安全红线与三视口实测验收清单

| 验收项 | 结果 | 证据 |
| --- | --- | --- |
| 全六章 30 题逐字一致 + 零泄题 | **PASS** | `217/217` 段落往返一致，`hasNoSpoilerAns: true` |
| `.env.local` 忽略未跟踪 & 前端零 `sk-` 泄漏 | **PASS** | `frontendSkLeakCount: 0`，`GET /.env.local` → `404` |
| 后端 `POST /api/ai/invoke` 双 403 硬拦截 | **PASS** | `gateLocked: true` → `403 GATE_LOCKED`；`noAiActive: true` → `403 NO_AI_LOCKED` |
| 一·译云满宽 PDF & 480px 老猴子真实 DeepSeek | **PASS** | `#navpanes=0&view=FitH`，`provider: "deepseek"`，零裸 `**`，开场提示即时移除 |
| 三视口零横向溢出（`1305×863` / `1500×863` / `390×844`） | **PASS** | 8/8 视口检查全部 `scrollWidth === innerWidth` |
| 控制台 JS 报错 | **PASS** | `consoleErrorCount: 0` |
| 边界守卫（未改第五关与其他章节，未 commit/push） | **PASS** | `git status` 核验仅含卷一、题库与代理脚本变更 |

### 留证截图索引（共 13 张，全部肉眼逐张审图通过）
1. `01-topbar-faqi-gate-locked-1305.png` — 未过门槛前顶栏「法器 · 老猴子」锁定态
2. `02-gate-quiz-initial-and-locked-monkey-1305.png` — 卷一 5 题资质门槛首屏 + 铜锁老猴子温和提示卡
3. `03-gate-quiz-wrong-retry-hint-1305.png` — 故意答错第 2 题后的温和方向提示与可重来横幅
4. `04-gate-quiz-passed-unlocked-1305.png` — 全对通关「资质已核 · 老猴子法器已启」仪式卡
5. `05-monkey-unlocked-real-deepseek-1305.png` — 解锁后 480px 老猴子抽屉实发真实 DeepSeek 对话
6. `06-scale-slim-weighed-1305.png` — 瘦身后「二 · 归一」一屏换算 + 2.5D 青铜天平倾斜 + 十年走势微图
7. `07-report-upload-hero-and-export-1305.png` — 升级后「五 · 个人呈卷」PDF 报告上传主角 + 一键导出 `.md` 素材
8. `08-end-review-43countries-1305.png` — 终幕「43 国实证复盘」换算公式与近十年趋势对照
9. `09-end-sealed-report-1305.png` — 终幕「封存报告」专题报告原件与锁定自评 20%
10. `10-gate-quiz-1500.png` — `1500×863` 宽屏资质门槛页
11. `11-scale-slim-1500.png` — `1500×863` 宽屏瘦身后「二 · 归一」
12. `12-gate-quiz-390.png` — `390×844` 移动端资质门槛页
13. `13-report-upload-390.png` — `390×844` 移动端项目专题报告上传与素材导出页
