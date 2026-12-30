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

const BASE = process.env.ADM_BASE || 'https://developer.amd.com.cn/radeon/api/v1';
const KEY = process.env.ADM_KEY;
const MODEL = process.env.ADM_MODEL || 'DeepSeek-V4-Flash';
// 单次请求等多久就放弃：上游偶发“接了不回”，等太久只会白占 runner 时间
const TIMEOUT_MS = Number(process.env.GEN_TIMEOUT_MS || 150000);

// 日志里绝不出现 Key 的任何片段：仓库是公开的，Actions 日志谁都能看
const redact = (s) => {
  let out = String(s == null ? '' : s);
  if (KEY && KEY.length >= 8) out = out.split(KEY).join('[已隐藏]');
  return out.replace(/\b(sk|ak|key)-[A-Za-z0-9_\-]{6,}/gi, '[已隐藏]')
            .replace(/(Bearer\s+)[A-Za-z0-9._\-]{8,}/gi, '$1[已隐藏]');
};

// 给编译与运行用的干净环境：不让 AI 生成的代码看到 workflow 里的机密
const SAFE_ENV = {
  PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
  HOME: os.tmpdir(),
  LANG: 'C.UTF-8',
  LC_ALL: 'C.UTF-8',
  TMPDIR: os.tmpdir(),
};

const args = process.argv.slice(2);
const getArg = (n, d) => {
  const i = args.indexOf('--' + n);
  return i > -1 ? args[i + 1] : d;
};
// 计划数是界面传进来的，夹一下范围：太小没意义，太大直接把 runner 拖死
const rawCount = Number(getArg('count', 10));
const COUNT = Number.isFinite(rawCount) ? Math.min(20, Math.max(1, Math.trunc(rawCount))) : 10;
const START = Number(getArg('start', process.env.GEN_START || 0));
const CONC = Number(getArg('concurrency', 1));
const GAP_MS = Number(getArg('gap', 16000)); // 上游实测限制：4 请求/分钟
// 主力模型超时/不可用时的备用模型，按顺序试，全挂了才放弃这道题
const FALLBACKS = String(getArg('fallback', 'Qwen3.8-Flash-Next,DeepSeek-V4.1-Flash'))
  .split(',').map((x) => x.trim()).filter(Boolean);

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
];

