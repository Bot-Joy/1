# 阿里云部署准备

阿里云控制台首页不是服务器连接地址。实际部署需要 ECS 或轻量应用服务器实例的公网 IP、操作系统、SSH 端口、登录用户名，以及已授权的登录方式。无需提供阿里云主账号密码或 AccessKey。

## 本次部署记录（2026-12-18）

- 已上线：<http://47.109.21.186/daoan/>，Ubuntu 24.04 / Nginx 1.24。
- 客户演示版，六关自由检阅；AI 代理已启用，直接使用公网 IP，不迁移 `demo.773769.xyz`。
- 保留原 `/` 首页与 `/api/` 后端代理；道安素材及离线状态接口均位于 `/daoan/` 下。
- 静态版本目录：`/var/www/daoan-demo/releases/20261218-080208`；当前入口：`/var/www/daoan-demo/current`。
- Nginx 站点：`/etc/nginx/sites-available/socrates`，仅增加 `include /etc/nginx/snippets/daoan-demo.conf;`；独立片段来自 `deploy/aliyun/nginx-subpath.conf`。
- 原配置备份：`/root/daoan-deploy/socrates-20261218-080208.conf.backup`；部署校验记录：`/root/daoan-deploy/deployment-receipt.json`。
- 上传包 SHA256：`a691ce68fb8a59b6dc4a8c41b1160e2e22dd7988a832723d6fbb11342a9e0c4a`。
- 已检查：Nginx 配置、原首页、演示入口、六关切换、卷一/三/五内嵌内容、DeepSeek 状态与真实调用、PDF 的 206 分段读取。浏览器按真实 HTTP 非安全上下文测试。
- 更新时先构建新包、检查校验值，再创建新版本目录并切换 `current`；保留已验证版本以供回退。现有 GitHub Pages 部署及域名解析保持不变。

## 当前准备的版本

本方案迁移现有六关客户演示版：Nginx 提供静态网页和教学素材，并把 `/daoan/api/ai/*` 转发给 `deploy/aliyun/daoan-ai.service` 运行的 Python DeepSeek 代理；右下角菜单支持自由检阅。此包仍不包含数据库、正式账号权限、跨设备成果集中存储或可信学习进度认证。

本地生成：

```powershell
python scripts/package-aliyun-demo.py
```

输出在 `output/aliyun-demo/`：`site.tar.gz`、`SHA256SUMS`、`nginx-demo.conf`。仅包含前端及教学素材，不包括 `.git`、本地输出、密钥和 Python 代理。包内 AI 地址使用 `../api/ai/`，使 `/daoan/platform-v2/` 页面只访问 `/daoan/api/ai/`，不触及原项目的后端。独立站点模板中的 `SERVER_IP_OR_DOMAIN` 需按实际实例替换；本次共用 80 端口，实际采用 `nginx-subpath.conf` 子目录方案。

## 拿到服务器信息后的操作

1. 通过 SSH 只读检查系统、磁盘、已有网站、Nginx/面板及 80/443 端口占用，按实际情况配置，避免覆盖已有站点。
2. 上传并校验 SHA256，将网站解压到独立版本目录 `/var/www/daoan-demo/releases/<版本>/`，用 `current` 链接指向该版本以便回退。
3. 在现有 Nginx 体系中添加独立站点配置，执行 `nginx -t` 通过后再平滑重载。HTTP 先用于公网 IP 验证，不自动改动全局默认站点。
4. 按需要配置阿里云安全组和系统防火墙的 80/443 入站；SSH 仅保留所需管理来源。
5. 检查六关任务菜单、资料加载、PDF 预览、DeepSeek 状态和真实问答，确认后再迁移域名。
6. 切换 `demo.773769.xyz` 时，将指向 `bot-joy.github.io` 的 CNAME 改为指向实例公网 IPv4 的 A 记录。同名 A 与 CNAME 不能并存；保留原配置供回退。根据实际环境签发或安装 TLS 证书，再启用 HTTPS 跳转。

若实例在中国内地，使用自定义域名提供网站服务通常需先完成相应 ICP 备案；应先确认实例地域及域名备案状态，再安排域名切换。迁移期间保留现有 GitHub Pages 部署，避免尚未验证的新服务器取代当前演示入口。
