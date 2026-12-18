# 客户演示：GitHub Pages

部署仓库为 `Bot-Joy/1`，发布代码来自 `feat/bot-joy-dev`。工作流为 `.github/workflows/customer-demo-pages.yml`，不会修改 `main` 或其他仓库的网站。

2026-12-18：已成功发布并验证六关菜单；管理员已手动保存自定义域名，GitHub 默认网址已返回到 `demo.773769.xyz` 的跳转。目前待域名管理员添加下表 CNAME，再由 GitHub 校验 DNS、签发证书并启用 HTTPS。默认网址在绑定后也会跳转到自定义域名。

## 首次启用

1. 仓库管理员打开 <https://github.com/Bot-Joy/1/settings/pages>，将 **Build and deployment → Source** 设为 **GitHub Actions**。
2. 工作流使用管理员已配置的 **Settings → Environments → feat/bot-joy-dev** 环境；该环境仅允许 `feat/bot-joy-dev` 分支部署。原有 `github-pages` 环境的保护保持原样。
3. 推送本次流程或重跑对应的 Actions。工作流会构建约 385 MB 的静态浏览器文件并发布。
4. 工作流发布成功后，会尝试用仅限当前仓库的 Pages 权限保存 `demo.773769.xyz`。成功后，Actions Summary 会列出 DNS 记录。如果 `Configure customer domain` 步骤提示权限不足，管理员须在 Pages 设置的 **Custom domain** 填写该域名并保存。静态输出也包含相同的 `CNAME`；使用 Actions 发布时，单独的 CNAME 文件不能代替 Pages 平台设置。

## 域名后台记录

在 `773769.xyz` 的 DNS 后台添加：

| 类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| CNAME | `demo` | `bot-joy.github.io` |

记录值不带 `https://`、仓库名或网页路径。若已有同名 A/AAAA/CNAME 冲突记录，应先核对原用途，再替换。

普通子域名绑定不一定需要 TXT。只有 GitHub 在账号域名验证页面明确要求时，才添加其生成的 TXT 主机名和验证值，不预填或编造验证值。DNS 核验通过、证书签发后，在 Pages 设置中开启 **Enforce HTTPS**。

## 演示范围与验证

- 根地址进入 `platform-v2/student.html?review=1`，可用右下角菜单自由检阅六关。
- 仅构建版本控制下的网页和教学素材，不发布本地日志、输出目录、Python 服务或凭据。
- 公开自由检阅仅在生成目录 `dist-demo/` 中开启，正式源代码的本机限制保持原样。
- 老猴子使用现有离线回复；GitHub Pages 不执行 Python 代理，也没有服务器数据库。学生成果不在不同设备之间同步。
- `robots.txt` 和网页元信息请求搜索引擎不要收录，此演示站仍是公开可访问的网址。
- 本地构建：`node scripts/build-static-demo.mjs`。在 `dist-demo/` 启动静态服务即可验证。
- 自定义域名启用后用 `https://demo.773769.xyz/` 检阅；首次配置完成前，以 GitHub Pages 设置页实际显示的部署状态为准。