const DIFF_TEXT = {
  1: '入门（刚学完循环和数组，CSP-J 第一题前段）',
  2: '普及-（CSP-J 第一、二题水平，需要一个小技巧）',
  3: '普及/提高-（CSP-J 后两题水平，需要完整的算法设计）',
};
function promptFor(t, idx, lvl) {
  const level = DIFF_TEXT[lvl] ? lvl : 2;
  const diff = DIFF_TEXT[level];
  return `你是一位 CSP-J/S 信息学奥赛的出题人。请现场原创一道 C++ 编程题，不要套用任何已有题目。

知识点：${t.topic}
难度：${diff}
出题提示：${t.hint}
阶段代号：${t.stage}

只输出一个 JSON 对象，不要输出任何解释文字，不要用 markdown 代码块包裹。字段固定为：
{
  "title": "题目名，12 字以内，不要引号",
  "stage": "${t.stage}",
  "difficulty": ${level},
  "tags": ["${t.topic}"],
  "statement": "题目描述，2~4 段。公式用 $...$ 包裹；关键词用 **加粗**；要有具体场景，不要空泛",
  "input": "输入格式",
  "output": "输出格式",
  "limits": "数据范围，用 $...$ 写",
  "samples": [{"in": "标准输入原文", "out": "标准输出原文", "note": "一句话说明这组样例在考什么"}],
  "approaches": [
    {"name": "思路一：做法名称（暴力/正解/技巧）", "idea": "180~260 字，讲清楚为什么想到、怎么推、关键步骤与为什么正确", "complexity": "时间 O(...)，空间 O(...)", "code": "完整可编译的 C++17 程序", "author": "一个中文昵称", "voice": "第一人称 60~100 字，说我第一次写时踩的坑"},
    {"name": "思路二：...", "idea": "...", "complexity": "...", "code": "...", "author": "...", "voice": "..."},
    {"name": "思路三：...", "idea": "...", "complexity": "...", "code": "...", "author": "...", "voice": "..."}
  ],
  "pitfalls": ["易错点 1", "易错点 2", "易错点 3"],
  "variants": "①②③ 三个变式，每个一句话",
  "stress": {
    "brute": "一份显然正确但很慢的 C++17 程序，小数据上跑得动，用来当对拍标尺",
    "gen": "一份 C++17 数据生成器：从 argv[1] 读随机种子、argv[2] 读规模档位（small / mid / large），把一组符合输入格式的数据打到标准输出"
  }
}

硬性规范（不满足会判不合格）：
1. 至少 2 组样例；每组样例输出必须与你的参考程序真实运行结果完全一致，请逐组手工验算后再写。
2. samples 的 in / out 是纯文本，用 \\n 换行，不要加 markdown 标记。
3. 三个解法必须是真正不同的思路（例如 暴力枚举 / 正解 / 更优写法），不能只改变量名；每个 code 必须能独立通过全部样例。
4. code 是 C++17，一个完整程序（含 main），只用标准输入输出，不要文件读写、不要交互、不要多组测试的奇怪格式（输入格式要在题面里说清）。
5. 数据范围必须与正解复杂度匹配：n 到 1e5 就不许给 O(n^2) 的正解。
6. 中文表述，术语准确。
7. 答案必须唯一：同一组输入只能有一个正确答案。不要出多解/顺序任意的题（拓扑序、任意一组可行方案、坐标原点可平移这类都要避免），输出要么是一个数，要么是按题目规定顺序排好的序列。
8. 样例的 out 必须等于你的正解代码对该 in 的真实输出，一个字符都不能差。
9. stress 必填：brute 要比三份解法都朴素但肯定正确（O(n^2) 甚至枚举都行）；gen 必须严格输出题目要求的输入格式，三档规模分别为 small（n ≤ 8、数值取小）、mid（n 在 200~1000、数值中等）、large（取数据范围上限，上限超过 1e5 就按 1e5 造），不许输出空数据或提示文字。
10. 入库前我会用 gen 造 24 组随机小数据，拿 brute 和三份解法逐组比对；再按 small / mid / large 三档各抽几组做成「评测点」随题入库，large 档会卡 5 秒超时。任何一份解法在小数据上与 brute 不一致、或在满规模数据上超时，整道题作废。
11. 额外给两个值当标注：timeMs（这道题合理的运行时限，毫秒整数，通常 1000；数据量特别大才写 2000）与 memoryMb（通常 256）。`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let JSON_MODE = true;
let lastCall = 0;
async function throttle() {
  const wait = lastCall + GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastCall = Date.now();
}

const MODELS = [MODEL, ...FALLBACKS.filter((m) => m !== MODEL)];

async function chat(messages, opts = {}) {
  const order = opts.first ? [opts.first, ...MODELS.filter((m) => m !== opts.first)] : MODELS;
  const temp = typeof opts.temperature === 'number' ? opts.temperature : 0.9;
  // 审题这类"短问短答"的调用不该等满 150 秒：给个更短的独立上限，超了立刻换模型
  const budget = Number(opts.timeout) > 0 ? Number(opts.timeout) : TIMEOUT_MS;
  let lastErr = null;
  for (let mi = 0; mi < order.length; mi++) {
    const model = order[mi];
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await throttle();
        const r = await fetch(BASE.replace(/\/+$/, '') + '/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
          body: JSON.stringify(Object.assign({ model, messages, temperature: temp, max_tokens: 8000 },
            JSON_MODE ? { response_format: { type: 'json_object' } } : {})),
          signal: AbortSignal.timeout(budget),
        });
        const txt = await r.text();
        if (!r.ok) {
          if (r.status === 400 && /response_format|json_object/i.test(txt) && JSON_MODE) {
            JSON_MODE = false;
            console.log('上游不支持 response_format，已自动降级为纯文本 JSON');
            continue;
          }
          throw new Error(`HTTP ${r.status} ${redact(txt.slice(0, 160))}`);
        }
        const j = JSON.parse(txt);
        const c = j.choices?.[0]?.message?.content;
        if (!c) throw new Error('空内容');
        return { content: c, cost: j.usage?.cost || 0, tokens: j.usage?.total_tokens || 0, model };
      } catch (e) {
        const msg = String(e.message || e);
        lastErr = e;
        // 超时/连接被掐：这个模型先别等了，立刻换下一个，节省整批时间
        if (/aborted|timeout|timed out|ETIMEDOUT|socket hang up|ECONNRESET|fetch failed/i.test(msg)) {
          console.log(`  ${model} 第 ${attempt} 次未响应（${Math.round(budget / 1000)}s 上限，${redact(msg).slice(0, 60)}）`);
          break;
        }
        if (attempt === 2) break;
        if (/429|503|rate limit/i.test(msg)) { await sleep(30000 * attempt); continue; }
        await sleep(5000 * attempt);
      }
    }
    if (mi < order.length - 1) console.log(`↪ ${model} 不通，改用备用模型 ${order[mi + 1]}`);
  }
  throw lastErr || new Error('全部模型均失败');
}

