// 本站原创题解 · 第二批（按题号顺序 P1002 起）
// 每题 3 种思路，代码均通过 g++ -O2 编译与样例自测。
export const EDITORIALS2 = {
  P1002: {
    pid: 'P1002',
    title: '过河卒',
    level: '普及-',
    intro: '棋盘上只能向右、向下走，马控制九个点不能落脚。这是「路径计数 + 障碍」的模板题，关键是想清楚：到某点的方案数只由上方和左方决定。',
    pitfalls: [
      '答案会超过 int：20×20 的棋盘方案数可达 1.37×10¹¹，dp 必须用 long long。',
      '马控制的九个点包含马自己站的格子，漏掉它就会多算一条路。',
      '如果 (0,0) 正好被马控制，答案应为 0；一维写法里初始化 dp[0]=1 后必须先判障碍。',
      '行列都从 0 开始，边界判断写 i>=0 && i<=n，别习惯性写成 1 到 n。',
    ],
    variants: '把「只能向右下」改成「可以向右、向下、向右下」；或者棋盘上加入若干必踩点，要求路径经过它们。',
    approaches: [
      {
        name: '思路一：二维 DP，逐格推',
        idea: '设 dp[i][j] 为从 (0,0) 走到 (i,j) 的方案数。因为只能向右或向下，最后一步要么从上面来、要么从左面来，所以 dp[i][j] = dp[i-1][j] + dp[i][j-1]；如果这个点被马控制，方案数直接是 0。边界 (0,0) 记为 1，表示「站着不动」也是一种走法。先标出马控制的九个点，再按行列顺序推一遍即可。',
        complexity: '时间 O(nm)，空间 O(nm)，n,m ≤ 20',
        code: `#include <bits/stdc++.h>
using namespace std;

long long dp[25][25];
bool block[25][25];

int main() {
    int n, m, hx, hy;
    cin >> n >> m >> hx >> hy;
    int dx[9] = {0, -2, -1, 1, 2, 2, 1, -1, -2};
    int dy[9] = {0, 1, 2, 2, 1, -1, -2, -2, -1};
    for (int i = 0; i < 9; i++) {
        int x = hx + dx[i], y = hy + dy[i];
        if (x >= 0 && x <= n && y >= 0 && y <= m) block[x][y] = true;
    }

    for (int i = 0; i <= n; i++) {
        for (int j = 0; j <= m; j++) {
            if (block[i][j]) { dp[i][j] = 0; continue; }
            if (i == 0 && j == 0) { dp[i][j] = 1; continue; }
            long long s = 0;
            if (i > 0) s += dp[i - 1][j];
            if (j > 0) s += dp[i][j - 1];
            dp[i][j] = s;
        }
    }
    cout << dp[n][m] << endl;
    return 0;
}`
      },
      {
        name: '思路二：滚动一维数组',
        idea: '推第 i 行时只用到第 i-1 行和本行左边一格，所以把「行」这一维压掉：dp[j] 在更新前存的是上一行同列的值，更新后变成本行。转移写成 dp[j] = dp[j]（上）+ dp[j-1]（左），遇到障碍就清零。省掉一维空间，也顺带说明二维写法里两个方向是独立可加的。',
        complexity: '时间 O(nm)，空间 O(m)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m, hx, hy;
    cin >> n >> m >> hx >> hy;
    bool block[25][25] = {false};
    int dx[9] = {0, -2, -1, 1, 2, 2, 1, -1, -2};
    int dy[9] = {0, 1, 2, 2, 1, -1, -2, -2, -1};
    for (int i = 0; i < 9; i++) {
        int x = hx + dx[i], y = hy + dy[i];
        if (x >= 0 && x <= n && y >= 0 && y <= m) block[x][y] = true;
    }

    long long dp[25] = {0};
    dp[0] = 1;
    for (int i = 0; i <= n; i++) {
        for (int j = 0; j <= m; j++) {
            if (block[i][j]) { dp[j] = 0; continue; }
            if (i == 0 && j == 0) continue;
            dp[j] = dp[j] + (j > 0 ? dp[j - 1] : 0);
        }
    }
    cout << dp[m] << endl;
    return 0;
}`
      },
      {
        name: '思路三：记忆化搜索，从终点往回要',
        idea: '把「我到终点有多少种走法」反过来问：「从终点退到我，有多少条路」。dfs(x,y) 返回 (0,0) 到 (x,y) 的方案数，边界是 x<0 或 y<0 返回 0、(0,0) 返回 1。算过的格子存进 memo，避免同一格被重复展开。搜索写法更贴近递归定义，也方便以后加「不能连续转向」这类额外限制。',
        complexity: '时间 O(nm)，空间 O(nm)',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, m;
long long memo[25][25];
bool vis[25][25], block[25][25];

long long dfs(int x, int y) {
    if (x < 0 || y < 0) return 0;
    if (block[x][y]) return 0;
    if (x == 0 && y == 0) return 1;
    if (vis[x][y]) return memo[x][y];
    vis[x][y] = true;
    return memo[x][y] = dfs(x - 1, y) + dfs(x, y - 1);
}

int main() {
    int hx, hy;
    cin >> n >> m >> hx >> hy;
    int dx[9] = {0, -2, -1, 1, 2, 2, 1, -1, -2};
    int dy[9] = {0, 1, 2, 2, 1, -1, -2, -2, -1};
    for (int i = 0; i < 9; i++) {
        int x = hx + dx[i], y = hy + dy[i];
        if (x >= 0 && x <= n && y >= 0 && y <= m) block[x][y] = true;
    }
    cout << dfs(n, m) << endl;
    return 0;
}`
      }
    ]
  },

  P1004: {
    pid: 'P1004',
    title: '方格取数',
    level: '普及+/提高',
    intro: '从左上到右下走两次，取过的数只能算一次，求最大和。核心技巧是：让两个人同时走，把「先后两次」变成「同一步的两个位置」，这样重复格子才好判重。',
    pitfalls: [
      '两个人必须同步走，转移前要判 i+j == k+l，否则会从不同步数的状态转移。',
      '两人落在同一格时该格只能加一次，这是整道题的核心。',
      '输入以 0 0 0 结束，读到 0 不能当成有效格子。',
      '三维写法里 y = s - x 可能越界，continue 之前不要访问数组。',
    ],
    variants: '改成取三次数（三个人同步走）；或格子里有负数，要求恰好取 k 个格子。',
    approaches: [
      {
        name: '思路一：四维 DP，两人同步走',
        idea: '设 dp[i][j][k][l] 表示第一个人走到 (i,j)、第二个人走到 (k,l) 时的最大收益。两人同时从 (1,1) 出发、同时走一步，所以必须满足 i+j = k+l。转移从两人的「上一步」组合而来，共四种。若两人落在同一格，该格的值只加一次。答案在 dp[n][n][n][n]。',
        complexity: '时间 O(n^4)，空间 O(n^4)，n ≤ 9 完全够用',
        code: `#include <bits/stdc++.h>
using namespace std;

int a[12][12], dp[12][12][12][12];

int main() {
    int n;
    cin >> n;
    int x, y, v;
    while (cin >> x >> y >> v && (x || y || v)) a[x][y] = v;

    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= n; j++)
            for (int k = 1; k <= n; k++)
                for (int l = 1; l <= n; l++) {
                    if (i + j != k + l) continue;
                    int best = max(max(dp[i - 1][j][k - 1][l], dp[i - 1][j][k][l - 1]),
                                   max(dp[i][j - 1][k - 1][l], dp[i][j - 1][k][l - 1]));
                    dp[i][j][k][l] = best + a[i][j] + ((i == k && j == l) ? 0 : a[k][l]);
                }
    cout << dp[n][n][n][n] << endl;
    return 0;
}`
      },
      {
        name: '思路二：按步数压成三维',
        idea: '既然两人同步，就用步数 s 代替其中一个坐标：第一个人在 (x1, s-x1)，第二个人在 (x2, s-x2)。状态变成 dp[s][x1][x2]，s 从 2 走到 2n。四种转移对应两人各自「向下」或「向右」。这一维压缩把空间从 n^4 降到 n^3，是大规模棋盘上更常用的写法。',
        complexity: '时间 O(n^3)，空间 O(n^3)',
        code: `#include <bits/stdc++.h>
using namespace std;

int a[12][12], dp[25][12][12];

int main() {
    int n;
    cin >> n;
    int x, y, v;
    while (cin >> x >> y >> v && (x || y || v)) a[x][y] = v;

    for (int s = 2; s <= 2 * n; s++) {
        for (int x1 = 1; x1 <= n; x1++) {
            int y1 = s - x1;
            if (y1 < 1 || y1 > n) continue;
            for (int x2 = 1; x2 <= n; x2++) {
                int y2 = s - x2;
                if (y2 < 1 || y2 > n) continue;
                int best = max(max(dp[s - 1][x1 - 1][x2 - 1], dp[s - 1][x1 - 1][x2]),
                               max(dp[s - 1][x1][x2 - 1], dp[s - 1][x1][x2]));
                dp[s][x1][x2] = best + a[x1][y1] + (x1 == x2 ? 0 : a[x2][y2]);
            }
        }
    }
    cout << dp[2 * n][n][n] << endl;
    return 0;
}`
      },
      {
        name: '思路三：记忆化搜索（四维状态）',
        idea: '把「两个人还剩多少收益」写成递归：f(i,j,k,l) 表示两人在 (i,j)、(k,l) 时，从起点累计到这里的最大收益；从终点往回退，每次退一步，取四种前驱的最大值。加 vis 判重，思路和第一版等价，但写起来更像分治，调参时更容易加条件（比如限制某格只能走一次）。',
        complexity: '时间 O(n^4)，空间 O(n^4)',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, a[12][12];
int memo[12][12][12][12];
bool vis[12][12][12][12];

int f(int i, int j, int k, int l) {
    if (i < 1 || j < 1 || k < 1 || l < 1) return 0;
    if (i + j != k + l) return 0;
    if (vis[i][j][k][l]) return memo[i][j][k][l];
    vis[i][j][k][l] = true;
    int best = max(max(f(i - 1, j, k - 1, l), f(i - 1, j, k, l - 1)),
                   max(f(i, j - 1, k - 1, l), f(i, j - 1, k, l - 1)));
    int add = a[i][j] + ((i == k && j == l) ? 0 : a[k][l]);
    return memo[i][j][k][l] = best + add;
}

int main() {
    cin >> n;
    int x, y, v;
    while (cin >> x >> y >> v && (x || y || v)) a[x][y] = v;
    cout << f(n, n, n, n) << endl;
    return 0;
}`
      }
    ]
  },

  P1006: {
    pid: 'P1006',
    title: '传纸条',
    level: '普及+/提高',
    intro: '和方格取数几乎同构：从左上送一张纸条到右下，再从右下送回左上，两条路径不能重复经过同一人（起点终点除外）。把「来回」看成「两个人同时从左上走到右下」，问题立刻变成同类 DP。',
    pitfalls: [
      '往返等价于两人同时从左上走到右下，这个等价性要能说清楚：任何一组合法往返都能拆成两条不相交路径。',
      '终点和起点两人重合，只能算一次。',
      '递归版越界要返回极小值（如 -1e9），返回 0 会把非法路径当成合法。',
      '行列不相等时，列号范围是 1..n，别把 m、n 写反。',
    ],
    variants: '三个人同时传纸条；或允许重复经过同一格但好感度只算一次。',
    approaches: [
      {
        name: '思路一：三维 DP（步数 + 两个行号）',
        idea: '两个人同时从 (1,1) 出发，步数 s 相同，于是列号可以由 s 和行号算出。dp[s][i][j] 表示走了 s 步、两人分别在第 i 行和第 j 行时的最大好感度。转移取两人各走一步的四种组合，若两人同格只加一次。终点 (m,n) 对应 s = m+n。',
        complexity: '时间 O((m+n)·m²)，m,n ≤ 50',
        code: `#include <bits/stdc++.h>
using namespace std;

int a[55][55], dp[110][55][55];

int main() {
    int m, n;
    cin >> m >> n;
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) cin >> a[i][j];

    for (int s = 2; s <= m + n; s++) {
        for (int i = 1; i <= m; i++) {
            int j = s - i;
            if (j < 1 || j > n) continue;
            for (int k = 1; k <= m; k++) {
                int l = s - k;
                if (l < 1 || l > n) continue;
                int best = max(max(dp[s - 1][i - 1][k - 1], dp[s - 1][i - 1][k]),
                               max(dp[s - 1][i][k - 1], dp[s - 1][i][k]));
                dp[s][i][k] = best + a[i][j] + (i == k ? 0 : a[k][l]);
            }
        }
    }
    cout << dp[m + n][m][m] << endl;
    return 0;
}`
      },
      {
        name: '思路二：四维 DP，直接照定义写',
        idea: '不压缩步数，直接 dp[i][j][k][l]：一个人在 (i,j)，另一个人在 (k,l)。只有在 i+j == k+l 时状态才合法。四种前驱转移和方格取数一模一样，区别只是终点是 (m,n)、行列不等长。先把定义写对，再考虑优化，是调试这类题最稳的顺序。',
        complexity: '时间 O(m²n²)，空间 O(m²n²)',
        code: `#include <bits/stdc++.h>
using namespace std;

int a[55][55];
int dp[55][55][55][55];

int main() {
    int m, n;
    cin >> m >> n;
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) cin >> a[i][j];

    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            for (int k = 1; k <= m; k++)
                for (int l = 1; l <= n; l++) {
                    if (i + j != k + l) continue;
                    int best = max(max(dp[i - 1][j][k - 1][l], dp[i - 1][j][k][l - 1]),
                                   max(dp[i][j - 1][k - 1][l], dp[i][j - 1][k][l - 1]));
                    dp[i][j][k][l] = best + a[i][j] + ((i == k && j == l) ? 0 : a[k][l]);
                }
    cout << dp[m][n][m][n] << endl;
    return 0;
}`
      },
      {
        name: '思路三：记忆化搜索，自上而下',
        idea: '用 f(i,j,k,l) 表示两人分别走到 (i,j)、(k,l) 时的最大累计好感度，边界越界返回极小值，起点返回 0。相比递推，搜索版可以先判断 i+j==k+l 再展开，代码里「同格只算一次」这条规则也只写一处，改题意时不容易漏。',
        complexity: '时间 O(m²n²)，空间 O(m²n²)',
        code: `#include <bits/stdc++.h>
using namespace std;

int m, n, a[55][55];
int memo[55][55][55][55];
bool vis[55][55][55][55];

int f(int i, int j, int k, int l) {
    if (i < 1 || j < 1 || k < 1 || l < 1 || i > m || j > n || k > m || l > n) return -1e9;
    if (i + j != k + l) return -1e9;
    if (i == 1 && j == 1 && k == 1 && l == 1) return a[1][1];
    if (vis[i][j][k][l]) return memo[i][j][k][l];
    vis[i][j][k][l] = true;
    int best = max(max(f(i - 1, j, k - 1, l), f(i - 1, j, k, l - 1)),
                   max(f(i, j - 1, k - 1, l), f(i, j - 1, k, l - 1)));
    return memo[i][j][k][l] = best + a[i][j] + ((i == k && j == l) ? 0 : a[k][l]);
}

int main() {
    cin >> m >> n;
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) cin >> a[i][j];
    cout << f(m, n, m, n) << endl;
    return 0;
}`
      }
    ]
  },

  P1009: {
    pid: 'P1009',
    title: '阶乘之和',
    level: '普及-',
    intro: '求 1!+2!+…+n!，n ≤ 50。50! 有 65 位，long long 装不下，是一道标准的高精度入门题：只需要「大数乘小数」和「大数加大数」两个操作。',
    pitfalls: [
      '50! 有 65 位，数组按 300 位开足够，别只开 100。',
      '压位写法输出时除最高位外都要补前导零，否则 10000 会显示成 1。',
      '阶乘要一路保留、逐次乘 i，不要每次从 1 重新乘。',
      'n=1 时答案是 1，注意 sum 的初始位数。',
    ],
    variants: '只求 n! 本身；或求 1!+2!+…+n! 的末三位（可以只保留后几位）。',
    approaches: [
      {
        name: '思路一：十进制数组，竖式模拟',
        idea: '用 int 数组一位存一个十进制数字，低位在前。求 i! 时把上一步的阶乘每一位乘 i 再处理进位；累加时把当前阶乘加到总和数组上，同样处理进位。最后从最高位倒着输出。这是最直观的高精度写法，缺点是每位只存 0~9，效率低但 n=50 完全无感。',
        complexity: '时间 O(n·位数)，空间 O(位数)',
        code: `#include <cstdio>

