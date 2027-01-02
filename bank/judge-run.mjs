#!/usr/bin/env node
// 严格模式判题：在 GitHub Actions 的 runner 里真编译真运行，量出每组数据的
// 真实用时（毫秒）和峰值内存（MB），再跟题目自带的 timeMs / memoryMb 比。
// 浏览器里做不到这件事（第三方执行服务不回报耗时内存），所以这是唯一能像
// 洛谷那样判「时间超限 / 内存超限」的路子。
//
// 用法（由 .github/workflows/judge.yml 调用）：
//   node bank/judge-run.mjs --req /tmp/req.json --out /tmp/res.json
// req.json = { "id": "AI-0036", "nonce": "…", "code": "玩家的 C++ 源码" }
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { FAMILIES_A } from './gen/families-a.mjs';
import { FAMILIES_B } from './gen/families-b.mjs';
import { scaleParams, mulberry32 } from './gen/scales.mjs';

const FAMS = {};
for (const f of [...FAMILIES_A, ...FAMILIES_B]) FAMS[f.family] = f;

/**
 * 把一条评测点变成能喂给程序的 {in, out}。
 * 两种存法：数据直接内联（AI 题），或只存生成描述 {family, seed, level}（题族题）。
 * 后者在这里现场重现——同一颗种子必然得到同一份数据和同一个答案，
 * 所以 620 道题不必往仓库里塞几十 MB 数据。
 */
function materialize(t) {
  if (t && t.gen && t.gen.family) {
    const fam = FAMS[t.gen.family];
    if (!fam) throw new Error('生成描述里的题族不存在：' + t.gen.family);
    const p = scaleParams(t.gen.family, mulberry32(Number(t.gen.seed) >>> 0), String(t.gen.level || 'mid'));
    const s = fam.samples(p)[0];
    if (!s || !String(s.in).trim()) throw new Error('现场造数据失败：' + t.gen.family);
    return { in: String(s.in), out: String(s.out) };
  }
  return { in: String(t.in), out: String(t.out) };
}

const args = process.argv.slice(2);
const arg = (n, d) => { const k = String(n).indexOf('--') === 0 ? n : '--' + n; const i = args.indexOf(k); return i > -1 ? args[i + 1] : d; };
const REQ = arg('--req', '/tmp/req.json');
const OUT = arg('--out', '/tmp/res.json');
const MAX_TESTS = 10;
const START_GRACE_MS = 2500;
const START_GRACE_NOTE = 0; // 时限外再给 2.5 秒宽限：只用来判超时，进程启动与读入不冤枉玩家
const SAFE_LIM = { PATH: process.env.PATH, HOME: '/nonexistent', LANG: 'C' };

const run = (cmd, argv, opts = {}) =>
  new Promise((resolve) => {
    execFile(cmd, argv, { timeout: opts.timeout || 60000, maxBuffer: 32 << 20, ...opts }, (err, stdout, stderr) =>
      resolve({ err, stdout: stdout || '', stderr: stderr || '', code: err ? (typeof err.code === 'number' ? err.code : -1) : 0 })
    );
  });

const norm = (s) => String(s || '').replace(/\r/g, '').split('\n').map((x) => x.replace(/[ \t]+$/g, '')).join('\n').replace(/\s+$/, '');

function write(obj) {
  return fs.writeFile(OUT, JSON.stringify(obj)).catch(() => {});
}

