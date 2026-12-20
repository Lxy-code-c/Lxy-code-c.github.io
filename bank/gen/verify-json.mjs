/**
 * 校验「已落盘」的自动题数据：逐个读 bank/data/generated/GEN-*.json，
 * 把每题的每种解法编译出来，跑题目自带的样例，比对输出。
 *
 * 用法：node scripts/verify-gen-json.mjs [目录，默认 bank/data/generated]
 * 退出码非 0 表示有解法编译失败或样例不一致（会议安排题的第 2 解法是故意写错的，跳过比对）。
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2] || join(here, '../data/generated');
const tmp = '/tmp/gen-json-verify';
mkdirSync(tmp, { recursive: true });

const norm = (s) => String(s).replace(/\r/g, '').split('\n').map((x) => x.replace(/[ \t]+$/, '')).join('\n').replace(/\s+$/, '');

const files = readdirSync(dir).filter((f) => /^GEN-\d+\.json$/.test(f)).sort();
let total = 0, bad = 0;
for (const f of files) {
  const it = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  // 文件名合规不代表 json 里的 id 合规：id 会拼进临时文件路径
  if (!/^GEN-\d{4,9}$/.test(String(it.id))) {
    bad++;
    console.log(`✗ 题号不合规 ${f}: ${it.id}`);
    continue;
  }
  for (let i = 0; i < (it.samples || []).length; i++) {
    const s = it.samples[i];
    it.approaches.forEach((ap, k) => {
      total++;
      const base = join(tmp, `${it.id}-${i}-${k}`);
      writeFileSync(base + '.cpp', ap.code);
      try {
        execFileSync('g++', ['-O2', '-std=c++17', '-o', base, base + '.cpp'], { stdio: 'pipe' });
      } catch (e) {
        bad++;
        console.log(`✗ 编译失败 ${it.id} 解法${k + 1}: ${String(e.stderr).split('\n').slice(0, 2).join(' | ')}`);
        return;
      }
      let out;
      try {
        out = execFileSync(base, { input: s.in, maxBuffer: 1 << 26 }).toString();
      } catch (e) {
        bad++;
        console.log(`✗ 运行失败 ${it.id} 解法${k + 1}`);
        return;
      }
      const wrongOnPurpose = it.family === 'greedyMeet' && k === 1;
      if (!wrongOnPurpose && norm(out) !== norm(s.out)) {
        bad++;
        console.log(`✗ 样例不一致 ${it.id} 解法${k + 1}：期望 ${norm(s.out).slice(0, 30)}，实际 ${norm(out).slice(0, 30)}`);
      }
    });
  }
}
console.log(`校验 ${files.length} 题 / ${total} 段代码，失败 ${bad} 段${bad === 0 ? '，全部通过' : ''}`);
process.exit(bad === 0 ? 0 : 1);
