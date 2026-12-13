// 本站原创题解 · 第五批（CSP-J 学习路线 S1–S7 基础题，全部原创解析）
export const EDITORIALS5 = {
  P1421: {
    pid: 'P1421', title: '小玉买文具', level: '入门',
    intro: '单价 1 元 9 角，手里的钱是 a 元 b 角，问最多买几支。把「元角」统一成「角」就变成一道整数除法。',
    pitfalls: [
      '单价是 19 角，不是 1.9 元，别混着单位算。',
      '钱也要换成角：a 元 b 角 = 10a+b 角。',
      '问「最多买几支」是向下取整，整数除法天然满足。'
    ],
    variants: '价格带小数点、钱用字符串给出；或者要求输出剩下的钱。',
    approaches: [
      { name: '思路一：统一成角，直接整除', idea: '钱 = a×10+b 角，笔 = 19 角，答案 = 钱 / 笔。整数除法自动向下取整。', complexity: '时间 O(1)，空间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){int a,b;cin>>a>>b;cout<<(a*10+b)/19<<endl;return 0;}` },
      { name: '思路二：先算能买几支再验算', idea: '用「总钱数除以单价」得到支数后，反算总价不超过手头钱数，顺便验证单位换算没错。适合在草稿上自检。', complexity: '时间 O(1)，空间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int a,b; cin>>a>>b;
    int money=a*10+b, price=19;
    int cnt=money/price;
    while(cnt*price>money) cnt--;
    while((cnt+1)*price<=money) cnt++;
    cout<<cnt<<endl;
    return 0;
}` }
    ]
  },

  P1425: {
    pid: 'P1425', title: '小鱼的游泳时间', level: '入门',
    intro: '给开始和结束的时、分，求经过了多少小时多少分。全部换成分相减，再拆回时分即可。',
    pitfalls: [
      '结束时间一定晚于开始时间，不用考虑跨天。',
      '分钟部分要小于 60，拆的时候用 /60 和 %60。',
      '直接「时减时、分减分」会在分不够时出错，必须先统一单位。'
    ],
    variants: '跨天计时；或者给出秒，要求输出时分秒。',
    approaches: [
      { name: '思路一：全部换成分', idea: '开始 = a×60+b，结束 = c×60+d，差值分钟数再拆成 h 和 m。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int a,b,c,d; cin>>a>>b>>c>>d;
    int t=(c*60+d)-(a*60+b);
    cout<<t/60<<" "<<t%60<<endl;
    return 0;
}` },
      { name: '思路二：模拟借位', idea: '先算分钟差，如果为负就向小时借 60；小时差再补上借走的那一小时。这个写法更贴近手算过程。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int a,b,c,d; cin>>a>>b>>c>>d;
    int h=c-a, m=d-b;
    if(m<0){ m+=60; h--; }
    cout<<h<<" "<<m<<endl;
    return 0;
}` }
    ]
  },

  P5710: {
    pid: 'P5710', title: '【深基3.例2】数的性质', level: '入门',
    intro: '两个性质：偶数、以及「大于 4 且不大于 12」。四个人的喜好分别是「都满足」「至少一个」「恰好一个」「都不满足」，本质是布尔运算。',
    pitfalls: [
      '性质 2 是 4 < x ≤ 12，左开右闭，别写成 4 ≤ x。',
      '「恰好一个」是异或，不是「至少一个」。',
      '四个人输出顺序：小 A、Uim、小 B、正妹，别调换。'
    ],
    variants: '增加第三个性质；或者给出区间让判断落在哪一段。',
    approaches: [
      { name: '思路一：两个布尔变量 + 逻辑运算', idea: 'p1 = x 是偶数，p2 = 4<x≤12。小 A = p1&&p2，Uim = p1||p2，小 B = p1^p2，正妹 = !p1&&!p2。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int x; cin>>x;
    bool p1=(x%2==0), p2=(x>4&&x<=12);
    cout<<(p1&&p2)<<" "<<(p1||p2)<<" "<<(p1!=p2)<<" "<<(!p1&&!p2)<<endl;
    return 0;
}` },
      { name: '思路二：数满足的个数', idea: '令 c = p1+p2（0、1、2）。小 A 要 c==2，Uim 要 c>=1，小 B 要 c==1，正妹要 c==0。用计数统一判断，扩展性质时更好改。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int x; cin>>x;
    int p1=(x%2==0), p2=(x>4&&x<=12);
    int c=p1+p2;
    cout<<(c==2)<<" "<<(c>=1)<<" "<<(c==1)<<" "<<(c==0)<<endl;
    return 0;
}` }
    ]
  },

  P5711: {
    pid: 'P5711', title: '【深基3.例3】闰年判断', level: '入门',
    intro: '闰年规则：能被 4 整除且不能被 100 整除，或者能被 400 整除。两个条件满足其一即可。',
    pitfalls: [
      '1900 能被 4 整除也能被 100 整除，不是闰年。',
      '2000 能被 400 整除，是闰年。',
      '两个条件是「或」，不是「且」。'
    ],
    variants: '给定区间统计闰年个数；或者算某天是当年第几天。',
    approaches: [
      { name: '思路一：一行布尔表达式', idea: '直接按定义写 (n%4==0 && n%100!=0) || n%400==0，输出 1/0。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int y; cin>>y;
    cout<<(((y%4==0&&y%100!=0)||y%400==0)?1:0)<<endl;
    return 0;
}` },
      { name: '思路二：分情况判断', idea: '先看是不是整百年：整百年只认 400；不是整百年只认 4。分两支写，逻辑更贴近文字定义。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int y; cin>>y;
    bool leap;
    if(y%100==0) leap=(y%400==0);
    else leap=(y%4==0);
    cout<<(leap?1:0)<<endl;
    return 0;
}` }
    ]
  },

  P5716: {
    pid: 'P5716', title: '【深基3.例9】月份天数', level: '入门',
    intro: '给年份和月份，输出这个月有多少天。1、3、5、7、8、10、12 月 31 天，4、6、9、11 月 30 天，2 月看闰年。',
    pitfalls: [
      '2 月要结合闰年判断，不能固定 28。',
      '月份是 1–12，数组下标要处理好（或者用 0 号位占位）。',
      '闰年规则仍是「4 且非 100，或 400」。'
    ],
    variants: '给定年月日算星期；或者算两个日期相差多少天。',
    approaches: [
      { name: '思路一：打表 + 闰年修正', idea: '用数组存平年每月天数，若闰年且月份为 2 就把 28 改成 29。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int y,m; cin>>y>>m;
    int d[13]={0,31,28,31,30,31,30,31,31,30,31,30,31};
    bool leap=(y%4==0&&y%100!=0)||y%400==0;
    if(leap&&m==2) d[2]=29;
    cout<<d[m]<<endl;
    return 0;
}` },
      { name: '思路二：从 31 天里扣', idea: '先当 31 天，遇到 4、6、9、11 月减 1；2 月减 3（闰年减 2）。不用数组，纯计算。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int y,m; cin>>y>>m;
    int d=31;
    if(m==4||m==6||m==9||m==11) d=30;
    else if(m==2){
        bool leap=(y%4==0&&y%100!=0)||y%400==0;
        d=leap?29:28;
    }
    cout<<d<<endl;
    return 0;
}` }
    ]
  },

  P5720: {
    pid: 'P5720', title: '【深基4.例4】一尺之棰', level: '入门',
    intro: '第一天长度 a，之后每天长度变成 floor(长度/2)，问第几天变成 1。就是反复整除 2 直到 1，数次数。',
    pitfalls: [
      '第一天就算一天，答案从 1 开始计数。',
      '每次是向下取整除以 2，用整数除法即可。',
      'a 本身等于 1 时答案是 1，不是 0。'
    ],
    variants: '每次变成原来的三分之一；或者问第几天小于等于某个值。',
    approaches: [
      { name: '思路一：循环除 2 计数', idea: 'day=1；只要 a>1 就 a/=2、day++。循环结束 day 就是答案。', complexity: '时间 O(log a)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int a; cin>>a;
    int day=1;
    while(a>1){ a/=2; day++; }
    cout<<day<<endl;
    return 0;
}` },
      { name: '思路二：数二进制位数', idea: '反复除 2 直到 1，次数等于 a 的二进制位数，也就是 log2(a) 向下取整加 1。可以移位统计。', complexity: '时间 O(log a)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int a; cin>>a;
    int day=0;
    while(a){ a>>=1; day++; }
    cout<<day<<endl;
    return 0;
}` }
    ]
  },

  P5721: {
    pid: 'P5721', title: '【深基4.例6】数字直角三角形', level: '入门',
    intro: '输出一个直角边为 n 的数字三角形：第一行 n 个数，第二行 n-1 个，依此类推，数字从 1 连续递增，每个补足两位。',
    pitfalls: [
      '每个数固定两位，必须用 %02d 或 setw(2)/setfill(\'0\')。',
      '每行结束要换行，最后一行的换行不影响判题。',
      '数字是连续递增的，不是每行从 1 开始。'
    ],
    variants: '改成右对齐的直角三角形；或者倒着输出。',
    approaches: [
      { name: '思路一：一个计数器顺着打', idea: '维护当前要打印的数 k，外层枚举行数，内层枚举行内个数，每次输出 k 后 k++。', complexity: '时间 O(n²)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    int k=1;
    for(int i=n;i>=1;i--){
        for(int j=1;j<=i;j++) printf("%02d",k++);
        printf("\\n");
    }
    return 0;
}` },
      { name: '思路二：先算每行起点', idea: '第 r 行（从 n 个开始递减）之前的数字个数是等差数列和，可以直接算出起点，再连续打印该行个数。适合想练公式的情况。', complexity: '时间 O(n²)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    int start=1;
    for(int len=n;len>=1;len--){
        for(int t=0;t<len;t++) printf("%02d",start+t);
        start+=len;
        printf("\\n");
    }
    return 0;
}` }
    ]
  },

  P2911: {
    pid: 'P2911', title: '[USACO08OCT] Bovine Bones G', level: '入门',
    intro: '三个骰子面数分别为 S1、S2、S3，掷出所有组合，问出现次数最多的和是几；并列时取最小的和。范围很小，直接枚举所有组合统计。',
    pitfalls: [
      '并列最多时要输出较小的和。',
      '和的范围是 3 到 S1+S2+S3，统计数组要开够。',
      '三重循环总量最多 20×20×40=16000，完全够。'
    ],
    variants: '骰子个数不定；或者每个面概率不同，求概率最大的和。',
    approaches: [
      { name: '思路一：三重循环统计', idea: '枚举 i、j、k，把 cnt[i+j+k] 加一，最后从 3 往上扫，找计数最大且和最小的那个。', complexity: '时间 O(S1·S2·S3)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int a,b,c; cin>>a>>b>>c;
    vector<int> cnt(a+b+c+1,0);
    for(int i=1;i<=a;i++)for(int j=1;j<=b;j++)for(int k=1;k<=c;k++) cnt[i+j+k]++;
    int best=0,bs=0;
    for(int s=3;s<=a+b+c;s++) if(cnt[s]>best){best=cnt[s];bs=s;}
    cout<<bs<<endl;
    return 0;
}` },
      { name: '思路二：两个骰子先卷积，再和第三个卷', idea: '先统计前两个骰子的和分布，再与第三个骰子的每个面组合。复杂度从三重降到两重，思路是「分布卷积」。', complexity: '时间 O(S1·S2 + (S1+S2)·S3)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int a,b,c; cin>>a>>b>>c;
    vector<int> f(a+b+1,0);
    for(int i=1;i<=a;i++)for(int j=1;j<=b;j++) f[i+j]++;
    vector<int> g(a+b+c+1,0);
    for(int s=2;s<=a+b;s++)for(int k=1;k<=c;k++) g[s+k]+=f[s];
    int best=0,bs=0;
    for(int s=3;s<=a+b+c;s++) if(g[s]>best){best=g[s];bs=s;}
    cout<<bs<<endl;
    return 0;
}` }
    ]
  },

  P5731: {
    pid: 'P5731', title: '【深基5.习6】蛇形方阵', level: '入门',
    intro: '把 1..n² 按顺时针螺旋填进 n×n 方阵。两种常见写法：按方向走、撞墙转向；或者一圈一圈地填。',
    pitfalls: [
      '每个数字占 3 个字符、右对齐，用 %3d。',
      '转向条件是「越界或者已经填过」，两个都要判。',
      'n=1 时要能正常输出。'
    ],
    variants: '逆时针螺旋；或者从中心向外螺旋。',
    approaches: [
      { name: '思路一：方向数组模拟', idea: '当前在 (x,y)，方向依次是右、下、左、上。每步先试走，如果越界或目标格已填就顺时针转一次，再走。', complexity: '时间 O(n²)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    vector<vector<int>> a(n,vector<int>(n,0));
    int dx[4]={0,1,0,-1}, dy[4]={1,0,-1,0};
    int x=0,y=0,d=0;
    for(int k=1;k<=n*n;k++){
        a[x][y]=k;
        int nx=x+dx[d], ny=y+dy[d];
        if(nx<0||nx>=n||ny<0||ny>=n||a[nx][ny]){
            d=(d+1)%4;
            nx=x+dx[d]; ny=y+dy[d];
        }
        x=nx; y=ny;
    }
    for(int i=0;i<n;i++){
        for(int j=0;j<n;j++) printf("%3d",a[i][j]);
        printf("\\n");
    }
    return 0;
}` },
      { name: '思路二：一圈一圈填', idea: '第 L 层（从 0 开始）填上边、右边、下边、左边四条边，每条边的起止由 L 和 n-1-L 决定。层数最多 n/2，写起来边界更清楚。', complexity: '时间 O(n²)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    vector<vector<int>> a(n,vector<int>(n,0));
    int k=1;
    for(int L=0;L<(n+1)/2;L++){
        int top=L, bottom=n-1-L, left=L, right=n-1-L;
        for(int j=left;j<=right;j++) a[top][j]=k++;
        for(int i=top+1;i<=bottom;i++) a[i][right]=k++;
        if(top<bottom) for(int j=right-1;j>=left;j--) a[bottom][j]=k++;
        if(left<right) for(int i=bottom-1;i>top;i--) a[i][left]=k++;
    }
    for(int i=0;i<n;i++){
        for(int j=0;j<n;j++) printf("%3d",a[i][j]);
        printf("\\n");
    }
    return 0;
}` }
    ]
  },

  P5732: {
    pid: 'P5732', title: '【深基5.习7】杨辉三角', level: '入门',
    intro: '输出杨辉三角前 n 行：每行首尾是 1，中间等于上一行相邻两数之和。',
    pitfalls: [
      '边界（第一个和最后一个）固定为 1，不能套递推式。',
      'n 最大 20，用 int 足够（最大 92378）。',
      '每行数字之间一个空格，行末不要多输出奇怪字符。'
    ],
    variants: '只输出第 n 行；或者要求取模。',
    approaches: [
      { name: '思路一：二维数组递推', idea: 'a[i][j] = a[i-1][j-1] + a[i-1][j]，首尾单独置 1，最后逐行输出。', complexity: '时间 O(n²)，空间 O(n²)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    vector<vector<int>> a(n,vector<int>(n,0));
    for(int i=0;i<n;i++){
        a[i][0]=a[i][i]=1;
        for(int j=1;j<i;j++) a[i][j]=a[i-1][j-1]+a[i-1][j];
        for(int j=0;j<=i;j++){ if(j) cout<<" "; cout<<a[i][j]; }
        cout<<"\\n";
    }
    return 0;
}` },
      { name: '思路二：一维滚动，从后往前更新', idea: '只留一行 f，计算第 i 行时从 j=i 往 j=1 更新 f[j]+=f[j-1]，这样用到的 f[j-1] 还是上一行的值。空间降到 O(n)。', complexity: '时间 O(n²)，空间 O(n)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    vector<int> f(n+1,0);
    f[0]=1;
    for(int i=0;i<n;i++){
        for(int j=i;j>=1;j--) f[j]+=f[j-1];
        for(int j=0;j<=i;j++){ if(j) cout<<" "; cout<<f[j]; }
        cout<<"\\n";
    }
    return 0;
}` }
    ]
  },

  P1914: {
    pid: 'P1914', title: '小书童——凯撒密码', level: '入门',
    intro: '每个字母向后移动 n 位，超过 z 回到 a。核心是模 26 运算。',
    pitfalls: [
      'n 可能大于 26，要先对 26 取模。',
      '只处理小写字母，字符串长度不超过 50。',
      '用 (c-\'a\'+n)%26 再转回字符，别直接加导致越界。'
    ],
    variants: '支持大小写混合；或者解密（向前移）。',
    approaches: [
      { name: '思路一：模运算直接算', idea: '对每个字符 c，新字符 = \'a\' + (c-\'a\'+n%26)%26。一次遍历完成。', complexity: '时间 O(len)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; string s; cin>>n>>s;
    n%=26;
    for(char &c:s) c='a'+(c-'a'+n)%26;
    cout<<s<<endl;
    return 0;
}` },
      { name: '思路二：循环移动 n 次', idea: '把「加 n」拆成 n 次「加 1」，每次遇到 z 回到 a。n 取模后最多 25 次，虽然慢但逻辑最直观，适合验证。', complexity: '时间 O(len·n)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; string s; cin>>n>>s;
    n%=26;
    for(int t=0;t<n;t++)
        for(char &c:s){ c++; if(c>'z') c='a'; }
    cout<<s<<endl;
    return 0;
}` }
    ]
  },

  P5739: {
    pid: 'P5739', title: '【深基7.例7】计算阶乘', level: '入门',
    intro: '求 n!。题目额外挑战「不用循环」，所以递归是最正宗的写法；循环版用来对照。',
    pitfalls: [
      '0! 规定为 1，递归边界要写 n<=1 返回 1。',
      'n 较大时结果超出 int，用 long long。',
      '递归深度等于 n，n 很大会爆栈，但本题 n 很小。'
    ],
    variants: '求阶乘末尾零的个数；或者求组合数。',
    approaches: [
      { name: '思路一：递归', idea: 'f(n) = n × f(n-1)，f(0)=f(1)=1。完全不使用循环。', complexity: '时间 O(n)，空间 O(n)（递归栈）', code: `#include <bits/stdc++.h>