int fact[300] = {0}, sum[300] = {0};

int main() {
    int n;
    scanf("%d", &n);
    fact[0] = 1;
    int fl = 1, sl = 1;
    for (int i = 1; i <= n; i++) {
        int carry = 0;
        for (int j = 0; j < fl; j++) {
            int t = fact[j] * i + carry;
            fact[j] = t % 10;
            carry = t / 10;
        }
        while (carry) { fact[fl++] = carry % 10; carry /= 10; }

        int len = fl > sl ? fl : sl;
        carry = 0;
        for (int j = 0; j < len; j++) {
            int t = sum[j] + fact[j] + carry;
            sum[j] = t % 10;
            carry = t / 10;
        }
        sl = len;
        while (carry) { sum[sl++] = carry % 10; carry /= 10; }
    }
    for (int i = sl - 1; i >= 0; i--) printf("%d", sum[i]);
    puts("");
    return 0;
}`
      },
      {
        name: '思路二：压位高精度（万进制）',
        idea: '既然十进制一位只用到 0~9 很浪费，就一次存 4 位、以 10000 为底做竖式。数组长度缩到 1/4，乘法进位用 int 就够。输出时最高位直接打印，其余位必须补足 4 位前导零——这是压位写法最容易翻车的地方。',
        complexity: '时间 O(n·位数/4)，空间 O(位数/4)',
        code: `#include <cstdio>

