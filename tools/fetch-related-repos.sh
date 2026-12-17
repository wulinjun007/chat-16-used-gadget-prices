#!/usr/bin/env bash
# 「GitHub 相关项目」版块的元数据：GitHub GraphQL 实时查询 → samples/related-repos.raw.json + data/related-repos.js
# 用法：tools/fetch-related-repos.sh（需要已登录的 gh）
set -euo pipefail
cd "$(dirname "$0")/.."
C="hendt/ebay-api timotheus/ebaysdk-python dgtlmoon/changedetection.io clucraft/PriceGhost Cybrarist/Discount-Bandit openfoodfacts/open-prices openfoodfacts/open-prices-frontend CamDavidsonPilon/lifelines sebp/scikit-survival ual/hedonic-models matomo-org/device-detector libimobiledevice/libimobiledevice open4good/open4goods driscoll42/ebayMarketAnalyzer omkarcloud/amazon-scraper jakobowsky/AmazonPriceTracker"
q() { echo "r$1: repository(owner: \"$2\", name: \"$3\") { nameWithOwner stargazerCount pushedAt isArchived description url licenseInfo { spdxId } }"; }
i=0; fields=""; for r in $C; do o="${r%%/*}"; n="${r#*/}"; fields+="$(q "$i" "$o" "$n")"; i=$((i+1)); done
gh api graphql -f query="{ $fields }" > samples/related-repos.raw.json
node -e '
const fs=require("fs");const raw=JSON.parse(fs.readFileSync("samples/related-repos.raw.json","utf8")).data;
Object.values(raw).filter(Boolean).sort((a,b)=>b.stargazerCount-a.stargazerCount).forEach(r=>console.log(String(r.stargazerCount).padStart(7),r.nameWithOwner.padEnd(38),((r.licenseInfo||{}).spdxId||"—").padEnd(12),r.pushedAt.slice(0,10),r.isArchived?"ARCHIVED":"", "|",(r.description||"").slice(0,90)));'
