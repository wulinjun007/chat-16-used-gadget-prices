#!/usr/bin/env bash
# 抓取「设计参考」版块用的 GitHub 设计系统/组件库元数据 → data/design-systems.js
# 入选：UI 组件库、设计系统、图标库。排除：框架、工具链、awesome 清单、单一组件。
# 用法：tools/fetch-design-systems.sh（需要已登录的 gh）
set -euo pipefail
cd "$(dirname "$0")/.."
CANDIDATES="shadcn-ui/ui ant-design/ant-design mui/material-ui DavidHDev/react-bits ElemeFE/element ionic-team/ionic-framework Semantic-Org/Semantic-UI saadeghi/daisyui tabler/tabler vuetifyjs/vuetify chakra-ui/chakra-ui heroui-inc/heroui layui/layui tailwindlabs/headlessui element-plus/element-plus lucide-icons/lucide react-native-elements/react-native-elements youzan/vant magicuidesign/magicui iview/iview microsoft/fluentui GeekyAnts/NativeBase radix-ui/primitives tusen-ai/naive-ui adobe/react-spectrum callstack/react-native-paper primefaces/primevue bootstrap-vue/bootstrap-vue tamagui/tamagui Semantic-Org/Semantic-UI-React primer/css ant-design/ant-design-mobile segmentio/evergreen markmead/hyperui tachyons-css/tachyons mui/base-ui material-components/material-web unovue/shadcn-vue DouyinFE/semi-design MudBlazor/MudBlazor akveo/react-native-ui-kitten carbon-design-system/carbon microsoft/fast themesberg/flowbite NG-ZORRO/ng-zorro-antd vercel-labs/ui didi/cube-ui uber/baseweb radix-ui/themes mertJF/tailblocks floating-ui/floating-ui jdan/98.css mdbootstrap/TW-Elements gluestack/gluestack-ui wix/react-native-ui-lib uswds/uswds alphagov/govuk-design-system arco-design/arco-design Tencent/tdesign-vue-next storybookjs/storybook tailwindlabs/tailwindcss"
q() { # owner login name → GraphQL alias
  echo "r$1: repository(owner: \"$2\", name: \"$3\") { nameWithOwner stargazerCount pushedAt isArchived archivedAt description url licenseInfo { spdxId } }"
}
i=0; fields=""
for r in $CANDIDATES; do o="${r%%/*}"; n="${r#*/}"; fields+="$(q "$i" "$o" "$n")"; i=$((i+1)); done
gh api graphql -f query="{ $fields }" > samples/design-systems.raw.json
node tools/build-design-systems.js