const int BASE = 10000;
int fact[100] = {1}, sum[100] = {0};

int main() {
    int n;
    scanf("%d", &n);
    int fl = 1, sl = 1;
    for (int i = 1; i <= n; i++) {
        int carry = 0;
        for (int j = 0; j < fl; j++) {
            long long t = 1LL * fact[j] * i + carry;
            fact[j] = t % BASE;
            carry = t / BASE;
        }
        while (carry) { fact[fl++] = carry % BASE; carry /= BASE; }

        int len = fl > sl ? fl : sl;
        carry = 0;
        for (int j = 0; j < len; j++) {
            int t = sum[j] + fact[j] + carry;
            sum[j] = t % BASE;
            carry = t / BASE;
        }
        sl = len;
        while (carry) { sum[sl++] = carry % BASE; carry /= BASE; }
    }
    printf("%d", sum[sl - 1]);
    for (int i = sl - 2; i >= 0; i--) printf("%04d", sum[i]);
    puts("");
    return 0;
}`
      },
      {
        name: '思路三：用字符串做大数',
        idea: '把大数存成十进制字符串，写 mul(string, int) 和 add(string, string) 两个函数：乘法从右往左逐位乘、逐位进位，加法对齐末位相加。好处是不用预估数组长度，缺点是字符串拼接多、常数大。适合先把「大数运算」这件事和数组下标解耦，理解清楚再换数组。',
        complexity: '时间 O(n·位数)，常数比数组版大',
        code: `#include <bits/stdc++.h>