async function main() {
  const t0 = Date.now();
  let req;
  try { req = JSON.parse(await fs.readFile(REQ, 'utf8')); } catch { return write({ ok: false, error: 'req.json 读不到或不是合法 JSON' }); }
  const id = String(req.id || '');
  if (!/^(AI|GEN)-\d{4}$/.test(id)) return write({ ok: false, error: '题号不合法' });
  const code = String(req.code || '');
  if (!code.trim() || code.length > 80000) return write({ ok: false, error: '代码为空或超过 80 KB' });

  // AI- 在 data/ai，GEN- 在 data/generated（题族原创题，量最大的一块）
  const sub = id.indexOf('GEN-') === 0 ? 'generated' : 'ai';
  const probPath = path.join(process.cwd(), 'bank/data', sub, id + '.json');
  let prob;
  try { prob = JSON.parse(await fs.readFile(probPath, 'utf8')); } catch { return write({ ok: false, error: '题库里找不到 ' + id }); }
  if (!/^[\w.-]+$/.test(String(req.nonce || ''))) return write({ ok: false, error: 'nonce 不合法' });

  // 测试点数据放在 tests/<题号>.tests.json（题文件只留元信息），这里补读进来
  if (!Array.isArray(prob.tests) || !prob.tests.length) {
    if (Array.isArray(prob.testsMeta) && prob.testsMeta.length) {
      try {
        prob.tests = JSON.parse(await fs.readFile(path.join(path.dirname(probPath), 'tests', id + '.tests.json'), 'utf8'));
      } catch (e) {
        return write({ ok: false, error: '测试点数据读不到：' + id });
      }
    }
  }

  const lim = prob.limitsMeta || {};
  const timeMs = Math.min(10000, Math.max(200, Number(lim.timeMs) || 1000));
  const memMb = Math.min(1024, Math.max(16, Number(lim.memoryMb) || 256));
  const memoryMb = memMb; // 结果 JSON 里用全名，页面上好读

  const raw = Array.isArray(prob.tests) && prob.tests.length
    ? prob.tests
    : (prob.samples || []).map((t, i) => ({ group: '样例', label: '样例 ' + (i + 1), in: String(t.in), out: String(t.out) }))
        .concat((prob.hidden || []).map((t, i) => ({ group: '隐藏', label: '隐藏 ' + (i + 1), in: String(t.in), out: String(t.out) })));
  let points = [];
  const genErr = [];
  for (const t of raw.slice(0, MAX_TESTS)) {
    try {
      const m = materialize(t);
      points.push({
        group: t.group || '评测点', label: t.label || '点',
        in: m.in, out: m.out,
        refMs: Number(t.refMs) || null, kb: t.kb != null ? Number(t.kb) : Math.round(m.in.length / 1024),
        byGen: !!(t.gen && t.gen.family),
      });
    } catch (e) {
      // 描述坏掉（族名不存在、samples 抛异常）以前是「悄悄少一个点」，那会让分母自己变小——
      // 现在明确挂一个 IE 点：照常出现在结果里，但不计入得分分母，同时把原因回传，方便修数据。
      const msg = String((e && e.message) || e).slice(0, 120);
      genErr.push(msg);
      points.push({
        group: t.group || '评测点', label: t.label || '点', in: null, out: null, broken: msg,
        refMs: null, kb: 0, byGen: !!(t.gen && t.gen.family),
      });
    }
  }
  if (!points.length) return write({ ok: false, error: '这道题没有可用的评测点' + (genErr.length ? '（重现数据失败：' + genErr[0] + '）' : '') });

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'judge-'));
  const src = path.join(dir, 'sub.cpp');
  const bin = path.join(dir, 'sub');
  await fs.writeFile(src, code);
  // 编译同样只给最小环境：别把 job 里的 GITHUB_TOKEN / 上游 API Key 递给编译器
  const cc = await run('g++', ['-O2', '-std=c++17', '-o', bin, src], { timeout: 60000, env: SAFE_LIM });
  if (cc.err) {
    await fs.rm(dir, { recursive: true, force: true });
    return write({
      ok: true, id, nonce: req.nonce, verdict: 'CE', score: 0, passed: 0, total: points.length,
      timeMs, memoryMb, compileError: String(cc.stderr).slice(0, 4000), results: [], at: new Date().toISOString(),
    });
  }

  const HAS_GNU_TIME = await fs.stat('/usr/bin/time').then(() => true, () => false);
  const results = [];
  let passed = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.broken) {
      results.push({
        group: p.group, label: p.label, verdict: 'IE', ms: null, memMb: null, inputKb: 0,
        limitMs: null, refMs: null, byGen: !!p.byGen, want: '', got: '', error: p.broken,
      });
      continue;
    }
    const inFile = path.join(dir, 'in' + i + '.txt');
    const outFile = path.join(dir, 'out' + i + '.txt');
    await fs.writeFile(inFile, p.in);
    // 每点自己的时限：正解在这点用了多少毫秒，就给它 8 倍余量（下限 300ms，上限取题面全局值）。
    // 全局一刀切 1 秒太松——实测 O(n·q) 暴力在 1MB 数据上只要 460ms，照样判满分。
    const ptMs = p.refMs ? Math.min(timeMs, Math.max(300, p.refMs * 8)) : timeMs;
    const limitSec = Math.ceil((ptMs + START_GRACE_MS) / 1000);
    let ms = null, rssKb = null, exitCode = 0, timedOut = false, stderrTxt = '', oom = false;

    if (HAS_GNU_TIME) {
      // 有 GNU time：一次拿到耗时和峰值内存
      const sq = (x) => "'" + String(x).replace(/'/g, "'\\''") + "'";
      const shell = ['cd ' + sq(dir), 'ulimit -v ' + ((memMb + 512) * 1024),
        '/usr/bin/time -f "%e|%M" timeout ' + limitSec + ' ' + sq(bin) + ' < ' + sq(inFile) + ' > ' + sq(outFile) + ' 2> ' + sq(outFile + '.tm')].join(' && ');
      // 这里必须和下面的 fallback 分支用同一套最小环境：Actions 里这条分支才是常态，
      // 漏传 env 就等于把 GITHUB_TOKEN（contents: write）直接交给玩家代码。
      const r = await run('bash', ['-c', shell], { timeout: (limitSec + 15) * 1000, env: SAFE_LIM });
      try {
        const tail = (await fs.readFile(outFile + '.tm', 'utf8')).trim().split('\n').filter(Boolean).pop() || '';
        const m = tail.match(/([\d.]+)\|(\d+)/);
        if (m) { ms = Math.round(Number(m[1]) * 1000); rssKb = Number(m[2]); }
      } catch {}
      timedOut = !!(r.err && (r.err.code === 'ETIMEDOUT' || r.err.killed || r.err.signal === 'SIGTERM')) || r.code === 124;
      exitCode = r.code;
      try { stderrTxt = (await fs.readFile(outFile + '.tm', 'utf8')).slice(-4000); } catch {}
    } else {
      // 没有 GNU time（我这台云主机就是这样）：自己掐表 + 轮询 /proc 的 VmHWM，
      // 拿到的是同一件事——峰值驻留内存
      const fsx = await import('node:fs');
      const out = fsx.openSync(outFile, 'w');
      const errFd = fsx.openSync(outFile + '.tm', 'w');
      // 用 bash exec 套一层，这样 ulimit 能生效，同时 exec 不改变 pid，
      // /proc/<pid>/status 读到的还是玩家程序自己的峰值内存
      const stdinFd = fsx.openSync(inFile, 'r');
      const child = spawn('bash', ['-c', 'ulimit -v ' + ((memMb + 512) * 1024) + '; exec "$0"', bin], { cwd: dir, stdio: [stdinFd, out, errFd], env: SAFE_LIM });
      const pid = child.pid;
      const t = process.hrtime.bigint();
      const killer = setTimeout(() => { timedOut = true; try { child.kill('SIGKILL'); } catch {} }, limitSec * 1000);
      let peak = 0;
      const poll = setInterval(() => {
        try {
          const st = fsx.readFileSync('/proc/' + pid + '/status', 'utf8');
          const m = st.match(/VmHWM:\s+(\d+) kB/);
          if (m) {
            peak = Math.max(peak, Number(m[1]));
            // 峰值驻留一越过题目上限就立刻掐掉：这跟洛谷按 MB 判 MLE 是同一件事
            if (peak / 1024 > memMb) { oom = true; try { child.kill('SIGKILL'); } catch {} }
          }
        } catch {}
      }, 4);
      const code = await new Promise((res) => child.on('close', (c, sig) => res(c == null ? (sig ? -1 : 0) : c)));
      clearInterval(poll); clearTimeout(killer);
      // 短程序（10ms 就跑完）轮询根本来不及采样，这里再取一次 getrusage 的峰值，最准
      let ruKb = null;
      try { const ru = child.resourceUsage(); if (ru && ru.maxRss) ruKb = ru.maxRss; } catch {}
      fsx.closeSync(out); fsx.closeSync(errFd); fsx.closeSync(stdinFd);
      ms = Number((Number(process.hrtime.bigint() - t) / 1e6).toFixed(0));
      rssKb = Math.max(peak, ruKb || 0) || null;
      exitCode = code;
    }

    let actual = '';
    try { actual = await fs.readFile(outFile, 'utf8'); } catch {}
    const got = norm(actual);
    const want = norm(p.out);
    const looksOom = /bad_alloc|Cannot allocate memory|out of memory/i.test(stderrTxt);
    let verdict = 'AC';
    if (timedOut || (ms != null && ms > ptMs)) verdict = 'TLE';
    else if (oom || looksOom || (rssKb != null && rssKb / 1024 > memMb)) verdict = 'MLE';
    else if (exitCode !== 0) verdict = 'RE';
    else if (got !== want) verdict = 'WA';
    if (verdict === 'AC') passed++;
    results.push({
      group: p.group, label: p.label, verdict,
      ms, memMb: rssKb == null ? null : Math.round(rssKb / 1024 * 10) / 10,
      inputKb: Math.round(p.in.length / 1024),
      limitMs: ptMs, refMs: p.refMs, byGen: !!p.byGen,
      want: verdict === 'AC' ? '' : want.slice(0, 200),
      got: verdict === 'AC' ? '' : got.slice(0, 200),
    });
  }
  await fs.rm(dir, { recursive: true, force: true });
  // IE（判题点自身有问题）不参与计分：既不少给分母里的机会，也不冤枉玩家
  const judged = results.filter((x) => x.verdict !== 'IE');
  const anyTle = judged.some((x) => x.verdict === 'TLE');
  const anyMle = judged.some((x) => x.verdict === 'MLE');
  const verdict = !judged.length ? 'IE' : (passed === judged.length ? 'AC'
    : (anyMle ? 'MLE' : (anyTle ? 'TLE' : (judged.some((x) => x.verdict === 'RE') ? 'RE' : 'WA'))));
  await write({
    ok: true, id, nonce: req.nonce, verdict,
    score: judged.length ? Math.round((passed / judged.length) * 100) : 0,
    passed, total: judged.length,
    brokenPoints: genErr.length, genErr: genErr.slice(0, 4),
    timeMs, memoryMb, results, elapsedMs: Date.now() - t0, at: new Date().toISOString(),
  });
}

main().catch(async (e) => { await write({ ok: false, error: String((e && e.message) || e).slice(0, 300) }); process.exit(0); });
