/* 自动生成，不要手改。源文件：bank/gen/families-a.mjs、bank/gen/families-b.mjs、bank/gen/scales.mjs
   重新生成：node bank/gen/bundle-page.mjs
   这里的 materialize() 必须与 bank/judge-run.mjs 里的同名逻辑逐字等价，否则前后端判的不是同一份数据。 */
(function (global) {
'use strict';
  var MOD0 = (function () {
/* ===== families-a.mjs ===== */
/**
 * 自动题库 · 题族 A（区间和 / 进制转换 / 网格最短路 / 质数筛选 / 最大子段和）
 *
 * 每个题族提供：
 *   params(rand)      随机参数（题面只写数据范围，参数用于生成样例）
 *   samples(p)        用 JS 参考解算出的样例（保证与 C++ 解法一致）
 *   approaches(p)     3 种解法（名称 / 思路 / 复杂度 / 代码）
 *   pitfalls / variants / intro
 *
 * 所有 C++ 代码都是通用程序（从标准输入读、不依赖参数常量），
 * 因此对任意参数都成立；本地构建时由 scripts/verify-gen.mjs 逐段编译 + 跑样例校验。
 */

/* ---------- 公共工具 ---------- */
const rnd = {
  int(rand, lo, hi) { return lo + Math.floor(rand() * (hi - lo + 1)); },
  pick(rand, arr) { return arr[Math.floor(rand() * arr.length)]; },
  shuffle(rand, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
};
const joinNums = (a) => a.join(' ');

/* ============================================================
 * 1. 区间和（前缀和 / 树状数组 / 暴力）
 * ============================================================ */
const rangeSum = {
  family: 'rangeSum',
  stage: 'S5', difficulty: 2, tags: ['前缀和', '区间查询'],
  name: '区间和',
  params(rand) {
    const n = rnd.int(rand, 6, 9);
    const a = Array.from({ length: n }, () => rnd.int(rand, -20, 50));
    const q = rnd.int(rand, 3, 4);
    const queries = Array.from({ length: q }, () => {
      let l = rnd.int(rand, 1, n), r = rnd.int(rand, 1, n);
      if (l > r) [l, r] = [r, l];
      return [l, r];
    });
    return { n, a, queries };
  },
  title: (p) => `区间和查询（${p.n} 个数，${p.queries.length} 次询问）`,
  summary: '给定数组，多次询问区间 [l, r] 的和。',
  statement: (p) => `给你一个长度为 $n$ 的整数数组，再给你 $q$ 次询问，每次询问一个区间 $[l, r]$，要你输出 $a_l + a_{l+1} + \\cdots + a_r$ 的和。

注意区间下标从 1 开始，且保证 $l \\le r$。数字可能是负数，所以别用「清零」的方式判断答案。`,
  input: () => `第一行两个整数 $n, q$。
第二行 $n$ 个整数 $a_1 \\cdots a_n$。
接下来 $q$ 行，每行两个整数 $l, r$。`,
  output: () => '共 $q$ 行，每行一个整数，表示对应区间的和。',
  limits: () => '$1 \\le n, q \\le 10^5$，$|a_i| \\le 10^4$，$1 \\le l \\le r \\le n$',
  hint: () => '先花 O(n) 算前缀和，之后每次询问 O(1)——`sum[r] - sum[l-1]`。',
  samples(p) {
    const s = [0];
    for (let i = 0; i < p.n; i++) s.push(s[i] + p.a[i]);
    const out = p.queries.map(([l, r]) => s[r] - s[l - 1]);
    return [{
      in: `${p.n} ${p.queries.length}\n${joinNums(p.a)}\n${p.queries.map(([l, r]) => `${l} ${r}`).join('\n')}`,
      out: out.join('\n'),
      note: `前缀和 ${joinNums(s)}，第 1 次询问 [${p.queries[0][0]}, ${p.queries[0][1]}] = ${out[0]}`,
    }];
  },
  intro: '多次询问同一个数组的区间和，是最经典的「用空间换时间」：先把前缀和一次算好，之后每次询问都是两个前缀和相减。这题可以拿暴力拿到一半分，也可以顺手把树状数组学会——它是后面所有带修改的区间问题的基础。',
  approaches: (p) => [
    {
      name: '思路一：前缀和（正解，O(n + q)）',
      idea: `定义 $s_i = a_1 + a_2 + \\cdots + a_i$，其中 $s_0 = 0$。那么区间和 $a_l + \\cdots + a_r = s_r - s_{l-1}$，一次减法就出来了。

关键在于 $s$ 数组要开到 $n+1$，并且用 \`long long\`：$10^5$ 个数、每个 $10^4$，总和最大 $10^9$，已经超过 int 的安全范围（int 上限约 $2.1 \\times 10^9$，看着够，但只要题目把 $|a_i|$ 放到 $10^9$ 就炸）。养成「求和一律 long long」的习惯。

本题使用样例中的 ${p.n} 个数字时，前缀和数组是：${(() => { const s = [0]; for (let i = 0; i < p.n; i++) s.push(s[i] + p.a[i]); return joinNums(s); })()}。`,
      complexity: '预处理 O(n)，每次询问 O(1)；总时间 O(n + q)，空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
long long s[N];          // s[i] = a[1] + ... + a[i]

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        s[i] = s[i - 1] + x;      // 边读边算前缀和，省一个数组
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << s[r] - s[l - 1] << '\\n';
    }
    return 0;
}`,
    },
    {
      name: '思路二：树状数组（为「带修改」提前铺路）',
      idea: `树状数组用 \`lowbit\` 把数组切成块，\`query(i)\` 返回前 $i$ 项和，\`add(i, v)\` 在 $i$ 处加 $v$。它单次操作是 $O(\\log n)$，比前缀和慢一点，但**支持单点修改**——如果题目把「询问」换成「先改一个数再问」，前缀和就要重建，树状数组直接可用。

\`lowbit(x) = x & -x\` 取的是最低位的 1，例如 $12 = 1100_2$，\`lowbit(12) = 4\`。\`query\` 时每次减去 lowbit 往左上跳，\`add\` 时加上 lowbit 往右上跳。`,
      complexity: '建树 O(n log n)（也可以 O(n)），每次询问 O(log n)；总时间 O((n + q) log n)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
long long t[N];
int n, q;

void add(int i, long long v) {
    for (; i <= n; i += i & -i) t[i] += v;
}

long long query(int i) {          // 前 i 项和
    long long s = 0;
    for (; i > 0; i -= i & -i) s += t[i];
    return s;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        add(i, x);
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << query(r) - query(l - 1) << '\\n';
    }
    return 0;
}`,
    },
    {
      name: '思路三：暴力累加（先拿部分分，用来对拍）',
      idea: `每次询问老老实实从 $l$ 加到 $r$。$q$ 次询问、每次最多 $n$ 次加法，总复杂度 $O(nq) = 10^{10}$，一定超时（1 秒大约只能跑 $10^8$ 次简单操作）。

但这个版本必须会写：它是**对拍**的基准程序。写完前缀和之后，用随机小数据和这个暴力版对比，能抓出「减错 1」「数组没开够」这类错误。`,
      complexity: '时间 O(nq) 最坏，$10^5 \\times 10^5 = 10^{10}$，必超时；空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

int a[100005];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    while (q--) {
        int l, r;
        cin >> l >> r;
        long long s = 0;
        for (int i = l; i <= r; i++) s += a[i];
        cout << s << '\\n';
    }
    return 0;
}`,
    },
  ],
  pitfalls: [
    '前缀和数组要开到 n+1，且 `s[0] = 0`；询问 `[1, r]` 时要用 `s[r] - s[0]`，写成 `s[r] - s[l-1]` 才通用。',
    '求和用 long long。$10^5$ 个 $10^4$ 就是 $10^9$，再有负数或更大的值域就溢出。',
    '题目说长整型输出时别用 `%d` 打印 long long，要 `%lld` 或者直接 cout。',
    '树状数组的下标必须从 1 开始，`lowbit(0) = 0` 会导致死循环。'
  ],
  variants: '① 加单点修改：树状数组（思路二）。② 加区间修改 + 区间查询：两个树状数组或线段树。③ 求区间最大值：前缀和失效，要 ST 表或线段树。④ 询问改成「和等于 k 的子数组个数」：前缀和 + 哈希表。',
};

/* ============================================================
 * 2. 十进制转 k 进制
 * ============================================================ */
const baseConv = {
  family: 'baseConv',
  stage: 'S3', difficulty: 1, tags: ['进制', '字符串'],
  name: '进制转换',
  params(rand) {
    const k = rnd.pick(rand, [2, 8, 16]);
    const x = rnd.int(rand, 20, 5000);
    return { k, x };
  },
  title: (p) => `十进制转 ${p.k} 进制`,
  summary: '把十进制整数转换成 k 进制表示。',
  statement: (p) => `给你一个十进制非负整数 $x$，把它转换成 $k$ 进制（本题 $k = ${p.k}$）。

$k$ 进制下大于 9 的数字按惯例用大写字母表示：$10 \\to A$，$11 \\to B$，……，$15 \\to F$。所以 $k = 16$ 时会出现字母，$k = 2$ 和 $k = 8$ 时只有数字。

$x = 0$ 时输出 \`0\`。`,
  input: () => '一行两个整数 $x$ 和 $k$（$0 \\le x \\le 10^9$，$k \\in \\{2, 8, 16\\}$）。',
  output: () => '一行，$x$ 的 $k$ 进制表示，不含前导零。',
  limits: () => '$0 \\le x \\le 10^9$，$k \\in \\{2, 8, 16\\}$',
  hint: () => '除以 k 取余数，余数倒着排就是答案。余数 ≥ 10 时转成 A–F。',
  samples(p) {
    // JS 参考实现
    const conv = (x, k) => x.toString(k).toUpperCase();
    const mid = Math.floor(p.x / p.k);
    return [{
      in: `${p.x} ${p.k}`,
      out: conv(p.x, p.k),
      note: `${p.x} ÷ ${p.k} = ${mid} 余 ${p.x % p.k}，一路除到底再把余数倒过来`,
    }];
  },
  intro: '「十进制转 k 进制」只用得着一句话：除 k 取余，余数倒序。但它同时是理解「位权」和练习字符串处理的好题——十六进制还会把 10–15 变成字母，正好练一次字符映射。',
  approaches: (p) => [
    {
      name: '思路一：除 k 取余 + 倒序输出（标准做法）',
      idea: `以 $x = ${p.x}$、$k = ${p.k}$ 为例：每次做 \`x % k\` 拿到最低位，再把 \`x /= k\`，直到 $x$ 变成 0。拿到的余数是**从低位到高位**的，所以要存进数组里最后倒着输出（或者直接 \`reverse\`）。

余数可能是 $10 \\sim 15$，要映射成字母。最简单的做法是准备一个字符串 \`digits = "0123456789ABCDEF"\`，用 \`digits[r]\` 直接取字符，不用写 if 链。

$x = 0$ 是唯一的特殊情况：循环一次都不会进，此时要单独输出 \`0\`。`,
      complexity: '时间 O(log_k x)，最多 30 位；空间 O(log_k x) 存结果',
      code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long x, k;
    cin >> x >> k;
    if (x == 0) { cout << 0 << '\\n'; return 0; }
    const char* digits = "0123456789ABCDEF";
    string s;
    while (x > 0) {
        s += digits[x % k];     // 先拿到低位
        x /= k;
    }
    reverse(s.begin(), s.end()); // 低位在前，倒过来
    cout << s << '\\n';
    return 0;
}`,
    },
    {
      name: '思路二：递归（把「倒序」交给调用栈）',
      idea: `递归的天然特性就是「进去时先处理高位、出来时再输出」，正好免掉 reverse：

\`\`\`
void f(long long x, long long k) {
    if (x >= k) f(x / k, k);   // 先把高位全部打完
    cout << digits[x % k];     // 再输出自己这一位
}
\`\`\`

注意边界：只有当 $x \\ge k$ 时才继续递归，否则会无限递归（因为 \`0 / k == 0\`）。$x = 0$ 单独处理。`,
      complexity: '时间 O(log_k x)，空间 O(log_k x) 递归栈（最多 30 层，安全）',
      code: `#include <bits/stdc++.h>
using namespace std;

const char* digits = "0123456789ABCDEF";

void f(long long x, long long k) {
    if (x >= k) f(x / k, k);
    cout << digits[x % k];
}

int main() {
    long long x, k;
    cin >> x >> k;
    if (x == 0) { cout << 0 << '\\n'; return 0; }
    f(x, k);
    cout << '\\n';
    return 0;
}`,
    },
    {
      name: '思路三：位运算特例（k 是 2 的幂时更快）',
      idea: `当 $k = 2, 4, 8, 16$ 时，$k$ 都是 2 的幂，此时「除以 $k$」等于「右移 $\\log_2 k$ 位」，「模 $k$」等于「与 $k-1$ 按位与」。所以在 $k = 2$ 时可以直接用位运算取每一位，$k = 8$ 时一次取 3 位、$k = 16$ 时一次取 4 位。

这个技巧的实战价值在于：位运算比除法快，处理 $10^5$ 个数字的批量转换时差异明显。但它只在 $k$ 是 2 的幂时成立，$k = 10$ 就不行了，所以属于「知道就好，别乱套」的优化。`,
      complexity: '时间 O(log_2 x / log_2 k)，常数比除法版小；空间 O(1)',
      code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long x, k;
    cin >> x >> k;
    if (x == 0) { cout << 0 << '\\n'; return 0; }
    int shift = 0;                 // k = 2^shift
    while ((1LL << shift) < k) shift++;
    int mask = (1 << shift) - 1;   // k - 1
    const char* digits = "0123456789ABCDEF";
    string s;
    while (x > 0) {
        s += digits[x & mask];     // 取低 shift 位
        x >>= shift;
    }
    reverse(s.begin(), s.end());
    cout << s << '\\n';
    return 0;
}`,
    },
  ],
  pitfalls: [
    'x = 0 要单独输出 `0`，否则循环一次都不执行，输出空行。',
    '余数 ≥ 10 必须转字母，直接 `cout << r` 会输出 10、11 这样的数字，和十六进制规范不符（也通不过评测）。',
    '用 `int` 存 x 在本题目范围没问题，但题目若给到 10^18 就要 long long——养成习惯。',
    '递归版必须写 `if (x >= k)`，写成 `if (x > 0)` 会无限递归。'
  ],
  variants: '① 反过来：给 k 进制字符串求十进制（按位权累加）。② 任意进制互转：先转十进制再转目标进制。③ 判断回文：转成 k 进制后判断是否回文。④ 大数版：x 有 1000 位，要用字符串模拟除法。',
};

/* ============================================================
 * 3. 网格最短路（0 可走，1 是墙）
 * ============================================================ */
const gridPath = {
  family: 'gridPath',
  stage: 'S9', difficulty: 2, tags: ['BFS', '网格', '最短路'],
  name: '网格最短路',
  params(rand) {
    const n = rnd.int(rand, 4, 6), m = rnd.int(rand, 4, 6);
    const g = Array.from({ length: n }, () => Array.from({ length: m }, () => (rand() < 0.25 ? 1 : 0)));
    g[0][0] = 0; g[n - 1][m - 1] = 0;
    return { n, m, g };
  },
  title: (p) => `${p.n}×${p.m} 迷宫最短路`,
  summary: '0 可走 1 是墙，四方向移动，求左上到右下最少步数。',
  statement: (p) => `有一个 $n \\times m$ 的迷宫，\`0\` 表示可以走，\`1\` 表示墙。你从左上角 $(1,1)$ 出发，每一步可以上下左右走一格，不能穿墙，也不能走出边界。问走到右下角 $(n,m)$ 最少需要几步？走不到输出 \`-1\`。

注意：题目说的「步数」是移动次数，起点不算一步。起点和终点保证是 \`0\`。`,
  input: () => `第一行两个整数 $n, m$。
接下来 $n$ 行，每行一个长度为 $m$ 的 01 串，字符之间没有空格。`,
  output: () => '一行一个整数，表示最少步数；无法到达输出 -1。',
  limits: () => '$1 \\le n, m \\le 1000$，迷宫不超过 $10^6$ 个格子',
  hint: () => 'BFS 一层一层往外扩，第一次到达终点时的层数就是最短路。',
  samples(p) {
    // JS 参考实现：BFS
    const { n, m, g } = p;
    const d = Array.from({ length: n }, () => Array(m).fill(-1));
    d[0][0] = 0;
    const q = [[0, 0]];
    const dx = [1, -1, 0, 0], dy = [0, 0, 1, -1];
    for (let h = 0; h < q.length; h++) {
      const [x, y] = q[h];
      for (let k = 0; k < 4; k++) {
        const nx = x + dx[k], ny = y + dy[k];
        if (nx >= 0 && nx < n && ny >= 0 && ny < m && g[nx][ny] === 0 && d[nx][ny] === -1) {
          d[nx][ny] = d[x][y] + 1;
          q.push([nx, ny]);
        }
      }
    }
    return [{
      in: `${n} ${m}\n${g.map((row) => row.join('')).join('\n')}`,
      out: String(d[n - 1][m - 1]),
      note: d[n - 1][m - 1] === -1 ? '终点被墙围死，输出 -1' : `最短需要 ${d[n - 1][m - 1]} 步`,
    }];
  },
  intro: '网格迷宫是 BFS 的第一个真实场景：所有边的长度都是 1，所以「第一次到达某格」的步数就是最短路。这题的重点不是 BFS 怎么写，而是「什么时候标记访问」「队列里存什么」这些细节——它们决定了你能不能过 $10^6$ 的数据。',
  approaches: (p) => [
    {
      name: '思路一：BFS + dist 数组（正解）',
      idea: `队列里存坐标，\`dist\` 初始化为 $-1$ 表示没走到。起点 \`dist = 0\` 入队；每次取队头，四方向扩展，没访问过且不是墙的就 \`dist = dist[u] + 1\` 并压队。

三个细节决定成败：

1. **入队就标记**。如果等出队再标记，同一格会被 4 个邻居重复压入，队列长度指数膨胀。
2. **边界检查写在访问检查之前**，用短路求值避免越界读取：\`nx >= 0 && nx < n && ...\`。
3. 终点第一次被访问时就能直接返回，因为 BFS 保证层数单调不减——这是个小优化，但能把「能不能过」变成「过得轻松」。`,
      complexity: '时间 O(nm)，每个格子入队出队各一次；空间 O(nm) 存 dist 与队列',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 1005;
char g[N][N];
int d[N][N];
int dx[4] = {1, -1, 0, 0};
int dy[4] = {0, 0, 1, -1};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < n; i++) cin >> g[i];
    memset(d, -1, sizeof d);
    queue<pair<int, int>> q;
    d[0][0] = 0;
    q.push({0, 0});
    while (!q.empty()) {
        auto [x, y] = q.front(); q.pop();
        for (int k = 0; k < 4; k++) {
            int nx = x + dx[k], ny = y + dy[k];
            if (nx < 0 || nx >= n || ny < 0 || ny >= m) continue;
            if (g[nx][ny] == '1' || d[nx][ny] != -1) continue;
            d[nx][ny] = d[x][y] + 1;
            q.push({nx, ny});
        }
    }
    cout << d[n - 1][m - 1] << '\\n';
    return 0;
}`,
    },
    {
      name: '思路二：数组模拟队列（省掉 STL 开销）',
      idea: `BFS 的队列长度最多是格子数，所以可以开一个静态数组当队列，用两个指针 \`head\` / \`tail\` 控制，避免 \`std::queue\` 的节点分配开销。

这个写法在 $10^6$ 规模下能省 10–20% 时间，而且**可以直接把「层」当队列的一个维度**：用 \`dist\` 的层数区分即可，不用真的做两层循环。竞赛里如果撞到卡常的题，换成数组队列是性价比最高的一招。`,
      complexity: '时间 O(nm)，常数更小；空间 O(nm)（队列数组 + dist）',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 1005;
char g[N][N];
int d[N][N];
int qx[N * N], qy[N * N];      // 手写队列，最多存 nm 个格子

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < n; i++) cin >> g[i];
    memset(d, -1, sizeof d);
    int head = 0, tail = 0;
    qx[tail] = 0; qy[tail] = 0; tail++;
    d[0][0] = 0;
    int dx[4] = {1, -1, 0, 0}, dy[4] = {0, 0, 1, -1};
    while (head < tail) {
        int x = qx[head], y = qy[head];
        head++;
        for (int k = 0; k < 4; k++) {
            int nx = x + dx[k], ny = y + dy[k];
            if (nx < 0 || nx >= n || ny < 0 || ny >= m) continue;
            if (g[nx][ny] == '1' || d[nx][ny] != -1) continue;
            d[nx][ny] = d[x][y] + 1;
            qx[tail] = nx; qy[tail] = ny; tail++;
        }
    }
    cout << d[n - 1][m - 1] << '\\n';
    return 0;
}`,
    },
    {
      name: '思路三：BFS 记录路径（顺带学会「怎么把路走回来」）',
      idea: `最短路只问「几步」，但很多题会接着问「怎么走」。做法是多开一个 \`pre\` 数组，记录每个格子是从哪个格子走过来的（用编号 \`x * m + y\` 存），BFS 结束后从终点倒着回溯到起点，再把路径翻转。

注意：**BFS 的 \`pre\` 记录的是「最短路树上的父亲」**，所以回溯出来的路径一定是最短的。这个技巧在「输出字典序最小的最短路」题里还会升级成「按方向顺序入队」。`,
      complexity: '时间 O(nm)，回溯 O(nm)；空间 O(nm) 多存一个 pre',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 1005;
char g[N][N];
int d[N][N], pre[N][N];
int dx[4] = {1, -1, 0, 0};
int dy[4] = {0, 0, 1, -1};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < n; i++) cin >> g[i];
    memset(d, -1, sizeof d);
    memset(pre, -1, sizeof pre);
    queue<pair<int, int>> q;
    d[0][0] = 0;
    q.push({0, 0});
    while (!q.empty()) {
        auto [x, y] = q.front(); q.pop();
        for (int k = 0; k < 4; k++) {
            int nx = x + dx[k], ny = y + dy[k];
            if (nx < 0 || nx >= n || ny < 0 || ny >= m) continue;
            if (g[nx][ny] == '1' || d[nx][ny] != -1) continue;
            d[nx][ny] = d[x][y] + 1;
            pre[nx][ny] = x * m + y;        // 记下父亲
            q.push({nx, ny});
        }
    }
    if (d[n - 1][m - 1] == -1) { cout << -1 << '\\n'; return 0; }
    cout << d[n - 1][m - 1] << '\\n';
    // 回溯路径（本题只输出步数，这里演示怎么走回来）
    vector<pair<int, int>> path;
    int x = n - 1, y = m - 1;
    while (x != 0 || y != 0) {
        path.push_back({x, y});
        int p = pre[x][y];
        x = p / m; y = p % m;
    }
    path.push_back({0, 0});
    reverse(path.begin(), path.end());
    for (auto [px, py] : path) cerr << '(' << px << ',' << py << ") ";
    cerr << '\\n';
    return 0;
}`,
    },
  ],
  pitfalls: [
    '入队时才标记访问，别等出队——否则同一格会被反复压入，10⁶ 数据直接 MLE。',
    '边界判断要用短路 && 顺序：`nx >= 0 && nx < n && ...`，先判断范围再访问数组。',
    '读地图用 `cin >> g[i]`（字符数组一行一个串），不要用 `cin >> int`，那样 `0101` 会被当成一个数。',
    '起点就是终点（n = m = 1）时答案是 0，别输出 -1。',
    '算步数时起点 `dist = 0`，终点直接取 `dist` 即可；写成「每次 +1 包括起点」会整体多 1。'
  ],
  variants: '① 八方向移动：方向数组换成 8 个。② 边权 0/1（走平地 0、走草地 1）：用 0-1 BFS。③ 求路径条数：BFS 时把 dist 相同的方案数累加（注意取模）。④ 输出字典序最小路径：按「下、左、右、上」顺序入队。',
};

/* ============================================================
 * 4. 质数个数（筛法）
 * ============================================================ */
const primeCount = {
  family: 'primeCount',
  stage: 'S7', difficulty: 2, tags: ['质数', '筛法', '数论'],
  name: '质数个数',
  params(rand) {
    const n = rnd.int(rand, 30, 200);
    return { n };
  },
  title: (p) => `1 到 ${p.n} 有几个质数`,
  summary: '统计 1 到 n 之间质数的个数。',
  statement: (p) => `给你一个正整数 $n$，请你统计 $1$ 到 $n$ 之间（含 $1$ 和 $n$）有多少个质数。

