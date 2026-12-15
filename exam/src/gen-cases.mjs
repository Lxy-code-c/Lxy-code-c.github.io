// 为模拟考试生成测试数据（输入由本文件确定，输出由标程编译运行得到）
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

const NAMES = ['amy','bob','cindy','david','ella','frank','grace','henry','ivy','jack','kate','leo','mia','nick','olivia','peter','quinn','rose','sam','tina'];

export function cases(pid) {
  const R = rng(pid.length * 7919 + pid.charCodeAt(5) * 131);
  const int = (a, b) => a + Math.floor(R() * (b - a + 1));
  switch (pid) {
    case 'ORI-01': return [
      { name: '样例 1 · 冰点', in: '0' },
      { name: '样例 2 · 负温度', in: '-40' },
      { name: '人体温度', in: '37' },
      { name: '沸点', in: '100' },
    ];
    case 'ORI-06': return [
      { name: 'n = 10', in: '10' },
      { name: 'n = 25（5 的平方）', in: '25' },
      { name: 'n = 1000', in: '1000' },
      { name: 'n = 10^9', in: '1000000000' },
    ];
    case 'ORI-09': {
      const w1 = Array.from({ length: 150 }, () => NAMES[int(0, 19)]).join(' ');
      return [
        { name: '两个单词', in: 'hello world' },
        { name: '一个单词', in: 'a' },
        { name: '四个单词', in: 'i love csp j' },
        { name: '150 个单词（长度约 750）', in: w1 },
      ];
    }
    case 'ORI-11': {
      const mk = (n, dup) => {
        const lines = [String(n)];
        for (let i = 0; i < n; i++) {
          const name = dup ? NAMES[int(0, 19)] : NAMES[i % 20] + (i >= 20 ? String(i) : '');
          lines.push(name + ' ' + (dup ? int(60, 100) : int(0, 100)));
        }
        return lines.join('\n');
      };
      return [
        { name: '样例 1', in: '3\namy 90\nbob 95\ncindy 90' },
        { name: 'n = 1', in: '1\nsolo 0' },
        { name: '大量同分（n = 40）', in: mk(40, true) },
        { name: 'n = 200 随机', in: mk(200, false) },
      ];
    }
    case 'ORI-14': {
      const deep = '('.repeat(400) + ')'.repeat(400);
      return [
        { name: '样例 1 · 合法', in: '([]){}' },
        { name: '样例 2 · 交叉', in: '([)]' },
        { name: '400 层嵌套', in: deep },
        { name: '多一个右括号', in: '())(()' },
      ];
    }
    case 'ORI-16': {
      const n = 1000;
      const a = Array.from({ length: n }, (_, i) => int(0, 4) * 1000 + 0 + i * 0); // 大量重复
      const arr = a.map((v) => v).sort((x, y) => x - y);
      const q = 30;
      const qs = Array.from({ length: q }, () => int(-5, 4500));
      return [
        { name: '样例 1', in: '5 3\n1 3 5 7 9\n5\n6\n10' },
        { name: '全部相同', in: '3 1\n1 1 1\n1' },
        { name: 'n = 1000 大量重复，30 次询问', in: n + ' ' + q + '\n' + arr.join(' ') + '\n' + qs.join('\n') },
        { name: 'x 小于所有元素', in: '4 2\n5 6 7 8\n-100\n5' },
      ];
    }
    case 'ORI-20': {
      const t1 = Array.from({ length: 30 }, () => int(1, 100)).join(' ');
      const t2 = Array.from({ length: 1000 }, () => int(1, 10000)).join(' ');
      return [
        { name: '样例 1', in: '3\n3 1 2' },
        { name: '只有一个人', in: '1\n5' },
        { name: 'n = 30', in: '30\n' + t1 },
        { name: 'n = 1000 极限', in: '1000\n' + t2 },
      ];
    }
    case 'ORI-23': return [
      { name: 'n = 2', in: '2' },
      { name: 'n = 3', in: '3' },
      { name: 'n = 4', in: '4' },
      { name: 'n = 5', in: '5' },
    ];
    case 'ORI-22': {
      const big = [];
      const n = 30, m = 30;
      big.push('S' + '#.'.repeat(14) + '.');
      for (let i = 1; i < n - 1; i++) {
        let row = '';
        for (let j = 0; j < m; j++) {
          if (i === 1 && j % 2 === 0) row += '.';
          else row += R() < 0.25 ? '#' : '.';
        }
        big.push(row);
      }
      let last = '';
      for (let j = 0; j < m; j++) last += R() < 0.25 ? '#' : '.';
      last = last.slice(0, m - 1) + 'T';
      big.push(last);
      return [
        { name: '样例 1', in: '3 5\nS.#..\n.##..\n...T.' },
        { name: '样例 2 · 走不通', in: '2 2\nS#\n#T' },
        { name: '起点即终点', in: '1 1\nS' },
        { name: '30 × 30 迷宫', in: n + ' ' + m + '\n' + big.join('\n') },
      ];
    }
    case 'ORI-24': {
      const mk = (n, lo, hi) => {
        const rows = [String(n)];
        for (let i = 0; i < n; i++) rows.push(Array.from({ length: i + 1 }, () => int(lo, hi)).join(' '));
        return rows.join('\n');
      };
      return [
        { name: '样例 1', in: '3\n1\n2 3\n4 5 6' },
        { name: '只有一行', in: '1\n9' },
        { name: '全负数（3 行）', in: '3\n-5\n-1 -2\n-3 -4 -5' },
        { name: 'n = 100 随机', in: mk(100, -1000, 1000) },
      ];
    }
    case 'ORI-25': {
      const mk = (n, W, hi) => {
        const rows = [n + ' ' + W];
        for (let i = 0; i < n; i++) rows.push(int(1, hi) + ' ' + int(1, 1000));
        return rows.join('\n');
      };
      return [
        { name: '样例 1', in: '4 10\n5 10\n4 40\n6 30\n3 50' },
        { name: '装不下', in: '1 1\n2 5' },
        { name: 'n = 20, W = 100', in: mk(20, 100, 30) },
        { name: 'n = 100, W = 1000', in: mk(100, 1000, 60) },
      ];
    }
    case 'ORI-26': {
      const mk = (n) => n + '\n' + Array.from({ length: n }, () => int(-1000, 1000)).join(' ');
      return [
        { name: '样例 1', in: '6\n1 3 2 4 5 2' },
        { name: '严格下降', in: '3\n3 2 1' },
        { name: 'n = 50 随机', in: mk(50) },
        { name: 'n = 1000 随机', in: mk(1000) },
      ];
    }
  }
  return [];
}