// 第二遍：把写好的题目原样发回去，让另一个模型当审题人逐项核验（答案是否唯一、样例是否算对、代码是否真能过样例）
async function reviewDraft(q, r) {
  // 默认让出题的那个模型自己复核；想换“另一个人”来审，设环境变量 GEN_REVIEW_MODEL 即可
  const reviewer = process.env.GEN_REVIEW_MODEL || r.model;
  const msgs = [
    { role: 'system', content: '你是信息学竞赛的审题人兼验算员，只输出 JSON。' },
    {
      role: 'user',
      content: `下面是一道准备入库的原创题。请以审题人身份逐项核验，不要客套：
1) 题面、输入格式、输出格式、数据范围是否自洽且无歧义；
2) 答案是否唯一（多解、顺序任意、任意可行方案的题不合格）；
3) 逐组把样例的 in 代入正解代码手工推演，核对 out 是否完全正确；
4) approaches 里的代码是否是真正不同的思路、能否编译、是否都能通过全部样例；
5) 复杂度与数据范围是否匹配。
全对就输出 {"verdict":"ok","issues":[]}；
有问题就输出 {"verdict":"revise","issues":["问题1","问题2"],"revised":{完整题目 JSON}}，revised 要与输入同结构、含全部字段和三份完整代码，不许省略。
只输出 JSON。\n\n题目：\n${JSON.stringify(q)}`,
    },
  ];
  const rv = await chat(msgs, { first: reviewer, temperature: 0.2, timeout: 90000 });
  const j = parseJson(rv.content);
  return Object.assign(j, { _cost: rv.cost || 0, _tokens: rv.tokens || 0, _model: rv.model });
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

// 模型返回的 JSON 结构不可信：字段类型错了就让整批崩掉（此前一次 400 题的成本全丢），
// 所以这里逐项做类型检查，不合格当成"这道题没通过"处理，而不是让进程抛异常。
function validateShape(q) {
  const problems = [];
  for (const k of ['title', 'statement', 'input', 'output']) {
    if (typeof q[k] !== 'string' || !q[k].trim()) problems.push(`${k} 必须是非空字符串`);
  }
  if (typeof q.limits !== 'undefined' && typeof q.limits !== 'string') problems.push('limits 必须是字符串');
  if (!Array.isArray(q.samples) || !q.samples.length) problems.push('samples 必须是非空数组');
  if (!Array.isArray(q.approaches) || !q.approaches.length) problems.push('approaches 必须是非空数组');
  return problems;
}

async function validate(q) {
  const problems = validateShape(q);
  if (problems.length) return { ok: false, problems, fixes: [] };
  // 只校验前 3 组样例 / 前 3 个解法（入库也只留 3 个）：模型偶尔会吐 20 个，
  // 一个不拦就是 60 次编译 + 60 次运行，白烧 runner 时间。
  const samples = q.samples.slice(0, 3).map((s) => ({ in: String(s && s.in != null ? s.in : ''), out: String(s && s.out != null ? s.out : '') }));
  const approaches = q.approaches.slice(0, 3);
  if (q.approaches.length > 3) console.log(`   （解法给了 ${q.approaches.length} 个，只校验并入前 3 个）`);
  if (approaches.some((a) => !a || typeof a.code !== 'string' || !a.code.trim())) {
    return { ok: false, problems: ['有解法缺 code 或 code 不是字符串'], fixes: [] };
  }
  if (approaches.some((a) => a.code.length > 200000)) {
    return { ok: false, problems: ['解法代码超过 200 KB，疑似模型跑飞'], fixes: [] };
  }
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'q-'));
  const outs = [];
  try {
    for (let i = 0; i < approaches.length; i++) {
      const ap = approaches[i];
      const cpp = path.join(tmp, `a${i}.cpp`);
      const bin = path.join(tmp, `a${i}`);
      await fs.writeFile(cpp, ap.code);
      const cc = await run('g++', ['-O2', '-std=c++17', '-o', bin, cpp], { env: SAFE_ENV });
      if (!cc.ok) { problems.push(`解法${i + 1} 编译失败: ${cc.stderr.split('\n')[0].slice(0, 90)}`); continue; }
      const row = [];
      for (let s = 0; s < samples.length; s++) {
        const r = await new Promise((resolve) => {
          // 生成出来的程序是不可信代码：不给它机密环境变量，工作目录也锁在临时目录里
          const p = execFile(bin, [], { timeout: 5000, env: SAFE_ENV, cwd: tmp }, (err, stdout) => resolve({ err, stdout: stdout || '' }));
          // 有些生成的程序根本不读输入就直接退出，这时写 stdin 会 EPIPE；吞掉即可，别让整个任务崩
          p.stdin.on('error', () => {});
          try { p.stdin.end(samples[s].in + '\n'); } catch {}
        });
        if (r.err && r.err.killed) { row.push(null); problems.push(`解法${i + 1} 样例${s + 1} 超时`); continue; }
        row.push(norm(r.stdout));
      }
      outs.push({ i, row });
    }
    // 多解法交叉验证：同一组样例，各解法输出必须一致；不一致说明题面自相矛盾或有多解
    for (let s = 0; s < samples.length; s++) {
      const vals = outs.map((o) => o.row[s]).filter((v) => v !== null && v !== undefined);
      if (vals.length < 2) continue;
      const uniq = [...new Set(vals)];
      if (uniq.length > 1) {
        problems.push(`样例${s + 1} 各解法输出不一致（${uniq.map((v) => JSON.stringify(v.slice(0, 20))).join(' vs ')}），题面自相矛盾或多解`);
      }
    }
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
  const fixes = [];
  if (!problems.length) {
    // 各解法彼此一致、但和写下来的样例答案不符：以程序真实输出为准修正样例。
    // 手算错一个数字不该让整道题作废，这样页面上展示的样例也一定可复现。
    for (let s = 0; s < samples.length; s++) {
      const vals = [...new Set(outs.map((o) => o.row[s]).filter((v) => v !== null && v !== undefined))];
      if (vals.length !== 1) continue;
      const declared = norm(samples[s].out);
      if (declared !== vals[0]) {
        fixes.push(`样例${s + 1} 答案按程序输出修正 ${JSON.stringify(declared.slice(0, 24))} -> ${JSON.stringify(vals[0].slice(0, 24))}`);
        samples[s].out = vals[0];
      }
    }
    // 修正必须回写到题目本体：samples 是副本，不改回去，入库的还是手算错的答案
    for (let s = 0; s < samples.length && s < q.samples.length; s++) {
      if (q.samples[s] && typeof q.samples[s] === 'object') q.samples[s].out = samples[s].out;
    }
  }
  let stress = { skipped: true, hidden: [], problems: [] };
  if (!problems.length) {
    const st = await stressTest(q);
    stress = st;
    if (st.problems && st.problems.length) problems.push(...st.problems);
  }
  return { ok: problems.length === 0, problems, fixes, stress };
}


// 对拍：拿模型自己给的「显然正确但慢」的 brute 当标尺，在随机小数据上逐组比对三份解法；
// 再把数据放到满规模跑一遍，谁超时谁崩掉就当场判掉。这是「样例过了但大数据 WA/TLE」的唯一防线。
const STRESS_ROUNDS = 24;
const REJECT_LOG = path.join(OUT_DIR, '_rejected.jsonl');

