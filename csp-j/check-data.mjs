#!/usr/bin/env node
/**
 * 校验 csp-j/index.html 内联数据块（<script id="data">）的安全性。
 *
 * 这个数据块是手工维护的 JSON，页面用 JSON.parse(textContent) 读取，
 * 所以只要里面出现裸的 `</script`，浏览器会提前结束脚本标签，整页内容当场消失。
 * 同样的原因，内联块里的 `<` 一律要写成 `\u003c`。
 *
 * 用法：node csp-j/check-data.mjs
 * 退出码：0 通过，1 有问题。
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = join(HERE, 'index.html');

const html = readFileSync(PAGE, 'utf8');
const m = html.match(/<script[^>]*id="data"[^>]*>([\s\S]*?)<\/script>/);
if (!m) {
  console.error('✗ 找不到 <script id="data"> 数据块');
  process.exit(1);
}

const raw = m[1];
const problems = [];

// 1. 裸 `</script` 会截断页面，这是必须挡死的
if (/<\/script/i.test(raw)) problems.push('数据块里出现裸 `</script`，会提前结束脚本标签，整页渲染失败');

// 2. 其余裸 `<` 一律要求转义，保持数据块的统一约束
const rawLt = (raw.match(/</g) || []).length;
if (rawLt > 0) problems.push(`数据块里有 ${rawLt} 个未转义的 \`<\`，请写成 \\u003c`);

// 3. 必须能被 JSON.parse
let data = null;
try {
  data = JSON.parse(raw);
} catch (e) {
  problems.push(`JSON 解析失败：${e.message}`);
}

if (data) {
  // 4. 解析后的 HTML 字段里不允许出现 javascript: 之类的可执行 URL
  const seen = [];
  const walk = (node, path) => {
    if (typeof node === 'string') {
      if (/(?:href|src)\s*=\s*["']?\s*(?:javascript|data|vbscript):/i.test(node)) {
        seen.push(path);
      }
      return;
    }
    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${path}[${i}]`));
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
    }
  };
  walk(data, '$');
  if (seen.length) problems.push(`出现可执行协议的链接：${seen.slice(0, 5).join(', ')}`);

  // 5. 结构健全性：至少要有课程和题目，避免数据块被误清空
  if (!Array.isArray(data.lessons) || data.lessons.length === 0) problems.push('lessons 为空');
  if (!Array.isArray(data.problems) || data.problems.length === 0) problems.push('problems 为空');
  for (const [i, l] of (data.lessons || []).entries()) {
    if (!l || typeof l.slug !== 'string' || !l.slug) problems.push(`lessons[${i}] 缺少 slug`);
    if (!l || typeof l.title !== 'string' || !l.title) problems.push(`lessons[${i}] 缺少 title`);
  }
}

if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  process.exit(1);
}

console.log(
  `✓ 数据块正常：${data.lessons.length} 节课程、${data.problems.length} 道题、` +
    `${(data.stages || []).length} 个阶段，零裸 \`<\`，无危险协议链接`,
);
