/**
 * CSP-J 题库 · AI 出题的跨域中转（Cloudflare Worker）
 * 作用：把任意一个「不支持浏览器直连」的 OpenAI 兼容接口，变成一个带 CORS 的地址，
 *       Key 存在 Worker 上，浏览器里就不用填 Key 了。
 *
 * 部署 3 步（免费，5 分钟）：
 * 1. 打开 dash.cloudflare.com → Workers & Pages → Create → Worker，把本文件内容整段粘进去 → Deploy
 * 2. Settings → Variables and Secrets 加两个变量（都选 Secret）：
 *      UPSTREAM_BASE = 你的接口根地址，例如 https://api.deepseek.com/v1
 *      UPSTREAM_KEY  = 你的 API Key
 *    可选：ALLOW_ORIGIN = https://lxy-code-c.github.io （限制只有本站能调，建议填）
 * 3. 拿到形如 https://xxx.yyy.workers.dev 的地址，在出题页「自定义」里填：
 *      接口地址：https://xxx.yyy.workers.dev/v1    ← 注意带上 /v1，和上游一致
 *      模型：你的模型名
 *    Key 随便填一个非空值（真正的 Key 在 Worker 里）。
 *
 * 限流：建议在 Cloudflare 控制台给这个 Worker 加一条 Rate limiting 规则（如每 IP 每分钟 6 次），
 *       否则地址被公开后可能被人拿去白嫖额度。
 */

export default {
  async fetch(req, env) {
    const allow = env.ALLOW_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': allow,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: { message: 'only POST' } }), {
        status: 405, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const upstream = (env.UPSTREAM_BASE || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
    const url = new URL(req.url);
    // 浏览器请求 /v1/chat/completions 时，Worker 路径同样是 /v1/chat/completions，
    // 上游已经带了 /v1，所以要把重复的 /v1 去掉。
    let path = url.pathname;
    if (upstream.endsWith('/v1') && path.startsWith('/v1/')) path = path.slice(3);

    const body = await req.text();
    let r;
    try {
      r = await fetch(upstream + path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + (env.UPSTREAM_KEY || ''),
        },
        body,
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: { message: 'upstream fetch failed: ' + e.message } }), {
        status: 502, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
    });
  },
};
