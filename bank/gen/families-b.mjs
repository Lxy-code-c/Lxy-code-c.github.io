/**
 * 自动题库 · 题族 B（连通块 / 差分区间加 / 二分查找 / 元音统计 / 会议安排）
 * 说明文本一律用中文引号「」标注标识符，避免与模板字符串冲突。
 */
import { rnd } from './families-a.mjs';

const joinNums = (a) => a.join(' ');

/* ============================================================
 * 6. 连通块个数（并查集 / DFS / BFS）
 * ============================================================ */
export const unionCount = {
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
export const diffArray = {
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
export const binSearch = {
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
export const vowelCount = {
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
export const greedyMeet = {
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

export const FAMILIES_B = [unionCount, diffArray, binSearch, vowelCount, greedyMeet];
