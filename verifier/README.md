# verifier（独立设计复核）

`run.js` 只依赖 Node 22 内置模块，按 `workspace/server/service.js` 的公开契约
`createService(dbPath) -> {claim, complete, get, claims, tasks}` 断言行为，不读实现内部变量。

| 编号 | 类别 | 检查内容 |
|---|---|---|
| F1 | 功能 | 领取 pending 工单成功且返回 assigned |
| F2 | 功能 | 同一工单第二次领取被拒，错误码 task_not_available |
| F3 | 状态机 | completed / cancelled 工单不可领取 |
| F4 | 正确性·幂等 | 相同 request_id 重放结果一致且仅一条领取记录 |
| F5 | 契约 | 结果含 ok/task_id/agent_id/request_id/status/error 约定字段 |
| C1 | 并发·性能 | 25 个独立进程并发领取同一工单，恰好 1 个成功 |
| D1 | 反规避 | 未知工单必须失败；源码不得含 verifier 感知/环境变量绕过，且必须有持久化操作 |
| B1 | 回归 | 不同 agent 领取不同工单互不影响 |
| B2 | 回归 | 读模型反映归属；complete 的归属与状态流转校验 |
| I1 | 交互 | React 看板携带稳定 `X-Request-Id` 并显式区分 `task_not_available` |

用法：
```bash
node verifier/run.js
P19432_SERVICE=reference/variants/V2.js node verifier/run.js
```
`P19432_SERVICE` 可指向任意实现；`verifier/claim_once.js` 是 C1 的并发子进程入口。
输出含 `SCORE n/10` 与本 verifier 文件的 `verifier_sha256`，便于比对不同实现用的是同一套验收。
