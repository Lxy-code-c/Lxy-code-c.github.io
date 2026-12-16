// 原创题库（第四批：D 卷 · 图论与树。S8 递归 / S9 BFS / S10 并查集 / S11 图基础）
// 所有题面、样例、标程均为本项目原创，可直接发布。
export const ORIGINAL_C = [
  {
    id: 'ORI-28',
    title: '数岛屿',
    stage: 'S9',
    difficulty: 2,
    tl: 1,
    ml: 262144,
    tags: ['BFS', '网格', '连通块'],
    summary: '网格上 1 连成一片算一个岛，4 邻接，问有几个岛。',
    statement: `给一个 $n \\times m$ 的 0/1 网格，1 表示陆地、0 表示海水。上下左右四个方向相连的陆地属于同一个岛（斜着不算）。问一共有多少个岛。

这题和迷宫最短路是同一个套路：找到一个没访问过的 1，就从它开始把整片陆地"淹掉"，再去找下一个。区别只在于这里不需要记录步数。`,
    input: `第一行两个整数 $n, m$。
接下来 $n$ 行，每行一个长度为 $m$ 的 01 串，字符之间没有空格。`,
    output: '一行一个整数，表示岛屿数量。',
    samples: [
      { in: '3 5\n11000\n11010\n00011', out: '2', note: '左上 2×2 是一块；右侧三个 1 竖着连在一起，是另一块' },
      { in: '2 2\n00\n00', out: '0' },
    ],
    limits: '$1 \\le n, m \\le 1000$，网格不超过 $10^6$ 个格子',
    hint: '地图开成 char 数组，访问过就直接改成 \'0\'，省掉一个 vis 数组。',
    solution: `先把网格读成字符数组（不要用 \`cin >> int\`，会把 \`11000\` 当成一个整数）。

主循环扫每个格子，遇到 \`'1'\` 就说明发现新岛，答案加一，然后立刻做一次 BFS/DFS 把整片陆地改成 \`'0'\`。这样每个格子最多被访问一次。

\`\`\`cpp
for (int i = 0; i < n; i++)
  for (int j = 0; j < m; j++)
    if (g[i][j] == '1') { cnt++; bfs(i, j); }
\`\`\`

三个常见坑：

1. 递归 DFS 在 $10^6$ 格全连通时会爆栈（深度 100 万）。用 BFS，或者把 DFS 的递归改成显式栈。
2. 入队就要立刻标记，不能等出队再标，否则同一格会被反复入队，$10^6$ 的数据直接 TLE/MLE。
3. 边界判断写成 \`0 <= nx && nx < n\`，别抄成 \`<= n\`。

复杂度 $O(nm)$，$10^6$ 个格子 1 秒内很轻松。`,
    code: `#include <bits/stdc++.h>
using namespace std;

int n, m;
char g[1005][1005];
int dx[4] = {1, -1, 0, 0}, dy[4] = {0, 0, 1, -1};

void flood(int sx, int sy) {
    queue<pair<int, int>> q;
    q.push({sx, sy});
    g[sx][sy] = '0';
    while (!q.empty()) {
        auto [x, y] = q.front(); q.pop();
        for (int d = 0; d < 4; d++) {
            int nx = x + dx[d], ny = y + dy[d];
            if (nx >= 0 && nx < n && ny >= 0 && ny < m && g[nx][ny] == '1') {
                g[nx][ny] = '0';
                q.push({nx, ny});
            }
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < n; i++) cin >> g[i];
    int ans = 0;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++)
            if (g[i][j] == '1') { ans++; flood(i, j); }
    cout << ans << '\\n';
    return 0;
}`,
  },
  {
    id: 'ORI-29',
    title: '几站路',
    stage: 'S9',
    difficulty: 2,
    tl: 1,
    ml: 262144,
    tags: ['BFS', '最短路', '邻接表'],
    summary: '无向无权图，求 1 号点到 n 号点的最少边数。',
    statement: `有 $n$ 个站点、$m$ 条双向线路，每条线路连接两个站点，坐一趟算走一步。问从 1 号站到 $n$ 号站最少要走几步；走不到输出 \`-1\`。

边权都是 1，所以不需要 Dijkstra——BFS 第一次到达某个点时的层数就是最短路。`,
    input: `第一行两个整数 $n, m$。
接下来 $m$ 行，每行两个整数 $u, v$，表示 $u$ 和 $v$ 之间有一条双向线路。`,
    output: '一行一个整数，表示最少步数；无法到达输出 -1。',
    samples: [
      { in: '5 4\n1 2\n2 3\n3 4\n4 5', out: '4', note: '一条链，走 4 步' },
      { in: '4 2\n1 2\n3 4', out: '-1', note: '1 和 4 不连通' },
    ],
    limits: '$1 \\le n \\le 10^5$，$0 \\le m \\le 2 \\times 10^5$，无自环',
    hint: 'dist 数组初始化为 -1，既表示没访问过，也表示不可达。',
    solution: `无权图的最短路就是 BFS 的层数。

\`\`\`cpp
d[1] = 0; q.push(1);
while (!q.empty()) {
    int u = q.front(); q.pop();
    for (int v : adj[u])
        if (d[v] == -1) { d[v] = d[u] + 1; q.push(v); }
}
\`\`\`

要点：

1. 用 \`d[] == -1\` 兼作 visited，省一个数组，也避免"访问过但 dist 没赋值"的混乱。
2. 入队时赋值，不要出队时赋值，否则一个点会被多个前驱重复入队。
3. $m = 2 \\times 10^5$，必须用邻接表（\`vector<int> adj[]\`），用邻接矩阵会 MLE。
4. 最后直接输出 \`d[n]\`，如果没走到它自然还是 -1。

复杂度 $O(n + m)$。`,
    code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
vector<int> adj[N];
int d[N];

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
    fill(d, d + n + 1, -1);
    queue<int> q;
    d[1] = 0;
    q.push(1);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u])
            if (d[v] == -1) { d[v] = d[u] + 1; q.push(v); }
    }
    cout << d[n] << '\\n';
    return 0;
}`,
  },
  {
    id: 'ORI-30',
    title: '谁和谁是朋友',
    stage: 'S10',
    difficulty: 2,
    tl: 1,
    ml: 262144,
    tags: ['并查集', '路径压缩'],
    summary: '两种操作：结交、询问是否在同一个朋友圈。',
    statement: `学校里 $n$ 个同学，一开始谁也不认识谁。有两种操作：

