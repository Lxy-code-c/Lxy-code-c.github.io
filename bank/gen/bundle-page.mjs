/**
 * 把题族模块打成一个可以在浏览器里直接用的 IIFE：bank/data/judge-gen.js
 *
 * 为什么要这个文件：题族题的进阶/极限数据**不存在仓库里**（620 题存满规模数据要 750MB），
 * 只存了 {family, seed, level} 这个生成描述。判题机在服务器端能重现，
 * 但浏览器里的快速模式也想判进阶档，所以把同一套生成逻辑（题族的 params/samples + 放大器 + 种子函数）
 * 原样搬到前端，让浏览器凭同一颗种子造出**完全一样**的数据和答案。
 *
 * 用法：node bank/gen/bundle-page.mjs   →  生成 bank/data/judge-gen.js
 * 改过 families-*.mjs 或 scales.mjs 之后必须重跑，否则前后端造出来的数据会不一致。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const bank = join(here, '..');   // bank/gen -> bank
const FAMS_A_FILE = 'families-a.mjs';
const FAMS_B_FILE = 'families-b.mjs';
const SCALES_FILE = 'scales.mjs';
const SRC = [
  join(bank, 'gen', FAMS_A_FILE),
  join(bank, 'gen', FAMS_B_FILE),
  join(bank, 'gen', SCALES_FILE),
];

// 每个文件单独包一层函数作用域：两个题族文件里都有同名的顶层 const（joinNums 等），
// 直接拼在同一个作用域里会报「already declared」。原来的 import 依赖改成参数注入。
const EXPOSED = {
  [FAMS_A_FILE]: ['rnd', 'FAMILIES_A'],
  [FAMS_B_FILE]: ['FAMILIES_B'],
  [SCALES_FILE]: ['scaleParams', 'seedFor', 'mulberry32', 'PLAN'],
};

const parts = [];
const provided = {};   // 名字 -> 取用表达式

for (let i = 0; i < SRC.length; i++) {
  const file = SRC[i].split('/').pop();
  let code = readFileSync(SRC[i], 'utf8');
  const need = [];
  code = code.replace(/^[ \t]*import\s+\{([^}]*)\}\s+from\s+['"][^'"]+['"];?[ \t]*$/gm, (_m, braces) => {
    for (const raw of braces.split(',')) {
      const name = raw.trim().split(/\s+as\s+/).pop().trim();
      if (name) need.push(name);
    }
    return '';
  });
  code = code.replace(/^[ \t]*import\s+[^\n]*\n/gm, '');          // 兜底：其它 import 写法
  code = code.replace(/^export\s+(const|function|class|let)\s/gm, '$1 ');   // 去掉 export 关键字

  const args = [];
  const vals = [];
  for (const n of need) {
    if (!(n in provided)) throw new Error('拼接顺序有问题：' + file + ' 需要的 ' + n + ' 还没定义');
    args.push(n); vals.push(provided[n]);
  }
  const ex = EXPOSED[file];
  if (!ex) throw new Error('没配这个文件的导出清单：' + file);
  parts.push(
    '  var MOD' + i + ' = (function (' + args.join(', ') + ') {\n' +
    '/* ===== ' + file + ' ===== */\n' + code + '\n' +
    '    return { ' + ex.join(', ') + ' };\n' +
    '  })(' + vals.join(', ') + ');'
  );
  for (const n of ex) provided[n] = 'MOD' + i + '.' + n;
}

const out = `/* 自动生成，不要手改。源文件：bank/gen/families-a.mjs、bank/gen/families-b.mjs、bank/gen/scales.mjs
   重新生成：node bank/gen/bundle-page.mjs
   这里的 materialize() 必须与 bank/judge-run.mjs 里的同名逻辑逐字等价，否则前后端判的不是同一份数据。 */
(function (global) {
'use strict';
${parts.join('\n')}
var FAMS = {};
var all = MOD0.FAMILIES_A.concat(MOD1.FAMILIES_B);
for (var fi = 0; fi < all.length; fi++) FAMS[all[fi].family] = all[fi];

function materialize(gen) {
  var fam = FAMS[String((gen && gen.family) || '')];
  if (!fam) throw new Error('题族不存在：' + (gen && gen.family));
  var p = MOD2.scaleParams(gen.family, MOD2.mulberry32((Number(gen.seed) || 0) >>> 0), String(gen.level || 'mid'));
  var s = fam.samples(p)[0];
  if (!s || !String(s.in).trim()) throw new Error('现场造数据失败：' + gen.family);
  return { in: String(s.in), out: String(s.out) };
}

global.BankGen = {
  materialize: materialize,
  has: function (fam) { return !!FAMS[fam]; },
  families: Object.keys(FAMS),
};
})(typeof window !== 'undefined' ? window : this);
`;

const dest = join(bank, 'data/judge-gen.js');
writeFileSync(dest, out, 'utf8');
console.log('已生成', dest, (out.length / 1024).toFixed(1) + 'KB，题族模块', parts.length, '个');
