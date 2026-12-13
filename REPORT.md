# 卷三可玩实现与统一规范验收

2026-12-13。已在独立分支 `mai773769770-tech/ch3-game-and-design-specs` 完成统一规范落盘、课程第三章《智行合一·照妖辨伪》的七幕个人可玩闭环，并以明确标识的虚构教学包完成真实 Chromium 验收。基线为 `9a1c596`；未修改其他工作区，未推送、未发布、未打开 PR。

## 本地预览

独立服务使用 **8903**，已放在“卷三预览 · 8903”的保留终端中；原有 **8899** 主线服务保持运行。

1. 打开 [教师独立登录](http://127.0.0.1:8903/platform-v2/teacher-login.html)，用仓库已有演示教师 `T202601 / shuyuan2026` 登录。
2. 点击书院左栏“预览卷三 · 照妖辨伪”，或打开 [第三章隔离预览](http://127.0.0.1:8903/platform-v2/student.html?preview=teacher&chapter=3)。不需要重玩前两章。
3. 完成后可在终幕连续两次确认“另开预览卷”，只重置该教师的卷三预览。

[正常学生入口](http://127.0.0.1:8903/platform-v2/student-login.html) 保留顺序解锁；仓库已有学生演示口令见 README。服务停止后可在本分支根目录执行 `python3 -m http.server 8903 --bind 127.0.0.1` 重新启动。

## 文档与教学来源

统一入口是 [设计与章节制作索引](docs/design/README.md)，README、视觉总纲和架构总纲均已链接并标明实施状态。新增 [统一制作规范](docs/design/chapter-guide.md)、[卷一代码取证基准](docs/design/chapter-one-baseline.md)、[第三章七幕策划](docs/design/chapter-three.md)，区分主人已定、代码已实现、已定待实现、待确认；旧技术总纲继续保持废止标识。

教学主题与成果要求取自 `ARCHITECTURE_V2.md` §3.3/3.4/5.1、`platform-v2/data.js` 的第三章、`teacher.html` 教学包配置，以及旧 `prototype-ia.html/stages.js` 的照妖镜概念。确认第三章为“汽车主动安全技术前沿”，根器“鼻嗅爱”，后继卷四“把脉通衢”。仓库没有客户 V1.0 原件、真实发布会/手册/ODD 实测包、正式前测题库和评分量表，总纲也明确标为待补。

本次 `content.js` 提供有版本号的虚构宣传卷、试验卷和手册卷，持续标注“教学演示，非车型性能或法规依据”。没有编造试验数字、法规条号、真实事故机理、联网回复或评分。新舞台与其行囊不会引用旧数据层未经核验的拟制标准摘句；原有其他章节的通用原型内容仍需后续逐章核验。

## 实现与文件

七幕：雨夜受命 → ADAS 初答 → 青铜照妖鉴阅卷取证及三句宣传判断 → 主动落禁字诀独立静思 → 依据/边界/来源三签追问 → 个人思维导图、结论、自评与正式呈卷 → 原答参考对照、个人成果、修习留痕和卷四导航。

| 文件 | 改动 |
| --- | --- |
| `platform-v2/ch3-zhixing.js` | 按账号/教师预览隔离的存档、平台桥接、进度与根器回写、下一章、第三章上下文安全材料与工具 |
| `platform-v2/ch3-zhixing/index.html/content.js/play.js/style.css` | 进入时加载的七幕舞台、虚构教学包、实际器物操作、导图生成和 SVG/JSON 导出、不可变提交与延迟参考 |
| `platform-v2/student.html` | 第三章真实入口、单顶栏与行囊回调、封禁恢复、顺序状态及卷二既有成果入口的持久化解锁桥接 |
| `platform-v2/chapter-pack.css` | 卷一/卷三共用舞台尺寸，所有复用章节窄屏顶栏统一 60px，保持单顶栏 |
| `platform-v2/teacher.html/data.js` | 教师直接隔离预览链接、第三章实际可玩状态映射 |
| `README.md / DESIGN_AND_FRAMEWORK.md / ARCHITECTURE_V2.md / docs/design/*.md` | 权威索引、实施状态、规范和分幕策划 |
| `tests/ch3-browser-ui.mjs`、`tests/README.md` | 可重放的真实鼠标/键盘验收驱动与使用边界 |

复用基线中的定制青铜鉴、AEB 白描卷、鼻根图腾和卷一场景/头像，无新增外部图片，无新增大美术下载。第三章舞台资源进入 iframe 才加载，首页只额外加载轻量 adapter。卷一七幕目录与其游戏代码保持原样。

过程初答、宣传判断、独思和追问逐步封存。正式呈卷生成包含个人 SVG 导图、材料版本、原答、引用、结论和自评的快照；结束后原答与自评锁定。长结论自动撑开阅读，实测 1104 字恢复后编辑区高度 1396px，内容未被截断。页脚始终可导出当前卷宗，保存失败明确提示；多标签冲突拒绝旧页覆盖。

## 实际浏览器验收

使用同一真实 Chromium（Chrome 158）task space，以 CDP 设置并读取真实 `innerWidth/innerHeight`。定位后通过 `Input.dispatchMouseEvent` 与 `Input.insertText` 点击和输入，没有注入完成状态；高层浏览器封装会恢复原生视口，因此改用同一浏览器的 CDP 输入与截图。每张正式截图等待浮层转场完成。

| 视口 | 实际覆盖 | 结果/证据 |
| --- | --- | --- |
| 1920×1080 | 七幕首通、三卷摘证、三条判断、实际材料浮层、禁字法器阻断、三追问、千字成果、呈卷、原答参考、首页重入、卷四 | 通过；[结果 JSON](docs/design/evidence/desktop-1920.json)、[首屏](docs/design/evidence/ch3-1920-opening.png)、[呈卷后对照](docs/design/evidence/ch3-1920-review.png) |
| 1500×863 | 同上完整主要流程 | 通过；[结果 JSON](docs/design/evidence/desktop-1500.json)、[镜台](docs/design/evidence/ch3-1500-mirror.png)、[个人成果](docs/design/evidence/ch3-1500-work.png) |
| 1305×863 | 同上完整主要流程，另验静思中回首页、刷新与重入封禁 | 通过；[结果 JSON](docs/design/evidence/desktop-1305.json)、[跨首页封缄](docs/design/evidence/ch3-1305-home-seal.png)、[禁字行囊](docs/design/evidence/ch3-1305-sealed.png) |
| 340×863 | 首屏、镜台材料长卷、实际工具浮层、导图呈卷页、章末与导图缩放；另验卷四共用顶栏及设置 | 抽验通过；[首屏](docs/design/evidence/ch3-340-opening.png)、[实际材料浮层](docs/design/evidence/ch3-340-pack.png)、[个人导图](docs/design/evidence/ch3-340-work.png)、[设置](docs/design/evidence/shared-340-settings.png) |

三种桌面均刻意选择错误前测 `['1','0','0']` 和“证据支持”判断，仍可自然走到正式呈卷；作答期间没有正确数量、判对错提示或参考对照。正式呈卷后明确验证参考开放，并逐字段比较初答、宣传理由与独立静思原文；自评和评价缺项保留待评，卷四正常开放与导航。终幕三折签分离回顾，JSON 中最终 `referenceShown:false` 是当时激活“个人成果”折签，`referenceReleased:true` 已记录参考开放验证。

正常学生用仓库试跑账号完成卷一真实器物操作（采用现有“快速试玩”跳过 300 秒等待，永久保留试玩标记）、首块拼图与呈卷，经卷二既有通用成果入口提交后顺序解锁卷三，再完整完成卷三并进入卷四。见 [学生流程结果](docs/design/evidence/student-flow.json) 与 [卷一回归呈卷](docs/design/evidence/ch1-1500-regression-submitted.png)。这验证了现有入口与顺序桥接，不表示卷二已制作成新的完整沉浸章节。

另外实际验证：

- 镜台刷新后保留三份证据和原答；回首页再次进入恢复已呈卷回顾。
- 材料浮层 `activeTool` 确实打开，iframe 进入 inert/暂停状态；合卷后草稿与内部滚动位置一致。
- 独思中法器有朱砂封条和“AI 暂退”提示；回首页和刷新仍封禁，封签后解除本节点锁。
- 教师三席使用各自 `preview:` 存档；教师预览、重开预览前后学生卷三快照保持一致，正常学生初始卷三仍锁定。
- 实际点击下载 [个人导图 SVG](docs/design/evidence/C07-student-diagram.svg)，文件与提交快照完全一致，XML 解析有效。
- 无登录会话的独立 localhost origin 直访第三章，被转到学生登录；教师工作台直访被转到教师登录。
- 卷一主入口、七幕与共享音效开关正常；设置浮层单一视听 Tab 可用；窄屏卷四共用顶栏实测 60px，无双顶栏。
- 验收页面未见横向溢出、断图；最终桌面全流程未记录应用脚本异常或本地资源 4xx/5xx。音效遵守界面开关，验收后恢复开启。
- 新脚本及宿主 inline scripts 语法解析通过，`git diff --check` 通过；生产代码与文档未写入本机用户名绝对路径或密钥。

## 待补与验证边界

正式车企资料、完整 ODD 实测、正式 ADAS 题库、经核验的标准原文、客户评分量表仍待客户提供。第三章正式静思时长未定，本版为无倒计时独立思考，不套用卷一 300 秒，也不宣称已经完成服务端计时核验。

当前仍是静态本机原型：没有真实后端鉴权、跨设备同步、文件上传服务、DeepSeek 联网、自动 AI 评分或真实双师批阅回流；AI 统一显示未接入，避免权限状态侧漏前测判定。生成的个人导图 SVG 是本次可提交的完整思维导图成果，是否另收外部附件待正式教学包确认。

340px 是指定页面抽验，并非所有交互的完整窄屏首通；未做真实课堂并发、跨设备、其他浏览器或服务端测试。存储失败与多标签旧页覆盖防护已实现，尚未进行额度耗尽故障注入及系统性并发测试。卷二及卷四至卷六仍使用现有通用原型内容；未把它们声称为本次新完成的可玩章。