using namespace std;

string mul(string a, int b) {
    int carry = 0;
    for (int i = (int)a.size() - 1; i >= 0; i--) {
        int t = (a[i] - '0') * b + carry;
        a[i] = char('0' + t % 10);
        carry = t / 10;
    }
    while (carry) { a = char('0' + carry % 10) + a; carry /= 10; }
    return a;
}

string add(string a, string b) {
    string r;
    int i = a.size() - 1, j = b.size() - 1, carry = 0;
    while (i >= 0 || j >= 0 || carry) {
        int t = carry;
        if (i >= 0) t += a[i--] - '0';
        if (j >= 0) t += b[j--] - '0';
        r += char('0' + t % 10);
        carry = t / 10;
    }
    reverse(r.begin(), r.end());
    return r;
}

int main() {
    int n;
    cin >> n;
    string f = "1", s = "0";
    for (int i = 1; i <= n; i++) {
        f = mul(f, i);
        s = add(s, f);
    }
    cout << s << endl;
    return 0;
}`
      }
    ]
  },

  P1010: {
    pid: 'P1010',
    title: '幂次方',
    level: '普及-',
    intro: '把一个数按二进制拆成 2 的幂之和，指数继续递归拆，直到只剩 2(0) 和 2。输出格式极其严格：括号、加号一个都不能错。',
    pitfalls: [
      '2(0) 表示 1，2 表示 2，这两个写法不能混。',
      '加号只出现在两项之间，最后一项后面不能有 +。',
      '每个 2( 都要有对应的 )，括号层级错一个整串就错。',
      '必须从高位往低位输出，指数才是降序。',
    ],
    variants: '改成三进制下的幂表示；或要求按指数升序输出。',
    approaches: [
      {
        name: '思路一：递归分解，从高位往低位拼',
        idea: '先看 n 的二进制里哪些位是 1。对每个 1，指数 k 对应一项：k=0 写 2(0)，k=1 写 2，k≥2 写 2( 递归处理 k )。项与项之间用 + 连接。因为是从高位往低位扫，输出的项天然按指数降序，正好符合题目要求的顺序。',
        complexity: '时间 O(log²n)，空间 O(logn)',
        code: `#include <bits/stdc++.h>
using namespace std;

string f(int n) {
    if (n == 0) return "0";
    string r;
    bool first = true;
    for (int k = 30; k >= 0; k--) {
        if (!((n >> k) & 1)) continue;
        if (!first) r += "+";
        first = false;
        if (k == 0) r += "2(0)";
        else if (k == 1) r += "2";
        else r += "2(" + f(k) + ")";
    }
    return r;
}

