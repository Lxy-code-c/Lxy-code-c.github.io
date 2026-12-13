// 本站原创题解：一题多解，每种思路都写清「为什么想到」「复杂度」「坑在哪」。
// 题面版权属出题人与洛谷，这里只写解法，正文不搬运题面。
export const EDITORIALS = {
  P1001: {
    pid: 'P1001',
    title: 'A+B Problem',
    level: '入门',
    intro: '最简单的题，正好用来把「读入—计算—输出」这条链路和几种常见写法一次走通。',
    approaches: [
      {
        name: '思路一：cin / cout',
        idea: 'C++ 的流输入输出会自动识别类型，写起来最短。适合刚开始学、不追求速度的阶段。注意 main 必须返回 int，输出不要带任何提示语。',
        complexity: '时间 O(1)，空间 O(1)',
        code: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    cout << a + b << endl;
    return 0;
}`,
        note: 'endl 会刷新缓冲区，单次输出无所谓；大量输出时改用 \'\\n\' 更快。',
      },
      {
        name: '思路二：scanf / printf',
        idea: 'C 风格 IO 不涉及流同步，通常比 cin 快。格式化字符串里 %d 对应 int，读两个数就写两个 %d。',
        complexity: '时间 O(1)，空间 O(1)',
        code: `#include <cstdio>

int main() {
    int a, b;
    scanf("%d%d", &a, &b);
    printf("%d\\n", a + b);
    return 0;
}`,
        note: 'scanf 的变量前必须加 &，漏掉不会报错，但程序会崩或者读到垃圾值。',
      },
      {
        name: '思路三：关闭流同步 / 快速读入',
        idea: '如果一份代码里既要读几百万个数，cin 可能成为瓶颈。两种加速：关闭 C 与 C++ 的流同步，或者手写 fread 快读。本题数据极小，用不上，但这是后面大数据的必备技能。',
        complexity: '时间 O(1)，快读常数更小',
        code: `#include <cstdio>

int main() {
    // ios::sync_with_stdio(false); cin.tie(nullptr);  // 流加速
    long long a, b;
    scanf("%lld%lld", &a, &b);
    printf("%lld\\n", a + b);
    return 0;
}`,
        note: '本题 |a|,|b| ≤ 10^9，相加可能到 2×10^9，刚好超过 int 上限 2147483647 一点点，用 long long 更保险。',
      },
    ],
    pitfalls: [
      '输出里不能出现「请输入 a 和 b」这类提示语，评测机会判 WA。',
      'a + b 可能溢出 int：两个 10^9 相加是 2×10^9 > 2147483647。',
      'main 的返回值必须是 int，结尾要 return 0。',
    ],
    variants: '把「两个数相加」换成「多个数求和」，就是循环读入的入门练习；再进一步是「高精度加法」，处理几百位的数字。',
  },

  P1008: {
    pid: 'P1008',
    title: '三连击',
    level: '普及-',
    intro: '把 1 到 9 分成三组三位数，比例 1:2:3。核心问题只有一个：怎么判断九个数字恰好各用一次。',
    approaches: [
      {
        name: '思路一：枚举第一个数，检查数位',
        idea: '三数比例固定，只要确定第一个数 x，另外两个就是 2x、3x。x 最小 123，最大 329（因为 3x ≤ 987）。每次把三个数的每一位拆出来，用计数数组看 1 到 9 是否各出现一次、有没有 0。',
        complexity: '时间 O(207 × 9)，空间 O(1)',
        code: `#include <cstdio>

bool check(int a, int b, int c) {
    int cnt[10] = {0};
    int num[3] = {a, b, c};
    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 3; j++) {
            int d = num[i] % 10;
            if (d == 0) return false;   // 不能有 0
            cnt[d]++;
            num[i] /= 10;
        }
    }
    for (int d = 1; d <= 9; d++)
        if (cnt[d] != 1) return false;
    return true;
}

int main() {
    for (int x = 123; x <= 329; x++) {
        if (check(x, 2 * x, 3 * x))
            printf("%d %d %d\\n", x, 2 * x, 3 * x);
    }
    return 0;
}`,
        note: '拆分时先把三个数拷进临时数组，否则原数会被除没，后面就没法输出了。',
      },
      {
        name: '思路二：全排列 + 拼数',
        idea: '题目本质是「1 到 9 的一个排列」，用 next_permutation 枚举全部 9! = 362880 种排列，取前三位、中三位、后三位拼成三个数，检查比例是否 1:2:3。写法短，思路最贴近题意。',
        complexity: '时间 O(9! × 9)，约 3×10^6 次操作',
        code: `#include <algorithm>
#include <cstdio>
using namespace std;

int main() {
    int a[9] = {1, 2, 3, 4, 5, 6, 7, 8, 9};
    do {
        int x = a[0] * 100 + a[1] * 10 + a[2];
        int y = a[3] * 100 + a[4] * 10 + a[5];
        int z = a[6] * 100 + a[7] * 10 + a[8];
        if (y == 2 * x && z == 3 * x)
            printf("%d %d %d\\n", x, y, z);
    } while (next_permutation(a, a + 9));
    return 0;
}`,
        note: 'next_permutation 要求数组一开始是升序，这样才会按字典序把所有排列走一遍。',
      },
      {
        name: '思路三：九层循环（暴力到底）',
        idea: '九个数各自独立枚举 1 到 9，再判断互不相同，逻辑最直白，但 9^9 ≈ 3.9 亿，太慢，只适合用来理解题意。加上「已经用过的数字跳过」的剪枝后，实际就是手写全排列。',
        complexity: '未剪枝 O(9^9)，剪枝后 O(9!)',
        code: `#include <cstdio>

int a[9];
bool used[10];

void dfs(int d) {
    if (d == 9) {
        int x = a[0] * 100 + a[1] * 10 + a[2];
        int y = a[3] * 100 + a[4] * 10 + a[5];
        int z = a[6] * 100 + a[7] * 10 + a[8];
        if (y == 2 * x && z == 3 * x) printf("%d %d %d\\n", x, y, z);
        return;
    }
    for (int i = 1; i <= 9; i++) {
        if (used[i]) continue;
        used[i] = true;
        a[d] = i;
        dfs(d + 1);
        used[i] = false;
    }
}

int main() {
    dfs(0);
    return 0;
}`,
        note: '这道题的结果只有四组，输出顺序要和题目要求一致：先按第一个数从小到大。',
      },
    ],
    pitfalls: [
      '第一个数从 123 开始、到 329 结束，写小了漏解，写大了 3x 会超过三位数。',
      '必须检查 0 不出现，否则像 120 这样的数会被误判。',
      '用全排列法时，忘记 next_permutation 的初始升序会漏掉大量排列。',
    ],
    variants: '把比例改成 1:2:3:4（四组两位数）就是另一道经典题；也可以改成「用 0 到 9 十个数字各一次组成两个五位数，且一个是另一个的倍数」。',
  },

  P1046: {
    pid: 'P1046',
    title: '陶陶摘苹果',
    level: '入门',
    intro: '十棵苹果树，陶陶加上板凳能够到的高度是身高加 30，数一数能摘几棵。',
    approaches: [
      {
        name: '思路一：数组 + 循环计数',
        idea: '先把十个高度读进数组，再读身高 h，遍历数组，只要 h + 30 不小于树高就计数。最贴合题意的写法。',
        complexity: '时间 O(10)，空间 O(10)',
        code: `#include <cstdio>

int main() {
    int a[10], h, cnt = 0;
    for (int i = 0; i < 10; i++) scanf("%d", &a[i]);
    scanf("%d", &h);
    for (int i = 0; i < 10; i++)
        if (h + 30 >= a[i]) cnt++;
    printf("%d\\n", cnt);
    return 0;
}`,
        note: '题目固定 10 棵，数组开 10 就够；如果改成 n 棵，循环上界换成 n 即可。',
      },
      {
        name: '思路二：边读边判断（不用数组）',
        idea: '身高在最后才读入，所以不能边读边判断——除非先把身高读到，再读树高。但输入顺序是树高在前，所以这个「省空间」的写法要借助一个临时数组，反而没省。真正省空间的做法是把十个高度先存起来，和思路一一样。这里展示「读入全部再处理」的通用模板。',
        complexity: '时间 O(10)，空间 O(10)',
        code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> a(10);
    for (int i = 0; i < 10; i++) cin >> a[i];
    int h;
    cin >> h;
    int cnt = 0;
    for (int x : a) if (x <= h + 30) cnt++;
    cout << cnt << endl;
    return 0;
}`,
        note: '范围 for 循环（for (int x : a)）是 C++11 的写法，读起来比下标更清楚。',
      },
      {
        name: '思路三：count_if + lambda',
        idea: '标准库的 count_if 专门做「满足条件的元素个数」，配一个 lambda 表达式，一行出结果。适合已经熟悉 STL 的同学，面试里也常这么写。',
        complexity: '时间 O(10)',
        code: `#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int a[10];
    for (int i = 0; i < 10; i++) cin >> a[i];
    int h;
    cin >> h;
    cout << count_if(a, a + 10, [h](int x) { return x <= h + 30; }) << endl;
    return 0;
}`,
        note: 'lambda 里的 h 是值捕获，写 [&] 也可以；初学时用普通循环更不容易出错。',
      },
    ],
    pitfalls: [
      '是「身高 + 30 ≥ 树高」才够得到，等号不能丢。',
      '输入顺序是十个数在前、身高在后，读反了就全错。',
      '不要把板凳高度重复加两次。',
    ],
    variants: '把树的数量改成 n、板凳高度也作为输入，就是同一道题的通用版本；再加「每摘一个消耗 1 分钟」，就变成简单模拟。',
  },

  P1085: {
    pid: 'P1085',
    title: '不高兴的津津',
    level: '入门',
    intro: '七天里每天两个数相加，找出第一个超过 8 小时且超得最多的那天；都没超过就输出 0。',
    approaches: [
      {
        name: '思路一：边读边打擂台',
        idea: '不需要存七天数据，读一天算一天，维护当前最大时长和对应星期。因为要求「并列时输出靠前的那天」，只在严格大于时才更新，等号不更新。',
        complexity: '时间 O(7)，空间 O(1)',
        code: `#include <cstdio>

int main() {
    int best = 0, day = 0;
    for (int i = 1; i <= 7; i++) {
        int a, b;
        scanf("%d%d", &a, &b);
        int sum = a + b;
        if (sum > 8 && sum > best) {
            best = sum;
            day = i;
        }
    }
    printf("%d\\n", day);
    return 0;
}`,
        note: 'best 初始为 0，天然处理了「都不超过 8」的情况，最后输出 0。',
      },
      {
        name: '思路二：先存数组再找最大值',
        idea: '把七天的总时长存进数组，用 max_element 找最大值，再从头找它第一次出现的位置。思路更「数据化」，方便后面加统计（比如输出所有超标的日子）。',
        complexity: '时间 O(7)，空间 O(7)',
        code: `#include <algorithm>
#include <cstdio>
using namespace std;

int main() {
    int s[7];
    for (int i = 0; i < 7; i++) {
        int a, b;
        scanf("%d%d", &a, &b);
        s[i] = a + b;
    }
    int mx = *max_element(s, s + 7);
    if (mx <= 8) { printf("0\\n"); return 0; }
    for (int i = 0; i < 7; i++)
        if (s[i] == mx) { printf("%d\\n", i + 1); break; }
    return 0;
}`,
        note: '从头找第一次出现的位置，正好满足「并列取靠前」的要求。',
      },
      {
        name: '思路三：排序 + 结构体（不推荐但要想得通）',
        idea: '把「时长、星期」打包成结构体，按时长降序排序，取第一个；如果它不超过 8 就输出 0。排序会打乱并列时的先后，所以比较函数里必须让时长相同的按星期升序，这就是多关键字排序的训练。',
        complexity: '时间 O(7 log 7)',
        code: `#include <algorithm>
#include <cstdio>
using namespace std;

struct Day { int sum, id; } d[7];

bool cmp(const Day &x, const Day &y) {
    if (x.sum != y.sum) return x.sum > y.sum;
    return x.id < y.id;
}

int main() {
    for (int i = 0; i < 7; i++) {
        int a, b;
        scanf("%d%d", &a, &b);
        d[i].sum = a + b;
        d[i].id = i + 1;
    }
    sort(d, d + 7, cmp);
    printf("%d\\n", d[0].sum > 8 ? d[0].id : 0);
    return 0;
}`,
        note: '七个数排序属于杀鸡用牛刀，但这道题很适合练「并列时怎么办」的比较函数。',
      },
    ],
    pitfalls: [
      '题目问的是「超过 8 小时」里最多的那天，恰好 8 小时不算不高兴。',
      '并列时输出靠前的那天，更新条件必须是严格大于。',
      '七天都不超过 8 时要输出 0，不能输出空行。',
    ],
    variants: '改成「输出所有超过 8 小时的日子」是筛选；改成「一周七天平均时长」是求和；再难一点是「连续最多有几天超标」，那就是最长连续段问题。',
  },

  P1909: {
    pid: 'P1909',
    title: '买铅笔',
    level: '入门',
    intro: '三种包装，每种给出「每包几支、多少钱」，要买够 n 支，求最少花多少钱。包装不能拆开卖。',
    approaches: [
      {
        name: '思路一：对每种包装单独算，取最小',
        idea: '三种包装互不影响，分别算出「只买这一种包装，买够 n 支要花多少钱」，再取三者最小值。买够 n 支需要的包数是 ceil(n / 每包支数)，用整数写法就是 (n + cnt - 1) / cnt。',
        complexity: '时间 O(1)，空间 O(1)',
        code: `#include <cstdio>
#include <algorithm>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    int best = 1 << 30;
    for (int i = 0; i < 3; i++) {
        int cnt, price;
        scanf("%d%d", &cnt, &price);
        int packs = (n + cnt - 1) / cnt;   // 向上取整
        best = min(best, packs * price);
    }
    printf("%d\\n", best);
    return 0;
}`,
        note: '向上取整不要用浮点 ceil，整数除法加上 (cnt - 1) 更稳，也不会因为精度出错。',
      },
      {
        name: '思路二：枚举包数（暴力）',
        idea: '每种包装最多买 n 包（买 n 包一定够），枚举 0 到 n 包，找到第一个支数 ≥ n 的方案，算出花费，和三组取最小。n ≤ 10^4，三重枚举也不会超时，适合用来验证思路一。',
        complexity: '时间 O(3n)',
        code: `#include <cstdio>
#include <algorithm>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    int best = 1 << 30;
    for (int t = 0; t < 3; t++) {
        int cnt, price;
        scanf("%d%d", &cnt, &price);
        for (int k = 0; k <= n; k++) {
            if (k * cnt >= n) {
                best = min(best, k * price);
                break;
            }
        }
    }
    printf("%d\\n", best);
    return 0;
}`,
        note: '找到第一个够用的包数就 break，因为再多买只会更贵（价格为正如题意）。',
      },
      {
        name: '思路三：把三种方案写成数组 + 公式',
        idea: '先读入三组数据存进数组，再用一个循环套公式算，代码更整齐，也方便改成「m 种包装」的通用版本。',
        complexity: '时间 O(m)，本题 m = 3',
        code: `#include <cstdio>
#include <algorithm>
using namespace std;

int main() {
    int n, cnt[3], price[3];
    scanf("%d", &n);
    for (int i = 0; i < 3; i++) scanf("%d%d", &cnt[i], &price[i]);
    int best = 1 << 30;
    for (int i = 0; i < 3; i++) {
        int packs = (n + cnt[i] - 1) / cnt[i];
        best = min(best, packs * price[i]);
    }
    printf("%d\\n", best);
    return 0;
}`,
        note: 'best 初始值要足够大，1<<30 约 10 亿，比任何合法答案都大。',
      },
    ],
    pitfalls: [
      '包装不能拆，不能按「单价 × n」算，必须整包买。',
      '向上取整写成 n / cnt 会少买一包，导致不够。',
      '三种包装分别独立计算，不能混着买——题目没有这种方案。',
    ],
    variants: '如果允许混着买（比如 2 包 A + 1 包 B），就变成完全背包；如果包装有折扣、要求正好买 n 支，就是另一种背包变形。',
  },

  P1047: {
    pid: 'P1047',
    title: '校门外的树',
    level: '普及-',
    intro: '马路上从 0 到 L 每个整数点一棵树，给出 m 个施工区间，把区间内的树移走，问还剩多少棵。',
    approaches: [
      {
        name: '思路一：布尔数组直接标记',
        idea: 'L ≤ 10000，m ≤ 100，直接开一个长度 L+1 的数组表示每棵树在不在，每个区间把对应位置标成「被移走」，最后数还剩下的。代码最短，也最好理解。',
        complexity: '时间 O(L × m)，最坏 10^6，空间 O(L)',
        code: `#include <cstdio>

bool cut[10005];

int main() {
    int L, m;
    scanf("%d%d", &L, &m);
    for (int i = 0; i < m; i++) {
        int u, v;
        scanf("%d%d", &u, &v);
        for (int j = u; j <= v; j++) cut[j] = true;
    }
    int ans = 0;
    for (int j = 0; j <= L; j++)
        if (!cut[j]) ans++;
    printf("%d\\n", ans);
    return 0;
}`,
        note: '注意区间是闭区间 [u, v]，循环要写到 v，写 < v 会少砍一棵。',
      },
      {
        name: '思路二：差分数组',
        idea: '把「区间整体加一」用差分实现，最后做一遍前缀和，被覆盖次数为 0 的位置就是没被砍的树。复杂度从 O(L×m) 降到 O(L+m)，L 变大到 10^7 也能过。',
        complexity: '时间 O(L + m)，空间 O(L)',
        code: `#include <cstdio>

int d[10005];

int main() {
    int L, m;
    scanf("%d%d", &L, &m);
    for (int i = 0; i < m; i++) {
        int u, v;
        scanf("%d%d", &u, &v);
        d[u]++;
        d[v + 1]--;
    }
    int cover = 0, ans = 0;
    for (int i = 0; i <= L; i++) {
        cover += d[i];
        if (cover == 0) ans++;
    }
    printf("%d\\n", ans);
    return 0;
}`,
        note: 'd 数组要开到 L+2，因为 v = L 时会访问 d[L+1]。',
      },
      {
        name: '思路三：区间排序合并',
        idea: '把所有施工区间按左端点排序，合并重叠部分，最后用总树数减去被覆盖的总长度。不依赖 L 的大小，L 到 10^9 也能算。这是「区间合并」的通用套路。',
        complexity: '时间 O(m log m)，空间 O(m)',
        code: `#include <algorithm>
#include <cstdio>
using namespace std;

struct Seg { int l, r; } a[105];

bool cmp(const Seg &x, const Seg &y) { return x.l < y.l; }

int main() {
    int L, m;
    scanf("%d%d", &L, &m);
    for (int i = 0; i < m; i++) scanf("%d%d", &a[i].l, &a[i].r);
    sort(a, a + m, cmp);
    int covered = 0;
    int curL = a[0].l, curR = a[0].r;
    for (int i = 1; i < m; i++) {
        if (a[i].l <= curR + 1) {
            if (a[i].r > curR) curR = a[i].r;
        } else {
            covered += curR - curL + 1;
            curL = a[i].l;
            curR = a[i].r;
        }
    }
    covered += curR - curL + 1;
    printf("%d\\n", L + 1 - covered);
    return 0;
}`,
        note: '合并条件写 a[i].l <= curR + 1 还是 a[i].l <= curR，取决于区间是否连续；本题区间是整数点，相邻也算连成一片，两种写法结果一样。',
      },
    ],
    pitfalls: [
      '树的数量是 L + 1 棵，不是 L 棵，0 号点也有树。',
      '区间是闭区间，标记和差分都要注意右端点。',
      '合并区间时，后一个区间的右端点可能比当前的小，取最大值。',
    ],
    variants: '把「移走」改成「种上」，就是区间覆盖计数；再加「每次询问某个点有没有树」，就需要树状数组或线段树。',
  },
};