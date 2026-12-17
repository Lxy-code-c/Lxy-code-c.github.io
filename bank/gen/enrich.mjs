/**
 * 回填：给已生成的 GEN-*.json 补上作者/点赞/第一人称补充（老数据没有这些字段）。
 * 用法：node bank/gen/enrich.mjs [目录，默认 bank/data/generated]
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enrichApproaches } from './authors.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2] || join(here, '../data/generated');

let n = 0;
for (const f of readdirSync(dir).filter((x) => /^GEN-\d+\.json$/.test(x))) {
  const p = join(dir, f);
  const it = JSON.parse(readFileSync(p, 'utf8'));
  if (!Array.isArray(it.approaches)) continue;
  it.approaches = enrichApproaches(it.id, it.family, it.approaches);
  writeFileSync(p, JSON.stringify(it, null, 1) + '\n', 'utf8');
  n++;
}
console.log(`已回填 ${n} 题`);
