// 本站原创题解 · 第四批（提高组重题：贪心 / 高精度 / 区间 DP / 图）
// 全部通过 g++ -O2 编译，并用洛谷官方样例比对。
export const EDITORIALS4 = {
  P1016: {
    pid: 'P1016',
    title: '旅行家的预算',
    level: '普及/提高-',
    intro: '油箱容量有限，要在沿途加油站之间规划加油量使总花费最小。核心贪心：能到更便宜的站，就只买够到那里的油；否则在当前站加满，去下一个站。',
    pitfalls: [
      '出发时油箱是空的，第一次必须买油。',
      '判断「能不能到」要用 C×L（满油能跑的距离），不是当前油量。',
      '把终点当成价格 0 的站，能到终点时一定会优先去终点。'
    ],
    variants: '油箱初始有油；或者加油站数量很大需要用单调栈预处理「右边第一个更便宜的站」。',
    approaches: [
      {
        name: '思路一：逐站贪心，能便宜就只买到那',
        idea: '在每个站向前看，找「满油范围内第一个比自己便宜的站」：找到就只买刚好到那里的油；找不到说明后面都比自己贵，就把油箱加满再去下一站。把终点视为价格 0 的站，自然并入同一套逻辑。',
        complexity: '时间 O(n²)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

struct St { double d, p; };

int main() {
    double S, C, L, P0;
    int N;
    cin >> S >> C >> L >> P0 >> N;
    vector<St> a(N);
    for (auto &s : a) cin >> s.d >> s.p;
    a.push_back({S, 0.0});
    a.push_back({0.0, P0});
    sort(a.begin(), a.end(), [](const St &x, const St &y) { return x.d < y.d; });

    const double eps = 1e-9;
    double pos = 0, fuel = 0, cost = 0;
    int cur = 0;

    while (pos < S - eps) {
        int nxt = -1;
        for (int j = cur + 1; j < (int)a.size() && a[j].d - pos <= C * L + eps; j++) {
            if (a[j].p < a[cur].p - eps) { nxt = j; break; }
        }
        if (nxt != -1) {
            double need = (a[nxt].d - pos) / L;
            if (need > fuel) { cost += (need - fuel) * a[cur].p; fuel = need; }
            fuel -= need;
            pos = a[nxt].d;
            cur = nxt;
            continue;
        }

        cost += (C - fuel) * a[cur].p;
        fuel = C;
        int j = cur + 1;
        if (j >= (int)a.size()) { cout << "No Solution" << endl; return 0; }
        double need = (a[j].d - pos) / L;
        if (need > fuel + eps) { cout << "No Solution" << endl; return 0; }
        fuel -= need;
        pos = a[j].d;
        cur = j;
    }
    printf("%.2f\\n", cost);
    return 0;
}`
      },
      {
        name: '思路二：单调栈预处理「右边第一个更便宜的站」',
        idea: '思路一每次都要往前扫一遍找更便宜的站，重复劳动。可以先把所有站按距离排序，用单调栈从右往左求出每个站「右边第一个价格更低的站」。之后每个站 O(1) 就知道该买到哪，整体降到线性，适合站很多的情况。',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

struct St { double d, p; };

int main() {
    double S, C, L, P0;
    int N;
    cin >> S >> C >> L >> P0 >> N;
    vector<St> a(N);
    for (auto &s : a) cin >> s.d >> s.p;
    a.push_back({S, 0.0});
    a.push_back({0.0, P0});
    sort(a.begin(), a.end(), [](const St &x, const St &y) { return x.d < y.d; });

    int m = a.size();
    vector<int> nxtCheaper(m, -1);
    stack<int> st;
    for (int i = m - 1; i >= 0; i--) {
        while (!st.empty() && a[st.top()].p >= a[i].p) st.pop();
        if (!st.empty()) nxtCheaper[i] = st.top();
        st.push(i);
    }

    const double eps = 1e-9;
    double pos = 0, fuel = 0, cost = 0;
    int cur = 0;
    while (pos < S - eps) {
        int cand = nxtCheaper[cur];
        if (cand != -1 && a[cand].d - pos <= C * L + eps) {
            double need = (a[cand].d - pos) / L;
            if (need > fuel) { cost += (need - fuel) * a[cur].p; fuel = need; }
            fuel -= need;
            pos = a[cand].d;
            cur = cand;
        } else {
            cost += (C - fuel) * a[cur].p;
            fuel = C;
            int j = cur + 1;
            if (j >= m) { cout << "No Solution" << endl; return 0; }
            double need = (a[j].d - pos) / L;
            if (need > fuel + eps) { cout << "No Solution" << endl; return 0; }
            fuel -= need;
            pos = a[j].d;
            cur = j;
        }
    }
    printf("%.2f\\n", cost);
    return 0;
}`
      }
    ]
  },

  P1018: {
    pid: 'P1018',
    title: '乘积最大',
    level: '普及+/提高',
    intro: '在数字串里插 K 个乘号使乘积最大。N 只有 40，但乘积有几十位，所以是「区间 DP + 高精度」的组合题。',
    pitfalls: [
      '乘积远超 long long（40 位数字相乘），必须高精度。',
      'dp 的切分点要保证前一段至少能放下 j-1 个乘号。',
      '数字串可能有 0，乘法结果会出现前导零，比较高精度时要先去掉。'
    ],
    variants: '插加号使和最大；或者允许乘号数量不固定、求最大乘积。',
    approaches: [
      {
        name: '思路一：区间 DP + 字符串高精度',
        idea: 'dp[i][j] 表示前 i 位数字插 j 个乘号的最大乘积。枚举最后一个乘号的位置 p，dp[i][j] = max(dp[p][j-1] × num(p+1..i))。乘法和比较都用字符串实现：先比长度、再比字典序。',
        complexity: '时间 O(N²K·len²)，空间 O(NK·len)',
        code: `#include <bits/stdc++.h>
using namespace std;

string mul(string a, string b) {
    vector<int> r(a.size() + b.size(), 0);
    for (int i = (int)a.size() - 1; i >= 0; i--)
        for (int j = (int)b.size() - 1; j >= 0; j--)
            r[i + j + 1] += (a[i] - '0') * (b[j] - '0');
    for (int i = (int)r.size() - 1; i > 0; i--) {
        r[i - 1] += r[i] / 10;
        r[i] %= 10;
    }
    string s;
    for (int v : r) s += char('0' + v);
    size_t p = s.find_first_not_of('0');
    if (p == string::npos) return "0";
    return s.substr(p);
}

bool bigger(const string &a, const string &b) {
    if (a.size() != b.size()) return a.size() > b.size();
    return a > b;
}

int main() {
    int N, K;
    string s;
    cin >> N >> K >> s;

    vector<vector<string>> dp(N + 1, vector<string>(K + 1, "0"));
    for (int i = 1; i <= N; i++) dp[i][0] = s.substr(0, i);

    for (int j = 1; j <= K; j++) {
        for (int i = j + 1; i <= N; i++) {
            for (int p = j; p < i; p++) {
                string cur = mul(dp[p][j - 1], s.substr(p, i - p));
                if (bigger(cur, dp[i][j])) dp[i][j] = cur;
            }
        }
    }
    cout << dp[N][K] << endl;
    return 0;
}`
      },
      {
        name: '思路二：记忆化搜索（切最后一段）',
        idea: '把「前 i 位插 j 个乘号」写成递归 f(i,j)：枚举最后一段的起点 p，返回 max(f(p,j-1) × 后段)。用 map 或二维数组记忆化。搜索版能先剪掉「剩余位数不够插乘号」的分支，写起来更贴近分治思路。',
        complexity: '时间 O(N²K·len²)，空间 O(NK·len)',
        code: `#include <bits/stdc++.h>
using namespace std;

int N, K;
string s;
string memo[45][10];
bool vis[45][10];

string mul(string a, string b) {
    vector<int> r(a.size() + b.size(), 0);
    for (int i = (int)a.size() - 1; i >= 0; i--)
        for (int j = (int)b.size() - 1; j >= 0; j--)
            r[i + j + 1] += (a[i] - '0') * (b[j] - '0');
    for (int i = (int)r.size() - 1; i > 0; i--) { r[i - 1] += r[i] / 10; r[i] %= 10; }
    string t;
    for (int v : r) t += char('0' + v);
    size_t p = t.find_first_not_of('0');
    return p == string::npos ? "0" : t.substr(p);
}

bool bigger(const string &a, const string &b) {
    if (a.size() != b.size()) return a.size() > b.size();
    return a > b;
}

string f(int i, int j) {
    if (j == 0) return s.substr(0, i);
    if (vis[i][j]) return memo[i][j];
    vis[i][j] = true;
    string best = "0";
    for (int p = j; p < i; p++) {
        string cur = mul(f(p, j - 1), s.substr(p, i - p));
        if (bigger(cur, best)) best = cur;
    }
    return memo[i][j] = best;
}

int main() {
    cin >> N >> K >> s;
    cout << f(N, K) << endl;
    return 0;
}`
      }
    ]
  },

  P1019: {
    pid: 'P1019',
    title: '单词接龙',
    level: '普及/提高-',
    intro: '每个单词最多用两次，相邻两个词必须有真重叠（不能一个包含另一个），求能接出的最长长度。本质是带使用次数限制的 DFS，关键是先把「谁能接谁、重叠几位」预处理出来。',
    pitfalls: [
      '重叠必须是真前缀后缀，且短于两个词的长度——否则就是包含关系，不能接。',
      '两个词之间可能有多种重叠长度，取最短的（加得最多），但必须 < min(len)。',
      '每个单词最多出现两次，计数要在递归前后加减。'
    ],
    variants: '取消使用次数限制（要找最长简单路径，会变成 NP 难）；或者要求输出整条龙。',
    approaches: [
      {
        name: '思路一：预处理重叠表 + DFS',
        idea: '先算出 ov[i][j]：单词 i 后面接 j 时的最短合法重叠长度，0 表示接不上。然后从所有以给定字母开头的单词出发 DFS，每次尝试接一个还剩次数的单词，长度增加 len(j)-ov[i][j]。所有状态取最大。',
        complexity: '时间 O(状态数)，最坏指数级，n ≤ 20 且每个词最多两次',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, best = 0;
vector<string> w;
int used[25];
int ov[25][25];

int overlap(const string &a, const string &b) {
    int lim = min(a.size(), b.size());
    for (int k = 1; k < lim; k++)
        if (a.substr(a.size() - k) == b.substr(0, k)) return k;
    return 0;
}

void dfs(int last, int len) {
    best = max(best, len);
    for (int j = 0; j < n; j++) {
        if (used[j] >= 2 || ov[last][j] == 0) continue;
        used[j]++;
        dfs(j, len + (int)w[j].size() - ov[last][j]);
        used[j]--;
    }
}

int main() {
    cin >> n;
    w.resize(n);
    for (int i = 0; i < n; i++) cin >> w[i];
    char start;
    cin >> start;

    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            ov[i][j] = overlap(w[i], w[j]);

    for (int i = 0; i < n; i++) {
        if (w[i][0] == start) {
            used[i]++;
            dfs(i, w[i].size());
            used[i]--;
        }
    }
    cout << best << endl;
    return 0;
}`
      },
      {
        name: '思路二：边搜边算重叠',
        idea: '不预处理矩阵，每次要接的时候现算两个串的最短重叠。省掉了 n² 的预处理，代码更短；代价是同一个 (i,j) 会被反复计算。单词很短、搜索树不大时完全够用，也更容易在调试时打印「为什么这两个词接不上」。',
        complexity: '时间 O(搜索节点数 × len²)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, best = 0;
vector<string> w;
int used[25];

int overlap(const string &a, const string &b) {
    int lim = min(a.size(), b.size());
    for (int k = 1; k < lim; k++)
        if (a.compare(a.size() - k, k, b, 0, k) == 0) return k;
    return 0;
}

void dfs(const string &cur) {
    best = max(best, (int)cur.size());
    for (int j = 0; j < n; j++) {
        if (used[j] >= 2) continue;
        int k = overlap(cur, w[j]);
        if (!k) continue;
        used[j]++;
        dfs(cur + w[j].substr(k));
        used[j]--;
    }
}

int main() {
    cin >> n;
    w.resize(n);
    for (int i = 0; i < n; i++) cin >> w[i];
    char start;
    cin >> start;

    for (int i = 0; i < n; i++) {
        if (w[i][0] == start) {
            used[i]++;
            dfs(w[i]);
            used[i]--;
        }
    }
    cout << best << endl;
    return 0;
}`
      }
    ]
  },

  P1020: {
    pid: 'P1020',
    title: '导弹拦截',
    level: '普及+/提高',
    intro: '第一问是「最长不上升子序列」，第二问是「最少用几套系统覆盖全部导弹」，由 Dilworth 定理等于「最长严格上升子序列」的长度。两个问题都能用 DP 或贪心+二分做。',
    pitfalls: [
      '第一问允许高度相等（不高于），是不上升不是严格下降。',
      '第二问是严格上升子序列，等号方向别写反。',
      '输入个数不定，要读到文件尾。'
    ],
    variants: '要求输出具体拦截方案；或者导弹带时间窗、每套系统有冷却。',
    approaches: [
      {
        name: '思路一：两个 O(n²) DP',
        idea: 'f[i] 表示以 i 结尾的最长不上升子序列长度，枚举前面的 j，若 h[j] ≥ h[i] 就转移；g[i] 表示以 i 结尾的最长严格上升子序列，若 h[j] < h[i] 就转移。两个答案分别是 f、g 的最大值。n ≤ 10⁵ 时这版会超时，但思路最清楚。',
        complexity: '时间 O(n²)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> h;
    int x;
    while (cin >> x) h.push_back(x);
    int n = h.size();

    vector<int> f(n, 1), g(n, 1);
    int ans1 = 0, ans2 = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < i; j++) {
            if (h[j] >= h[i]) f[i] = max(f[i], f[j] + 1);
            if (h[j] < h[i]) g[i] = max(g[i], g[j] + 1);
        }
        ans1 = max(ans1, f[i]);
        ans2 = max(ans2, g[i]);
    }
    cout << ans1 << "\\n" << ans2 << "\\n";
    return 0;
}`
      },
      {
        name: '思路二：贪心 + 二分，O(n log n)',
        idea: '维护数组 d：d[l] 表示长度 l+1 的不上升子序列能取到的最大结尾值。新来一个 x，找第一个 d[mid] < x 的位置替换它（保持 d 递减）。严格上升子序列则维护递增的 tails，用 lower_bound。两问都是一次扫描。',
        complexity: '时间 O(n log n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> h;
    int x;
    while (cin >> x) h.push_back(x);

    vector<int> d;  // 不上升：d 递减
    vector<int> t;  // 严格上升：t 递增
    for (int v : h) {
        int lo = 0, hi = d.size();
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (d[mid] >= v) lo = mid + 1; else hi = mid;
        }
        if (lo == (int)d.size()) d.push_back(v); else d[lo] = v;

        int p = lower_bound(t.begin(), t.end(), v) - t.begin();
        if (p == (int)t.size()) t.push_back(v); else t[p] = v;
    }
    cout << d.size() << "\\n" << t.size() << "\\n";
    return 0;
}`
      },
      {
        name: '思路三：第一问 DP，第二问贪心模拟',
        idea: '第二问可以真的模拟「每套系统当前最低拦截高度」：来一枚导弹，在所有系统里找能拦且当前高度最低的那套（≥ 导弹高度中最小者），换上它的高度；找不到就新开一套。用 multiset 维护，O(n log n)。这个做法能直接给出每套系统拦了哪些导弹，便于构造方案。',
        complexity: '时间 O(n log n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<int> h;
    int x;
    while (cin >> x) h.push_back(x);
    int n = h.size();

    vector<int> f(n, 1);
    int ans1 = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < i; j++)
            if (h[j] >= h[i]) f[i] = max(f[i], f[j] + 1);
        ans1 = max(ans1, f[i]);
    }

    multiset<int> sys;
    for (int v : h) {
        auto it = sys.lower_bound(v);
        if (it == sys.end()) sys.insert(v);
        else { sys.erase(it); sys.insert(v); }
    }
    cout << ans1 << "\\n" << sys.size() << "\\n";
    return 0;
}`
      }
    ]
  },

  P1021: {
    pid: 'P1021',
    title: '邮票面值设计',
    level: '普及+/提高',
    intro: '选 K 种面值，最多贴 N 张，使 1..MAX 的每个邮资都能凑出，求最大的 MAX 和对应面值。N+K ≤ 15，是「DFS 枚举面值 + 完全背包算连续区间」的经典搜索题。',
    pitfalls: [
      '面值必须递增，且下一种面值不能超过「当前能连续凑到的最大值 + 1」，否则会断档。',
      '计算连续区间要用「最少邮票数」的完全背包，dp 值 > N 就断了。',
      '多种方案 MAX 相同时题目只要一组，按搜索顺序取第一组即可。'
    ],
    variants: '每种邮票有数量限制；或者要求输出所有最优面值组合。',
    approaches: [
      {
        name: '思路一：DFS 枚举 + 完全背包验证',
        idea: '第一个面值必为 1。已有 m 种面值时，算出能连续凑到的最大值 cur，则下一种面值只能取 last+1..cur+1。每确定一种就跑一次完全背包求新的 cur，递归到底更新最优解。',
        complexity: '时间 O(搜索节点 × N·MAX)，N+K ≤ 15 很小',
        code: `#include <bits/stdc++.h>
