#!/usr/bin/env node
/**
 * 回归守卫：检查几个渲染页里的 HTML 转义函数是否把 & < > " ' 五个字符都转掉。
 *
 * 为什么需要它：2026-12-19 修过一次「esc 不转引号 → data-copy 属性截断 +
 * 事件属性注入」；2026-12-23 AI 出题页（ai.html）已暂时下线删除，检查目标随之
 * 收窄到 live.html / index.html / template.html。以后重新上线 AI 页时，记得把
 * ai.html 加回下面的 TARGETS 和属性扫描列表。
 *
 * 用法：node bank/check-escape.mjs     （全部通过退出码 0，否则 1）
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** 每个待检查文件：名字 + 抓取 esc 实现的正则 */
const TARGETS = [
  { file: 'live.html', re: /function esc\(s\) \{[\s\S]*?\n\}/ },
  { file: 'index.html', re: /function esc\(s\) \{[\s\S]*?\n  \}/ },
  { file: 'template.html', re: /function esc\(s\) \{[\s\S]*?\n  \}/ },
];

const SAMPLE = `<a href="x">'Tom & Jerry'</a>`;
const FORBIDDEN = ['&', '<', '>', '"', "'"];

let bad = 0;
for (const t of TARGETS) {
  const src = await readFile(join(here, t.file), 'utf8');
  const m = src.match(t.re);
  if (!m) {
    console.error(`✗ ${t.file}: 没找到 esc 实现（正则失配，页面结构可能改了）`);
    bad++;
    continue;
  }
  let esc;
  try {
    esc = new Function('"use strict";' + m[0] + '\nreturn esc;')();
  } catch (e) {
    console.error(`✗ ${t.file}: esc 无法解析 —— ${e.message}`);
    bad++;
    continue;
  }
  const out = esc(SAMPLE);
  // 先把合法实体摘掉，剩下的裸 & < > " ' 才是漏转义
  const stripped = out.replace(/&(amp|lt|gt|quot|#39|#x27);/g, '');
  const leaked = FORBIDDEN.filter((c) => stripped.includes(c));
  if (leaked.length) {
    console.error(`✗ ${t.file}: esc 没转义 ${leaked.map((c) => JSON.stringify(c)).join(' ')}，输出 ${JSON.stringify(out)}`);
    bad++;
  } else {
    console.log(`✓ ${t.file}: esc 覆盖 & < > " '`);
  }
}

// 页面里用 esc 拼属性的地方也扫一眼：确认没有「data-xxx="${未转义变量}"」这种写法
// 纯数字/循环下标的插值（i、idx、n）不构成注入，放行
const SAFE_EXPR = /^(esc|escq)\(|^(i|j|idx|n|k|index)$/;
for (const f of ['live.html', 'index.html', 'template.html']) {
  const src = await readFile(join(here, f), 'utf8');
  const raw = [...src.matchAll(/data-[a-z-]+="\$\{([^}]*)\}"/g)]
    .map((m) => m[1].trim())
    .filter((expr) => !SAFE_EXPR.test(expr));
  if (raw.length) {
    console.error(`✗ ${f}: 属性里直接插值未转义 —— ${raw.join(' | ')}`);
    bad++;
  } else {
    console.log(`✓ ${f}: 属性插值都经过 esc`);
  }
}

if (bad) {
  console.error(`\n失败 ${bad} 项`);
  process.exit(1);
}
console.log('\n全部通过');
