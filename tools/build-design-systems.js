// samples/design-systems.raw.json → data/design-systems.js（按 star 排序，去掉已归档，取前 50）
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const raw = JSON.parse(fs.readFileSync(path.join(root, "samples/design-systems.raw.json"), "utf8")).data;
// 精选排序用的分类（人工标注，依据各仓库自述）
const KIND = { "lucide-icons/lucide": "图标库", "tabler/tabler": "组件 + 图标", "mdbootstrap/TW-Elements": "组件库", "jdan/98.css": "风格系统" };
// 按入选标准排除（框架 / 工具链），保留在 raw 里以便复核
const SKIP = { "tailwindlabs/tailwindcss": "CSS 工具", "storybookjs/storybook": "组件工作台", "floating-ui/floating-ui": "定位工具", "tachyons-css/tachyons": "CSS 工具" };
const rows = Object.values(raw).filter(Boolean).filter(r => !r.isArchived && !SKIP[r.nameWithOwner]).map(r => ({
  name: r.nameWithOwner, stars: r.stargazerCount, license: !r.licenseInfo ? "—" : r.licenseInfo.spdxId === "NOASSERTION" ? "其它" : r.licenseInfo.spdxId,
  pushed: r.pushedAt.slice(0, 10), desc: (r.description || "").replace(/\s+/g, " ").trim(), url: r.url, kind: KIND[r.nameWithOwner] || "设计系统 / 组件库"
})).sort((a, b) => b.stars - a.stars);
const list = rows.slice(0, 50);
const out = { queried: new Date().toISOString().slice(0, 10),
  note: "GitHub API 查询，按 star 排序；入选 UI 组件库、设计系统、图标库；排除框架与工具链（Tailwind、Storybook、Floating UI、Tachyons）、awesome 清单、单一组件；已归档的不计。star 只代表关注度，不代表设计质量。",
  items: list };
fs.writeFileSync(path.join(root, "data/design-systems.js"), "window.DESIGN_SYSTEMS=" + JSON.stringify(out) + ";\n");
console.log("写入 " + list.length + " 个；最低 star：" + list[list.length - 1].stars + "（" + list[list.length - 1].name + "）");