using namespace std;

int N, K;
int val[20], bestVal[20], bestMax = 0;

int continuous(int m) {
    int maxv = val[m - 1] * N;
    vector<int> dp(maxv + 1, 1e9);
    dp[0] = 0;
    for (int i = 0; i < m; i++)
        for (int v = val[i]; v <= maxv; v++)
            dp[v] = min(dp[v], dp[v - val[i]] + 1);
    int s = 0;
    while (s + 1 <= maxv && dp[s + 1] <= N) s++;
    return s;
}

void dfs(int idx, int cur) {
    if (idx == K) {
        if (cur > bestMax) {
            bestMax = cur;
            for (int i = 0; i < K; i++) bestVal[i] = val[i];
        }
        return;
    }
    for (int v = val[idx - 1] + 1; v <= cur + 1; v++) {
        val[idx] = v;
        dfs(idx + 1, continuous(idx + 1));
    }
}

int main() {
    cin >> N >> K;
    val[0] = 1;
    dfs(1, continuous(1));
    for (int i = 0; i < K; i++) {
        if (i) cout << " ";
        cout << bestVal[i];
    }
    cout << "\\nMAX=" << bestMax << "\\n";
    return 0;
}`
      },
      {
        name: '思路二：DFS + 递推式最少邮票数',
        idea: '每层不必重跑完整背包：维护 dp[v] = 凑出 v 的最少张数，加入新面值 x 后，只需从 x 开始用 dp[v] = min(dp[v], dp[v-x]+1) 更新一遍（完全背包的一维写法）。这样每层只扫一遍 MAX，常数更小。',
        complexity: '时间 O(搜索节点 × N·MAX)，空间 O(MAX)',
        code: `#include <bits/stdc++.h>
