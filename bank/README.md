# 题库页数据说明

`/bank/` 是一个纯静态页面，没有任何后端。列表与题解全部来自仓库里的 JSON，页面启动时按需拉取。

## 两条自动流水线

| 流水线 | workflow | 频率 | 产出 |
| --- | --- | --- | --- |
| 洛谷目录导入 | `.github/workflows/catalog-sync.yml` | 每小时整点（`0 * * * *`） | `bank/data/catalog.json`，每次追加 100 道 |
| 原创题生成 | `.github/workflows/original-gen.yml` | 每小时第 8 分钟（`8 * * * *`） | `bank/data/generated/`，每次 10 道 |

两条都在 GitHub Actions 里跑，只提交数据文件，**不重建 `index.html`**：页面靠 `data/generated/manifest.json` 动态合并，所以新题上线不需要重新构建。

原创题流水线在提交前会执行 `bank/gen/verify-json.mjs`，把每道题的每种解法 `g++ -O2 -std=c++17` 编译出来、跑一遍题目自带样例，不一致就整批不提交。

## 目录结构

```
bank/data/catalog.json            洛谷目录（pid / 名称 / 难度 / 通过数）
bank/data/generated/manifest.json  自动生成题的列表元数据（列表页只读它）
bank/data/generated/GEN-0001.json  单题详情：题面 + 样例 + 3 种解法 + 易错点 + 变式
bank/gen/families-a.mjs            题族 1–5（区间和、进制、网格最短路、质数、最大子段和）
bank/gen/families-b.mjs            题族 6–10（连通块、差分、二分下界、元音、会议安排）
bank/gen/authors.mjs               虚拟作者池 + 每个族三解法的第一人称补充
bank/gen-batch.mjs                 批量生成器
bank/gen/verify-json.mjs           校验已落盘题目：编译 + 跑样例
bank/gen/enrich.mjs                给老数据回填作者/点赞/补充文案
```

## 本地用法

```bash
cd bank
node gen-batch.mjs --count 10 --seed 20261217   # 生成一批（写 data/generated/）
node gen-batch.mjs --dry-run                    # 只打印题目与样例
node gen/verify-json.mjs                        # 校验全部已生成题
node gen/enrich.mjs                             # 回填作者字段（老数据用）
```

## 容量与滚动淘汰

自动题保留最近 **3000 道**（约 12 天份）。超出后生成器会淘汰最老的批次：删掉对应 `GEN-*.json` 并从 manifest 移除，`manifest.archived` 记录累计淘汰数。这样仓库不会无限膨胀，流水线也不会因为到顶而停摆。

## 题解的作者署名

每道自动题的三种解法会分给三位不同昵称的作者，并带一句第一人称的「我踩过的坑」。这些昵称是**虚拟角色**，仅用于呈现不同写作视角，页面上也标注了「虚拟作者」。

## AI 出题已暂时下线（2026-12-23）

原 `ai.html`（AI 现场出题）、`go.html`（中转地址切换）、`proxy.json`、`worker-proxy.js` 已从仓库删除，
原因是对应的内网穿透地址被回收（请求 502），页面自动连不上。题库、题解、秒出、考场等纯静态部分不受影响。

- 恢复方式：在能开隧道/有固定入口的机器上拿到新地址，然后从 git 历史恢复这几个文件
  （`git checkout <本次提交之前的 SHA> -- bank/ai.html bank/go.html bank/proxy.json bank/worker-proxy.js`），
  把新地址写进 `bank/proxy.json`，再按原样加回页面入口按钮。
- 恢复时记得把 `ai.html` 加回 `bank/check-escape.mjs` 的 `TARGETS` 与属性扫描列表。

## 改页面后必跑的一步

```bash
node bank/check-escape.mjs
```

检查 `live.html` / `index.html` / `template.html` 里的 `esc()` 是否仍然把 `& < > " '`
五个字符都转掉，以及属性里有没有直接插未转义的变量。

为什么单独做个脚本：这几个页面用 `esc()` 拼 `data-copy` / `data-ask` 属性，只转 `& < >` 的话，
模型返回的代码里一个双引号就能截断属性、注入事件属性，在本页同源跑脚本并读走 localStorage 里的
API Key。2026-12-19 修过一次，当晚 19:30 的 c4d6fa5 把整段脚本覆盖回旧实现，问题悄悄复活。
以后动这几个页面的脚本段，改完先跑这个脚本。

## 数据守卫

- `node bank/check-escape.mjs`：渲染页的 `esc()` 必须转义 `& < > " '`，属性插值必须过 esc。
- `node csp-j/check-data.mjs`：`csp-j` 内联数据块不许出现裸 `<` / `</script`，JSON 必须可解析。
- `node bank/check-ai.mjs`：`data/ai/` 由 Actions 自动提交，这里校验字段类型、样例/解法数量、
  文件名与 id 一致、manifest 与文件一一对应、内容里不含 `<script` / NUL。

三个都在 `.github/workflows/static-check.yml` 里，改 `bank/` 或 `csp-j/` 会自动跑。