质数是指大于 $1$ 且只能被 $1$ 和它本身整除的整数。$1$ 不是质数，$2$ 是唯一的偶质数。`,
  input: () => '一行一个整数 $n$。',
  output: () => '一行一个整数，表示 $1 \\sim n$ 中质数的个数。',
  limits: () => '$1 \\le n \\le 10^7$',
  hint: () => '埃氏筛：把每个质数的倍数都划掉，剩下的就是质数。',
  samples(p) {
    const { n } = p;
    const isP = new Uint8Array(n + 1).fill(1);
    if (n >= 0) isP[0] = 0;
    if (n >= 1) isP[1] = 0;
    for (let i = 2; i * i <= n; i++) if (isP[i]) for (let j = i * i; j <= n; j += i) isP[j] = 0;
    let c = 0;
    for (let i = 2; i <= n; i++) c += isP[i];
    const list = [];
    for (let i = 2; i <= n && list.length < 12; i++) if (isP[i]) list.push(i);
    return [{
      in: String(n),
      out: String(c),
      note: `质数是 ${list.join('、')}${c > 12 ? ' ……' : ''}，共 ${c} 个`,
    }];
  },
  intro: '数质数是数论的入门题，也是「用空间换时间」的第二个经典案例：一个一个判质数要 $O(n\\sqrt n)$，筛法直接降到 $O(n \\log \\log n)$。学会筛法之后，约数个数、欧拉函数、莫比乌斯函数都是同一个套路的延伸。',
  approaches: (p) => [
    {
      name: '思路一：埃氏筛（最好写，$O(n \\log \\log n)$）',
      idea: `开一个布尔数组 \`isPrime\`，先全部当成质数，然后从 2 开始：遇到一个质数 $i$，就把 $i^2, i^2+i, i^2+2i, \\ldots$ 全部标记成合数。

两个关键点：

1. **从 $i^2$ 开始划**，不是从 $2i$ 开始。因为 $2i, 3i, \\ldots, (i-1)i$ 早就被更小的质数划掉了，从 $i^2$ 开始才不重复劳动。
2. **外层只需要枚举到 $\\sqrt n$**。$i > \\sqrt n$ 时 $i^2 > n$，内层一次都不会执行。

对 $n = ${p.n}$ 这种规模，筛法几乎是瞬间完成的。`,
      complexity: '时间 O(n log log n)，空间 O(n)，n = 10⁷ 时约 10MB',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 10000005;
