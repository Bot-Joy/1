# 卷一《五洲观澜》真实原典接入验收

验收日期：2026-12-15。工作树：`ch1-real-reports`。仅修改卷一舞台、卷一桥接与材料典籍库相关入口，未修改第五关或其他章节实现；未执行 git commit、git push 或远端发布。

## 本地试玩

- 学生登录：[http://127.0.0.1:8906/platform-v2/student-login.html](http://127.0.0.1:8906/platform-v2/student-login.html)。页面已有陆青川演示账号快捷填入，点击「启程入卷」。
- 学生端：[http://127.0.0.1:8906/platform-v2/student.html](http://127.0.0.1:8906/platform-v2/student.html)。顶部「材料」打开原典库；进入卷一任务书后点击「查阅真实原典 PDF」，或使用「行囊 → 材料 · 典籍库」。
- 独立静态服务器：8906，绑定 127.0.0.1；Orca 终端「卷一真实原典 · 8906」设置 keep-open，任务结束后保留。8899、8905 未改动。

## 资料与索引

来源为 `/Users/pm/Desktop/项目作业1-6/项目作业1-附件`。46 份全部按原始字节复制，总计 **202,022,477 字节 / 192.66 MiB / 202.02 MB**，共 **6,022 页**。没有压缩、裁页、重写 PDF 或替换原件。中文标题为便于检索的译题，原文件名同时展示；不是官方中文书名声明。

| 分类 | 份数 | 年份覆盖 | 字节数 |
| --- | ---: | --- | ---: |
| 德国 | 1 | 1970—2022 汇总 | 326,390 |
| 丹麦 | 7 | 2013、2014、2015、2017、2018、2019、2020 | 2,134,704 |
| 英国 | 7 | 2013—2019 | 16,483,640 |
| 美国 | 9 | 2013—2021 | 44,930,659 |
| 法国 | 10 | 2014—2023 | 71,315,016 |
| 国际组织（ITF · WHO） | 12 | ITF 2013—2023 各一份；WHO 2023 一份 | 66,832,068 |

最大文件是 `France-Annual report presentation 2021 results.pdf`，**33,101,519 字节 / 31.57 MiB / 33.10 MB**；法国 2022 年为 22.16 MiB，界面均标记「较大原卷」。全部文件低于 50 MiB。丹麦 2016 年未包含在所供原件中，界面明确标注缺年；2018、2019 两份大小同为 302,563 字节，但 SHA-256 不同，46 份不存在重复哈希。

美国 9 份所供文件带 multipart 上传封装前缀（8 份 PDF 头偏移 149 字节；2015 年偏移 298 字节）。原样保留，未擅自清洗；索引记录 `pdfHeaderOffset`。46 份均可被 pypdf 解析，美国 2013 原件还已在 Orca 原生 PDF 阅读器实际显示封面与 238 页目录，截图见下。

确定性生成脚本：[build-ch1-reports.py](../../../../scripts/build-ch1-reports.py)。结构化清单：[manifest.json](../../../../platform-v2/assets/ch1-reports/manifest.json)，包括分类、机构、年份、覆盖起年、中文译题、原文件名、原目录、字节数、相对 URL、SHA-256、PDF 头偏移；配套 [ch1-reports-data.js](../../../../platform-v2/ch1-reports-data.js) 由同一脚本输出，不另行手编。

## 接入行为与教学边界

- 原典库采用无框暗漆双栏；265px 左目录复用全站方案 D，主标题原生 700 字重，无圆红点。移动端国家目录自然换行，装饰墨纹收于目录范围。
- 全部原典与 6 大分类可切换；年份筛选、升降序、国家/机构/年份/中英文文件名检索、空结果和重置可用。德国汇总按覆盖年份参与筛选。每份显示年份与大小，提供「在线查阅 PDF」新标签链接和带原文件名的「下载原件」，校验折页列出 SHA-256 与精确字节。
- 入章任务书、译云、归一、拼图及其国家卷宗、个人呈卷处均有轻量原典入口。德国、美国跳至本国全年度；其他演示国家（日本、瑞典、巴西、印度）跳至 ITF / WHO，并明确说明本批未含该国单国 PDF，可查跨国报告相关章节。
- 现有七幕练习仍使用明确标注的 2023 教学演示数据，未把新 PDF 年份或内容错误套到既有演示数，也未更换六国签、参考答案、解锁门槛、即时反馈规则或旧存档结构。任务书将「原始交通报告」改为准确的「教学演示摘录」；真实原典的年度范围在资料库清楚列出。
- 继续使用方案 A 行囊的唯一实例与真实材料节点移入/归还机制；不建立另一套浮层、不克隆舞台、不重渲染作答 iframe。查阅不会写入课程进度或提前展示参考答案。原件自主查证不向作答字段自动注入答案。

## 实测结果

1. [HTTP 校验证据](http-verification.json)：学生登录、学生端、卷一入口及配套资产 7 条 URL 均为 200；46/46 PDF 均为 HTTP 200 / application/pdf，网络响应、工作树文件、桌面原件逐字节一致，长度和 SHA-256 与清单一致。
2. [PDF 解析证据](pdf-parse-verification.json)：46/46 原件解析成功，共 6,022 页，保留原始上传封装。
3. [Orca 浏览器验收数据](browser-verification.json)：分类结果依次 46、1、7、7、9、10、12；46 个预览链接、46 个下载链接均指向清单原件。国际组织筛 2023 得 2 份，搜 WHO 得 1 份，无匹配有空态；升序首年 2013，降序首年 2023。
4. 三种尺寸 **1305×863、1500×863、390×844** 的主典籍库及任务书均截图，实测 `documentElement.scrollWidth === innerWidth`，卷一 iframe 同样无横向溢出。移动端纵向滚动保留完整内容与按钮。
5. 旧 v3 存档测试保留原答、分析正文、未知扩展字段及旧 firefly → monkey 迁移；开卷/合卷后舞台 iframe、译云作答节点、存档原字符串均保持一致。测试仅在独立 8906 演示会话临时装载夹具，结束后恢复原始存档。
6. 打坐中打开原典：舞台 inert，原有计时逻辑暂停，`state.noAiActive` 与行囊 `noAiLock` 均保持 true；请求打开法器返回 false，原典保持可读。关闭后回到原场景。
7. [其他场景验收](scene-verification.json)：归一、拼图、呈卷快捷入口、缺单国文件说明、移动端行囊、正式呈卷前终幕答案拦截。每次开合保留同一 iframe 和原答状态。最终捕获控制台无 JS 报错。
8. `git diff --check` 通过。新增 JS 与修改的卷一 JS 在 Orca Chromium 中通过语法解析。无第五关文件改动，无提交或发布。

浏览器验收通过 Orca 内置浏览器完成。由于该版本 Orca 在模拟 viewport 后的后台原生指针操作可能返回 handled=false，分类、输入与场景断言通过该浏览器的 DOM 事件/API 执行，截图仍由实际 Orca 页面渲染生成；不将未命中的原生点击算作通过。登录流程已通过实际按钮操作完成；PDF 阅读器截图为真实原件阅读结果。

复验：先启动 8906 静态服务并在 Orca 登录学生演示会话，再运行 `python3 scripts/verify-ch1-reports.py --output docs/design/chapter-one/real-reports-2026-12-15/http-verification.json`；将对应 Orca page ID 传给 `scripts/verify-ch1-reports-browser.py --page ...` 与 `scripts/verify-ch1-reports-scenes.py --page ...`。生成脚本支持 `--source`，HTTP 校验支持 `--base`、`--source`。

## 截图

| 场景 | 证据 |
| --- | --- |
| 典籍库 · 1305×863 | [library-1305x863.png](library-1305x863.png) |
| 典籍库 · 1500×863 | [library-1500x863.png](library-1500x863.png) |
| 典籍库 · 390×844 | [library-390x844.png](library-390x844.png) |
| 法国 2021 · 搜索与大文件标注 | [library-france-2021-search-1500x863.png](library-france-2021-search-1500x863.png) |
| 入章任务书 · 1305×863 | [chapter-intro-1305x863.png](chapter-intro-1305x863.png) |
| 入章任务书 · 1500×863 | [chapter-intro-1500x863.png](chapter-intro-1500x863.png) |
| 入章任务书 · 390×844 | [chapter-intro-390x844.png](chapter-intro-390x844.png) |
| 行囊 · 美国原典 | [chapter-pack-us-reports-1305x863.png](chapter-pack-us-reports-1305x863.png) |
| 行囊 · 国际组织 · 390×844 | [chapter-pack-international-390x844.png](chapter-pack-international-390x844.png) |
| 译云 · 德国原典快捷入口 | [chapter-proof-germany-1305x863.png](chapter-proof-germany-1305x863.png) |
| 归一 · 原典入口 | [chapter-scale-1305x863.png](chapter-scale-1305x863.png) |
| 拼图 · 原典入口 | [chapter-atlas-1305x863.png](chapter-atlas-1305x863.png) |
| 呈卷 · 原典入口 | [chapter-report-1305x863.png](chapter-report-1305x863.png) |
| 打坐禁字诀 | [chapter-meditation-ai-lock-1305x863.png](chapter-meditation-ai-lock-1305x863.png) |
| 美国原件 PDF 阅读器 | [pdf-us-2013-original-preview.png](pdf-us-2013-original-preview.png) |

## 后续托管建议（尚未执行）

本批二进制新增约 193 MiB，纳入普通 Git 历史会增加克隆与后续维护体积。最大单文件 31.57 MiB 未触及 GitHub 的 50 MiB 警告与 100 MiB 阻止阈值，但超过网页上传单文件 25 MiB 限制，应避免网页逐份上传。[GitHub 大文件官方说明](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)

GitHub Pages 已发布站点上限 1 GB，软带宽限额 100 GB/月；需连同现有美术资产计算总量，不能只看本批 193 MiB。[GitHub Pages 官方限额](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

后续正式托管优先考虑 OSS / S3 兼容对象存储搭配 CDN，维持不可变文件名、SHA-256 清单、`application/pdf`、Range 请求与合理缓存；校内网络可保留静态本地镜像。跨域下载须由对象存储设置 Content-Disposition 或同源代理支持，不能仅依赖跨域 a[download]。当前同源原件链接不作远端迁移，等待主人决定托管方案后另行执行。

## 46 份原件明细

以下大小逐文件从原始字节计量，下载与预览的 URL 完全一致；完整 SHA-256 见 manifest。

| 分类 | 年份 | 大小（MiB） | 原件 |
| --- | --- | ---: | --- |
| 德国 | 1970—2022 | 0.31 | [Traffic and Accidents Data Summary 1970-2022.pdf](../../../../platform-v2/assets/ch1-reports/de/de-1970-2022.pdf) |
| 丹麦 | 2020 | 0.29 | [DNK-Road_Traffic_Accidents_2020.pdf](../../../../platform-v2/assets/ch1-reports/dk/dk-2020.pdf) |
| 丹麦 | 2019 | 0.29 | [DNK-Road_Traffic_Accidents_2019.pdf](../../../../platform-v2/assets/ch1-reports/dk/dk-2019.pdf) |
| 丹麦 | 2018 | 0.29 | [DNK-Road_Traffic_Accidents_2018.pdf](../../../../platform-v2/assets/ch1-reports/dk/dk-2018.pdf) |
| 丹麦 | 2017 | 0.29 | [DNK-Road_Traffic_Accidents_2017.pdf](../../../../platform-v2/assets/ch1-reports/dk/dk-2017.pdf) |
| 丹麦 | 2015 | 0.29 | [DNK-Road_Traffic_Accidents_2015.pdf](../../../../platform-v2/assets/ch1-reports/dk/dk-2015.pdf) |
| 丹麦 | 2014 | 0.29 | [DNK-Road_Traffic_Accidents_2014.pdf](../../../../platform-v2/assets/ch1-reports/dk/dk-2014.pdf) |
| 丹麦 | 2013 | 0.29 | [DNK-Road_Traffic_Accidents_2013.pdf](../../../../platform-v2/assets/ch1-reports/dk/dk-2013.pdf) |
| 英国 | 2019 | 0.97 | [UK-2019 Reported Road Casualties in Great Britain-Main Results.pdf](../../../../platform-v2/assets/ch1-reports/uk/uk-2019.pdf) |
| 英国 | 2018 | 0.64 | [UK-2018 Reported Road Casualties in Great Britain-Main Results.pdf](../../../../platform-v2/assets/ch1-reports/uk/uk-2018.pdf) |
| 英国 | 2017 | 0.86 | [UK-2017 Reported Road Casualties in Great Britain-Main Results.pdf](../../../../platform-v2/assets/ch1-reports/uk/uk-2017.pdf) |
| 英国 | 2016 | 11.66 | [UK-2016 Reported Road Casualties in Great Britain-Main Results.pdf](../../../../platform-v2/assets/ch1-reports/uk/uk-2016.pdf) |
| 英国 | 2015 | 0.63 | [UK-2015 Reported Road Casualties in Great Britain-Main Results.pdf](../../../../platform-v2/assets/ch1-reports/uk/uk-2015.pdf) |
| 英国 | 2014 | 0.52 | [UK-2014 Reported Road Casualties in Great Britain-Main Results.pdf](../../../../platform-v2/assets/ch1-reports/uk/uk-2014.pdf) |
| 英国 | 2013 | 0.45 | [UK-2013 Reported Road Casualties in Great Britain-Main Results.pdf](../../../../platform-v2/assets/ch1-reports/uk/uk-2013.pdf) |
| 美国 | 2021 | 5.99 | [US-2021 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2021.pdf) |
| 美国 | 2020 | 5.20 | [US-2020 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2020.pdf) |
| 美国 | 2019 | 4.89 | [US-2019 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2019.pdf) |
| 美国 | 2018 | 6.30 | [US-2018 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2018.pdf) |
| 美国 | 2017 | 3.71 | [US-2017 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2017.pdf) |
| 美国 | 2016 | 2.73 | [US-2016 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2016.pdf) |
| 美国 | 2015 | 4.62 | [US-2015 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2015.pdf) |
| 美国 | 2014 | 3.64 | [US-2014 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2014.pdf) |
| 美国 | 2013 | 5.76 | [US-2013 Traffic Safety Facts Annual Report.pdf](../../../../platform-v2/assets/ch1-reports/us/us-2013.pdf) |
| 法国 | 2023 | 3.09 | [France-Annual report presentation 2023 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2023.pdf) |
| 法国 | 2022 | 22.16 | [France-Annual report presentation 2022 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2022.pdf) |
| 法国 | 2021 | 31.57 | [France-Annual report presentation 2021 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2021.pdf) |
| 法国 | 2020 | 1.88 | [France-Annual report presentation 2020 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2020.pdf) |
| 法国 | 2019 | 2.06 | [France-Annual report presentation 2019 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2019.pdf) |
| 法国 | 2018 | 1.94 | [France-Annual report presentation 2018 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2018.pdf) |
| 法国 | 2017 | 1.12 | [France-Annual report presentation 2017 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2017.pdf) |
| 法国 | 2016 | 1.69 | [France-Annual report presentation 2016 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2016.pdf) |
| 法国 | 2015 | 1.44 | [France-Annual report presentation 2015 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2015.pdf) |
| 法国 | 2014 | 1.08 | [France-Annual report presentation 2014 results.pdf](../../../../platform-v2/assets/ch1-reports/fr/fr-2014.pdf) |
| 国际组织（ITF · WHO） | 2023 | 3.40 | [ITF-2023-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2023.pdf) |
| 国际组织（ITF · WHO） | 2023 | 0.21 | [WHO-global-road-safety-2023.pdf](../../../../platform-v2/assets/ch1-reports/intl/who-2023.pdf) |
| 国际组织（ITF · WHO） | 2022 | 2.99 | [ITF-2022-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2022.pdf) |
| 国际组织（ITF · WHO） | 2021 | 2.97 | [ITF-2021-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2021.pdf) |
| 国际组织（ITF · WHO） | 2020 | 1.58 | [ITF-2020-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2020.pdf) |
| 国际组织（ITF · WHO） | 2019 | 2.18 | [ITF-2019-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2019.pdf) |
| 国际组织（ITF · WHO） | 2018 | 6.60 | [ITF-2018-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2018.pdf) |
| 国际组织（ITF · WHO） | 2017 | 6.72 | [ITF-2017-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2017.pdf) |
| 国际组织（ITF · WHO） | 2016 | 13.25 | [ITF-2016-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2016.pdf) |
| 国际组织（ITF · WHO） | 2015 | 6.95 | [ITF-2015-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2015.pdf) |
| 国际组织（ITF · WHO） | 2014 | 8.53 | [ITF-2014-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2014.pdf) |
| 国际组织（ITF · WHO） | 2013 | 8.35 | [ITF-2013-road-safety-annual-report.pdf](../../../../platform-v2/assets/ch1-reports/intl/itf-2013.pdf) |
