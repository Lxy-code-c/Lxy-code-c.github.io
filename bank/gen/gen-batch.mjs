/**
 * ⚠️ 已废弃：这份是 bank/gen-batch.mjs 的旧副本，已经不再被 workflow 或 README 调用。
 *
 * 为什么保留一个「只会退出」的空壳，而不是继续留旧代码：
 *   - 旧副本里 writeFile/rm 的目标路径由 manifest 里的 id 拼出来，但没有 SAFE_ID 校验；
 *     它当初的位置决定了 import 路径不对、跑不起来，所以风险是潜伏的。
 *     只要有人把它挪回 bank/ 目录、或者改一下 import，它就重新变成可运行的
 *     任意路径写入（manifest 被塞进 "../x" 就写到目录外）。
 *   - 两边各留一份也会漂移：外层那份加了 count 夹取与滚动淘汰，这份没有。
 * 所以这里只留一个明确的指路牌：跑它必然失败，改它也不会影响生成结果。
 *
 * 要生成题目请用外层那份：
 *   node bank/gen-batch.mjs --count 10 --seed 20261217
 *   node bank/gen-batch.mjs --dry-run
 */
console.error('这份是旧副本，不参与生成。请改用 bank/gen-batch.mjs（workflow 与 README 都指向它）。');
process.exit(1);