bool isP[N];      // 全局数组默认是 false

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    if (n < 2) { cout << 0 << '\\n'; return 0; }
    fill(isP, isP + n + 1, true);
    isP[0] = isP[1] = false;
    for (long long i = 2; i * i <= n; i++)
        if (isP[i])
            for (long long j = i * i; j <= n; j += i) isP[j] = false;
    int cnt = 0;
    for (int i = 2; i <= n; i++) if (isP[i]) cnt++;
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路二：线性筛（每个合数只被划一次，$O(n)$）',
      idea: `埃氏筛的缺点是同一个合数会被多个质数划掉（比如 30 被 2、3、5 各划一次）。线性筛保证「每个合数只被它最小的质因子划掉一次」，因此严格 $O(n)$。

写法：维护一个质数表 \`primes\`，对每个 $i$，枚举表中质数 $p$，把 $i \\cdot p$ 标记为合数；一旦 $p$ 整除 $i$ 就 break——这一步是保证线性的关键，因为再往上乘会让 $i \\cdot p$ 的最小质因子不是 $p$。

$n = 10^7$ 时线性筛比埃氏筛快大约 2–3 倍，但常数更大、代码更容易写错。**考试时优先埃氏筛**，除非数据卡到 $10^8$。`,
      complexity: '时间 O(n)，空间 O(n)；每个合数恰好被访问一次',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 10000005;