async function logReject(id, topic, why, lvl) {
  const line = JSON.stringify({
    id: `AI-${String(id).padStart(4, '0')}`, topic, lv: Number(lvl) || null,
    at: new Date().toISOString(),
    why: (why || []).slice(0, 4).map((x) => String(x).slice(0, 200)),
  }) + '\n';
  try { await fs.appendFile(REJECT_LOG, line); } catch (e) { console.log('   \u26a0 失败记录写不进去：' + redact(String(e.message || e))); }
}

async function stressTest(q) {
  const out = { skipped: true, hidden: [], tests: [], problems: [] };
  const sp = q.stress || {};
  if (typeof sp.brute !== 'string' || typeof sp.gen !== 'string' || !sp.brute.trim() || !sp.gen.trim()) {
    console.log('   （没给 brute/gen，对拍与评测点生成跳过）');
    return out;
  }
  if (sp.brute.length > 200000 || sp.gen.length > 200000) {
    out.problems.push('stress.brute / stress.gen 代码超过 200 KB');
    return out;
  }
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'st-'));
  const compile = async (name, code) => {
    if (typeof code !== 'string' || !code.trim()) return null;
    const cpp = path.join(tmp, name + '.cpp');
    const bin = path.join(tmp, name);
    await fs.writeFile(cpp, code);
    const r = await run('g++', ['-O2', '-std=c++17', '-o', bin, cpp], { env: SAFE_ENV });
    return r.ok ? bin : null;
  };
  const exec = (bin, argv, input, timeout) => new Promise((resolve) => {
    const p = execFile(bin, argv, { timeout, env: SAFE_ENV, cwd: tmp, maxBuffer: 16 << 20 }, (err, stdout) =>
      resolve({ err, stdout: stdout || '' })
    );
    p.stdin.on('error', () => {});
    try { p.stdin.end(input + '\n'); } catch {}
  });
  try {
    const brute = await compile('brute', sp.brute);
    if (!brute) { out.problems.push('stress.brute 编译失败（对拍标尺不可用）'); return out; }
    const gen = await compile('gen', sp.gen);
    if (!gen) { out.problems.push('stress.gen 编译失败（造不出数据）'); return out; }
    const appr = [];
    for (let i = 0; i < Math.min(3, (q.approaches || []).length); i++) {
      appr.push(await compile('ap' + i, (q.approaches[i] || {}).code));
    }
    const mismatch = [];
    const pickSmall = [];
    let badGen = 0;
    for (let seed = 1; seed <= STRESS_ROUNDS; seed++) {
      const g = await exec(gen, [String(seed), 'small'], '', 3000);
      if (g.err || !g.stdout.trim()) { badGen++; continue; }
      const inp = g.stdout;
      if (inp.length > (1 << 20)) { badGen++; continue; }
      const b = await exec(brute, [], inp, 3000);
      // 生成器造的数据连暴力解都跑不动：多半是格式不合题目，算生成器的问题，不算解法的
      if (b.err) { badGen++; continue; }
      const want = norm(b.stdout);
      let bad = null;
      for (let i = 0; i < appr.length; i++) {
        if (!appr[i]) continue;
        const r = await exec(appr[i], [], inp, 3000);
        if (r.err) { bad = `解法${i + 1} 在随机数据上崩了或 3 秒超时（seed=${seed}）`; break; }
        const got = norm(r.stdout);
        if (got !== want) { bad = `解法${i + 1} 与暴力解不一致（seed=${seed}，暴力得 ${JSON.stringify(want.slice(0, 20))}，它给 ${JSON.stringify(got.slice(0, 20))}）`; break; }
      }
      if (bad) { mismatch.push(bad); if (mismatch.length >= 2) break; continue; }
      if (pickSmall.length < 3 && inp.length < (40 << 10) && want.length < 20000) pickSmall.push({ in: inp, out: want });
    }
    if (badGen > STRESS_ROUNDS / 2) {
      console.log(`   （生成器 ${badGen}/${STRESS_ROUNDS} 组数据连暴力解都跑不动，对拍跳过）`);
      return out;
    }
    if (mismatch.length) { out.problems.push(...mismatch); return out; }
    pickSmall.forEach((t, i) => out.tests.push({ group: '基础', label: '小数据 ' + (i + 1), in: t.in, out: t.out }));

    // 进阶档：n 在 200~1000，暴力解还跑得动，能当标尺
    let midN = 0;
    for (const seed of [11, 12, 13]) {
      if (midN >= 2) break;
      const g = await exec(gen, [String(seed), 'mid'], '', 5000);
      if (g.err || !g.stdout.trim()) continue;
      const inp = g.stdout;
      if (inp.length > (90 << 10)) continue;
      const b = await exec(brute, [], inp, 4000);
      if (b.err) continue; // 连暴力解都跑不动，这组点不要
      const want = norm(b.stdout);
      let bad = null;
      for (let i = 0; i < appr.length; i++) {
        if (!appr[i]) continue;
        const r = await exec(appr[i], [], inp, 4000);
        if (r.err) { bad = `解法${i + 1} 在中等数据（${(inp.length / 1024).toFixed(0)}KB）上超时或崩溃`; break; }
        if (norm(r.stdout) !== want) { bad = `解法${i + 1} 在中等数据上与暴力解不一致（seed=${seed}）`; break; }
      }
      if (bad) { out.problems.push(bad); return out; }
      midN++;
      out.tests.push({ group: '进阶', label: '中等数据 ' + midN, in: inp, out: want });
    }

    // 极限档：满规模能不能跑完、三份解法说法是否一致
    const big = await exec(gen, ['1', 'large'], '', 15000);
    if (big.err || !big.stdout.trim()) {
      console.log('   （生成器没造出满规模数据，极限点跳过）');
    } else {
      const inp = big.stdout;
      const kb = (inp.length / 1024).toFixed(0);
      const vals = [];
      for (let i = 0; i < appr.length; i++) {
        if (!appr[i]) continue;
        const r = await exec(appr[i], [], inp, 5000);
        if (r.err && r.err.killed) out.problems.push(`解法${i + 1} 在满规模数据（${kb}KB）上 5 秒没跑完，复杂度与数据范围不匹配`);
        else if (r.err) out.problems.push(`解法${i + 1} 在满规模数据上异常退出（${String(r.err.message || '').slice(0, 60)}）`);
        else vals.push(norm(r.stdout));
      }
      if (!out.problems.length && vals.length >= 2 && new Set(vals).size > 1) {
        out.problems.push('满规模数据上各解法输出不一致（大数据才暴露的多解或溢出问题）');
      }
      if (!out.problems.length && vals.length && inp.length <= (160 << 10) && vals[0].length < 120000) {
        out.tests.push({ group: '极限', label: '满规模数据（' + kb + 'KB）', in: inp, out: vals[0] });
      }
    }
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
  if (!out.problems.length) {
    out.skipped = false;
    // 老字段 hidden 继续写一份（只放最大的那个点），旧页面/旧脚本还能用
    const last = out.tests[out.tests.length - 1];
    if (last) out.hidden = [{ in: last.in, out: last.out, note: last.group + '隐藏测试' }];
    console.log(`   \ud83d\udd2c 对拍通过：${STRESS_ROUNDS} 组随机数据三解一致，生成 ${out.tests.length} 个评测点（基础 ${out.tests.filter((t) => t.group === '基础').length} / 进阶 ${out.tests.filter((t) => t.group === '进阶').length} / 极限 ${out.tests.filter((t) => t.group === '极限').length}）`);
  }
  return out;
}