int main() {
    int n;
    cin >> n;
    cout << f(n) << endl;
    return 0;
}`
      },
      {
        name: '思路二：预处理每个 2^k 的写法，再拼',
        idea: '把「值 2^k 该怎么写」提前算成字符串 term[k]：term[0]=2(0)、term[1]=2、term[k]=2( 加上 k 的二进制分解 )。k 从 2 开始递增，每个 term[k] 只用得到更小的 term[b]，所以一趟循环就能全部算完。主串只需按 n 的二进制位从高到低取 term[k] 用 + 连接，不再递归。',
        complexity: '时间 O(log²n)，空间 O(logn)',
        code: `#include <bits/stdc++.h>
using namespace std;

string term[20];  // term[k] 表示值 2^k 的写法

int main() {
    for (int k = 0; k <= 15; k++) {
        if (k == 0) { term[k] = "2(0)"; continue; }
        if (k == 1) { term[k] = "2"; continue; }
        string inner;
        bool first = true;
        for (int b = 14; b >= 0; b--) {
            if (!((k >> b) & 1)) continue;
            if (!first) inner += "+";
            first = false;
            inner += term[b];
        }
        term[k] = "2(" + inner + ")";
    }

    int n;
    cin >> n;
    string ans;
    bool first = true;
    for (int k = 14; k >= 0; k--) {
        if (!((n >> k) & 1)) continue;
        if (!first) ans += "+";
        first = false;
        ans += term[k];
    }
    cout << ans << endl;
    return 0;
}`
      },
      {
        name: '思路三：显式栈，不用递归',
        idea: '递归的调用栈可以自己用 vector 模拟：每个帧记录「当前指数 k、还没处理到第几位、是不是第一个输出的项、结束时要不要补右括号」。遇到 k≥2 就输出 2(、把一个新帧压栈；某个帧的二进制位取完了就补 ) 并弹栈。这样能精确控制括号闭合的位置，也不会因为递归深度限制出问题。',
        complexity: '时间 O(log²n)，空间 O(logn)',
        code: `#include <bits/stdc++.h>
using namespace std;

struct Frame {
    int k;        // 当前要分解的数（指数）
    int ptr;      // 下一个待检查的二进制位
    bool first;   // 是否还没输出过项
    bool close;   // 结束时是否需要补右括号
};