int primes[N], cnt;
bool notP[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    for (int i = 2; i <= n; i++) {
        if (!notP[i]) primes[cnt++] = i;
        for (int j = 0; j < cnt && 1LL * i * primes[j] <= n; j++) {
            notP[i * primes[j]] = true;
            if (i % primes[j] == 0) break;     // 保证每个合数只被最小质因子筛掉
        }
    }
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路三：逐个判质数（试除法，$O(n\\sqrt n)$，用来对拍）',
      idea: `对每个 $i$，从 2 试到 $\\sqrt i$，看有没有因子。判断一个数 $i$ 是 $O(\\sqrt i)$，总复杂度约 $O(n\\sqrt n)$。

$n = 10^7$ 时这大约是 $3 \\times 10^{10}$ 次运算，必然超时；但它只有 8 行，**用来验证筛法对不对**非常方便：小范围（$n \\le 10000$）跑一遍两个版本对比即可。

顺便记一个结论：判断质数只需要试到 $\\sqrt i$，因为如果 $i = a \\times b$ 且 $a \\le b$，那么 $a \\le \\sqrt i$。`,
      complexity: '时间 O(n√n)，n = 10⁷ 时必超时；空间 O(1)',
      code: `#include <bits/stdc++.h>
using namespace std;

bool isPrime(int x) {
    if (x < 2) return false;
    for (long long d = 2; d * d <= x; d++)
        if (x % d == 0) return false;
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int cnt = 0;
    for (int i = 2; i <= n; i++) if (isPrime(i)) cnt++;
    cout << cnt << '\\n';
    return 0;
}`,
    },
  ],
  pitfalls: [
    '1 不是质数，`isP[1]` 必须置 false；循环从 2 开始统计。',
    '筛法内层用 long long 或判断 `j <= n`，`i * i` 在 i 接近 46341 时 int 会溢出（10⁷ 范围内 i 最大 3162，安全，但换成 10⁹ 就炸）。',
    '埃氏筛从 `i * i` 开始划，不是 `2 * i`；写成 2i 虽然结果也对，但会慢一倍。',
    '布尔数组开到 10⁷ 用 `bool` 是 10MB，用 `int` 就是 40MB，内存紧张时要用 `bool` 或 `char`。',
    '线性筛里 `if (i % primes[j] == 0) break;` 漏写就不会 break，复杂度退化成 O(n log n) 甚至更差。'
  ],
  variants: '① 求第 k 个质数：筛完直接取。② 求区间 [L, R] 的质数（R 到 10⁹）：先筛 $\sqrt R$ 内的质数，再用它们标记区间。③ 求每个数的最小质因子：线性筛改一行。④ 求约数个数 / 欧拉函数：线性筛的同时递推。',
};

/* ============================================================
 * 5. 最大子段和
 * ============================================================ */
