/**
 * 题库站的洛谷同步：只抓公开的 AC 记录（题号、标题、难度），不搬运题面。
 *
 * 用法：
 *   LUOGU_UID=123456 node bank/sync-ac.mjs
 *   node bank/sync-ac.mjs                 # 读取 bank/data/ac.json 里的 uid
 *   LUOGU_OUT=bank/data/ac.json node bank/sync-ac.mjs
 *
 * 洛谷匿名访问会先返回 302 挑战页，用 curl 带空 Cookie 能稳定拿到内容；
 * 服务器没有 curl 时退回 Node fetch。
 */
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const target = process.env.LUOGU_OUT || join(root, 'bank/data/ac.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

class SyncError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function curlGet(url, timeout = 15000) {
  return new Promise((resolve, reject) => {
    execFile(
      'curl',
      ['-s', '-L', '-b', '', '--max-time', String(Math.ceil(timeout / 1000)), '-A', UA, url],
      { maxBuffer: 32 * 1024 * 1024 },
      (error, stdout) => {
        if (error) {
          if (error.code === 'ENOENT') reject(new SyncError('NO_CURL', '没有 curl'));
          else reject(new SyncError('NETWORK', '网络请求失败'));
          return;
        }
        resolve(stdout);
      }
    );
  });
}

async function nodeGet(url, timeout = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { headers: { 'User-Agent': UA, Cookie: '' }, signal: controller.signal });
    return await response.text();
  } catch {
    throw new SyncError('NETWORK', '网络请求失败');
  } finally {
    clearTimeout(timer);
  }
}

function parsePractice(html) {
  const match = html.match(/<script id="lentille-context" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) return null;
  let data;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return null;
  }
  const payload = data && data.data ? data.data : {};
  return {
    privacy: payload.privacy === true,
    user: payload.user || null,
    passed: Array.isArray(payload.passed) ? payload.passed : [],
  };
}

async function fetchPractice(uid) {
  const url = `https://www.luogu.com.cn/user/${uid}/practice?_contentOnly=1`;
  let html;
  try {
    html = await curlGet(url);
  } catch (error) {
    if (error.code !== 'NO_CURL') throw error;
    html = await nodeGet(url);
  }
  if (/<title>404|页面不存在/.test(html)) throw new SyncError('NOT_FOUND', '洛谷上没有这个 UID');
  const parsed = parsePractice(html);
  if (!parsed) throw new SyncError('PARSE', '洛谷页面结构变了，暂时读不到做题记录');
  if (parsed.privacy) throw new SyncError('PRIVATE', '这个账号把做题记录设成了私密，请在洛谷「设置 → 隐私」里公开');
  return parsed;
}

let current = { uid: null, name: '', syncedAt: null, total: 0, problems: [], items: [] };
if (existsSync(target)) {
  try {
    current = JSON.parse(readFileSync(target, 'utf8'));
  } catch {
    // 文件损坏按空配置处理
  }
}

const uid = String(process.env.LUOGU_UID || current.uid || '').trim();
if (!/^\d{1,10}$/.test(uid)) {
  console.log('未配置洛谷 UID，跳过同步：设置仓库变量 LUOGU_UID，或在 bank/data/ac.json 里填 uid。');
  process.exit(0);
}

try {
  const parsed = await fetchPractice(uid);
  const items = parsed.passed
    .map((p) => ({
      pid: String(p.pid || '').trim(),
      name: String(p.name || '').trim(),
      difficulty: Number(p.difficulty) || 0,
    }))
    .filter((p) => /^[A-Z]\d+$/.test(p.pid));

  const payload = {
    uid,
    name: (parsed.user && parsed.user.name) || current.name || `UID ${uid}`,
    syncedAt: new Date().toISOString(),
    total: items.length,
    problems: items.map((p) => p.pid),
    items,
  };
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  // 同步给页面「绑定我的洛谷账号」用的同源快照（读者打开网页即可秒读，不必走公共代理）
  const snapshotPath = join(root, `bank/data/users/${uid}.json`);
  mkdirSync(dirname(snapshotPath), { recursive: true });
  writeFileSync(
    snapshotPath,
    `${JSON.stringify({ uid: Number(uid), name: payload.name, syncedAt: payload.syncedAt, passed: items }, null, 0)}\n`,
    'utf8'
  );
  console.log(`题库同步完成：${payload.name}（UID ${uid}）AC ${items.length} 题`);
  console.log(target);
  console.log(snapshotPath);
} catch (error) {
  if (!(error instanceof SyncError)) throw error;
  // 私密/网络失败时保留上一次的数据，只记录检查时间，避免把题库清空
  const payload = { ...current, uid, error: error.code, errorMessage: error.message, checkedAt: new Date().toISOString() };
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`题库同步未完成：${error.message}`);
  process.exit(0);
}