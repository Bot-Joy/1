# 卷一《一 · 译云》满宽 PDF、老猴子宽敞聊天抽屉与真实 DeepSeek 安全代理验收报告（2026-12-16）

## 一、改动范围与文件清单

仅修改 `ch1-real-reports` 工作树内的卷一、公共法器/老猴子组件、本地安全代理与 `.gitignore`，未改动第五关及其他无关章节，未执行 `git commit` / `git push`：

- `.gitignore`：显式补充 `.env.local`（与 `.env.*` 双重防护，确保密钥不被 Git 跟踪）。
- `scripts/dev-server.py`（新增）：零外部依赖 Python 标准库本地开发服务器（`ThreadingHTTPServer` + `urllib.request`，监听 `127.0.0.1:8906`），提供：
  - 完整静态文件服务、精确 `application/pdf` MIME 与 HTTP `Range`（`206 Partial Content`）分段传输，并拒绝经 HTTP 访问 `.env*` / `.git` 等隐藏文件（返回 `404`）；
  - `GET /api/ai/status`：仅返回 `{ ok, configured, provider, model }`，严禁泄露 Key 或前缀；
  - `POST /api/ai/invoke`：`noAiActive === true` 时服务端硬拦截返回 HTTP `403`（`NO_AI_LOCKED`）；合规请求从工作树 `.env.local` 读取 `DEEPSEEK_API_KEY`，拼接服务端隐藏「老猴子契约 System Prompt」与当前关卡/国家上下文及多轮历史，调用 `https://api.deepseek.com/chat/completions`（`model: "deepseek-chat"`，`temperature: 0.4`）。
- `platform-v2/monkey-agent.js`：升级为异步 `POST /api/ai/invoke` 代理调用与 `/api/ai/status` 实时探活；内置 XSS 安全的基础 Markdown 渲染器（`renderMarkdown`，清晰呈现标题、加粗、斜体、列表、行内代码，杜绝裸露 `**`）；发送即刻渲染用户气泡与「推演中…」动画态，收到真实回复后同步写入三端共享历史与 `state.aiLogs`；纯静态离线无代理环境优雅降级到本地规则引擎。
- `platform-v2/ch1-guanlan/reports.js` & `play.js` & `embedded.css`：
  - 左侧 PDF 阅读器 `iframe#fullPdfFrame` 及 `全屏 ↗` 链接统一附带 `#navpanes=0&view=FitH`（不含 `#page=`，自动隐藏浏览器左侧目录缩略图栏并满宽铺开），`下载 ↓` 保持纯净原始 PDF 路径；
  - 删除 PDF 上方冗余的「ITF 国际年报 ... 共80页」整行与「可用 Ctrl/Cmd+F ...」大横条，压缩为极简单行紧凑头栏（实测高度 `37px`，左侧 `94.7%` 高度与 `100%` 宽度归还 PDF 正文）；
  - 卷一老猴子抽屉升级为右侧全高滑出抽屉（桌面 `480px` 宽 × `761px` 高，占视口高 `94.8%`，配柔和暗漆遮罩边缘、按 `Esc` / 点遮罩 / 点 `×` 均可收起，顶部带「新开对话」按钮与 `DeepSeek 实时已连通` 标识）；
  - 常用语仅在空对话欢迎态（`messages.length === 0`）呈现在聊天气泡区内；点选任意常用语或发送第一条消息后立即彻底消失（DOM `count === 0`），仅点「新开对话」回空会话时恢复。
- `platform-v2/student.html` & `platform-v2/chapter-pack.css`：
  - 同步升级顶栏与随身行囊「法器 · 老猴子」聊天工作台：右栏聊天区加宽至约 `66.4%–67.6%`（修复此前 `chapter-pack.css` 旧 `1.05fr .95fr` 挤压聊天区的问题）、正文 `14.5px / line-height 1.75`、统一干净 Markdown 渲染与「推演中…」态；常用语同样仅在空会话欢迎态展示，进入聊天即刻彻底移除。
- `platform-v2/ch1-wuzhou.js` & `platform-v2/ch1-guanlan/index.html`：刷新静态资源版本参数（`?v=14` / `?v=7`），避免浏览器缓存旧文件。
- 已平滑切换原 `8906` 静态服务（保留于工作树既有终端「卷一真实原典 · 8906」）为 `python3 scripts/dev-server.py --port 8906`。

---

## 二、安全与接口实测结果（来源：`verification.json`）

