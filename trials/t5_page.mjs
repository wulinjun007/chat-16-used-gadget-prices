// t5：页面与价签台检查（v2：发布会式 bento 版面）。node t5_page.mjs <baseUrl> <out.json> [shotDir]
// 用本机已安装的 Chrome（channel: "chrome"）；依赖见 package.json。
import { chromium } from "playwright-core"; import fs from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:47117/"; const outF = process.argv[3] || "t5_result.json"; const shots = process.argv[4];
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || "chrome" });
const checks = []; const ok = (name, cond, detail) => checks.push({ name, ok: !!cond, detail: detail === undefined ? "" : String(detail) });
const host = new URL(base).host;
async function open(w, h, extra) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, acceptDownloads: true, locale: "zh-CN", timezoneId: "Asia/Shanghai" }, extra || {})); const p = await ctx.newPage();
  const errs = [], ext = [], bad = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("request", q => { const u = new URL(q.url()); if (!["data:", "blob:"].includes(u.protocol) && u.host !== host) ext.push(q.url()); });
  p.on("response", r => { if (r.status() >= 400) bad.push(r.status() + " " + r.url()); });
  await p.goto(base, { waitUntil: "networkidle" });
  return { ctx, p, errs, ext, bad };
}
async function down(p, sel) { const [d] = await Promise.all([p.waitForEvent("download"), p.click(sel)]); return { name: d.suggestedFilename(), text: fs.readFileSync(await d.path(), "utf8") }; }
const A = await open(1280, 900); const p = A.p;
await p.click("#b-demo"); await p.waitForSelector(".tag-card");
const cards = await p.$$eval(".tag-card", c => c.map(x => x.textContent)); ok("构造示例出 3 张价签", cards.length === 3, cards.length);
const c1 = cards[0]; ok("D01：在售中位数 ¥2,380，可核实成交 ¥2,175", /¥2,380/.test(c1) && /¥2,175/.test(c1), c1.slice(0, 80));
ok("D01：写明下架 1 个不算成交、成交未证实 1 个", /下架 1 个（不算成交）/.test(c1) && /成交未证实 1 个/.test(c1));
ok("D01：L15 被标异常低价", /L15/.test(c1) && /低于同成色中位数的 65%/.test(c1));
ok("D01：规格不符的行写明未进统计", /未进统计：.*规格不符/.test(c1));
ok("D02：USD 行写明币种不一致；没有成交时写「暂无可核实成交」", /币种不一致/.test(cards[1]) && /暂无可核实成交/.test(cards[1]));
const lad = await p.$$eval(".tag-card >> nth=0 >> .lad", l => l.map(x => x.textContent)); ok("成色阶梯 5 档，95 新为 ×1.00", lad.length === 5 && lad.some(x => /95新×1\.00/.test(x)), lad.join(" | "));
const dots = await p.$$eval(".tag-card >> nth=0 >> .lane:not(.sum) i", l => l.length); ok("价格 × 成色散点：D01 在售 15 个点，其中 1 个红色异常点", dots === 15 && (await p.$$(".tag-card >> nth=0 >> .lane i.flag")).length === 1, dots);
await p.selectOption("#low", "0.6"); const c1b = await p.textContent(".tag-card"); ok("异常低价线改 60% 后结果重算", /低于同成色中位数的 60%/.test(c1b));
await p.selectOption("#low", "0.65");
const csv = await down(p, "#b-out"); const lines = csv.text.replace(/^\ufeff/, "").trim().split("\n"); ok("导出带标记 CSV：表头 + 39 行，含可信度列", lines.length === 40 && /可信度/.test(lines[0]), csv.name);
const tpl = await down(p, "#b-tpl"); ok("下载空模板只有表头", tpl.text.replace(/^\ufeff/, "").trim().split("\n").length === 1 && /挂牌ID/.test(tpl.text));
await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".tag-card"); ok("刷新后数据仍在（只存本机）", (await p.$$(".tag-card")).length === 3);
await p.fill("#csv", "挂牌ID,产品ID,成色,观测日期,价格,状态\nL1,D01,九五新,2026-12-01,2300,在售"); await p.click("#b-run");
ok("成色写错时提示行号，并清掉上一次的价签", /第 2 行：成色只能是/.test(await p.textContent("#msgs")) && (await p.$$(".tag-card")).length === 0);
await p.setInputFiles("#file", { name: "x.csv", mimeType: "text/csv", buffer: Buffer.from(fs.readFileSync(new URL("../data/demo-observations.csv", import.meta.url))) }); await p.waitForFunction(() => document.querySelectorAll(".tag-card").length === 3);
ok("选 CSV 文件也能算，并显示文件名", (await p.$$(".tag-card")).length === 3 && (await p.textContent("#fname")) === "x.csv", "文件名：" + (await p.textContent("#fname")));
// 口径开关：默认 2,175，勾选「下架」→ 2,300，再勾「截图」→ 2,340
const sw0 = await p.textContent("#sw-val"); await p.check("#sw-delist"); const sw1 = await p.textContent("#sw-val"); const d1 = await p.textContent("#sw-delta"); await p.check("#sw-shot"); const sw2 = await p.textContent("#sw-val"); await p.uncheck("#sw-delist"); await p.uncheck("#sw-shot");
ok("口径开关：下架 / 截图计入后成交中位数 2,175 → 2,300 → 2,340，可复原", sw0 === "2,175" && sw1 === "2,300" && sw2 === "2,340" && (await p.textContent("#sw-val")) === "2,175" && /\+5\.7%/.test(d1), [sw0, sw1, sw2, d1].join(" → "));
await p.click("#b-clear"); ok("清空后回到空状态", (await p.textContent("#out")).includes("已清空"));
await p.click("#tab-b"); const n0 = (await p.$$("#m-body tr")).length; ok("型号库显示 100 个", n0 === 100, n0);
await p.selectOption("#m-cat", "相机"); ok("筛选相机剩 10 个", (await p.$$("#m-body tr")).length === 10);
await p.selectOption("#m-cat", ""); await p.fill("#m-q", "switch"); const ns = (await p.$$("#m-body tr")).length; ok("搜索 switch（不分大小写）找到 3 个", ns === 3, ns);
await p.click("#tab-a");
const secs = await p.$$eval("main > section", s => s.map(x => x.id)); ok("验证只在最后一节 #verify", secs[secs.length - 1] === "verify" && secs.filter(x => x === "verify").length === 1, secs.join(","));
const body = await p.textContent("body"); ok("页面标明来源标注，并说明图片为手绘矢量", body.includes("来源：用户 Grok 对话，未独立核验") && body.includes("手绘矢量示意"));
const badge = await p.$$eval("use", u => u.filter(x => !document.getElementById((x.getAttribute("href") || "").slice(1))).length); ok("全部内联图标引用都有对应 symbol", badge === 0, badge + " 个失效");
const nRepos = (await p.$$("details.repo")).length, nRel = (await p.$$("#related .tile")).length, nDs = (await p.$$("#ds li")).length;
ok("仓库榜 18 个、相关项目 10 个、设计系统 Top 50", nRepos === 18 && nRel === 10 && nDs === 50, [nRepos, nRel, nDs].join(" / "));
// 首屏价签与工具结果一致：首屏写 2,380，工具 D01 卡片第一行是 2,380
const heroP = await p.textContent(".hero-side .tag .num"); ok("首屏价签 ¥2,380 与工具 D01 结果一致", /2,380/.test(heroP) && /2,380/.test(c1));
if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.click("#b-demo"); await p.waitForSelector(".tag-card"); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(900); await p.screenshot({ path: shots + "/01-top.png" }); await p.locator("#tool").screenshot({ path: shots + "/02-tool.png" }); await p.locator("#s03").screenshot({ path: shots + "/03-repos.png" }); }
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(900);
await p.addScriptTag({ path: new URL("./node_modules/axe-core/axe.min.js", import.meta.url).pathname });
const ax = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] }, rules: { "color-contrast": { enabled: true } } }); return { v: r.violations.map(v => v.id + "(" + v.nodes.length + ")"), d: r.violations.flatMap(v => v.nodes.slice(0, 4).map(n => n.target.join(" ") + " " + (n.any[0]?.message || "").slice(0, 110))), passes: r.passes.length }; });
ok("axe（WCAG 2.1 AA）0 项违规", ax.v.length === 0, ax.v.length ? ax.v.join(",") + " :: " + ax.d.join(" || ") : "通过 " + ax.passes + " 条规则");
ok("没有 JS 报错", A.errs.length === 0, A.errs.join(" | "));
ok("不请求外部资源", A.ext.length === 0, A.ext.slice(0, 3).join(" "));
ok("没有 4xx/5xx", A.bad.length === 0, A.bad.slice(0, 3).join(" "));
const M = await open(390, 844); await M.p.click("#b-demo"); await M.p.waitForSelector(".tag-card"); const ov = await M.p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
ok("手机宽 390px 无横向溢出（含价签结果）", ov <= 0, ov + "px");
const cellH = await M.p.$eval(".tag-card >> nth=0 >> .tw tbody tr", r => r.getBoundingClientRect().height); ok("手机上挂牌轨迹每行不折行（行高 < 48px）", cellH < 48, Math.round(cellH) + "px");
if (shots) { await M.p.evaluate(() => scrollTo(0, 0)); await M.p.waitForTimeout(700); await M.p.screenshot({ path: shots + "/04-mobile.png" }); await M.p.locator(".tag-card >> nth=0").screenshot({ path: shots + "/05-mobile-card.png" }); }
// 减少动态效果：所有入场元素直接可见，不做位移
const R = await open(1280, 900, { reducedMotion: "reduce" }); await R.p.click("#b-demo"); await R.p.waitForSelector(".tag-card");
const rv = await R.p.evaluate(() => { const els = [...document.querySelectorAll(".reveal")]; const hidden = els.filter(e => getComputedStyle(e).opacity !== "1").length; const strip = document.querySelector(".tag-card .strip"); return { hidden, total: els.length, stripIn: strip && strip.classList.contains("in") }; });
ok("减少动态效果：入场元素直接可见（不做位移）", rv.hidden === 0 && rv.stripIn, JSON.stringify(rv));
await R.ctx.close(); await M.ctx.close(); await A.ctx.close();
await browser.close();
const passed = checks.filter(c => c.ok).length;
fs.writeFileSync(outF, JSON.stringify({ base, at: new Date().toISOString(), passed, total: checks.length, checks }, null, 1));
console.log(passed + "/" + checks.length); checks.filter(c => !c.ok).forEach(c => console.log("FAIL", c.name, c.detail));
