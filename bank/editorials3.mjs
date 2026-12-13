// 本站原创题解 · 第三批（按题号顺序 P1003 起，跳过已写与纯难题）
// 每题尽量给 2–3 种写法，全部通过 g++ -O2 编译，并用洛谷官方样例逐条比对。
export const EDITORIALS3 = {
  P1003: {
    pid: 'P1003',
    title: '铺地毯',
    level: '普及-',
    intro: '后铺的地毯压住先铺的，问某个点最上面是哪一张。只有一次询问，所以不需要二维数组，把所有矩形存下来，按编号从大到小找第一张盖住该点的即可。',
    pitfalls: [
      '边界上的点也算被覆盖，判断用 a ≤ x ≤ a+g，等号不能丢。',
      '地毯编号从 1 开始，答案是编号不是下标；没有覆盖输出 -1。',
      'n 可达 10⁵，别开二维数组，只存矩形。'
    ],
    variants: '改成多次询问（可以离线按 x 排序或用扫描线）；或者要求输出该点被几张地毯覆盖。',
    approaches: [
      {
        name: '思路一：从最后一张往前找',
        idea: '最后铺的地毯在最上面，所以从编号 n 倒着扫，遇到第一张包含询问点的就是答案，直接退出。因为只有一次询问，最坏 O(n)，不需要任何额外结构。这是最贴合题意的写法。',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int a[100005], b[100005], g[100005], k[100005];

int main() {
    int n;
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> a[i] >> b[i] >> g[i] >> k[i];
    int x, y;
    cin >> x >> y;

    for (int i = n; i >= 1; i--) {
        if (x >= a[i] && x <= a[i] + g[i] && y >= b[i] && y <= b[i] + k[i]) {
            cout << i << endl;
            return 0;
        }
    }
    cout << -1 << endl;
    return 0;
}`
      },
      {
        name: '思路二：正序扫，记录最后一次覆盖',
        idea: '换个方向想：从第 1 张扫到第 n 张，每遇到一张盖住该点的就把答案更新成它的编号。因为后面的会覆盖前面的，循环结束后 ans 自然就是最上面那张。逻辑和倒序完全等价，但能顺带统计「被几张盖住」这类扩展问题。',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int a[100005], b[100005], g[100005], k[100005];

int main() {
    int n;
    cin >> n;
    for (int i = 1; i <= n; i++) cin >> a[i] >> b[i] >> g[i] >> k[i];
    int x, y;
    cin >> x >> y;

    int ans = -1;
    for (int i = 1; i <= n; i++) {
        if (x >= a[i] && x <= a[i] + g[i] && y >= b[i] && y <= b[i] + k[i]) ans = i;
    }
    cout << ans << endl;
    return 0;
}`
      }
    ]
  },

  P1007: {
    pid: 'P1007',
    title: '独木桥',
    level: '普及/提高-',
    intro: '士兵相遇就转身，看起来要模拟碰撞；但两个人转身等价于「互相穿过、交换身份」，因为人不可区分。想通这一点，每个人就独立了：他要么向左走 q 步下桥，要么向右走 L+1-q 步。',
    pitfalls: [
      '桥的坐标是 1..L，出口是 0 和 L+1，所以向左 distance=q、向右 distance=L+1-q。',
      '最短时间是「每个士兵都选自己较近的那边」后取最大值，不是取最小值。',
      '最长时间是「每个士兵都选较远的那边」后取最大值。'
    ],
    variants: '如果士兵有编号、要求输出每个人下桥的顺序，就不能再用「交换身份」的简化；加上速度不同的设定也会变难。',
    approaches: [
      {
        name: '思路一：直接套结论，一遍扫描',
        idea: '对每个士兵算出左右两个出口的距离，较短的那个是他对「最短总时间」的贡献，较长的那个是对「最长总时间」的贡献。全部取最大值即可。O(n)、无模拟，是这道题的标准写法。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int L, n;
    cin >> L >> n;
    int mn = 0, mx = 0;
    for (int i = 0; i < n; i++) {
        int p;
        cin >> p;
        mn = max(mn, min(p, L + 1 - p));
        mx = max(mx, max(p, L + 1 - p));
    }
    cout << mn << " " << mx << endl;
    return 0;
}`
      },
      {
        name: '思路二：二分最短时间',
        idea: '把「最短时间」看成判定问题：给定 T，问是否所有人都能在 T 内下桥。某个士兵能走掉，只要 min(q, L+1-q) ≤ T。这个条件对 T 单调，于是可以二分。虽然本题直接公式更快，但二分框架能推广到「速度不同」「出口有容量」等变形。',
        complexity: '时间 O(n log L)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int L, n;
    cin >> L >> n;
    vector<int> p(n);
    int mx = 0;
    for (int i = 0; i < n; i++) {
        cin >> p[i];
        mx = max(mx, max(p[i], L + 1 - p[i]));
    }

    int lo = 0, hi = L + 1;
    while (lo < hi) {
        int mid = (lo + hi) / 2;
        bool ok = true;
        for (int q : p) {
            if (min(q, L + 1 - q) > mid) { ok = false; break; }
        }
        if (ok) hi = mid; else lo = mid + 1;
    }
    cout << lo << " " << mx << endl;
    return 0;
}`
      }
    ]
  },

  P1015: {
    pid: 'P1015',
    title: '回文数',
    level: '普及-',
    intro: 'N 进制下反复「原数 + 倒序」直到回文，最多 30 步。M 最长 100 位，必须用高精度；N 可能是 16，字符要按 A~F 处理。',
    pitfalls: [
      '16 进制下 10~15 要输出/读入 A~F，别只按数字处理。',
      '判断「30 步以内」：第 30 步得到的数若是回文要输出 STEP=30，否则 Impossible。',
      '加法是 N 进制进位，不是十进制。'
    ],
    variants: '把步数上限改成 100 步；或者要求输出变换过程中出现的最大数。',
    approaches: [
      {
        name: '思路一：vector 存每一位，按 N 进制进位',
        idea: '把 M 的每一位转成 0~15 的整数存进 vector，低位在前。每次复制一份反转，逐位相加、逢 N 进一，得到新数。判回文用双指针。位数最多 100 出头，30 步完全够。',
        complexity: '时间 O(30·len)，空间 O(len)',
        code: `#include <bits/stdc++.h>
using namespace std;

int base;
string M;

int val(char c) { return isdigit(c) ? c - '0' : c - 'A' + 10; }

bool isPal(const vector<int> &a) {
    for (int i = 0, j = (int)a.size() - 1; i < j; i++, j--)
        if (a[i] != a[j]) return false;
    return true;
}

int main() {
    cin >> base >> M;
    vector<int> a;
    for (char c : M) a.push_back(val(c));

    for (int step = 0; step <= 30; step++) {
        if (isPal(a)) { cout << "STEP=" << step << endl; return 0; }
        if (step == 30) break;

        vector<int> b(a.rbegin(), a.rend()), c;
        int carry = 0;
        for (size_t i = 0; i < a.size() || carry; i++) {
            int s = carry;
            if (i < a.size()) s += a[i];
            if (i < b.size()) s += b[i];
            c.push_back(s % base);
            carry = s / base;
        }
        a = c;
    }
    cout << "Impossible!" << endl;
    return 0;
}`
      },
      {
        name: '思路二：字符串模拟，边加边判',
        idea: '直接拿字符串做：每位是字符，加法时把字符转数字、算完再转回字符。好处是不用额外存反转数组，反转用 std::reverse 复制一份即可。写起来比 vector 版更贴近手算，也方便直接输出中间结果调试。',
        complexity: '时间 O(30·len)，空间 O(len)',
        code: `#include <bits/stdc++.h>
using namespace std;

int base;
string s;

int d(char c) { return isdigit(c) ? c - '0' : c - 'A' + 10; }
char h(int v) { return v < 10 ? char('0' + v) : char('A' + v - 10); }

bool pal(const string &t) {
    for (int i = 0, j = (int)t.size() - 1; i < j; i++, j--)
        if (t[i] != t[j]) return false;
    return true;
}

string addRev(string a) {
    string b = a;
    reverse(b.begin(), b.end());
    string c;
    int carry = 0;
    for (int i = 0; i < (int)a.size() || carry; i++) {
        int v = carry;
        if (i < (int)a.size()) v += d(a[i]);
        if (i < (int)b.size()) v += d(b[i]);
        c += h(v % base);
        carry = v / base;
    }
    return c;
}

int main() {
    cin >> base >> s;
    reverse(s.begin(), s.end());  // 低位在前
    for (int step = 0; step <= 30; step++) {
        if (pal(s)) { cout << "STEP=" << step << endl; return 0; }
        if (step == 30) break;
        s = addRev(s);
    }
    cout << "Impossible!" << endl;
    return 0;
}`
      }
    ]
  },

  P1017: {
    pid: 'P1017',
    title: '进制转换',
    level: '普及-',
    intro: '把十进制转成负进制。核心是余数必须落在 0..|R|-1：如果 n % R 是负数，就把它加上 |R|、同时把商加一，这样恒等式仍然成立。',
    pitfalls: [
      'C++ 的 % 对负数向零取整，余数可能为负，必须手动修正。',
      '输出格式是 "原数=结果(baseR)"，负号只出现在原数和 base 后面。',
      'n=0 要输出 0。'
    ],
    variants: '转成正进制（余数天然非负）；或者实现负进制之间的直接互转。',
    approaches: [
      {
        name: '思路一：迭代取余，余数修正',
        idea: '不断取 n % R：若余数为负，就令余数 += |R|、n += 1（等价于商加一），保证余数落在合法区间。把余数存成字符，最后反转。负进制下这个过程必然终止，因为 |n| 每轮都在变小。',
        complexity: '时间 O(log n)，空间 O(log n)',
        code: `#include <bits/stdc++.h>
using namespace std;

char ch(int v) { return v < 10 ? char('0' + v) : char('A' + v - 10); }

int main() {
    int n, R;
    cin >> n >> R;
    int orig = n;
    string s;
    if (n == 0) s = "0";
    while (n != 0) {
        int rem = n % R;
        n /= R;
        if (rem < 0) { rem -= R; n++; }
        s += ch(rem);
    }
    reverse(s.begin(), s.end());
    cout << orig << "=" << s << "(base" << R << ")" << endl;
    return 0;
}`
      },
      {
        name: '思路二：递归输出',
        idea: '进制转换天然是递归结构：先处理 n / R，再输出这一位的余数。注意符号修正要在递归之前完成，否则高位会错。递归写法短，但 n 的位数多时要注意栈深（本题不会）。',
        complexity: '时间 O(log n)，空间 O(log n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int R;

char ch(int v) { return v < 10 ? char('0' + v) : char('A' + v - 10); }

void conv(int n) {
    if (n == 0) return;
    int rem = n % R;
    int q = n / R;
    if (rem < 0) { rem -= R; q++; }
    conv(q);
    cout << ch(rem);
}

int main() {
    int n;
    cin >> n >> R;
    if (n == 0) { cout << "0" << "=" << "0(base" << R << ")" << endl; return 0; }
    cout << n << "=";
    conv(n);
    cout << "(base" << R << ")" << endl;
    return 0;
}`
      }
    ]
  },

  P1022: {
    pid: 'P1022',
    title: '计算器的改良',
    level: '普及/提高-',
    intro: '给一个不含括号的一元一次方程，求未知数。做法就是「把含字母的项和常数项分别合并到两边，再移项」。唯一麻烦的是符号和省略的系数（-x 表示 -1x）。',
    pitfalls: [
      'x 前面没有数字时系数是 1，-x 的系数是 -1。',
      '等号右边整体移项要变号，别忘了 side 因子。',
      '结果可能是 -0.000，输出前把绝对值极小的数归零。'
    ],
    variants: '允许括号（需要展开）；或者方程有多个未知数、要求判断无解/无穷解。',
    approaches: [
      {
        name: '思路一：一趟扫描，边读边合并',
        idea: '用 side 表示当前在等号哪一边（左 +1、右 -1），sign 表示这一项的符号，num 累积数字。遇到字母就把「数字×符号×side」加到系数上，遇到运算符就把常数项结算掉。扫完后 x = -常数/系数。一趟完成，不需要先拆字符串。',
        complexity: '时间 O(len)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;

    double coef = 0, cons = 0;
    int sign = 1, side = 1;
    long long num = 0;
    bool has = false;
    char var = 'x';

    for (size_t i = 0; i <= s.size(); i++) {
        char c = (i < s.size()) ? s[i] : '#';
        if (isdigit(c)) { num = num * 10 + (c - '0'); has = true; continue; }
        if (isalpha(c)) {
            double v = has ? (double)num : 1.0;
            coef += side * sign * v;
            var = c;
            num = 0; has = false; sign = 1;
            continue;
        }
        if (has) cons += side * sign * (double)num;
        num = 0; has = false;
        if (c == '=') { side = -1; sign = 1; }
        else if (c == '+') sign = 1;
        else if (c == '-') sign = -1;
    }

    double ans = -cons / coef;
    if (fabs(ans) < 0.0005) ans = 0;
    printf("%c=%.3f\\n", var, ans);
    return 0;
}`
      },
      {
        name: '思路二：先按等号拆两边，各算系数',
        idea: '把方程按 = 切成左右两段，写一个 parse(t, c, k) 分别求这段的字母系数和常数。然后 c = cL - cR、k = kL - kR，解 -k/c。拆开的好处是每段逻辑独立，调试时能单独打印一边的结果。',
        complexity: '时间 O(len)，空间 O(len)',
        code: `#include <bits/stdc++.h>
using namespace std;

void parse(const string &t, double &c, double &k) {
    int sign = 1;
    long long num = 0;
    bool has = false;
    for (size_t i = 0; i <= t.size(); i++) {
        char ch = (i < t.size()) ? t[i] : '+';
        if (isdigit(ch)) { num = num * 10 + (ch - '0'); has = true; }
        else if (isalpha(ch)) {
            c += sign * (has ? (double)num : 1.0);
            num = 0; has = false;
        } else {
            k += sign * (has ? (double)num : 0.0);
            num = 0; has = false;
            sign = (ch == '-') ? -1 : 1;
        }
    }
}

int main() {
    string s;
    cin >> s;
    size_t p = s.find('=');
    string L = s.substr(0, p), R = s.substr(p + 1);

    double cL = 0, kL = 0, cR = 0, kR = 0;
    parse(L, cL, kL);
    parse(R, cR, kR);

    char var = 0;
    for (char ch : s) if (isalpha(ch)) { var = ch; break; }

    double c = cL - cR, k = kL - kR;
    double ans = -k / c;
    if (fabs(ans) < 0.0005) ans = 0;
    printf("%c=%.3f\\n", var, ans);
    return 0;
}`
      }
    ]
  },

  P1024: {
    pid: 'P1024',
    title: '一元三次方程求解',
    level: '普及-',
    intro: '三次方程在 [-100,100] 内有三个不同实根，且两两相差至少 1。题目已经提示用零点定理：只要区间两端异号，中间必有根。于是「扫描 + 二分」就能全部找出来。',
    pitfalls: [
      '根可能正好落在整数点上，此时 f(i)=0，要直接输出，不能只判异号。',
      '输出保留两位小数，注意 -0.00 的处理。',
      '题目保证三根间隔 ≥1，用步长 1 扫描不会漏根。'
    ],
    variants: '不保证根间隔时，需要先用导数求出单调区间；或者要求输出精确到 1e-6 的根。',
    approaches: [
      {
        name: '思路一：整数区间扫描 + 二分',
        idea: '从 -100 到 99 逐个检查区间 [i, i+1]：若 f(i)=0 直接记录 i；若 f(i) 与 f(i+1) 异号，就二分逼近。因为根间隔 ≥1，每个区间最多一个根，不会重复也不会漏。最后按顺序输出即可。',
        complexity: '时间 O(100·二分次数)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

double a, b, c, d;

double f(double x) { return a * x * x * x + b * x * x + c * x + d; }

int main() {
    cin >> a >> b >> c >> d;
    vector<double> ans;
    for (int i = -100; i <= 100; i++) {
        if (fabs(f(i)) < 1e-6) { ans.push_back(i); continue; }
        if (i == 100) break;
        if (f(i) * f(i + 1) < 0) {
            double l = i, r = i + 1;
            for (int k = 0; k < 60; k++) {
                double mid = (l + r) / 2;
                if (f(l) * f(mid) <= 0) r = mid; else l = mid;
            }
            ans.push_back((l + r) / 2);
        }
    }
    for (size_t i = 0; i < ans.size(); i++) {
        if (i) cout << " ";
        printf("%.2f", ans[i]);
    }
    cout << endl;
    return 0;
}`
      },
      {
        name: '思路二：小步长扫描，异号即二分',
        idea: '不依赖「根间隔 ≥1」，直接用 0.01 的步长扫过整个区间，遇到 f 变号就在这一小段里二分。步长足够小就不会漏根（本题三根间隔 ≥1，更稳）。代价是扫描次数变多，但 2 万次判断可以忽略。',
        complexity: '时间 O(20000 + 根数×二分)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

double a, b, c, d;
double f(double x) { return ((a * x + b) * x + c) * x + d; }

int main() {
    cin >> a >> b >> c >> d;
    vector<double> ans;
    double step = 0.01, last = -1e9;
    for (double x = -100; x < 100; x += step) {
        double y1 = f(x), y2 = f(x + step);
        if (fabs(y1) < 1e-9) {
            if (fabs(x - last) > 0.5) { ans.push_back(x); last = x; }
            continue;
        }
        if (y1 * y2 < 0) {
            double l = x, r = x + step;
            for (int k = 0; k < 60; k++) {
                double mid = (l + r) / 2;
                if (f(l) * f(mid) <= 0) r = mid; else l = mid;
            }
            double root = (l + r) / 2;
            if (fabs(root - last) > 0.5) { ans.push_back(root); last = root; }
        }
    }
    for (size_t i = 0; i < ans.size(); i++) {
        if (i) cout << " ";
        printf("%.2f", ans[i]);
    }
    cout << endl;
    return 0;
}`
      },
      {
        name: '思路三：用导数切分单调区间',
        idea: 'f\'(x)=3ax²+2bx+c，解出两个极值点，把 [-100,100] 切成最多三段单调区间。每一段上 f 单调，最多一个根，直接对每段二分。这个做法不依赖「根间隔 ≥1」，是数学上更通用的思路，也解释了三根为什么能被区间分开。',
        complexity: '时间 O(1)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

double a, b, c, d;
double f(double x) { return a * x * x * x + b * x * x + c * x + d; }

int main() {
    cin >> a >> b >> c >> d;
    vector<double> cuts = {-100.0, 100.0};
    double A = 3 * a, B = 2 * b, C = c;
    double delta = B * B - 4 * A * C;
    if (A != 0 && delta > 0) {
        double r1 = (-B - sqrt(delta)) / (2 * A);
        double r2 = (-B + sqrt(delta)) / (2 * A);
        if (r1 > -100 && r1 < 100) cuts.push_back(r1);
        if (r2 > -100 && r2 < 100) cuts.push_back(r2);
    }
    sort(cuts.begin(), cuts.end());

    vector<double> ans;
    for (size_t i = 0; i + 1 < cuts.size(); i++) {
        double l = cuts[i], r = cuts[i + 1];
        double fl = f(l), fr = f(r);
        if (fabs(fl) < 1e-9) { ans.push_back(l); continue; }
        if (fl * fr > 0) continue;
        for (int k = 0; k < 60; k++) {
            double mid = (l + r) / 2;
            if (f(l) * f(mid) <= 0) r = mid; else l = mid;
        }
        ans.push_back((l + r) / 2);
    }
    sort(ans.begin(), ans.end());
    for (size_t i = 0; i < ans.size() && i < 3; i++) {
        if (i) cout << " ";
        printf("%.2f", ans[i]);
    }
    cout << endl;
    return 0;
}`
      }
    ]
  },

  P1025: {
    pid: 'P1025',
    title: '数的划分',
    level: '普及/提高-',
    intro: '把 n 拆成 k 个正整数之和，不计顺序。避免重复的关键是「强制非降序」：每次选的数不小于上一次选的数，一种划分就只会被枚举一次。',
    pitfalls: [
      '不限制顺序会把 1+1+5、1+5+1 当成多种，答案偏大。',
      '每份不能为空，剩余部分要保证后面每份至少 1。',
      'k=1 时只有一种（n 本身），是递归边界。'
    ],
    variants: '允许每份为 0（隔板法 C(n+k-1,k-1)）；或者要求输出所有方案而不只是个数。',
    approaches: [
      {
        name: '思路一：DFS 枚举非降序列',
        idea: 'dfs(rem, parts, last) 表示还要把 rem 分成 parts 份、每份不小于 last。枚举这一份取 i（last ≤ i ≤ rem/parts），递归下去。当 parts=1 时剩下的全给最后一份，方案数 +1。由于强制非降，不会重复。',
        complexity: '时间 O(方案数×k)，n ≤ 200 时很快',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, k, ans = 0;

void dfs(int rem, int parts, int last) {
    if (parts == 1) { ans++; return; }
    for (int i = last; i * parts <= rem; i++) dfs(rem - i, parts - 1, i);
}

int main() {
    cin >> n >> k;
    dfs(n, k, 1);
    cout << ans << endl;
    return 0;
}`
      },
      {
        name: '思路二：二维 DP，分「有没有 1」',
        idea: '设 f[i][j] 为把 i 分成 j 份的方案数。按「最小的一份是不是 1」分类：若最小是 1，去掉这个 1 得到 f[i-1][j-1]；若最小大于 1，把所有 j 份各减 1，得到 f[i-j][j]。于是 f[i][j] = f[i-1][j-1] + f[i-j][j]。边界 f[0][0]=1。',
        complexity: '时间 O(nk)，空间 O(nk)',
        code: `#include <bits/stdc++.h>
using namespace std;

long long f[205][10];

int main() {
    int n, k;
    cin >> n >> k;
    f[0][0] = 1;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= k; j++) {
            f[i][j] = f[i - 1][j - 1];
            if (i >= j) f[i][j] += f[i - j][j];
        }
    cout << f[n][k] << endl;
    return 0;
}`
      },
      {
        name: '思路三：记忆化搜索',
        idea: '同一个「把 n 分成 k 份」的子问题会被不同分支反复用到，把结果记下来即可。f(n,k) 表示把 n 分成 k 份的方案数，边界 k=1 返回 1、n<k 返回 0。加 vis 标记后每个状态只算一次，复杂度和二维 DP 相同，但代码几乎就是把递归定义抄下来。',
        complexity: '时间 O(nk)，空间 O(nk)',
        code: `#include <bits/stdc++.h>
using namespace std;

long long memo[205][10];
bool vis[205][10];

long long f(int n, int k) {
    if (k == 0) return n == 0;
    if (k == 1) return n >= 1;
    if (n < k) return 0;
    if (vis[n][k]) return memo[n][k];
    vis[n][k] = true;
    return memo[n][k] = f(n - 1, k - 1) + f(n - k, k);
}

int main() {
    int n, k;
    cin >> n >> k;
    cout << f(n, k) << endl;
    return 0;
}`
      }
    ]
  },

  P1029: {
    pid: 'P1029',
    title: '最大公约数和最小公倍数问题',
    level: '普及-',
    intro: '已知 gcd(P,Q)=x、lcm(P,Q)=y，问有多少对 (P,Q)。关键恒等式是 P·Q = gcd·lcm = x·y，于是 P、Q 都是 x·y 的因子，且必须满足 gcd(P,Q)=x。',
    pitfalls: [
      'y 不是 x 的倍数时答案直接是 0（不存在这样的 P、Q）。',
      '枚举到 sqrt(x·y) 即可，注意 P=Q 时只算一次。',
      'x·y 可能超过 int（x,y 可达 10⁹ 时），用 long long。'
    ],
    variants: '求有序对个数（就是本题的 2 倍关系要小心处理）；或者给定 gcd 求 lcm 的最大值。',
    approaches: [
      {
        name: '思路一：枚举 x·y 的因子',
        idea: '枚举 P 从 1 到 sqrt(x·y)，若整除就得到 Q = x·y/P，检查 gcd(P,Q) 是否等于 x。成立则 (P,Q) 和 (Q,P) 都是解（P≠Q 时算两对）。因为 P·Q 固定，lcm 自动等于 y。',
        complexity: '时间 O(√(xy)·log)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long x, y;
    cin >> x >> y;
    if (y % x != 0) { cout << 0 << endl; return 0; }
    long long N = x * y;
    long long cnt = 0;
    for (long long p = 1; p * p <= N; p++) {
        if (N % p) continue;
        long long q = N / p;
        if (__gcd(p, q) == x) {
            cnt++;
            if (p != q) cnt++;
        }
    }
    cout << cnt << endl;
    return 0;
}`
      },
      {
        name: '思路二：分解质因数，2 的幂次',
        idea: '设 r = y/x。把 P、Q 都写成 x 的倍数：P=x·i、Q=x·j，则 gcd(i,j)=1、i·j=r。r 的每个质因子只能整份分给 i 或 j，所以方案数 = 2^(r 的不同质因子个数)，每个质因子两种归属，正好对应 (P,Q) 与 (Q,P)。',
        complexity: '时间 O(√r)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long x, y;
    cin >> x >> y;
    if (y % x != 0) { cout << 0 << endl; return 0; }
    long long r = y / x, cnt = 0;
    for (long long p = 2; p * p <= r; p++) {
        if (r % p == 0) {
            cnt++;
            while (r % p == 0) r /= p;
        }
    }
    if (r > 1) cnt++;
    cout << (1LL << cnt) << endl;
    return 0;
}`
      },
      {
        name: '思路三：枚举 i 与 j 互质',
        idea: '按 P=x·i、Q=x·j 拆，条件变成 i·j=r 且 gcd(i,j)=1。枚举 r 的因子 i，令 j=r/i，检查 gcd(i,j)==1 就计一对。和思路二等价，但不用质因数分解，直接枚举因子，r 很大时可能慢一些。',
        complexity: '时间 O(√r·log)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    long long x, y;
    cin >> x >> y;
    if (y % x != 0) { cout << 0 << endl; return 0; }
    long long r = y / x, cnt = 0;
    for (long long i = 1; i * i <= r; i++) {
        if (r % i) continue;
        long long j = r / i;
        if (__gcd(i, j) == 1) {
            cnt++;
            if (i != j) cnt++;
        }
    }
    cout << cnt << endl;
    return 0;
}`
      }
    ]
  },

  P1030: {
    pid: 'P1030',
    title: '求先序排列',
    level: '普及-',
    intro: '给中序和后序，求先序。后序的最后一个字符一定是根，拿着根去中序里一劈两半，左边是左子树、右边是右子树，再递归即可。',
    pitfalls: [
      '后序去掉根之后，前一段属于左子树、后一段属于右子树，切分长度要按中序里左子树的节点数。',
      '节点用大写字母且互不相同，可以直接 find 定位。',
      '空串要返回，否则会越界。'
    ],
    variants: '给先序和中序求后序；或者节点用数字、允许重复（需要额外处理）。',
    approaches: [
      {
        name: '思路一：递归 + substr 切串',
        idea: '每次取后序末位当根，打印根（先序先根），在中序里找到根的位置 pos，则左子树有 pos 个节点。递归处理「中序左段 + 后序前 pos 个」和「中序右段 + 后序剩下的」。substr 写法直观，节点很少时完全够用。',
        complexity: '时间 O(n²)（substr 拷贝），n ≤ 8',
        code: `#include <bits/stdc++.h>
using namespace std;

string pre(string in, string post) {
    if (in.empty()) return "";
    char root = post.back();
    int pos = in.find(root);
    string res(1, root);
    res += pre(in.substr(0, pos), post.substr(0, pos));
    res += pre(in.substr(pos + 1), post.substr(pos, post.size() - 1 - pos));
    return res;
}

int main() {
    string in, post;
    cin >> in >> post;
    cout << pre(in, post) << endl;
    return 0;
}`
      },
      {
        name: '思路二：递归 + 下标，不拷贝字符串',
        idea: '用四个下标表示当前子树在中序、后序里的区间，避免 substr 反复拷贝。核心还是「后序右端点是根、中序按根分左右」，但每次切分只移动下标，复杂度更干净，也更容易改成迭代。',
        complexity: '时间 O(n²)（每次 find），空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

string in, post, ans;

void dfs(int il, int ir, int pl, int pr) {
    if (il > ir) return;
    char root = post[pr];
    ans += root;
    int pos = il;
    while (in[pos] != root) pos++;
    int leftLen = pos - il;
    dfs(il, pos - 1, pl, pl + leftLen - 1);
    dfs(pos + 1, ir, pl + leftLen, pr - 1);
}

int main() {
    cin >> in >> post;
    dfs(0, in.size() - 1, 0, post.size() - 1);
    cout << ans << endl;
    return 0;
}`
      },
      {
        name: '思路三：先建树，再先序遍历',
        idea: '按递归关系把节点和左右孩子指针建出来，然后从根做一次先序遍历。多花一点空间，但树结构留着，后面要算深度、输出层序都能直接用。适合题目还有第二问的情况。',
        complexity: '时间 O(n²)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

struct Node { char ch; int l = -1, r = -1; };
vector<Node> tr;
string in, post;

int build(int il, int ir, int pl, int pr) {
    if (il > ir) return -1;
    char root = post[pr];
    int id = tr.size();
    tr.push_back({root});
    int pos = il;
    while (in[pos] != root) pos++;
    int leftLen = pos - il;
    tr[id].l = build(il, pos - 1, pl, pl + leftLen - 1);
    tr[id].r = build(pos + 1, ir, pl + leftLen, pr - 1);
    return id;
}

void preorder(int u) {
    if (u == -1) return;
    cout << tr[u].ch;
    preorder(tr[u].l);
    preorder(tr[u].r);
}

int main() {
    cin >> in >> post;
    int root = build(0, in.size() - 1, 0, post.size() - 1);
    preorder(root);
    cout << endl;
    return 0;
}`
      }
    ]
  },

  P1031: {
    pid: 'P1031',
    title: '均分纸牌',
    level: '普及-',
    intro: '每堆只能和相邻堆交换，目标是人手一样多。从左往右看：第 i 堆多了就把多的推给 i+1，少了就从 i+1 拿，这一步不可避免，所以贪心就是最优。',
    pitfalls: [
      '只能相邻传递，不能一次跨堆。',
      '已经等于平均值的堆不要再动，否则次数会变多。',
      '最后一次传递后所有堆相等，最后一堆不需要再处理。'
    ],
    variants: '环形纸牌（首尾也相邻）需要先找断点；或者每次只能移动固定张数。',
    approaches: [
      {
        name: '思路一：从左到右贪心传递',
        idea: '算出平均值 avg。从左往右，若第 i 堆不等于 avg，就把差值直接推给第 i+1 堆，操作数 +1。因为第 i 堆只能通过 i+1 调整，这一步是必须的，所以贪心不会多算。扫到 n-1 即可。',
        complexity: '时间 O(n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    int sum = 0;
    for (int i = 0; i < n; i++) { cin >> a[i]; sum += a[i]; }
    int avg = sum / n, cnt = 0;
    for (int i = 0; i < n - 1; i++) {
        if (a[i] != avg) {
            a[i + 1] += a[i] - avg;
            a[i] = avg;
            cnt++;
        }
    }
    cout << cnt << endl;
    return 0;
}`
      },
      {
        name: '思路二：前缀和不为 0 的段数',
        idea: '把每堆减去 avg，问题变成「用最少的相邻合并让数组全 0」。从左累加前缀和，只要当前前缀和不为 0，说明这一段还没配平，必须有一次跨过这条边的传递。因此答案就是前缀和不为 0 的位置个数。这个角度能解释为什么贪心是最优。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    int sum = 0;
    for (int i = 0; i < n; i++) { cin >> a[i]; sum += a[i]; }
    int avg = sum / n;
    long long pre = 0;
    int cnt = 0;
    for (int i = 0; i < n - 1; i++) {
        pre += a[i] - avg;
        if (pre != 0) cnt++;
    }
    cout << cnt << endl;
    return 0;
}`
      }
    ]
  },

  P1035: {
    pid: 'P1035',
    title: '级数求和',
    level: '入门',
    intro: '求最小的 n 使 1+1/2+…+1/n > k。直接累加就行，k 不大时 n 也不大；要注意用浮点数并控制好比较的边界。',
    pitfalls: [
      '必须严格大于 k，等于不算。',
      '用 double 累加，1/n 要写成 1.0/n，否则整除恒为 0。',
      'n 从 1 开始累加，别漏掉第一项。'
    ],
    variants: '改成求 S_n 首次超过 k 时的和；或者 k 很大时需要更快的近似公式。',
    approaches: [
      {
        name: '思路一：边加边判，直到超过 k',
        idea: '从 n=1 开始，每次把 1.0/n 加到 sum 上，加完立刻判断是否大于 k，是就输出 n。循环次数等于答案，k ≤ 15 时 n 约 1.8×10⁶，一秒内轻松跑完。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int k;
    cin >> k;
    double sum = 0;
    int n = 0;
    while (sum <= k) {
        n++;
        sum += 1.0 / n;
    }
    cout << n << endl;
    return 0;
}`
      },
      {
        name: '思路二：先打表，再二分查找',
        idea: '把前缀和 S_n 依次存进数组（天然单调递增），直到超过 k，然后二分找第一个 S_n > k 的下标。适合需要多次询问不同 k 的场景：表只打一次，后面每次 O(log n)。单次询问时比直接循环多花一点空间。',
        complexity: '时间 O(n + log n)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int k;
    cin >> k;
    vector<double> s(1, 0.0);
    int n = 0;
    while (s.back() <= k) {
        n++;
        s.push_back(s.back() + 1.0 / n);
    }
    int lo = 1, hi = n;
    while (lo < hi) {
        int mid = (lo + hi) / 2;
        if (s[mid] > k) hi = mid; else lo = mid + 1;
    }
    cout << lo << endl;
    return 0;
}`
      }
    ]
  },

  P1036: {
    pid: 'P1036',
    title: '选数',
    level: '普及-',
    intro: '从 n 个数里选 k 个求和，统计和为素数的方案数。n ≤ 20，组合数最多 C(20,10)=184756，枚举全部组合完全够，重点是别重复选。',
    pitfalls: [
      '组合不计顺序，递归时用「从第 pos 个往后选」避免重复。',
      '和最大 20×5×10⁶=10⁸，判素数试除到 sqrt 即可。',
      'k=0 或 k>n 的边界要能正常返回。'
    ],
    variants: '要求输出具体的组合；或者 n 大到 40，需要 meet-in-the-middle。',
    approaches: [
      {
        name: '思路一：DFS 枚举组合',
        idea: 'dfs(pos, chosen, sum)：从 pos 开始往后选，选够 k 个就判断 sum 是否素数。每次只往后面的下标走，天然不重复。这是组合枚举的模板写法，剪枝可以加「剩下的数不够选就返回」。',
        complexity: '时间 O(C(n,k)·√sum)，空间 O(k)',
        code: `#include <bits/stdc++.h>