| 校验项 | 实测结果 |
| :--- | :--- |
| `.gitignore` 包含 `.env.local` 且 `git check-ignore` 命中、未被 Git 跟踪 | 通过（`gitignoreHasEnvLocal: true`, `envLocalUntracked: true`） |
| `platform-v2/` 全量 `.js/.html/.css` 零密钥泄漏（`sk-...` 扫描） | 通过（`frontendSkLeakCount: 0`） |
| HTTP 直接请求 `GET /.env.local` | 通过（返回 HTTP `404` 拒绝访问） |
| `GET /api/ai/status`（仅返回连通状态，零 Key 片段） | 通过（HTTP `200`, `configured: true`, `provider: "deepseek"`） |
| 真实 PDF 分段传输（`Range: bytes=0-1023`） | 通过（HTTP `206`, `Content-Type: application/pdf`） |
| 打坐禁字诀服务端硬拦截（`POST /api/ai/invoke`, `noAiActive: true`） | 通过（HTTP `403`, `error: "NO_AI_LOCKED"`） |
| 顶栏法器真实 DeepSeek 英文原句翻译 | 通过（`provider: "deepseek"`, 耗时 `4482 ms`, `replyLen: 815`, 裸 `**`: `false`, 常用语 DOM `0`） |
| 卷一抽屉点选常用语 + 德英原句翻译（连续两轮真实 DeepSeek） | 通过（`providers: ["deepseek", "deepseek"]`, 耗时 `2645 ms` / `2926 ms`, 裸 `**`: `false`, 常用语 DOM `0`） |
| 打坐禁字诀期间三端硬封锁（顶栏 + 行囊 + 卷一悬浮老猴子） | 通过（顶栏朱砂封条、行囊 `openTool('faqi') === false`、关内悬浮根物理隐藏、`send().blocked === true`） |
| 全程浏览器控制台与页面报错 | `consoleErrorCount: 0`, `pageErrorCount: 0` |
| 三视口横向溢出检验（`1305×863`、`1500×863`、`390×844`） | 全部 9 组视口测量 `scrollWidth === innerWidth`（零横向溢出） |

---

## 三、逐图视觉验收摘要（共 14 张实测截图）

1. `01-faqi-empty-welcome-1305.png`：顶栏「法器 · 老猴子」空会话欢迎态，左栏契约精炼、右栏宽敞（占 `66.4%`），`DeepSeek 实时已连通` 状态清晰，4 枚常用语仅作为轻量开场建议置于消息区内。
2. `02-faqi-deepseek-reply-1305.png` & `03-faqi-deepseek-reply-1500.png`：发送真实英文原句翻译后，常用语彻底消失，DeepSeek 回复的加粗、列表、行内代码渲染干净无裸露 `**`，底部状态栏完整落在视口内（`footBottom: 821 / 863`）。
3. `04-ch1-proof-de-fullwidth-1305.png` & `05-ch1-proof-de-fullwidth-1500.png`：卷一德国单国 PDF 左侧目录缩略图栏完全隐藏，页面按满宽比例清晰铺开；顶部仅 1 行极简头栏（高 `37px`，PDF 正文区占 `94.7%` 高度）。
4. `06-ch1-proof-de-itf2023-1305.png`：切换至 `ITF 2023` 后仍维持 `#navpanes=0&view=FitH`，104% 满宽大字清晰无缩略图栏。
5. `07-ch1-monkey-drawer-welcome-1305.png`：卷一老猴子右侧全高滑出抽屉（`480×761px`），配柔和暗漆遮罩边缘、顶部 `DeepSeek 实时已连通` 徽标与空会话开场建议。
6. `08-ch1-monkey-drawer-deepseek-1305.png` & `09-ch1-monkey-drawer-deepseek-1500.png`：在抽屉内完成两轮真实 DeepSeek 问答（含德英原句 `2.788 Getötete` 翻译与欧洲千分位提醒），常用语彻底隐藏，排版舒展易读，无裸露 `**`。
7. `10-ch1-pack-faqi-synced-1305.png`：随身行囊「法器 · 老猴子」与关内 4 条真实对话实时同步，右栏宽敞（`731×683px`，占 `67.6%`），常用语彻底隐藏。
8. `11-ch1-meditation-noai-locked-1305.png`：卷一打坐五分点炉入定后，关内悬浮老猴子彻底隐藏，顶栏/行囊同步朱砂封缄，调用拦截提示清晰。
9. `12-faqi-mobile-390.png`、`13-ch1-proof-de-mobile-390.png`、`14-ch1-monkey-drawer-mobile-390.png`：`390×844` 移动端下顶栏法器、卷一紧凑头栏与满宽 PDF、老猴子全高抽屉均排版工整、占位符不裁切、零横向溢出。
