# -*- coding: utf-8 -*-
REPOS = [
 ("duckdb/duckdb", 32, 26, 16, 10, "实测通过", "quantile_cont 线性插值分位数、窗口函数取每个挂牌最新一条", "t3：同一份构造示例，duckdb SQL 与价签台 JS 的在售中位数、P25、P75、各成色中位数逐项一致"),
 ("frictionlessdata/frictionless-py", 34, 24, 16, 9, "实测通过", "Table Schema：列类型、必填、枚举约束", "t3：模板和构造示例通过校验；故意写错成色、日期、状态的样本按行报出错误"),
 ("statsmodels/statsmodels", 30, 22, 16, 10, "实测通过", "OLS 享乐回归：log(价格) ~ 成色 + 电池 + 配件", "t3：在构造示例上跑回归，成色系数的顺序与价签台的成色倍数一致（只验证方法，数据是编的）"),
 ("openfoodfacts/open-prices", 34, 22, 14, 7, "源码或文档可见", "每个价格挂一个证据（proof），证据有类型", "AGPL-3.0；只借思路，对应本站的「成交证据」列"),
 ("dbt-labs/dbt-core", 28, 22, 16, 10, "源码或文档可见", "snapshot：按生效区间保存历史，不覆盖", "放大后用来记挂牌状态变化"),
 ("dgtlmoon/changedetection.io", 26, 22, 16, 8, "源码或文档可见", "监控网页变化并留历史", "用在平台上前要先确认条款允许；本站不做抓取"),
 ("unionai-oss/pandera", 26, 22, 12, 10, "源码或文档可见", "DataFrame 级别的校验规则", "Python 侧入库校验的另一选择"),
 ("great-expectations/great_expectations", 24, 22, 12, 10, "源码或文档可见", "数据质量期望与报告", "仓库现在显示为 fivetran/great_expectations"),
 ("yzhao062/pyod", 26, 18, 12, 10, "源码或文档可见", "多种异常检测算法", "样本少时规则阈值比模型更可解释"),
 ("simonw/datasette", 22, 20, 12, 10, "源码或文档可见", "把 SQLite 发布成可浏览、可查询的网页", "数据积累后可以只读公开"),
 ("simonw/sqlite-utils", 20, 20, 12, 10, "源码或文档可见", "CSV 一键导入 SQLite", "从 CSV 过渡到数据库"),
 ("pola-rs/polars", 18, 20, 10, 10, "源码或文档可见", "快速分组聚合", "数据量大时替代 pandas"),
 ("scikit-learn/scikit-learn", 20, 18, 10, 10, "源码或文档可见", "QuantileRegressor、IsolationForest", "需要足够样本"),
 ("scipy/scipy", 18, 16, 10, 10, "源码或文档可见", "分位数与稳健统计", "基础库"),
 ("pydantic/pydantic", 16, 18, 10, 10, "源码或文档可见", "单条记录的字段校验", "适合做录入 API"),
 ("shap/shap", 18, 14, 8, 10, "源码或文档可见", "解释哪个因素拉高拉低了价格", "依赖先有模型和足够数据"),
 ("interpretml/interpret", 16, 14, 8, 10, "源码或文档可见", "可解释模型（EBM）", "同上"),
 ("facebook/prophet", 14, 14, 8, 9, "源码或文档可见", "时间序列趋势", "仓库现在显示为 meta/prophet；二手价格观测稀疏，暂不适用"),
]
PORT = ("openfoodfacts/open-prices 的「价格挂证据」", "open-prices 里价格可以关联一条证据（proof），证据有固定类型：PRICE_TAG（价签）、RECEIPT（小票）、GDPR_REQUEST、SHOP_IMPORT（见 open_prices/proofs/constants.py），并且规定单店类证据要求同一地点、日期和币种。本站把它落成「成交证据」列：只有「平台核实」「平台已售标记」能让一条记录变成可核实成交；截图、买家口头确认、空白都只算成交未证实。同一型号里币种不一致的行不进统计，也是借的这条思路。")
EXCLUDED = [
 ("各二手平台的非官方爬虫项目", "违反或可能违反平台条款，未纳入"),
 ("camelcamelcamel 等价格追踪服务", "闭源服务，不是 GitHub 仓库"),
]