int main() {
    int n;
    cin >> n;

    string out;
    vector<Frame> st;
    st.push_back({n, 14, true, false});

    while (!st.empty()) {
        int idx = (int)st.size() - 1;
        int b = -1;
        for (int i = st[idx].ptr; i >= 0; i--) {
            if ((st[idx].k >> i) & 1) { b = i; break; }
        }
        if (b < 0) {
            if (st[idx].close) out += ")";
            st.pop_back();
            continue;
        }
        st[idx].ptr = b - 1;
        if (!st[idx].first) out += "+";
        st[idx].first = false;

        if (b == 0) out += "2(0)";
        else if (b == 1) out += "2";
        else {
            out += "2(";
            st.push_back({b, 14, true, true});
        }
    }
    cout << out << endl;
    return 0;
}`
      }
    ]
  },

  P1011: {
    pid: 'P1011',
    title: '车站',
    level: '普及-',
    intro: '上车人数按斐波那契式规律增长，但第 2 站的上车人数未知。所有站的人数其实都是 a 和 b 的线性组合，用「系数递推」把 b 解出来，是这道题最漂亮的做法。',
    pitfalls: [
      '第 2 站上车和下车人数相同，都记为 b，漏掉下车那一项方程就错。',
      '第 n 站所有人下车，所以 m 等于第 n-1 站开出时的人数。',
      '只有当 n≥5 时 b 的系数才不为 0，n=4 时方程退化、b 不唯一。',
      '人数增长很快，a、b、m 用 long long 更稳。',
    ],
    variants: '已知第 2 站人数求终点人数；或给多组 (n,a,m,x) 批量求解。',
    approaches: [
      {
        name: '思路一：系数递推，解出第 2 站人数',
        idea: '设第 2 站上、下车人数都是 b。把每站的「上车人数」「下车人数」「车上人数」都写成 pa·a + pb·b 的形式，系数按题意递推：第 i 站上车 = 前两站上车之和，下车 = 上一站上车。终点前一站开出时人数等于 m，于是得到一个关于 b 的一元一次方程，解出 b 后代回第 x 站即可。',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, a, m, x;
    cin >> n >> a >> m >> x;

    long long ua[30] = {0}, ub[30] = {0}, da[30] = {0}, db[30] = {0};
    long long sa[30] = {0}, sb[30] = {0};

    ua[1] = 1; ub[1] = 0;          // 第 1 站上车 a
    da[1] = 0; db[1] = 0;
    ua[2] = 0; ub[2] = 1;          // 第 2 站上车 b
    da[2] = 0; db[2] = 1;          // 第 2 站下车 b

    for (int i = 3; i <= n; i++) {
        ua[i] = ua[i - 1] + ua[i - 2];
        ub[i] = ub[i - 1] + ub[i - 2];
        da[i] = ua[i - 1];
        db[i] = ub[i - 1];
    }
    for (int i = 1; i <= n; i++) {
        sa[i] = sa[i - 1] + ua[i] - da[i];
        sb[i] = sb[i - 1] + ub[i] - db[i];
    }

    // 第 n 站全部下车，人数 m 等于第 n-1 站开出时的人数
    long long b = (m - sa[n - 1] * a) / sb[n - 1];
    cout << sa[x] * a + sb[x] * b << endl;
    return 0;
}`
      },
      {
        name: '思路二：跑两遍模拟，线性叠加求系数',
        idea: '不用手推系数，直接写一个 simulate(a,b,upto) 算「给定 a、b 时第 upto 站开出的人数」。先跑 (a=1,b=0) 得 p，再跑 (a=0,b=1) 得 q，那么 m = p·a + q·b，直接解出 b。最后再用真实 a、b 跑第三遍得到答案。把「线性」这件事交给程序验证，不容易推错。',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

long long sim(int n, long long a, long long b, int upto) {
    vector<long long> up(n + 1), down(n + 1);
    up[1] = a; down[1] = 0;
    if (n >= 2) { up[2] = b; down[2] = b; }
    for (int i = 3; i <= n; i++) {
        up[i] = up[i - 1] + up[i - 2];
        down[i] = up[i - 1];
    }
    long long s = 0;
    for (int i = 1; i <= upto; i++) s += up[i] - down[i];
    return s;
}

int main() {
    int n, a, m, x;
    cin >> n >> a >> m >> x;
    long long p = sim(n, 1, 0, n - 1);
    long long q = sim(n, 0, 1, n - 1);
    long long b = (m - p * a) / q;
    cout << sim(n, a, b, x) << endl;
    return 0;
}`
      },
      {
        name: '思路三：枚举第 2 站人数',
        idea: '如果不想解方程，直接枚举 b 从 0 到 m，每次模拟一遍，看第 n-1 站开出人数是否等于 m，相等就找到了。m 一般不大，复杂度 O(mn) 也能过；而且这个过程能把「b 变化时人数怎么变」看得很清楚，适合用来验证思路一的解。',
        complexity: '时间 O(mn)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, a, m, x;
    cin >> n >> a >> m >> x;

    for (long long b = 0; b <= m; b++) {
        vector<long long> up(n + 1), down(n + 1);
        up[1] = a; down[1] = 0;
        if (n >= 2) { up[2] = b; down[2] = b; }
        for (int i = 3; i <= n; i++) {
            up[i] = up[i - 1] + up[i - 2];
            down[i] = up[i - 1];
        }
        long long s = 0;
        for (int i = 1; i <= n - 1; i++) s += up[i] - down[i];
        if (s == m) {
            long long ans = 0;
            for (int i = 1; i <= x; i++) ans += up[i] - down[i];
            cout << ans << endl;
            return 0;
        }
    }
    return 0;
}`
      }
    ]
  },

  P1012: {
    pid: 'P1012',
    title: '拼数',
    level: '普及+/提高',
    intro: '把 n 个正整数排成一排拼成最大的数。这不是普通排序：比较两个数谁该在前，要看「a 接 b」和「b 接 a」哪个更大。',
    pitfalls: [
      '比较规则是 a+b > b+a，不是 a > b，也不是字典序。',
      '遇到全是 0 的情况只输出一个 0（本题为正整数，但换题要注意）。',
      'sort 的比较函数必须满足严格弱序，写成 >= 会越界崩溃。',
      '拼接过长会用字符串，别转成整数。',
    ],
    variants: '拼出最小的数；或允许数字带负号（需要单独处理符号）。',
    approaches: [
      {
        name: '思路一：自定义比较函数 + sort',
        idea: '定义 a 排在 b 前面更优，当且仅当字符串 a+b 字典序大于 b+a。这个比较满足传递性（可以严格证明），所以能直接丢给 sort。全部按字符串处理，避免整数拼接溢出，也避免 9 和 90 这类前缀问题被误判。',
        complexity: '时间 O(n log n · len)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

bool cmp(const string &a, const string &b) {
    return a + b > b + a;
}

int main() {
    int n;
    cin >> n;
    vector<string> v(n);
    for (int i = 0; i < n; i++) cin >> v[i];
    sort(v.begin(), v.end(), cmp);
    for (auto &s : v) cout << s;
    cout << endl;
    return 0;
}`
      },
      {
        name: '思路二：手写冒泡，把比较规则挪到交换条件',
        idea: '排序算法换不换，比较规则都只有那一条：相邻两个若「后者接前者」更大就交换。手写冒泡的好处是逻辑全在一处，调试时能打印每一轮的结果，看清 90、9、909 这类数据是怎么一步步挪到正确位置的。n ≤ 20，O(n²) 完全够。',
        complexity: '时间 O(n²·len)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<string> v(n);
    for (int i = 0; i < n; i++) cin >> v[i];

    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (v[j] + v[j + 1] < v[j + 1] + v[j]) swap(v[j], v[j + 1]);
        }
    }
    for (auto &s : v) cout << s;
    cout << endl;
    return 0;
}`
      },
      {
        name: '思路三：无限重复比较（不拼接字符串）',
        idea: 'a+b 与 b+a 的大小关系，等价于把 a、b 各自无限循环后逐位比较。实现时两指针在 a、b 上循环走，最多比较 len(a)·len(b) 位必出结果（若一直相等说明两者是同一循环串，顺序无所谓）。这个角度能解释「为什么这个比较是良定义的」，也避免大量字符串拼接。',
        complexity: '时间 O(n²·len)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

// a 排在 b 前面是否更优
bool better(const string &a, const string &b) {
    size_t la = a.size(), lb = b.size();
    size_t L = la * lb;
    for (size_t i = 0; i < L; i++) {
        char x = a[i % la], y = b[i % lb];
        if (x != y) return x > y;
    }
    return false;
}

int main() {
    int n;
    cin >> n;
    vector<string> v(n);
    for (int i = 0; i < n; i++) cin >> v[i];

    // 插入排序，比较用 better
    for (int i = 1; i < n; i++) {
        string cur = v[i];
        int j = i - 1;
        while (j >= 0 && better(cur, v[j])) {
            v[j + 1] = v[j];
            j--;
        }
        v[j + 1] = cur;
    }
    for (auto &s : v) cout << s;
    cout << endl;
    return 0;
}`
      }
    ]
  },

  P1014: {
    pid: 'P1014',
    title: 'Cantor 表',
    level: '普及-',
    intro: '按斜线蛇形排列有理数，给序号求第 N 项。关键是先定位它在第几条斜线，再判断这条斜线是从左下往右上还是反过来。',
    pitfalls: [
      '奇数斜线从下往上、偶数斜线从上往下，方向搞反分子分母就互换。',
      'N 从 1 开始，r = N - 前 k-1 条总数，r 是 1 起算。',
      '二分别写成找最后一个满足条件的 k，否则会落到下一条斜线。',
      'sqrt 版要用循环微调，浮点误差可能让 k 偏 1。',
    ],
    variants: '按行输出整张 Cantor 表；或求第 N 项分子与分母之和。',
    approaches: [
      {
        name: '思路一：累加斜线长度，找到所在斜线',
        idea: '第 k 条斜线有 k 个数，前 k-1 条共 k(k-1)/2 个。从 k=1 开始累加，直到累计个数 ≥ N，就定位到第 k 条。再看 N 是这条斜线里的第几个（r = N - 前面总数），奇数斜线从下往上、偶数斜线从上往下，分别算出分子分母。',
        complexity: '时间 O(√N)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long N;
    cin >> N;
    long long k = 1, used = 0;
    while (used + k < N) { used += k; k++; }
    long long r = N - used;  // 第 k 条斜线里的第 r 个

    long long a, b;
    if (k % 2 == 1) { a = k - r + 1; b = r; }
    else            { a = r; b = k - r + 1; }
    cout << a << "/" << b << endl;
    return 0;
}`
      },
      {
        name: '思路二：二分定位斜线',
        idea: '前 k 条斜线的总数 f(k)=k(k+1)/2 单调递增，可以二分找最小的 k 使 f(k) ≥ N。相比线性累加，二分把定位从 O(√N) 降到 O(log N)，N 很大时差别明显。二分的边界要写清楚：找的是「第一个满足条件的 k」，所以收缩时 hi=mid、不满足时 lo=mid+1。',
        complexity: '时间 O(log N)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long N;
    cin >> N;
    long long lo = 1, hi = 2e9;
    while (lo < hi) {
        long long mid = lo + (hi - lo) / 2;
        if (mid * (mid + 1) / 2 >= N) hi = mid;
        else lo = mid + 1;
    }
    long long k = lo;
    long long used = k * (k - 1) / 2;
    long long r = N - used;

    long long a, b;
    if (k % 2 == 1) { a = k - r + 1; b = r; }
    else            { a = r; b = k - r + 1; }
    cout << a << "/" << b << endl;
    return 0;
}`
      },
      {
        name: '思路三：直接解二次方程',
        idea: '令 k(k+1)/2 ≥ N，解出 k = ⌈(√(8N+1)-1)/2⌉。用 sqrt 取近似后再微调几步，避免浮点误差把 k 算小或算大一。这是最「数学」的写法，一步到位，但要注意 8N+1 在 long long 范围内、sqrt 的舍入方向不能想当然。',
        complexity: '时间 O(1)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long N;
    cin >> N;
    long long k = (long long)ceil((sqrt(8.0 * N + 1) - 1) / 2);
    while (k * (k - 1) / 2 >= N) k--;
    while (k * (k + 1) / 2 < N) k++;

    long long used = k * (k - 1) / 2;
    long long r = N - used;
    long long a, b;
    if (k % 2 == 1) { a = k - r + 1; b = r; }
    else            { a = r; b = k - r + 1; }
    cout << a << "/" << b << endl;
    return 0;
}`
      }
    ]
  },

  P1028: {
    pid: 'P1028',
    title: '数的计算',
    level: '普及-',
    intro: '从 n 出发，每次在左边添一个不超过「最近添的数」一半的自然数，问能得到多少个数列。直接递归会指数爆炸，但只要发现 f(n) = 1 + f(1) + … + f(n/2)，就是一道线性递推。',
    pitfalls: [
      'f(1)=1，递归边界别返回 0。',
      'f(n) 依赖 f(n/2)，递推必须从小到大算。',
      'n=1000 时答案已达千位量级，用 long long。',
      '记忆化时用 vis 数组区分「没算过」和「算出来是 0」更严谨。',
    ],
    variants: '把「不超过一半」改成「不超过三分之一」；或统计长度恰好为 k 的数列个数。',
    approaches: [
      {
        name: '思路一：记忆化递归',
        idea: 'f(n) 表示以 n 开头能生成的数列个数（含 n 自己）。n 后面能接 1 到 n/2 中任意一个数 i，接上 i 之后又能生成 f(i) 个，所以 f(n) = 1 + Σf(i)。边界 f(1)=1。直接递归会重复算大量子问题，加一个 memo 数组，每个 n 只算一次。',
        complexity: '时间 O(n²)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

long long memo[1005];

long long f(int n) {
    if (n == 0) return 0;
    if (memo[n]) return memo[n];
    long long s = 1;
    for (int i = 1; i <= n / 2; i++) s += f(i);
    return memo[n] = s;
}

int main() {
    int n;
    cin >> n;
    cout << f(n) << endl;
    return 0;
}`
      },
      {
        name: '思路二：递推 + 前缀和',
        idea: '把记忆化搜索改成从小到大递推：f[i] = 1 + sum(f[1..i/2])。如果每次都重新求和是 O(n²)，但用前缀和 pre[i] = f[1]+…+f[i]，就能 O(1) 拿到区间和，整体降到 O(n)。这是「递归转递推 + 前缀和优化」的标准套路。',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

long long f[1005], pre[1005];

int main() {
    int n;
    cin >> n;
    for (int i = 1; i <= n; i++) {
        f[i] = 1 + pre[i / 2];
        pre[i] = pre[i - 1] + f[i];
    }
    cout << f[n] << endl;
    return 0;
}`
      },
      {
        name: '思路三：奇偶递推，只依赖前一项',
        idea: '观察 f(n) = 1 + Σ_{i≤n/2} f(i)。当 n 是偶数时，n/2 比 (n-1)/2 多一项 f(n/2)，所以 f(n) = f(n-1) + f(n/2)；当 n 是奇数时两者上界相同，f(n) = f(n-1)。于是只需一重循环、常数额外空间。这个规律很适合用来手算验证前几项：1,2,2,4,4,6,6,10…',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> f(n + 1, 0);
    f[1] = 1;
    for (int i = 2; i <= n; i++) {
        f[i] = f[i - 1];
        if (i % 2 == 0) f[i] += f[i / 2];
    }
    cout << f[n] << endl;
    return 0;
}`
      }
    ]
  },

  P1048: {
    pid: 'P1048',
    title: '采药',
    level: '普及-',
    intro: '给定总时间和每株药的时间、价值，每株最多采一次，求最大价值。这是 0/1 背包的原型题，也是理解「为什么一维数组要倒着更新」的最好例子。',
    pitfalls: [
      '一维写法必须倒序遍历容量，正序会变成完全背包。',
      '采药时间为 0 的草药要单独考虑，倒序循环 j>=t 时 t=0 仍会更新一次。',
      'dp 数组大小是 T+1，不是 M+1。',
      '输入顺序是先总时间 T、再草药数 M。',
    ],
    variants: '每种草药可以采无限次（完全背包，内层改正序）；或每种草药有数量上限（多重背包）。',
    approaches: [
      {
        name: '思路一：二维 DP，按物品逐件考虑',
        idea: 'dp[i][j] 表示前 i 株药、总时间不超过 j 时的最大价值。对第 i 株只有两种选择：不采，价值等于 dp[i-1][j]；采，价值等于 dp[i-1][j-t[i]] + v[i]。两者取大。初值全 0，答案 dp[M][T]。状态定义清楚，二维写法几乎不会写错，适合第一次学背包。',
        complexity: '时间 O(MT)，空间 O(MT)',
        code: `#include <bits/stdc++.h>
using namespace std;

int t[105], v[105], dp[105][1005];

int main() {
    int T, M;
    cin >> T >> M;
    for (int i = 1; i <= M; i++) cin >> t[i] >> v[i];

    for (int i = 1; i <= M; i++) {
        for (int j = 0; j <= T; j++) {
            dp[i][j] = dp[i - 1][j];
            if (j >= t[i]) dp[i][j] = max(dp[i][j], dp[i - 1][j - t[i]] + v[i]);
        }
    }
    cout << dp[M][T] << endl;
    return 0;
}`
      },
      {
        name: '思路二：一维数组，容量倒序更新',
        idea: '发现第 i 行只依赖第 i-1 行，于是把行压掉，dp[j] 表示容量 j 的最大价值。关键在倒序：正序更新时 dp[j-t[i]] 可能已经被本件物品改过，等于同一株药采了多次（变成完全背包）；倒序保证读到的是「上一件物品」的旧值。这一条是 0/1 背包最经典的坑。',
        complexity: '时间 O(MT)，空间 O(T)',
        code: `#include <bits/stdc++.h>
using namespace std;

int dp[1005];

int main() {
    int T, M;
    cin >> T >> M;
    for (int i = 1; i <= M; i++) {
        int t, v;
        cin >> t >> v;
        for (int j = T; j >= t; j--)
            dp[j] = max(dp[j], dp[j - t] + v);
    }
    cout << dp[T] << endl;
    return 0;
}`
      },
      {
        name: '思路三：记忆化搜索（采 / 不采）',
        idea: '从第 i 株药开始、剩余时间 rem，返回能获得的最大价值：不采就跳到 i+1，采就花掉 t[i] 并加上 v[i]。边界是 i>M 或 rem<0 返回 0。加 memo[i][rem] 后每个状态只算一次，复杂度和 DP 相同，但「决策树」的形状更直观，适合先想清楚再改写成递推。',
        complexity: '时间 O(MT)，空间 O(MT)',
        code: `#include <bits/stdc++.h>
using namespace std;

int M, T, t[105], v[105];
int memo[105][1005];
bool vis[105][1005];

int dfs(int i, int rem) {
    if (i > M || rem < 0) return 0;
    if (vis[i][rem]) return memo[i][rem];
    vis[i][rem] = true;
    int skip = dfs(i + 1, rem);
    int take = (rem >= t[i]) ? dfs(i + 1, rem - t[i]) + v[i] : -1;
    return memo[i][rem] = max(skip, take);
}

int main() {
    cin >> T >> M;
    for (int i = 1; i <= M; i++) cin >> t[i] >> v[i];
    cout << dfs(1, T) << endl;
    return 0;
}`
      }
    ]
  }
};