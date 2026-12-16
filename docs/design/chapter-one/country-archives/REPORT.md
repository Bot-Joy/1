# 卷一《五洲观澜》46 份真实 PDF 分国别逐年归档 · 实测验收报告

> **验收时间**：2026-12-15  
> **工作树**：`ch1-real-reports`（未执行 `git commit` / `git push`）  
> **本地试玩与查证入口**：`http://127.0.0.1:8906/platform-v2/student.html`（顶栏「材料」或进入卷一后打开随身行囊「材料 · 五洲原典」）

---

## 一、交付清单与规模总览

| 交付类别 | 路径 | 实测规模与说明 |
|---|---|---|
| **确定性提取脚本** | `scripts/extract-ch1-report-archives.py` | 基于 `pypdf 6.21.4`（layout + 低文本页 plain 回退 + 整词元分列表对齐，零固定列宽截断、零 OCR、零模型估算） |
| **全量核验脚本** | `scripts/verify-ch1-archives.py` | 绕过缓存直接重开全部 46 份原 PDF 复检，产出 `verification.json` |
| **浏览器实测脚本** | `scripts/verify-ch1-archives-browser.py` | Orca 内置浏览器三视口实测 + 旧存档 + 禁字诀隔离验证，产出 `browser-verification.json` |
| **机器可读总库** | `platform-v2/assets/ch1-reports/country-archives.json` | 6.31 MiB（schema v2），含来源、47 国元数据、693 年卷、5,979 指标、965 结构要点、578 口径注记、5,104 跨国索引页 |
| **前端静态数据层** | `platform-v2/ch1-country-archives-data.js` | 4.36 MiB 紧凑 JSON，挂接 `window.DAOAN_CH1_ARCHIVES` |
| **前端归档界面** | `platform-v2/ch1-country-archives.js`、`platform-v2/ch1-reports.css` | 严守暗漆金墨与方案 D（松烟浓墨藏朱锋、零圆红点），支持逐年数据归档与原件 PDF 藏卷一键切换、国家分组与重点国别快选、年份与关键词检索、`#page=N` 原页直达及下载 |
| **分国别 Markdown 归档** | `docs/design/chapter-one/country-archives/` | `README.md` 总览矩阵 + 47 份分国别 `.md`（如 `de.md`、`dk.md`、`uk.md`、`us.md`、`fr.md`、`jp.md`、`se.md` 等） |

### 核心归档数据规模（100% 源自真实 PDF 原文）

- **真实 PDF 原件**：**46 份**，合计 **6,022 页**（SHA-256 与 `manifest.json` 100% 一致）
- **归档国家数**：**47 国**（其中 **43 国**含可确证年份统计数据，另有巴西 `br`、印度 `in`、中国 `cn` 3 国如实标注原件未收录独立数据表，严守零编造原则）
- **「国家 × 年份」条目总数**：**693 条**（其中 **691 条**含实证核心指标）
- **可溯源核心指标数**：**5,979 条**（覆盖全年死亡人数、受伤人数、重伤/住院人数、伤亡总人数、致死/伤亡事故起数、相对风险率 `per 100k pop / per billion VKT / per 10k vehicles / per 100M VMT`、WHO 估计死亡及 ITF 2023 上半年暂定值，均附原件文件名、`#page=N` 页码与原文摘录）
- **结构分布要点与口径注记**：**965 条**结构要点 + **578 条**趋势/政策/统计口径注记
- **跨国报告国别索引页**：**5,104 页**（覆盖 ITF 2013–2023 国别专章与汇总表行 + WHO 2023 丹麦页）

---

## 二、真实性全量复检（零幻觉与防截断核验）

运行 `PYTHONPATH=/private/tmp/ch1-pdf-tools python3 scripts/verify-ch1-archives.py`（**不使用任何提取缓存**，直接重开全部 46 份原 PDF 解析 2,188 个被引证页），结果存入 [`verification.json`](verification.json)：

| 核验维度 | 核验次数 | 通过状态 | 说明 |
|---|---:|---|---|
| 原件 `SHA-256` 与总页数 `pageCount` | 46 + 46 | **100% 通过** | 全部 46 份 PDF 与 `manifest.json` 字节级一致 |
| 页码边界 `pageBounds` 与 `#page=N` 链接 `pageLink` | 7,555 + 7,555 | **100% 通过** | 所有页码严格落在 `1..pageCount` |
| 原文摘录逐字核对 `verbatimExcerpt` | 7,555 | **100% 通过** | 每条摘录在新鲜解析的对应 PDF 页原文中逐字存在 |
| 整词元防截断数字核对 `intactNumberToken` | 5,979 | **100% 通过** | 严格正则边界校验 `(?<!\d)VALUE(?!\d)`，彻底杜绝列宽截断残数 |
| 表头逐字核对 `verbatimYearHeader` 与显式年份绑定 `explicitMetricYear` | 5,923 + 5,979 | **100% 通过** | 每一项指标的年份在原表头或原文句中显式可查 |
| 跨国索引页界与逐字核对 `indexPageBounds` / `indexVerbatim` | 5,104 + 5,104 | **100% 通过** | 全部 5,104 条跨国国别索引可直达对应页查证 |
| 本地 `8906` 服务 HTTP 200 检查 | 7 | **100% 通过** | `student.html`、`manifest.json`、`country-archives.json`、`ch1-country-archives-data.js`、`ch1-country-archives.js`、`ch1-reports.js`、`ch1-reports.css` 均返回 200 |
| **总计** | **64,331 项** | **64,331 / 64,331（0 失败）** | 另含固定随机种子 `430410` 的 50 条抽检样本留痕 |

