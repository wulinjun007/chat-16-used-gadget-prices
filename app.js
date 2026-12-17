(function () {
"use strict";
var P = window.Jiaqian, $ = function (s) { return doc(s) }, doc = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var PRODUCTS = (window.PRODUCTS || []).concat(window.DEMO_PRODUCTS || []), FACT = window.CAT_FACTORS || {};
var KEY = "jiaqian.csv.v1", last = null;
var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var JIT = [-4, 4, -3, 3, -5, 5, -2, 2]; // 同一价位挨得太近时的上下错位

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function money(v, c) { if (v == null) return "—"; var s = (Math.round(v * 100) / 100).toLocaleString("zh-CN"); return (c === "USD" ? "$" : c === "CNY" ? "¥" : c + " ") + s; }
function sym(c) { return c === "USD" ? "$" : c === "CNY" ? "¥" : c + " "; }
function dl(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function bc(id, n) { var s = ""; for (var i = 0; i < (n || 12); i++) s += "<i></i>"; return '<span class="bc" aria-hidden="true">' + s + "</span>"; }

/* ---------- 价签台 ---------- */
var seg = doc(".seg"), tabs = [$("#tab-a"), $("#tab-b")], thumb = doc(".seg-thumb");
function sel(i, focus) {
  tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; $("#" + t.getAttribute("aria-controls")).hidden = k !== i; });
  move();
  if (focus) tabs[i].focus();
}
function move() { if (!thumb) return; var t = tabs[Number(tabs[1].getAttribute("aria-selected") === "true")]; thumb.style.width = t.offsetWidth + "px"; thumb.style.transform = "translateX(" + (t.offsetLeft - 4) + "px)"; }
tabs.forEach(function (t, i) {
  t.addEventListener("click", function () { sel(i); });
  t.addEventListener("keydown", function (e) { var j = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? 0 : e.key === "Home" ? 0 : e.key === "End" ? 1 : null; if (j == null) return; e.preventDefault(); sel(j, true); });
});
if (seg && thumb && !reduced) { move(); seg.classList.add("ready"); window.addEventListener("resize", move); }

var ta = $("#csv"), low = $("#low"), out = $("#out"), msgs = $("#msgs");
ta.value = localStorage.getItem(KEY) || "";
ta.addEventListener("input", function () { localStorage.setItem(KEY, ta.value); });
function loadDemo(scroll) {
  fetch("data/demo-observations.csv").then(function (r) { return r.text(); }).then(function (t) { ta.value = t; localStorage.setItem(KEY, t); sel(0); run(); if (scroll) doc("#tool").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }); });
}
$("#b-demo").addEventListener("click", function () { loadDemo(false); });
var hero = $("#b-demo-hero"); if (hero) hero.addEventListener("click", function (e) { e.preventDefault(); loadDemo(true); });
$("#b-tpl").addEventListener("click", function () { dl("observations-template.csv", "\ufeff" + P.TEMPLATE, "text/csv;charset=utf-8"); });
$("#b-clear").addEventListener("click", function () { ta.value = ""; localStorage.removeItem(KEY); out.innerHTML = '<p class="empty">已清空。贴入记录后点「计算」，或载入构造示例。</p>'; msgs.innerHTML = ""; $("#b-out").disabled = true; last = null; });
var file = $("#file"), drop = doc(".drop");
function readFile(f) { if (!f) return; $("#fname").textContent = f.name; f.text().then(function (t) { ta.value = t; localStorage.setItem(KEY, t); run(); }); }
file.addEventListener("change", function () { readFile(this.files[0]); });
if (drop) { ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); }); ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); }); drop.addEventListener("drop", function (e) { readFile(e.dataTransfer.files[0]); }); }
$("#b-run").addEventListener("click", run);
low.addEventListener("change", function () { if (last) run(); });
$("#b-out").addEventListener("click", function () { if (last) dl("observations-flagged.csv", "\ufeff" + P.toCSV(last.rows), "text/csv;charset=utf-8"); });

