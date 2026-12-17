/* 价签台核心计算：纯函数，浏览器与 node 共用。MIT */
(function (root) {
  "use strict";
  var COLS = [
    ["obs", "观测ID"], ["listing", "挂牌ID"], ["pid", "产品ID"], ["spec", "规格"], ["grade", "成色"], ["acc", "配件"], ["defect", "缺陷"], ["battery", "电池"],
    ["warranty", "质保"], ["region", "地区"], ["platform", "平台"], ["source", "来源类型"], ["listed", "挂牌日期"], ["observed", "观测日期"],
    ["price", "价格"], ["currency", "币种"], ["status", "状态"], ["sold", "成交价"], ["evidence", "成交证据"]
  ];
  var GRADES = ["99新", "95新", "90新", "85新", "有瑕疵"];
  var SOURCES = ["平台核实成交", "质检平台挂牌", "个人挂牌", "来源不明"];
  var STATUS = ["在售", "已下架", "已成交"];
  var EVIDENCE_OK = ["平台核实", "平台已售标记"];
  var LOW_RATIO = 0.65; // 建议值：低于同成色中位数 65% 提示
  function splitCSV(text) {
    var rows = [], row = [], f = "", q = false, i, c;
    text = String(text || "").replace(/^\ufeff/, "");
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === "," || c === "\t") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
      else f += c;
    }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ""; }); });
  }
  function num(s) { s = String(s == null ? "" : s).replace(/[,，\s¥￥$元]/g, ""); if (s === "") return null; var n = Number(s); return isFinite(n) ? n : NaN; }
  function parse(text, products) {
    var raw = splitCSV(text), errors = [], rows = [];
    if (!raw.length) return { rows: rows, errors: ["没有数据"] };
    var head = raw[0].map(function (h) { return String(h).trim(); }), idx = {};
    COLS.forEach(function (c) { var k = head.indexOf(c[1]); if (k < 0) k = head.indexOf(c[0]); idx[c[0]] = k; });
    ["listing", "pid", "grade", "observed", "price", "status"].forEach(function (k) { if (idx[k] < 0) errors.push("缺少列：" + COLS.filter(function (c) { return c[0] === k; })[0][1]); });
    if (errors.length) return { rows: rows, errors: errors };
    var pmap = {}; (products || []).forEach(function (p) { pmap[p.id] = p; });
    raw.slice(1).forEach(function (r, i) {
      var o = { line: i + 2 }; COLS.forEach(function (c) { o[c[0]] = idx[c[0]] >= 0 ? String(r[idx[c[0]]] == null ? "" : r[idx[c[0]]]).trim() : ""; });
      o.price = num(o.price); o.sold = num(o.sold); o.battery = num(String(o.battery).replace("%", ""));
      o.flags = [];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(o.observed)) { errors.push("第 " + o.line + " 行：观测日期格式应为 2026-12-17"); return; }
      if (o.price === null || isNaN(o.price) || o.price <= 0) { errors.push("第 " + o.line + " 行：价格无效"); return; }
      if (GRADES.indexOf(o.grade) < 0) { errors.push("第 " + o.line + " 行：成色只能是 " + GRADES.join("/")); return; }
      if (STATUS.indexOf(o.status) < 0) { errors.push("第 " + o.line + " 行：状态只能是 " + STATUS.join("/")); return; }
      if (o.source && SOURCES.indexOf(o.source) < 0) o.flags.push("来源类型未识别");
      o.currency = o.currency || "CNY";
      var p = pmap[o.pid];
      if (!p) o.flags.push("产品ID不在型号库");
      else if (o.spec && o.spec !== p.spec) o.flags.push("规格不符");
      // 成交判定：只有已成交 + 平台证据才算可核实成交；下架永远不算
      o.verifiedSale = o.status === "已成交" && EVIDENCE_OK.indexOf(o.evidence) >= 0;
      if (o.status === "已成交" && !o.verifiedSale) o.flags.push("成交未证实");
      if (o.status === "已成交" && o.verifiedSale && (o.sold === null || isNaN(o.sold))) o.sold = o.price;
      o.cred = credibility(o);
      rows.push(o);
    });
    return { rows: rows, errors: errors };
  }
  function credibility(o) {
    if (o.status === "已下架" || o.source === "来源不明" || o.flags.indexOf("成交未证实") >= 0) return { level: "低", score: 1 };
    if (o.verifiedSale) return { level: "高", score: 4 };
    if (o.source === "质检平台挂牌") return { level: "中高", score: 3 };
    return { level: "中", score: 2 };
  }
  // 线性插值分位数（与 duckdb quantile_cont 一致）
  function q(arr, p) { if (!arr.length) return null; var a = arr.slice().sort(function (x, y) { return x - y; }), h = (a.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h); return a[lo] + (a[hi] - a[lo]) * (h - lo); }
  function r2(x) { return x == null ? null : Math.round(x * 100) / 100; }
  function latestPerListing(rows) {
    var m = {};
    rows.forEach(function (o) { var k = o.listing || ("obs-" + o.line); if (!m[k] || o.observed > m[k].observed || (o.observed === m[k].observed && o.line > m[k].line)) m[k] = o; });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function analyze(rows, products, opt) {
    opt = opt || {}; var low = opt.lowRatio || LOW_RATIO;
    var pmap = {}; (products || []).forEach(function (p) { pmap[p.id] = p; });
    var groups = {};
    rows.forEach(function (o) { o.flags = o.flags.filter(function (f) { return f !== "币种不一致" && f !== "异常低价"; }); });
    rows.forEach(function (o) { (groups[o.pid] = groups[o.pid] || []).push(o); });
    var out = [];
    Object.keys(groups).sort().forEach(function (pid) {
      var all = groups[pid], cur = {};
      all.forEach(function (o) { cur[o.currency] = (cur[o.currency] || 0) + 1; });
      var main = Object.keys(cur).sort(function (a, b) { return cur[b] - cur[a]; })[0];
      var excluded = [];
      var use = all.filter(function (o) {
        if (o.currency !== main) { o.flags.push("币种不一致"); excluded.push(o); return false; }
        if (o.flags.indexOf("规格不符") >= 0 || o.flags.indexOf("产品ID不在型号库") >= 0) { excluded.push(o); return false; }
        return true;
      });
      var last = latestPerListing(use);
      var asks = last.filter(function (o) { return o.status === "在售"; });
      var sold = last.filter(function (o) { return o.verifiedSale; });
      var delisted = last.filter(function (o) { return o.status === "已下架"; });
      var unproven = last.filter(function (o) { return o.status === "已成交" && !o.verifiedSale; });
      var ap = asks.map(function (o) { return o.price; });
      var st = { n: ap.length, p25: r2(q(ap, .25)), median: r2(q(ap, .5)), p75: r2(q(ap, .75)), min: ap.length ? Math.min.apply(null, ap) : null, max: ap.length ? Math.max.apply(null, ap) : null };
      st.iqr = st.n ? r2(st.p75 - st.p25) : null;
      var sp = sold.map(function (o) { return o.sold; });
      var soldSt = { n: sp.length, median: r2(q(sp, .5)), p25: r2(q(sp, .25)), p75: r2(q(sp, .75)) };
      var ladder = {}, base = null;
      GRADES.forEach(function (g) { var v = asks.filter(function (o) { return o.grade === g; }).map(function (o) { return o.price; }); if (v.length) ladder[g] = { n: v.length, median: r2(q(v, .5)) }; });
      base = ladder["95新"] ? "95新" : Object.keys(ladder)[0];
      Object.keys(ladder).forEach(function (g) { ladder[g].ratio = base ? r2(ladder[g].median / ladder[base].median) : null; });
      var anomalies = [];
      asks.forEach(function (o) {
        var why = [], L = ladder[o.grade];
        if (L && L.n >= 3 && o.price < low * L.median) why.push("低于同成色中位数的 " + Math.round(low * 100) + "%（" + Math.round(o.price / L.median * 100) + "%）");
        if (st.n >= 5 && o.price < st.p25 - 1.5 * st.iqr) why.push("低于 P25 − 1.5×IQR");
        if (why.length) { o.flags.push("异常低价"); anomalies.push({ obs: o.obs, listing: o.listing, grade: o.grade, price: o.price, why: why.join("；"), defect: o.defect }); }
      });
      // 挂牌轨迹
      var lst = {};
      use.forEach(function (o) { (lst[o.listing || ("obs-" + o.line)] = lst[o.listing || ("obs-" + o.line)] || []).push(o); });
      var tracks = Object.keys(lst).map(function (k) {
        var v = lst[k].slice().sort(function (a, b) { return a.observed < b.observed ? -1 : a.observed > b.observed ? 1 : a.line - b.line; });
        var ch = 0; for (var i = 1; i < v.length; i++) if (v[i].price !== v[i - 1].price) ch++;
        var f = v[0], l = v[v.length - 1], start = f.listed || f.observed;
        var days = Math.round((Date.parse(l.observed) - Date.parse(start)) / 864e5);
        return { listing: k, grade: f.grade, first: f.price, last: l.price, changes: ch, pct: r2((l.price - f.price) / f.price * 100), days: isNaN(days) ? null : days, status: l.status, verified: l.verifiedSale };
      }).sort(function (a, b) { return a.listing < b.listing ? -1 : 1; });
      var cred = { "高": 0, "中高": 0, "中": 0, "低": 0 };
      last.forEach(function (o) { cred[o.cred.level]++; });
      var meanCred = last.length ? r2(last.reduce(function (t, o) { return t + o.cred.score; }, 0) / last.length) : null;
      out.push({ pid: pid, product: pmap[pid] || null, currency: main, observations: all.length, listings: last.length, ask: st, sold: soldSt, delisted: delisted.length, unproven: unproven.length,
        ladder: ladder, ladderBase: base, anomalies: anomalies, tracks: tracks, cred: cred, meanCred: meanCred, excluded: excluded.map(function (o) { return { line: o.line, obs: o.obs, why: o.flags.join("、") }; }) });
    });
    return out;
  }
  function toCSV(rows) {
    var h = COLS.map(function (c) { return c[1]; }).concat(["可核实成交", "可信度", "标记"]);
    var e = function (v) { v = v == null || (typeof v === "number" && isNaN(v)) ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return [h.join(",")].concat(rows.map(function (o) { return COLS.map(function (c) { return e(o[c[0]]); }).concat([o.verifiedSale ? "是" : "否", o.cred.level, e(o.flags.join("、"))]).join(","); })).join("\n") + "\n";
  }
  var TEMPLATE = COLS.map(function (c) { return c[1]; }).join(",") + "\n";
  var api = { COLS: COLS, GRADES: GRADES, SOURCES: SOURCES, STATUS: STATUS, LOW_RATIO: LOW_RATIO, splitCSV: splitCSV, parse: parse, analyze: analyze, quantile: q, latestPerListing: latestPerListing, toCSV: toCSV, TEMPLATE: TEMPLATE };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Jiaqian = api;
})(this);
