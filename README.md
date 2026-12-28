# p19432 — React + Node 缺陷修复题包（ClawHunt 19432 交付）

| 项 | 内容 |
|---|---|
| 题目 | `B5 缺陷修复·React + Node·困难·#10419`（平台托管 $101） |
| 场景 | 共享工单看板：领取/完成接口存在并发丢更新、幂等键缺失、状态机失效三类缺陷，前端冲突提示缺失 |
| 初始 workspace | `workspace/`（有意留缺陷，repro 不通过） |
| 参考解 | `reference/service.js` + `reference/Board.jsx`，`reference/apply.js` 一键应用 |
| 独立验收 | `verifier/run.js`（10 项，Node 22，零 npm 依赖） |
| 变异体/第二实现 | `reference/variants/{M1,M2,M3,V2}.js` |
| 真实日志 | `reports/`（CI 原始 stdout 转存，未修改） |
| 来源授权 | `SOURCES.md` |

## 独立启动与复现

```bash
node workspace/server/serve.js                     # 零依赖 HTTP 服务
node verifier/run.js                               # 初始 workspace：不通过
node reference/apply.js && node verifier/run.js     # 参考解：10/10
bash ci/verify_all.sh                              # 一次产出全部 reports 日志
```

React 前端骨架见 `workspace/client/Board.jsx`、`workspace/client/index.html`、
`workspace/package.json`、`workspace/vite.config.js`；Node 服务见 `workspace/server/`。
verifier 只依赖 Node 内置模块（`node:fs` / `node:child_process`），不需要 `npm install`，
因此在任何 Node 22 CLI 环境可稳定复现；`npm install && npm run dev` 可额外启动真实 React 前端。

## 缺陷与修复要点

初始 `workspace/server/service.js` 的 `createService(dbPath)` 存在：
1. 非原子 read-modify-write（无锁），多进程并发领取同一工单产生多条领取记录；
2. 无幂等键，相同 `X-Request-Id` 重试重复写入；
3. 状态机失效，已完成/已取消工单仍可领取，`complete` 不校验归属与状态；
4. 失败结果缺字段/错误码，前端 `Board.jsx` 未携带 `X-Request-Id`、未区分 `task_not_available`。

参考解以「目录锁 + 临时文件原子替换 + 持久化幂等键 + 显式状态机」修复，返回统一契约
`{ok, task_id, agent_id, request_id, status, error}`。
`reference/variants/V2.js` 是**第二套正确实现**：事件溯源 append-only 日志 + 独占文件锁重建状态，
与参考解策略不同但通过同一 verifier 全部 10 项。

## 验收对应

1. 任务说明 / 初始 workspace / 参考解 / verifier 齐全 —— 本文件 + 四个目录。
2. 环境独立启动稳定复现 —— `serve.js` + `verifier/run.js`，CI 日志附注环境版本。
3. verifier 独立设计复核 —— `verifier/README.md`，按公开 API 断言行为，含功能/回归/并发/交互/正确性。
4. 不完整实现与规避测试不通过，不同正确实现均通过 —— `reports/mutant_check.log`：M1/M2/M3 REJECTED，V2 PASS。
5. 来源与授权 —— `SOURCES.md`。

AI 生成内容说明：本题包由 AI 辅助构造，已按《人工智能生成合成内容标识办法》在文件中标注。