function run() {
  var p = P.parse(ta.value, PRODUCTS), m = [];
  p.errors.forEach(function (e) { m.push('<p class="warn">' + esc(e) + "</p>"); });
  if (!p.rows.length) { msgs.innerHTML = m.join("") || '<p class="warn">没有读到有效的行。</p>'; out.innerHTML = '<p class="empty">这次输入没有可计算的行，上面列出了原因。之前的结果已清除。</p>'; $("#b-out").disabled = true; last = null; return; }
  var groups = P.analyze(p.rows, PRODUCTS, { lowRatio: +low.value });
  last = { rows: p.rows, groups: groups }; $("#b-out").disabled = false;
  m.push('<p class="note">读入 ' + p.rows.length + " 行，" + groups.length + " 个型号。</p>");
  msgs.innerHTML = m.join("");
  out.innerHTML = groups.map(function (g) { return card(g, p.rows); }).join("");
  arm(all(".strip, .cbar, .ladder", out));
}

// 价格 × 成色 散点：每个在售挂牌一个点，按成色分行；底部是最低–最高和 P25–P75
function strip(g, rows) {
  var ok = rows.filter(function (o) { return o.pid === g.pid && o.flags.indexOf("规格不符") < 0 && o.flags.indexOf("产品ID不在型号库") < 0 && o.flags.indexOf("币种不一致") < 0; });
  var asks = P.latestPerListing(ok).filter(function (o) { return o.status === "在售"; });
  if (!asks.length) return "";
  var flagged = {}; g.anomalies.forEach(function (a) { flagged[a.listing] = 1; });
  var mn = Math.min.apply(null, asks.map(function (o) { return o.price; })), mx = Math.max.apply(null, asks.map(function (o) { return o.price; })), pad = (mx - mn) * 0.08 || mn * 0.1, lo = mn - pad, hi = mx + pad;
  var x = function (v) { return (v - lo) / (hi - lo) * 100; }, n = 0, lanes = "", sum = "";
  P.GRADES.forEach(function (gr) {
    var v = asks.filter(function (o) { return o.grade === gr; }).sort(function (a, b) { return a.price - b.price; }); if (!v.length) return;
    lanes += '<div class="lane"><span class="lg">' + gr + '</span><div class="tr">' + v.map(function (o, k) { var j = k > 0 && x(o.price) - x(v[k - 1].price) < 3 ? JIT[(k + gr.length) % JIT.length] : 0; return '<i' + (flagged[o.listing] ? ' class="flag"' : "") + ' style="left:' + x(o.price).toFixed(2) + "%;--i:" + (n++) + (j ? ";--dy:" + j + "px" : "") + '" title="' + esc(o.listing) + " · " + money(o.price, g.currency) + '"></i>'; }).join("") + "</div></div>";
  });
  var q = g.ask;
  sum = '<div class="lane sum"><span class="lg">分布</span><div class="tr"><span class="wh" style="left:' + x(q.min).toFixed(2) + "%;width:" + (x(q.max) - x(q.min)).toFixed(2) + '%"></span><span class="box" style="left:' + x(q.p25).toFixed(2) + "%;width:" + (x(q.p75) - x(q.p25)).toFixed(2) + '%"></span><span class="md" style="left:' + x(q.median).toFixed(2) + '%"></span></div></div>';
  var ax = '<div class="ax"><span style="left:' + x(q.p25).toFixed(2) + '%;transform:translateX(-100%)" data-k="P25">' + money(q.p25, g.currency) + '</span><span style="left:' + x(q.p75).toFixed(2) + '%" data-k="P75">' + money(q.p75, g.currency) + "</span></div>";
  var leg = '<p class="legend">最低 ' + money(q.min, g.currency) + " · P25 " + money(q.p25, g.currency) + " · 中位数 " + money(q.median, g.currency) + " · P75 " + money(q.p75, g.currency) + "</p>";
  var desc = P.GRADES.filter(function (gr) { return g.ladder[gr]; }).map(function (gr) { return gr + " " + g.ladder[gr].n + " 个，中位数 " + money(g.ladder[gr].median, g.currency); }).join("；");
  return '<div class="strip" role="img" aria-label="' + esc(g.pid) + " 在售 " + q.n + " 个挂牌按成色的分布：" + esc(desc) + '。四分位带从 ' + money(q.p25, g.currency) + " 到 " + money(q.p75, g.currency) + '">' + lanes + sum + ax + leg + "</div>";
}

