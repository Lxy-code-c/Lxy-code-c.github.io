import { execFile } from 'node:child_process';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

export class LuoguError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function parsePractice(html) {
  const match = html.match(/<script id="lentille-context" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) return null;
  let payload;
  try {
    payload = JSON.parse(match[1]);
  } catch {
    return null;
  }
  const data = payload && payload.data ? payload.data : {};
  return {
    name: data.user ? data.user.name : '',
    privacy: Boolean(data.privacy),
    passed: Array.isArray(data.passed) ? data.passed : [],
  };
}

/** 用 curl 抓取：洛谷的匿名 Cookie 挑战依赖 HTTP/2 与 Cookie 会话，curl -L -b "" 最稳。 */
function curlGet(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    execFile(
      'curl',
      ['-s', '-L', '-b', '', '--max-time', String(Math.ceil(timeoutMs / 1000)), '-A', UA, url],
      { maxBuffer: 12 * 1024 * 1024, timeout: timeoutMs + 1500 },
      (error, stdout) => {
        if (error) {
          if (error.code === 'ENOENT') reject(new LuoguError('LUOGU_NO_CURL', '运行环境缺少 curl'));
          else reject(new LuoguError('LUOGU_NETWORK', `连接洛谷失败：${error.message}`));
          return;
        }
        resolve(stdout);
      },
    );
  });
}

async function nodeGet(url, timeoutMs) {
  const response = await fetch(url, {
    headers: { 'user-agent': UA, 'x-luogu-type': 'content-only', accept: '*/*' },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new LuoguError('LUOGU_NETWORK', `洛谷返回 HTTP ${response.status}`);
  return response.text();
}

/**
 * 读取洛谷用户公开的做题记录（需要对方在洛谷设置里公开做题记录）。
 */
export async function fetchLuoguPractice(rawUid, { timeout = 12000 } = {}) {
  const uid = String(rawUid || '').trim();
  if (!/^\d{1,10}$/.test(uid)) throw new LuoguError('LUOGU_INVALID_UID', '洛谷 UID 只能是数字');
  const url = `https://www.luogu.com.cn/user/${uid}/practice?_contentOnly=1`;
  let html;
  try {
    html = await curlGet(url, timeout);
  } catch (error) {
    if (error.code !== 'LUOGU_NO_CURL') throw error;
    html = await nodeGet(url, timeout);
  }
  if (/<title>404|页面不存在/.test(html)) throw new LuoguError('LUOGU_NOT_FOUND', '洛谷上没有这个 UID');
  const parsed = parsePractice(html);
  if (!parsed) throw new LuoguError('LUOGU_PARSE', '洛谷页面结构变了，暂时读不到做题记录');
  if (parsed.privacy) {
    throw new LuoguError('LUOGU_PRIVATE', '这个账号把做题记录设成了私密。请在洛谷「设置 → 隐私」里公开做题记录后再同步。');
  }
  const problems = parsed.passed
    .map((item) => ({
      pid: String(item.pid || '').trim(),
      title: String(item.name || '').trim(),
      difficulty: Number(item.difficulty) || 0,
    }))
    .filter((item) => /^[A-Z]\d+$/.test(item.pid));
  return {
    uid,
    name: parsed.name || `UID ${uid}`,
    total: problems.length,
    problems,
    syncedAt: new Date().toISOString(),
  };
}