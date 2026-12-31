/**
 * 自动原创题生成器（每小时一批，每批 10 道）
 *
 * 用法：
 *   node bank/gen-batch.mjs                 # 生成 1 批（10 题），写入 bank/data/generated/
 *   node bank/gen-batch.mjs --count 10 --seed 20261217
 *   node bank/gen-batch.mjs --dry-run       # 只打印，不落盘（用于校验）
 *
 * 设计：
 *   - 10 个题族轮转，每批每族 1 题，参数随机 → 题目与样例都不重复；
 *   - 每题 3 种解法（含正解 / 可用替代 / 常见错误写法），题解为手写模板 + 本题参数注入；
 *   - 样例输出由题族内的 JS 参考实现现算，保证与 C++ 标程一致；
 *   - 详情单独落盘，manifest 只存元数据，题库首屏不会被撑大。
 */
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { makeCompiler, attachTests, limitsFor } from './gen/attach-tests.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FAMILIES_A } from './gen/families-a.mjs';
import { FAMILIES_B } from './gen/families-b.mjs';
import { enrichApproaches } from './gen/authors.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const genDir = join(root, 'bank/data/generated');
const manifestPath = join(genDir, 'manifest.json');

const FAMILIES = [...FAMILIES_A, ...FAMILIES_B];
// 所有落到文件名的 id 都必须长这样：manifest.json 是被提交进仓库的文件，
// 万一被塞进 "../x" 这种 id，下面 rm/writeFile 就会写到目录外面去
const SAFE_ID = /^GEN-\d{4,9}$/;
const MAX_TOTAL = 3000;           // 滚动窗口：最多留 3000 道（约 12 天份），超出后淘汰最老的批次

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
}
const has = (name) => process.argv.includes(name);

/** 确定性随机（同一 seed 生成同一批，便于复现与回归） */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function loadManifest() {
  if (!existsSync(manifestPath)) return { batches: [], items: [], next: 1 };
  try { return JSON.parse(await readFile(manifestPath, 'utf8')); }
  catch { return { batches: [], items: [], next: 1 }; }
}

// count 夹在 1..500：manifest/目录是仓库里的文件，命令行或工作流传进来的值不能直接当循环次数，
// 否则一个手滑的 --count 1000000 就能把 runner 磁盘写满（workflow 那边也有 1..200 的校验，这里是兜底）
const rawCount = Number(arg('--count', '10'));
const count = Number.isFinite(rawCount) ? Math.max(1, Math.min(500, Math.trunc(rawCount))) : 10;
const seed = Number(arg('--seed', String(Date.now() % 2147483647)));
const dryRun = has('--dry-run');
const manifest = await loadManifest();
const total = manifest.items.length;

const rand = mulberry32(seed);
// 每批把 10 个题族打乱顺序，避免每天同一时刻都是同一个族开头
const order = FAMILIES.slice();
for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }

const batchAt = new Date().toISOString();
const made = [];
const tmpBin = mkdtempSync(join(tmpdir(), 'genbin-'));
const need = makeCompiler(tmpBin);
const noTests = [];
let seq = manifest.next;