function card(g, rows) {
  var pr = g.product, name = pr ? pr.brand + " " + pr.model + " · " + pr.spec : g.pid + "（不在型号库）", c = g.currency, s = sym(c);
  var h = '<article class="tag-card"><header class="tc-head"><span class="tid">' + esc(g.pid) + '</span><h4>' + esc(name) + "</h4>" + bc(g.pid) + "</header>";
  h += '<div class="tc-body"><div class="tc-price"><span class="lbl">在售挂牌中位数</span><b><i>' + s + "</i>" + (g.ask.median == null ? "—" : (Math.round(g.ask.median * 100) / 100).toLocaleString("zh-CN")) + '</b><span class="rng">P25–P75：' + money(g.ask.p25, c) + " – " + money(g.ask.p75, c) + "　n=" + g.ask.n + "</span></div>";
  h += '<div class="tc-sold"><span class="lbl">可核实成交</span>' + (g.sold.n ? "<b><i>" + s + "</i>" + (Math.round(g.sold.median * 100) / 100).toLocaleString("zh-CN") + "</b>" : '<b class="none">暂无可核实成交</b>') + '<span class="rng">n=' + g.sold.n + "　下架 " + g.delisted + " 个（不算成交）　成交未证实 " + g.unproven + " 个</span></div></div>";
  h += strip(g, rows);
  var gs = P.GRADES.filter(function (k) { return g.ladder[k]; }), top = Math.max.apply(null, gs.map(function (k) { return g.ladder[k].ratio || 0; }).concat([1]));
  h += '<div class="ladder" role="list" aria-label="成色价差">' + gs.map(function (k, i) { var L = g.ladder[k]; return '<div role="listitem" class="lad' + (k === g.ladderBase ? " base" : "") + (L.n < 3 ? " thin" : "") + '"><span>' + k + '</span><span class="bar" aria-hidden="true"><i style="width:' + Math.round(L.ratio / top * 100) + "%;--i:" + i + '"></i></span><b>×' + L.ratio.toFixed(2) + "</b><small>" + money(L.median, c) + " · n=" + L.n + (L.n < 3 ? " 参考" : "") + "</small></div>"; }).join("") + "</div>";
  h += '<p class="rng" style="margin-top:0">成色倍数以「' + esc(g.ladderBase || "—") + "」在售中位数为 1；样本少于 3 的成色只作参考。</p>";
  h += '<p class="sect"><svg class="ic" style="width:16px;height:16px;color:var(--l-bad)" aria-hidden="true"><use href="#i-alert"/></svg>异常低价 · 需人工核实：可能是捡漏、隐瞒缺陷或引流</p>';
  h += g.anomalies.length ? '<ul class="flags">' + g.anomalies.map(function (a) { return '<li><span class="dot dot--bad"></span><span><b>' + esc(a.listing) + "</b> " + esc(a.grade) + " " + money(a.price, c) + "：" + esc(a.why) + (a.defect ? "；缺陷：" + esc(a.defect) : "") + "</span></li>"; }).join("") + "</ul>" : '<p class="rng">无。</p>';
  var cr = g.cred, tot = g.listings || 1;
  h += '<p class="sect">数据可信度 · 每个挂牌取最新一条</p><div class="cred"><div class="cbar" role="img" aria-label="高 ' + cr["高"] + "，中高 " + cr["中高"] + "，中 " + cr["中"] + "，低 " + cr["低"] + '"><i class="s4" style="width:' + (cr["高"] / tot * 100).toFixed(1) + '%;--i:0"></i><i class="s3" style="width:' + (cr["中高"] / tot * 100).toFixed(1) + '%;--i:1"></i><i class="s2" style="width:' + (cr["中"] / tot * 100).toFixed(1) + '%;--i:2"></i><i class="s1" style="width:' + (cr["低"] / tot * 100).toFixed(1) + '%;--i:3"></i></div><p class="cleg"><span><i class="dot dot--ok"></i>高 <b>' + cr["高"] + '</b></span><span><i class="dot dot--info"></i>中高 <b>' + cr["中高"] + '</b></span><span><i class="dot"></i>中 <b>' + cr["中"] + '</b></span><span><i class="dot dot--warn"></i>低 <b>' + cr["低"] + "</b></span><span>平均 <b>" + g.meanCred + "</b> / 4</span></p></div>";
  var tr = g.tracks.filter(function (t) { return t.changes || t.status !== "在售"; });
  if (tr.length) h += '<p class="sect">挂牌轨迹 · 改过价或已结束的</p><div class="tw nowrap" tabindex="0" role="region" aria-label="' + esc(g.pid) + ' 挂牌轨迹"><table><thead><tr><th>挂牌</th><th>成色</th><th>首价</th><th>最新</th><th>改价</th><th>变化</th><th>天数</th><th>状态</th></tr></thead><tbody>' + tr.map(function (t) { return "<tr><td>" + esc(t.listing) + "</td><td>" + esc(t.grade) + "</td><td>" + money(t.first, c) + "</td><td>" + money(t.last, c) + "</td><td>" + t.changes + "</td><td>" + (t.pct > 0 ? "+" : "") + t.pct + "%</td><td>" + (t.days == null ? "—" : t.days) + "</td><td>" + esc(t.status) + (t.status === "已成交" ? (t.verified ? "（可核实）" : "（未证实）") : "") + "</td></tr>"; }).join("") + "</tbody></table></div>";
  if (g.excluded.length) h += '<p class="warn">未进统计：' + g.excluded.map(function (e) { return "第 " + e.line + " 行（" + esc(e.why) + "）"; }).join("；") + "</p>";
  h += '<p class="tc-foot">' + g.observations + " 条观测 → " + g.listings + " 个挂牌 · 币种 " + esc(c) + " · 全部在本机计算</p>";
  return h + "</article>";
}

