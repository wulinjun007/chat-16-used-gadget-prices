// 从已核实的元数据生成页面里的两段静态 HTML（仓库榜 18 个、GitHub 相关项目）。
// 用法：node tools/build-fragments.js > /tmp/fragments.html，然后把两段贴进 index.html 对应位置。
// 数据来源：samples/ranked-repos.json（tools 之外的 _repos.py 打分结果）、samples/related-repos.raw.json（tools/fetch-related-repos.sh）
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = n => n.toLocaleString("en-US");

// ---------- 18 个候选仓库 ----------
const ranked = JSON.parse(fs.readFileSync(path.join(root, "samples/ranked-repos.json"), "utf8"));
const stCls = { "实测通过": "pill--ok", "源码或文档可见": "pill--idle" };
const repos = ranked.repos.map((r, i) => `      <details class="repo" id="repo-${r.rank}"><summary><span class="rk">${String(r.rank).padStart(2, "0")}</span><span class="nm">${esc(r.name)}</span><span class="rb" aria-hidden="true"><i class="a" style="width:${r.fit}%"></i><i class="b" style="width:${r.col}%"></i><i class="c" style="width:${r.run}%"></i><i class="d" style="width:${r.mt}%"></i></span><span class="sc">${r.score}</span><span class="meta"><span class="lic">${esc(r.lic)}</span><span>${esc(r.date.slice(0, 10))}</span></span><span class="pill ${stCls[r.status] || ""}">${esc(r.status)}</span><svg class="ic chev" aria-hidden="true"><use href="#i-chev"/></svg></summary><div class="in"><div><p class="lbl">可借的机制</p><p>${esc(r.mech)}。</p><p style="margin-top:8px"><a href="https://github.com/${esc(r.name)}" rel="noopener">${esc(r.name)}</a> · ★ ${fmt(r.stars)} · <code>${esc(r.sha)}</code> · ${esc(r.date)}${r.archived ? "（已归档）" : ""}</p></div><div><p class="lbl">说明</p><p>${esc(r.note)}。</p><p style="margin-top:8px;color:var(--l-ink3)">${esc(r.desc)}</p></div></div></details>`).join("\n");

// ---------- GitHub 相关项目（人工归类；元数据来自 GraphQL 实时查询） ----------
const raw = JSON.parse(fs.readFileSync(path.join(root, "samples/related-repos.raw.json"), "utf8")).data;
const byName = {}; Object.values(raw).filter(Boolean).forEach(r => { byName[r.nameWithOwner] = r; });
const lic = r => !r.licenseInfo ? "未声明许可证" : r.licenseInfo.spdxId === "NOASSERTION" ? "其它" : r.licenseInfo.spdxId;
const RELATED = [
  ["hendt/ebay-api", "官方接口", "eBay 官方 API 的 Node / TypeScript 封装。合规拿挂牌数据的路径是申请 API 访问（Browse API 需要 application access token），而不是爬页面。"],
  ["timotheus/ebaysdk-python", "官方接口", "较早的 eBay Python SDK，2023 年 5 月之后没有新提交；选型时要看它覆盖的是哪一代接口。"],
  ["dgtlmoon/changedetection.io", "变化监控", "自托管的网页变化监控，带价格下降提醒。用之前必须先确认目标平台条款允许，本站不做抓取。"],
  ["clucraft/PriceGhost", "变化监控", "对任意网页做价格追踪的自托管应用，本质是抓取；同样先看条款。"],
  ["Cybrarist/Discount-Bandit", "变化监控", "多用户的自托管价格追踪，覆盖 Amazon、eBay 等；同上。"],
  ["openfoodfacts/open-prices", "开放价格库", "开放的价格数据库：每个价格挂一条证据（proof），证据有类型。本站的「成交证据」列就是从它借的思路。"],
  ["CamDavidsonPilon/lifelines", "方法：删失数据", "生存分析库。下架的挂牌「结局未知」，统计上叫删失（censoring）；数据多了以后可以用它给成交时间建模。"],
  ["ual/hedonic-models", "方法：享乐回归", "房租和房价的享乐模型。把价格拆成「成色、电池、配件」各自的贡献，是同一种方法。"],
  ["matomo-org/device-detector", "型号识别", "把各种写法的设备名归一成规范型号。做 100 个型号的「受控规格」库时，归一化是绕不开的一步。"],
  ["libimobiledevice/libimobiledevice", "设备诊断", "跨平台与 iOS 设备通信的开源协议库。质检环节要自动读设备信息时可以参考。"],
];
const related = RELATED.map(([name, kind, note]) => {
  const r = byName[name]; if (!r) throw new Error("缺元数据：" + name);
  return `      <article class="tile c4"><p class="top"><span class="pill pill--info">${esc(kind)}</span><span class="num">★ ${fmt(r.stargazerCount)}</span></p><h3 style="font-size:16px;word-break:break-all">${esc(name)}</h3><p class="txt small">${esc(note)}</p><p class="sp"></p><p class="cap">${esc(lic(r))} · 最近提交 ${esc(r.pushedAt.slice(0, 10))}${r.isArchived ? " · 已归档" : ""} · <a href="${esc(r.url)}" rel="noopener">GitHub</a></p></article>`;
}).join("\n");

process.stdout.write("<!-- REPOS:START -->\n" + repos + "\n<!-- REPOS:END -->\n\n<!-- RELATED:START -->\n" + related + "\n<!-- RELATED:END -->\n");
