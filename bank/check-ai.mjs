#!/usr/bin/env node
/**
 * AI 原创题数据守卫。
 *
 * 为什么要它：`bank/data/ai/` 现在由 GitHub Actions 里的模型自动写入并自动提交，
 * 内容不再经过人眼。页面渲染虽然统一走 esc()，但「数据本身结构对不对」没人守：
 * 少一组样例、approaches 是对象、id 和文件名不一致、manifest 与文件对不上，
 * 页面只会静默空白或点开报错。这个脚本让这类问题在 CI 阶段就红。
 *
 * 用法：node bank/check-ai.mjs     （全部通过退出码 0）
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const DIR = join(here, 'data/ai');

const bad = [];
const warn = [];
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

let files = [];
try {
  files = (await readdir(DIR)).filter((f) => f.endsWith('.json') && f !== 'manifest.json');
} catch (e) {
  console.error(`✗ 读不到 ${DIR}：${e.message}`);
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(await readFile(join(DIR, 'manifest.json'), 'utf8'));
} catch (e) {
  console.error(`✗ manifest.json 解析失败：${e.message}`);
  process.exit(1);
}
if (!Array.isArray(manifest.items)) {
  console.error('✗ manifest.items 不是数组');
  process.exit(1);
}

const byId = new Map();
for (const f of files) {
  const id = f.replace(/\.json$/, '');
  if (!/^AI-\d{4}$/.test(id)) bad.push(`${f}: 文件名不是 AI-四位数字`);
  let q;
  try {
    q = JSON.parse(await readFile(join(DIR, f), 'utf8'));
  } catch (e) {
    bad.push(`${f}: JSON 解析失败 (${e.message})`);
    continue;
  }
  const at = (m) => bad.push(`${f}: ${m}`);
  if (q.id !== id) at(`id 字段 ${JSON.stringify(q.id)} 与文件名不一致`);
  for (const k of ['title', 'statement', 'input', 'output']) {
    if (!isStr(q[k])) at(`${k} 必须是非空字符串`);
  }
  if (typeof q.title === 'string' && q.title.length > 30) at(`title 超过 30 字`);
  if (q.statement && typeof q.statement === 'string' && q.statement.length > 20000) at('statement 超过 20000 字');
  if (!Number.isInteger(q.difficulty) || q.difficulty < 1 || q.difficulty > 7) at(`difficulty 不是 1..7 的整数`);
  if (!Array.isArray(q.tags) || !q.tags.length) at('tags 必须是非空数组');
  if (!Array.isArray(q.samples) || !q.samples.length || q.samples.length > 3) at('samples 必须是 1..3 组');
  if (Array.isArray(q.samples)) {
    q.samples.forEach((s, i) => {
      if (!s || typeof s.in !== 'string' || typeof s.out !== 'string') at(`samples[${i}] 的 in/out 必须是字符串`);
    });
  }
  if (!Array.isArray(q.approaches) || !q.approaches.length || q.approaches.length > 3) at('approaches 必须是 1..3 个');
  if (Array.isArray(q.approaches)) {
    q.approaches.forEach((a, i) => {
      if (!a || typeof a !== 'object') at(`approaches[${i}] 不是对象`);
      else if (!isStr(a.code)) at(`approaches[${i}].code 必须是非空字符串`);
      else if (a.code.length > 200000) at(`approaches[${i}].code 超过 200 KB`);
    });
  }
  // 内联进 <script> 的隐患：这些数据目前是 fetch 出来的，但只要哪天有人改成内联，
  // 一个 `</script` 就能把整页截断。提前按住。
  const raw = JSON.stringify(q);
  if (raw.includes('</script') || raw.includes('<script')) at('字段里出现 <script / </script');
  if (raw.includes('\u0000')) at('字段里出现 NUL 字节');
  // 测试点数据外置后，元信息与数据文件必须一一对得上，否则判题机会读不到点
  if (Array.isArray(q.testsMeta) && q.testsMeta.length) {
    let td = null;
    try { td = JSON.parse(await readFile(join(DIR, 'tests', id + '.tests.json'), 'utf8')); }
    catch (e) { at(`testsMeta 有 ${q.testsMeta.length} 点，但 tests/${id}.tests.json 读不到`); }
    if (Array.isArray(td)) {
      if (td.length !== q.testsMeta.length) at(`testsMeta ${q.testsMeta.length} 点 ≠ 数据文件 ${td.length} 点`);
      td.forEach((t, i) => {
        if (!t || typeof t.in !== 'string' || typeof t.out !== 'string') at(`tests[${i}] 的 in/out 必须是字符串`);
        if (typeof t.in === 'string' && (t.in.includes('</script') || t.in.includes('\u0000'))) at(`tests[${i}] 数据里有 <script / NUL`);
      });
    }
  } else if (Array.isArray(q.tests) && q.tests.length) {
    // 题族题：只存生成描述，数据现场重现，保持内联
    if (!q.tests.every((t) => t && t.gen && t.gen.family)) at('内联 tests 只允许题族生成点（gen.family）');
  }
  byId.set(id, q);
  // manifest 与文件必须一一对应：只有文件没有 manifest 条目 → 页面上看不见；
  // 只有条目没有文件 → 点开 404。
  if (!manifest.items.some((x) => x.id === id)) bad.push(`${f}: manifest 里没有这条`);
}

for (const it of manifest.items) {
  if (!it || !/^AI-\d{4}$/.test(String(it.id))) { bad.push(`manifest 条目 id 异常：${JSON.stringify(it && it.id)}`); continue; }
  if (!byId.has(it.id)) bad.push(`manifest 里的 ${it.id} 没有对应文件`);
  if (!isStr(it.title)) bad.push(`manifest ${it.id} 缺 title`);
}

// 重复 id（文件名唯一，但 manifest 里可能重复）
const seen = new Set();
for (const it of manifest.items) {
  if (seen.has(it.id)) bad.push(`manifest 里 ${it.id} 重复`);
  seen.add(it.id);
}
if (manifest.next && manifest.items.length) {
  const maxId = Math.max(...manifest.items.map((x) => Number(String(x.id).slice(3)) || 0));
  if (Number(manifest.next) <= maxId) warn.push(`manifest.next=${manifest.next} 不大于最大 id=${maxId}，下一轮会重号`);
}

for (const w of warn) console.log(`! ${w}`);
if (bad.length) {
  for (const b of bad) console.error(`✗ ${b}`);
  console.error(`\n共 ${bad.length} 处问题（${files.length} 个文件，${manifest.items.length} 条 manifest）`);
  process.exit(1);
}
const withTests = [...byId.values()].filter((q) => Array.isArray(q.testsMeta) && q.testsMeta.length).length;
console.log(`✓ AI 原创题数据正常：${files.length} 个文件、${manifest.items.length} 条 manifest，${withTests} 道外置了测试点且数据可读，字段与交叉引用一致，无 <script / NUL`);