/* ---------- 型号库 ---------- */
var mc = $("#m-cat"), mq = $("#m-q");
Array.from(new Set((window.PRODUCTS || []).map(function (p) { return p.cat; }))).forEach(function (c) { mc.insertAdjacentHTML("beforeend", "<option>" + esc(c) + "</option>"); });
function drawM() {
  var q = mq.value.trim().toLowerCase(), rows = (window.PRODUCTS || []).filter(function (p) { return (!mc.value || p.cat === mc.value) && (!q || (p.brand + " " + p.model + " " + p.spec + " " + p.id).toLowerCase().indexOf(q) >= 0); });
  $("#m-n").textContent = rows.length + " / " + (window.PRODUCTS || []).length;
  $("#m-body").innerHTML = rows.map(function (p) { return "<tr><td><code>" + p.id + "</code></td><td>" + esc(p.cat) + "</td><td>" + esc(p.brand) + "</td><td>" + esc(p.model) + "</td><td>" + esc(p.spec) + "</td><td style=\"font-size:13.5px;color:var(--l-ink3)\">" + esc(FACT[p.cat] || "") + "</td></tr>"; }).join("");
}
mc.addEventListener("change", drawM); mq.addEventListener("input", drawM); drawM();
if (ta.value.trim()) run();

/* ---------- 口径开关：演示机 A 的成交中位数 ---------- */
var sd = $("#sw-delist"), ss = $("#sw-shot");
if (sd && ss) {
  var base = [2300, 2050], // L17 平台核实成交价、L18 平台已售标记成交价（data/demo-observations.csv）
    delist = 2400, shot = 2380; // L16 最后挂牌价（已下架）、L19 成交价（证据只有截图）
  var swv = $("#sw-val"), swd = $("#sw-delta"), swc = $("#sw-cap");
  function sw() {
    var v = base.slice(); if (sd.checked) v.push(delist); if (ss.checked) v.push(shot);
    var med = P.quantile(v, 0.5), pct = Math.round((med / P.quantile(base, 0.5) - 1) * 1000) / 10, on = sd.checked || ss.checked;
    swv.textContent = med.toLocaleString("zh-CN");
    swd.className = "delta" + (on ? "" : " zero");
    swd.textContent = on ? "+" + pct + "% · n = " + v.length : "基准 · n = " + v.length;
    swc.textContent = !on ? "只有 2 笔平台核实的成交：¥2,300、¥2,050。"
      : sd.checked && ss.checked ? "多算了 1 个下架的挂牌和 1 个只有截图的成交。"
      : sd.checked ? "多算了 1 个已下架的挂牌（按最后挂牌价 ¥2,400）。下架不等于卖出。"
      : "多算了 1 个只有截图的成交（¥2,380）。截图可以伪造。";
  }
  sd.addEventListener("change", sw); ss.addEventListener("change", sw); sw();
}

