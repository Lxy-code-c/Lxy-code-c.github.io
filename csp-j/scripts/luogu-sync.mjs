/**
 * 把洛谷公开的 AC 记录写进 data/luogu.json。
 * 用法：LUOGU_UID=123456 node scripts/luogu-sync.mjs
 * 不传 LUOGU_UID 时读取 data/luogu.json 里的 uid。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchLuoguPractice } from '../src/luogu.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const target = process.env.LUOGU_OUT || join(root, 'public/data/luogu.json');

let current = { uid: null, problems: [] };
if (existsSync(target)) {
  try {
    current = JSON.parse(readFileSync(target, 'utf8'));
  } catch {
    // 文件损坏时按空配置处理
  }
}

const uid = String(process.env.LUOGU_UID || current.uid || '').trim();
if (!/^\d{1,10}$/.test(uid)) {
  console.log('未配置洛谷 UID，跳过同步。设置仓库变量 LUOGU_UID 或在 data/luogu.json 里填写 uid。');
  process.exit(0);
}

const result = await fetchLuoguPractice(uid);
const payload = {
  uid: result.uid,
  name: result.name,
  syncedAt: result.syncedAt,
  total: result.total,
  problems: result.problems.map((item) => item.pid),
};
mkdirSync(dirname(target), { recursive: true });
const before = JSON.stringify(current.problems || []);
writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`已同步 ${result.name}（UID ${result.uid}）：洛谷 AC ${result.total} 题${before === JSON.stringify(payload.problems) ? '（无变化）' : ''}`);
console.log(target);
