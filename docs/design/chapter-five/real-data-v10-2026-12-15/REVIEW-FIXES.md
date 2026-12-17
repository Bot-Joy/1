# v10 目视复核精准修复

本轮仅修复两处表现问题，缓存标识更新为 `20261215-real-v10-review-fixes`，v=10 保持不变。

- 数据卷判读区上方改为“统计期 · 原表表头”和“四指标合计：149 / 50 / 239 / 541090”。不再渲染包含“总量 / 子集”答案的范围摘要。浏览器分别检查了全区表13和子集表6，判读区之前均无这两个结论词；表13原有封雾与下载禁用仍有效。
- 趋势图右侧标签按2025归一值从高到低排序：受伤人数 → 事故次数 → 死亡人数 → 财产损失。颜色及原值表顺序不变，四条引线两端均严格按纵坐标排序，不存在交叉。

已覆盖原路径补拍两张1305×863截图：

1. [26-release-sealed13.png](evidence/26-release-sealed13.png)
2. [30-release-trend-1305.png](evidence/30-release-trend-1305.png)

相关检查通过：

- `node tests/ch5-real-v10-review-fixes.mjs`：摘要无范围泄题；标签顺序、引线端点顺序及真实2024基数正确。
- `node tests/ch5-real-v10.mjs`：真实数据、反算、上传门槛和存疑机制保持通过。
- `node tests/ch5-five-host.mjs`：宿主与旧档隔离保持通过。
- `tests/ch5-real-v10-review-fixes-ui.py`：原生浏览器定点复测；新缓存标识在iframe和全部模块脚本中生效，8905入口HTTP 200，控制台零报错。
- `git diff --check` 通过。没有重跑完整30图流程，没有提交、推送或发布。

[浏览器断言与HTTP/缓存证据](evidence/review-fixes-results.json) · [单测输出](review-fixes-unit-results.json)
