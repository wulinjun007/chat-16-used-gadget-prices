# chat-16-used-gadget-prices

二手数码价签台

对话 16「二手数码商品价格追踪数据库」：100 个受控规格型号 + 一张观测表模板 + 一个在浏览器里算价格分布、成色价差、异常低价和数据可信度的工具。下架不算成交，没证据的成交也不算。

- 在线：https://wulinjun007.github.io/chat-16-used-gadget-prices/
- 报告：report.md
- 工具：index.html#tool（lib/price.js 为纯函数，可在 node 里 require）
- 型号库：data/products.json；观测表模板：data/observations-template.csv；Table Schema：data/observations.schema.json
- 设计参考：data/design-systems.js（GitHub 上 star 最多的 50 个设计系统/组件库，tools/fetch-design-systems.sh 可重抓）
- 相关项目：samples/related-repos.raw.json（tools/fetch-related-repos.sh 可重抓）

## 2026-12-18 改版

版面改为发布会式 bento：首屏一句话 + 用构造示例算出来的深色价签（价格 × 成色散点、四分位带），其余版块一格一事。
设计系统与动效 token 写在 styles.css 顶部（4pt 间距、发丝线、等宽数字、四档时长、Carbon 三条缓动曲线、prefers-reduced-motion）。
新增版块：全球参考、GitHub 相关项目、设计参考 Top 50。去 AI 味记录 R1–R11 见 iterations/ROUND_LOG.md。

## 测试

```bash
node trials/t1_core.js > trials/t1_result.json          # 20 项单元测试
cd trials && npm i                                       # playwright-core + axe-core，用本机 Chrome
python3 -m http.server 47117                             # 在仓库根目录另开终端
node t5_page.mjs http://127.0.0.1:47117/ t5_result.json  # 31 项页面与工具检查（含 axe WCAG 2.1 AA）
```

Pages 只从 gh-pages 分支根目录发布。代码 MIT。本站不含任何真实价格。对话中的说法：来源：用户 Grok 对话，未独立核验。