const maxSubarray = {
  family: 'maxSubarray',
  stage: 'S6', difficulty: 2, tags: ['动态规划', '贪心', '分治'],
  name: '最大子段和',
  params(rand) {
    const n = rnd.int(rand, 6, 9);
    const a = Array.from({ length: n }, () => rnd.int(rand, -15, 25));
    return { n, a };
  },
  title: (p) => `最大子段和（${p.n} 个数）`,
  summary: '求和最大的连续子段。',
  statement: (p) => `给你一个长度为 $n$ 的整数数组（可能全是负数），请你找出一个**连续**的子段，使它的和最大，输出这个最大和。

子段至少要包含一个数。如果所有数都是负数，答案就是最大的那个负数。`,
  input: () => `第一行一个整数 $n$。
第二行 $n$ 个整数 $a_1 \\cdots a_n$。`,
  output: () => '一行一个整数，表示最大子段和。',
  limits: () => '$1 \\le n \\le 10^6$，$|a_i| \\le 10^4$',
  hint: () => 'O(n) 做法：如果「以 i 结尾的最大和」是负数，就从 i 重新开始。',
  samples(p) {
    let best = -Infinity, cur = 0;
    let bl = 0, br = 0, start = 0;
    for (let i = 0; i < p.n; i++) {
      cur += p.a[i];
      if (cur > best) { best = cur; bl = start; br = i; }
      if (cur < 0) { cur = 0; start = i + 1; }
    }
    return [{
      in: `${p.n}\n${joinNums(p.a)}`,
      out: String(best),
      note: `取子段 ${bl + 1}..${br + 1}（${p.a.slice(bl, br + 1).join(' + ')}）= ${best}`,
    }];
  },
  intro: '最大子段和是动态规划的入门第一题，也是「贪心也能过」的少数题之一。它的核心只有一句：如果以 $i-1$ 结尾的最优和是负的，那它对新的一段只有坏处，不如从 $i$ 重新开始。',
  approaches: (p) => [
    {
      name: '思路一：Kadane 算法（一步步推出来，$O(n)$）',
      idea: `记 $f_i$ 为「以第 $i$ 个数结尾的最大子段和」。那么 $f_i = \\max(a_i,\\ f_{i-1} + a_i)$：要么接上前面的，要么从自己重新开始。

答案就是所有 $f_i$ 的最大值——注意不能只取 $f_n$，因为最大子段不一定在末尾结束。

以本题样例为例：${(() => {
        const a = p.a; let cur = 0; const fs = [];
        for (let i = 0; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); fs.push(cur); }
        return `f = ${joinNums(fs)}，最大 ${Math.max(...fs)}`;
      })()}。

边界：全是负数时，$f_i$ 全部是负数，取最大值依然正确（所以初始 best 要设成 LLONG_MIN 或 a[0]，不能设 0）。`,
      complexity: '时间 O(n)，一次扫描；空间 O(1)（滚动变量，不需要数组）',
      code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long cur = 0, best = LLONG_MIN;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        cur = max(x, cur + x);     // 接上前面，或者从自己重开
        best = max(best, cur);
    }
    cout << best << '\\n';
    return 0;
}`,
    },
    {
      name: '思路二：前缀和 + 最小前缀（另一种思想，同样 $O(n)$）',
      idea: `区间和 $[l, r] = s_r - s_{l-1}$。要让这个差最大，就是在扫到 $r$ 时，让 $s_{l-1}$ 尽量小。所以在线扫一遍，维护「到目前为止最小的前缀和」，用当前前缀和减它。

这个思路的价值在于：它把「最大子段和」变成了「最大差值」问题（类似股票买卖的最佳时机），换一个角度看同一道题。`,
      complexity: '时间 O(n)，空间 O(1)（可以边读边算）',
      code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long s = 0, minPre = 0, best = LLONG_MIN;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        s += x;                       // 当前前缀和
        best = max(best, s - minPre); // 减去最小的历史前缀
        minPre = min(minPre, s);      // 更新最小前缀（含 s = 0 的初值，对应从头开始）
    }
    cout << best << '\\n';
    return 0;
}`,
    },
    {
      name: '思路三：分治（$O(n\\log n)$，理解「最大子段在左 / 在右 / 跨中点」）',
      idea: `把数组从中间切开，最大子段只有三种可能：整段在左边、整段在右边、跨越中点。

- 左边、右边递归求解；
- 跨中点的情况：从 $mid$ 往左累加求最大后缀、往右累加求最大前缀，两者相加。

这个算法比 Kadane 慢，但它是**线段树维护最大子段和**的基础——如果题目加上「单点修改 + 全局查询」，只有分治/线段树能做。`,
      complexity: '时间 O(n log n)；空间 O(log n) 递归栈',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 1000005;
int a[N];

long long solve(int l, int r) {
    if (l == r) return a[l];
    int mid = (l + r) / 2;
    long long L = solve(l, mid), R = solve(mid + 1, r);
    long long s = 0, lbest = LLONG_MIN;
    for (int i = mid; i >= l; i--) { s += a[i]; lbest = max(lbest, s); }
    s = 0;
    long long rbest = LLONG_MIN;
    for (int i = mid + 1; i <= r; i++) { s += a[i]; rbest = max(rbest, s); }
    return max(max(L, R), lbest + rbest);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> a[i];
    cout << solve(1, n) << '\\n';
    return 0;
}`,
    },
  ],
  pitfalls: [
    'best 初始化成 0 会错：全负数时正确答案是最大负数，0 会把答案顶掉。用 LLONG_MIN 或 a[0]。',
    'Kadane 里 `cur = max(x, cur + x)`，不要写成 `cur = max(cur, cur + x)`（那样 cur 永远不下降）。',
    '分治版求「跨中点」时，两边都必须**至少取一个元素**，所以 lbest/rbest 初始化成极小值而不是 0。',
    '和可能超过 int：n = 10⁶、每个 10⁴，总和 10¹⁰，必须 long long。'
  ],
  variants: '① 输出子段的起止下标（Kadane 里记录 start）。② 子段长度至少为 k：前缀和 + 单调队列。③ 最大子段积：要同时维护最大最小（负数翻转）。④ 子段和不超过 k 的最大值：前缀和 + 二分/树状数组。',
};

const FAMILIES_A = [rangeSum, baseConv, gridPath, primeCount, maxSubarray];

    return { rnd, FAMILIES_A };
  })();
  var MOD1 = (function (rnd) {
/* ===== families-b.mjs ===== */
/**
 * 自动题库 · 题族 B（连通块 / 差分区间加 / 二分查找 / 元音统计 / 会议安排）
 * 说明文本一律用中文引号「」标注标识符，避免与模板字符串冲突。
 */


const joinNums = (a) => a.join(' ');

/* ============================================================
 * 6. 连通块个数（并查集 / DFS / BFS）
 * ============================================================ */
const unionCount = {
  family: 'unionCount',
  stage: 'S10', difficulty: 2, tags: ['并查集', '连通块', '图'],
  name: '连通块计数',
  params(rand) {
    const n = rnd.int(rand, 5, 7);
    const m = rnd.int(rand, 2, 5);
    const edges = [];
    for (let i = 0; i < m; i++) {
      const u = rnd.int(rand, 1, n), v = rnd.int(rand, 1, n);
      if (u !== v) edges.push([u, v]);
    }
    return { n, m: edges.length, edges };
  },
  title: (p) => `${p.n} 个点 ${p.m} 条边有几个连通块`,
  summary: '无向图求连通块个数。',
  statement: (p) => `有 $n$ 个点和 $m$ 条无向边，点编号 $1 \\sim n$。如果两个点之间可以通过若干条边互相到达，就说它们属于同一个连通块。问这张图一共有多少个连通块？

孤立的点自己也算一个连通块。图中没有自环，可能有重边（同一对点之间给多次），重边不影响答案。`,
  input: () => `第一行两个整数 $n, m$。
接下来 $m$ 行，每行两个整数 $u, v$，表示 $u$ 和 $v$ 之间有一条无向边。`,
  output: () => '一行一个整数，表示连通块个数。',
  limits: () => '$1 \\le n \\le 10^5$，$0 \\le m \\le 10^5$',
  hint: () => '每成功合并一次，连通块数就少 1。初始时有 n 个连通块。',
  samples(p) {
    const fa = Array.from({ length: p.n + 1 }, (_, i) => i);
    const find = (x) => (fa[x] === x ? x : (fa[x] = find(fa[x])));
    let cnt = p.n;
    for (const [u, v] of p.edges) {
      const a = find(u), b = find(v);
      if (a !== b) { fa[a] = b; cnt--; }
    }
    return [{
      in: `${p.n} ${p.m}\n${p.edges.map(([u, v]) => `${u} ${v}`).join('\n')}`.trimEnd(),
      out: String(cnt),
      note: `初始 ${p.n} 个块，成功合并 ${p.n - cnt} 次，剩 ${cnt} 个`,
    }];
  },
  intro: '连通块是并查集最直白的应用场景：一开始每人一个组，每来一条边就把两组并成一个，组数减一。这题的关键是「不要重复计数」——同一组的两个点再连一条边，组数不变。',
  approaches: (p) => [
    {
      name: '思路一：并查集（正解，在线可加边）',
      idea: `初始 fa[i] = i，连通块数 cnt = n。每读一条边 (u,v)，如果 find(u) != find(v)，说明这条边把两个不同的块连了起来，合并并 cnt--；否则这条边在同一个块内部，是「多余的边」，不改变答案。

注意 cnt 要在**成功合并时**才减，不能在读边时无脑减——这是本题最常见的错误。

带路径压缩后，十万条边几乎瞬间完成。`,
      complexity: '时间 O((n + m)α(n))，近似线性；空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int fa[N];

int find(int x) { return fa[x] == x ? x : fa[x] = find(fa[x]); }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 1; i <= n; i++) fa[i] = i;
    int cnt = n;                 // 一开始每人一个块
    while (m--) {
        int u, v;
        cin >> u >> v;
        int a = find(u), b = find(v);
        if (a != b) {            // 只有在不同块时才真的合并
            fa[a] = b;
            cnt--;
        }
    }
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路二：DFS 染色（离线，适合稀疏图）',
      idea: `建邻接表，开一个 vis 数组。从每个没访问过的点出发做一次 DFS，把能走到的点全部标记，这一次就把一个连通块走完了，答案加一。

写法上要注意：DFS 的递归深度最多等于点数，十万个点的单链会让系统栈溢出，所以要么开大栈（评测环境不可控），要么用显式栈。这题用递归没问题，但作为习惯，**图上的 DFS 优先用显式栈**。`,
      complexity: '时间 O(n + m)；空间 O(n + m)，递归版有爆栈风险',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
vector<int> adj[N];
bool vis[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    int cnt = 0;
    vector<int> st;
    for (int s = 1; s <= n; s++) {
        if (vis[s]) continue;
        cnt++;
        st.clear();
        st.push_back(s);
        vis[s] = true;
        while (!st.empty()) {
            int u = st.back(); st.pop_back();
            for (int v : adj[u])
                if (!vis[v]) { vis[v] = true; st.push_back(v); }
        }
    }
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路三：BFS 逐层扩展（顺带能求每个块的大小）',
      idea: `BFS 和 DFS 的连通性判断完全等价，但 BFS 更容易顺手统计信息：每弹出一个点就让 size 加一，一次 BFS 结束就拿到这个连通块的节点数。

如果题目接着问「最大连通块有几个点」，在这个框架里加一行 ans = max(ans, size) 就行，不用改结构。`,
      complexity: '时间 O(n + m)；空间 O(n + m)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
vector<int> adj[N];
bool vis[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    int cnt = 0, maxSize = 0;
    queue<int> q;
    for (int s = 1; s <= n; s++) {
        if (vis[s]) continue;
        cnt++;
        int size = 0;
        vis[s] = true;
        q.push(s);
        while (!q.empty()) {
            int u = q.front(); q.pop();
            size++;
            for (int v : adj[u])
                if (!vis[v]) { vis[v] = true; q.push(v); }
        }
        maxSize = max(maxSize, size);
    }
    cout << cnt << '\\n';       // 题目只要块数
    cerr << "max block " << maxSize << '\\n';
    return 0;
}`,
    },
  ],
  pitfalls: [
    'cnt 只在「两个点本来不同块」时减 1；无脑每读一条边减 1 会把重边算成新合并。',
    '并查集初始化要 fa[i] = i 到 n 全部赋上，漏掉第 n 个就少算一个块。',
    'DFS 递归在十万个点的链上会爆栈，用显式栈或 BFS。',
    'n = 1 且 m = 0 时答案是 1（孤立点算一个块），别输出 0。'
  ],
  variants: '① 问最大连通块的大小（BFS 版加一行）。② 动态加边、在线询问块数（并查集天然支持）。③ 问删掉某条边后块数变化（删边困难，要离线倒序加边）。④ 二分图判定（BFS 染色，顺便判冲突）。',
};

