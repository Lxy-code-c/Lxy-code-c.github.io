# bank/data/ai —— AI 原创题数据格式

每道题一个文件：`AI-0036.json`，另有 `manifest.json`（列表）与 `_rejected.jsonl`（被拒记录）。
页面是静态的，**字段改了要同时改 `bank/template.html` 和 `bank/index.html`**（两页结构一致，
只差数据注入那一行）。校验：`node bank/check-ai.mjs`、`node bank/check-escape.mjs`。

## 字段说明

| 字段 | 谁在用 | 注意 |
|---|---|---|
| `id` `title` `stage` `topic` `difficulty` `tags` | 列表页、筛选 | difficulty 1~3 |
| `statement` `input` `output` `limits` | 题面 | 纯文本，不渲染 LaTeX |
| `samples[]` `{in,out,note}` | 题面展示 + 快速模式评测 | `out` 必须由程序算出，不采信模型手算 |
| `hidden[]` `{in,out,note}` | **老字段**：只存最大的那一个点 | 旧页面/脚本还在读，新题同时写 `tests[]` 和这里 |
| `tests[]` `{group,label,in,out}` | **洛谷式评测点**，严格模式判的就是这些 | `group` 取 基础/进阶/极限；单点输入 ≤160KB，每题 ≤8 点 |
| `limitsMeta` `{timeMs,memoryMb}` | 判题时限与内存上限 | 页面显示「时限 x 秒 / 内存 y MB」也读这里 |
| `approaches[]` `{name,idea,complexity,code,author,voice}` | 题解；`code[0]` 兼作参考解 | 三份必须是小数据上互不相同的独立思路 |
| `pitfalls[]` `variants` | 避坑与变式 | — |
| `metaGen` `{model,review,fixes,stress,backfill}` | 溯源 | 记录谁出的题、谁审的、改了什么、对拍结果 |

## 为什么 `tests[]` 要连输入一起存

判题机 `bank/judge-run.mjs` 是离线跑的（GitHub Actions runner 里 g++ 真编译真运行），
它需要**每个点的输入数据本身**才能量出真实毫秒和峰值内存。所以数据必须进 JSON。
代价是文件变大：新题约 20KB，带满规模点的能到 580KB。所以上面那两条尺寸上限不是装饰，
**别随手放宽**——手机端打开题目页要下载整个 JSON。

## 公开仓库 = 没有真保密

仓库是 public，`git clone` 就能拿到全部 `tests[]` 和 `hidden[]`。
这套数据适合自测练习，**不能当正式比赛**。真要保密得换私有仓库或加后端。

## 别踩的坑

1. 任何字段里**不能出现字面 `<script`**（会被内联进 HTML 时截断），
   `check-ai.mjs` 会拦。页面渲染一律走 `esc()` 转义五个字符。
2. 不能含 NUL 字节，同样会被 `check-ai.mjs` 拦。
3. 老题补点评测点用：`node bank/ai-gen.mjs --backfill --limit=6`（或直接跑
   `Backfill judge points` 工作流），它会复用出题端的对拍逻辑，
   三解与暴力标尺逐组一致才写入。
4. 手工编辑题目 JSON 后，务必跑 `node bank/check-ai.mjs` 再提交。