using namespace std;
long long f(int n){ return n<=1?1:n*f(n-1); }
int main(){ int n; cin>>n; cout<<f(n)<<endl; return 0; }` },
      { name: '思路二：循环累乘', idea: '从 2 乘到 n，一个变量滚动。虽然题目挑战不用循环，但作为对照写法更省栈空间。', complexity: '时间 O(n)，空间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    long long r=1;
    for(int i=2;i<=n;i++) r*=i;
    cout<<r<<endl;
    return 0;
}` }
    ]
  },

  P5743: {
    pid: 'P5743', title: '【深基7.习8】猴子吃桃', level: '入门',
    intro: '每天吃掉一半再多吃一个，第 n 天早上剩 1 个，问最初多少。正着推不好推，倒着推很直接：前一天 = (今天+1)×2。',
    pitfalls: [
      '「一半再加一个」的逆运算是「先加 1 再乘 2」。',
      '第 n 天早上剩 1 个，所以只倒推 n-1 次。',
      'n=1 时答案就是 1。'
    ],
    variants: '每天吃一半少一个；或者给出最后剩 k 个。',
    approaches: [
      { name: '思路一：倒推', idea: 'p=1；重复 n-1 次 p=(p+1)*2。输出 p。', complexity: '时间 O(n)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    long long p=1;
    for(int i=1;i<n;i++) p=(p+1)*2;
    cout<<p<<endl;
    return 0;
}` },
      { name: '思路二：直接套公式', idea: '设第 k 天早上为 x_k，则 x_k = 2(x_{k+1}+1)，展开得 x_1 = 3·2^{n-1} − 2。用移位算 2 的幂。', complexity: '时间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    long long p=3LL*(1LL<<(n-1))-2;
    cout<<p<<endl;
    return 0;
}` }
    ]
  },

  P1464: {
    pid: 'P1464', title: '[PacNW 1999] Function', level: '普及-',
    intro: '分段递归函数 w(a,b,c)，直接递归会指数爆炸，但 a、b、c 超过 20 后都被截到 20，状态只有 21³ 个，记忆化即可。',
    pitfalls: [
      '判断顺序：先判 ≤0 返回 1，再判 >20 截断，最后才查表。',
      'a<b 且 b<c 的分支用的是 c-1、b-1，别抄错。',
      '输出格式是 w(a, b, c) = ans，逗号后有空格。'
    ],
    variants: '把上界从 20 改成 50（需要更大记忆数组）；或者求 w 的调用次数。',
    approaches: [
      { name: '思路一：记忆化递归', idea: '开 memo[21][21][21]，初始化为 -1。进入函数先处理边界与截断，再查表；否则按公式算完存表。', complexity: '时间 O(21³ + 询问数)', code: `#include <bits/stdc++.h>
using namespace std;
long long memo[21][21][21];
bool vis[21][21][21];
long long w(long long a,long long b,long long c){
    if(a<=0||b<=0||c<=0) return 1;
    if(a>20||b>20||c>20) return w(20,20,20);
    if(vis[a][b][c]) return memo[a][b][c];
    vis[a][b][c]=true;
    long long r;
    if(a<b&&b<c) r=w(a,b,c-1)+w(a,b-1,c-1)-w(a,b-1,c);
    else r=w(a-1,b,c)+w(a-1,b-1,c)+w(a-1,b,c-1)-w(a-1,b-1,c-1);
    return memo[a][b][c]=r;
}
int main(){
    long long a,b,c;
    while(cin>>a>>b>>c){
        if(a==-1&&b==-1&&c==-1) break;
        cout<<"w("<<a<<", "<<b<<", "<<c<<") = "<<w(a,b,c)<<"\\n";
    }
    return 0;
}` },
      { name: '思路二：三重循环递推打表', idea: '按 a、b、c 从小到大填表。每个状态只依赖 a-1、b-1、c-1，所以升序枚举时依赖项已经算好。询问直接查表。', complexity: '时间 O(21³)', code: `#include <bits/stdc++.h>
using namespace std;
long long f[21][21][21];
int main(){
    for(int a=0;a<=20;a++)for(int b=0;b<=20;b++)for(int c=0;c<=20;c++){
        if(a==0||b==0||c==0) f[a][b][c]=1;
        else if(a<b&&b<c) f[a][b][c]=f[a][b][c-1]+f[a][b-1][c-1]-f[a][b-1][c];
        else f[a][b][c]=f[a-1][b][c]+f[a-1][b-1][c]+f[a-1][b][c-1]-f[a-1][b-1][c-1];
    }
    long long a,b,c;
    while(cin>>a>>b>>c){
        if(a==-1&&b==-1&&c==-1) break;
        long long ans;
        if(a<=0||b<=0||c<=0) ans=1;
        else if(a>20||b>20||c>20) ans=f[20][20][20];
        else ans=f[a][b][c];
        cout<<"w("<<a<<", "<<b<<", "<<c<<") = "<<ans<<"\\n";
    }
    return 0;
}` }
    ]
  },

  P5015: {
    pid: 'P5015', title: '[NOIP 2018 普及组] 标题统计', level: '入门',
    intro: '统计一行标题里非空格、非换行的字符个数。',
    pitfalls: [
      '空格和换行都不算，但其他字符（数字、标点）都算。',
      '标题可能带行尾空格，用 getline 读整行。',
      '不要把回车符 \\r 算进去（Windows 数据）。'
    ],
    variants: '统计单词个数；或者统计各类字符分别多少个。',
    approaches: [
      { name: '思路一：getline 逐字符判断', idea: '读整行，遍历每个字符，不是空格、\\n、\\r 就计数。', complexity: '时间 O(len)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    string s; getline(cin,s);
    int cnt=0;
    for(char c:s) if(c!=' '&&c!='\\n'&&c!='\\r') cnt++;
    cout<<cnt<<endl;
    return 0;
}` },
      { name: '思路二：用 cin >> 自动跳空白', idea: 'cin >> 字符串会以空白分隔，把每个片段长度累加，天然排除了空格和换行。', complexity: '时间 O(len)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    string t; int cnt=0;
    while(cin>>t) cnt+=t.size();
    cout<<cnt<<endl;
    return 0;
}` }
    ]
  },

  P5733: {
    pid: 'P5733', title: '【深基6.例1】自动修正', level: '入门',
    intro: '把字符串里的小写字母全部转成大写，其他字符不动。',
    pitfalls: [
      '只转换小写字母，数字和符号保持不变。',
      '字符串不含空格，可以直接 cin。',
      '手写转换时条件是 c>=\'a\' && c<=\'z\'。'
    ],
    variants: '大写转小写；或者大小写互换。',
    approaches: [
      { name: '思路一：toupper', idea: '遍历字符，用 toupper 转换，非字母原样返回。', complexity: '时间 O(len)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    string s; cin>>s;
    for(char &c:s) c=toupper((unsigned char)c);
    cout<<s<<endl;
    return 0;
}` },
      { name: '思路二：手写 ASCII 偏移', idea: '小写字母和大写字母相差 32，判断是小写就减 32。不依赖库函数，原理更清楚。', complexity: '时间 O(len)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    string s; cin>>s;
    for(char &c:s) if(c>='a'&&c<='z') c=(char)(c-32);
    cout<<s<<endl;
    return 0;
}` }
    ]
  },

  P1125: {
    pid: 'P1125', title: '[NOIP 2008 提高组] 笨小猴', level: '普及-',
    intro: '统计单词里每个字母出现次数，取最大值 maxn 与最小值 minn（只算出现过的），若 maxn−minn 是质数就是 Lucky Word。',
    pitfalls: [
      'minn 只在出现过的字母里取，不能把 0 算进去。',
      '0 和 1 都不是质数，要单独排除。',
      '输出第二行：不是 Lucky Word 时输出 0。'
    ],
    variants: '改成判断 maxn+minn 是否为质数；或者输出出现次数最多的字母。',
    approaches: [
      { name: '思路一：计数 + 试除判质数', idea: '数组统计 26 个字母，扫出 max/min，差值 d 用 2..√d 试除判断质数。', complexity: '时间 O(len + √d)', code: `#include <bits/stdc++.h>
using namespace std;
bool isPrime(int x){
    if(x<2) return false;
    for(int i=2;i*i<=x;i++) if(x%i==0) return false;
    return true;
}
int main(){
    string s; cin>>s;
    int cnt[26]={0};
    for(char c:s) cnt[c-'a']++;
    int mx=0,mn=1e9;
    for(int i=0;i<26;i++) if(cnt[i]){ mx=max(mx,cnt[i]); mn=min(mn,cnt[i]); }
    int d=mx-mn;
    if(isPrime(d)) cout<<"Lucky Word\\n"<<d<<"\\n";
    else cout<<"No Answer\\n0\\n";
    return 0;
}` },
      { name: '思路二：先筛质数再查表', idea: '单词长度小于 100，差值最大 99，先用埃氏筛把 0..99 的质数标出来，判断时 O(1) 查表。', complexity: '时间 O(len + 100 log log 100)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    string s; cin>>s;
    int cnt[26]={0};
    for(char c:s) cnt[c-'a']++;
    int mx=0,mn=1e9;
    for(int i=0;i<26;i++) if(cnt[i]){ mx=max(mx,cnt[i]); mn=min(mn,cnt[i]); }
    int d=mx-mn;
    vector<bool> prime(105,true);
    prime[0]=prime[1]=false;
    for(int i=2;i*i<=100;i++) if(prime[i]) for(int j=i*i;j<=100;j+=i) prime[j]=false;
    if(d>=0&&d<=100&&prime[d]) cout<<"Lucky Word\\n"<<d<<"\\n";
    else cout<<"No Answer\\n0\\n";
    return 0;
}` }
    ]
  },

  P1308: {
    pid: 'P1308', title: '[NOIP 2011 普及组] 统计单词数', level: '普及-',
    intro: '在文章里找给定单词出现了几次、第一次出现在哪个字符位置。匹配不区分大小写，但必须是完整单词。',
    pitfalls: [
      '必须整词匹配，"to" 不能匹配 "Ottoman" 里的 to。',
      '位置从 0 开始，空格也占一个位置。',
      '文章可能有多个连续空格，扫描时要跳过。'
    ],
    variants: '要求输出所有出现位置；或者单词之间用标点分隔。',
    approaches: [
      { name: '思路一：手动扫描记录每个单词起点', idea: '把单词和文章都转小写。用一个指针扫文章：跳过空格，记下当前单词起点，取出这个单词与目标比较；相同就计数并记录首次位置。', complexity: '时间 O(len)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    string w,line;
    getline(cin,w); getline(cin,line);
    for(char &c:w) c=tolower((unsigned char)c);
    for(char &c:line) c=tolower((unsigned char)c);
    int n=line.size(), i=0, cnt=0, first=-1;
    while(i<n){
        while(i<n&&line[i]==' ') i++;
        if(i>=n) break;
        int st=i;
        while(i<n&&line[i]!=' ') i++;
        if(line.substr(st,i-st)==w){
            cnt++;
            if(first==-1) first=st;
        }
    }
    if(cnt) cout<<cnt<<" "<<first<<endl;
    else cout<<-1<<endl;
    return 0;
}` },
      { name: '思路二：首尾补空格 + find 循环', idea: '在文章前后各加一个空格，查找 " 单词 " 这样的模式，既保证整词匹配又不用手动分词。每次找到后把位置前移一位继续找。', complexity: '时间 O(len·匹配)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    string w,line;
    getline(cin,w); getline(cin,line);
    for(char &c:w) c=tolower((unsigned char)c);
    for(char &c:line) c=tolower((unsigned char)c);
    string text=" "+line+" ";
    string pat=" "+w+" ";
    int cnt=0, first=-1;
    size_t p=text.find(pat);
    while(p!=string::npos){
        cnt++;
        if(first==-1) first=(int)p;
        p=text.find(pat,p+1);
    }
    if(cnt) cout<<cnt<<" "<<first<<endl;
    else cout<<-1<<endl;
    return 0;
}` }
    ]
  },

  P5740: {
    pid: 'P5740', title: '【深基7.例9】最厉害的学生', level: '普及-',
    intro: '给定每个学生的三科成绩，输出总分最高者的姓名和三科成绩；总分相同取先出现的。',
    pitfalls: [
      '总分相同要保留先前那位，所以只有严格大于才更新。',
      '输出的是三科原始成绩，不是总分。',
      '姓名不超过 8 个字符，用 string 即可。'
    ],
    variants: '输出总分最高的前 k 名；或者按总分排序后输出。',
    approaches: [
      { name: '思路一：边读边打擂台', idea: '维护当前最高总分及其学生信息，读到更高的才替换，天然满足「相同取靠前」。', complexity: '时间 O(n)，空间 O(1)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    string bestName; int b1=0,b2=0,b3=0,best=-1;
    for(int i=0;i<n;i++){
        string name; int a,b,c; cin>>name>>a>>b>>c;
        int s=a+b+c;
        if(s>best){ best=s; bestName=name; b1=a; b2=b; b3=c; }
    }
    cout<<bestName<<" "<<b1<<" "<<b2<<" "<<b3<<endl;
    return 0;
}` },
      { name: '思路二：存下来再排序', idea: '把所有学生存进结构体，按总分降序做稳定排序（或比较时带原始下标），取第一个。适合后面还要前几名的情况。', complexity: '时间 O(n log n)，空间 O(n)', code: `#include <bits/stdc++.h>
using namespace std;
struct St{ string name; int a,b,c,sum,id; };
int main(){
    int n; cin>>n;
    vector<St> v(n);
    for(int i=0;i<n;i++){
        cin>>v[i].name>>v[i].a>>v[i].b>>v[i].c;
        v[i].sum=v[i].a+v[i].b+v[i].c; v[i].id=i;
    }
    stable_sort(v.begin(),v.end(),[](const St&x,const St&y){ return x.sum>y.sum; });
    cout<<v[0].name<<" "<<v[0].a<<" "<<v[0].b<<" "<<v[0].c<<endl;
    return 0;
}` }
    ]
  },

  P1093: {
    pid: 'P1093', title: '[NOIP 2007 普及组] 奖学金', level: '普及-',
    intro: '按「总分降序 → 语文降序 → 学号升序」排序，输出前五名的学号和总分。典型多关键字排序。',
    pitfalls: [
      '三个关键字的方向不同：总分、语文降序，学号升序。',
      '学号就是输入顺序（第 j 行是 j 号）。',
      '只输出前 5 名，不是全部。'
    ],
    variants: '输出前 k 名；或者并列名次如何处理。',
    approaches: [
      { name: '思路一：结构体 + 比较函数排序', idea: '把学号、三科、总分打包，写 cmp 按三级关键字比较，sort 后输出前 5 行。', complexity: '时间 O(n log n)', code: `#include <bits/stdc++.h>
using namespace std;
struct St{ int id,ch,ma,en,sum; };
int main(){
    int n; cin>>n;
    vector<St> v(n);
    for(int i=0;i<n;i++){
        v[i].id=i+1;
        cin>>v[i].ch>>v[i].ma>>v[i].en;
        v[i].sum=v[i].ch+v[i].ma+v[i].en;
    }
    sort(v.begin(),v.end(),[](const St&x,const St&y){
        if(x.sum!=y.sum) return x.sum>y.sum;
        if(x.ch!=y.ch) return x.ch>y.ch;
        return x.id<y.id;
    });
    for(int i=0;i<5&&i<n;i++) cout<<v[i].id<<" "<<v[i].sum<<"\\n";
    return 0;
}` },
      { name: '思路二：每轮选一个最大值', idea: '做 5 次选择：在还没被选走的人里找最优的（同样按三级关键字），标记后输出。n≤300，O(5n) 也很快，而且不需要整体排序。', complexity: '时间 O(5n)', code: `#include <bits/stdc++.h>
using namespace std;
int main(){
    int n; cin>>n;
    vector<int> ch(n),ma(n),en(n),sum(n);
    vector<bool> used(n,false);
    for(int i=0;i<n;i++){ cin>>ch[i]>>ma[i]>>en[i]; sum[i]=ch[i]+ma[i]+en[i]; }
    for(int t=0;t<5&&t<n;t++){
        int best=-1;
        for(int i=0;i<n;i++){
            if(used[i]) continue;
            if(best==-1) { best=i; continue; }
            if(sum[i]>sum[best]||(sum[i]==sum[best]&&ch[i]>ch[best])||
               (sum[i]==sum[best]&&ch[i]==ch[best]&&i<best)) best=i;
        }
        used[best]=true;
        cout<<best+1<<" "<<sum[best]<<"\\n";
    }
    return 0;
}` }
    ]
  }
};