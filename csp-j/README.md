# CSP-J 学习台（六年级版）

《CSP-J 信息学奥赛 C++ 学习清单（六年级版）》的网页版：14 个阶段、39 节课、117 道课堂小测、90 道洛谷题、24 周计划、13 章初赛速查。

在线地址：<https://lxy-code-c.github.io/csp-j/>

## 洛谷 AC 同步

页面顶部题库里的状态，除了手动点，还支持从洛谷同步。

### 方式一：手动导入（立刻可用）

1. 打开洛谷个人主页的「练习」页（`https://www.luogu.com.cn/user/你的UID#practice`）。
2. 全选复制页面内容。
3. 回到本页「配套题库 → 洛谷同步」，粘贴，点「导入记录」。

会自动识别 `P1001` 这样的题号并标成「已 AC」。

### 方式二：自动同步（推荐）

前置条件：在洛谷「设置 → 隐私」里**公开做题记录**，否则任何工具都读不到。

1. 把 `csp-j/data/luogu.json` 里的 `"uid": null` 改成你的洛谷 UID，提交。
2. 或者：仓库 Settings → Secrets and variables → Actions → Variables 新建 `LUOGU_UID`。
3. 也可以：Actions → **Sync Luogu AC** → Run workflow，输入 UID 手动跑一次。

工作流每 6 小时抓一次公开 AC 列表，写回 `csp-j/data/luogu.json`，页面刷新后自动合并：已 AC 的题直接显示为「已 AC」，不覆盖你手动标的「待二刷」。

## 数据说明

- 学习进度、计划用时、错题本状态存在浏览器 `localStorage`，换设备不同步。
- 洛谷同步只读取公开的练习记录，不需要账号密码。
- 页面是单文件静态页，不依赖后端；课程内容在构建时已内联。

## 本地开发

完整项目（Node + SQLite + 登录）在另一个仓库包里，`bash run.sh` 启动。这个目录只放 GitHub Pages 用的静态产物和洛谷同步脚本。

重新生成静态页：

```bash
node scripts/export-static.mjs   # 在完整项目里执行
```