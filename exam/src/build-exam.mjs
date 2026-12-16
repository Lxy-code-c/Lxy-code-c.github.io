// 生成模拟考试页：编译标程 → 产出测试点输出 → 渲染 exam/index.html
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { ORIGINAL_A } from '../bank/original-a.mjs';
import { ORIGINAL_B } from '../bank/original-b.mjs';
import { ORIGINAL_C } from '../bank/original-c.mjs';
import { cases } from '../exam/gen-cases.mjs';

const ROOT = path.resolve('.');
const TMP = '/tmp/exam-build';
fs.mkdirSync(TMP, { recursive: true });
const ALL = [...ORIGINAL_A, ...ORIGINAL_B, ...ORIGINAL_C];
const norm = (s) => s.replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n+$/, '');

export const PAPERS = [
  {
    id: 'A', name: '模拟卷 A · 入门热身', level: 'S1–S3',
    note: '顺序结构、循环与数学、字符串、排序。目标是稳：4 题全绿比抢一道难题划算。',
    problems: ['ORI-01', 'ORI-06', 'ORI-09', 'ORI-11'],
  },
  {
    id: 'B', name: '模拟卷 B · 一等冲刺', level: 'S3–S6',
    note: '栈、二分、贪心、搜索。二分与贪心的边界是这一卷的主要失分点。',
    problems: ['ORI-14', 'ORI-16', 'ORI-20', 'ORI-23'],
  },
  {
    id: 'C', name: '模拟卷 C · 决赛模拟', level: 'S8–S10',
    note: 'BFS、动规。这卷的时间分配最像真赛：前两题必须 40 分钟内解决。',
    problems: ['ORI-22', 'ORI-24', 'ORI-25', 'ORI-26'],
  },
  {
    id: 'D', name: '模拟卷 D · 图论与树', level: 'S8–S11',
    note: '网格搜索、无权图最短路、并查集、二叉树重建。这一卷考的是"能不能把模型建对"，代码本身很短。',
    problems: ['ORI-28', 'ORI-29', 'ORI-30', 'ORI-31'],
  },
];

const testdata = {};
const report = [];
for (const paper of PAPERS) {
  for (const pid of paper.problems) {
    const p = ALL.find((x) => x.id === pid);
    if (!p) throw new Error('缺题 ' + pid);
    const cs = cases(pid);
    if (cs.length !== 4) throw new Error(pid + ' 测试点数量应为 4，实际 ' + cs.length);
    const src = path.join(TMP, pid + '.cpp');
    const exe = path.join(TMP, pid);
    fs.writeFileSync(src, p.code);
    execSync(`g++ -O2 -std=c++17 -o ${exe} ${src}`);
    testdata[pid] = cs.map((c, i) => {
      const inp = path.join(TMP, pid + '.in');
      fs.writeFileSync(inp, c.in);
      const out = execSync(`${exe} < ${inp}`, { maxBuffer: 1 << 26 }).toString();
      return { name: c.name, in: c.in, out: norm(out), points: 25 };
    });
    // 用官方样例校验标程
    for (const s of p.samples) {
      const inp = path.join(TMP, pid + '.sin');
      fs.writeFileSync(inp, s.in);
      const got = norm(execSync(`${exe} < ${inp}`, { maxBuffer: 1 << 26 }).toString());
      if (got !== norm(s.out)) throw new Error(`${pid} 样例不一致\n期望:${norm(s.out)}\n实际:${got}`);
    }
    report.push(`${pid} ${p.title} · 4/4 测试点，样例校验通过`);
  }
}

fs.mkdirSync('exam/testdata', { recursive: true });
fs.writeFileSync('exam/testdata/testdata.json', JSON.stringify(testdata));
console.log(report.join('\n'));

// 渲染页面
const tpl = fs.readFileSync('exam/template.html', 'utf8');
const data = {
  casesUrl: 'testdata/testdata.json?v=' + Date.now().toString(36),
  papers: PAPERS.map((p) => ({
    id: p.id, name: p.name, level: p.level, note: p.note,
    problems: p.problems.map((pid) => {
      const o = ALL.find((x) => x.id === pid);
      return {
        id: o.id, title: o.title, stage: o.stage, difficulty: o.difficulty, tags: o.tags,
        summary: o.summary, statement: o.statement, input: o.input, output: o.output,
        samples: o.samples, limits: o.limits, hint: o.hint, solution: o.solution, code: o.code,
        tl: o.tl || 1, ml: o.ml || 131072,
        caseCount: testdata[pid].length,
        caseNames: testdata[pid].map((c) => c.name),
        casePoints: testdata[pid][0].points,
      };
    }),
  })),
};
const outDir = process.argv[2] || 'dist-exam';
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(outDir, 'testdata'), { recursive: true });
fs.writeFileSync(path.join(outDir, 'testdata', 'testdata.json'), JSON.stringify(testdata));
const html = tpl.replace('/*__DATA__*/', JSON.stringify(data));
fs.writeFileSync(path.join(outDir, 'index.html'), html);
console.log(`模拟考试页已生成：${outDir}/index.html（${(html.length / 1024).toFixed(0)} KB，${PAPERS.length} 卷 ${PAPERS.length * 4} 题 ${PAPERS.length * 16} 个测试点）`);