async function loadManifest() {
  try { return JSON.parse(await fs.readFile(MANIFEST, 'utf8')); } catch {
    return { updatedAt: '', next: 1, items: [] };
  }
}

// 每道题一通过校验就写盘 + 更新 manifest：此前是全部跑完才统一写，
// 中途任何异常（一个畸形 JSON、runner 超时）都会把已经花掉钱的题全丢掉。
let MANIFEST_STATE = null;
let persistChain = Promise.resolve();
function persist(q) {
  persistChain = persistChain.then(async () => {
    await fs.writeFile(path.join(OUT_DIR, q.id + '.json'), JSON.stringify(q));
    const exist = MANIFEST_STATE.items.find((x) => x.id === q.id);
    const row = { id: q.id, title: q.title, stage: q.stage, difficulty: q.difficulty, tags: q.tags, topic: q.topic };
    if (exist) Object.assign(exist, row); else MANIFEST_STATE.items.push(row);
    MANIFEST_STATE.items.sort((a, b) => a.id.localeCompare(b.id));
    MANIFEST_STATE.updatedAt = new Date().toISOString();
    MANIFEST_STATE.next = Math.max(MANIFEST_STATE.next || 1, Number(String(q.id).slice(3)) + 1);
    await fs.writeFile(MANIFEST, JSON.stringify(MANIFEST_STATE));
  }).catch((e) => console.log('   \u26a0 写盘失败 ' + q.id + '：' + redact(e.message)));
  return persistChain;
}

// 难度补缺：现在库里 1★ 偏多，靠 idx%3 猜难度越出越偏。改成读现有分布，
// 按目标配比（1★ 3 : 2★ 4.5 : 3★ 2.5）选「最不够」的那一档，一批里 3★ 最多 1 道。
async function recentFailsByLevel(hours = 48) {
  const out = { 1: 0, 2: 0, 3: 0 };
  let raw = '';
  try { raw = await fs.readFile(REJECT_LOG, 'utf8'); } catch { return out; }
  const since = Date.now() - hours * 3600 * 1000;
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    try {
      const j = JSON.parse(line);
      const t = Date.parse(j.at);
      if (Number.isFinite(t) && t < since) continue;
      const lv = Number(j.lv);
      if (lv >= 1 && lv <= 3) out[lv]++;
    } catch {}
  }
  return out;
}

function pickLevels(items, n, recentFail) {
  const c = { 1: 0, 2: 0, 3: 0 };
  for (const it of items || []) {
    const d = Math.min(3, Math.max(1, Number(it.difficulty) || 2));
    c[d]++;
  }
  const W = { 1: 0.3, 2: 0.45, 3: 0.25 };
  const out = [];
  let used3 = 0;
  const rfail = recentFail || { 1: 0, 2: 0, 3: 0 };
  for (let k = 0; k < n; k++) {
    let cand = [1, 2, 3].filter((L) => !(L === 3 && used3 >= 1) && (rfail[L] || 0) < 2);
    if (!cand.length) cand = [1, 2, 3].filter((L) => !(L === 3 && used3 >= 1));
    let best = cand[0], score = Infinity;
    for (const L of cand) {
      const sc = c[L] / W[L];
      if (sc < score - 1e-9) { score = sc; best = L; }
    }
    out.push(best);
    c[best]++;
    if (best === 3) used3++;
  }
  return out;
}