/* ============================================================
 * 7. 区间加 + 最终数组（差分）
 * ============================================================ */
const diffArray = {
  family: 'diffArray',
  stage: 'S5', difficulty: 2, tags: ['差分', '区间修改'],
  name: '区间加',
  params(rand) {
    const n = rnd.int(rand, 5, 7);
    const m = rnd.int(rand, 3, 4);
    const ops = Array.from({ length: m }, () => {
      let l = rnd.int(rand, 1, n), r = rnd.int(rand, 1, n);
      if (l > r) [l, r] = [r, l];
      return [l, r, rnd.int(rand, -5, 9)];
    });
    return { n, m, ops };
  },
  title: (p) => `${p.n} 个数的 ${p.m} 次区间加`,
  summary: '多次区间加，最后输出整个数组。',
  statement: (p) => `有一个长度为 $n$ 的数组，一开始全是 $0$。接下来有 $m$ 次操作，每次把区间 $[l, r]$ 里的每个数都加上 $v$（$v$ 可以是负数）。所有操作做完后，请输出整个数组。`,
  input: () => `第一行两个整数 $n, m$。
接下来 $m$ 行，每行三个整数 $l, r, v$。`,
  output: () => '一行 $n$ 个整数，表示最终的数组。',
  limits: () => '$1 \\le n, m \\le 10^6$，$|v| \\le 10^4$',
  hint: () => '差分：d[l] += v，d[r+1] -= v，最后一次前缀和还原。',
  samples(p) {
    const d = new Array(p.n + 2).fill(0);
    for (const [l, r, v] of p.ops) { d[l] += v; d[r + 1] -= v; }
    const a = [];
    let cur = 0;
    for (let i = 1; i <= p.n; i++) { cur += d[i]; a.push(cur); }
    return [{
      in: `${p.n} ${p.m}\n${p.ops.map(([l, r, v]) => `${l} ${r} ${v}`).join('\n')}`,
      out: joinNums(a),
      note: `差分数组 ${joinNums(d.slice(1, p.n + 1))}，前缀和还原成最终数组`,
    }];
  },
  intro: '区间加、最后统一输出——这是差分的标准场景。把「一段一起加 v」变成「两个点各改一次」，$O(n)$ 一次操作降到 $O(1)$，最后花 $O(n)$ 还原，总量从 $O(nm)$ 降到 $O(n + m)$。',
  approaches: (p) => [
    {
      name: '思路一：差分数组（正解，$O(n + m)$）',
      idea: `定义差分数组 $d_i = a_i - a_{i-1}$。给 $[l, r]$ 全部加 $v$，等价于 $d_l \\mathrel{+}= v$、$d_{r+1} \\mathrel{-}= v$——中间这些差都没变，因为相邻元素的差抵消了。

所有操作做完后，做一次前缀和就还原出 $a$：$a_i = d_1 + d_2 + \\cdots + d_i$。

注意 d 要开到 n+2，因为 r = n 时会写 d[n+1]（这个位置不参与还原，但不能越界）。`,
      complexity: '时间 O(n + m)，每次操作 O(1)；空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 1000005;
long long d[N + 2];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    while (m--) {
        int l, r;
        long long v;
        cin >> l >> r >> v;
        d[l] += v;
        d[r + 1] -= v;          // r+1 处抵消
    }
    long long cur = 0;
    for (int i = 1; i <= n; i++) {
        cur += d[i];            // 前缀和还原
        cout << cur << (i == n ? '\\n' : ' ');
    }
    return 0;
}`,
    },
    {
      name: '思路二：暴力模拟（$O(nm)$，验证用）',
      idea: `每次操作老老实实从 l 循环到 r 加上 v。n 和 m 都是百万级时是 $10^{12}$ 次加法，必然超时，但代码 6 行，非常适合在本地对拍。

写对拍脚本时：随机生成小数据（n 不超过 20，m 不超过 10），两版程序一起跑，比对输出。这是找出「r+1 越界」「v 没开 long long」这类错误的唯一可靠办法。`,
      complexity: '时间 O(nm)，最坏 10¹² 次，必超时；空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

long long a[1000005];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    while (m--) {
        int l, r;
        long long v;
        cin >> l >> r >> v;
        for (int i = l; i <= r; i++) a[i] += v;
    }
    for (int i = 1; i <= n; i++) cout << a[i] << (i == n ? '\\n' : ' ');
    return 0;
}`,
    },
    {
      name: '思路三：差分 + 树状数组（要边改边查时用它）',
      idea: `如果题目改成「每次操作之后立刻询问某个位置的值」，差分数组就要每次重新前缀和，又回到 O(nm)。此时用树状数组维护差分：区间加变成两次单点修改，单点查询变成前缀和查询，两个操作都是 $O(\\log n)$。

这就是「树状数组维护差分」的经典用法，也是「区间加 + 单点查」的标准答案。再进一步（区间加 + 区间查）需要两个树状数组，属于提高组内容。`,
      complexity: '时间 O((n + m) log n)；空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 1000005;
long long t[N];
int n, m;

void add(int i, long long v) { for (; i <= n + 1; i += i & -i) t[i] += v; }
long long sum(int i) { long long s = 0; for (; i > 0; i -= i & -i) s += t[i]; return s; }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    while (m--) {
        int l, r;
        long long v;
        cin >> l >> r >> v;
        add(l, v);
        add(r + 1, -v);
    }
    for (int i = 1; i <= n; i++) cout << sum(i) << (i == n ? '\\n' : ' ');
    return 0;
}`,
    },
  ],
  pitfalls: [
    '差分数组要开到 n+2，d[r+1] -= v 在 r = n 时会写到第 n+1 位。',
    'v 用 long long：多次操作累加可能超过 int。',
    '最后输出时用 cur += d[i] 从头累加，不要直接输出 d[i]。',
    '差分只适合「先改后查」；如果边改边查，要用树状数组（思路三）。'
  ],
  variants: '① 区间加、区间查最大值：线段树懒标记。② 二维差分：矩形加、最后输出矩阵。③ 区间赋值为同一个数：差分失效，要 ODT 或线段树。④ 还原操作序列：给出最终数组反推。',
};

/* ============================================================
 * 8. 第一个 ≥ x 的位置（二分）
 * ============================================================ */
const binSearch = {
  family: 'binSearch',
  stage: 'S4', difficulty: 2, tags: ['二分', '查找'],
  name: '二分查找',
  params(rand) {
    const n = rnd.int(rand, 5, 8);
    const a = [];
    let cur = rnd.int(rand, -5, 3);
    for (let i = 0; i < n; i++) { cur += rnd.int(rand, 0, 6); a.push(cur); }
    const q = rnd.int(rand, 2, 4);
    const xs = Array.from({ length: q }, () => rnd.int(rand, a[0], a[n - 1] + 3));
    return { n, a, xs };
  },
  title: (p) => `在 ${p.n} 个有序数里找第一个不小于 x 的位置`,
  summary: '有序数组中找第一个大于等于 x 的下标。',
  statement: (p) => `给你一个长度为 $n$ 的**非递减**数组（可能有重复元素），再给你 $q$ 个询问，每个询问一个整数 $x$，请你回答：数组中第一个大于等于 $x$ 的元素在第几位（下标从 1 开始）。如果所有元素都小于 $x$，输出 $n+1$。

这题练的是二分里最容易写错的边界：**找下界（lower_bound）**。`,
  input: () => `第一行两个整数 $n, q$。
第二行 $n$ 个整数，保证非递减。
接下来 $q$ 行，每行一个整数 $x$。`,
  output: () => '共 $q$ 行，每行一个整数，表示位置（1 ~ n+1）。',
  limits: () => '$1 \\le n, q \\le 10^5$，$|a_i|, |x| \\le 10^9$',
  hint: () => '二分时取 mid，若 a[mid] 大于等于 x 则答案在 mid 或它左边。',
  samples(p) {
    const out = p.xs.map((x) => {
      let pos = p.n + 1;
      for (let i = 0; i < p.n; i++) if (p.a[i] >= x) { pos = i + 1; break; }
      return pos;
    });
    return [{
      in: `${p.n} ${p.xs.length}\n${joinNums(p.a)}\n${p.xs.join('\n')}`,
      out: out.join('\n'),
      note: `例如 x = ${p.xs[0]} 的第一个大于等于它的位置是 ${out[0]}`,
    }];
  },
  intro: '二分查找看着简单，边界却骗过所有人：while 用 l < r 还是 l <= r、r 取 mid 还是 mid - 1、最后返回 l 还是 l + 1。这题用「找下界」这个最常用的模板，把三种写法摆在一起对比，记住一种就行。',
  approaches: (p) => [
    {
      name: '思路一：左闭右闭 + 找下界（推荐模板）',
      idea: `维护区间 $[l, r]$，答案一定在里面。每次取 $mid = \\lfloor (l+r)/2 \\rfloor$：

- 若 $a_{mid} \\ge x$，那 mid 可能是答案，但左边还可能有更小的位置，所以 r = mid；
- 否则 $a_{mid} < x$，mid 及左边都不行，l = mid + 1。

循环到 l = r 时，l 就是第一个大于等于 x 的位置；如果 l = n+1（越界）说明没有。

写成 while (l < r)，不需要额外判断，最后一律返回 l。`,
      complexity: '时间 O(log n) 每次询问，总 O(q log n)；空间 O(1)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int a[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    while (q--) {
        long long x;
        cin >> x;
        int l = 1, r = n + 1;        // 右边界放到 n+1，表示「没有」
        while (l < r) {
            int mid = l + (r - l) / 2;
            if (a[mid] >= x) r = mid;   // mid 可能是答案
            else l = mid + 1;           // mid 一定不是
        }
        cout << l << '\\n';
    }
    return 0;
}`,
    },
    {
      name: '思路二：直接用 std::lower_bound（比赛首选）',
      idea: `C++ 的 lower_bound(begin, end, x) 返回第一个大于等于 x 的迭代器，复杂度 $O(\\log n)$，内部就是思路一的二分。用它有两个好处：**不会写错边界**、**代码短**。

唯一要注意的是下标换算：迭代器减 a 得到的是 0 起的下标，题目要 1 起，所以要加 1；如果返回 a + n（没找到），加 1 后正好是 n+1，与题目要求一致。

upper_bound 找的是第一个大于 x 的，两者差一个等号，别混。`,
      complexity: '时间 O(q log n)；空间 O(1)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int a[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 0; i < n; i++) cin >> a[i];
    while (q--) {
        long long x;
        cin >> x;
        int pos = lower_bound(a, a + n, x) - a;   // 0 起
        cout << pos + 1 << '\\n';                   // 转成 1 起，找不到正好是 n+1
    }
    return 0;
}`,
    },
    {
      name: '思路三：答案二分（把「位置」当答案枚举，思路更通用）',
      idea: `把问题改写成：找一个最小的位置 p，使得 a[p] 大于等于 x。这是标准的「二分答案」框架——只要「某位置成立」具有单调性（此处：p 右边的都大于等于 x，左边的不一定），就能二分。