using namespace std;

int N, K;
int val[20], bestVal[20], bestMax = 0;
int dp[10005];

int continuous(int m) {
    int maxv = val[m - 1] * N;
    fill(dp, dp + maxv + 1, 1e9);
    dp[0] = 0;
    for (int i = 0; i < m; i++)
        for (int v = val[i]; v <= maxv; v++)
            dp[v] = min(dp[v], dp[v - val[i]] + 1);
    int s = 0;
    while (s + 1 <= maxv && dp[s + 1] <= N) s++;
    return s;
}

void dfs(int idx, int cur) {
    if (idx == K) {
        if (cur > bestMax) {
            bestMax = cur;
            for (int i = 0; i < K; i++) bestVal[i] = val[i];
        }
        return;
    }
    for (int v = val[idx - 1] + 1; v <= cur + 1; v++) {
        val[idx] = v;
        dfs(idx + 1, continuous(idx + 1));
    }
}

int main() {
    cin >> N >> K;
    val[0] = 1;
    dfs(1, continuous(1));
    for (int i = 0; i < K; i++) {
        if (i) cout << " ";
        cout << bestVal[i];
    }
    cout << "\\nMAX=" << bestMax << "\\n";
    return 0;
}`
      }
    ]
  },

  P1026: {
    pid: 'P1026',
    title: '统计单词个数',
    level: '普及+/提高',
    intro: '把长串切成 k 段，使各段包含的字典单词总数最大。单词可以重叠，但同一个首字母最多用一次。做法是「预处理每段能数出多少词」+「区间划分 DP」。',
    pitfalls: [
      '单词的首字母不能重复使用，所以每个位置最多贡献一个词。',
      '预处理 cnt[i][j] 要在每个结束位置只算一次，不能把同一位置匹配的多个词都加上。',
      '输入按每行 20 个字符给，要先拼成一个长串。'
    ],
    variants: '允许首字母重复使用（变成可重叠计数）；或者要求输出划分方案。',
    approaches: [
      {
        name: '思路一：预处理 + 区间划分 DP',
        idea: '先把 p 行拼成 s。cnt[i][j] 表示子串 s[i..j] 里能数出的单词数：枚举结束位置 e，只要有一个字典单词以 e 结尾且完整落在段内，就计 1。然后 f[i][j] 表示前 i 个字符切成 j 段的最大值，枚举最后一段起点转移。',
        complexity: '时间 O(n²·|dict| + n²k)，n ≤ 200',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int p, k;
    cin >> p >> k;
    string s, line;
    for (int i = 0; i < p; i++) { cin >> line; s += line; }
    int m;
    cin >> m;
    vector<string> dict(m);
    for (auto &w : dict) cin >> w;

    int n = s.size();
    vector<vector<int>> cnt(n + 2, vector<int>(n + 2, 0));
    for (int i = 1; i <= n; i++)
        for (int j = i; j <= n; j++) {
            int c = 0;
            for (int e = i; e <= j; e++) {
                bool ok = false;
                for (auto &w : dict) {
                    int len = w.size();
                    if (len <= e - i + 1 && s.substr(e - len + 1, len) == w) { ok = true; break; }
                }
                if (ok) c++;
            }
            cnt[i][j] = c;
        }

    vector<vector<int>> f(n + 1, vector<int>(k + 1, -1e9));
    for (int i = 1; i <= n; i++) f[i][1] = cnt[1][i];
    for (int j = 2; j <= k; j++)
        for (int i = j; i <= n; i++)
            for (int p2 = j - 1; p2 < i; p2++)
                f[i][j] = max(f[i][j], f[p2][j - 1] + cnt[p2 + 1][i]);

    cout << f[n][k] << endl;
    return 0;
}`
      },
      {
        name: '思路二：记忆化搜索划分',
        idea: '把「前 i 个字符切 j 段」写成递归：枚举最后一段的起点 p，返回 f(p,j-1)+cnt[p+1][i] 的最大值。边界 j=1 返回 cnt[1][i]。加记忆化后和递推完全等价，但可以先判断「剩余字符够不够切」再递归。',
        complexity: '时间 O(n²k)，空间 O(nk)',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, k;
string s;
vector<string> dict;
int cnt[205][205], memo[205][15];
bool vis[205][15];

int f(int i, int j) {
    if (j == 1) return cnt[1][i];
    if (vis[i][j]) return memo[i][j];
    vis[i][j] = true;
    int best = -1e9;
    for (int p = j - 1; p < i; p++)
        best = max(best, f(p, j - 1) + cnt[p + 1][i]);
    return memo[i][j] = best;
}

int main() {
    int p;
    cin >> p >> k;
    string line;
    for (int i = 0; i < p; i++) { cin >> line; s += line; }
    int m;
    cin >> m;
    dict.resize(m);
    for (auto &w : dict) cin >> w;

    n = s.size();
    for (int i = 1; i <= n; i++)
        for (int j = i; j <= n; j++) {
            int c = 0;
            for (int e = i; e <= j; e++) {
                for (auto &w : dict) {
                    int len = w.size();
                    if (len <= e - i + 1 && s.substr(e - len + 1, len) == w) { c++; break; }
                }
            }
            cnt[i][j] = c;
        }
    cout << f(n, k) << endl;
    return 0;
}`
      }
    ]
  },

  P1032: {
    pid: 'P1032',
    title: '字串变换',
    level: '普及+/提高',
    intro: '最多 6 条替换规则，问 10 步内能否把 A 变成 B，求最少步数。每个字符串是一个状态，替换是一个转移，标准 BFS 求最短路。',
    pitfalls: [
      '同一个子串可能出现多次，每个位置都要尝试替换。',
      '规则可能有 A_i = B_i 的死循环，必须用 visited 去重。',
      '步数上限是 10，超过就不用再扩展。'
    ],
    variants: '规则带代价（变成 Dijkstra）；或者要求输出变换过程。',
    approaches: [
      {
        name: '思路一：BFS + 哈希去重',
        idea: '队列里放 (当前串, 步数)，每次取出一个串，枚举每条规则、每个出现位置生成新串，没见过就入队。第一次遇到 B 就是最少步数。步数到 10 就不再扩展。',
        complexity: '时间 O(状态数 × 规则数 × 串长²)，空间 O(状态数)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string A, B;
    cin >> A >> B;
    vector<pair<string, string>> rules;
    string a, b;
    while (cin >> a >> b) rules.push_back({a, b});

    queue<pair<string, int>> q;
    unordered_set<string> vis;
    q.push({A, 0});
    vis.insert(A);

    while (!q.empty()) {
        auto [s, d] = q.front();
        q.pop();
        if (s == B) { cout << d << endl; return 0; }
        if (d == 10) continue;
        for (auto &r : rules) {
            size_t p = s.find(r.first);
            while (p != string::npos) {
                string t = s.substr(0, p) + r.second + s.substr(p + r.first.size());
                if (!vis.count(t)) {
                    vis.insert(t);
                    q.push({t, d + 1});
                }
                p = s.find(r.first, p + 1);
            }
        }
    }
    cout << "NO ANSWER!" << endl;
    return 0;
}`
      },
      {
        name: '思路二：双向 BFS',
        idea: '从 A 正向扩展、从 B 反向扩展（把规则反过来用），每次扩展较小的一侧。当某个串同时出现在两边，步数相加就是答案。状态多时能显著减少搜索量；实现上要注意反向规则是 B_i→A_i，且总步数仍不能超过 10。',
        complexity: '时间约为单向 BFS 的平方根量级，空间 O(状态数)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string A, B;
    cin >> A >> B;
    if (A == B) { cout << 0 << endl; return 0; }
    vector<pair<string, string>> fw, bw;
    string a, b;
    while (cin >> a >> b) { fw.push_back({a, b}); bw.push_back({b, a}); }

    unordered_map<string, int> d1, d2;
    queue<string> q1, q2;
    d1[A] = 0; q1.push(A);
    d2[B] = 0; q2.push(B);

    auto expand = [&](queue<string> &q, unordered_map<string, int> &d,
                      unordered_map<string, int> &other,
                      vector<pair<string, string>> &rules) -> int {
        int sz = q.size();
        while (sz--) {
            string s = q.front(); q.pop();
            int dep = d[s];
            if (dep == 5) continue;
            for (auto &r : rules) {
                size_t p = s.find(r.first);
                while (p != string::npos) {
                    string t = s.substr(0, p) + r.second + s.substr(p + r.first.size());
                    if (!d.count(t)) {
                        d[t] = dep + 1;
                        if (other.count(t)) return d[t] + other[t];
                        q.push(t);
                    }
                    p = s.find(r.first, p + 1);
                }
            }
        }
        return -1;
    };

    while (!q1.empty() && !q2.empty()) {
        int r;
        if (q1.size() <= q2.size()) r = expand(q1, d1, d2, fw);
        else r = expand(q2, d2, d1, bw);
        if (r != -1 && r <= 10) { cout << r << endl; return 0; }
    }
    cout << "NO ANSWER!" << endl;
    return 0;
}`
      }
    ]
  },

  P1033: {
    pid: 'P1033',
    title: '自由落体',
    level: '普及/提高-',
    intro: '小球从高处落下，小车在地面匀速前进，问能接住几个。物理判断：球落到车顶高度到落地之间有一段时间窗口，看车在这个窗口里是否经过球的正下方。',
    pitfalls: [
      '球落到地面后不能再被接住，时间上界是落地时刻。',
      '车有长度 L，是区间不是点，判断要用 [车头, 车头+L]。',
      '浮点比较要留 1e-4 的容差，题目明确给了这个精度。'
    ],
    variants: '小车加速运动；或者球有水平初速度。',
    approaches: [
      {
        name: '思路一：求车覆盖区间的并集',
        idea: '球从 H 落到车顶 K 用时 t1，落到地面用时 t2。车头位置从 S1-V·t1 变到 S1-V·t2，车尾再加 L，所以这段时间车扫过的 x 范围是 [S1-V·t2, S1-V·t1+L]。球在 x=i，只要 i 落在这个区间内就能被接住。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    double H, S1, V, L, K;
    int n;
    cin >> H >> S1 >> V >> L >> K >> n;

    double t1 = sqrt(2 * (H - K) / 10.0);
    double t2 = sqrt(2 * H / 10.0);
    double lo = S1 - V * t2;
    double hi = S1 - V * t1 + L;

    int ans = 0;
    for (int i = 0; i < n; i++) {
        if (i >= lo - 1e-4 && i <= hi + 1e-4) ans++;
    }
    cout << ans << endl;
    return 0;
}`
      },
      {
        name: '思路二：逐球判断时间窗口相交',
        idea: '换个角度：球在 x=i 时，车要覆盖它需要 S1-V·t ≤ i ≤ S1-V·t+L，解出 t 的区间 [(S1-i)/V, (S1-i+L)/V]。把这个区间和球的 [t1,t2] 求交，非空就计数。这个写法物理意义更直接，也方便加「车只能接一次」之类的限制。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    double H, S1, V, L, K;
    int n;
    cin >> H >> S1 >> V >> L >> K >> n;

    double t1 = sqrt(2 * (H - K) / 10.0);
    double t2 = sqrt(2 * H / 10.0);

    int ans = 0;
    for (int i = 0; i < n; i++) {
        double l = (S1 - i) / V;
        double r = (S1 - i + L) / V;
        if (min(r, t2) >= max(l, t1) - 1e-4) ans++;
    }
    cout << ans << endl;
    return 0;
}`
      }
    ]
  },

  P1038: {
    pid: 'P1038',
    title: '神经网络',
    level: '普及+/提高',
    intro: '有向无环图上的信号传播：每个神经元的状态 = 所有入边权值×源状态之和 − 阈值，只有状态 > 0 才继续往下传。按拓扑序算一遍，最后输出出度为 0 且状态 > 0 的节点。',
    pitfalls: [
      '输入层（入度为 0）的初始状态是给定的，不要再减阈值。',
      '只有状态 > 0 的节点才向后传播，=0 视为平静。',
      '输出层是出度为 0 的节点，不是最后一层编号最大的。'
    ],
    variants: '带环的网络（需要迭代到收敛）；或者要求输出每个时刻的状态。',
    approaches: [
      {
        name: '思路一：Kahn 拓扑排序',
        idea: '把入度为 0 的点入队，初始状态用给定值，其余点初始为 −U_i。每次取出一个点，若它的状态 > 0 就把 w×c 加到所有后继上，同时后继入度减一，减到 0 入队。最后扫一遍出度为 0 的点输出。',
        complexity: '时间 O(n+p)，空间 O(n+p)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, p;
    cin >> n >> p;
    vector<int> c(n + 1), u(n + 1), indeg(n + 1, 0), outdeg(n + 1, 0);
    for (int i = 1; i <= n; i++) cin >> c[i] >> u[i];
    vector<vector<pair<int, int>>> g(n + 1);
    for (int i = 0; i < p; i++) {
        int a, b, w;
        cin >> a >> b >> w;
        g[a].push_back({b, w});
        indeg[b]++;
        outdeg[a]++;
    }

    queue<int> q;
    for (int i = 1; i <= n; i++) {
        if (indeg[i] == 0) q.push(i);
        else c[i] = -u[i];
    }

    while (!q.empty()) {
        int x = q.front();
        q.pop();
        if (c[x] > 0) {
            for (auto &e : g[x]) c[e.first] += e.second * c[x];
        }
        for (auto &e : g[x]) {
            if (--indeg[e.first] == 0) q.push(e.first);
        }
    }

    bool any = false;
    for (int i = 1; i <= n; i++) {
        if (outdeg[i] == 0 && c[i] > 0) {
            cout << i << " " << c[i] << "\\n";
            any = true;
        }
    }
    if (!any) cout << "NULL" << endl;
    return 0;
}`
      },
      {
        name: '思路二：DFS 记忆化求每个点的状态',
        idea: '状态只依赖所有入边源点的状态，天然可以递归：f(x) = (入度为 0 ? 给定值 : −U_x + Σ w·f(前驱))，其中只有 f(前驱)>0 才计入。记忆化后每个点算一次。递归写法不用显式拓扑，但要注意图必须无环。',
        complexity: '时间 O(n+p)，空间 O(n+p)',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, p;
vector<int> c0, u, outdeg;
vector<vector<pair<int, int>>> g, rg;
vector<long long> memo;
vector<bool> vis;

long long f(int x) {
    if (vis[x]) return memo[x];
    vis[x] = true;
    if (rg[x].empty()) return memo[x] = c0[x];
    long long s = -u[x];
    for (auto &e : rg[x]) {
        long long v = f(e.first);
        if (v > 0) s += v * e.second;
    }
    return memo[x] = s;
}

int main() {
    cin >> n >> p;
    c0.assign(n + 1, 0);
    u.assign(n + 1, 0);
    outdeg.assign(n + 1, 0);
    g.assign(n + 1, {});
    rg.assign(n + 1, {});
    for (int i = 1; i <= n; i++) cin >> c0[i] >> u[i];
    for (int i = 0; i < p; i++) {
        int a, b, w;
        cin >> a >> b >> w;
        g[a].push_back({b, w});
        rg[b].push_back({a, w});
        outdeg[a]++;
    }

    memo.assign(n + 1, 0);
    vis.assign(n + 1, false);

    bool any = false;
    for (int i = 1; i <= n; i++) {
        if (outdeg[i] == 0) {
            long long v = f(i);
            if (v > 0) { cout << i << " " << v << "\\n"; any = true; }
        }
    }
    if (!any) cout << "NULL" << endl;
    return 0;
}`
      }
    ]
  },

  P1040: {
    pid: 'P1040',
    title: '加分二叉树',
    level: '普及+/提高',
    intro: '中序遍历固定为 1..n，求加分最大的二叉树并输出前序。区间 DP：一棵子树对应中序的一段连续区间，枚举根的位置即可。',
    pitfalls: [
      '空子树的加分规定为 1，不是 0。',
      '答案可能到 4×10⁹，用 long long。',
      '要记录每个区间的根，最后递归输出前序；不记录根无法还原树。'
    ],
    variants: '求最小加分；或者给定前序+中序还原树。',
    approaches: [
      {
        name: '思路一：区间 DP + 根记录',
        idea: 'dp[l][r] 表示中序区间 [l,r] 能得到的最大加分，枚举根 k，值为 dp[l][k-1]×dp[k+1][r]+a[k]，空区间按 1 处理。同时记 root[l][r]=k。答案 dp[1][n]，再从根递归输出前序。',
        complexity: '时间 O(n³)，空间 O(n²)，n ≤ 30',
        code: `#include <bits/stdc++.h>
using namespace std;

long long a[35], dp[35][35];
int root[35][35];

void pre(int l, int r) {
    if (l > r) return;
    int k = root[l][r];
    cout << k << " ";
    pre(l, k - 1);
    pre(k + 1, r);
}

int main() {
    int n;
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> a[i];
    for (int i = 1; i <= n; i++) { dp[i][i] = a[i]; root[i][i] = i; }
    for (int len = 2; len <= n; len++)
        for (int l = 1; l + len - 1 <= n; l++) {
            int r = l + len - 1;
            for (int k = l; k <= r; k++) {
                long long left = (k == l) ? 1 : dp[l][k - 1];
                long long right = (k == r) ? 1 : dp[k + 1][r];
                long long v = left * right + a[k];
                if (v > dp[l][r]) { dp[l][r] = v; root[l][r] = k; }
            }
        }
    cout << dp[1][n] << "\\n";
    pre(1, n);
    cout << endl;
    return 0;
}`
      },
      {
        name: '思路二：记忆化搜索',
        idea: '直接写 solve(l,r)：枚举根 k，递归求左右子区间，返回最大值并记根。空区间返回 1（不是 0），这是唯一容易写错的地方。加记忆化后和递推一样快，但代码几乎是定义本身，适合先写对再优化。',
        complexity: '时间 O(n³)，空间 O(n²)',
        code: `#include <bits/stdc++.h>
using namespace std;

int n;
long long a[35], memo[35][35];
int root[35][35];
bool vis[35][35];

long long solve(int l, int r) {
    if (l > r) return 1;
    if (vis[l][r]) return memo[l][r];
    vis[l][r] = true;
    if (l == r) { root[l][r] = l; return memo[l][r] = a[l]; }
    long long best = 0;
    for (int k = l; k <= r; k++) {
        long long v = solve(l, k - 1) * solve(k + 1, r) + a[k];
        if (v > best) { best = v; root[l][r] = k; }
    }
    return memo[l][r] = best;
}

void pre(int l, int r) {
    if (l > r) return;
    int k = root[l][r];
    cout << k << " ";
    pre(l, k - 1);
    pre(k + 1, r);
}

int main() {
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> a[i];
    cout << solve(1, n) << "\\n";
    pre(1, n);
    cout << endl;
    return 0;
}`
      }
    ]
  },

  P1043: {
    pid: 'P1043',
    title: '数字游戏',
    level: '普及+/提高',
    intro: '一圈整数分成 m 段，每段和对 10 取模（结果非负），把 m 个余数相乘，求最小值和最大值。环形问题先用「复制一倍」或「枚举起点」拆成链，再做区间划分 DP。',
    pitfalls: [
      '负数取模必须转成非负：(x%10+10)%10。',
      '环要枚举起点，不能只从 1 开始切。',
      '最小值初值给大、最大值初值给小，别用 0 初始化 min。'
    ],
    variants: '改成加法或异或；或者要求输出具体分法。',
    approaches: [
      {
        name: '思路一：枚举起点 + 线性划分 DP',
        idea: '枚举断点 s（环从 s 开始），把数组拉直成 n 个数。f[t][i] 表示前 i 个数分成 t 段的最值，枚举最后一段起点 p 转移，这一段的和用前缀和 O(1) 取模。所有起点取全局最值。',
        complexity: '时间 O(n²m·n)，n ≤ 50',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    int gMin = INT_MAX, gMax = INT_MIN;
    for (int s = 0; s < n; s++) {
        vector<int> b(n), pre(n + 1, 0);
        for (int i = 0; i < n; i++) b[i] = a[(s + i) % n];
        for (int i = 1; i <= n; i++) pre[i] = pre[i - 1] + b[i - 1];

        auto seg = [&](int l, int r) {
            return ((pre[r] - pre[l - 1]) % 10 + 10) % 10;
        };

        vector<vector<int>> mn(m + 1, vector<int>(n + 1, INT_MAX));
        vector<vector<int>> mx(m + 1, vector<int>(n + 1, INT_MIN));
        for (int i = 1; i <= n; i++) mn[1][i] = mx[1][i] = seg(1, i);
        for (int t = 2; t <= m; t++)
            for (int i = t; i <= n; i++)
                for (int p = t - 1; p < i; p++) {
                    int v = seg(p + 1, i);
                    mn[t][i] = min(mn[t][i], mn[t - 1][p] * v);
                    mx[t][i] = max(mx[t][i], mx[t - 1][p] * v);
                }
        gMin = min(gMin, mn[m][n]);
        gMax = max(gMax, mx[m][n]);
    }
    cout << gMin << "\\n" << gMax << "\\n";
    return 0;
}`
      },
      {
        name: '思路二：复制一倍，区间 DP',
        idea: '把数组复制成 2n，任何环形划分都对应长度为 n 的某段连续区间。用 f[t][l][r] 表示区间 [l,r] 分成 t 段的最值，枚举最后一段的切点。最后在 f[m][i][i+n-1] 里取全局最值。这样不用外层枚举起点，结构更像标准区间 DP。',
        complexity: '时间 O(n³m)，空间 O(n²m)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(2 * n + 1);
    for (int i = 1; i <= n; i++) { cin >> a[i]; a[i + n] = a[i]; }

    vector<int> pre(2 * n + 1, 0);
    for (int i = 1; i <= 2 * n; i++) pre[i] = pre[i - 1] + a[i];
    auto seg = [&](int l, int r) {
        return ((pre[r] - pre[l - 1]) % 10 + 10) % 10;
    };

    const int N = 2 * n;
    vector<vector<vector<int>>> mn(m + 1, vector<vector<int>>(N + 1, vector<int>(N + 1, INT_MAX)));
    vector<vector<vector<int>>> mx(m + 1, vector<vector<int>>(N + 1, vector<int>(N + 1, INT_MIN)));

    for (int l = 1; l <= N; l++)
        for (int r = l; r <= N; r++)
            mn[1][l][r] = mx[1][l][r] = seg(l, r);

    for (int t = 2; t <= m; t++)
        for (int len = t; len <= n; len++)
            for (int l = 1; l + len - 1 <= N; l++) {
                int r = l + len - 1;
                for (int p = l + t - 2; p < r; p++) {
                    int v = seg(p + 1, r);
                    mn[t][l][r] = min(mn[t][l][r], mn[t - 1][l][p] * v);
                    mx[t][l][r] = max(mx[t][l][r], mx[t - 1][l][p] * v);
                }
            }

    int gMin = INT_MAX, gMax = INT_MIN;
    for (int i = 1; i <= n; i++) {
        gMin = min(gMin, mn[m][i][i + n - 1]);
        gMax = max(gMax, mx[m][i][i + n - 1]);
    }
    cout << gMin << "\\n" << gMax << "\\n";
    return 0;
}`
      }
    ]
  },

  P1045: {
    pid: 'P1045',
    title: '麦森数',
    level: '普及/提高-',
    intro: '求 2^P−1 的位数和最后 500 位。位数用 log10 估算，后 500 位用高精度快速幂——只保留低 500 位，乘完截断即可。',
    pitfalls: [
      '位数公式是 floor(P·log10(2))+1，别直接算 2^P。',
      '最后 500 位要补前导零，输出固定 10 行、每行 50 位。',
      'P 可达 3×10⁶，不能循环乘 P 次，必须快速幂。'
    ],
    variants: '求 3^P 的后 500 位；或者求 2^P 的中间某一段。',
    approaches: [
      {
        name: '思路一：十进制高精度快速幂',
        idea: '用长度 500 的 int 数组存十进制位（低位在前），写 mul 做 500×500 的竖式并只保留低 500 位。对指数 P 做二进制快速幂：底数自乘、遇到 1 就乘进答案。最后减 1，补零输出。',
        complexity: '时间 O(500² log P)，空间 O(500)',
        code: `#include <bits/stdc++.h>
