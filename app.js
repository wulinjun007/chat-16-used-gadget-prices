(function () {
"use strict";
var P = window.Jiaqian, $ = function (s) { return document.querySelector(s); };
var PRODUCTS = (window.PRODUCTS || []).concat(window.DEMO_PRODUCTS || []), FACT = window.CAT_FACTORS || {};
var KEY = "jiaqian.csv.v1", last = null;
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function money(v, c) { if (v == null) return "—"; var s = (Math.round(v * 100) / 100).toLocaleString("zh-CN"); return (c === "USD" ? "$" : c === "CNY" ? "¥" : c + " ") + s; }
function dl(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
var tabs = [$("#tab-a"), $("#tab-b")];
tabs.forEach(function (t, i) { t.addEventListener("click", function () { sel(i); }); t.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { var j = 1 - i; sel(j); tabs[j].focus(); } }); });
function sel(i) { tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; $("#" + t.getAttribute("aria-controls")).hidden = k !== i; }); }
var ta = $("#csv"); ta.value = localStorage.getItem(KEY) || "";
ta.addEventListener("input", function () { localStorage.setItem(KEY, ta.value); });
$("#b-demo").addEventListener("click", function () { fetch("data/demo-observations.csv").then(function (r) { return r.text(); }).then(function (t) { ta.value = t; localStorage.setItem(KEY, t); run(); }); });
$("#b-tpl").addEventListener("click", function () { dl("observations-template.csv", "\ufeff" + P.TEMPLATE, "text/csv;charset=utf-8"); });
$("#b-clear").addEventListener("click", function () { ta.value = ""; localStorage.removeItem(KEY); $("#out").innerHTML = '<p class="empty">已清空。</p>'; $("#msgs").innerHTML = ""; $("#b-out").disabled = true; last = null; });
$("#file").addEventListener("change", function () { var f = this.files[0]; if (!f) return; $("#fname").textContent = f.name; f.text().then(function (t) { ta.value = t; localStorage.setItem(KEY, t); run(); }); });
$("#b-run").addEventListener("click", run);
$("#low").addEventListener("change", function () { if (last) run(); });
$("#b-out").addEventListener("click", function () { if (last) dl("observations-flagged.csv", "\ufeff" + P.toCSV(last.rows), "text/csv;charset=utf-8"); });
function run() {
  var p = P.parse(ta.value, PRODUCTS), m = [];
  p.errors.forEach(function (e) { m.push('<p class="warn">' + esc(e) + "</p>"); });
  if (!p.rows.length) { $("#msgs").innerHTML = m.join("") || '<p class="warn">没有读到有效的行。</p>'; $("#out").innerHTML = '<p class="empty">这次输入没有可计算的行，上面列出了原因。之前的结果已清除。</p>'; $("#b-out").disabled = true; last = null; return; }
  var groups = P.analyze(p.rows, PRODUCTS, { lowRatio: +$("#low").value });
  last = { rows: p.rows, groups: groups }; $("#b-out").disabled = false;
  m.push('<p class="note">读入 ' + p.rows.length + " 行，" + groups.length + " 个型号。</p>");
  $("#msgs").innerHTML = m.join("");
  $("#out").innerHTML = groups.map(card).join("");
}
function card(g) {
  var pr = g.product, name = pr ? pr.brand + " " + pr.model + " · " + pr.spec : g.pid + "（不在型号库）", c = g.currency;
  var h = '<article class="tag-card"><header class="tc-head"><span class="tc-id">' + esc(g.pid) + "</span><h4>" + esc(name) + '</h4><span class="tc-bc" aria-hidden="true"></span></header>';
  h += '<div class="tc-body"><div class="tc-price"><span class="lbl">在售挂牌中位数</span><b>' + money(g.ask.median, c) + '</b><span class="rng">P25–P75：' + money(g.ask.p25, c) + " – " + money(g.ask.p75, c) + "　n=" + g.ask.n + "</span></div>";
  h += '<div class="tc-sold"><span class="lbl">可核实成交</span>' + (g.sold.n ? "<b>" + money(g.sold.median, c) + "</b>" : '<b class="none">暂无可核实成交</b>') + '<span class="rng">n=' + g.sold.n + "　下架 " + g.delisted + " 个（不算成交）　成交未证实 " + g.unproven + " 个</span></div></div>";
  var gs = P.GRADES.filter(function (k) { return g.ladder[k]; });
  h += '<div class="ladder" role="list" aria-label="成色价差">' + gs.map(function (k) { var L = g.ladder[k]; return '<div role="listitem" class="lad' + (k === g.ladderBase ? " base" : "") + '"><span>' + k + "</span><b>×" + L.ratio.toFixed(2) + "</b><small>" + money(L.median, c) + " · n=" + L.n + "</small></div>"; }).join("") + "</div>";
  h += '<p class="small">成色倍数以「' + esc(g.ladderBase || "—") + "」在售中位数为 1；样本少于 3 的成色只作参考。</p>";
  h += "<h5>异常低价（需人工核实：可能是捡漏、隐瞒缺陷或引流）</h5>" + (g.anomalies.length ? "<ul>" + g.anomalies.map(function (a) { return "<li><b>" + esc(a.listing) + "</b> " + esc(a.grade) + " " + money(a.price, c) + "：" + esc(a.why) + (a.defect ? "；缺陷：" + esc(a.defect) : "") + "</li>"; }).join("") + "</ul>" : '<p class="small">无</p>');
  var cr = g.cred; h += '<h5>数据可信度（每个挂牌取最新一条）</h5><p class="cred"><span class="c4">高 ' + cr["高"] + '</span><span class="c3">中高 ' + cr["中高"] + '</span><span class="c2">中 ' + cr["中"] + '</span><span class="c1">低 ' + cr["低"] + "</span>　平均 " + g.meanCred + " / 4</p>";
  var tr = g.tracks.filter(function (t) { return t.changes || t.status !== "在售"; });
  if (tr.length) h += '<h5>挂牌轨迹（改过价或已结束的）</h5><div class="tw" tabindex="0" role="region" aria-label="' + esc(g.pid) + ' 挂牌轨迹"><table><thead><tr><th>挂牌</th><th>成色</th><th>首价</th><th>最新</th><th>改价</th><th>变化</th><th>天数</th><th>状态</th></tr></thead><tbody>' + tr.map(function (t) { return "<tr><td>" + esc(t.listing) + "</td><td>" + esc(t.grade) + '</td><td class="n">' + money(t.first, c) + '</td><td class="n">' + money(t.last, c) + '</td><td class="n">' + t.changes + '</td><td class="n">' + (t.pct > 0 ? "+" : "") + t.pct + '%</td><td class="n">' + (t.days == null ? "—" : t.days) + "</td><td>" + esc(t.status) + (t.status === "已成交" ? (t.verified ? "（可核实）" : "（未证实）") : "") + "</td></tr>"; }).join("") + "</tbody></table></div>";
  if (g.excluded.length) h += '<p class="warn">未进统计：' + g.excluded.map(function (e) { return "第 " + e.line + " 行（" + esc(e.why) + "）"; }).join("；") + "</p>";
  return h + "</article>";
}
// 型号库
var mc = $("#m-cat"), mq = $("#m-q");
Array.from(new Set((window.PRODUCTS || []).map(function (p) { return p.cat; }))).forEach(function (c) { mc.insertAdjacentHTML("beforeend", "<option>" + esc(c) + "</option>"); });
function drawM() {
  var q = mq.value.trim().toLowerCase(), rows = (window.PRODUCTS || []).filter(function (p) { return (!mc.value || p.cat === mc.value) && (!q || (p.brand + " " + p.model + " " + p.spec + " " + p.id).toLowerCase().indexOf(q) >= 0); });
  $("#m-n").textContent = rows.length + " / " + (window.PRODUCTS || []).length;
  $("#m-body").innerHTML = rows.map(function (p) { return "<tr><td><code>" + p.id + "</code></td><td>" + esc(p.cat) + "</td><td>" + esc(p.brand) + "</td><td>" + esc(p.model) + "</td><td>" + esc(p.spec) + '</td><td class="small">' + esc(FACT[p.cat] || "") + "</td></tr>"; }).join("");
}
mc.addEventListener("change", drawM); mq.addEventListener("input", drawM); drawM();
if (ta.value.trim()) run();
})();
