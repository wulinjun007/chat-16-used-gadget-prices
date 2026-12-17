# -*- coding: utf-8 -*-
"""python3 _gen_site.py → index.html / report.md / media/*.svg / data/products.* / samples/*.json / README.md / iterations/ROUND_LOG.md"""
import json, pathlib, sys, os, re
ROOT = pathlib.Path(__file__).parent
sys.path.insert(0, str(ROOT.parent / "_w1516"))
from gen_common import *
from _content import *
from _products import PRODUCTS, DEMO_PRODUCTS, CAT_FACTORS
from _repos import REPOS, PORT, EXCLUDED
try:
    from _rounds import ROUNDS
except Exception:
    ROUNDS = []
BT3 = chr(96) * 3
def J(p):
    f = ROOT / p
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else None
rows = ranked(REPOS)
(ROOT / "samples").mkdir(exist_ok=True)
(ROOT / "samples/raw-info.json").write_text(json.dumps(raw_info(REPOS), ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "samples/ranked-repos.json").write_text(json.dumps({"queried": sh(META_ALL["queriedFrom"]) + " – " + sh(META_ALL["queriedTo"])[11:] + "（上海时间）", "weights": {"适配": 40, "协同": 30, "追踪恢复": 20, "维护许可": 10}, "repos": rows}, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "data/products.json").write_text(json.dumps({"note": "本站整理的型号与受控规格，不含价格；规格请对照官方参数核对", "factors": CAT_FACTORS, "products": PRODUCTS, "demo": DEMO_PRODUCTS}, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "data/products.js").write_text("window.PRODUCTS=%s;\nwindow.DEMO_PRODUCTS=%s;\nwindow.CAT_FACTORS=%s;\n" % (json.dumps(PRODUCTS, ensure_ascii=False), json.dumps(DEMO_PRODUCTS, ensure_ascii=False), json.dumps(CAT_FACTORS, ensure_ascii=False)), encoding="utf-8")
from collections import Counter
CC = Counter(p["cat"] for p in PRODUCTS)
PAPER, INK, MUT, RULE, RED, TAG, RAIL, OK, BLUE, AMB = "#dde0d5", "#111311", "#45493f", "#b9bdb0", "#ad1119", "#dde0d5", "#3a3e44", "#1d5f33", "#1d4f7a", "#7a5200"
LED = "#38c172"
COND = "DejaVu Sans Mono, Menlo, Consolas, monospace"; SANS = "Helvetica Neue, Arial, PingFang SC, Noto Sans CJK SC, Microsoft YaHei, sans-serif"; MONO = "Menlo, Consolas, Liberation Mono, monospace"
def barcode(x, y, w, h, seed):
    o, cx, i = [], x, 0
    s = sum(ord(c) for c in seed)
    while cx < x + w - 2:
        bw = 1 + ((s * (i + 3)) % 3); gap = 1 + ((s + i) % 2)
        o.append('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (cx, y, bw, h, INK)); cx += bw + gap; i += 1
    return "".join(o)
def repo_svg(r):
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 300" role="img" aria-label="%s：%d 分，%s">' % (E(r["name"]), r["score"], E(r["status"])),
         '<rect width="560" height="300" rx="22" fill="%s"/>' % RAIL, '<rect x="16" y="16" width="528" height="262" rx="6" fill="%s"/>' % TAG, '<circle cx="520" cy="290" r="4" fill="%s"/>' % LED]
    o.append('<text x="32" y="58" font-family="%s" font-size="13" font-weight="700" fill="%s">No.%02d · %s</text>' % (MONO, INK, r["rank"], E(r["status"])))
    o.append('<text x="32" y="88" font-family="%s" font-size="22" font-weight="800" fill="%s">%s</text>' % (SANS, INK, E(r["name"])))
    o.append('<text x="32" y="110" font-family="%s" font-size="12.5" fill="%s">★ %s · %s · %s · %s</text>' % (MONO, INK, r["stars"], E(r["lic"]), r["sha"], r["date"][:10] + ("（已归档）" if r["archived"] else "")))
    o.append('<text x="528" y="118" text-anchor="end" font-family="%s" font-size="74" font-weight="900" fill="%s">%d</text>' % (COND, RED, r["score"]))
    o.append('<text x="528" y="138" text-anchor="end" font-family="%s" font-size="12" fill="%s">分 / 100</text>' % (SANS, INK))
    o.append('<line x1="32" y1="150" x2="528" y2="150" stroke="%s" stroke-width="2"/>' % INK)
    segs = [("适配", r["fit"], 40), ("协同", r["col"], 30), ("追踪恢复", r["run"], 20), ("维护许可", r["mt"], 10)]
    for i, (k, v, mx) in enumerate(segs):
        x = 32 + i * 124
        o.append('<text x="%d" y="174" font-family="%s" font-size="12.5" fill="%s">%s</text><text x="%d" y="198" font-family="%s" font-size="22" font-weight="900" fill="%s">%d<tspan font-size="13" font-weight="400">/%d</tspan></text>' % (x, SANS, INK, k, x, COND, INK, v, mx))
    for i, ln in enumerate(wrap("可借：" + r["mech"], 36)[:2]): o.append('<text x="32" y="%d" font-family="%s" font-size="14" font-weight="700" fill="%s">%s</text>' % (226 + i * 19, SANS, INK, E(ln)))
    for i, ln in enumerate(wrap(r["note"], 40)[:1]): o.append('<text x="32" y="%d" font-family="%s" font-size="12.5" fill="%s">%s</text>' % (268, SANS, INK, E(ln)))
    o.append("</svg>")
    return "\n".join(o)
(ROOT / "media/repos").mkdir(parents=True, exist_ok=True)
for r in rows: (ROOT / ("media/repos/%02d.svg" % r["rank"])).write_text(repo_svg(r), encoding="utf-8")
def branch_svg(B):
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 430" role="img" aria-label="%s：正常、超时、人工退回三条路">' % E(B["title"]), '<rect width="900" height="430" rx="18" fill="%s"/>' % RAIL, '<rect x="12" y="12" width="876" height="406" rx="6" fill="%s"/>' % PAPER]
    o.append('<text x="30" y="44" font-family="%s" font-size="24" font-weight="800" fill="%s">%s</text>' % (SANS, INK, E(B["title"])))
    o.append('<rect x="290" y="62" width="320" height="42" fill="%s"/><text x="450" y="89" text-anchor="middle" font-family="%s" font-size="15" font-weight="800" fill="%s">%s</text>' % (INK, SANS, PAPER, E(B["start"])))
    cols = [("正常", B["normal"], OK), ("超时", B["timeout"], AMB), ("人工退回", B["reject"], RED)]
    for i, (k, steps, col) in enumerate(cols):
        x = 30 + i * 290
        o.append('<path d="M450 104 V124 H%d V144" fill="none" stroke="%s" stroke-width="2"/>' % (x + 125, INK))
        o.append('<rect x="%d" y="144" width="250" height="40" fill="%s"/><rect x="%d" y="184" width="250" height="8" fill="%s"/><text x="%d" y="170" text-anchor="middle" font-family="%s" font-size="17" font-weight="800" fill="#fff">%s</text>' % (x, RAIL, x, col, x + 125, SANS, k))
        for j, s in enumerate(steps):
            y = 206 + j * 72
            o.append('<rect x="%d" y="%d" width="250" height="58" fill="#f4f5f6" stroke="%s" stroke-width="1.5"/>' % (x, y, col))
            for li, ln in enumerate(wrap(s, 17)[:2]): o.append('<text x="%d" y="%d" font-family="%s" font-size="13.5" fill="%s">%s</text>' % (x + 12, y + 24 + li * 19, SANS, INK, E(ln)))
            if j < len(steps) - 1: o.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="2"/>' % (x + 125, y + 58, x + 125, y + 72, col))
    o.append("</svg>")
    return "\n".join(o)
(ROOT / "media/branches.svg").write_text(branch_svg(BRANCHES), encoding="utf-8")
for k, lab in [("hero", "AI 生成图：灰色货架上摆着几件二手数码产品，每件旁边一张空白黄色价签"), ("inspect", "AI 生成图：两只手在台灯下检查一部二手手机的屏幕，旁边是放大镜和空白检查卡")]:
    if (ROOT / ("media/%s-ai.jpg" % k)).exists(): img_svg(ROOT / ("media/%s-ai.jpg" % k), ROOT / ("media/%s-ai.svg" % k), lab)
T3 = J("trials/t3_py.json"); T1 = J("trials/t1_result.json"); T5 = J("trials/t5_result.json"); T5L = J("trials/t5_live_result.json")
fr = T3["frictionless"] if T3 else None
badN = len(fr["bad"]["errors"]) if fr else 0
ols = T3["ols"] if T3 else []
def mults(o): return "、".join("%s ×%s" % (k, v) for k, v in sorted(o["gradeMultipliers"].items(), key=lambda x: -x[1]))
TOP3 = [
 ("duckdb %s" % (T3["versions"]["duckdb"] if T3 else ""), "实测通过" if T3 and T3["compareSame"] == T3["compareTotal"] else "待跑",
  "把构造示例读进 duckdb，用 SQL 重做同样的口径：每个挂牌取最新一条、去掉规格不符和少数币种、只算在售。3 个型号的 n / P25 / 中位数 / P75、各成色中位数、可核实成交中位数，和价签台 JS 结果 %s/%s 项完全一致（quantile_cont 与 JS 用同一种线性插值）。" % ((T3["compareSame"], T3["compareTotal"]) if T3 else ("?", "?")),
  "cd trials\nnode t3_export.js > t3_js.json\npip install duckdb frictionless statsmodels pandas\npython t3_top3.py > t3_py.json"),
 ("frictionless %s" % (T3["versions"]["frictionless"] if T3 else ""), "实测通过" if fr and fr["demo"]["valid"] and fr["template"]["valid"] and not fr["bad"]["valid"] else "待跑",
  "用 data/observations.schema.json（Table Schema）校验：空模板通过；构造示例 %s 行通过；故意写错的 4 行样本报出 %d 个错误，逐行指出成色写成「九五新」、日期用了斜杠、状态写成「卖了」、产品 ID / 电池 / 价格 / 币种 / 成交证据格式不对，以及观测 ID 重复。" % (fr["demo"]["rows"] if fr else "?", badN),
  "cd trials\npython t3_top3.py  # 结果里的 frictionless 部分"),
 ("statsmodels %s" % (T3["versions"]["statsmodels"] if T3 else ""), "实测通过" if ols else "待跑",
  ("对演示机 A 的 15 个在售挂牌做 log(价格) ~ 成色 回归：%s（以 95 新为 1，R²=%s），成色顺序与价签台的中位数倍数一致；数值偏高，是因为 95 新里那条 1,300 元的异常挂牌拉低了基准均值，中位数不受影响。加入「配件全套」后 85 新反而高于 90 新：15 条样本里不全套的只有两条，变量互相纠缠。结论：样本少时用中位数倍数，回归等数据多了再用。数据是编的，这里只验证方法。" % (mults(ols[0]), ols[0]["r2"])) if ols else "",
  "cd trials\npython t3_top3.py  # 结果里的 ols 部分"),
]
VR = []
if T1: VR.append(("t1 核心算法单元测试（node）", "%d/%d 通过" % (T1["passed"], T1["total"]), "trials/t1_result.json"))
if T3: VR.append(("t3 JS vs duckdb 分位数", "%d/%d 一致" % (T3["compareSame"], T3["compareTotal"]), "trials/t3_py.json")); VR.append(("t3 frictionless 校验", "模板、示例通过；错误样本报 %d 个错误" % badN, "trials/t3_py.json"))
if T5: VR.append(("t5 页面与工具（本地，Chromium）", "%d/%d 通过" % (sum(c["ok"] for c in T5["checks"]), len(T5["checks"])), "trials/t5_result.json"))
if T5L: VR.append(("t5 页面与工具（线上地址）", "%d/%d 通过" % (sum(c["ok"] for c in T5L["checks"]), len(T5L["checks"])), "trials/t5_live_result.json"))
HC = ROOT / "trials/head_check.txt"
if HC.exists():
    ls = [l for l in HC.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
    VR.append(("curl -I 线上文件", "%d/%d 返回 200" % (sum(1 for l in ls if l.startswith("200")), len(ls)), "trials/head_check.txt"))
VR.append(("数据来源", "型号库 100 个（不含价格）；价格 0 条真实数据；演示数据为虚构型号", "data/products.json · data/demo-observations.csv"))
def sec(num, title, kick, body, sid=None):
    sid = sid or "s" + num
    return '<section class="shelf" id="%s" aria-labelledby="h-%s"><div class="rail"><div class="ptag" aria-hidden="true"><span class="no"><small>№</small>%s</span><span class="bc"></span><span class="k">%s</span></div><h2 id="h-%s">%s</h2></div><div class="shelf-body">%s</div></section>' % (sid, sid, num, E(kick), sid, E(title), body)
STC_CLS = {"实测通过": "st-p", "实测受限": "st-l", "官方演示可见": "st-d", "源码或文档可见": "st-s", "待核验": "st-w"}
s01 = '<div class="qa">' + "".join("<div><b>%s 问</b>%s</div>" % (E(a), E(b)) for a, b in EXPERT_Q) + "</div>"
s01 += '<h3>用 ①–⑤ 重写需求</h3><ol class="rw">' + "".join("<li><b>%s</b><span>%s</span></li>" % (E(a), E(b)) for a, b in REWRITE) + "</ol>"
s01 += "<h3>对话里的说法，本站怎么处理</h3>" + tbl(["对话原话（概括）", "本站处理", "标注"], [[E(a), E(b), E(c)] for a, b, c in CLAIMS], label="对话要点处理")
s02 = '<p class="lede">四档是按年薪层级推的思考方式差别，<b>全部是推断</b>，不是对任何人的调查。</p>' + tbl(["年薪档（推断）", "怎么看价格", "评估闭环", "对抗检查", "目标函数"], [[E(a), E(b), E(c), E(d), E(e)] for a, b, c, d, e in TIERS], label="年薪分层思维")
rep_rows = [[str(r["rank"]), '<a href="https://github.com/%s" rel="noopener">%s</a>' % (E(r["name"]), E(r["name"])), str(r["stars"]), E(r["lic"]), '<code>%s</code> %s' % (r["sha"], r["date"][:10]) + ("（已归档）" if r["archived"] else ""), "%d+%d+%d+%d=<b>%d</b>" % (r["fit"], r["col"], r["run"], r["mt"], r["score"]), '<span class="st %s">%s</span>' % (STC_CLS.get(r["status"], ""), E(r["status"])), E(r["mech"])] for r in rows]
s03 = '<p class="lede">共 %d 个仓库，%s 通过 GitHub 连接器逐个读了默认分支最新提交和许可证（上海时间）。打分：适配 40 / 协同 30 / 追踪恢复 20 / 维护许可 10。</p>' % (len(rows), E(sh(META_ALL["queriedFrom"]) + " – " + sh(META_ALL["queriedTo"])[11:]))
s03 += tbl(["#", "仓库", "★", "许可", "最新提交", "得分", "状态", "可借的机制"], rep_rows, label="仓库评分表")
s03 += '<p class="small">未纳入：' + "；".join("%s（%s）" % (E(a), E(b)) for a, b in EXCLUDED) + "</p>"
s03 += '<h3>Top 3 试跑</h3><div class="top3">' + "".join('<div><h4>%s <span class="st %s">%s</span></h4><p>%s</p><pre tabindex="0" role="region" aria-label="%s 的复现命令">%s</pre></div>' % (E(n), STC_CLS.get(s, ""), E(s), E(t), E(n), E(c)) for n, s, t, c in TOP3) + "</div>"
s03 += '<div class="port"><h3>最值得移植：%s</h3><p>%s</p></div>' % (E(PORT[0]), E(PORT[1]))
s03 += '<h3>三条路：正常 / 超时 / 人工退回</h3><figure class="wide"><img src="media/branches.svg" alt="一条价格观测的三条路：正常、超时、人工退回" width="900" height="430" loading="lazy"></figure>'
s03 += '<h3>每个仓库一张价签</h3><div class="cards">' + "".join('<img src="media/repos/%02d.svg" alt="#%d %s，%d 分，%s" width="560" height="300" loading="lazy">' % (r["rank"], r["rank"], E(r["name"]), r["score"], E(r["status"])) for r in rows) + "</div>"
s04 = '<div class="qa">' + "".join("<div><b>%d. %s</b>%s</div>" % (i + 1, E(a), E(b)) for i, (a, b) in enumerate(FP)) + '</div><div class="act"><h3>结论行动</h3><ol>' + "".join("<li>%s</li>" % E(x) for x in ACTION) + "</ol></div>"
tool_html = (ROOT / "_tool.html").read_text(encoding="utf-8")
s05 = '<p class="lede">把观测记录贴进来（或选 CSV 文件），按型号出一张价签：在售中位数和四分位、可核实成交、成色倍数、异常低价、可信度和改价轨迹。下架和没证据的成交会被单独列出，不混进成交价。全部在浏览器里算。</p>' + tool_html
s05 += '<figure class="wide"><img src="media/inspect-ai.svg" alt="AI 生成图：两只手在台灯下检查一部二手手机的屏幕，旁边是放大镜和空白检查卡" width="1152" height="864" loading="lazy"><figcaption class="cap">AI 生成 · 示意图，不是真实商品照片</figcaption></figure>'
s05 += '<h3>字段与规则</h3>' + tbl(["列", "必填", "规则"], [[E(a), b, E(c)] for a, b, c in [("挂牌ID", "是", "同一个挂牌多次观测用同一个 ID；统计只取最新一次"), ("产品ID", "是", "必须在型号库里（P001–P100）；演示用 D01–D03"), ("规格", "", "与型号库的受控规格不一致 → 不进统计"), ("成色", "是", "99新 / 95新 / 90新 / 85新 / 有瑕疵"), ("观测日期", "是", "YYYY-MM-DD"), ("价格", "是", "> 0；同一型号里少数币种的行不进统计"), ("状态", "是", "在售 / 已下架 / 已成交；已下架永远不算成交"), ("成交证据", "", "只有「平台核实」「平台已售标记」能让已成交变成可核实成交"), ("来源类型", "", "平台核实成交 / 质检平台挂牌 / 个人挂牌 / 来源不明 → 决定可信度")]], label="字段规则") + '<p class="small">完整定义见 <a href="data/observations.schema.json">data/observations.schema.json</a>（Table Schema）。</p>'
s06 = tbl(["方向", "会发生什么"], [[E(a), E(b)] for a, b in SCALE100], label="100 倍分析")
s07 = tbl(["#", "风险", "说明", "处理"], [[str(i + 1), "<b>%s</b>" % E(a), E(b), E(c)] for i, (a, b, c) in enumerate(RISKS)], label="20 个风险")
s08 = tbl(["#", "模型", "怎么用"], [[str(i + 1), "<b>%s</b>" % E(a), E(b)] for i, (a, b) in enumerate(MODELS)], label="20 个思维模型") + "<h3>额外模型</h3>" + tbl(["模型", "怎么用"], [["<b>%s</b>" % E(a), E(b)] for a, b in MODELS_EXTRA], label="额外模型")
s09 = tbl(["轮次", "时间（上海）", "问题", "怎么发现", "怎么改", "怎么验证"], [[E(x) for x in r] for r in ROUNDS], label="五轮记录") if ROUNDS else "<p>进行中。</p>"
s10 = tbl(["检查", "结果", "记录"], [[E(a), "<b>%s</b>" % E(b), "<code>%s</code>" % E(c)] for a, b, c in VR], label="验证") + '<h3>需要你本人确认</h3><ul>' + "".join("<li>%s</li>" % E(x) for x in ASK) + "</ul>"
nav = [("s01", "需求"), ("s02", "分层"), ("s03", "仓库"), ("s04", "原理"), ("tool", "价签台"), ("s06", "100×"), ("s07", "风险"), ("s08", "模型"), ("s09", "五轮"), ("verify", "验证")]
h = ['<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s</title><meta name="description" content="%s"><link rel="stylesheet" href="styles.css"></head><body><a class="skip" href="#tool">跳到价签台</a><div class="wrap">' % (E(TITLE), E(SUB))]
h.append('<header class="cover"><div class="cv-l"><div class="cv-tag"><span class="lb2">CHAT 16 · 二手数码</span><b><small>№</small>16</b></div><h1>%s</h1><p class="sub">%s</p><nav class="toc" aria-label="目录">%s</nav><div class="kpis"><div><b>100</b><span>受控规格型号</span></div><div><b>%d</b><span>品类</span></div><div><b>%d</b><span>候选仓库</span></div><div><b>19</b><span>观测表字段</span></div></div></div><figure class="cv-r"><img src="media/hero-ai.svg" alt="AI 生成图：灰色货架上摆着几件二手数码产品，每件旁边一张空白黄色价签" width="1200" height="675"><figcaption class="cap">AI 生成 · 示意图</figcaption></figure></header>' % (E(TITLE), E(SUB), "".join('<a href="#%s">%s</a>' % (a, E(b)) for a, b in nav), len(CC), len(rows)))
h.append('<main>')
h.append(sec("01", "先问清楚，再重写需求", "专家 4 问", s01))
h.append(sec("02", "不同层级怎么看这件事（推断）", "年薪分层", s02))
h.append(sec("03", "%d 个真实仓库，Top3 已试跑" % len(rows), "GitHub 仓库", s03))
h.append(sec("04", "价格到底是什么", "第一性原理 7 问", s04))
h.append(sec("05", "价签台：贴观测，出价签", "建站 · 交互工具", s05, "tool"))
h.append(sec("06", "放大 100 倍会坏在哪", "100 倍分析 · 只分析", s06))
h.append(sec("07", "对照 HMI 主线的 20 个风险", "风险", s07))
h.append(sec("08", "20 个模型 + 额外 3 个", "思维模型", s08))
h.append(sec("09", "每轮修一个真问题", "5 轮去 AI 味", s09))
h.append(sec("10", "验证结果", "验证 · 只放在这里", s10, "verify"))
h.append('</main><footer><p>代码 MIT。本站不含任何真实价格；演示数据是虚构型号和编造数字。对话中的说法标注「%s」。图片为 AI 生成。仓库数据查询于 %s（上海时间）。报告全文：<a href="report.md">report.md</a> · 源码：<a href="https://github.com/wulinjun007/%s">GitHub</a></p></footer></div>' % (E(CHAT), E(sh(META_ALL["queriedTo"])), SLUG))
h.append('<script src="lib/price.js"></' + 'script><script src="data/products.js"></' + 'script><script src="app.js"></' + 'script></body></html>')
(ROOT / "index.html").write_text("".join(h), encoding="utf-8")
md = "# %s\n\n%s\n\n- 线上：%s\n- 视觉风格：%s\n- 仓库数据查询于 %s（上海时间）\n\n" % (TITLE, SUB, URL, STYLE, sh(META_ALL["queriedTo"]))
md += "## 01 专家 4 问 + 需求重写\n\n" + "".join("- **%s**：%s\n" % (a, b) for a, b in EXPERT_Q) + "\n" + "".join("- **%s** %s\n" % (a, b) for a, b in REWRITE) + "\n### 对话里的说法，本站怎么处理\n\n" + mt(["对话原话（概括）", "本站处理", "标注"], CLAIMS)
md += "\n## 02 年薪分层思维（全部为推断）\n\n" + mt(["年薪档", "怎么看价格", "评估闭环", "对抗检查", "目标函数"], TIERS)
md += "\n## 03 GitHub 仓库（%d 个）\n\n" % len(rows) + mt(["#", "仓库", "★", "许可", "最新提交", "适配", "协同", "追踪恢复", "维护许可", "总分", "状态", "可借的机制", "说明"], [[r["rank"], r["name"], r["stars"], r["lic"], "%s %s" % (r["sha"], r["date"]) + ("（已归档）" if r["archived"] else ""), r["fit"], r["col"], r["run"], r["mt"], r["score"], r["status"], r["mech"], r["note"]] for r in rows])
md += "\n未纳入：" + "；".join("%s（%s）" % x for x in EXCLUDED) + "\n\n### Top3 试跑\n\n" + "".join("**%s · %s**\n\n%s\n\n%s\n%s\n%s\n\n" % (n, s, t, BT3, c, BT3) for n, s, t, c in TOP3)
md += "### 最值得移植：%s\n\n%s\n\n### 三分支图\n\nmedia/branches.svg：正常（%s）/ 超时（%s）/ 人工退回（%s）。每仓一张 SVG：media/repos/01–%02d.svg。\n" % (PORT[0], PORT[1], " → ".join(BRANCHES["normal"]), " → ".join(BRANCHES["timeout"]), " → ".join(BRANCHES["reject"]), len(rows))
md += "\n## 04 第一性原理 7 问\n\n" + "".join("%d. **%s** %s\n" % (i + 1, a, b) for i, (a, b) in enumerate(FP)) + "\n**结论行动**\n\n" + "".join("- %s\n" % x for x in ACTION)
md += "\n## 05 建站\n\n- 交互工具「价签台」：贴 CSV 观测（或选文件）→ 每个型号一张价签：在售中位数与 P25–P75、可核实成交中位数、下架与成交未证实数量、成色倍数（以 95 新为 1）、异常低价（同成色中位数的 65%%，建议值，可调；另加 P25−1.5×IQR）、可信度分布与改价轨迹；导出带标记 CSV；空模板下载。规格不符、少数币种的行不进统计。\n- 型号库：100 个受控规格型号（%s），只有型号和规格，不含价格。\n- 图片：media/hero-ai.svg、media/inspect-ai.svg，GenerateImage 生成，页面标注「AI 生成」。\n- 视觉：%s（深色货架底、圆角灰色价签外壳、灰绿墨水屏底 + 黑/红两色墨、等宽粗体价格数字、右下角绿色指示灯，无渐变色块、无黄色）。\n- 发布：main 与 gh-pages 同步，Pages 只从 gh-pages 根目录提供，含 .nojekyll，不用 Actions。\n" % ("、".join("%s %d" % kv for kv in CC.items()), STYLE)
md += "\n### 型号库\n\n" + mt(["产品ID", "品类", "品牌", "型号", "受控规格"], [[p["id"], p["cat"], p["brand"], p["model"], p["spec"]] for p in PRODUCTS])
md += "\n## 06 100 倍分析（只分析，不改代码）\n\n" + mt(["方向", "会发生什么"], SCALE100)
md += "\n## 07 对照 HMI 主线的 20 个风险\n\n" + mt(["#", "风险", "说明", "处理"], [[i + 1, a, b, c] for i, (a, b, c) in enumerate(RISKS)])
md += "\n## 08 思维模型\n\n" + mt(["#", "模型", "怎么用"], [[i + 1, a, b] for i, (a, b) in enumerate(MODELS)]) + "\n额外模型：\n\n" + mt(["模型", "怎么用"], MODELS_EXTRA)
md += "\n## 09 5 轮去 AI 味\n\n" + (mt(["轮次", "时间", "问题", "怎么发现", "怎么改", "怎么验证"], ROUNDS) if ROUNDS else "进行中。\n")
md += "\n## 10 验证 {#verify}\n\n" + mt(["检查", "结果", "记录"], VR) + "\n## 需要你本人确认\n\n" + "".join("- %s\n" % x for x in ASK)
(ROOT / "report.md").write_text(md, encoding="utf-8")
if ROUNDS:
    (ROOT / "iterations/ROUND_LOG.md").write_text("# ROUND_LOG — 对话 16 五轮去 AI 味（上海时间）\n\n" + "".join("## %s｜%s\n\n- 问题：%s\n- 怎么发现：%s\n- 怎么改：%s\n- 怎么验证：%s\n\n" % tuple(r) for r in ROUNDS), encoding="utf-8")
(ROOT / "README.md").write_text("# %s\n\n%s\n\n%s\n\n- 在线：%s\n- 报告：report.md\n- 工具：index.html#tool（lib/price.js 为纯函数，可在 node 里 require）\n- 型号库：data/products.json；观测表模板：data/observations-template.csv；Table Schema：data/observations.schema.json\n\nPages 只从 gh-pages 分支根目录发布。代码 MIT。本站不含任何真实价格。对话中的说法：%s。\n" % (SLUG, TITLE, SUB, URL, CHAT), encoding="utf-8")
(ROOT / ".nojekyll").write_text("", encoding="utf-8")
print("ok", len(rows), "repos;", len(PRODUCTS), "products; VR", len(VR))
