/**
 * 洛谷题目总目录增量同步：每次抓 2 页（100 道），记录游标，逐小时累积到全量。
 *
 * 只同步题号、标题、难度、通过/提交数，不抓题面（题面版权归出题人与洛谷）。
 * 题解由本项目单独编写，见 bank/editorials.mjs。
 *
 * 用法：
 *   node bank/sync-catalog.mjs              # 默认 2 页
 *   PAGES=4 node bank/sync-catalog.mjs      # 抓 4 页（200 道）
 *   LUOGU_OUT=bank/data/catalog.json node bank/sync-catalog.mjs
 */
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const target = process.env.LUOGU_OUT || join(root, 'bank/data/catalog.json');
const PAGES = Math.max(1, Math.min(20, Number(process.env.PAGES) || 2));
const PER_PAGE = 50;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

function curlGet(url, timeout = 20000) {
  return new Promise((resolve, reject) => {
    execFile(
      'curl',
      ['-s', '-L', '-b', '', '--max-time', String(Math.ceil(timeout / 1000)), '-A', UA, url],
      { maxBuffer: 64 * 1024 * 1024 },
      (error, stdout) => {
        if (error) reject(error);
        else resolve(stdout);
      }
    );
  });
}

function extractContext(html) {
  const match = html.match(/<script id="lentille-context" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

async function fetchPage(page) {
  const url = `https://www.luogu.com.cn/problem/list?page=${page}&_contentOnly=1`;
  const html = await curlGet(url);
  const ctx = extractContext(html);
  const box = ctx && ctx.data && ctx.data.problems;
  if (!box || !Array.isArray(box.result)) throw new Error(`第 ${page} 页解析失败`);
  return {
    count: Number(box.count) || 0,
    perPage: Number(box.perPage) || PER_PAGE,
    result: box.result,
  };
}

let catalog = { updatedAt: null, nextPage: 1, done: false, count: 0, total: 0, problems: [] };
if (existsSync(target)) {
  try {
    catalog = { ...catalog, ...JSON.parse(readFileSync(target, 'utf8')) };
  } catch {
    // 文件损坏时从第一页重新开始
  }
}

const seen = new Set((catalog.problems || []).map((p) => p.pid));
const start = catalog.done ? catalog.nextPage : Math.max(1, Number(catalog.nextPage) || 1);

let page = start;
let added = 0;
let totalCount = catalog.total || 0;

for (let i = 0; i < PAGES; i++) {
  let data;
  try {
    data = await fetchPage(page);
  } catch (error) {
    console.log(`抓取第 ${page} 页失败：${error.message}`);
    break;
  }
  totalCount = data.count || totalCount;
  for (const item of data.result) {
    if (!item || !item.pid || seen.has(item.pid)) continue;
    seen.add(item.pid);
    catalog.problems.push({
      pid: item.pid,
      name: String(item.name || '').trim(),
      difficulty: Number(item.difficulty) || 0,
      ac: Number(item.totalAccepted) || 0,
      sub: Number(item.totalSubmit) || 0,
    });
    added++;
  }
  page++;
  const reachedEnd = data.result.length < data.perPage;
  if (reachedEnd) {
    catalog.done = true;
    break;
  }
}

catalog.nextPage = page;
catalog.count = catalog.problems.length;
catalog.total = totalCount;
catalog.updatedAt = new Date().toISOString();

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(catalog)}\n`, 'utf8');
console.log(`目录同步：本次新增 ${added} 道，累计 ${catalog.count} / ${catalog.total} 道，下一页 ${page}${catalog.done ? '（已到末尾）' : ''}`);