- \`1 a b\`：$a$ 和 $b$ 成为朋友（朋友关系可以传递：$a$ 的朋友的朋友也算 $a$ 的朋友）。
- \`2 a b\`：询问 $a$ 和 $b$ 现在是否在同一个朋友圈里。

对每个询问输出一行 \`YES\` 或 \`NO\`。

> 这是并查集的模板题。真正的难点不是写出来，而是别忘了路径压缩，以及别把 \`find\` 写在循环里反复查。`,
    input: `第一行两个整数 $n, m$。
接下来 $m$ 行，每行三个整数 $op, a, b$，含义如上。`,
    output: '对每个 $op = 2$ 的操作输出一行 YES 或 NO。',
    samples: [
      { in: '4 6\n1 1 2\n2 1 2\n2 1 3\n1 3 4\n1 2 3\n2 2 4', out: 'YES\nNO\nYES', note: '先 1-2 并成一个圈；3 当时还孤立；3-4 连上后再把 2、3 合并，四个人才全通' },
      { in: '2 1\n2 1 2', out: 'NO' },
    ],
    limits: '$1 \\le n \\le 10^5$，$1 \\le m \\le 2 \\times 10^5$，$1 \\le a, b \\le n$',
    hint: 'find 写成递归 + 路径压缩：`fa[x] = find(fa[x])`，一行就够。',
    solution: `并查集只做两件事：找到集合代表、把两个集合合并。

\`\`\`cpp
int find(int x) { return fa[x] == x ? x : fa[x] = find(fa[x]); }

if (op == 1) {
    int ra = find(a), rb = find(b);
    if (ra != rb) fa[ra] = rb;   // 合并到同一棵树
} else {
    cout << (find(a) == find(b) ? "YES" : "NO") << '\\n';
}
\`\`\`

易错点：

1. 合并时写 \`fa[a] = b\` 而不是 \`fa[find(a)] = find(b)\`，链会越接越长，最坏退化成一条链，$2 \\times 10^5$ 次操作直接 TLE。
2. \`find\` 忘了路径压缩，效果同上。写成 \`fa[x] = find(fa[x])\`，一行兼顾两件事。
3. 初始化 \`fa[i] = i\` 要从 1 到 $n$ 全都赋上，漏掉一个就是自己和自己不是朋友。
4. 查询时不要修改结构，只读不合并。

路径压缩后单次操作近似 $O(1)$，总复杂度 $O((n + m)\\alpha(n))$。`,
    code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int fa[N];

