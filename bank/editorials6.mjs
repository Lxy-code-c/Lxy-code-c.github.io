// 本站原创题解 · 第六批（D 卷 图论与树，四题全部原创解析）
export const EDITORIALS6 = {
  'ORI-28': {
    pid: 'ORI-28', title: '数岛屿', level: '普及-',
    intro: '在一张 0/1 网格上数连通块，四方向相连算同一块。这题不需要求步数、不需要记录路径，只要「发现一个没被淹过的 1，就把它整片淹掉」，淹没的次数就是答案。它是所有连通块问题的原型，网格迷宫、统计房间数、找油井，都是换个壳的同一题。',
    pitfalls: [
      '读入用 `cin >> g[i]` 读字符串，不要读成 int —— `11000` 读进 int 就变成一个数，整行信息全丢了。',
      '入队的同时必须立刻标记（把 `\'1\'` 改成 `\'0\'`），等到出队再标记，同一格会被上下左右四个邻居反复塞进队列，10⁶ 的数据会直接炸内存。',
      '用递归 DFS 会把栈写爆：10⁶ 个格子连成一条蛇形，递归深度就是 10⁶，C++ 默认栈只有 8MB，几百层以后就段错误。这题要 BFS（或手写栈）。',
      '四方向写成 `dx[4]={1,-1,0,0}, dy[4]={0,0,1,-1}`，别把其中一个写成 `{1,1,0,0}`，那样只走两方向，答案偏大。',
      '边界判断 `0 <= nx && nx < n`，抄成 `<= n` 会越界读到别的内存，本机可能不报错，交上去随机 WA。'
    ],
    variants: '① 八连通（斜着也算）：`dx/dy` 换成 8 个方向即可，其余一字不改。② 求最大岛的面积：BFS 时顺便计数，取最大值。③ 允许把 k 个 0 变成 1，问最少变化后岛屿数：这就要用并查集或贪心，难度上一个台阶。',
    approaches: [
      {
        name: '思路一：主循环 + BFS 淹没（标准写法，推荐）',
        author: '本篇主线解法',
        idea: '外层双重循环扫每个格子，遇到 `\'1\'` 说明发现新岛，答案 +1，然后从这个格子出发 BFS，把整片相连的陆地全部改成 `\'0\'`。淹没之后，主循环再也不会重复统计它，所以每个格子最多被访问一次。',
        complexity: '时间 O(nm)，每个格子入队出队各一次；空间 O(nm) 最坏（全是陆地时队列里可能有一整行的量级，实测远小于格子数）',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, m;
char g[1005][1005];
const int dx[4] = {1, -1, 0, 0};
const int dy[4] = {0, 0, 1, -1};

void flood(int sx, int sy) {
    queue<pair<int, int>> q;
    q.push({sx, sy});
    g[sx][sy] = '0';                 // 入队即标记
    while (!q.empty()) {
        auto [x, y] = q.front(); q.pop();
        for (int d = 0; d < 4; d++) {
            int nx = x + dx[d], ny = y + dy[d];
            if (nx >= 0 && nx < n && ny >= 0 && ny < m && g[nx][ny] == '1') {
                g[nx][ny] = '0';     // 进来之前就淹掉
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
}`
      },
      {
        name: '思路二：手写栈模拟 DFS（怕爆栈又不喜欢 BFS 的写法）',
        author: '本篇主线解法',
        idea: '本质还是深度优先，只是把系统调用栈换成 `vector` 当栈用。好处是不用 `queue` 也不必担心深度；坏处是出栈顺序是反的——但这题只关心「淹到没淹到」，顺序无所谓。',
        complexity: '时间 O(nm)，空间 O(nm) 最坏（栈里最多压一整片陆地）',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, m;
char g[1005][1005];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < n; i++) cin >> g[i];
    int ans = 0;
    vector<pair<int, int>> st;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) {
            if (g[i][j] != '1') continue;
            ans++;
            st.clear();
            st.push_back({i, j});
            g[i][j] = '0';
            while (!st.empty()) {
                auto [x, y] = st.back(); st.pop_back();
                int nx, ny;
                nx = x + 1; ny = y;  if (nx < n && g[nx][ny] == '1') { g[nx][ny] = '0'; st.push_back({nx, ny}); }
                nx = x - 1; ny = y;  if (nx >= 0 && g[nx][ny] == '1') { g[nx][ny] = '0'; st.push_back({nx, ny}); }
                nx = x; ny = y + 1;  if (ny < m && g[nx][ny] == '1') { g[nx][ny] = '0'; st.push_back({nx, ny}); }
                nx = x; ny = y - 1;  if (ny >= 0 && g[nx][ny] == '1') { g[nx][ny] = '0'; st.push_back({nx, ny}); }
            }
        }
    cout << ans << '\\n';
    return 0;
}`
      },
      {
        name: '思路三：并查集（为后面「动态加陆地」的变式铺路）',
        author: '进阶向',
        idea: '把每个格子看成一个点，编号 `i*m+j`；向右、向下各检查一次邻居，两边都是 `1` 就合并。最后统计有多少个集合的代表是 `1` 号格子。这题用它属于杀鸡用牛刀，但它的价值在于：如果题目改成「依次加入陆地，每次问当前岛数」，只有并查集能在线回答。',
        complexity: '时间 O(nm·α)，α 反阿克曼函数，实际近似常数；空间 O(nm) 存父数组（10⁶ 个 int = 4MB，正好在 256MB 内）',
        code: `#include <bits/stdc++.h>
using namespace std;

const int MAXN = 1000005;
int fa[MAXN];
char g[1005][1005];

int find(int x) { return fa[x] == x ? x : fa[x] = find(fa[x]); }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < n; i++) cin >> g[i];
    for (int i = 0; i < n * m; i++) fa[i] = i;
    int land = 0;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) {
            if (g[i][j] != '1') continue;
            land++;
            int id = i * m + j;
            if (i + 1 < n && g[i + 1][j] == '1') fa[find(id)] = find((i + 1) * m + j);
            if (j + 1 < m && g[i][j + 1] == '1') fa[find(id)] = find(i * m + j + 1);
        }
    if (land == 0) { cout << 0 << '\\n'; return 0; }
    // 数一数有多少个不同的根
    int roots = 0;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++)
            if (g[i][j] == '1' && find(i * m + j) == i * m + j) roots++;
    cout << roots << '\\n';
    return 0;
}`
      }
    ]
  },

  'ORI-29': {
    pid: 'ORI-29', title: '几站路', level: '普及/提高-',
    intro: '无权无向图求两点最少边数。核心结论只有一句：BFS 第一次走到某个点时用的步数就是最短路。因为 BFS 是按「距离起点 1 步、2 步、3 步」一层一层往外扩的，第一次碰到它时不可能有更短的走法了。',
    pitfalls: [
      '这题千万别上 Dijkstra —— 边权全是 1，堆优化白写还更慢；也别用 Floyd，10⁵ 个点直接超时超内存。',
      '`dist` 数组初始化成 `-1` 一举两得：既表示「没访问过」，也正好是「走不到」的答案，省一个数组也省一次特判。',
      '赋值必须放在入队那一刻，不要放在出队时：`d[v] = d[u] + 1; q.push(v);` 写反顺序或写成出队时赋值，同一个点会被多个邻居重复入队，m = 2×10⁵ 时队列能爆。',
      '存图用邻接表 `vector<int> adj[N]`。写成 `int adj[1005][1005]` 的邻接矩阵，n = 10⁵ 时空矩阵就要 4×10¹⁰ 字节，直接 MLE。',
      '输入可能有重边（同一对 u v 给两次），不影响正确性，不用去重。'
    ],
    variants: '① 输出具体路径：加一个 `pre[v] = u` 数组，从终点倒推回起点再翻转。② 边权变成 0 或 1：换成 0-1 BFS（双端队列，0 边压队头、1 边压队尾）。③ 求「第 k 短路」或「必须经过某点」：前者用 BFS 分层，后者跑两遍 BFS 相加。',
    approaches: [
      {
        name: '思路一：标准 BFS 分层（一步一个脚印）',
        author: '本篇主线解法',
        idea: '从 1 号点出发，队列里存点，`dist[1] = 0`。每次取队头，看它的所有邻居，谁还没被访问就给谁标上 `dist = dist[u] + 1` 并压进队列。走到 n 号点时它的 `dist` 就是答案；如果队列空了 n 还是 -1，说明不连通。',
        complexity: '时间 O(n + m)，每条边被看两次（两个端点各一次）；空间 O(n + m) 存图和距离',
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
}`
      },
      {
        name: '思路二：按层推进（while 里套 while，层数单独数）',
        author: '本篇主线解法',
        idea: '不存 dist 数组，改成「一层一审」：外层记 `step`，内层把当前队列里这一层的点全部弹出、把它们的未访问邻居压进队列。每进一层 `step++`。这个写法在面试里很常见，因为它把「层」这个概念显式写出来了，改成「求第几层的所有点」特别方便。',
        complexity: '时间 O(n + m)，空间 O(n + m)，但省掉了一个 dist 数组（改用 visited）',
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
    if (n == 1) { cout << 0 << '\\n'; return 0; }
    queue<int> q;
    q.push(1);
    vis[1] = true;
    int step = 0;
    while (!q.empty()) {
        int sz = q.size();
        step++;
        while (sz--) {
            int u = q.front(); q.pop();
            for (int v : adj[u]) {
                if (vis[v]) continue;
                if (v == n) { cout << step << '\\n'; return 0; }
                vis[v] = true;
                q.push(v);
            }
        }
    }
    cout << -1 << '\\n';
    return 0;
}`
      },
      {
        name: '思路三：双向 BFS（点很多、边很少时更快）',
        author: '进阶向',
        idea: '从 1 和从 n 同时向外扩，哪一边的「待扩展集合」小就扩哪一边，两边第一次撞上时，两个距离相加就是答案。两个半径为 r 的球撞在一起，只需要扩 r 层而不是 2r 层，在链状/长条形图上能快一倍左右。代价是代码复杂、容易写错，竞赛里这题不需要，但值得会。',
        complexity: '时间约为单向 BFS 的一半，仍是 O(n + m) 量级；空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
vector<int> adj[N];
int d1[N], d2[N];
// 用 vector 存距离，才能跟着搜索方向一起 swap
vector<int> dA, dB;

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
    dA.assign(n + 1, -1);
    dB.assign(n + 1, -1);
    vector<int> curA{1}, curB{n};
    dA[1] = 0;
    dB[n] = 0;
    int best = INT_MAX;
    while (!curA.empty() && !curB.empty()) {
        if (curA.size() > curB.size()) { swap(curA, curB); swap(dA, dB); }  // 永远扩小的一边
        vector<int> nxt;
        for (int u : curA)
            for (int v : adj[u]) {
                if (dA[v] != -1) continue;
                dA[v] = dA[u] + 1;
                if (dB[v] != -1) best = min(best, dA[v] + dB[v]);
                nxt.push_back(v);
            }
        curA.swap(nxt);
        if (best != INT_MAX) break;      // 两个方向第一次撞上就是最短路
    }
    cout << (best == INT_MAX ? -1 : best) << '\\n';
    return 0;
}`
      }
    ]
  },

  'ORI-30': {
    pid: 'ORI-30', title: '谁和谁是朋友', level: '普及/提高-',
    intro: '动态维护「一堆元素分成哪些组」，支持两种操作：把两组并起来、问两个元素是不是同组。这就是并查集（Union-Find）的教科书场景，也是它唯一必须背下来的模板。',
    pitfalls: [
      '合并时写 `fa[a] = b` 而不是 `fa[find(a)] = find(b)`：前者是「把 a 这个节点挂到 b 下面」，后者才是「把 a 所在的整棵树挂到 b 的树上」。写错的话，两个组看上去并了，其实只动了一个点，查询立刻出错。',
      '`find` 忘记路径压缩，树会退化成一条长链，2×10⁵ 次操作可能跑到 10¹⁰ 次访问，必 TLE。写成 `fa[x] = find(fa[x])` 一行就带上压缩。',
      '初始化只写了 `fa[i] = i` 到 `n`，但如果 n 从 1 开始而循环写成 `i < n`，第 n 个同学的父节点是全局 0，他自己都不和自己一组。',
      '查询时不要顺手合并。有人写 `if (op == 2) { fa[find(a)] = find(b); ... }`，查询变成了合并，答案全乱。',
      '输入量大，别忘了 `ios::sync_with_stdio(false); cin.tie(nullptr);`。'
    ],
    variants: '① 加「撤销上一次操作」：需要按秩合并 + 不压缩，或可撤销并查集。② 问每个组的人数：加一个 `size[]`，合并时相加。③ 边带权（如「a 比 b 多 3 块糖」）：带权并查集，`find` 时顺便累加权值。④ 分组后问组数：每次成功合并就 `cnt--`。',
    approaches: [
      {
        name: '思路一：路径压缩并查集（唯一必背模板）',
        author: '本篇主线解法',
        idea: '`fa[x]` 指向 x 的父节点，根节点的父节点是自己。`find(x)` 一路往上走到根，回程时把沿途每个点直接挂到根上（路径压缩），下次再查就是一步。合并就是把一个根挂到另一个根下。',
        complexity: '单次操作均摊 O(α(n))，α 反阿克曼函数，n ≤ 10⁵ 时不超过 4；总复杂度 O((n + m)α(n))',
        code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int fa[N];

int find(int x) {
    if (fa[x] == x) return x;
    return fa[x] = find(fa[x]);   // 压缩：回程顺手把 x 挂到根上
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
}`
      },
      {
        name: '思路二：按秩（大小）合并 + 路径压缩（极限数据更稳）',
        author: '本篇主线解法',
        idea: '合并时不要无脑把一个根挂到另一个根，而是比较两棵树的高度（或节点数），矮的挂到高的下面，这样树高增长最慢。配上路径压缩后理论复杂度几乎不变，但常数更小，也能防止人为构造的「链状合并」把树拉长。',
        complexity: '单次操作 O(α(n))，实测比只写压缩再快一点点；空间多一个 rank/size 数组',
        code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int fa[N], sz[N];

int find(int x) { return fa[x] == x ? x : fa[x] = find(fa[x]); }

void unite(int a, int b) {
    a = find(a); b = find(b);
    if (a == b) return;
    if (sz[a] < sz[b]) swap(a, b);   // 小的挂到大的下面
    fa[b] = a;
    sz[a] += sz[b];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 1; i <= n; i++) { fa[i] = i; sz[i] = 1; }
    while (m--) {
        int op, a, b;
        cin >> op >> a >> b;
        if (op == 1) unite(a, b);
        else cout << (find(a) == find(b) ? "YES" : "NO") << '\\n';
    }
    return 0;
}`
      },
      {
        name: '思路三：迭代版 find（怕递归爆栈的保守写法）',
        author: '进阶向',
        idea: '把递归改成两趟循环：第一趟一路向上找到根，第二趟从 x 重新走到根，沿途全部改成直接指向根。完全不依赖函数调用栈，节点再多也不会爆栈；代码只多三行，适合当作肌肉记忆版本。',
        complexity: '单次 O(α(n))，常数略大于递归版（多一趟走），但没有栈溢出风险',
        code: `#include <bits/stdc++.h>
using namespace std;

const int N = 100005;
int fa[N];

int find(int x) {
    int r = x;
    while (fa[r] != r) r = fa[r];        // 第一趟：找根
    while (fa[x] != r) {                  // 第二趟：沿途压平
        int nxt = fa[x];
        fa[x] = r;
        x = nxt;
    }
    return r;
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
        if (op == 1) {
            int ra = find(a), rb = find(b);
            if (ra != rb) fa[ra] = rb;
        } else {
            cout << (find(a) == find(b) ? "YES" : "NO") << '\\n';
        }
    }
    return 0;
}`
      }
    ]
  },

  'ORI-31': {
    pid: 'ORI-31', title: '由前序中序求后序', level: '普及/提高-',
    intro: '给前序（根左右）和中序（左根右），要后序（左右根）。这题唯一的钥匙是：前序的第一个元素一定是根；拿这个根去中序里一刀切两半，左边就是左子树的所有节点，右边是右子树的所有节点；两边长度又反过来告诉你前序里哪一段属于左子树。于是整道题变成分治。',
    pitfalls: [
      '左子树前序区间的右端点写成 `pl + left + 1`，多吃了根之后的第一个右子树节点，答案随机错、还可能越界。正确是 `pl + 1` 到 `pl + left`。',
      '递归边界写成 `pl >= pr`，等于漏掉「只有一个节点」的子树，那个节点永远不会被输出。必须写 `pl > pr` 才 return。',
      '输出语句放在两次递归之前，那打出来的是前序遍历而不是后序。后序的灵魂就是「先左、再右、最后才轮到自己」。',
      '中序起点 `il`、终点 `ir` 只用来限制搜索范围；`while (ino[k] != root) k++` 如果不加 `k <= ir` 的保护，输入不合法时会死循环（本题保证合法，但改题时容易踩）。',
      '`n = 1000` 用线性扫描找根，最坏 O(n²) = 10⁶ 次比较，完全够用；一旦 n 提到 10⁵，必须先用哈希表把每个值的位置预处理出来，否则 TLE。'
    ],
    variants: '① 给中序和后序求前序：对称，后序的最后一个是根。② 给前序和后序求中序：答案可能不唯一（单孩子时左右难分），要输出所有可能或按字典序最小。③ 求树高、叶子数、每层节点数：同一套分治里顺手统计即可。④ 已知前序中序判断是否合法：递归时若找不到根就返回非法。',
    approaches: [
      {
        name: '思路一：分治 + 线性找根（模板，够用且最好背）',
        author: '本篇主线解法',
        idea: '递归函数带四个参数：前序区间 `[pl, pr]` 和中序区间 `[il, ir]`。根是 `pre[pl]`，在中序里扫到它的位置 k，左子树长度 `left = k - il`。于是左子树是前序 `[pl+1, pl+left]` / 中序 `[il, k-1]`，右子树是前序 `[pl+left+1, pr]` / 中序 `[k+1, ir]`。递归完两边再输出根，就是后序。',
        complexity: '时间 O(n²) 最坏（是一条链时每次只切掉一个节点，每次扫描 O(n)）；空间 O(n) 递归栈。n ≤ 1000 时 10⁶ 次操作，稳过',
        code: `#include <bits/stdc++.h>
using namespace std;

int n;
int pre[1005], ino[1005];

void dfs(int pl, int pr, int il, int ir) {
    if (pl > pr) return;                 // 空区间，直接回
    int root = pre[pl];
    int k = il;
    while (ino[k] != root) k++;
    int left = k - il;                   // 左子树节点数
    dfs(pl + 1, pl + left, il, k - 1);   // 左
    dfs(pl + left + 1, pr, k + 1, ir);   // 右
    cout << root << ' ';                 // 根：最后输出才是后序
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
}`
      },
      {
        name: '思路二：哈希预处理位置，O(n) 建树（n 变大也不怕）',
        author: '本篇主线解法',
        idea: '既然每次的瓶颈是「在中序里找根」，那就先花 O(n) 把「值 → 中序下标」的映射打好，之后每次 O(1) 取位置，整体复杂度降到 O(n)。这是把模板题升级到 10⁵ 数据量的标准做法，也是很多真题真正的考点。',
        complexity: '时间 O(n)，预处理 + 每个节点访问一次；空间 O(n) 存 pos 数组',
        code: `#include <bits/stdc++.h>
using namespace std;

const int N = 200005;
int n;
int pre[N], ino[N], pos[N];

void dfs(int pl, int pr, int il, int ir) {
    if (pl > pr) return;
    int root = pre[pl];
    int k = pos[root];           // O(1) 拿到根在中序里的位置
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
    for (int i = 1; i <= n; i++) { cin >> ino[i]; pos[ino[i]] = i; }
    dfs(1, n, 1, n);
    cout << '\\n';
    return 0;
}`
      },
      {
        name: '思路三：不递归，用栈模拟（怕栈溢出 / 想练手的选择）',
        author: '进阶向',
        idea: '把递归的四个参数打包成结构体压进栈，往后序结果数组里填。所有子树处理完之后，根被最后压入 `post`（因为我们是「先压右、再压左、最后压根」到栈里，弹出来正好是左→右→根？——注意这里要反一下：为了让根最后输出，采用「访问根就写答案」的做法必须保证左右已处理，所以这里用「三次状态」标记法最稳）。这题 n ≤ 1000 不值得这么写，但它是把递归题吃透的最好练习。',
        complexity: '时间 O(n²) 同思路一（找根仍是线性扫）；空间 O(n) 显式栈，不会爆系统栈',
        code: `#include <bits/stdc++.h>
using namespace std;

int n;
int pre[1005], ino[1005];

struct Task { int pl, pr, il, ir, state; };  // state 0=第一次来 1=左好了 2=右也好了

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> pre[i];
    for (int i = 1; i <= n; i++) cin >> ino[i];
    vector<Task> st;
    vector<int> post;
    st.push_back({1, n, 1, n, 0});
    while (!st.empty()) {
        Task t = st.back(); st.pop_back();
        if (t.pl > t.pr) continue;
        int root = pre[t.pl];
        int k = t.il;
        while (ino[k] != root) k++;
        int left = k - t.il;
        if (t.state == 0) {          // 先处理左子树
            st.push_back({t.pl, t.pr, t.il, t.ir, 1});
            st.push_back({t.pl + 1, t.pl + left, t.il, k - 1, 0});
        } else if (t.state == 1) {   // 左好了，再处理右子树
            st.push_back({t.pl, t.pr, t.il, t.ir, 2});
            st.push_back({t.pl + left + 1, t.pr, k + 1, t.ir, 0});
        } else {                     // 左右都好了，才轮到自己
            post.push_back(root);
        }
    }
    for (int x : post) cout << x << ' ';
    cout << '\\n';
    return 0;
}`
      }
    ]
  }
};
