/**
 * 评测点装配器（gen-batch 与 gen-tests 共用，避免两套逻辑走偏）。
 *
 * 一条题的 tests[] 由两部分组成：
 *   基础点：题目自带样例，数据内联（很小，浏览器里的快速模式也能判）；
 *   进阶/极限点：只存 {family, seed, level}，数据由判题机现场重现，仓库不涨体积。
 * 挂之前必须过一道交叉验证：**题族 JS 标尺算出的答案**要和**该族 C++ 标程跑出的输出**逐字一致，
 * 并且记下标程在该档上的真实毫秒 refMs——判题机据此按「正解 ×8（下限 300ms）」定该点时限。
 */
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { scaleParams, seedFor, mulberry32, PLAN } from './scales.mjs';

const norm = (s) => String(s == null ? '' : s).replace(/\r/g, '').split('\n')
  .map((x) => x.replace(/[ \t]+$/, '')).join('\n').replace(/\s+$/, '');

/** 每个题族只编译一次标程（同族 60 多道题共用一份代码） */
export function makeCompiler(tmpDir) {
  const cache = {};
  return function need(family, code) {
    if (family in cache) return cache[family];
    if (!code || !String(code).trim()) { cache[family] = null; return null; }
    const base = tmpDir + '/' + family;
    try {
      writeFileSync(base + '.cpp', String(code));
      execFileSync('g++', ['-O2', '-std=c++17', '-o', base, base + '.cpp'], { stdio: 'pipe' });
      cache[family] = base;
    } catch (e) {
      cache[family] = null;
      cache[family + '_err'] = String(e.stderr || e.message).split('\n')[0].slice(0, 140);
    }
    return cache[family];
  };
}


/**
 * 给一题挂评测点。返回 { ok, tests, reason, maxRefMs }
 * 任何一档造不出数据、或 JS 与 C++ 不一致，就整题不挂（宁可少点，不要错点）。
 */
export function attachTests(item, fam, need, opts = {}) {
  const bin = need(item.family, item.code || (item.approaches && item.approaches[0] && item.approaches[0].code) || '');
  if (!bin) return { ok: false, reason: '标程不可用', maxRefMs: 0 };
  const points = [];
  const samples = item.samples || [];
  samples.slice(0, 2).forEach((s, i) => {
    points.push({ group: '基础', label: '样例 ' + (i + 1), in: String(s.in), out: String(s.out) });
  });
  let maxRef = 0;
  for (const plan of PLAN) {
    const seed = seedFor(item.id, plan.level, plan.idx);
    let gen;
    try {
      gen = fam.samples(scaleParams(item.family, mulberry32(seed), plan.level))[0];
    } catch (e) { return { ok: false, reason: plan.level + ' 造数据失败：' + String(e.message).slice(0, 60), maxRefMs: maxRef }; }
    if (!gen || !String(gen.in).trim() || !String(gen.out).trim()) {
      return { ok: false, reason: plan.level + ' 造出空数据', maxRefMs: maxRef };
    }
    const want = norm(gen.out);
    let r;
    try {
      const t0 = process.hrtime.bigint();
      const out = execFileSync(bin, [], {
        input: String(gen.in), encoding: 'utf8', maxBuffer: 1 << 29, timeout: opts.runTimeout || 8000,
      });
      r = { out: norm(out), ms: Number((process.hrtime.bigint() - t0) / 1000000n) };
    } catch (e) {
      return { ok: false, reason: plan.level + ' 标程跑挂（' + String(e.message).slice(0, 50) + '）', maxRefMs: maxRef };
    }
    if (r.out !== want) {
      return {
        ok: false, maxRefMs: maxRef,
        reason: plan.level + ' JS 标尺与 C++ 标程不一致：JS=' + want.slice(0, 20) + ' C++=' + r.out.slice(0, 20),
      };
    }
    maxRef = Math.max(maxRef, r.ms);
    points.push({
      group: plan.group, label: plan.label,
      gen: { family: item.family, seed, level: plan.level },
      kb: Math.round(String(gen.in).length / 1024), refMs: r.ms,
    });
  }
  return { ok: true, tests: points, maxRefMs: maxRef };
}

/** 全局时限：按标程最慢值放大，但地板 1 秒，跟 CSP-J 的常见时限一致 */
export function limitsFor(maxRefMs) {
  return { timeMs: Math.min(4000, Math.max(1000, Math.ceil((maxRefMs * 6) / 100) * 100)), memoryMb: 256 };
}
