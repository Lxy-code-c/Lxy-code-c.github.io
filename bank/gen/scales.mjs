/**
 * 题族参数放大器：给已有的 10 个题族按「档」造更大规模的参数。
 *
 * 为什么要这个文件：题族的 samples(p) 本身就是用 JS 现算答案的标尺，
 * 只要把 p 放大，就能**免费**得到「大数据 + 正确答案」，不需要模型、不需要 API。
 * 每题的样例只有一两组、n 都是个位数，判「时间超限 / 内存超限」毫无意义，
 * 所以这里负责把规模顶到各族 limits 写的那个量级。
 *
 * 约束（重要）：
 *   1. 只放大规模，不越各族题面写的 limits；
 *   2. 数值范围要避开放在 int32 里会溢出的组合——参考解是 C++ int 写的，
 *      一旦 前缀和/累加值 超过 2.1e9，JS 标尺（任意精度）和 C++ 就会给出不同答案。
 *      所以 rangeSum 限 1e5×1e4=1e9，maxSubarray/diffArray 把数值压到几百；
 *   3. JS 标尺本身是暴力复杂度（binSearch 是 O(n·q) 线性扫），
 *      所以 binSearch 的 large 档靠「数据长、查询少」而不是「两者都拉满」。
 */
import { rnd } from './families-a.mjs';

const VOWEL_WORDS = ['apple', 'banana', 'orange', 'lemon', 'grape', 'mango', 'peach', 'kiwi', 'melon', 'berry',
  'watermelon', 'pineapple', 'apricot', 'avocado', 'coconut', 'durian', 'fig', 'guava', 'lychee', 'pomelo'];

export const SCALES = {
  rangeSum(rand, level) {
    const n = level === 'mid' ? rnd.int(rand, 1500, 2500) : 100000;
    const q = level === 'mid' ? rnd.int(rand, 600, 1000) : 100000;   // 题面 q <= 1e5，顶满才拦得住暴力
    // |a_i| <= 1e4 且 n <= 1e5 → 区间和最大 1e9，int 装得下
    const a = Array.from({ length: n }, () => rnd.int(rand, -10000, 10000));
    const queries = Array.from({ length: q }, () => {
      let l = rnd.int(rand, 1, n), r = rnd.int(rand, 1, n);
      if (l > r) { const t = l; l = r; r = t; }
      return [l, r];
    });
    return { n, a, queries };
  },

  baseConv(rand, level) {
    const k = rnd.pick(rand, [2, 8, 16]);
    const x = level === 'mid' ? rnd.int(rand, 1000000, 99000000) : rnd.int(rand, 100000000, 1000000000);
    return { k, x };
  },

  gridPath(rand, level) {
    const n = level === 'mid' ? 120 : 1000;
    const m = level === 'mid' ? 120 : 1000;
    const g = Array.from({ length: n }, () => Array.from({ length: m }, () => (rand() < 0.25 ? 1 : 0)));
    g[0][0] = 0; g[n - 1][m - 1] = 0;
    return { n, m, g };
  },

  primeCount(rand, level) {
    return { n: level === 'mid' ? rnd.int(rand, 80000, 120000) : 10000000 };
  },

  maxSubarray(rand, level) {
    // 题面 |a_i| <= 1e4，但 n 拉到 5e5 时最优子段和会超 int32，所以这里把数值压小
    const n = level === 'mid' ? rnd.int(rand, 15000, 25000) : 500000;
    const hi = level === 'mid' ? 10000 : 200;
    const a = Array.from({ length: n }, () => rnd.int(rand, -hi, hi));
    return { n, a };
  },

  unionCount(rand, level) {
    const n = level === 'mid' ? 5000 : 100000;
    const m = level === 'mid' ? 5000 : 100000;
    const edges = [];
    for (let i = 0; i < m; i++) {
      const u = rnd.int(rand, 1, n), v = rnd.int(rand, 1, n);
      if (u !== v) edges.push([u, v]);
    }
    return { n, m: edges.length, edges };
  },

  diffArray(rand, level) {
    const n = level === 'mid' ? 20000 : 200000;
    const m = level === 'mid' ? 20000 : 200000;
    // |v| 压到 100 以内：m 次区间加叠在同一个位置也不能超 int32
    const ops = Array.from({ length: m }, () => {
      let l = rnd.int(rand, 1, n), r = rnd.int(rand, 1, n);
      if (l > r) { const t = l; l = r; r = t; }
      return [l, r, rnd.int(rand, -100, 100)];
    });
    return { n, m, ops };
  },

  binSearch(rand, level) {
    // JS 标尺是 O(n·q) 线性扫，所以 mid 拉满查询、large 拉满数据而查询少
    // 题面 limits：1 <= n, q <= 1e5，不能超（超了标程自己会越界崩掉）
    const n = level === 'mid' ? 2000 : 100000;
    const q = level === 'mid' ? 1000 : 30;
    const a = [];
    let cur = rnd.int(rand, -1000000000, -999990000);
    for (let i = 0; i < n; i++) { cur += rnd.int(rand, 0, 600); a.push(Math.min(cur, 1000000000)); }
    const lo = a[0], hi = a[n - 1];
    const xs = Array.from({ length: q }, () => rnd.int(rand, lo, Math.min(hi + 3, 1000000000)));
    return { n, a, xs };
  },

  vowelCount(rand, level) {
    const target = level === 'mid' ? 20000 : 100000;
    const words = [];
    let len = 0;
    while (len < target) {
      const w = rnd.pick(rand, VOWEL_WORDS);
      words.push(w); len += w.length + 1;
    }
    return { text: words.join(' ') };
  },

  greedyMeet(rand, level) {
    const n = level === 'mid' ? 2000 : 100000;
    const meets = [];
    for (let i = 0; i < n; i++) {
      const s = rnd.int(rand, 0, 999000000);
      meets.push([s, s + rnd.int(rand, 1, 1000)]);   // 保证 s < e <= 1e9
    }
    return { n, meets };
  },
};

export function scaleParams(family, rand, level) {
  const f = SCALES[family];
  if (!f) throw new Error('这个题族还没有放大方案：' + family);
  // 档位必须写死：题族里全是 level === 'mid' ? 小 : 大，随便传个错字符串会静默按「大」跑，
  // 那 JSON 里记的 refMs / kb 就对不上真实数据，时限会算歪，可能把正解判成超时。
  if (level !== 'mid' && level !== 'large') throw new Error('未知的规模档：' + level + '（只有 mid / large）');
  return f(rand, level);
}

/** 由题号稳定派生随机种子：判题机以后要凭这个种子重现同一份数据 */
export function seedFor(id, level, idx) {
  const s = String(id) + '|' + level + '|' + idx;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 每题挂哪些档：两组进阶 + 一组极限（基础点沿用题目自带样例，数据内联） */
export const PLAN = [
  { group: '进阶', label: '中等数据 1', level: 'mid', idx: 1 },
  { group: '进阶', label: '中等数据 2', level: 'mid', idx: 2 },
  { group: '极限', label: '满规模数据', level: 'large', idx: 1 },
];
