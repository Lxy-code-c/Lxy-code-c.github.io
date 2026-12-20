/**
 * CSP-J 题库 · AI 出题的跨域中转（Cloudflare Worker）
 *
 * 作用：把任意一个「不支持浏览器直连」的 OpenAI 兼容接口，变成带 CORS 的地址。
 *      Key 存在 Worker 上，浏览器里就不用填 Key。
 *
 * 部署 3 步（免费，5 分钟）：
 * 1. dash.cloudflare.com → Workers & Pages → Create → Worker，把本文件内容整段粘进去 → Deploy
 * 2. Settings → Variables and Secrets 加变量（都选 Secret）：
 *      UPSTREAM_BASE = 接口根地址，例如 https://api.deepseek.com/v1
 *      UPSTREAM_KEY  = API Key
 *      可选：ALLOW_ORIGIN（默认只允许 https://lxy-code-c.github.io，多个用逗号分隔）
 *            PROXY_TOKEN（给脚本调用用）、RATE_LIMIT（每 IP 每分钟次数，默认 20）
 * 3. 拿到形如 https://xxx.yyy.workers.dev 的地址，在出题页「自定义」里填：
 *      接口地址：https://xxx.yyy.workers.dev/v1
 *      模型：模型名
 *      Key 随便填一个非空值（真正的 Key 在 Worker 里）
 *
 * 与 https://github.com/Lxy-code-c/cspj-ai-proxy 的 src/index.js 保持同一份实现，
 * 改一处请同步另一处。
 */
const DEFAULT_ORIGIN = 'https://lxy-code-c.github.io';
const MAX_BODY_BYTES = 256 * 1024;
const DEFAULT_RATE_LIMIT = 20;
// 只放行聊天补全，别的一律 404：这个 Worker 没有理由做通用代理
const ALLOWED_PATH = /^\/(?:v1\/)?chat\/completions$/;

function jsonResponse(body, status, cors) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

/** ALLOW_ORIGIN 支持逗号分隔；未配置时只认本站 */
function originList(env) {
  const raw = (env.ALLOW_ORIGIN || DEFAULT_ORIGIN).trim();
  if (raw === '*') return '*';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * 校验调用方来源。返回 { ok, cors }。
 * - 浏览器请求一定带 Origin：必须在白名单里
 * - 没有 Origin（curl / 服务端）：只有配了 PROXY_TOKEN 且带对才行
 * - ALLOW_ORIGIN=* 表示用户明确选择全放开
 */
function checkOrigin(req, env) {
  const allow = originList(env);
  const origin = req.headers.get('Origin');

  if (allow === '*') {
    return { ok: true, cors: { 'Access-Control-Allow-Origin': origin || '*' } };
  }
  if (origin) {
    if (!allow.includes(origin)) return { ok: false, reason: 'origin not allowed' };
    return { ok: true, cors: { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } };
  }
  const token = env.PROXY_TOKEN;
  const auth = req.headers.get('Authorization') || '';
  if (token && auth === 'Bearer ' + token) {
    return { ok: true, cors: {} };
  }
  return { ok: false, reason: 'missing Origin（脚本调用请配 PROXY_TOKEN）' };
}

/** 每 IP 每分钟限流：Cache API 只在单个机房生效，是最省事的一层缓解，不是硬保证 */
async function tooManyRequests(req, env) {
  const limit = Number(env.RATE_LIMIT || DEFAULT_RATE_LIMIT);
  if (!Number.isFinite(limit) || limit <= 0) return false;
  const ip = req.headers.get('cf-connecting-ip') || 'unknown';
  const key = new Request('https://ratelimit.local/' + encodeURIComponent(ip), { method: 'GET' });
  try {
    const cache = caches.default;
    const hit = await cache.match(key);
    const n = hit ? Number(await hit.text()) || 0 : 0;
    if (n >= limit) return true;
    await cache.put(key, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=60' } }));
    return false;
  } catch {
    // 限流自己出错不该把正常请求挡住
    return false;
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    // 健康检查：不再回显上游地址，避免把内网/隧道地址泄给陌生人
    if (req.method === 'GET' && url.pathname === '/health') {
      return jsonResponse({ ok: true }, 200, {});
    }

    const guard = checkOrigin(req, env);
    if (!guard.ok) return jsonResponse({ error: { message: 'forbidden: ' + guard.reason } }, 403, {});

    const cors = {
      ...guard.cors,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return jsonResponse({ error: { message: 'only POST' } }, 405, cors);

    if (!ALLOWED_PATH.test(url.pathname)) {
      return jsonResponse({ error: { message: 'not found: 只代理 /chat/completions' } }, 404, cors);
    }

    const upstream = (env.UPSTREAM_BASE || '').replace(/\/+$/, '');
    if (!upstream) return jsonResponse({ error: { message: 'UPSTREAM_BASE 没配置' } }, 500, cors);
    if (!env.UPSTREAM_KEY) return jsonResponse({ error: { message: 'UPSTREAM_KEY 没配置' } }, 500, cors);

    if (await tooManyRequests(req, env)) {
      return jsonResponse({ error: { message: '请求太频繁，稍后再试' } }, 429, cors);
    }

    // 页面可能带 /v1 前缀，上游地址本身也带 /v1 时去掉重复
    let path = url.pathname;
    if (upstream.endsWith('/v1') && path.startsWith('/v1/')) path = path.slice(3);

    const declared = Number(req.headers.get('Content-Length') || 0);
    if (declared > MAX_BODY_BYTES) {
      return jsonResponse({ error: { message: '请求体太大（上限 256KB）' } }, 413, cors);
    }
    const body = await req.text();
    if (body.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: { message: '请求体太大（上限 256KB）' } }, 413, cors);
    }

    let r;
    try {
      r = await fetch(upstream + path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + env.UPSTREAM_KEY,
          Accept: req.headers.get('Accept') || 'application/json',
        },
        body,
      });
    } catch (e) {
      console.error('upstream fetch failed', e && e.message);
      return jsonResponse({ error: { message: '上游请求失败' } }, 502, cors);
    }

    return new Response(r.body, {
      status: r.status,
      headers: {
        ...cors,
        'Content-Type': r.headers.get('Content-Type') || 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
