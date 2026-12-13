const $ = (s, el = document) => el.querySelector(s);
const state = { q: '', cat: '全部', plat: '全部', data: null };

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fmtSize = (n) => {
  if (!n) return '';
  const u = ['B', 'KB', 'MB', 'GB'];
  let f = n, i = 0;
  while (f >= 1024 && i < u.length - 1) { f /= 1024; i++; }
  return `${f.toFixed(i ? 1 : 0)} ${u[i]}`;
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function matches(p) {
  const q = state.q.trim().toLowerCase();
  const cat = state.cat === '全部' || p.category === state.cat;
  const plat = state.plat === '全部' || p.assets.some((a) => a.platform === state.plat);
  const text = [p.name, p.tagline, p.description, p.language, p.category, ...(p.highlights || [])].join(' ').toLowerCase();
  return cat && plat && (!q || text.includes(q));
}

function renderFilters() {
  const cats = ['全部', ...new Set(state.data.projects.map((p) => p.category))];
  $('#cats').innerHTML = cats.map((c) =>
    `<button role="tab" aria-selected="${state.cat === c}" class="${state.cat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`
  ).join('');
  const plats = [['全部', '全部平台'], ['windows', 'Windows'], ['macos', 'macOS'], ['linux', 'Linux'], ['source', '源代码']];
  $('#plats').innerHTML = plats.map(([id, label]) =>
    `<button role="tab" aria-selected="${state.plat === id}" class="${state.plat === id ? 'on' : ''}" data-plat="${id}">${label}</button>`
  ).join('');
}

function assetRow(a) {
  return `<a href="${esc(a.url)}" rel="noopener"><span>${esc(a.label)}<br><small>${esc(a.name)}</small></span><small>${fmtSize(a.size)} ↓</small></a>`;
}

function card(p) {
  const src = p.assets.find((a) => a.platform === 'source');
  // 没附源码资产的项目，直接给 GitHub 的 tag 源码包，保证每个项目都能下源码
  const srcUrl = src?.url || (p.releaseTag
    ? `${p.repoUrl}/archive/refs/tags/${encodeURIComponent(p.releaseTag)}.zip`
    : `${p.repoUrl}/archive/refs/heads/main.zip`);
  return `
  <article class="card" style="--accent:${esc(p.accent)};--accent-soft:${esc(p.accent)}22">
    <div class="card-head">
      <span class="dot"></span>
      <div class="titles"><h2>${esc(p.name)}</h2><p class="tagline">${esc(p.tagline)}</p></div>
      <span class="version">${esc(p.releaseTag || '未发版')}</span>
    </div>
    <p class="desc">${esc(p.description)}</p>
    <ul class="highlights">${(p.highlights || []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
    <div class="meta">
      <span class="lang">${esc(p.language || '—')}</span>
      <span class="updated">更新 ${fmtDate(p.updatedAt)}</span>
      <a class="repo-link" href="${esc(p.repoUrl)}" target="_blank" rel="noopener">仓库 ↗</a>
    </div>
    <div class="actions">
      ${p.assets.length ? `
      <details class="dl">
        <summary>下载 <span class="count">${p.assets.length} 个文件</span></summary>
        <div class="dl-list">${p.assets.map(assetRow).join('')}</div>
      </details>` : `<a class="src-link" href="${esc(p.releaseUrl)}" target="_blank" rel="noopener">查看 Release</a>`}
      <a class="src-link" href="${esc(srcUrl)}">源代码</a>
    </div>
  </article>`;
}

function render() {
  const list = state.data.projects.filter(matches);
  $('#grid').innerHTML = list.map(card).join('');
  $('#empty').hidden = list.length > 0;
  const totalAssets = state.data.projects.reduce((n, p) => n + p.assets.length, 0);
  const latest = state.data.projects.map((p) => p.updatedAt).sort().pop();
  $('#stats').innerHTML = `<div><b>${state.data.projects.length}</b><span>项目</span></div>
    <div><b>${totalAssets}</b><span>可下载文件</span></div>
    <div><b>${fmtDate(latest)}</b><span>最近更新</span></div>`;
  $('#stamp').textContent = `数据生成于 ${new Date(state.data.generatedAt).toLocaleString('zh-CN')} · 账号 ${state.data.owner}（显示名 Lyn）`;
}

async function boot() {
  try {
    const res = await fetch('data/projects.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    state.data = await res.json();
  } catch (e) {
    $('#grid').innerHTML = `<div class="empty">项目数据还没生成。先在本地运行 <code>node scripts/build.mjs</code>，或等下一次审计更新。</div>`;
    return;
  }
  renderFilters();
  render();
}

$('#q').addEventListener('input', (e) => { state.q = e.target.value; render(); });
$('#cats').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  state.cat = b.dataset.cat; renderFilters(); render();
});
$('#plats').addEventListener('click', (e) => {
  const b = e.target.closest('[data-plat]'); if (!b) return;
  state.plat = b.dataset.plat; renderFilters(); render();
});
boot();