async function oneTask(t, id, stats, lvl) {
  const msgs = [
    { role: 'system', content: '你是严谨的信息学竞赛出题人，只输出 JSON。' },
    { role: 'user', content: promptFor(t, id, lvl) },
  ];
  const reasons = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const t0 = Date.now();
    let r;
    try { r = await chat(msgs); } catch (e) { const m = `${id} 请求失败 ${e.message.slice(0, 80)}`; stats.errors.push(m); reasons.push(m); continue; }
    let q;
    let reviewMeta = { model: null, verdict: 'skipped', issues: [] };
    try {
      q = parseJson(r.content);
    } catch (e) {
      const m = `${id} JSON 不合法（第${attempt}次）`; stats.errors.push(m); reasons.push(m);
      msgs.push({ role: 'assistant', content: r.content });
      msgs.push({ role: 'user', content: '上面这版不是合法 JSON。请只输出一个完整 JSON 对象，不要任何解释或代码块标记。' });
      continue;
    }
    // 第二遍：原样发回给模型再审一遍；审出问题就用修订版继续
    reviewMeta = null;
    try {
      const rv = await reviewDraft(q, r);
      stats.cost += rv._cost;
      stats.tokens += rv._tokens;
      if (rv.verdict === 'revise' && rv.revised && rv.revised.samples && rv.revised.approaches) {
        const issues = Array.isArray(rv.issues) ? rv.issues : [];
        console.log(`   \u270f\ufe0f ${rv._model} 审出 ${issues.length} 处问题，改用修订版：${issues.slice(0, 2).join('\uff1b').slice(0, 120)}`);
        q = rv.revised;
        reviewMeta = { model: rv._model, verdict: 'revise', issues: issues.slice(0, 6).map((x) => String(x).slice(0, 120)) };
      } else {
        console.log(`   \ud83d\udd0d ${rv._model} 审题通过`);
        reviewMeta = { model: rv._model, verdict: 'ok', issues: [] };
      }
    } catch (e) {
      console.log(`   \u26a0 审题环节跳过（${redact(String(e.message || e)).slice(0, 60)}）`);
      reviewMeta = { model: null, verdict: 'skipped', issues: [] };
    }
    let v;
    try {
      v = await validate(q);
    } catch (e) {
      v = { ok: false, problems: ['校验过程异常：' + redact(String(e.message || e)).slice(0, 80)], fixes: [] };
    }
    if (!v.ok) {
      const m = `${id} 校验失败（第${attempt}次）: ${v.problems.slice(0, 3).join('; ')}`; stats.errors.push(m); reasons.push(m);
      // 把编译/样例不符的具体诊断回喂给模型，让它自己修正样例或题面，而不是整道丢掉
      msgs.push({ role: 'assistant', content: r.content });
      msgs.push({ role: 'user', content: `上一版没过自动校验：\n- ${v.problems.join('\n- ')}\n请据此只输出修正后的完整 JSON。要求：样例的期望输出必须与正解程序的实际输出逐字一致；若两者矛盾，请改题面或改样例，不许为了迁就样例去改坏正解。如果诊断是「各解法输出不一致」，说明题目多解，请改成答案唯一的题。` });
      continue;
    }
    const clean = {
      id: `AI-${String(id).padStart(4, '0')}`,
      title: String(q.title).slice(0, 30),
      stage: String(q.stage || t.stage).slice(0, 8),
      topic: t.topic,
      difficulty: Number(lvl) || Number(q.difficulty) || 2,
      tags: (Array.isArray(q.tags) ? q.tags : [t.topic]).slice(0, 4).map((x) => String(x).slice(0, 20)),
      statement: String(q.statement),
      input: String(q.input),
      output: String(q.output),
      limits: String(q.limits || ''),
      // 样例与解法都在 validate 里按字符串校验过，这里只截断数量；页面对这些字段是转义后渲染的
      samples: q.samples.slice(0, 3).map((x) => ({ in: String(x.in), out: String(x.out), note: String(x.note || '') })),
      approaches: q.approaches.slice(0, 3).map((a) => ({
        name: String(a.name || ''), idea: String(a.idea || ''), complexity: String(a.complexity || ''),
        code: String(a.code), author: String(a.author || ''), voice: String(a.voice || ''),
      })),
      pitfalls: (Array.isArray(q.pitfalls) ? q.pitfalls : []).slice(0, 4).map((x) => String(x)),
      variants: String(q.variants || ''),
      // 评测点（洛谷式）：样例之外的小/中/满规模数据，随题入库，页面逐点判分用
      ...((v.stress && v.stress.tests && v.stress.tests.length) ? { tests: v.stress.tests.slice(0, 8) } : {}),
      ...((v.stress && v.stress.hidden && v.stress.hidden.length) ? { hidden: v.stress.hidden.slice(0, 1) } : {}),
      limitsMeta: {
        timeMs: Math.min(5000, Math.max(200, Number(q.timeMs) || 1000)),
        memoryMb: Math.min(1024, Math.max(32, Number(q.memoryMb) || 256)),
      },
      metaGen: {
        kind: 'ai', model: r.model || MODEL, generatedAt: new Date().toISOString().slice(0, 10),
        review: reviewMeta,
        fixes: (v.fixes || []).slice(0, 4),
        stress: (v.stress && !v.stress.skipped) ? { rounds: 24, hidden: (v.stress.hidden || []).length } : { skipped: true },
      },
    };
    stats.cost += r.cost;
    stats.tokens += r.tokens;
    if (v.fixes && v.fixes.length) console.log(`   ↳ ${v.fixes.join('；')}`);
    await persist(clean);
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`✅ ${clean.id} ${clean.title}（${t.topic}/${clean.difficulty}★，${clean.approaches.length} 解法，${secs}s，${r.model || MODEL}）`);
    return clean;
  }
  console.log(`❌ AI-${String(id).padStart(4, '0')} 放弃（${t.topic}）`);
  await logReject(id, t.topic, reasons, lvl);
  return null;
}

