# workspace/server

`service.js` 是本服务的唯一实现入口，导出 `createService(dbPath)`。
`seed.js` 为虚构种子数据；`serve.js` 为 Node 内置 `node:http` 零依赖启动脚本。

**初始 workspace 有意留缺陷，不要在此目录修复；修复见 `reference/`。**