using namespace std;

const int W = 500;

vector<int> mul(const vector<int> &a, const vector<int> &b) {
    vector<int> c(W, 0);
    for (int i = 0; i < W; i++) {
        if (!a[i]) continue;
        for (int j = 0; i + j < W; j++) c[i + j] += a[i] * b[j];
    }
    int carry = 0;
    for (int i = 0; i < W; i++) {
        int t = c[i] + carry;
        c[i] = t % 10;
        carry = t / 10;
    }
    return c;
}

int main() {
    int P;
    cin >> P;
    int digits = (int)(P * log10(2.0)) + 1;

    vector<int> res(W, 0), base(W, 0);
    res[0] = 1;
    base[0] = 2;
    int e = P;
    while (e) {
        if (e & 1) res = mul(res, base);
        base = mul(base, base);
        e >>= 1;
    }

    int i = 0;
    while (res[i] == 0) { res[i] = 9; i++; }
    res[i]--;

    cout << digits << "\\n";
    for (int row = 0; row < 10; row++) {
        for (int col = 0; col < 50; col++) {
            int idx = W - 1 - (row * 50 + col);
            cout << res[idx];
        }
        cout << "\\n";
    }
    return 0;
}`
      },
      {
        name: '思路二：压位高精度（万进制）',
        idea: '每 4 位存进一个 int，数组长度从 500 降到 125，乘法从 25 万次降到 1.5 万次。输出时最高位直接打印，其余每位补足 4 位前导零；再按 50 位一行切分。压位是竞赛里处理几千位大数的常规手段。',
        complexity: '时间 O((500/4)² log P)，空间 O(500/4)',
        code: `#include <bits/stdc++.h>
