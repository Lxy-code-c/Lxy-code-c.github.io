/**
 * 生成独立的 CSP-J 题库站（静态单页 + data/ac.json）。
 *
 * 用法：
 *   node scripts/build-bank.mjs --out ../bank
 *   node scripts/build-bank.mjs --out /tmp/pages/bank
 *
 * 题库 = 学习路线里的 90 道洛谷题 + 原创题（bank/original-a.mjs、original-b.mjs）。
 * 洛谷只同步题号/标题/难度与 AC 状态，不同步题面，避免搬运他人内容。
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROBLEMS, STAGES } from '../src/content/curriculum.js';
import { ORIGINAL_A } from '../bank/original-a.mjs';
import { ORIGINAL_B } from '../bank/original-b.mjs';
import { ORIGINAL_C } from '../bank/original-c.mjs';
import { EDITORIALS } from '../bank/editorials.mjs';
import { EDITORIALS2 } from '../bank/editorials2.mjs';
import { EDITORIALS3 } from '../bank/editorials3.mjs';
import { EDITORIALS4 } from '../bank/editorials4.mjs';
import { EDITORIALS5 } from '../bank/editorials5.mjs';
import { EDITORIALS6 } from '../bank/editorials6.mjs';

const ALL_EDITORIALS = { ...EDITORIALS, ...EDITORIALS2, ...EDITORIALS3, ...EDITORIALS4, ...EDITORIALS5, ...EDITORIALS6 };

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index > -1 ? process.argv[index + 1] : fallback;
}

const outDir = arg('--out', join(root, 'dist-bank'));
const originals = [...ORIGINAL_A, ...ORIGINAL_B, ...ORIGINAL_C];

const stageTitle = new Map(STAGES.map((s) => [s.code, s.title]));

const luogu = PROBLEMS.map((p) => ({
  id: p.code,
  source: 'luogu',
  title: p.title,
  stage: p.stage,
  difficulty: Number(p.level) || 1,
  goal: p.goal || '',
  url: p.url,
  tags: ['洛谷', stageTitle.get(p.stage) || p.stage],
}));

const problems = [...luogu, ...originals.map((p) => ({ ...p, source: 'original', tags: p.tags || [] }))];

// 基本校验：不许重复题号，原创题字段必须齐全
const seen = new Set();
for (const p of problems) {
  if (seen.has(p.id)) throw new Error(`题号重复：${p.id}`);
  seen.add(p.id);
}
for (const p of originals) {
  for (const key of ['title', 'stage', 'statement', 'input', 'output', 'solution', 'code']) {
    if (!p[key]) throw new Error(`原创题 ${p.id} 缺少字段 ${key}`);
  }
  if (!Array.isArray(p.samples) || p.samples.length === 0) throw new Error(`原创题 ${p.id} 缺少样例`);
}

const payload = {
  generatedAt: new Date().toISOString(),
  stages: STAGES.map((s) => ({ code: s.code, title: s.title })),
  problems,
  editorials: ALL_EDITORIALS,
};

const template = await readFile(join(root, 'bank/template.html'), 'utf8');
const json = JSON.stringify(payload).replace(/</g, '\\u003c');
// 用函数做替换：第二个参数是字符串时 $&、$'、$`、$$ 会被当特殊模式展开。
// 题面里有 $...$ 公式（甚至可能真出现 $& 这种写法），直接传字符串会把数据里的
// 片段替换成模板内容，产物里的 JSON 就被改坏了，整页白屏。
const html = template.replace('__BANK_DATA__', () => json);

await mkdir(join(outDir, 'data'), { recursive: true });
await writeFile(join(outDir, 'index.html'), html, 'utf8');

// 目录数据由 sync-catalog.mjs 维护，构建时原样带到产物里，避免用旧副本覆盖进度
try {
  const catalogRaw = await readFile(join(root, 'bank/data/catalog.json'), 'utf8');
  await writeFile(join(outDir, 'data/catalog.json'), catalogRaw, 'utf8');
} catch {
  // 还没有目录数据就跳过
}

// 已预抓取的用户 AC 快照（data/users/{uid}.json），原样复制
try {
  const usersDir = join(root, 'bank/data/users');
  const files = await readdir(usersDir);
  await mkdir(join(outDir, 'data/users'), { recursive: true });
  for (const f of files) {
    if (!f.endsWith('.json')) continue;
    await writeFile(join(outDir, 'data/users', f), await readFile(join(usersDir, f), 'utf8'), 'utf8');
  }
} catch {
  // 没有快照就跳过
}

// 没有 ac.json 时放一个空骨架，避免首次部署 404
try {
  await readFile(join(outDir, 'data/ac.json'));
} catch {
  await writeFile(
    join(outDir, 'data/ac.json'),
    `${JSON.stringify({ uid: null, name: '', syncedAt: null, total: 0, problems: [], items: [] }, null, 2)}\n`,
    'utf8'
  );
}

const kb = (html.length / 1024).toFixed(0);
console.log(`题库已生成：${outDir}/index.html（${kb} KB）`);
console.log(`洛谷 ${luogu.length} 题 + 原创 ${originals.length} 题 = ${problems.length} 题，题解 ${Object.keys(ALL_EDITORIALS).length} 篇`);