for (let k = 0; k < count; k++) {
  const fam = order[k % order.length];
  const p = fam.params(rand);
  const id = 'GEN-' + String(seq++).padStart(4, '0');
  const approaches = enrichApproaches(id, fam.family, fam.approaches(p));
  const samples = fam.samples(p);
  const item = {
    id,
    source: 'gen',
    family: fam.family,
    batchAt,
    stage: fam.stage,
    difficulty: fam.difficulty,
    tags: fam.tags,
    title: fam.title(p),
    summary: typeof fam.summary === 'function' ? fam.summary(p) : fam.summary,
    statement: fam.statement(p),
    input: fam.input(p),
    output: fam.output(p),
    limits: fam.limits(p),
    hint: fam.hint(p),
    samples,
    intro: fam.intro,
    approaches,
    pitfalls: fam.pitfalls,
    variants: fam.variants,
    // 兼容原创题字段（考场/旧组件可能读取）
    solution: fam.intro,
    code: approaches[0].code,
  };
  // 天生带评测点：新题一落地就是 4 个点（1~2 个内联样例 + 2 进阶 + 1 极限），
  // 否则每天新增 40 道会把已补好的 660 道稀释回去。挂点前先做 JS/C++ 交叉验证。
  if (fam && fam.samples) {
    const res = attachTests(item, fam, need, { runTimeout: 8000 });
    if (res.ok) {
      item.tests = res.tests;
      item.limitsMeta = limitsFor(res.maxRefMs);
      item.metaTests = { at: batchAt.slice(0, 10), how: '题族 samples() 现算 + 本族 C++ 标程交叉验证', points: res.tests.length };
    } else {
      noTests.push(item.id + ' ' + res.reason);
      // 挂不上就退回只有样例，判题仍可用，只是没有极限点
      item.metaTests = { at: batchAt.slice(0, 10), failed: res.reason };
    }
  }
  made.push(item);
}

if (dryRun) {
  for (const it of made) {
    console.log(`\n=== ${it.id} ${it.title} (${it.family}) ===`);
    console.log(it.samples[0].in.slice(0, 120).replace(/\n/g, ' / '));
    console.log('→', it.samples[0].out.slice(0, 60).replace(/\n/g, ' '));
  }
  console.log(`\n（dry-run）共生成 ${made.length} 题，seed=${seed}`);
  process.exit(0);
}

await mkdir(genDir, { recursive: true });
for (const it of made) {
  if (!SAFE_ID.test(it.id)) throw new Error(`题号不合规，拒绝写入：${it.id}`);
  // 紧凑格式：详情文件是机器读的，省下约 25% 体积（3000 题时是几 MB）
  await writeFile(join(genDir, `${it.id}.json`), JSON.stringify(it) + '\n', 'utf8');
}

manifest.batches.push({ at: batchAt, seed, ids: made.map((x) => x.id) });
// manifest 只留列表页要用的最小字段：去掉 source/batchAt/detail 这些可推导的冗余，
// 让 6000 道题的 manifest 仍能压在小几百 KB，首屏不被拖慢。
manifest.items.push(...made.map((x) => ({
  id: x.id, family: x.family, stage: x.stage,
  difficulty: x.difficulty, tags: x.tags, title: x.title, summary: x.summary,
})));
// 滚动淘汰：超过上限就把最老的批次删掉（数据文件 + manifest 记录），仓库体积不会无限长
let dropped = 0;
while (manifest.items.length > MAX_TOTAL && manifest.batches.length > 1) {
  const old = manifest.batches.shift();
  const ids = new Set(old.ids);
  manifest.items = manifest.items.filter((x) => !ids.has(x.id));
  for (const id of ids) {
    if (!SAFE_ID.test(String(id))) {
      console.warn(`manifest 里有不合规题号，跳过删除：${id}`);
      continue;
    }
    const f = join(genDir, `${id}.json`);
    if (existsSync(f)) await rm(f, { force: true });
  }
  dropped += ids.size;
}
if (dropped) manifest.archived = (manifest.archived || 0) + dropped;

manifest.next = seq;
manifest.updatedAt = batchAt;
await writeFile(manifestPath, JSON.stringify(manifest, null, 1) + '\n', 'utf8');

rmSync(tmpBin, { recursive: true, force: true });
if (noTests.length) console.log('⚠ 本批有 ' + noTests.length + ' 题没挂上极限点：\n  ' + noTests.slice(0, 6).join('\n  '));
console.log(`本批 ${made.length} 题已生成（seed=${seed}），累计 ${manifest.items.length} 题${dropped ? `（淘汰最老 ${dropped} 题）` : ''}`);
for (const it of made) console.log(`  ${it.id}  ${it.title}  [${it.family}]`);