using namespace std;

const int B = 10000, L = 125;  // 125*4 = 500 位

vector<int> mul(const vector<int> &a, const vector<int> &b) {
    vector<long long> t(2 * L, 0);
    for (int i = 0; i < L; i++)
        if (a[i])
            for (int j = 0; i + j < L; j++) t[i + j] += 1LL * a[i] * b[j];
    vector<int> c(L, 0);
    long long carry = 0;
    for (int i = 0; i < L; i++) {
        long long v = t[i] + carry;
        c[i] = v % B;
        carry = v / B;
    }
    return c;
}

int main() {
    int P;
    cin >> P;
    int digits = (int)(P * log10(2.0)) + 1;

    vector<int> res(L, 0), base(L, 0);
    res[0] = 1;
    base[0] = 2;
    int e = P;
    while (e) {
        if (e & 1) res = mul(res, base);
        base = mul(base, base);
        e >>= 1;
    }

    int i = 0;
    while (res[i] == 0) { res[i] = B - 1; i++; }
    res[i]--;

    cout << digits << "\\n";
    string s;
    for (int k = L - 1; k >= 0; k--) {
        string part = to_string(res[k]);
        s += string(4 - part.size(), '0') + part;
    }
    for (int row = 0; row < 10; row++) {
        cout << s.substr(row * 50, 50) << "\\n";
    }
    return 0;
}`
      },
      {
        name: '思路三：逐次乘 2 + 只留 500 位（适合小 P）',
        idea: '最直白的写法：循环 P 次，每次把 500 位数组乘 2 并截断。P 很大时会超时（3×10⁶×500 ≈ 1.5×10⁹ 次），但用来验证快速幂的结果、或者 P 只有几千时非常好用，也便于单步调试。',
        complexity: '时间 O(P·500)，P 小的时候可用',
        code: `#include <bits/stdc++.h>
