#!/usr/bin/env node
/**
 * 按磁盘上的 AI-*.json 重建 bank/data/ai/manifest.json。
 * 用途：本地与 Actions 并行出题、或分多批出题后合并时，以目录为准重建索引，
 *      避免「谁最后写 manifest 谁赢」把别人刚入库的题挤掉。
 * 用法：node bank/rebuild-manifest.mjs [--dry]
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const DIR = path.join(import.meta.dirname, 'data/ai');
const MANIFEST = path.join(DIR, 'manifest.json');
const dry = process.argv.includes('--dry');

const items = [];
for (const f of await fs.readdir(DIR)) {
  if (!/^AI-\d+\.json$/.test(f)) continue;
  try {
    const q = JSON.parse(await fs.readFile(path.join(DIR, f), 'utf8'));
    items.push({
      id: q.id,
      title: q.title,
      stage: q.stage,
      difficulty: Number(q.difficulty) || 2,
      tags: q.tags || [],
      topic: (q.tags && q.tags[0]) || 'AI 原创',
    });
  } catch (e) {
    console.error('跳过损坏文件', f, String(e.message).slice(0, 60));
  }
}
items.sort((a, b) => a.id.localeCompare(b.id));

let old = { next: 1 };
try { old = JSON.parse(await fs.readFile(MANIFEST, 'utf8')); } catch {}
const lastNum = items.reduce((m, x) => Math.max(m, Number(String(x.id).slice(3)) || 0), 0);
const next = Math.max(old.next || 1, lastNum + 1);

const out = { updatedAt: new Date().toISOString(), next, items };
if (dry) {
  console.log(`[dry] 会写入 ${items.length} 道，next=${next}（原 ${old.next}）`);
} else {
  await fs.writeFile(MANIFEST, JSON.stringify(out));
  console.log(`manifest 重建：${items.length} 道，next=${next}`);
}
