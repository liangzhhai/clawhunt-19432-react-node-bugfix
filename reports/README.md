# reports

`ci/verify_all.sh` 产出的原始 stdout 日志，未编辑。

| 文件 | 内容 |
|---|---|
| `ci_environment.log` | runner / 日期 / Node 版本与内置模块 |
| `repro_before.log` | 初始缺陷 workspace 的 verifier 输出（不通过） |
| `apply.log` | 参考解应用记录 |
| `verify_after.log` | 参考解 10/10 |
| `mutant_check.log` | M1/M2/M3/V2 与恢复后的 verifier 输出 |
| `server_smoke.log` | 参考解应用后 HTTP 服务真实启动与领取接口往返输出 |