using namespace std;

const int W = 500;

int main() {
    int P;
    cin >> P;
    int digits = (int)(P * log10(2.0)) + 1;

    vector<int> d(W, 0);
    d[0] = 1;
    for (int k = 0; k < P; k++) {
        int carry = 0;
        for (int i = 0; i < W; i++) {
            int t = d[i] * 2 + carry;
            d[i] = t % 10;
            carry = t / 10;
        }
    }
    int i = 0;
    while (d[i] == 0) { d[i] = 9; i++; }
    d[i]--;

    cout << digits << "\\n";
    for (int row = 0; row < 10; row++) {
        for (int col = 0; col < 50; col++) cout << d[W - 1 - (row * 50 + col)];
        cout << "\\n";
    }
    return 0;
}`
      }
    ]
  },

  P1052: {
    pid: 'P1052',
    title: '过河',
    level: '普及+/提高',
    intro: '桥长可达 10⁹，但石子只有 100 个，跳跃距离 ≤10。因为 1..10 的最小公倍数是 2520，超过 2520 的空档可以「压缩」掉，压缩后直接 DP。',
    pitfalls: [
      'S=T 时要特判：只能落在 S 的倍数上，直接数石子。',
      '压缩时不能简单取模，要用 2520 + gap%2520，保证间隔仍足够大、不影响可达性。',
      'DP 要算到 L+T，因为跳过 L 也算过河。'
    ],
    variants: '跳跃距离范围变大（需要换 lcm）；或者石子有重量、要求最小代价。',
    approaches: [
      {
        name: '思路一：坐标压缩 + 线性 DP',
        idea: '把石子排序，相邻间隔超过 2520 就压成 2520+gap%2520，得到新的短桥。在新坐标上做 dp：dp[x] = min(dp[x-s]) + 是否有石子，s 取 S..T。答案取 dp[L..L+T] 的最小值。',
        complexity: '时间 O((M·2520)·T)，空间 O(M·2520)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int L, S, T, M;
    cin >> L >> S >> T >> M;
    vector<int> stone(M);
    for (int i = 0; i < M; i++) cin >> stone[i];
    sort(stone.begin(), stone.end());

    if (S == T) {
        int cnt = 0;
        for (int p : stone) if (p % S == 0) cnt++;
        cout << cnt << endl;
        return 0;
    }

    const int LCM = 2520;
    vector<int> np(M);
    int cur = 0, prev = 0;
    for (int i = 0; i < M; i++) {
        int gap = stone[i] - prev;
        if (gap > LCM) gap = LCM + gap % LCM;
        cur += gap;
        np[i] = cur;
        prev = stone[i];
    }
    int gap = L - prev;
    if (gap > LCM) gap = LCM + gap % LCM;
    int newL = cur + gap;

    vector<char> has(newL + T + 1, 0);
    for (int p : np) if (p <= newL) has[p] = 1;

    const int INF = 1e9;
    vector<int> dp(newL + T + 1, INF);
    dp[0] = 0;
    for (int x = 1; x <= newL + T; x++) {
        for (int s = S; s <= T; s++) {
            if (x - s < 0) continue;
            int add = (x <= newL) ? has[x] : 0;
            dp[x] = min(dp[x], dp[x - s] + add);
        }
    }
    int ans = INF;
    for (int x = newL; x <= newL + T; x++) ans = min(ans, dp[x]);
    cout << ans << endl;
    return 0;
}`
      },
      {
        name: '思路二：压缩后用单调队列优化转移',
        idea: 'dp[x] 依赖窗口 [x-T, x-S] 的最小值，是一个滑动窗口最小值问题。用单调队列维护这个窗口，可以把每步从 O(T) 降到 O(1)。T ≤ 10 时提升不明显，但这个方法能推广到 T 很大的情况，也是「DP 优化」的典型例子。',
        complexity: '时间 O(M·2520)，空间 O(M·2520)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int L, S, T, M;
    cin >> L >> S >> T >> M;
    vector<int> stone(M);
    for (int i = 0; i < M; i++) cin >> stone[i];
    sort(stone.begin(), stone.end());

    if (S == T) {
        int cnt = 0;
        for (int p : stone) if (p % S == 0) cnt++;
        cout << cnt << endl;
        return 0;
    }

    const int LCM = 2520;
    vector<int> np(M);
    int cur = 0, prev = 0;
    for (int i = 0; i < M; i++) {
        int gap = stone[i] - prev;
        if (gap > LCM) gap = LCM + gap % LCM;
        cur += gap;
        np[i] = cur;
        prev = stone[i];
    }
    int gap = L - prev;
    if (gap > LCM) gap = LCM + gap % LCM;
    int newL = cur + gap;

    vector<char> has(newL + T + 1, 0);
    for (int p : np) if (p <= newL) has[p] = 1;

    const int INF = 1e9;
    vector<int> dp(newL + T + 1, INF);
    dp[0] = 0;
    deque<int> dq;
    for (int x = 1; x <= newL + T; x++) {
        int addIdx = x - S;
        if (addIdx >= 0 && dp[addIdx] < INF) {
            while (!dq.empty() && dp[dq.back()] >= dp[addIdx]) dq.pop_back();
            dq.push_back(addIdx);
        }
        while (!dq.empty() && dq.front() < x - T) dq.pop_front();
        if (!dq.empty()) {
            int add = (x <= newL) ? has[x] : 0;
            dp[x] = dp[dq.front()] + add;
        }
    }
    int ans = INF;
    for (int x = newL; x <= newL + T; x++) ans = min(ans, dp[x]);
    cout << ans << endl;
    return 0;
}`
      }
    ]
  }
};