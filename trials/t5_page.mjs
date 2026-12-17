// t5：页面与价签台检查。node t5_page.mjs <baseUrl> <out.json> [shotDir]
import { chromium } from "playwright-core"; import fs from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:47116/"; const outF = process.argv[3] || "t5_result.json"; const shots = process.argv[4];
const browser = await chromium.launch({ executablePath: process.env.HOME + "/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome" });
const checks = []; const ok = (name, cond, detail) => checks.push({ name, ok: !!cond, detail: detail === undefined ? "" : String(detail) });
const host = new URL(base).host;
async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, locale: "zh-CN", timezoneId: "Asia/Shanghai" }); const p = await ctx.newPage();
  const errs = [], ext = [], bad = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("request", q => { const u = new URL(q.url()); if (!["data:", "blob:"].includes(u.protocol) && u.host !== host) ext.push(q.url()); });
  p.on("response", r => { if (r.status() >= 400 && !r.url().endsWith("favicon.ico")) bad.push(r.status() + " " + r.url()); });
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
await p.selectOption("#low", "0.6"); const c1b = await p.textContent(".tag-card"); ok("异常低价线改 60% 后结果重算", /低于同成色中位数的 60%/.test(c1b));
await p.selectOption("#low", "0.65");
const csv = await down(p, "#b-out"); const lines = csv.text.replace(/^\ufeff/, "").trim().split("\n"); ok("导出带标记 CSV：表头 + 39 行，含可信度列", lines.length === 40 && /可信度/.test(lines[0]), csv.name);
const tpl = await down(p, "#b-tpl"); ok("下载空模板只有表头", tpl.text.replace(/^\ufeff/, "").trim().split("\n").length === 1 && /挂牌ID/.test(tpl.text));
await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".tag-card"); ok("刷新后数据仍在（只存本机）", (await p.$$(".tag-card")).length === 3);
await p.fill("#csv", "挂牌ID,产品ID,成色,观测日期,价格,状态\nL1,D01,九五新,2026-12-01,2300,在售"); await p.click("#b-run");
ok("成色写错时提示行号，并清掉上一次的价签", /第 2 行：成色只能是/.test(await p.textContent("#msgs")) && (await p.$$(".tag-card")).length === 0);
await p.setInputFiles("#file", { name: "x.csv", mimeType: "text/csv", buffer: Buffer.from(fs.readFileSync(new URL("../data/demo-observations.csv", import.meta.url))) }); await p.waitForFunction(() => document.querySelectorAll(".tag-card").length === 3);
ok("选 CSV 文件也能算，并显示文件名", (await p.$$(".tag-card")).length === 3 && (await p.textContent("#fname")) === "x.csv", "文件名：" + (await p.textContent("#fname")));
await p.click("#b-clear"); ok("清空后回到空状态", (await p.textContent("#out")).includes("已清空"));
await p.click("#tab-b"); const n0 = (await p.$$("#m-body tr")).length; ok("型号库显示 100 个", n0 === 100, n0);
await p.selectOption("#m-cat", "相机"); ok("筛选相机剩 10 个", (await p.$$("#m-body tr")).length === 10);
await p.selectOption("#m-cat", ""); await p.fill("#m-q", "switch"); const ns = (await p.$$("#m-body tr")).length; ok("搜索 switch（不分大小写）找到 3 个", ns === 3, ns);
await p.click("#tab-a");
const secs = await p.$$eval("main > section", s => s.map(x => x.id)); ok("验证只在最后一节 #verify", secs[secs.length - 1] === "verify" && secs.filter(x => x === "verify").length === 1, secs.join(","));
const body = await p.textContent("body"); ok("页面标注「AI 生成」和「来源：用户 Grok 对话，未独立核验」", (body.match(/AI 生成/g) || []).length >= 2 && body.includes("来源：用户 Grok 对话，未独立核验"));
if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.click("#b-demo"); await p.waitForSelector(".tag-card"); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: shots + "/01-top.png" }); await p.locator("#tool").screenshot({ path: shots + "/02-tool.png" }); await p.locator("#s03").screenshot({ path: shots + "/03-repos.png" }); }
await p.evaluate(() => { document.querySelectorAll("img").forEach(i => i.loading = "eager"); window.scrollTo(0, document.body.scrollHeight); }); await p.waitForTimeout(1500);
const badImg = await p.$$eval("img", els => els.filter(e => !e.complete || e.naturalWidth === 0).map(e => e.getAttribute("src")));
ok("全部图片加载成功", badImg.length === 0, (await p.$$("img")).length + " 张" + (badImg.length ? "，失败：" + badImg.join(",") : ""));
await p.addScriptTag({ path: new URL("./node_modules/axe-core/axe.min.js", import.meta.url).pathname });
const ax = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } }); return { v: r.violations.map(v => v.id + "(" + v.nodes.length + ")"), d: r.violations.flatMap(v => v.nodes.slice(0, 3).map(n => n.target.join(" ") + " " + (n.any[0]?.message || "").slice(0, 90))), passes: r.passes.length }; });
ok("axe（WCAG 2.1 AA）0 项违规", ax.v.length === 0, ax.v.length ? ax.v.join(",") + " :: " + ax.d.join(" || ") : "通过 " + ax.passes + " 条规则");
ok("没有 JS 报错", A.errs.length === 0, A.errs.join(" | "));
ok("不请求外部资源", A.ext.length === 0, A.ext.slice(0, 3).join(" "));
ok("没有 4xx/5xx", A.bad.length === 0, A.bad.slice(0, 3).join(" "));
const M = await open(390, 844); await M.p.click("#b-demo"); await M.p.waitForSelector(".tag-card"); const ov = await M.p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
ok("手机宽 390px 无横向溢出（含价签结果）", ov <= 0, ov + "px");
const cellH = await M.p.$eval(".tag-card >> nth=0 >> .tw tbody tr", r => r.getBoundingClientRect().height); ok("手机上挂牌轨迹每行不折行（行高 < 48px）", cellH < 48, Math.round(cellH) + "px");
if (shots) { await M.p.evaluate(() => scrollTo(0, 0)); await M.p.screenshot({ path: shots + "/04-mobile.png" }); await M.p.locator(".tag-card >> nth=0").screenshot({ path: shots + "/05-mobile-card.png" }); }
await browser.close();
const passed = checks.filter(c => c.ok).length;
fs.writeFileSync(outF, JSON.stringify({ base, at: new Date().toISOString(), passed, total: checks.length, checks }, null, 1));
console.log(passed + "/" + checks.length); checks.filter(c => !c.ok).forEach(c => console.log("FAIL", c.name, c.detail));
