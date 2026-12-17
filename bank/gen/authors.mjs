/** 题解作者池与第一人称补充文案（虚拟角色，用于模拟多篇社区题解并列的阅读感） */
export const AUTHORS = [
  { name: '只会暴力的蒟蒻', avatar: '🐣' },
  { name: '凌晨三点的debug', avatar: '🌙' },
  { name: '二分的信徒', avatar: '🎯' },
  { name: 'DFS不回头', avatar: '🐸' },
  { name: '月考完再刷题', avatar: '📚' },
  { name: '下标从0开始', avatar: '🔢' },
  { name: '退役的初一OIer', avatar: '🦉' },
  { name: '代码搬运工小王', avatar: '🔧' },
  { name: 'STL重度依赖', avatar: '📦' },
  { name: '打表出奇迹', avatar: '🍀' },
  { name: '前缀和爱好者', avatar: '➗' },
  { name: 'TLE收藏家', avatar: '⏳' },
  { name: '并查集一把梭', avatar: '🧩' },
  { name: '贪心反例收集者', avatar: '🦊' },
];

/**
 * 每个族三种解法的「第一人称补充」——真实题解里最值钱的部分：
 * 为什么这么写、第一次踩了什么坑。按族名 + 解法序号取。
 */
export const NOTES = {
  rangeSum: [
    '这题我第一次用二重循环，n、q 都是 1e5，交上去 TLE 到怀疑人生。改成 sum[i] = sum[i-1] + a[i] 之后询问 O(1)，一秒过。记住前缀和要开 long long，1e5 个 1e9 加起来会爆 int。',
    '如果题目还带单点修改，前缀和就废了，这时候得上树状数组。lowbit 那段 x & -x 我背了三天，现在闭着眼也能敲出来。',
    'n 很小的时候暴力最稳，先拿分再想优化。我吃过一次亏：为了炫技写前缀和，结果下标写错反而全 WA。',
  ],
  baseConv: [
    '我原来用字符串 reverse，后来发现开个数组从后往前填更省事。注意 0 要特判，不然什么都不输出——这个坑我掉过两次。',
    '递归写法短，但 n 极大时栈会炸，比赛里我更信迭代版本，稳。',
    '只转 2 进制的时候 (x >> i) & 1 最快，但它只对付 2 的幂进制，别乱套。',
  ],
  gridPath: [
    'BFS 是网格题的万能钥匙。我不爱用 std::queue，数组加两个指针（head/tail）又快又没开销。',
    '手写队列能省掉 STL 那点常数，1e6 个格子时是真能救命。',
    '第一次要输出路径时我懵了，其实开个 pre 数组记前驱，从终点倒着推回起点就行。',
  ],
  primeCount: [
    '1 不是质数！我为这个 WA 了两次。另外筛的时候从 i*i 开始划，能省掉一半无效操作。',
    '线性筛每个合数只被它的最小质因子筛一次，n = 1e7 也不虚，值得背下来。',
    '只有判断单个大数时试除才划算；1e5 次询问一定要先筛，不然必 T。',
  ],
  maxSubarray: [
    'f[i] = max(f[i-1] + a[i], a[i]) 这一行我看了一晚上才懂：要么接着上一段,要么从我这重新开一段。',
    '答案 = 当前前缀和 - 前面出现过的最小前缀和，这个转化特别漂亮，也想通了我为什么以前总写错。',
    '分治是线段树维护最大子段和的雏形，学了它以后那类区间合并题就不怕了。',
  ],
  unionCount: [
    'find 一定要路径压缩，不然链状数据直接退化成 O(n)，n = 1e5 就凉。合并时按大小合更稳。',
    'DFS 求连通块最好懂：能走就标记，走不动就换下一个没访问的点，最后数几棵树。',
    'BFS 和 DFS 结论一样，但图很深的时候 BFS 不会爆栈，所以我一般写 BFS。',
  ],
  diffArray: [
    '区间加就 diff[l] += v、diff[r+1] -= v，最后跑一遍前缀和还原，O(n+m)。我第一次写把 r+1 越界了，数组要开到 n+2。',
    'm 很小的时候暴力反而更快，别为了炫技写差分，打错一个下标就是零分。',
    '要边加边查就得上树状数组维护差分，就是模板题里那道「树状数组 2」。',
  ],
  binSearch: [
    'while (l < r) { mid = (l+r)>>1; if (a[mid] >= x) r = mid; else l = mid + 1; } 这个模板我抄了二十遍，抄到形成肌肉记忆。',
    '能调库就调库，lower_bound 是 O(log n) 而且不会写错，比赛里省下的时间够我检查两遍。',
    '把「位置」当答案去二分，本质还是单调性。会了这个，砍树、跳石头、分巧克力都是同一套。',
  ],
  vowelCount: [
    '用 string 存 aeiouAEIOU，每个字符 find 一次，短得可爱，也好改。',
    '打表是最快的：一张 bool 表 O(1) 判断，比赛里我最爱这招，注意大小写都要算。',
    'count_if + lambda 一行搞定，但要知道它对每个字符都要扫一遍表，别以为真是 O(1)。',
  ],
  greedyMeet: [
    '按结束时间排序，能参加就参加——这个贪心我第一次不敢信，后来画了十几组反例才服气。',
    '我一开始按开始时间排，样例过了，交上去 WA 一半。这段错误代码我特意留着，你拿它对着反例跑一遍，比看十遍正确代码都管用。',
    '贪心能过是因为每个会议价值都是 1；一旦会议带权值，就得上 DP + 二分，那是提高组的地盘了。',
  ],
};

/** 由 id 与解法序号确定性地挑作者、点赞数，保证同一题每次生成结果一致 */
export function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** 把作者、点赞、第一人称补充注入某一题的三种解法（确定性，同一 id 结果不变） */
export function enrichApproaches(id, family, approaches) {
  const h = hash32(id + family);
  const notes = NOTES[family] || [];
  return approaches.map((a, i) => {
    const author = AUTHORS[(h + i * 5) % AUTHORS.length];
    return {
      ...a,
      author: author.name,
      avatar: author.avatar,
      likes: 6 + ((h >>> (i * 3 + 2)) % 94),
      voice: notes[i] || '',
    };
  });
}
