// 导出价签台 JS 的统计，给 duckdb / statsmodels 对照。node t3_export.js > t3_js.json
const fs = require("fs"), P = require("../lib/price.js");
const prods = [{ id: "D01", spec: "128GB" }, { id: "D02", spec: "16GB+512GB" }, { id: "D03", spec: "512GB" }];
const p = P.parse(fs.readFileSync(__dirname + "/../data/demo-observations.csv", "utf8"), prods);
const a = P.analyze(p.rows, prods);
console.log(JSON.stringify({ groups: a.map(g => ({ pid: g.pid, ask: g.ask, sold: g.sold, ladder: g.ladder, anomalies: g.anomalies.map(x => x.listing), excluded: g.excluded.map(x => x.obs) })) }));