using namespace std;

int n, k, a[25], ans = 0;

bool isPrime(int x) {
    if (x < 2) return false;
    for (int i = 2; i * i <= x; i++) if (x % i == 0) return false;
    return true;
}

void dfs(int pos, int chosen, int sum) {
    if (chosen == k) { if (isPrime(sum)) ans++; return; }
    if (n - pos < k - chosen) return;
    for (int i = pos; i < n; i++) dfs(i + 1, chosen + 1, sum + a[i]);
}

int main() {
    cin >> n >> k;
    for (int i = 0; i < n; i++) cin >> a[i];
    dfs(0, 0, 0);
    cout << ans << endl;
    return 0;
}`
      },
      {
        name: '思路二：二进制掩码枚举子集',
        idea: 'n ≤ 20，用一个 20 位整数表示选了哪些数：枚举 0 到 2ⁿ-1，若二进制里恰有 k 个 1 就求和判素数。写法短、不易写错，代价是枚举了所有子集（2²⁰≈10⁶），比组合枚举多但仍在可接受范围。',
        complexity: '时间 O(2ⁿ·√sum)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];

    int ans = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (__builtin_popcount(mask) != k) continue;
        int sum = 0;
        for (int i = 0; i < n; i++) if (mask >> i & 1) sum += a[i];
        bool prime = sum >= 2;
        for (int d = 2; d * d <= sum; d++) if (sum % d == 0) { prime = false; break; }
        if (prime) ans++;
    }
    cout << ans << endl;
    return 0;
}`
      }
    ]
  },

  P1037: {
    pid: 'P1037',
    title: '产生数',
    level: '普及/提高-',
    intro: '每个数位可以按规则反复变换，问能得到多少个不同的整数。不同数位互不影响，所以先算「数字 d 能变成几种数字」，再把每一位的方案数乘起来——答案会很大，要用高精度。',
    pitfalls: [
      '规则可以连用（2→5、5→7 则 2 能到 7），要先求传递闭包。',
      '每一位独立，答案 = 各位可达数之积，不是相加。',
      '乘积可能几十位，必须用高精度。'
    ],
    variants: '规则带方向但允许反向（无向图连通分量）；或者要求输出具体能产生的数。',
    approaches: [
      {
        name: '思路一：对每个数字 DFS 求可达集合',
        idea: '把 0~9 看成 10 个点，规则是边。对每个起点做一次 DFS/BFS，统计能到达多少个不同数字（含自己）。然后遍历 n 的每一位，把对应的可达个数乘进高精度结果。',
        complexity: '时间 O(10·(10+k) + 位数·高精度)，空间 O(10)',
        code: `#include <bits/stdc++.h>
using namespace std;

bool g[10][10], vis[10];
int cnt[10];

void dfs(int u) {
    vis[u] = true;
    for (int v = 0; v < 10; v++)
        if (g[u][v] && !vis[v]) dfs(v);
}

int main() {
    string n;
    int k;
    cin >> n >> k;
    for (int i = 0; i < k; i++) {
        int x, y;
        cin >> x >> y;
        g[x][y] = true;
    }

    for (int d = 0; d < 10; d++) {
        memset(vis, 0, sizeof(vis));
        dfs(d);
        int c = 0;
        for (int v = 0; v < 10; v++) c += vis[v];
        cnt[d] = c;
    }

    vector<int> res(1, 1);
    for (char ch : n) {
        int m = cnt[ch - '0'], carry = 0;
        for (size_t i = 0; i < res.size(); i++) {
            int t = res[i] * m + carry;
            res[i] = t % 10;
            carry = t / 10;
        }
        while (carry) { res.push_back(carry % 10); carry /= 10; }
    }
    for (int i = (int)res.size() - 1; i >= 0; i--) cout << res[i];
    cout << endl;
    return 0;
}`
      },
      {
        name: '思路二：Floyd 求传递闭包',
        idea: '把规则矩阵做一次 Floyd：g[i][j] 表示 i 能否（经过若干步）变成 j。三重循环只有 10³，非常快。之后每个数字的可达个数就是它那一行（加上自己）的和，再逐位相乘。Floyd 的好处是不用为每个起点单独搜索，代码更短。',
        complexity: '时间 O(10³ + 位数·高精度)，空间 O(10²)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string n;
    int k;
    cin >> n >> k;
    bool g[10][10] = {false};
    for (int i = 0; i < 10; i++) g[i][i] = true;
    for (int i = 0; i < k; i++) {
        int x, y;
        cin >> x >> y;
        g[x][y] = true;
    }
    for (int m = 0; m < 10; m++)
        for (int i = 0; i < 10; i++)
            for (int j = 0; j < 10; j++)
                if (g[i][m] && g[m][j]) g[i][j] = true;

    int cnt[10] = {0};
    for (int i = 0; i < 10; i++)
        for (int j = 0; j < 10; j++) cnt[i] += g[i][j];

    vector<int> res(1, 1);
    for (char ch : n) {
        int m = cnt[ch - '0'], carry = 0;
        for (size_t i = 0; i < res.size(); i++) {
            int t = res[i] * m + carry;
            res[i] = t % 10;
            carry = t / 10;
        }
        while (carry) { res.push_back(carry % 10); carry /= 10; }
    }
    for (int i = (int)res.size() - 1; i >= 0; i--) cout << res[i];
    cout << endl;
    return 0;
}`
      }
    ]
  },

  P1042: {
    pid: 'P1042',
    title: '乒乓球',
    level: '普及-',
    intro: '按 11 分制和 21 分制分别统计比分。一局结束的条件是「有人达到目标分且分差 ≥2」，结束后立刻清零开始下一局；最后即使 0:0 也要输出当前局。',
    pitfalls: [
      '结束条件不是「到 11 分」而是「≥11 且领先 2 分」，10:10 之后要打到 12:10。',
      '一局结束后马上开始下一局，包括最后一场也要输出（可能是 0:0）。',
      '遇到 E 立刻停止，后面的字符全部忽略。'
    ],
    variants: '改成羽毛球 21 分制、必须领先 2 分且封顶 30 分；或者统计每局用时。',
    approaches: [
      {
        name: '思路一：先把 W/L 收进字符串，再分别统计',
        idea: '读入时只保留 W 和 L，遇到 E 停止。写一个 solve(limit) 按规则扫一遍序列，达到「≥limit 且分差 ≥2」就输出并清零，最后补输出当前局。主程序调用两次，中间打空行。结构最清晰，也方便加第三种赛制。',
        complexity: '时间 O(len)，空间 O(len)',
        code: `#include <bits/stdc++.h>
using namespace std;

string seq;

void solve(int limit) {
    int w = 0, l = 0;
    for (char c : seq) {
        if (c == 'W') w++; else l++;
        if ((w >= limit || l >= limit) && abs(w - l) >= 2) {
            cout << w << ":" << l << "\\n";
            w = l = 0;
        }
    }
    cout << w << ":" << l << "\\n";
}

int main() {
    char c;
    while (cin >> c) {
        if (c == 'E') break;
        if (c == 'W' || c == 'L') seq += c;
    }
    solve(11);
    cout << "\\n";
    solve(21);
    return 0;
}`
      },
      {
        name: '思路二：边读边统计两套比分',
        idea: '不存序列，读一个字符就同时更新 11 分制和 21 分制的当前比分，哪套达到结束条件就立刻记录并清零。省掉了字符串，逻辑更接近「现场记分」。代价是两套规则的代码要写两遍（或用循环 + 数组存结果）。',
        complexity: '时间 O(len)，空间 O(局数)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    vector<pair<int,int>> r11, r21;
    int w11 = 0, l11 = 0, w21 = 0, l21 = 0;
    char c;
    while (cin >> c) {
        if (c == 'E') break;
        if (c != 'W' && c != 'L') continue;
        if (c == 'W') { w11++; w21++; }
        else { l11++; l21++; }
        if ((w11 >= 11 || l11 >= 11) && abs(w11 - l11) >= 2) {
            r11.push_back({w11, l11});
            w11 = l11 = 0;
        }
        if ((w21 >= 21 || l21 >= 21) && abs(w21 - l21) >= 2) {
            r21.push_back({w21, l21});
            w21 = l21 = 0;
        }
    }
    r11.push_back({w11, l11});
    r21.push_back({w21, l21});

    for (auto &p : r11) cout << p.first << ":" << p.second << "\\n";
    cout << "\\n";
    for (auto &p : r21) cout << p.first << ":" << p.second << "\\n";
    return 0;
}`
      }
    ]
  },

  P1044: {
    pid: 'P1044',
    title: '栈',
    level: '普及-',
    intro: '1..n 依次进栈，任意时刻可以进栈或出栈，问能得到多少种不同的输出序列。答案就是第 n 个卡特兰数：C(2n,n)/(n+1)。',
    pitfalls: [
      'n=18 时答案是 4.77×10⁹，用 long long，不要用 int。',
      '卡特兰数不能用「阶乘直接算再除」，中间会溢出，要么递推要么边乘边除。',
      '递推式 h[n]=Σh[i]·h[n-1-i] 的下标别写错。'
    ],
    variants: '求第 n 个卡特兰数对质数取模（需要逆元）；或者输出所有合法出栈序列。',
    approaches: [
      {
        name: '思路一：卡特兰递推',
        idea: '按「第一个出栈的是谁」分类：若 1 在第 i+1 个位置出栈，则它前面有 i 个数先出（h[i] 种），后面有 n-1-i 个数（h[n-1-i] 种），乘起来求和。这就是卡特兰数的经典递推，O(n²) 对 n ≤ 18 毫无压力。',
        complexity: '时间 O(n²)，空间 O(n)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> h(n + 1, 0);
    h[0] = 1;
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < i; j++)
            h[i] += h[j] * h[i - 1 - j];
    cout << h[n] << endl;
    return 0;
}`
      },
      {
        name: '思路二：组合数公式',
        idea: '卡特兰数 = C(2n,n)/(n+1)。直接算阶乘会溢出，所以用「乘一项、除一项」的方式求组合数：res = res*(n+i)/i，全程整数。最后除以 n+1。n=18 时中间值约 9×10⁹，long long 安全。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long c = 1;
    for (int i = 1; i <= n; i++) {
        c = c * (n + i) / i;
    }
    cout << c / (n + 1) << endl;
    return 0;
}`
      },
      {
        name: '思路三：二维 DP 数路径',
        idea: '把「进栈」看成向右走、「出栈」看成向上走，任何时刻出栈次数不能超过进栈次数，于是问题变成从 (0,0) 到 (n,n) 且不越过对角线的路径数。dp[i][j] 表示进 i 次、出 j 次的方案数，转移 dp[i][j]=dp[i-1][j]+dp[i][j-1]（j ≤ i）。',
        complexity: '时间 O(n²)，空间 O(n²)',
        code: `#include <bits/stdc++.h>
using namespace std;

long long dp[20][20];

int main() {
    int n;
    cin >> n;
    for (int i = 0; i <= n; i++) dp[i][0] = 1;
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= i; j++)
            dp[i][j] = dp[i - 1][j] + dp[i][j - 1];
    cout << dp[n][n] << endl;
    return 0;
}`
      }
    ]
  },

  P1049: {
    pid: 'P1049',
    title: '装箱问题',
    level: '普及-',
    intro: '箱子容量 V，n 个物品各有体积，能装多少装多少，求最小剩余空间。这是「体积就是价值」的 0/1 背包：让装进去的总体积尽量大。',
    pitfalls: [
      '一维写法容量必须倒序，正序会重复使用同一件物品。',
      '答案是 V - 最大可装体积，不是最大体积本身。',
      '物品体积可能大于箱子容量，循环范围要处理。'
    ],
    variants: '每个物品有价值和体积（普通 0/1 背包）；或者每种物品有多个（多重背包）。',
    approaches: [
      {
        name: '思路一：一维 0/1 背包',
        idea: 'dp[j] 表示容量 j 能装下的最大体积。对每件物品，从 V 倒着枚举 j，dp[j]=max(dp[j], dp[j-v]+v)。倒序保证每件只用一次。最后输出 V-dp[V]。',
        complexity: '时间 O(nV)，空间 O(V)',
        code: `#include <bits/stdc++.h>
using namespace std;

int dp[20005];

int main() {
    int V, n;
    cin >> V >> n;
    for (int i = 0; i < n; i++) {
        int v;
        cin >> v;
        for (int j = V; j >= v; j--)
            dp[j] = max(dp[j], dp[j - v] + v);
    }
    cout << V - dp[V] << endl;
    return 0;
}`
      },
      {
        name: '思路二：二维 DP，按物品逐件考虑',
        idea: 'dp[i][j] 表示前 i 件物品、容量 j 时能装的最大体积，转移是不装（dp[i-1][j]）或装（dp[i-1][j-v]+v）取大。二维写法状态含义最直白，适合第一次学背包时对照一维版理解「为什么能压掉一维」。',
        complexity: '时间 O(nV)，空间 O(nV)',
        code: `#include <bits/stdc++.h>
using namespace std;

int v[35], dp[35][20005];

int main() {
    int V, n;
    cin >> V >> n;
    for (int i = 1; i <= n; i++) cin >> v[i];
    for (int i = 1; i <= n; i++) {
        for (int j = 0; j <= V; j++) {
            dp[i][j] = dp[i - 1][j];
            if (j >= v[i]) dp[i][j] = max(dp[i][j], dp[i - 1][j - v[i]] + v[i]);
        }
    }
    cout << V - dp[n][V] << endl;
    return 0;
}`
      }
    ]
  },

  P1051: {
    pid: 'P1051',
    title: '谁拿了最多奖学金',
    level: '普及-',
    intro: '五种奖学金各有条件，可以叠加。按题意逐条判断、累加即可，最后找奖金最高的人（并列取最先出现的）。这是一道纯模拟题，考的是条件别写错。',
    pitfalls: [
      '条件都是「高于」而不是「不低于」，80 分不满足 >80。',
      '论文数 ≥1 才算院士奖学金；学生干部和西部学生是字符 Y/N。',
      '并列最高取输入中最早出现的，用 > 更新而不是 >=。'
    ],
    variants: '增加奖学金种类或名额限制（需要排序/贪心）；或者输出每个人的明细。',
    approaches: [
      {
        name: '思路一：逐条 if 累加',
        idea: '读入一个学生就依次判断五项条件，满足就加对应金额，同时累加总奖金。用 best 记录当前最高分和姓名，只有严格大于才更新，保证并列时保留最早的人。最后输出三行。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    string bestName;
    int bestMoney = -1, total = 0;
    for (int i = 0; i < n; i++) {
        string name;
        int avg, review, papers;
        char cadre, west;
        cin >> name >> avg >> review >> cadre >> west >> papers;

        int money = 0;
        if (avg > 80 && papers >= 1) money += 8000;
        if (avg > 85 && review > 80) money += 4000;
        if (avg > 90) money += 2000;
        if (avg > 85 && west == 'Y') money += 1000;
        if (review > 80 && cadre == 'Y') money += 850;

        total += money;
        if (money > bestMoney) { bestMoney = money; bestName = name; }
    }
    cout << bestName << "\\n" << bestMoney << "\\n" << total << "\\n";
    return 0;
}`
      },
      {
        name: '思路二：条件表 + 结构体',
        idea: '把五项奖学金写成数组（金额 + 判定 lambda），每个学生循环一遍条件表。好处是加奖学金只需加一行数据，不用改主体逻辑；坏处是 lambda 捕获稍绕。适合题目条件很多、容易漏写的情况。',
        complexity: '时间 O(n)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

struct Student { string name; int avg, review, papers; char cadre, west; };

int main() {
    int n;
    cin >> n;
    vector<Student> a(n);
    for (auto &s : a) cin >> s.name >> s.avg >> s.review >> s.cadre >> s.west >> s.papers;

    vector<pair<int, function<bool(const Student&)>>> rules = {
        {8000, [](const Student &s) { return s.avg > 80 && s.papers >= 1; }},
        {4000, [](const Student &s) { return s.avg > 85 && s.review > 80; }},
        {2000, [](const Student &s) { return s.avg > 90; }},
        {1000, [](const Student &s) { return s.avg > 85 && s.west == 'Y'; }},
        {850,  [](const Student &s) { return s.review > 80 && s.cadre == 'Y'; }}
    };

    int bestMoney = -1, total = 0;
    string bestName;
    for (auto &s : a) {
        int money = 0;
        for (auto &r : rules) if (r.second(s)) money += r.first;
        total += money;
        if (money > bestMoney) { bestMoney = money; bestName = s.name; }
    }
    cout << bestName << "\\n" << bestMoney << "\\n" << total << "\\n";
    return 0;
}`
      }
    ]
  },

  P1055: {
    pid: 'P1055',
    title: 'ISBN 号码',
    level: '普及-',
    intro: 'ISBN 的识别码由前 9 位数字加权求和 mod 11 得到，10 记作 X。判断输入的识别码对不对，错了就输出正确的完整号码。',
    pitfalls: [
      '加权系数是 1..9，按数字顺序，不是按字符位置（横线不算）。',
      '余数 10 对应大写 X，不是数字 10。',
      '输入格式固定 x-xxx-xxxxx-x，直接按位置取字符最省事。'
    ],
    variants: '校验 13 位 ISBN；或者批量校验并统计错误率。',
    approaches: [
      {
        name: '思路一：按固定位置取数字',
        idea: '格式固定，前 12 个字符里第 0、2、3、4、6、7、8、9、10 位是数字，最后一位是识别码。按顺序乘 1..9 求和，mod 11 得校验值，和末位比较。不用处理字符串拆分，写起来最短。',
        complexity: '时间 O(1)，空间 O(1)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;
    int sum = 0, idx = 1;
    for (int i = 0; i < 11; i++) {
        if (s[i] == '-') continue;
        sum += (s[i] - '0') * idx++;
    }
    int mod = sum % 11;
    char want = (mod == 10) ? 'X' : char('0' + mod);
    if (s[12] == want) cout << "Right" << endl;
    else {
        s[12] = want;
        cout << s << endl;
    }
    return 0;
}`
      },
      {
        name: '思路二：先去掉横线再算',
        idea: '把所有横线删掉，得到 10 个字符，前 9 个是数字、最后一个是识别码。这样不用记位置，逻辑更通用（换成 13 位 ISBN 也能改）。算完把识别码写回原串最后一位输出。',
        complexity: '时间 O(len)，空间 O(len)',
        code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    string s, t;
    cin >> s;
    for (char c : s) if (c != '-') t += c;

    int sum = 0;
    for (int i = 0; i < 9; i++) sum += (t[i] - '0') * (i + 1);
    int mod = sum % 11;
    char want = (mod == 10) ? 'X' : char('0' + mod);

    if (t[9] == want) cout << "Right" << endl;
    else {
        s.back() = want;
        cout << s << endl;
    }
    return 0;
}`
      }
    ]
  }
};