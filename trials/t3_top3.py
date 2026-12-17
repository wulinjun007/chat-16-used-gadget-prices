# Top3 对照：frictionless 校验、duckdb 分位数、statsmodels 享乐回归。python t3_top3.py > t3_py.json
import json, sys, os, math
import frictionless, duckdb, statsmodels, pandas as pd
import statsmodels.formula.api as smf
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H)
out = {"versions": {"frictionless": frictionless.__version__, "duckdb": duckdb.__version__, "statsmodels": statsmodels.__version__}}
schema = frictionless.Schema.from_descriptor(json.load(open(os.path.join(R, "data/observations.schema.json"), encoding="utf-8")))
def val(base, rel):
    cwd = os.getcwd(); os.chdir(base)
    try: rep = frictionless.Resource(path=rel, schema=schema).validate()
    finally: os.chdir(cwd)
    errs = [{"type": t, "row": r, "field": f} for t, r, f in rep.flatten(["type", "rowNumber", "fieldName"])]
    return {"valid": rep.valid, "rows": rep.tasks[0].stats.get("rows") if rep.tasks else None, "errors": errs}
    return {"valid": rep.valid, "rows": rep.tasks[0].stats.get("rows") if rep.tasks else None, "errors": errs}
out["frictionless"] = {"template": val(R, "data/observations-template.csv"), "demo": val(R, "data/demo-observations.csv"), "bad": val(H, "bad-sample.csv")}
spec = {"D01": "128GB", "D02": "16GB+512GB", "D03": "512GB"}
con = duckdb.connect()
con.execute("CREATE TABLE o AS SELECT * FROM read_csv(?, header=true, all_varchar=true)", [os.path.join(R, "data/demo-observations.csv")])
con.execute("CREATE TABLE s(pid VARCHAR, spec VARCHAR)"); con.executemany("INSERT INTO s VALUES (?, ?)", list(spec.items()))
q = """
WITH t AS (SELECT o.*, row_number() OVER () AS line FROM o),
cur AS (SELECT 产品ID AS pid, 币种 AS c, count(*) n FROM t GROUP BY 1, 2),
main AS (SELECT pid, arg_max(c, n) AS c FROM cur GROUP BY pid),
ok AS (SELECT t.* FROM t JOIN s ON t.产品ID = s.pid JOIN main ON main.pid = t.产品ID WHERE t.规格 = s.spec AND t.币种 = main.c),
lastv AS (SELECT * FROM ok QUALIFY row_number() OVER (PARTITION BY 挂牌ID ORDER BY 观测日期 DESC, line DESC) = 1)
"""
g = con.execute(q + "SELECT 产品ID, count(*), quantile_cont(CAST(价格 AS DOUBLE), 0.25), quantile_cont(CAST(价格 AS DOUBLE), 0.5), quantile_cont(CAST(价格 AS DOUBLE), 0.75) FROM lastv WHERE 状态 = '在售' GROUP BY 1 ORDER BY 1").fetchall()
lad = con.execute(q + "SELECT 产品ID, 成色, count(*), quantile_cont(CAST(价格 AS DOUBLE), 0.5) FROM lastv WHERE 状态 = '在售' GROUP BY 1, 2 ORDER BY 1, 2").fetchall()
sold = con.execute(q + "SELECT 产品ID, count(*), quantile_cont(CAST(coalesce(nullif(成交价, ''), 价格) AS DOUBLE), 0.5) FROM lastv WHERE 状态 = '已成交' AND 成交证据 IN ('平台核实', '平台已售标记') GROUP BY 1 ORDER BY 1").fetchall()
out["duckdb"] = {"ask": [{"pid": a, "n": b, "p25": c, "median": d, "p75": e} for a, b, c, d, e in g], "ladder": [{"pid": a, "grade": b, "n": c, "median": d} for a, b, c, d in lad], "sold": [{"pid": a, "n": b, "median": c} for a, b, c in sold]}
js = json.load(open(os.path.join(H, "t3_js.json")))["groups"]
cmp = []
for r in out["duckdb"]["ask"]:
    j = next(x for x in js if x["pid"] == r["pid"])
    for k in ("n", "p25", "median", "p75"): cmp.append({"pid": r["pid"], "what": "在售 " + k, "duckdb": r[k], "js": j["ask"][k], "same": abs(float(r[k]) - float(j["ask"][k])) < 1e-9})
for r in out["duckdb"]["ladder"]:
    j = next(x for x in js if x["pid"] == r["pid"])["ladder"].get(r["grade"])
    cmp.append({"pid": r["pid"], "what": r["grade"] + " 中位数", "duckdb": r["median"], "js": j and j["median"], "same": bool(j) and abs(r["median"] - j["median"]) < 1e-9 and r["n"] == j["n"]})
for r in out["duckdb"]["sold"]:
    j = next(x for x in js if x["pid"] == r["pid"])["sold"]
    cmp.append({"pid": r["pid"], "what": "可核实成交中位数", "duckdb": r["median"], "js": j["median"], "same": abs(r["median"] - j["median"]) < 1e-9 and r["n"] == j["n"]})
out["compare"] = cmp; out["compareSame"] = sum(c["same"] for c in cmp); out["compareTotal"] = len(cmp)
df = con.execute(q + "SELECT 产品ID AS pid, 成色 AS grade, CAST(价格 AS DOUBLE) AS price, 配件 AS acc, 缺陷 AS defect FROM lastv WHERE 状态 = '在售' AND 产品ID = 'D01'").df()
df["full"] = (df["acc"] == "全套").astype(int)
import numpy as np
df["lp"] = np.log(df["price"])
def fit(f):
    m = smf.ols(f, data=df).fit()
    g = {k.split("T.")[-1].rstrip("]"): round(math.exp(v), 3) for k, v in m.params.items() if k.startswith("C(grade")}
    return {"formula": f, "n": int(m.nobs), "r2": round(m.rsquared, 3), "gradeMultipliers": g, "full": round(math.exp(m.params["full"]), 3) if "full" in m.params else None}
out["ols"] = [fit("lp ~ C(grade, Treatment('95新'))"), fit("lp ~ C(grade, Treatment('95新')) + full")]
print(json.dumps(out, ensure_ascii=False, indent=1, default=str))