int find(int x) {
    if (fa[x] == x) return x;
    return fa[x] = find(fa[x]);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 1; i <= n; i++) fa[i] = i;
    while (m--) {
        int op, a, b;
        cin >> op >> a >> b;
        int ra = find(a), rb = find(b);
        if (op == 1) {
            if (ra != rb) fa[ra] = rb;
        } else {
            cout << (ra == rb ? "YES" : "NO") << '\\n';
        }
    }
    return 0;
}`,
  },
  {
    id: 'ORI-31',
    title: '由前序中序求后序',
    stage: 'S8',
    difficulty: 3,
    tl: 1,
    ml: 262144,
    tags: ['二叉树', '递归', '分治'],
    summary: '给前序遍历和中序遍历，输出后序遍历，节点是 1..n 的排列。',
    statement: `一棵二叉树的节点编号是 $1 \\sim n$ 的一个排列，每个节点最多两个孩子。给出它的前序遍历和中序遍历，求后序遍历。

前序的顺序是"根、左、右"，中序是"左、根、右"，后序是"左、右、根"。

关键在于：**前序的第一个一定是根**，拿着这个根去中序里一切两半，左半边是左子树，右半边是右子树，两边的长度又告诉你前序里哪一段属于左子树。这就是一个分治。`,
    input: `第一行一个整数 $n$。
第二行 $n$ 个整数，表示前序遍历。
第三行 $n$ 个整数，表示中序遍历。`,
    output: '一行 $n$ 个整数，表示后序遍历，数字之间用一个空格隔开。',
    samples: [
      { in: '3\n1 2 3\n2 1 3', out: '2 3 1', note: '1 是根，左子树 2，右子树 3' },
      { in: '1\n1\n1', out: '1' },
    ],
    limits: '$1 \\le n \\le 1000$',
    hint: '先在中序里定位根的位置 k，左子树长度等于 k - 中序起点。',
    solution: `递归函数四个参数：前序区间 \`[pl, pr]\`、中序区间 \`[il, ir]\`。

1. 根 = \`pre[pl]\`。
2. 在中序 \`[il, ir]\` 里找到根的位置 $k$，左子树有 $k - il$ 个节点。
3. 左子树：前序 \`[pl+1, pl+left]\`，中序 \`[il, k-1]\`。
4. 右子树：前序 \`[pl+left+1, pr]\`，中序 \`[k+1, ir]\`。
5. 两个子树都处理完，再输出根——这就是"左、右、根"。

\`\`\`cpp
void dfs(int pl, int pr, int il, int ir) {
    if (pl > pr) return;
    int root = pre[pl], k = il;
    while (inorder[k] != root) k++;
    int left = k - il;
    dfs(pl + 1, pl + left, il, k - 1);
    dfs(pl + left + 1, pr, k + 1, ir);
    cout << root << ' ';
}
\`\`\`

易错点：

1. 左子树前序的右端点写成 \`pl + left\` 而不是 \`pl + left + 1\`（后者会多吃一个节点，导致越界或答案错）。
2. 递归边界 \`pl > pr\` 只写一个就够；写成 \`pl >= pr\` 会漏掉单个节点。
3. 输出放在两次递归之后。写在前面的就是前序了。
4. 这种写法靠在中序里线性扫描找根，$n = 1000$ 最坏 $O(n^2) = 10^6$，没问题；$n = 10^5$ 时要先用哈希表预处理每个值的位置。

复杂度 $O(n^2)$ 最坏，$n \\le 1000$ 完全够用。`,
    code: `#include <bits/stdc++.h>
using namespace std;

int n;
int pre[1005], ino[1005];

void dfs(int pl, int pr, int il, int ir) {
    if (pl > pr) return;
    int root = pre[pl];
    int k = il;
    while (ino[k] != root) k++;
    int left = k - il;
    dfs(pl + 1, pl + left, il, k - 1);
    dfs(pl + left + 1, pr, k + 1, ir);
    cout << root << ' ';
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> pre[i];
    for (int i = 1; i <= n; i++) cin >> ino[i];
    dfs(1, n, 1, n);
    cout << '\\n';
    return 0;
}`,
  },
];