写法上用 while (l <= r) 并记录答案 ans，虽然多两三行，但**换成别的判定条件（比如「前缀和大于等于 x」「能装下 x 个物品」）时结构完全不用改**，这是二分答案最重要的迁移能力。`,
      complexity: '时间 O(q log n)；空间 O(1)',
      code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int a[N];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    for (int i = 1; i <= n; i++) cin >> a[i];
    while (q--) {
        long long x;
        cin >> x;
        int l = 1, r = n, ans = n + 1;
        while (l <= r) {
            int mid = l + (r - l) / 2;
            if (a[mid] >= x) { ans = mid; r = mid - 1; }  // 记下答案，继续往左找
            else l = mid + 1;
        }
        cout << ans << '\\n';
    }
    return 0;
}`,
    },
  ],
  pitfalls: [
    'mid 写成 (l + r) / 2 在两个数都接近 int 上限时会溢出，用 l + (r - l) / 2。',
    '找下界时 r = mid 而不是 mid - 1——mid 本身可能是答案，写成 mid-1 会丢掉正确答案。',
    'while (l < r) 配 r = mid / l = mid + 1 是成套的；混用 l <= r 会死循环。',
    'lower_bound 返回的是迭代器，减 a 才得到 0 起下标，别直接当 1 起用。',
    'x 和数组值用 long long 读，值域到 10^9 没问题，换成 10^18 就炸。'
  ],
  variants: '① 找最后一个小于等于 x 的位置（upper_bound 减 1）。② 统计 x 出现次数：upper 减 lower。③ 二分答案求「最小的最大段和」（砍树、分巧克力）。④ 实数二分：循环 100 次固定次数，别用 l < r。',
};

/* ============================================================
 * 9. 元音统计
 * ============================================================ */
