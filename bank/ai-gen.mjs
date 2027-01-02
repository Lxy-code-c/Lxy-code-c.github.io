#!/usr/bin/env node
/**
 * 用 AMD Radeon（OpenAI 兼容）现场生成原创题，编译校验后入库。
 * 用法：node scripts/gen-ai-bank.mjs --count 20 --start 1
 * 环境：ADM_BASE / ADM_KEY / ADM_MODEL
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'bank/data/ai');
const MANIFEST = path.join(OUT_DIR, 'manifest.json');
const TESTS_DIR = path.join(OUT_DIR, 'tests');

// 题文件只留测试点的元信息（组别/名称/大小/基线耗时），数据单独放 tests/<题号>.tests.json。
// 这样单题 JSON 只有几 KB，手机打开列表和题面都轻；点开评测时页面才去拉数据，判题机在仓库里直接读。
async function saveProblem(q) {
  const tests = Array.isArray(q.tests) ? q.tests : [];
  const testsMeta = tests.map((t) => ({
    group: t.group,
    label: t.label,
    kb: Math.round(Buffer.byteLength(String(t.in)) / 1024),
    refMs: t.refMs || null,
    gen: t.gen || undefined,
  }));
  const outline = Object.assign({}, q, { testsMeta });
  delete outline.tests;
  if (tests.length) {
    await fs.mkdir(TESTS_DIR, { recursive: true });
    await fs.writeFile(path.join(TESTS_DIR, q.id + '.tests.json'), JSON.stringify(tests));
  }
  await fs.writeFile(path.join(OUT_DIR, q.id + '.json'), JSON.stringify(outline));
}

const BASE = process.env.ADM_BASE || 'https://developer.amd.com.cn/radeon/api/v1';
const KEY = process.env.ADM_KEY;
const MODEL = process.env.ADM_MODEL || 'DeepSeek-V4-Flash';

const args = process.argv.slice(2);
const getArg = (n, d) => {
  // 同时支持 `--limit 24` 和 `--limit=24`：工作流里习惯写等号形式，
  // 只认空格形式的话会静默退回默认值（补点第一轮就是这样只跑了 16 道）。
  const eq = args.find((a) => a.startsWith('--' + n + '='));
  if (eq) return eq.slice(n.length + 3);   // n 是字符串，别写成 n + 3（那是拼接）
  const i = args.indexOf('--' + n);
  return i > -1 ? args[i + 1] : d;
};
const COUNT = Number(getArg('count', 10));
const START = Number(getArg('start', process.env.GEN_START || 0));
const LIMIT = Number(getArg('limit', 16));          // 补点：本轮最多补几道
const FROM = String(getArg('from', '') || 'AI-0000'); // 补点：从哪个题号往后补（断点续跑）
const CONC = Number(getArg('concurrency', 1));
const GAP_MS = Number(getArg('gap', 16000)); // 上游实测限制：4 请求/分钟

// 知识点轮转：stage 对应 66 页清单的 14 个阶段
const TOPICS = [
  { stage: 'S3', topic: '前缀和', hint: '一维前缀和求区间和，注意 long long' },
  { stage: 'S3', topic: '差分', hint: '区间加、最后输出数组，注意边界 n+2' },
  { stage: 'S4', topic: '模拟', hint: '按题意一步步模拟，注意边界与数组越界' },
  { stage: 'S4', topic: '排序', hint: '结构体排序 + 多关键字比较' },
  { stage: 'S5', topic: '贪心', hint: '按某个关键字排序后扫描，需要说明交换论证' },
  { stage: 'S5', topic: '双指针', hint: '有序数组两端收缩或同向滑动窗口' },
  { stage: 'S6', topic: '栈', hint: '括号匹配或单调栈求下一个更大元素' },
  { stage: 'S6', topic: '队列', hint: 'BFS 层序或滑动窗口最大值用单调队列' },
  { stage: 'S7', topic: '二分查找', hint: '在有序数组里找第一个 >= x 的位置' },
  { stage: 'S7', topic: '二分答案', hint: '答案单调，check 函数是贪心或计数' },
  { stage: 'S8', topic: '递归与 DFS', hint: '网格连通块或全排列搜索' },
  { stage: 'S8', topic: 'BFS', hint: '网格最短路，注意队列与访问标记' },
  { stage: 'S9', topic: '并查集', hint: '路径压缩 + 按秩合并，统计连通块数量' },
  { stage: 'S9', topic: '图论基础', hint: '邻接表存图 + 度数统计' },
  { stage: 'S10', topic: '动态规划', hint: '线性 DP 或 01 背包，写清状态与转移' },
  { stage: 'S10', topic: '背包', hint: '01 背包与完全背包的循环方向差异' },
  { stage: 'S11', topic: '质数筛', hint: '埃氏筛或线性筛，统计区间内质数个数' },
  { stage: 'S11', topic: '快速幂', hint: '模意义下求 a^b，注意 long long 乘法' },
  { stage: 'S12', topic: '字符串', hint: '统计字符出现次数或判断回文' },
  { stage: 'S12', topic: '哈希', hint: '前缀哈希求子串是否相等' },
  { stage: 'S13', topic: '树状数组', hint: '单点修改 + 前缀查询' },
  { stage: 'S13', topic: '区间合并', hint: '按左端点排序后合并重叠区间' },
  { stage: 'S14', topic: '拓扑排序', hint: '入度为零入队，判断有无环' },
  { stage: 'S14', topic: '最短路', hint: 'Dijkstra 堆优化，边权为正' },
  { stage: 'S3', topic: '二维前缀和', hint: '子矩阵求和，容斥四个角' },
  { stage: 'S3', topic: '二维差分', hint: '矩阵区域加，最后前缀和还原' },
  { stage: 'S4', topic: '离散化', hint: '值域太大先排序去重再映射到下标' },
  { stage: 'S4', topic: '归并求逆序对', hint: '归并过程中统计右段先出列的次数' },
  { stage: 'S5', topic: '区间调度贪心', hint: '按右端点排序选不重叠区间' },
  { stage: 'S5', topic: '交换论证贪心', hint: '交换相邻两项证明排序关键字' },
  { stage: 'S5', topic: '三数之和', hint: '排序后枚举第一个数，双指针收缩' },
  { stage: 'S5', topic: '最短和无限制子数组', hint: '前缀和 + 单调队列或双指针' },
  { stage: 'S6', topic: '单调栈', hint: '下一个更大元素，弹栈时结算答案' },
  { stage: 'S6', topic: '直方图最大矩形', hint: '单调栈求左右第一个更矮的位置' },
  { stage: 'S6', topic: '表达式求值', hint: '双栈处理优先级，注意括号' },
  { stage: 'S6', topic: '单调队列', hint: '滑动窗口最值，队首过期就弹出' },
  { stage: 'S7', topic: '二分边界', hint: 'lower_bound / upper_bound 的等号与死循环' },
  { stage: 'S7', topic: '旋转数组查找', hint: '二分时判断哪一半有序' },
  { stage: 'S7', topic: '最大化最小值', hint: '二分答案 + 贪心判定可行性' },
  { stage: 'S7', topic: '最小化最大值', hint: '二分答案 + 划分段数计数' },
  { stage: 'S8', topic: '回溯剪枝', hint: '搜索顺序 + 可行性剪枝，注意重复状态' },
  { stage: 'S8', topic: '多源 BFS', hint: '所有源点一起入队，求最近源距离' },
  { stage: 'S8', topic: '连通块计数', hint: 'DFS/BFS 染色，注意边界' },
  { stage: 'S9', topic: '线性 DP', hint: '定义状态 + 转移 + 边界，注意 long long' },
  { stage: 'S9', topic: '背包 DP', hint: '01 背包倒序枚举容量，完全背包正序' },
  { stage: 'S9', topic: '区间 DP', hint: '按区间长度递增枚举，枚举分割点' },
  { stage: 'S10', topic: '并查集', hint: '路径压缩 + 按秩合并，判连通与环' },
  { stage: 'S10', topic: '最小生成树', hint: 'Kruskal 排序边 + 并查集' },
  { stage: 'S10', topic: '树的遍历与 LCA', hint: '倍增跳祖先，注意深度差' },
  { stage: 'S11', topic: '快速幂', hint: '二进制拆分指数，随时取模' },
  { stage: 'S11', topic: '质数筛', hint: '埃氏筛或线性筛，注意 1 不是质数' },
  { stage: 'S11', topic: '组合数取模', hint: '阶乘预处理 + 逆元' },
  { stage: 'S11', topic: '最大公约数与扩展欧几里得', hint: 'gcd 递归，注意负数' },
  { stage: 'S12', topic: 'KMP', hint: 'next 数组失配跳转，注意下标从 1 开始' },
  { stage: 'S12', topic: 'Trie 字典树', hint: '插入与查询共用节点数组，注意字符映射' },
  { stage: 'S13', topic: '线段树', hint: '区间修改懒标记下推，注意 pushdown 时机' },
  { stage: 'S13', topic: '树状数组求逆序对', hint: '离散化后按值域统计前缀个数' },
  { stage: 'S13', topic: '优先队列合并', hint: '每次取最小的两个合并，注意 long long' },
  { stage: 'S14', topic: '强连通分量', hint: 'Tarjan 时间戳与栈，注意 low 值更新' },
  { stage: 'S14', topic: '差分约束', hint: '转成最短路，注意负环判断' },
];

function promptFor(t, id) {
  // 难度按题号轮转，保证每一批里难题占比稳定；以前示例里写死 "difficulty": 1，
  // 模型就一路照抄 1 星，导致题库全是入门题、大数据点也抓不住复杂度。
  const tier = id % 7;
  const diffNum = tier === 0 ? 7 : tier;
  const diff = {
    1: '入门（刚学完循环和数组），difficulty 必须写 1',
    2: '入门（会排序与计数），difficulty 必须写 2',
    3: '普及-（CSP-J 第一题水平），difficulty 必须写 3',
    4: '普及-（CSP-J 第二题水平），difficulty 必须写 4',
    5: '普及/提高-（CSP-J 后两题），difficulty 必须写 5',
    6: '普及+/提高（需要组合多个算法），difficulty 必须写 6',
    7: '提高（CSP-S 初段，思路要绕一步），difficulty 必须写 7',
  }[diffNum];
  return `你是一位 CSP-J/S 信息学奥赛的出题人。请现场原创一道 C++ 编程题，不要套用任何已有题目。

知识点：${t.topic}
难度：${diff}
出题提示：${t.hint}
阶段代号：${t.stage}

只输出一个 JSON 对象，不要输出任何解释文字，不要用 markdown 代码块包裹。字段固定为：
{
  "title": "题目名，12 字以内，不要引号",
  "stage": "${t.stage}",
  "difficulty": ${diffNum},
  "tags": ["${t.topic}"],
  "statement": "题目描述，2~4 段。公式用 $...$ 包裹；关键词用 **加粗**；要有具体场景，不要空泛",
  "input": "输入格式",
  "output": "输出格式",
  "limits": "数据范围，用 $...$ 写",
  "samples": [{"in": "标准输入原文", "out": "标准输出原文", "note": "一句话说明这组样例在考什么"}],
  "tests": [
    {"group": "基础", "label": "小数据 1", "in": "标准输入原文", "out": "标准输出原文"},
    {"group": "基础", "label": "边界数据", "in": "专门卡边界的极小组（n=1、只有一个元素、全相同元素、最大/最小值等）", "out": "..."},
    {"group": "进阶", "label": "小数据 2", "in": "规模稍大但仍是能手算的小数据", "out": "..."}
  ],
  "stress": "一段完整的 C++17 程序：从标准输入读一个整数 mode（1 表示中等规模，2 表示满规模），向标准输出打印一组合法输入数据。只打印数据，绝对不要打印答案；格式必须与题目输入格式完全一致。",
  "approaches": [
    {"name": "思路一：做法名称（暴力/正解/技巧）", "idea": "180~260 字，讲清楚为什么想到、怎么推、关键步骤与为什么正确", "complexity": "时间 O(...)，空间 O(...)", "code": "完整可编译的 C++17 程序", "author": "一个中文昵称", "voice": "第一人称 60~100 字，说我第一次写时踩的坑"},
    {"name": "思路二：...", "idea": "...", "complexity": "...", "code": "...", "author": "...", "voice": "..."},
    {"name": "思路三：...", "idea": "...", "complexity": "...", "code": "...", "author": "...", "voice": "..."}
  ],
  "pitfalls": ["易错点 1", "易错点 2", "易错点 3"],
  "variants": "①②③ 三个变式，每个一句话"
}

硬性规范（不满足会判不合格）：
1. 至少 2 组样例；每组样例输出必须与你的参考程序真实运行结果完全一致，请逐组手工验算后再写。
2. samples 的 in / out 是纯文本，用 \\n 换行，不要加 markdown 标记。
3. 三个解法必须是真正不同的思路（例如 暴力枚举 / 正解 / 更优写法），不能只改变量名；每个 code 必须能独立通过全部样例。
4. code 是 C++17，一个完整程序（含 main），只用标准输入输出，不要文件读写、不要交互、不要多组测试的奇怪格式（输入格式要在题面里说清）。
5. 数据范围必须与正解复杂度匹配：n 到 1e5 就不许给 O(n^2) 的正解。
6. tests 的 3 组必须是你手工验算过、能被参考程序复现的；其中"边界数据"那组专门卡极端情况（n=1、全相同、最大最小值等）。
7. stress 程序里：mode=1 让数据量在 20~40KB，mode=2 让数据量在 80~120KB，两档都必须落在题目 limits 允许的范围内，不要越界造数据。
8. 数据规模要够狠：如果正解是 O(n log n) 或 O(n)，limits 里 n 的上限写 $10^5$；stress 的 mode=2 要造接近这个上限的数据（文本量 200~600KB），让 O(n^2) 的暴力写法必然超时，别再拿几千个元素敷衍。难度 5 以上的题，必须存在一个「思路对但复杂度不够」的暴力写法会在满规模点上超时。
9. 中文表述，术语准确。`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let JSON_MODE = true;
let lastCall = 0;
async function throttle() {
  const wait = lastCall + GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastCall = Date.now();
}

async function chat(messages) {
  // 关键：上游网关对「非流式」响应有约 60 秒静默超时，超时直接 503
  // （upstream connect error / connection termination）。改成流式后，
  // 数据一直在流动，实测 67 秒的请求也能完整拿到，出题不再被掐断。
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await throttle();
      const r = await fetch(BASE.replace(/\/+$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
        body: JSON.stringify(Object.assign({ model: MODEL, messages, temperature: 0.9, max_tokens: 16000, stream: true },
          JSON_MODE ? { response_format: { type: 'json_object' } } : {})),
        signal: AbortSignal.timeout(600000),
      });
      if (!r.ok) {
        const txt = await r.text();
        if (r.status === 400 && /response_format|json_object/i.test(txt) && JSON_MODE) {
          JSON_MODE = false;
          console.log('上游不支持 response_format，已自动降级为纯文本 JSON');
          continue;
        }
        throw new Error(`HTTP ${r.status} ${txt.slice(0, 160)}`);
      }
      const dec = new TextDecoder();
      let buf = '', content = '', reasoning = '', usage = null;
      for await (const piece of r.body) {
        buf += dec.decode(piece, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          const d = line.slice(5).trim();
          if (d === '[DONE]') continue;
          try {
            const j = JSON.parse(d);
            const de = (j.choices && j.choices[0] && j.choices[0].delta) || {};
            content += de.content || '';
            reasoning += de.reasoning || '';
            if (j.usage) usage = j.usage;
          } catch {}
        }
      }
      let c = content.trim();
      if (!c && reasoning.trim()) {
        // 推理型模型可能把答案写进 reasoning 字段
        const a = reasoning.indexOf('{'), b = reasoning.lastIndexOf('}');
        if (a > -1 && b > a) c = reasoning.slice(a, b + 1);
      }
      if (!c) throw new Error('空内容');
      return { content: c, cost: usage?.cost || 0, tokens: usage?.total_tokens || 0 };
    } catch (e) {
      const msg = String(e.message || e);
      if (attempt === 2) throw e;
      if (/429|503|rate limit/i.test(msg)) { await sleep(30000 * attempt); continue; }
      await sleep(5000 * attempt);
    }
  }
}

function parseJson(text) {
  let s = String(text).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a > -1 && b > a) s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch {}
  return JSON.parse(s.replace(/,\s*([}\]])/g, '$1'));
}

const run = (cmd, argv, opts = {}) =>
  new Promise((resolve) => {
    execFile(cmd, argv, { timeout: 20000, ...opts }, (err, stdout, stderr) =>
      resolve({ ok: !err, stdout: stdout || '', stderr: stderr || '', err })
    );
  });

const norm = (s) => s.replace(/\r/g, '').split('\n').map((x) => x.replace(/[ \t]+$/g, '')).join('\n').trim();

// 跑一个已编译好的可执行文件，喂输入、取输出。maxBuffer 必须放宽，否则大数据输出会被截断成「答案不符」
const runBin = (bin, input, timeoutMs) =>
  new Promise((resolve) => {
    const p = execFile(bin, [], { timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 }, (err, stdout) =>
      resolve({ killed: !!(err && err.killed), code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout: stdout || '' })
    );
    p.stdin.end(input);
  });

async function validate(q) {
  const fatal = [];   // 出现即整题丢弃：字段缺失、编译不过、样例不符
  const notes = [];   // 只记录：某些测试点作废，题目本身还能用
  for (const k of ['title', 'statement', 'input', 'output', 'samples', 'approaches']) {
    if (!q[k] || (Array.isArray(q[k]) && !q[k].length)) fatal.push('缺字段 ' + k);
  }
  if (!Array.isArray(q.tests) || q.tests.length < 2) fatal.push('测试点少于 2 组');
  if (!q.stress || String(q.stress).length < 80) fatal.push('缺数据生成器 stress');
  if (fatal.length) return { ok: false, problems: fatal };

  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'q-'));
  try {
    // 1) 编译全部解法
    const bins = [];
    for (let i = 0; i < q.approaches.length; i++) {
      const ap = q.approaches[i];
      if (!ap.code) { fatal.push(`解法${i + 1} 没代码`); continue; }
      const cpp = path.join(tmp, `a${i}.cpp`);
      const bin = path.join(tmp, `a${i}`);
      await fs.writeFile(cpp, ap.code);
      const cc = await run('g++', ['-O2', '-std=c++17', '-o', bin, cpp]);
      if (!cc.ok) { fatal.push(`解法${i + 1} 编译失败: ${cc.stderr.split('\n')[0].slice(0, 90)}`); continue; }
      bins.push({ i, bin });
    }
    if (fatal.length) return { ok: false, problems: fatal };

    // 2) 样例逐组必须吻合（模型手写的 out 和程序真实输出对不上就整题作废）
    for (const { i, bin } of bins) {
      for (let s = 0; s < Math.min(q.samples.length, 3); s++) {
        const sm = q.samples[s];
        const r = await runBin(bin, String(sm.in) + '\n', 5000);
        if (r.killed) { fatal.push(`解法${i + 1} 样例${s + 1} 超时`); break; }
        if (norm(r.stdout) !== norm(String(sm.out))) {
          fatal.push(`解法${i + 1} 样例${s + 1} 输出不符（期望 ${JSON.stringify(norm(String(sm.out)).slice(0, 30))} 得到 ${JSON.stringify(norm(r.stdout).slice(0, 30))}）`);
          break;
        }
      }
    }
    if (fatal.length) return { ok: false, problems: fatal };

    // 3) 多解法求一致答案：只信「时限内跑完的解法互相一致」的结果。
    //    暴力解法在大数据上超时是正常的（它本来就该超时），不作废该点。
    const consensus = async (input, timeoutMs) => {
      const outs = [];
      for (const { i, bin } of bins) {
        const t0 = Date.now();
        const r = await runBin(bin, input, timeoutMs);
        const ms = Date.now() - t0;
        if (r.killed || r.code !== 0) continue;
        outs.push({ i, out: norm(r.stdout), ms });
      }
      if (!outs.length) return { answer: null, reason: '三个解法都没在时限内跑出结果' };
      if (new Set(outs.map((x) => x.out)).size > 1) return { answer: null, reason: `${outs.length} 个解法跑完但答案互相矛盾` };
      return { answer: outs[0].out, done: outs.length, refMs: Math.min(...outs.map((x) => x.ms)) };
    };

    // 4) 模型给的 3 组小数据点：答案以程序一致输出为准（它手算错了也不影响点的正确性）
    const tests = [];
    for (const t of q.tests.slice(0, 4)) {
      if (!t || !t.in) { notes.push('有空测试点被跳过'); continue; }
      const c = await consensus(String(t.in), 8000);
      if (!c.answer) { notes.push(`点「${t.label || '?'}」作废：${c.reason}`); continue; }
      tests.push({
        group: String(t.group || '基础').slice(0, 6),
        label: String(t.label || '测试点').slice(0, 20),
        in: String(t.in),
        out: c.answer,
        refMs: c.refMs,
      });
    }

    // 5) 用模型给的数据生成器造中/大点，答案同样取多解法一致值
    const genCpp = path.join(tmp, 'gen.cpp');
    const genBin = path.join(tmp, 'gen');
    await fs.writeFile(genCpp, String(q.stress));
    const gc = await run('g++', ['-O2', '-std=c++17', '-o', genBin, genCpp]);
    if (!gc.ok) notes.push('数据生成器编译失败: ' + gc.stderr.split('\n')[0].slice(0, 80));
    else {
      for (const p of [{ mode: 1, group: '进阶', label: '中等规模' }, { mode: 2, group: '极限', label: '满规模' }]) {
        const g = await runBin(genBin, p.mode + '\n', 12000);
        if (g.killed || !g.stdout.trim()) { notes.push(`${p.label}点：生成器没产出数据`); continue; }
        if (g.stdout.length > 600 * 1024) { notes.push(`${p.label}点：数据 ${Math.round(g.stdout.length / 1024)}KB 超 600KB`); continue; }
        const c = await consensus(g.stdout, 25000);
        if (!c.answer) { notes.push(`${p.label}点作废：${c.reason}`); continue; }
        tests.push({ group: p.group, label: p.label, in: g.stdout, out: c.answer, refMs: c.refMs });
      }
    }

    // 6) 排序（基础→进阶→极限），再按总字节压到 300KB 内（题文件太大手机打开会卡）
    const rank = { 基础: 0, 边界: 0, 进阶: 1, 极限: 2 };
    tests.sort((a, b) => (rank[a.group] ?? 9) - (rank[b.group] ?? 9));
    const size = () => tests.reduce((n, t) => n + Buffer.byteLength(t.in) + Buffer.byteLength(t.out), 0);
    while (tests.length > 2 && size() > 800 * 1024) {
      const big = tests.reduce((m, t, i) => (Buffer.byteLength(t.in) > Buffer.byteLength(tests[m].in) ? i : m), 0);
      notes.push(`删掉体积最大的点「${tests[big].label}」（${Math.round(Buffer.byteLength(tests[big].in) / 1024)}KB）`);
      tests.splice(big, 1);
    }
    if (tests.length < 2) fatal.push(`有效测试点只有 ${tests.length} 个`);

    // 7) 全局时限按最慢点的 refMs×8 抬高（1000~5000ms），大点不必硬扛 1000ms
    const slowest = tests.reduce((m, t) => Math.max(m, Number(t.refMs) || 0), 0);
    const limitsMeta = { timeMs: Math.min(5000, Math.max(1000, slowest * 8)), memoryMb: 256 };
    return { ok: fatal.length === 0, problems: fatal, tests, notes, limitsMeta };
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

async function loadManifest() {
  try { return JSON.parse(await fs.readFile(MANIFEST, 'utf8')); } catch {
    return { updatedAt: '', next: 1, items: [] };
  }
}

async function oneTask(t, id, stats) {
  const msgs = [
    { role: 'system', content: '你是严谨的信息学竞赛出题人，只输出 JSON。' },
    { role: 'user', content: promptFor(t, id) },
  ];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const t0 = Date.now();
    let r;
    try { r = await chat(msgs); } catch (e) { stats.errors.push(`${id} 请求失败 ${e.message.slice(0, 80)}`); continue; }
    let q;
    try { q = parseJson(r.content); } catch (e) { stats.errors.push(`${id} JSON 不合法`); continue; }
    const v = await validate(q);
    if (!v.ok) { stats.errors.push(`${id} 校验失败: ${v.problems.slice(0, 2).join('; ')}`); continue; }
    if (v.notes && v.notes.length) stats.notes.push(`${id} ${v.notes.join(' | ')}`);
    const clean = {
      id: `AI-${String(id).padStart(4, '0')}`,
      title: String(q.title).slice(0, 30),
      stage: q.stage || t.stage,
      difficulty: Number(q.difficulty) || 2,
      tags: Array.isArray(q.tags) ? q.tags.slice(0, 4) : [t.topic],
      statement: q.statement,
      input: q.input,
      output: q.output,
      limits: q.limits || '',
      samples: q.samples.slice(0, 3),
      tests: v.tests,
      limitsMeta: v.limitsMeta,
      approaches: q.approaches.slice(0, 3),
      pitfalls: (q.pitfalls || []).slice(0, 4),
      variants: q.variants || '',
      metaGen: { kind: 'ai', model: MODEL, generatedAt: new Date().toISOString().slice(0, 10) },
    };
    stats.cost += r.cost;
    stats.tokens += r.tokens;
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`✅ ${clean.id} ${clean.title}（${t.topic}/${clean.difficulty}★，${clean.approaches.length} 解法，${clean.tests.length} 测试点，${secs}s）`);
    return clean;
  }
  console.log(`❌ AI-${String(id).padStart(4, '0')} 放弃（${t.topic}）`);
  return null;
}

// ---- 老题补测试点（--backfill）----
// 老题只有样例、没有评测点，严格模式提交等于只比样例，验不出复杂度。
// 这里不重写题面和解法，只让模型针对既有题面设计 3 组测试点 + 一个数据生成器，
// 然后复用出题那条流水线（多解法一致校验、stress 造中/满规模点、refMs、limitsMeta）。
function backfillPrompt(q) {
  const sm = (q.samples || []).slice(0, 3)
    .map((s, i) => `样例${i + 1} 输入：\n${s.in}样例${i + 1} 输出：\n${s.out}`).join('\n');
  return `这道题已经存在，题面和标程都不许改，你只需要为它设计评测数据。

标题：${q.title}
题面：${q.statement}
输入格式：${q.input}
输出格式：${q.output}
数据范围：${q.limits || '（题面未单列，按题面推断）'}
${sm}

只输出一个 JSON 对象，不要任何解释，不要 markdown 代码块：
{
  "tests": [{"group":"基础","label":"小数据 1","in":"...","out":"..."}],
  "stress": "一个完整的 C++ 源码字符串"
}
硬性要求：
1. tests 正好 3 组，分别是「小数据」「边界数据」「另一个稍难的小数据」。每组的 in 必须完全符合输入格式与数据范围，out 必须是这组输入的正确答案（自己算准，程序会用标程复核，对不上就作废）。
2. stress 是完整可编译的 C++ 程序：读入第一行整数 mode（1 或 2），向 stdout 输出一组符合本题输入格式的合法数据，不加任何提示文字。mode=1 造中等规模，mode=2 要接近题面数据上限（文本量 200~600KB），让复杂度不够的暴力写法必然超时。
3. stress 必须 g++ -O2 -std=c++17 能编译通过，除了 iostream/vector/algorithm 等标准库不得依赖外部东西。
4. 只输出 JSON。`;
}

async function backfillTask(q, stats) {
  const msgs = [
    { role: 'system', content: '你是严谨的信息学竞赛出题人，只输出 JSON。' },
    { role: 'user', content: backfillPrompt(q) },
  ];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const t0 = Date.now();
    let r;
    try { r = await chat(msgs); } catch (e) { stats.errors.push(`${q.id} 补点请求失败 ${String(e.message).slice(0, 60)}`); continue; }
    let d;
    try { d = parseJson(r.content); } catch { stats.errors.push(`${q.id} 补点 JSON 不合法`); continue; }
    if (!Array.isArray(d.tests) || !d.tests.length) { stats.errors.push(`${q.id} 补点没给 tests`); continue; }
    const v = await validate(Object.assign({}, q, { tests: d.tests, stress: d.stress }));
    if (!v.ok) { stats.errors.push(`${q.id} 补点校验失败: ${v.problems.slice(0, 2).join('; ')}`); continue; }
    stats.cost += r.cost; stats.tokens += r.tokens;
    if (v.notes && v.notes.length) stats.notes.push(`${q.id} ${v.notes.join(' | ')}`);
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`✅ ${q.id} ${q.title} 补上 ${v.tests.length} 点（最大 ${Math.round(Math.max(...v.tests.map((t) => Buffer.byteLength(t.in))) / 1024)}KB，${secs}s）`);
    return Object.assign({}, q, { tests: v.tests, limitsMeta: v.limitsMeta });
  }
  console.log(`❌ ${q.id} 补点放弃`);
  return null;
}

async function runBackfill(stats) {
  const files = (await fs.readdir(OUT_DIR)).filter((f) => /^AI-\d{4}\.json$/.test(f));
  const bare = [];
  for (const f of files) {
    try {
      const q = JSON.parse(await fs.readFile(path.join(OUT_DIR, f), 'utf8'));
      const has = (Array.isArray(q.testsMeta) && q.testsMeta.length) || (Array.isArray(q.tests) && q.tests.length);
      if (!has) bare.push(q);
    } catch {}
  }
  bare.sort((a, b) => a.id.localeCompare(b.id));
  const rest = bare.filter((q) => q.id >= FROM);
  const targets = rest.slice(0, LIMIT);
  console.log(`全库没有测试点的老题 ${bare.length} 道；从 ${FROM} 起待补 ${rest.length} 道，本轮处理 ${targets.length} 道`);
  if (!targets.length) return 0;
  let cursor = 0, done = 0;
  const workers = Array.from({ length: Math.min(CONC, targets.length) }, async () => {
    while (cursor < targets.length) {
      const q = targets[cursor++];
      const r = await backfillTask(q, stats);
      if (r) { await saveProblem(r); done++; }
    }
  });
  await Promise.all(workers);
  console.log(`\n补点完成 ${done}/${targets.length}；花费 $${stats.cost.toFixed(5)}，tokens ${stats.tokens}`);
  if (stats.notes.length) console.log('\n测试点情况：\n' + stats.notes.join('\n'));
  if (stats.errors.length) console.log('失败明细：\n' + stats.errors.slice(0, 40).join('\n'));
  return done;
}

async function main() {
  if (args.includes('--selftest')) {
    const masked = KEY ? KEY.slice(0, 6) + '***' + KEY.slice(-4) : '(空)';
    console.log('ADM_BASE =', BASE);
    console.log('ADM_KEY  =', masked, '长度', KEY ? KEY.length : 0);
    if (!KEY) {
      console.error('❌ 没读到 ADM_KEY。请到 Settings → Secrets and variables → Actions → New repository secret，名称必须正好是 ADM_KEY');
      process.exit(1);
    }
    try {
      const r = await fetch(BASE.replace(/\/+$/, '') + '/models', {
        headers: { Authorization: 'Bearer ' + KEY }, signal: AbortSignal.timeout(30000),
      });
      const t = await r.text();
      console.log('GET /models →', r.status);
      if (!r.ok) { console.error('❌ 鉴权失败：' + t.slice(0, 300)); process.exit(1); }
      let names = [];
      try { const j = JSON.parse(t); names = (j.data || j.models || []).map((x) => x.id || x.name).filter(Boolean); } catch {}
      console.log('✅ Key 可用；可用模型 ' + names.length + ' 个');
      console.log(names.join(', ').slice(0, 600));
      process.exit(0);
    } catch (e) {
      console.error('❌ 连不上上游：' + String(e.message || e).slice(0, 200));
      process.exit(1);
    }
  }

  if (!KEY) { console.error('缺 ADM_KEY'); process.exit(1); }
  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifest = await loadManifest();
  const stats = { cost: 0, tokens: 0, errors: [], notes: [] };
  if (args.includes('--backfill')) {
    const n = await runBackfill(stats);
    console.log(`补点收尾：本轮成功 ${n} 道`);
    process.exit(0);
  }
  let start = START;
  if (!start || start < 1) {
    const maxId = manifest.items.reduce((m, x) => Math.max(m, Number(String(x.id).slice(3)) || 0), 0);
    start = Math.max(manifest.next || 1, maxId + 1);
  }
  console.log(`本次从 AI-${String(start).padStart(4, '0')} 开始，共 ${COUNT} 道，模型 ${MODEL}`);
  const ids = Array.from({ length: COUNT }, (_, i) => start + i);
  const results = [];

  // 简单并发池
  let cursor = 0;
  const workers = Array.from({ length: Math.min(CONC, COUNT) }, async () => {
    while (cursor < ids.length) {
      const idx = cursor++;
      const id = ids[idx];
      const t = TOPICS[(id - 1) % TOPICS.length];
      const q = await oneTask(t, id, stats);
      if (q) {
        results.push(q);
        // 逐题落盘：长批次（几十道）中途被打断时，已通过的题不会跟着丢
        await saveProblem(q);
      }
    }
  });
  await Promise.all(workers);

  results.sort((a, b) => a.id.localeCompare(b.id));
  for (const q of results) {
    await saveProblem(q);
    const exist = manifest.items.find((x) => x.id === q.id);
    const row = { id: q.id, title: q.title, stage: q.stage, difficulty: q.difficulty, tags: q.tags, topic: TOPICS[(Number(q.id.slice(3)) - 1) % TOPICS.length].topic };
    if (exist) Object.assign(exist, row); else manifest.items.push(row);
  }
  // 按目录重建 manifest：多次运行（或本地/CI 同时跑）时，谁最后写谁覆盖，
  // 增量合并会把别人刚入库的条目挤掉，所以这里一律以磁盘上的 json 为准。
  const myItems = [];
  for (const f of await fs.readdir(OUT_DIR)) {
    if (!/^AI-\d+\.json$/.test(f)) continue;
    try {
      const q = JSON.parse(await fs.readFile(path.join(OUT_DIR, f), 'utf8'));
      myItems.push({ id: q.id, title: q.title, stage: q.stage, difficulty: q.difficulty,
                     tags: q.tags || [], topic: (q.tags && q.tags[0]) || 'AI 原创' });
    } catch {}
  }
  myItems.sort((a, b) => a.id.localeCompare(b.id));
  const lastNum = myItems.reduce((m, x) => Math.max(m, Number(String(x.id).slice(3)) || 0), 0);
  manifest.items = myItems;
  manifest.updatedAt = new Date().toISOString();
  manifest.next = Math.max(manifest.next || 1, start + COUNT, lastNum + 1);
  await fs.writeFile(MANIFEST, JSON.stringify(manifest));
  console.log(`manifest 重建：${myItems.length} 道，next=${manifest.next}`);

  console.log(`\n完成 ${results.length}/${COUNT}，累计 ${manifest.items.length} 道；花费 $${stats.cost.toFixed(5)}，tokens ${stats.tokens}`);
  if (stats.notes.length) console.log('\n测试点情况：\n' + stats.notes.join('\n'));
  if (stats.errors.length) console.log('失败明细：\n' + stats.errors.join('\n'));
}

main().catch((e) => { console.error(e); process.exit(1); });
