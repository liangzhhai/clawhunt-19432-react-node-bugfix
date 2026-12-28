# reference

- `service.js` / `Board.jsx`：完整参考解；`apply.js` 一键覆盖到 `workspace/`。
- `variants/`：
  - `M1.js`：删除幂等分支（不完整实现）
  - `M2.js`：删除状态机校验（不完整实现）
  - `M3.js`：针对验收硬编码绕过（规避测试）
  - `V2.js`：第二套正确实现（事件溯源 append-only 日志 + 独占文件锁），策略与参考解不同
- `ci/verify_all.sh` 会把每个 variant 依次写入 `workspace/server/service.js` 并跑同一 verifier，
  原始输出见 `reports/mutant_check.log`。