/* ---------- 设计参考 Top 50 ---------- */
var ds = $("#ds");
if (ds && window.DESIGN_SYSTEMS) {
  var it = window.DESIGN_SYSTEMS.items, top = it.length ? it[0].stars : 1;
  ds.innerHTML = it.map(function (x, i) { return '<li class="dsli"><span class="r">' + String(i + 1).padStart(2, "0") + '</span><a href="' + esc(x.url) + '" rel="noopener">' + esc(x.name) + '</a><span class="st">' + x.stars.toLocaleString("en-US") + " ★</span><span class=\"bar\" aria-hidden=\"true\"><i style=\"width:" + Math.max(2, Math.round(x.stars / top * 100)) + "%;--i:" + i + '"></i></span></li>'; }).join("");
  var t1 = $("#ds-top"), d1 = $("#ds-date");
  if (t1 && it.length) t1.textContent = it[0].stars.toLocaleString("en-US") + " ★ · " + it[0].license;
  if (d1) d1.textContent = window.DESIGN_SYSTEMS.queried;
}

/* ---------- 入场：只动 transform / opacity，进过视口就不再重复 ---------- */
var watch = all(".reveal, .strip, .cbar, .ladder, .hbars, .repos, .ds");
var io = "IntersectionObserver" in window && !reduced ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }) : null;
function arm(els) { els.forEach(function (el) { if (io) io.observe(el); else el.classList.add("in"); }); }
arm(watch);

/* ---------- 导航：滚动状态、阅读进度、当前版块 ---------- */
var nav = $("#nav"), prog = $("#prog"), tick = false;
function onScroll() {
  if (tick) return; tick = true;
  requestAnimationFrame(function () {
    tick = false; var y = window.scrollY || document.documentElement.scrollTop, h = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle("on", y > 4); if (prog) prog.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
  });
}
window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
var links = all("#nav nav a"), byId = {};
links.forEach(function (a) { var id = a.getAttribute("href").slice(1), el = document.getElementById(id); if (el) byId[id] = a; });
if ("IntersectionObserver" in window) {
  var so = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; links.forEach(function (a) { a.classList.remove("act"); }); var a = byId[e.target.id]; if (a) a.classList.add("act"); });
  }, { rootMargin: "-" + (nav.offsetHeight + 8) + "px 0px -70% 0px" });
  Object.keys(byId).forEach(function (id) { so.observe(document.getElementById(id)); });
}
})();