const vowelCount = {
  family: 'vowelCount',
  stage: 'S2', difficulty: 1, tags: ['字符串', '计数'],
  name: '元音统计',
  params(rand) {
    const words = ['apple', 'banana', 'orange', 'lemon', 'grape', 'mango', 'peach', 'kiwi', 'melon', 'berry'];
    const k = rnd.int(rand, 2, 3);
    const chosen = rnd.shuffle(rand, words).slice(0, k);
    return { text: chosen.join(' ') };
  },
  title: (p) => { const w = p.text.split(' '); return `「${w[0]}…」等 ${w.length} 个单词里的元音`; },
  summary: (p) => `统计「${p.text.slice(0, 20)}」里 aeiou 的个数。`,
  statement: (p) => `给你一行只含小写字母和空格的字符串，请你统计其中元音字母（a、e、i、o、u）一共出现了多少次。

空格不算，其他字母也不算。用 getline 读整行，因为中间有空格，用 cin 直接读只会读到第一个词。`,
  input: () => '一行字符串，长度不超过 $10^5$，只含小写字母和空格。',
  output: () => '一行一个整数，表示元音个数。',
  limits: () => '字符串长度 $\\le 10^5$',
  hint: () => '遍历每个字符，用 string::find 或一个 26 大小的标记数组判断是不是元音。',
  samples(p) {
    const c = (p.text.match(/[aeiou]/g) || []).length;
    return [{
      in: p.text,
      out: String(c),
      note: `「${p.text}」里共 ${c} 个元音`,
    }];
  },
  intro: '字符串统计是最基础的题，但有两个坑：空格要用 getline 读，判断元音不要写五个 if。这题重点练「把判断表做成数据」的思维——后面所有「字符分类」的题都是同一个套路。',
  approaches: (p) => [
    {
      name: '思路一：遍历 + string::find 判断（最短写法）',
      idea: `把元音放成一个字符串 "aeiou"，遍历每个字符，用 vowels.find(c) != string::npos 判断。这样判断逻辑只有一行，加减元音字母也只改一个地方。

读入必须用 getline：cin >> s 遇到空格就停，只能读到第一个单词。如果前面读过数字，记得先用 getchar() 或 cin.ignore() 吃掉换行。`,
      complexity: '时间 O(n)，每次查找是常数（5 个字符）；空间 O(1)',
      code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    const string vowels = "aeiou";
    int cnt = 0;
    for (char c : s)
        if (vowels.find(c) != string::npos) cnt++;
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路二：26 格标记数组（O(1) 判断，可扩展到任意分类）',
      idea: `开一个 bool isVowel[26]，把 a e i o u 五个位置置 true，之后每次都直接用 isVowel[c - 'a'] 取，不再做字符串查找。

这个写法在「字符分类」题里最通用：统计数字、判断是不是字母、判断大小写，都可以用同样的表。而且它天然支持 toupper 后统一判断，不会被大小写坑。`,
      complexity: '时间 O(n)；空间 O(26)',
      code: `#include <bits/stdc++.h>
using namespace std;

bool isVowel[26];

int main() {
    for (char c : string("aeiou")) isVowel[c - 'a'] = true;
    string s;
    getline(cin, s);
    int cnt = 0;
    for (char c : s)
        if (c >= 'a' && c <= 'z' && isVowel[c - 'a']) cnt++;
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路三：count_if + lambda（C++11 起的一行流）',
      idea: `std::count_if 遍历区间统计满足条件的元素个数，配一个 lambda 就是一行：

\`\`\`cpp
int cnt = count_if(s.begin(), s.end(), [&](char c) {
    return vowels.find(c) != string::npos;
});
\`\`\`

写法漂亮，但要注意：如果每次调用 lambda 都构造一个临时 string，长字符串下会比思路一慢。把元音字符串提到外面、用引用捕获就没这个问题。这里放出来是为了让你认识 count_if，不是推荐在考试里这么写。`,
      complexity: '时间 O(n)，常数略大；空间 O(1)',
      code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    const string vowels = "aeiou";
    int cnt = count_if(s.begin(), s.end(), [&](char c) {
        return vowels.find(c) != string::npos;
    });
    cout << cnt << '\\n';
    return 0;
}`,
    },
  ],
  pitfalls: [
    '用 cin 读只能拿到第一个单词，必须用 getline(cin, s)。',
    '读数字后再 getline 会读到空行，要先 cin.ignore() 吃掉换行符。',
    '写成五个 if (c == a || c == e || ...) 容易漏字母，用字符串查找或标记数组。',
    '题目只含小写字母；若混入大写要 tolower 统一后再判断。'
  ],
  variants: '① 统计每个字母出现次数（26 格计数）。② 判断字符串是否回文（双指针）。③ 统计单词个数（按空格切分，注意连续空格）。④ 元音替换成指定字符（边遍历边改）。',
};

/* ============================================================
 * 10. 会议安排（区间贪心）
 * ============================================================ */
const greedyMeet = {
  family: 'greedyMeet',
  stage: 'S11', difficulty: 3, tags: ['贪心', '区间', '排序'],
  name: '最多会议',
  params(rand) {
    const n = rnd.int(rand, 4, 6);
    const meets = [];
    for (let i = 0; i < n; i++) {
      const s = rnd.int(rand, 1, 15);
      meets.push([s, s + rnd.int(rand, 1, 5)]);
    }
    return { n, meets };
  },
  title: (p) => `${p.n} 个会议最多能参加几个`,
  summary: '区间选点：选出最多互不重叠的区间。',
  statement: (p) => `你有 $n$ 个会议要参加，每个会议有一个开始时间 $s_i$ 和一个结束时间 $e_i$（$s_i < e_i$）。同一时间只能参加一个会议，上一个会议结束的时刻可以立刻开始下一个（即 $e_i \\le s_j$ 就算不冲突）。

问最多能参加多少个会议？`,
  input: () => `第一行一个整数 $n$。
接下来 $n$ 行，每行两个整数 $s_i, e_i$。`,
  output: () => '一行一个整数，表示最多能参加的会议数。',
  limits: () => '$1 \\le n \\le 10^5$，$0 \\le s_i < e_i \\le 10^9$',
  hint: () => '按结束时间从早到晚排序，能参加就参加。',
  samples(p) {
    const arr = p.meets.slice().sort((x, y) => x[1] - y[1]);
    let last = -Infinity, cnt = 0;
    const picked = [];
    for (const [s, e] of arr) if (s >= last) { cnt++; last = e; picked.push(`[${s},${e}]`); }
    return [{
      in: `${p.n}\n${p.meets.map(([s, e]) => `${s} ${e}`).join('\n')}`,
      out: String(cnt),
      note: `按结束时间排序后依次选：${picked.join(' ')}，共 ${cnt} 个`,
    }];
  },
  intro: '「选最多互不重叠的区间」是贪心的招牌题。正确策略是**按结束时间排序**，而不是按开始时间或区间长度——后两种都能举出反例。这题的价值在于：它教你「怎么验证一个贪心是对的」，而不只是背结论。',
  approaches: (p) => [
    {
      name: '思路一：按结束时间贪心（正解，附正确性说明）',
      idea: `把所有会议按**结束时间**从小到大排序，然后依次扫：如果这个会议的开始时间大于等于上一个选中会议的结束时间，就选它，并把「当前结束时间」更新成它的结束时间。

为什么对？用交换论证：设最优解的第一个会议是 O1，而贪心选的是 G1（结束最早的）。因为 G1 的结束时间不晚于 O1，把最优解里的 O1 换成 G1 不会让后面的会议冲突，所以「先选结束最早的那个」不亏。对剩下的部分重复同样的论证即可。

**反例提示**：按开始时间排序会错，例如 [0,10] [1,2] [3,4]——按开始时间先选 [0,10] 就只能参加 1 个，正确答案是 2 个。`,
      complexity: '时间 O(n log n)（排序）+ O(n)（扫描）；空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

struct Meet { long long s, e; };

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<Meet> a(n);
    for (int i = 0; i < n; i++) cin >> a[i].s >> a[i].e;
    sort(a.begin(), a.end(), [](const Meet& x, const Meet& y) {
        if (x.e != y.e) return x.e < y.e;   // 结束早的优先
        return x.s < y.s;
    });
    long long last = LLONG_MIN;
    int cnt = 0;
    for (auto& m : a) {
        if (m.s >= last) {        // 不与上一个冲突
            cnt++;
            last = m.e;
        }
    }
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路二：按开始时间排序（错误做法，用来看清为什么错）',
      idea: `很多人第一反应是「先开始早的」，代码只要把比较器改成按开始时间升序。它在本站样例上可能也是对的，因为样例不含 [0,10] [1,2] [3,4] 这种「长区间把短区间全包住」的结构。

这类「看起来对、其实错」的贪心是 CSP 里最常见的丢分点。判断方法只有两个：**举反例**（构造一个长区间包住多个短区间）和**交换论证**（能不能证明「第一个选择不亏」）。按开始时间排序两个都过不了，所以它是错的。

把这个错误版本写出来、跑一遍反例数据，比背十遍结论都管用。`,
      complexity: '时间 O(n log n)；空间 O(n)，但答案可能偏小',
      code: `#include <bits/stdc++.h>
using namespace std;

struct Meet { long long s, e; };

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<Meet> a(n);
    for (int i = 0; i < n; i++) cin >> a[i].s >> a[i].e;
    sort(a.begin(), a.end(), [](const Meet& x, const Meet& y) { return x.s < y.s; });  // 错在这里
    long long last = LLONG_MIN;
    int cnt = 0;
    for (auto& m : a) {
        if (m.s >= last) { cnt++; last = m.e; }
    }
    cout << cnt << '\\n';
    return 0;
}`,
    },
    {
      name: '思路三：DP + 二分（不依赖贪心结论的稳健解法）',
      idea: `如果不敢确定贪心对不对，可以用 DP：先按结束时间排序，设 f[i] 为前 i 个会议里最多能参加几个，则

$$f_i = \\max(f_{i-1},\\ f_{p_i} + 1)$$

其中 p_i 是「结束时间小于等于 s_i 的最后一个会议」的下标，可以用二分找到。这是标准的「加权区间调度」框架——把每个会议的收益从 1 换成任意权值，它依然正确，而贪心这时候就不行了。

所以：**能贪心时贪心（代码短），不能贪心时上 DP（一定对）**。`,
      complexity: '时间 O(n log n)（排序 + n 次二分）；空间 O(n)',
      code: `#include <bits/stdc++.h>
using namespace std;

struct Meet { long long s, e; };

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<Meet> a(n);
    for (int i = 0; i < n; i++) cin >> a[i].s >> a[i].e;
    sort(a.begin(), a.end(), [](const Meet& x, const Meet& y) { return x.e < y.e; });
    vector<long long> ends(n);
    for (int i = 0; i < n; i++) ends[i] = a[i].e;
    vector<int> f(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        int p = upper_bound(ends.begin(), ends.begin() + (i - 1), a[i - 1].s) - ends.begin();
        f[i] = max(f[i - 1], f[p] + 1);
    }
    cout << f[n] << '\\n';
    return 0;
}`,
    },
  ],
  pitfalls: [
    '排序键必须是**结束时间**，按开始时间或区间长度都会错。',
    '判断冲突用 m.s 大于等于 last（上一个的结束时刻可以立刻开始下一个），写成严格大于会漏掉首尾相接的情况。',
    'last 初始化成 -1 在时间可以从 0 开始时是错的，用 LLONG_MIN。',
    '两个会议结束时间相同时，开始时间早的排前面，能更早腾出时间。'
  ],
  variants: '① 会议室数量（最少几个会议室能排完）：按开始时间排序 + 小根堆。② 每个会议有权值，求最大收益：思路三的 DP。③ 区间选点（用最少的点覆盖所有区间）：按右端点贪心。④ 线段覆盖（不能重叠，求最多条数）：与本题同构。',
};

const FAMILIES_B = [unionCount, diffArray, binSearch, vowelCount, greedyMeet];

    return { FAMILIES_B };
  })(MOD0.rnd);
  var MOD2 = (function (rnd) {
/* ===== scales.mjs ===== */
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


const VOWEL_WORDS = ['apple', 'banana', 'orange', 'lemon', 'grape', 'mango', 'peach', 'kiwi', 'melon', 'berry',
  'watermelon', 'pineapple', 'apricot', 'avocado', 'coconut', 'durian', 'fig', 'guava', 'lychee', 'pomelo'];

const SCALES = {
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

function scaleParams(family, rand, level) {
  const f = SCALES[family];
  if (!f) throw new Error('这个题族还没有放大方案：' + family);
  // 档位必须写死：题族里全是 level === 'mid' ? 小 : 大，随便传个错字符串会静默按「大」跑，
  // 那 JSON 里记的 refMs / kb 就对不上真实数据，时限会算歪，可能把正解判成超时。
  if (level !== 'mid' && level !== 'large') throw new Error('未知的规模档：' + level + '（只有 mid / large）');
  return f(rand, level);
}

/** 由题号稳定派生随机种子：判题机以后要凭这个种子重现同一份数据 */
function seedFor(id, level, idx) {
  const s = String(id) + '|' + level + '|' + idx;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 每题挂哪些档：两组进阶 + 一组极限（基础点沿用题目自带样例，数据内联） */
const PLAN = [
  { group: '进阶', label: '中等数据 1', level: 'mid', idx: 1 },
  { group: '进阶', label: '中等数据 2', level: 'mid', idx: 2 },
  { group: '极限', label: '满规模数据', level: 'large', idx: 1 },
];

    return { scaleParams, seedFor, mulberry32, PLAN };
  })(MOD0.rnd);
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
