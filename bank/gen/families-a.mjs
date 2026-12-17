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
export const rnd = {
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
export const rangeSum = {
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
export const baseConv = {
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
export const gridPath = {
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
export const primeCount = {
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
export const maxSubarray = {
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

export const FAMILIES_A = [rangeSum, baseConv, gridPath, primeCount, maxSubarray];
