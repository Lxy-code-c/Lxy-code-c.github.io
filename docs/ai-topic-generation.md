# AI 现场出题管线（GitHub Actions → AMD 开发者平台）

一页看懂：题库里 `bank/data/ai/AI-*.json` 这些题是怎么来的、为什么慢、卡在哪。
代码入口 `bank/ai-gen.mjs`，工作流 `.github/workflows/ai-gen.yml`。

## 怎么跑

```bash
# 手动出一批
gh workflow run ai-gen.yml -R Lxy-code-c/Lxy-code-c.github.io \
  -f count=5 -f days=365 -f maxNodes=30000 -f gap=16000
# 指定出题模型（不填用仓库默认）
gh workflow run ai-gen.yml -R Lxy-code-c/Lxy-code-c.github.io -f model=DeepSeek-V4.1-Flash -f count=2
```

- `count` 1~20，默认 3。**一批别超过 5 道**：单题全流程约 374 秒，5 道就逼近
  工作流 `timeout-minutes: 40` 的上限。
- `gap` 默认 16000ms——上游限流 4 次/分钟，调小会被限流打回。
- 另有 `schedule: cron '0 1 * * *'`（北京 09:00，每天 3 道）。
  **注意：GitHub 的定时触发不可靠，2026-12-25 实测漏跑一次**，重要批次要手动触发。
- 并发锁 `concurrency: ai-gen`，同时只会有一批在跑。

## 模型与密钥

- 接口是 AMD 开发者平台的 OpenAI 兼容端点（`https://developer.amd.com.cn/radeon/api/v1`），
  密钥放仓库 secret `ADM_KEY`，可选 `ADM_BASE` 覆盖地址。`GET /models` 现有 18 个模型。
- 出题默认 `DeepSeek-V4.1-Flash`；备用池顺序见 `DEFAULT_MODELS`
  （MiniMax-M3 → Hy3 → DeepSeek-V4.1-Flash → DeepSeek-V4-Flash → Step3.7-Flash → DeepSeek-V3.2）。
- 审题模型由仓库变量 `GEN_REVIEW_MODEL` 决定，现为 `DeepSeek-V4-Flash`（与出题模型不同名）。
- **已实测不可用**：`GLM-5.3-Flash`（run 51783468442 里两次 150 秒完全不响应）、
  `Qwen3.8-Flash-Next`（同样无响应）。单模型超时 150 秒，超时才换下一个，
  所以选错模型不会整批卡死，只会白等。
- 审题单独限 90 秒，不再跟出题共用 150 秒（commit `e7ff929`）。

## 四道闸（顺序不能换）

1. **能跑**：三份解法 g++ `-O2 -std=c++17` 编译；样例 1~3 逐字比对；n≤20 小样例
   上三份代码结果必须互不相同——三份等价解要重出（最多 3 次）。
2. **答案唯一**：独立复解用完全不同的方法重算样例，一致即通过；不一致或算不出→直接拒。
   不一致时**不硬否**：以三份独立实现的共同输出为准修正样例，并把修正过程写进
   `metaGen.fixes`（可追溯，不静默改题）。
3. **模型再审一遍**：把题目 JSON 原样发回去当审题人，要求逐组重新算样例、检查
   「答案唯一、题面自洽、三份代码是否真是三种思路、复杂度与数据范围是否匹配」。
   结论写入 `metaGen.review = {model, verdict, issues}`；返回 `revise` 就应用修订版再审，
   最多 2 轮。实测有效：AI-0026 抓 4 处、AI-0027 抓 5 处、AI-0028 抓 2 处、
   AI-0035 由 `DeepSeek-V4-Flash` 抓出「样例 2 输出应为 1 而非 2（两岛相邻）」。
4. **对拍**（`stressTest`）：模型额外提供 `stress.brute`（暴力标尺）与 `stress.gen`（生成器）。
   small 档 24 组随机数据，三份解法逐一与暴力比对，不一致就指出「解法2 与暴力解不一致
   （seed=1，暴力得 "4478"，它给 "4055"）」；large 档跑满 5 秒上限卡复杂度
   （「在满规模数据（380KB）上 5 秒没跑完」）；没给 brute/gen 就跳过，不误杀。

四道闸全过才入库，写 `bank/data/ai/<id>.json`，并把失败原因追加到
`bank/data/ai/_rejected.jsonl`（本地日志会随机器销毁，这份必须留在仓库里）。

## 难度不偏科

`pickLevels()` 按 **1★:2★:3★ ≈ 3:4.5:2.5** 算缺口，优先补最少的那档；一批里最多 1 道 3★。
再加一条：某档近 48 小时连续失败 2 次（`recentFailsByLevel` 读 `_rejected.jsonl`），
本批先跳过那档，避免整批 0 入库。实测降级 4 种情形给出 `3/2/2`、`2/2/2`，连挂时仍能出题。

## 评测点（学洛谷）

每题带 `tests[]`：基础 3 点 / 进阶 2 点 / 极限 1 点，各点等分 100 分（6 点→每点约 16.7 分），
并写 `limitsMeta = {timeMs, memoryMb}`。极限点只存 **≤160KB** 的输入（否则单题 JSON 太大，
会拖慢手机打开题目页）；更大的生成数据只用于当场校验，不入库。
`out` 一律由参考解在隔离环境算出，不采信模型手算。

## 一次真实产出（run 51787002697，2026-12-26）

5 道尝试 → 1 道入库（AI-0036 传送门最短路线，3★ BFS，6 个评测点，文件 580KB），
4 道被拒并有书面记录；AI-0035 的样例 2 被独立复解算出 `1`（模型给 `2`）。
整批 26.5 分钟。拒绝率高是**设计如此**——宁可少出题，也不出错题。