---

## 三、如实披露的解析边界与口径说明

1. **无可用文本层 / 纯图 PDF（2 份整份 + 520 页局部）**：
   - `uk-2016`（28 页，全页无文本层）与 `fr-2021`（205 页，字形映射不可读）共 **2 份**整份 PDF 无法在无 OCR 条件下抽字；其 2016 英国与 2021 法国真实死亡数据已通过 ITF 跨国汇总表补齐并清晰标注来源。
   - 全部 46 份 PDF 中共有 **520 页**封面、空白、纯图或低文本页（分布于 23 份报告中），均未进行 OCR 猜字，并在 `README.md` 与 `country-archives.json` 中逐页列明。
2. **丹麦单国 PDF 性质（7 份）**：
   - 丹麦 2013–2020（缺 2016）7 份单国原件为丹麦统计局《道路交通事故统计方法文档》（Documentation of statistics），用于说明 30 天死亡定义及统计链路，不含当年汇总数字；丹麦历年真实死亡数、2016 缺口及死亡率已完整由 ITF 2013–2023 与 WHO 2023 拆解补齐。
3. **WHO 2023 原件覆盖范围**：
   - 本批提供的 `WHO-global-road-safety-2023.pdf` 共 **1 页**，仅包含 **丹麦** 2021 年国别概况（报告死亡 `130`、WHO 估计 `134 (95% CI 125 - 143)`、估计死亡率 `2.3 / 十万人口` 及道路使用者分布），不含其他国家页或全球总论。
4. **巴西 / 印度 / 中国覆盖边界**：
   - 检索全部 46 份原件后确认：ITF 2013–2023 与上述 1 页 WHO 2023 原件中均无巴西、印度、中国的独立国别专章或年度核心统计数据表（仅存在零星会议地点、参考文献或背景提及）。前端与归档文档均如实标注，绝不编造补数。
5. **口径并列不混同**：
   - 英国单国报告口径为 **Great Britain**，ITF 跨国汇总表为 **United Kingdom**；法国单国报告同时区分 **法国本土（Metropolitan France）** 与 **法国含海外（Mainland + Overseas）**；ITF 2023 表 1 为 **2023 上半年暂定值（不可作全年数）**；所有多版次修订值均并列保留并附原页链接。

---

## 四、Orca 内置浏览器三视口与功能实测留证

运行 `python3 scripts/verify-ch1-archives-browser.py --page 6030c2a2-f9f6-4ecb-8ee1-7a2ed97fbcc7`，完整结果存档于 [`browser-verification.json`](browser-verification.json)：

- **JS 语法与运行时控制台**：`errors = []`，`console.entries = []`（**0 报错、0 警告**）。
- **三视口零横向溢出**：
  - `1305×863`：`scrollWidth = 1305`，`libraryWidth = libraryClient = 1189`
  - `1500×863`：`scrollWidth = 1500`，`libraryWidth = libraryClient = 1340`
  - `390×844`：`scrollWidth = 390`，`libraryWidth = libraryClient = 350`
- **15 个核心国家逐年归档与 `#page=N` 链接全检通过**：德（2022）、丹（2016/2021 WHO）、英（2022）、美（2022）、法（2015）、日（2022）、瑞（2022）、澳、韩、新、挪、荷、西、意、加，以及 `br`/`in`/`cn` 边界披露与「原件 PDF 藏卷」切换（12 份国际报告 + 下载按钮）。
- **卷一七幕玩法、旧存档兼容与打坐禁字诀隔离全通过**：
  - 注入 v3 旧存档（`legacyExtra: 'retain-me'`、`notes.analysis: '旧档原答保留'`）后从关内唤起随身行囊「材料 · 五洲原典」，`guanlanStage` iframe 与 `.proofDesk` DOM 节点保持同一实例（`frameSame: true, nodeSame: true`）、旧存档字节零改写（`rawSame: true`）、七幕步点完整保留（`steps: 7`）。
  - 切入打坐静思幕（`scene: 'sit'`）后唤起行囊查阅丹麦原典：`state.noAiActive === true`、`DaoanChapterPack.getState().noAiLock === true`、`guanlanStage.inert === true`、试图打开法器返回 `false`（禁字诀 AI 封禁丝毫未破）。

### 关键实机截图

#### 1. 德国逐年归档（`1500×863`，默认展开最新完整年 2022 + 2023 上半年暂定标注）
![德国逐年归档 1500x863](archive-de-1500x863.png)

#### 2. 德国逐年归档（`1305×863` 标准笔记本视口）
![德国逐年归档 1305x863](archive-de-1305x863.png)

#### 3. 德国逐年归档（`390×844` 移动端窄屏，零横向溢出）
![德国逐年归档 390x844](archive-de-390x844.png)

#### 4. ITF 跨国拆解重点国别展示（日本 2022 年，含同比变化与 BAC 政策原文）
![日本 2022 ITF 拆解归档](archive-jp-2022-1500x863.png)

#### 5. 丹麦 2021 年多源互证（ITF 2023 + WHO 2023 估计值与死亡率 + 方法文档说明）
![丹麦 2021 WHO 与 ITF 互证](archive-denmark-who-2021.png)

#### 6. 卷一关内随身行囊调用五洲原典（日本，`1500×863`，不离关暗漆浮层）
![卷一关内随身行囊调用日本原典](archive-pack-jp-1500x863.png)

#### 7. 打坐静思禁字诀期间查阅丹麦原典（AI 封禁常驻，无法切入法器）
![打坐静思期间禁字诀隔离验证](archive-meditation-ai-lock.png)
