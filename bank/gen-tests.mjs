/**
 * 给 620 道题族原创题（GEN-xxxx）补洛谷式评测点。
 *
 * 关键设计：**不在仓库里存大数据**。
 *   每题只存一个「生成描述」{family, seed, level}，判题机（bank/judge-run.mjs）
 *   凭同一颗种子把同一份数据现场重现出来。
 *   否则 620 题 × 每题几十 KB 满规模数据，题库要涨到 30MB 以上，手机端首屏全废。
 *
 * 本脚本干三件事：
 *   1. 用题族自己的 JS 标尺（samples(p) 现算答案）造进阶/极限数据；
 *   2. 把该族自带的 C++ 参考解编译一次，跑这些大数据，**与 JS 答案逐字比对**；
 *      不一致就不挂这个点，并写进 _gen-tests-bad.txt 当作真 bug 清单；
 *   3. 记下参考解在每档上的真实毫秒，据此反推合理时限，写 tests[] 与 limitsMeta。
 *
 * 用法：
 *   node bank/gen-tests.mjs --check          # 只跑校验，不落盘
 *   node bank/gen-tests.mjs --limit=50       # 只处理前 50 题
 *   node bank/gen-tests.mjs                  # 全量写盘
 */
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { FAMILIES_A } from './gen/families-a.mjs';
import { FAMILIES_B } from './gen/families-b.mjs';
import { scaleParams, seedFor, mulberry32, PLAN } from './gen/scales.mjs';

const DIR = join(import.meta.dirname, 'data/generated');
const BAD = join(DIR, '_gen-tests-bad.txt');
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const force = args.includes('--force');
const limit = Number((args.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || 0);
const fams = {};
for (const f of [...FAMILIES_A, ...FAMILIES_B]) fams[f.family] = f;

const norm = (s) => String(s).replace(/\r/g, '').split('\n').map((x) => x.replace(/[ \t]+$/, '')).join('\n').replace(/\s+$/, '');
const tmp = mkdtempSync(join(tmpdir(), 'gentest-'));

/** 每族编译一次参考解（同一族的 62 道题共用一份标程） */
const bins = {};
function needBin(family, code) {
  if (bins[family]) return bins[family].ok ? bins[family] : null;
  const base = join(tmp, family);
  writeFileSync(base + '.cpp', code);
  try {
    execFileSync('g++', ['-O2', '-std=c++17', '-o', base, base + '.cpp'], { stdio: 'pipe' });
    bins[family] = { ok: true, bin: base, maxMs: 0 };
  } catch (e) {
    console.log('✗ 参考解编译失败 ' + family + ': ' + String(e.stderr || e.message).split('\n')[0].slice(0, 120));
    bins[family] = { ok: false };
  }
  return bins[family].ok ? bins[family] : null;
}

function timedRun(bin, input) {
  const t0 = process.hrtime.bigint();
  const out = execFileSync(bin, [], { input, encoding: 'utf8', maxBuffer: 1 << 29, timeout: 8000 });
  return { out: norm(out), ms: Number((process.hrtime.bigint() - t0) / 1000000n) };
}

const files = readdirSync(DIR).filter((f) => /^GEN-\d+\.json$/.test(f)).sort();
let done = 0, skipped = 0; const bad = [];
const perFamily = {};

for (const f of files) {
  if (limit && done >= limit) break;
  const path = join(DIR, f);
  const it = JSON.parse(readFileSync(path, 'utf8'));
  if (!force && (it.tests || []).length >= 4) { skipped++; continue; }
  const fam = fams[it.family];
  if (!fam) { bad.push(it.id + ' 找不到题族 ' + it.family); continue; }
  const bin = needBin(it.family, it.code || (it.approaches && it.approaches[0] && it.approaches[0].code) || '');
  if (!bin) { bad.push(it.id + ' 该族参考解不可用，整族跳过'); continue; }

  const points = [];
  for (const s of (it.samples || []).slice(0, 2)) {
    points.push({ group: '基础', label: '样例 ' + ((it.samples || []).indexOf(s) + 1), in: String(s.in), out: String(s.out) });
  }
  let broke = false;
  for (const plan of PLAN) {
    const seed = seedFor(it.id, plan.level, plan.idx);
    let gen, want;
    try {
      gen = fam.samples(scaleParams(it.family, mulberry32(seed), plan.level))[0];
      want = norm(gen.out);
    } catch (e) { bad.push(it.id + ' ' + plan.level + ' 造数据失败：' + String(e.message).slice(0, 70)); broke = true; break; }
    if (!gen || !String(gen.in).trim() || !want) { bad.push(it.id + ' ' + plan.level + ' 造出空数据'); broke = true; break; }
    let r;
    try { r = timedRun(bin.bin, gen.in); }
    catch (e) { bad.push(it.id + ' ' + plan.level + ' 参考解跑挂（' + String(e.message).slice(0, 60) + '）'); broke = true; break; }
    if (r.out !== want) {
      bad.push(it.id + ' ' + plan.level + ' JS 标尺与 C++ 参考解不一致：JS=' + want.slice(0, 24) + ' C++=' + r.out.slice(0, 24));
      broke = true; break;
    }
    bin.maxMs = Math.max(bin.maxMs, r.ms);
    (perFamily[it.family] = perFamily[it.family] || []).push(r.ms);
    points.push({
      group: plan.group, label: plan.label,
      gen: { family: it.family, seed, level: plan.level },
      kb: Math.round(gen.in.length / 1024), refMs: r.ms,
    });
  }
  if (broke) { skipped++; continue; }

  it.tests = points;
  it.limitsMeta = { timeMs: 1000, memoryMb: 256 };
  it.metaTests = { at: new Date().toISOString().slice(0, 10), how: '题族 samples() 现算 + 本族 C++ 标程交叉验证', points: points.length };
  done++;
  if (!checkOnly) writeFileSync(path, JSON.stringify(it) + '\n');
  if (done % 50 === 0) console.log('已处理 ' + done + ' 题');
}

// 参考解实测最慢值 × 6 倍作为时限，既卡住错误复杂度又不误杀正解
for (const f of files) {
  if (checkOnly) break;
  const it = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  if (!it.metaTests) continue;
  const arr = perFamily[it.family];
  if (!arr || !arr.length) continue;
  const mx = Math.max(...arr);
  it.limitsMeta = { timeMs: Math.min(4000, Math.max(1000, Math.ceil((mx * 6) / 100) * 100)), memoryMb: 256 };
  writeFileSync(join(DIR, f), JSON.stringify(it) + '\n');
}

rmSync(tmp, { recursive: true, force: true });
if (bad.length) writeFileSync(BAD, bad.join('\n') + '\n');
else rmSync(BAD, { force: true });
console.log('\n' + (checkOnly ? '校验' : '写入') + '完成：补上评测点 ' + done + ' 题，跳过 ' + skipped + ' 题，总 ' + files.length + ' 题');
console.log('不一致/失败 ' + bad.length + ' 条' + (bad.length ? '（详见 bank/data/generated/_gen-tests-bad.txt）' : ''));
for (const b of bad.slice(0, 12)) console.log('  - ' + b);
for (const k of Object.keys(perFamily)) {
  const a = perFamily[k];
  console.log('  标程 ' + k.padEnd(12) + ' 中位 ' + a.sort((x, y) => x - y)[a.length >> 1] + 'ms，最慢 ' + Math.max(...a) + 'ms，样本 ' + a.length);
}