// ===== 补评测点（--backfill）=====
// 老题只有 2~3 个样例点，判「时间超限/内存超限」没意义。这里让模型只补两样东西：
// 一个暴力标尺 brute、一个数据生成器 gen，然后复用出题端的 stressTest 逐组比对，
// 三解与暴力在小数据一致、中等数据不崩、满规模不超时，才把新点写进 tests[]。
async function backfill() {
  const limit = Number((args.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || 8);
  // 截止时间（分钟）：到点就收尾提交，别等 workflow 的 40 分钟硬超时把已补好的全丢掉
  const deadlineMin = Number((args.find((a) => a.startsWith('--deadline=')) || '').split('=')[1] || 32);
  const hardStop = Date.now() + deadlineMin * 60000;
  const from = (args.find((a) => a.startsWith('--from=')) || '').split('=')[1] || '';
  const files = (await fs.readdir(OUT_DIR)).filter((f) => /^AI-\d+\.json$/.test(f)).sort();
  const todo = [];
  for (const f of files) {
    let p;
    try { p = JSON.parse(await fs.readFile(path.join(OUT_DIR, f), 'utf8')); } catch { continue; }
    if ((p.tests || []).length >= 4) continue;
    if ((p.approaches || []).filter((a) => a && a.code).length < 2) continue;
    if (from && p.id < from) continue;
    todo.push(p);
  }
  console.log('缺评测点的题：' + todo.length + ' 道，本轮最多补 ' + limit + ' 道');
  let done = 0; const fail = [];
  let hitDeadline = false;
  for (const p of todo.slice(0, limit)) {
    if (Date.now() > hardStop) { hitDeadline = true; console.log('到截止时间，剩余 ' + (todo.length - done - fail.length) + ' 道下轮再补'); break; }
    const t0 = Date.now();
    const ask = {
      title: p.title, statement: p.statement, input: p.input, output: p.output, limits: p.limits || '',
      samples: (p.samples || []).map((x) => ({ in: x.in, out: x.out })),
      need: {
        brute: '一份显然正确但很慢的 C++17 程序（O(n^2) 或全枚举都行），读同样的输入、输出同样的答案，小数据跑得动',
        gen: '一份 C++17 数据生成器：argv[1]=随机种子(整数)，argv[2]=small|mid|large；small 取 n≤8 且数值小，mid 取 n 在 200~1000，large 取数据范围上限（上限超过 1e5 就按 1e5）；严格按题目输入格式输出，禁止输出任何提示文字或空数据',
      },
    };
    let r, sp;
    try {
      r = await chat([
        { role: 'system', content: '你在为一道已经存在的编程奥赛题补对拍工具。只输出一个 JSON 对象，字段就两个：brute 和 gen，值都是完整可编译的 C++17 源码字符串。' },
        { role: 'user', content: JSON.stringify(ask) },
      ], { temperature: 0.2 });
    } catch (e) { fail.push(p.id + ' 请求失败：' + redact(String(e.message || e)).slice(0, 70)); continue; }
    try { sp = parseJson(r.content); } catch { fail.push(p.id + ' 返回不是合法 JSON'); continue; }
    if (!sp || typeof sp.brute !== 'string' || typeof sp.gen !== 'string' || !sp.brute.trim() || !sp.gen.trim()) {
      fail.push(p.id + ' 没给出 brute/gen'); continue;
    }
    let res;
    try { res = await stressTest({ samples: p.samples, approaches: p.approaches, stress: sp }); }
    catch (e) { fail.push(p.id + ' 对拍异常：' + redact(String(e.message || e)).slice(0, 70)); continue; }
    if (res.skipped) { fail.push(p.id + ' 对拍被跳过'); continue; }
    if (res.problems.length) {
      fail.push(p.id + ' 未通过：' + res.problems[0].slice(0, 90));
      await logReject(Number(String(p.id).replace(/\D/g, '')), p.topic, res.problems, p.difficulty);
      continue;
    }
    if (res.tests.length < 3) { fail.push(p.id + ' 只做出 ' + res.tests.length + ' 个点，太少'); continue; }
    p.tests = res.tests.slice(0, 8);
    if (res.hidden && res.hidden.length) p.hidden = res.hidden.slice(0, 1);
    p.limitsMeta = p.limitsMeta || { timeMs: 1000, memoryMb: 256 };
    p.metaGen = Object.assign({}, p.metaGen, {
      backfill: {
        at: new Date().toISOString().slice(0, 10), model: r.model || MODEL,
        points: p.tests.length,
        how: '模型补 brute/gen，三解与暴力逐组比对一致才入库',
      },
    });
    await fs.writeFile(path.join(OUT_DIR, p.id + '.json'), JSON.stringify(p));
    done++;
    const cnt = (g) => p.tests.filter((x) => x.group === g).length;
    console.log('✅ ' + p.id + ' ' + p.title + ' → ' + p.tests.length + ' 点（基础' + cnt('基础') + '/进阶' + cnt('进阶') + '/极限' + cnt('极限') + '，' + ((Date.now() - t0) / 1000).toFixed(0) + 's）');
  }
  console.log('\n补完 ' + done + ' 道；未成功 ' + fail.length + ' 道' + (hitDeadline ? '（被截止时间截断）' : '') +
    (todo.length > done + fail.length + (hitDeadline ? 0 : 0) ? '；待补总数 ' + todo.length : ''));
  for (const x of fail) console.log(' - ' + x);
}

async function main() {
  if (args.includes('--backfill')) { await backfill(); return; }
  if (args.includes('--selftest')) {
    // 这里只报告“有没有、多长”，一个字符都不回显：仓库公开，日志谁都能看
    console.log('ADM_BASE =', BASE);
    console.log('ADM_KEY  =', KEY ? '已读到（长度 ' + KEY.length + '，内容不回显）' : '(空)');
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
      if (!r.ok) { console.error('❌ 鉴权失败：' + redact(t.slice(0, 300))); process.exit(1); }
      let names = [];
      try { const j = JSON.parse(t); names = (j.data || j.models || []).map((x) => x.id || x.name).filter(Boolean); } catch {}
      console.log('✅ Key 可用；可用模型 ' + names.length + ' 个');
      console.log(names.join(', ').slice(0, 600));

      // /models 只证明鉴权通；真正出题走的是 /chat/completions。
      // 上游出现过「/models 200，但推理请求接了不回」的情况，所以再发一次最小请求探活。
      const probe = names.includes(MODEL) ? MODEL : (names[0] || MODEL);
      const t0 = Date.now();
      try {
        const r2 = await fetch(BASE.replace(/\/+$/, '') + '/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
          body: JSON.stringify({
            model: probe,
            messages: [{ role: 'user', content: '仅回复 ok' }],
            max_tokens: 8,
            temperature: 0,
          }),
          signal: AbortSignal.timeout(45000),
        });
        const txt2 = await r2.text();
        const secs = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`POST /chat/completions（${probe}）→ ${r2.status}，耗时 ${secs}s`);
        if (!r2.ok) { console.error('❌ 推理接口报错：' + redact(txt2.slice(0, 300))); process.exit(1); }
        console.log('✅ 推理接口真的回话了：' + redact(txt2.slice(0, 200)));
      } catch (e) {
        const secs = ((Date.now() - t0) / 1000).toFixed(1);
        console.error(`❌ 推理接口 ${secs}s 内没有任何响应（模型 ${probe}）：` + redact(String(e.message || e).slice(0, 160)));
        process.exit(1);
      }
      process.exit(0);
    } catch (e) {
      console.error('❌ 连不上上游：' + redact(String(e.message || e).slice(0, 200)));
      process.exit(1);
    }
  }

  if (!KEY) { console.error('缺 ADM_KEY'); process.exit(1); }
  await fs.mkdir(OUT_DIR, { recursive: true });
  MANIFEST_STATE = await loadManifest();
  const manifest = MANIFEST_STATE;
  const stats = { cost: 0, tokens: 0, errors: [] };
  let start = START;
  if (!start || start < 1) {
    const maxId = manifest.items.reduce((m, x) => Math.max(m, Number(String(x.id).slice(3)) || 0), 0);
    start = Math.max(manifest.next || 1, maxId + 1);
  }
  console.log(`本次从 AI-${String(start).padStart(4, '0')} 开始，共 ${COUNT} 道，模型 ${MODEL}`);
  const ids = Array.from({ length: COUNT }, (_, i) => start + i);
  const rfail = await recentFailsByLevel(48);
  if (rfail[1] || rfail[2] || rfail[3]) console.log(`近 48 小时失败次数：1★${rfail[1]} / 2★${rfail[2]} / 3★${rfail[3]}`);
  const levels = pickLevels(manifest.items, COUNT, rfail);
  console.log('本批难度目标：' + levels.map((x) => x + '\u2605').join(' / '));
  const results = [];

  // 简单并发池
  let cursor = 0;
  const workers = Array.from({ length: Math.min(CONC, COUNT) }, async () => {
    while (cursor < ids.length) {
      const idx = cursor++;
      const id = ids[idx];
      const t = TOPICS[(id - 1) % TOPICS.length];
      const lvl = levels[idx] || 2;
      let q = null;
      try {
        q = await oneTask(t, id, stats, lvl);
      } catch (e) {
        stats.errors.push(`${id} 单题异常：${redact(String(e.message || e)).slice(0, 80)}`);
      }
      if (q) results.push(q);
    }
  });
  await Promise.all(workers);

  await persistChain;
  results.sort((a, b) => a.id.localeCompare(b.id));
  MANIFEST_STATE.items.sort((a, b) => a.id.localeCompare(b.id));
  MANIFEST_STATE.updatedAt = new Date().toISOString();
  MANIFEST_STATE.next = Math.max(MANIFEST_STATE.next || 1, start + COUNT);
  await fs.writeFile(MANIFEST, JSON.stringify(MANIFEST_STATE));

  console.log(`\n完成 ${results.length}/${COUNT}，累计 ${MANIFEST_STATE.items.length} 道；花费 $${stats.cost.toFixed(5)}，tokens ${stats.tokens}`);
  if (stats.errors.length) console.log('失败明细：\n' + redact(stats.errors.join('\n')));
}

main().catch((e) => { console.error(e); process.exit(1); });
